/* Minimal Z-machine (version 3) interpreter in plain JavaScript.
 * Enough to run Infocom v3 story files such as Zork I.
 *
 * io interface:
 *   io.print(text)                      - output text
 *   io.status(roomObj, roomName, a, b)  - status line (score/moves or hours/minutes)
 *   io.saveData(key, blob) / io.loadData(key) -> blob|null   (optional)
 *   io.onQuit()                         - optional
 */
(function (global) {
  'use strict';

  const A0 = 'abcdefghijklmnopqrstuvwxyz';
  const A1 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const A2 = ' \n0123456789.,!?_#\'"/\\-:()';

  class ZMachine {
    constructor(storyBytes, io) {
      this.story = new Uint8Array(storyBytes);
      this.io = io;
      this.reset();
    }

    reset() {
      this.mem = new Uint8Array(this.story); // fresh copy
      const m = this.mem;
      this.version = m[0];
      if (this.version !== 3) throw new Error('Only version 3 story files are supported (got v' + this.version + ')');
      this.dictAddr = this.w(0x08);
      this.objTab = this.w(0x0a);
      this.globals = this.w(0x0c);
      this.staticMem = this.w(0x0e);
      this.abbrevTab = this.w(0x18);
      // Interpreter flags (flags1): status line available, screen splitting available, fixed font off.
      m[1] = (m[1] & 0x8f) | 0x20; // clear bit4 (status unavailable), bit6; set bit5 (split)
      this.pc = this.w(0x06);
      this.stack = [];
      this.frames = []; // {retPC, store, localsBase, argc, stackBase}
      this.locals = [];  // current frame locals
      this.frameStackBase = 0;
      this.waiting = null; // {text, parse} while waiting for input
      this.quit = false;
      this.outStreams = { screen: true, memory: [] }; // memory: stack of {table, pos}
      this.rngState = (Date.now() & 0x7fffffff) || 1;
      this.rngPredictable = 0;
      this.timeMode = !!(m[1] & 2);
    }

    /* ---------- memory helpers ---------- */
    b(a) { return this.mem[a]; }
    w(a) { return (this.mem[a] << 8) | this.mem[a + 1]; }
    sw(a, v) { this.mem[a] = (v >> 8) & 0xff; this.mem[a + 1] = v & 0xff; }
    sb(a, v) { this.mem[a] = v & 0xff; }
    static s16(v) { v &= 0xffff; return v >= 0x8000 ? v - 0x10000 : v; }

    /* ---------- variables ---------- */
    getVar(v) {
      if (v === 0) {
        if (this.stack.length <= this.frameStackBase) throw new Error('stack underflow');
        return this.stack.pop();
      }
      if (v < 16) return this.locals[v - 1] || 0;
      return this.w(this.globals + 2 * (v - 16));
    }
    setVar(v, val) {
      val &= 0xffff;
      if (v === 0) { this.stack.push(val); return; }
      if (v < 16) { this.locals[v - 1] = val; return; }
      this.sw(this.globals + 2 * (v - 16), val);
    }
    // "indirect" variable access (inc, dec, load, store, pull, inc_chk, dec_chk):
    // variable 0 refers to the top of stack without pushing/popping.
    getVarInd(v) {
      if (v === 0) return this.stack[this.stack.length - 1] || 0;
      return this.getVar(v);
    }
    setVarInd(v, val) {
      if (v === 0) { this.stack[this.stack.length - 1] = val & 0xffff; return; }
      this.setVar(v, val);
    }

    /* ---------- text decoding ---------- */
    decodeString(addr, result) {
      // returns {text, next}
      let out = '';
      let shift = 0, lockAlpha = 0, abbr = 0, zscii = -1, zsciiHi = 0;
      let a = addr;
      for (;;) {
        const x = this.w(a); a += 2;
        const chars = [(x >> 10) & 31, (x >> 5) & 31, x & 31];
        for (const c of chars) {
          if (abbr) {
            const ea = this.w(this.abbrevTab + 2 * (32 * (abbr - 1) + c));
            out += this.decodeString(ea * 2).text;
            abbr = 0; continue;
          }
          if (zscii === 1) { zsciiHi = c; zscii = 2; continue; }
          if (zscii === 2) { out += String.fromCharCode((zsciiHi << 5) | c); zscii = -1; continue; }
          if (c === 0) { out += ' '; }
          else if (c <= 3) { abbr = c; }
          else if (c === 4) { shift = 1; continue; }
          else if (c === 5) { shift = 2; continue; }
          else {
            const al = shift;
            if (al === 0) out += A0[c - 6];
            else if (al === 1) out += A1[c - 6];
            else {
              if (c === 6) { zscii = 1; }
              else if (c === 7) out += '\n';
              else out += A2[c - 6];
            }
          }
          shift = 0;
        }
        if (x & 0x8000) break;
      }
      return { text: out, next: a };
    }

    encodeWord(str) {
      // v3: 6 z-chars into 2 words
      const codes = [];
      for (const ch of str) {
        if (codes.length >= 6) break;
        let i = A0.indexOf(ch);
        if (i >= 0) { codes.push(i + 6); continue; }
        i = A2.indexOf(ch);
        if (i >= 0 && ch !== ' ' && ch !== '\n') { codes.push(5, i + 6); continue; }
        const z = ch.charCodeAt(0) & 0xff;
        codes.push(5, 6, (z >> 5) & 31, z & 31);
      }
      while (codes.length < 6) codes.push(5);
      codes.length = 6;
      const w1 = (codes[0] << 10) | (codes[1] << 5) | codes[2];
      const w2 = ((codes[3] << 10) | (codes[4] << 5) | codes[5]) | 0x8000;
      return [w1, w2];
    }

    lookupDict(word) {
      const d = this.dictAddr;
      const nsep = this.b(d);
      const entryLen = this.b(d + 1 + nsep);
      const n = this.w(d + 2 + nsep);
      const base = d + 4 + nsep;
      const [w1, w2] = this.encodeWord(word);
      // binary search (dictionary is sorted)
      let lo = 0, hi = n - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const a = base + mid * entryLen;
        const e1 = this.w(a), e2 = this.w(a + 2);
        const cmp = (e1 - w1) || (e2 - w2);
        if (cmp === 0) return a;
        if (cmp < 0) lo = mid + 1; else hi = mid - 1;
      }
      return 0;
    }

    separators() {
      const d = this.dictAddr;
      const n = this.b(d);
      let s = '';
      for (let i = 0; i < n; i++) s += String.fromCharCode(this.b(d + 1 + i));
      return s;
    }

    /* ---------- objects (v3: 9-byte entries, 31 attributes props) ---------- */
    objAddr(o) { return this.objTab + 62 + (o - 1) * 9; }
    objParent(o) { return this.b(this.objAddr(o) + 4); }
    objSibling(o) { return this.b(this.objAddr(o) + 5); }
    objChild(o) { return this.b(this.objAddr(o) + 6); }
    setParent(o, v) { this.sb(this.objAddr(o) + 4, v); }
    setSibling(o, v) { this.sb(this.objAddr(o) + 5, v); }
    setChild(o, v) { this.sb(this.objAddr(o) + 6, v); }
    objPropTable(o) { return this.w(this.objAddr(o) + 7); }
    objName(o) {
      if (!o) return '';
      const a = this.objPropTable(o);
      const len = this.b(a);
      return len ? this.decodeString(a + 1).text : '';
    }
    testAttr(o, a) { return !!(this.b(this.objAddr(o) + (a >> 3)) & (0x80 >> (a & 7))); }
    setAttr(o, a) { const ad = this.objAddr(o) + (a >> 3); this.sb(ad, this.b(ad) | (0x80 >> (a & 7))); }
    clearAttr(o, a) { const ad = this.objAddr(o) + (a >> 3); this.sb(ad, this.b(ad) & ~(0x80 >> (a & 7))); }
    removeObj(o) {
      const p = this.objParent(o);
      if (!p) return;
      let c = this.objChild(p);
      if (c === o) this.setChild(p, this.objSibling(o));
      else {
        while (c && this.objSibling(c) !== o) c = this.objSibling(c);
        if (c) this.setSibling(c, this.objSibling(o));
      }
      this.setParent(o, 0); this.setSibling(o, 0);
    }
    insertObj(o, dest) {
      this.removeObj(o);
      this.setSibling(o, this.objChild(dest));
      this.setChild(dest, o);
      this.setParent(o, dest);
    }
    firstPropAddr(o) {
      const a = this.objPropTable(o);
      return a + 1 + this.b(a) * 2;
    }
    // returns address of size byte for property p, or 0
    findProp(o, p) {
      let a = this.firstPropAddr(o);
      for (;;) {
        const sz = this.b(a);
        if (sz === 0) return 0;
        const num = sz & 31;
        if (num === p) return a;
        if (num < p) return 0;
        a += 1 + (sz >> 5) + 1;
      }
    }
    getProp(o, p) {
      const a = this.findProp(o, p);
      if (!a) return this.w(this.objTab + 2 * (p - 1));
      const len = (this.b(a) >> 5) + 1;
      if (len === 1) return this.b(a + 1);
      return this.w(a + 1);
    }
    getPropAddr(o, p) {
      const a = this.findProp(o, p);
      return a ? a + 1 : 0;
    }
    getPropLen(addr) {
      if (!addr) return 0;
      return (this.b(addr - 1) >> 5) + 1;
    }
    getNextProp(o, p) {
      let a;
      if (p === 0) a = this.firstPropAddr(o);
      else {
        a = this.findProp(o, p);
        if (!a) throw new Error('get_next_prop: no such property');
        a += 1 + (this.b(a) >> 5) + 1;
      }
      return this.b(a) & 31;
    }
    putProp(o, p, v) {
      const a = this.findProp(o, p);
      if (!a) throw new Error('put_prop: no such property ' + p + ' on object ' + o);
      const len = (this.b(a) >> 5) + 1;
      if (len === 1) this.sb(a + 1, v);
      else this.sw(a + 1, v);
    }

    /* ---------- output ---------- */
    print(s) {
      if (this.outStreams.memory.length) {
        const t = this.outStreams.memory[this.outStreams.memory.length - 1];
        for (const ch of s) { this.sb(t.table + 2 + t.pos, ch === '\n' ? 13 : ch.charCodeAt(0)); t.pos++; }
        this.sw(t.table, t.pos);
        return;
      }
      if (this.outStreams.screen) this.io.print(s);
    }

    showStatus() {
      const room = this.getVar(16);
      this.io.status(room, this.objName(room), ZMachine.s16(this.getVar(17)), ZMachine.s16(this.getVar(18)), this.timeMode);
    }

    /* ---------- random ---------- */
    random(n) {
      if (n <= 0) { this.rngState = n ? -n : ((Date.now() & 0x7fffffff) || 1); this.rngPredictable = n ? 0 : 0; return 0; }
      // xorshift32
      let x = this.rngState | 0;
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      this.rngState = x;
      return ((x >>> 0) % n) + 1;
    }

    /* ---------- calls ---------- */
    call(routine, args, store) {
      // store: variable number, or -1 for no store (not used in v3 but kept general)
      if (routine === 0) { if (store >= 0) this.setVar(store, 0); return; }
      let a = routine * 2;
      const nlocals = this.b(a++);
      this.frames.push({ retPC: this.pc, store, locals: this.locals, stackBase: this.frameStackBase });
      const locals = new Array(nlocals);
      for (let i = 0; i < nlocals; i++) { locals[i] = this.w(a); a += 2; }
      for (let i = 0; i < args.length && i < nlocals; i++) locals[i] = args[i];
      this.locals = locals;
      this.frameStackBase = this.stack.length;
      this.pc = a;
    }
    ret(val) {
      const f = this.frames.pop();
      if (!f) throw new Error('return from main');
      this.stack.length = this.frameStackBase;
      this.locals = f.locals;
      this.frameStackBase = f.stackBase;
      this.pc = f.retPC;
      if (f.store >= 0) this.setVar(f.store, val);
    }

    /* ---------- instruction helpers ---------- */
    readOperand(type) {
      switch (type) {
        case 0: { const v = this.w(this.pc); this.pc += 2; return v; }
        case 1: return this.b(this.pc++);
        case 2: return this.getVar(this.b(this.pc++));
      }
      return 0;
    }
    readBranch() {
      const b1 = this.b(this.pc++);
      const onTrue = !!(b1 & 0x80);
      let off;
      if (b1 & 0x40) off = b1 & 0x3f;
      else {
        off = ((b1 & 0x3f) << 8) | this.b(this.pc++);
        if (off & 0x2000) off -= 0x4000;
      }
      return { onTrue, off };
    }
    doBranch(br, cond) {
      if (cond !== br.onTrue) return;
      if (br.off === 0) this.ret(0);
      else if (br.off === 1) this.ret(1);
      else this.pc = this.pc + br.off - 2;
    }
    branch(cond) { this.doBranch(this.readBranch(), cond); }
    store(v) { this.setVar(this.b(this.pc++), v); }

    /* ---------- save / restore ---------- */
    snapshot(extra) {
      // dynamic memory only
      const dyn = Array.from(this.mem.subarray(0, this.staticMem));
      return JSON.stringify({
        pc: this.pc, stack: this.stack, frames: this.frames.map(f => ({ retPC: f.retPC, store: f.store, locals: f.locals, stackBase: f.stackBase })),
        locals: this.locals, frameStackBase: this.frameStackBase, dyn, extra: extra || null,
        release: this.w(2), serial: Array.from(this.mem.subarray(0x12, 0x18)),
      });
    }
    restoreSnapshot(json) {
      const s = JSON.parse(json);
      if (s.release !== this.w(2)) throw new Error('save is for a different release');
      for (let i = 0; i < s.dyn.length; i++) this.mem[i] = s.dyn[i];
      // keep interpreter flags
      this.mem[1] = (this.mem[1] & 0x8f) | 0x20;
      this.pc = s.pc; this.stack = s.stack; this.frames = s.frames; this.locals = s.locals; this.frameStackBase = s.frameStackBase;
      return s.extra;
    }

    /* ---------- input ---------- */
    tokenise(text, parseAddr, textAddr) {
      const seps = this.separators();
      const maxWords = this.b(parseAddr);
      const words = [];
      let i = 0;
      while (i < text.length) {
        if (text[i] === ' ') { i++; continue; }
        let start = i;
        if (seps.includes(text[i])) { i++; }
        else { while (i < text.length && text[i] !== ' ' && !seps.includes(text[i])) i++; }
        words.push({ start, word: text.slice(start, i) });
      }
      const n = Math.min(words.length, maxWords);
      this.sb(parseAddr + 1, n);
      for (let k = 0; k < n; k++) {
        const w = words[k];
        const a = parseAddr + 2 + k * 4;
        this.sw(a, this.lookupDict(w.word));
        this.sb(a + 2, w.word.length);
        this.sb(a + 3, w.start + 1);
      }
    }

    // Called by the UI with the player's line of input.
    input(line) {
      if (!this.waiting) return;
      const { text, parse } = this.waiting;
      this.waiting = null;
      const maxLen = this.b(text);
      let s = line.toLowerCase().replace(/[^\x20-\x7e]/g, '').slice(0, maxLen);
      for (let i = 0; i < s.length; i++) this.sb(text + 1 + i, s.charCodeAt(i));
      this.sb(text + 1 + s.length, 0);
      this.tokenise(s, parse, text);
      this.run();
    }

    /* ---------- main loop ---------- */
    run() {
      try {
        while (!this.waiting && !this.quit) this.step();
      } catch (e) {
        this.io.print('\n[Interpreter error: ' + e.message + ']\n');
        console.error(e);
        this.quit = true;
      }
      if (this.quit && this.io.onQuit) this.io.onQuit();
    }

    step() {
      const opbyte = this.b(this.pc++);
      let ops = [];
      let opcode, form;
      if (opbyte < 0x80) { // long form, 2OP
        form = '2OP'; opcode = opbyte & 0x1f;
        ops.push(this.readOperand(opbyte & 0x40 ? 2 : 1));
        ops.push(this.readOperand(opbyte & 0x20 ? 2 : 1));
      } else if (opbyte < 0xc0) { // short form
        const t = (opbyte >> 4) & 3;
        opcode = opbyte & 0x0f;
        if (t === 3) form = '0OP';
        else { form = '1OP'; ops.push(this.readOperand(t)); }
      } else { // variable form
        form = (opbyte & 0x20) ? 'VAR' : '2OP';
        opcode = opbyte & 0x1f;
        const types = this.b(this.pc++);
        for (let sh = 6; sh >= 0; sh -= 2) {
          const t = (types >> sh) & 3;
          if (t === 3) break;
          ops.push(this.readOperand(t));
        }
      }
      switch (form) {
        case '2OP': return this.exec2OP(opcode, ops);
        case '1OP': return this.exec1OP(opcode, ops[0]);
        case '0OP': return this.exec0OP(opcode);
        case 'VAR': return this.execVAR(opcode, ops);
      }
    }

    exec2OP(op, o) {
      const a = o[0], b = o[1];
      const s16 = ZMachine.s16;
      switch (op) {
        case 1: { // je
          let r = false;
          for (let i = 1; i < o.length; i++) if (o[i] === a) { r = true; break; }
          return this.branch(r);
        }
        case 2: return this.branch(s16(a) < s16(b));
        case 3: return this.branch(s16(a) > s16(b));
        case 4: { const v = (s16(this.getVarInd(a)) - 1); this.setVarInd(a, v); return this.branch(v < s16(b)); }
        case 5: { const v = (s16(this.getVarInd(a)) + 1); this.setVarInd(a, v); return this.branch(v > s16(b)); }
        case 6: return this.branch(this.objParent(a) === b);
        case 7: return this.branch((a & b) === b);
        case 8: return this.store(a | b);
        case 9: return this.store(a & b);
        case 10: return this.branch(this.testAttr(a, b));
        case 11: this.setAttr(a, b); return;
        case 12: this.clearAttr(a, b); return;
        case 13: this.setVarInd(a, b); return;
        case 14: this.insertObj(a, b); return;
        case 15: return this.store(this.w((a + 2 * b) & 0xffff));
        case 16: return this.store(this.b((a + b) & 0xffff));
        case 17: return this.store(this.getProp(a, b));
        case 18: return this.store(this.getPropAddr(a, b));
        case 19: return this.store(this.getNextProp(a, b));
        case 20: return this.store(s16(a) + s16(b));
        case 21: return this.store(s16(a) - s16(b));
        case 22: return this.store(Math.imul(s16(a), s16(b)));
        case 23: { if (s16(b) === 0) throw new Error('division by zero'); return this.store(Math.trunc(s16(a) / s16(b))); }
        case 24: { if (s16(b) === 0) throw new Error('division by zero'); return this.store(s16(a) % s16(b)); }
        default: throw new Error('unknown 2OP opcode ' + op);
      }
    }

    exec1OP(op, a) {
      const s16 = ZMachine.s16;
      switch (op) {
        case 0: return this.branch(a === 0);
        case 1: { const s = this.objSibling(a); this.store(s); return this.branch(s !== 0); }
        case 2: { const c = this.objChild(a); this.store(c); return this.branch(c !== 0); }
        case 3: return this.store(this.objParent(a));
        case 4: return this.store(this.getPropLen(a));
        case 5: this.setVarInd(a, s16(this.getVarInd(a)) + 1); return;
        case 6: this.setVarInd(a, s16(this.getVarInd(a)) - 1); return;
        case 7: this.print(this.decodeString(a).text); return;
        case 9: this.removeObj(a); return;
        case 10: this.print(this.objName(a)); return;
        case 11: return this.ret(a);
        case 12: this.pc = this.pc + s16(a) - 2; return;
        case 13: this.print(this.decodeString(a * 2).text); return;
        case 14: return this.store(this.getVarInd(a));
        case 15: return this.store(~a);
        default: throw new Error('unknown 1OP opcode ' + op);
      }
    }

    exec0OP(op) {
      switch (op) {
        case 0: return this.ret(1);
        case 1: return this.ret(0);
        case 2: { const r = this.decodeString(this.pc); this.pc = r.next; this.print(r.text); return; }
        case 3: { const r = this.decodeString(this.pc); this.pc = r.next; this.print(r.text + '\n'); return this.ret(1); }
        case 4: return;
        case 5: { // save
          const br = this.readBranch();
          let ok = false;
          try {
            const blob = this.snapshot({ br });
            ok = !!(this.io.saveData && this.io.saveData(blob));
          } catch (e) { ok = false; }
          return this.doBranch(br, ok);
        }
        case 6: { // restore
          const br = this.readBranch();
          let blob = null;
          try { blob = this.io.loadData ? this.io.loadData() : null; } catch (e) { blob = null; }
          if (!blob) return this.doBranch(br, false);
          try {
            const extra = this.restoreSnapshot(blob);
            // continue as though the original save had just succeeded
            if (extra && extra.br) this.doBranch(extra.br, true);
            return;
          } catch (e) {
            return this.doBranch(br, false);
          }
        }
        case 7: { // restart
          const io = this.io; const story = this.story;
          this.reset();
          if (io.onRestart) io.onRestart();
          return;
        }
        case 8: return this.ret(this.getVar(0));
        case 9: this.getVar(0); return;
        case 10: this.quit = true; return;
        case 11: this.print('\n'); return;
        case 12: this.showStatus(); return;
        case 13: { // verify
          let sum = 0;
          for (let i = 0x40; i < this.story.length; i++) sum = (sum + this.story[i]) & 0xffff;
          return this.branch(sum === this.w(0x1c));
        }
        default: throw new Error('unknown 0OP opcode ' + op);
      }
    }

    execVAR(op, o) {
      const s16 = ZMachine.s16;
      switch (op) {
        case 0: { const store = this.b(this.pc++); return this.call(o[0], o.slice(1), store); }
        case 1: this.sw((o[0] + 2 * o[1]) & 0xffff, o[2]); return;
        case 2: this.sb((o[0] + o[1]) & 0xffff, o[2]); return;
        case 3: this.putProp(o[0], o[1], o[2]); return;
        case 4: { // sread
          this.showStatus();
          this.waiting = { text: o[0], parse: o[1] };
          if (this.io.onRead) this.io.onRead();
          return;
        }
        case 5: this.print(String.fromCharCode(o[0])); return;
        case 6: this.print(String(s16(o[0]))); return;
        case 7: return this.store(this.random(s16(o[0])));
        case 8: this.stack.push(o[0]); return;
        case 9: this.setVarInd(o[0], this.getVar(0)); return;
        case 10: return; // split_window
        case 11: return; // set_window
        case 13: return; // erase_window
        case 14: return; // erase_line
        case 15: return; // set_cursor
        case 16: return; // get_cursor
        case 17: return; // set_text_style
        case 18: return; // buffer_mode
        case 19: { // output_stream
          const n = s16(o[0]);
          if (n === 1) this.outStreams.screen = true;
          else if (n === -1) this.outStreams.screen = false;
          else if (n === 3) { this.outStreams.memory.push({ table: o[1], pos: 0 }); this.sw(o[1], 0); }
          else if (n === -3) this.outStreams.memory.pop();
          return;
        }
        case 20: return; // input_stream
        case 21: if (this.io.sound) this.io.sound(o[0], o[1]); return; // sound_effect
        default: throw new Error('unknown VAR opcode ' + op);
      }
    }
  }

  global.ZMachine = ZMachine;
})(typeof window !== 'undefined' ? window : globalThis);
