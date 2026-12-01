/* Minimal Z-machine interpreter in plain JavaScript: versions 3, 4, 5 and 8.
 * Enough to run Infocom v3 story files (Zork I-III) and Inform-compiled v5 games (ZDungeon).
 *
 * io interface:
 *   io.print(text)                              - output text
 *   io.status(roomObj, roomName, a, b, timeMode, text)
 *        - status line: v3 gives score/moves (or hours/minutes); v4+ games draw their own
 *          status line, which arrives as `text` (the part after the room name)
 *   io.saveData(blob) / io.loadData() -> blob|null   (optional)
 *   io.clear()                                  - optional, erase the screen (v5 erase_window)
 *   io.onRead(), io.onRestart(), io.onQuit()    - optional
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
      if (![3, 4, 5, 8].includes(this.version)) throw new Error('Unsupported story file version ' + this.version + ' (3, 4, 5 and 8 are supported)');
      this.v3 = this.version === 3;
      this.pk = this.version <= 3 ? 2 : this.version <= 5 ? 4 : 8;   // packed address multiplier
      this.dictAddr = this.w(0x08);
      this.objTab = this.w(0x0a);
      this.globals = this.w(0x0c);
      this.staticMem = this.w(0x0e);
      this.abbrevTab = this.w(0x18);
      this.loadAlphabet();
      this.setHeader();
      this.pc = this.w(0x06);
      this.stack = [];
      this.frames = []; // {retPC, store, locals, stackBase, argc}
      this.locals = [];  // current frame locals
      this.argc = 0;
      this.frameStackBase = 0;
      this.waiting = null; // {text, parse, store} (line) or {char: true, store} (single key) while waiting for input
      this.quit = false;
      this.outStreams = { screen: true, memory: [] }; // memory: stack of {table, pos}
      this.window = 0;            // 0 = main window, 1 = upper (status) window
      this.statusSegs = [];       // text printed to the upper window, split at set_cursor
      this.statusLine = null;     // last completed upper-window contents
      this.undo = null;
      this.rngState = (Date.now() & 0x7fffffff) || 1;
      this.timeMode = this.v3 && !!(m[1] & 2);
    }

    // Header fields the interpreter owns (flags and screen model). Also reapplied after a restore.
    setHeader() {
      const m = this.mem;
      if (this.v3) {
        // flags1: status line available, screen splitting available, fixed font off
        m[1] = (m[1] & 0x8f) | 0x20;
        return;
      }
      m[1] = 0x1c;                       // no colours, bold/italic/fixed available, no sound, no timed input
      m[0x11] &= ~(0x08 | 0x20 | 0x80);  // no pictures, mouse or sound; undo (0x10) is supported
      m[0x1e] = 6; m[0x1f] = 0x41;       // interpreter number / version
      m[0x20] = 255; m[0x21] = 80;       // screen height (infinite) and width in characters
      this.sw(0x22, 80); this.sw(0x24, 255);
      m[0x26] = 1; m[0x27] = 1;          // font width / height
      m[0x2c] = 2; m[0x2d] = 9;          // default background / foreground colours
      this.sw(0x32, 0x0100);             // standard 1.0
    }

    loadAlphabet() {
      this.alpha = [A0, A1, A2];
      const t = this.version >= 5 ? this.w(0x34) : 0;
      if (!t) return;
      const rows = [];
      for (let r = 0; r < 3; r++) {
        let s = '';
        for (let i = 0; i < 26; i++) s += String.fromCharCode(this.b(t + r * 26 + i));
        rows.push(s);
      }
      rows[2] = ' \n' + rows[2].slice(2);   // positions 6 and 7 of A2 are always escape / newline
      this.alpha = rows;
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
    decodeString(addr) {
      // returns {text, next}
      let out = '';
      let shift = 0, abbr = 0, zscii = -1, zsciiHi = 0;
      let a = addr;
      const [al0, al1, al2] = this.alpha;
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
            if (al === 0) out += al0[c - 6];
            else if (al === 1) out += al1[c - 6];
            else {
              if (c === 6) { zscii = 1; }
              else if (c === 7) out += '\n';
              else out += al2[c - 6];
            }
          }
          shift = 0;
        }
        if (x & 0x8000) break;
      }
      return { text: out, next: a };
    }

    encodeWord(str) {
      // v3: 6 z-chars into 2 words; v4+: 9 z-chars into 3 words
      const n = this.v3 ? 6 : 9;
      const codes = [];
      const [al0, , al2] = this.alpha;
      for (const ch of str) {
        if (codes.length >= n) break;
        let i = al0.indexOf(ch);
        if (i >= 0) { codes.push(i + 6); continue; }
        i = al2.indexOf(ch);
        if (i >= 2 && ch !== ' ' && ch !== '\n') { codes.push(5, i + 6); continue; }
        const z = ch.charCodeAt(0) & 0xff;
        codes.push(5, 6, (z >> 5) & 31, z & 31);
      }
      while (codes.length < n) codes.push(5);
      codes.length = n;
      const words = [];
      for (let i = 0; i < n; i += 3) words.push((codes[i] << 10) | (codes[i + 1] << 5) | codes[i + 2]);
      words[words.length - 1] |= 0x8000;
      return words;
    }

    lookupDict(word, dict) {
      const d = dict || this.dictAddr;
      const nsep = this.b(d);
      const entryLen = this.b(d + 1 + nsep);
      const n = this.w(d + 2 + nsep);
      const base = d + 4 + nsep;
      const enc = this.encodeWord(word);
      const cmpAt = (a) => {
        for (let i = 0; i < enc.length; i++) { const c = this.w(a + 2 * i) - enc[i]; if (c) return c; }
        return 0;
      };
      // binary search (dictionary is sorted)
      let lo = 0, hi = n - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const a = base + mid * entryLen;
        const cmp = cmpAt(a);
        if (cmp === 0) return a;
        if (cmp < 0) lo = mid + 1; else hi = mid - 1;
      }
      return 0;
    }

    separators(dict) {
      const d = dict || this.dictAddr;
      const n = this.b(d);
      let s = '';
      for (let i = 0; i < n; i++) s += String.fromCharCode(this.b(d + 1 + i));
      return s;
    }

    /* ---------- objects (v3: 9-byte entries, 31 attributes; v4+: 14-byte entries, 48 attributes) ---------- */
    objAddr(o) { return this.v3 ? this.objTab + 62 + (o - 1) * 9 : this.objTab + 126 + (o - 1) * 14; }
    objParent(o) { return this.v3 ? this.b(this.objAddr(o) + 4) : this.w(this.objAddr(o) + 6); }
    objSibling(o) { return this.v3 ? this.b(this.objAddr(o) + 5) : this.w(this.objAddr(o) + 8); }
    objChild(o) { return this.v3 ? this.b(this.objAddr(o) + 6) : this.w(this.objAddr(o) + 10); }
    setParent(o, v) { if (this.v3) this.sb(this.objAddr(o) + 4, v); else this.sw(this.objAddr(o) + 6, v); }
    setSibling(o, v) { if (this.v3) this.sb(this.objAddr(o) + 5, v); else this.sw(this.objAddr(o) + 8, v); }
    setChild(o, v) { if (this.v3) this.sb(this.objAddr(o) + 6, v); else this.sw(this.objAddr(o) + 10, v); }
    objPropTable(o) { return this.w(this.objAddr(o) + (this.v3 ? 7 : 12)); }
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
    // property entry at size-byte address a: {num, len, data (address of first data byte), next (address of next entry)}
    propInfo(a) {
      const sz = this.b(a);
      if (this.v3) { const len = (sz >> 5) + 1; return { num: sz & 31, len, data: a + 1, next: a + 1 + len }; }
      if (sz & 0x80) { const len = (this.b(a + 1) & 63) || 64; return { num: sz & 63, len, data: a + 2, next: a + 2 + len }; }
      const len = (sz & 0x40) ? 2 : 1;
      return { num: sz & 63, len, data: a + 1, next: a + 1 + len };
    }
    // returns the property entry for property p of object o, or null
    findProp(o, p) {
      let a = this.firstPropAddr(o);
      for (;;) {
        if (this.b(a) === 0) return null;
        const pi = this.propInfo(a);
        if (pi.num === p) return pi;
        if (pi.num < p) return null;
        a = pi.next;
      }
    }
    getProp(o, p) {
      const pi = this.findProp(o, p);
      if (!pi) return this.w(this.objTab + 2 * (p - 1));
      if (pi.len === 1) return this.b(pi.data);
      return this.w(pi.data);
    }
    getPropAddr(o, p) {
      const pi = this.findProp(o, p);
      return pi ? pi.data : 0;
    }
    getPropLen(addr) {
      if (!addr) return 0;
      if (this.v3) return (this.b(addr - 1) >> 5) + 1;
      const sz = this.b(addr - 1);
      if (sz & 0x80) return (sz & 63) || 64;   // second size byte: its low 6 bits are the length
      return (sz & 0x40) ? 2 : 1;
    }
    getNextProp(o, p) {
      let a;
      if (p === 0) a = this.firstPropAddr(o);
      else {
        const pi = this.findProp(o, p);
        if (!pi) throw new Error('get_next_prop: no such property');
        a = pi.next;
      }
      return this.b(a) ? this.propInfo(a).num : 0;
    }
    putProp(o, p, v) {
      const pi = this.findProp(o, p);
      if (!pi) throw new Error('put_prop: no such property ' + p + ' on object ' + o);
      if (pi.len === 1) this.sb(pi.data, v);
      else this.sw(pi.data, v);
    }

    /* ---------- output ---------- */
    print(s) {
      if (this.outStreams.memory.length) {
        const t = this.outStreams.memory[this.outStreams.memory.length - 1];
        for (const ch of s) { this.sb(t.table + 2 + t.pos, ch === '\n' ? 13 : ch.charCodeAt(0)); t.pos++; }
        this.sw(t.table, t.pos);
        return;
      }
      if (this.window === 1) { this.statusSegs[this.statusSegs.length - 1] += s; return; }
      if (this.outStreams.screen) this.io.print(s);
    }
    setWindow(n) {
      if (n === 1 && this.window !== 1) { this.statusSegs = ['']; }
      if (n === 0 && this.window === 1) {
        const segs = this.statusSegs.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
        this.statusLine = { room: segs[0] || '', text: segs.slice(1).join('  ') };
      }
      this.window = n;
    }

    showStatus() {
      const room = this.getVar(16);
      if (this.v3) {
        this.io.status(room, this.objName(room), ZMachine.s16(this.getVar(17)), ZMachine.s16(this.getVar(18)), this.timeMode);
        return;
      }
      const sl = this.statusLine || { room: this.objName(room), text: '' };
      this.io.status(room, sl.room || this.objName(room), 0, 0, false, sl.text);
    }

    /* ---------- random ---------- */
    random(n) {
      if (n <= 0) { this.rngState = n ? -n : ((Date.now() & 0x7fffffff) || 1); return 0; }
      // xorshift32
      let x = this.rngState | 0;
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      this.rngState = x;
      return ((x >>> 0) % n) + 1;
    }

    /* ---------- calls ---------- */
    call(routine, args, store) {
      // store: variable number, or -1 for no store
      if (routine === 0) { if (store >= 0) this.setVar(store, 0); return; }
      let a = routine * this.pk;
      const nlocals = this.b(a++);
      this.frames.push({ retPC: this.pc, store, locals: this.locals, stackBase: this.frameStackBase, argc: this.argc });
      const locals = new Array(nlocals).fill(0);
      if (this.version <= 4) for (let i = 0; i < nlocals; i++) { locals[i] = this.w(a); a += 2; }
      for (let i = 0; i < args.length && i < nlocals; i++) locals[i] = args[i];
      this.locals = locals;
      this.argc = args.length;
      this.frameStackBase = this.stack.length;
      this.pc = a;
    }
    popFrame() {
      const f = this.frames.pop();
      if (!f) throw new Error('return from main');
      this.stack.length = this.frameStackBase;
      this.locals = f.locals;
      this.frameStackBase = f.stackBase;
      this.argc = f.argc;
      this.pc = f.retPC;
      return f;
    }
    ret(val) {
      const f = this.popFrame();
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
    readOperandsFromTypes(nbytes, ops) {
      // all the type bytes come first, then the operands
      const types = [];
      for (let k = 0; k < nbytes; k++) {
        const tb = this.b(this.pc++);
        for (let sh = 6; sh >= 0; sh -= 2) types.push((tb >> sh) & 3);
      }
      for (const t of types) {
        if (t === 3) break;
        ops.push(this.readOperand(t));
      }
      return ops;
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
    snapshotObj(extra) {
      // dynamic memory only
      return {
        pc: this.pc, stack: this.stack.slice(), frames: this.frames.map(f => ({ retPC: f.retPC, store: f.store, locals: f.locals.slice(), stackBase: f.stackBase, argc: f.argc })),
        locals: this.locals.slice(), argc: this.argc, frameStackBase: this.frameStackBase,
        dyn: Array.from(this.mem.subarray(0, this.staticMem)), extra: extra || null,
        release: this.w(2), serial: Array.from(this.mem.subarray(0x12, 0x18)),
      };
    }
    restoreObj(s) {
      if (s.release !== this.w(2)) throw new Error('save is for a different release');
      for (let i = 0; i < s.dyn.length; i++) this.mem[i] = s.dyn[i];
      this.setHeader();   // keep interpreter-owned header fields
      this.pc = s.pc; this.stack = s.stack.slice(); this.frames = s.frames.map(f => ({ ...f, locals: f.locals.slice() }));
      this.locals = s.locals.slice(); this.argc = s.argc || 0; this.frameStackBase = s.frameStackBase;
      this.window = 0;
      return s.extra;
    }
    snapshot(extra) { return JSON.stringify(this.snapshotObj(extra)); }
    restoreSnapshot(json) { return this.restoreObj(JSON.parse(json)); }

    /* ---------- input ---------- */
    tokenise(text, parseAddr, textAddr, dict) {
      const seps = this.separators(dict);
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
      const textOffset = this.v3 ? 1 : 2;   // where the text starts inside the text buffer
      for (let k = 0; k < n; k++) {
        const w = words[k];
        const a = parseAddr + 2 + k * 4;
        this.sw(a, this.lookupDict(w.word, dict));
        this.sb(a + 2, w.word.length);
        this.sb(a + 3, w.start + textOffset);
      }
    }
    // text currently in a text buffer (v5 keeps a length byte, v3 a terminator)
    bufferText(text) {
      let s = '';
      if (this.v3) { for (let a = text + 1; this.b(a); a++) s += String.fromCharCode(this.b(a)); }
      else { const n = this.b(text + 1); for (let i = 0; i < n; i++) s += String.fromCharCode(this.b(text + 2 + i)); }
      return s;
    }

    // Called by the UI with the player's line of input (for read_char, its first character is used).
    input(line) {
      if (!this.waiting) return;
      const wt = this.waiting;
      this.waiting = null;
      if (wt.char) {
        const code = line.length ? line.charCodeAt(0) : 13;
        this.setVar(wt.store, code === 10 ? 13 : code);
        this.run();
        return;
      }
      const { text, parse } = wt;
      const maxLen = this.b(text);
      let s = line.toLowerCase().replace(/[^\x20-\x7e]/g, '').slice(0, maxLen);
      if (this.v3) {
        for (let i = 0; i < s.length; i++) this.sb(text + 1 + i, s.charCodeAt(i));
        this.sb(text + 1 + s.length, 0);
      } else {
        this.sb(text + 1, s.length);
        for (let i = 0; i < s.length; i++) this.sb(text + 2 + i, s.charCodeAt(i));
      }
      if (parse) this.tokenise(s, parse, text);
      if (wt.store >= 0) this.setVar(wt.store, 13);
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
      if (opbyte === 0xbe && this.version >= 5) { // extended form
        form = 'EXT'; opcode = this.b(this.pc++);
        this.readOperandsFromTypes(1, ops);
      } else if (opbyte < 0x80) { // long form, 2OP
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
        this.readOperandsFromTypes((opbyte === 0xec || opbyte === 0xfa) ? 2 : 1, ops);   // call_vs2 / call_vn2 take up to 8 operands
      }
      switch (form) {
        case '2OP': return this.exec2OP(opcode, ops);
        case '1OP': return this.exec1OP(opcode, ops[0]);
        case '0OP': return this.exec0OP(opcode);
        case 'VAR': return this.execVAR(opcode, ops);
        case 'EXT': return this.execEXT(opcode, ops);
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
        case 15: return this.store(this.w((a + 2 * s16(b)) & 0xffff));
        case 16: return this.store(this.b((a + s16(b)) & 0xffff));
        case 17: return this.store(this.getProp(a, b));
        case 18: return this.store(this.getPropAddr(a, b));
        case 19: return this.store(this.getNextProp(a, b));
        case 20: return this.store(s16(a) + s16(b));
        case 21: return this.store(s16(a) - s16(b));
        case 22: return this.store(Math.imul(s16(a), s16(b)));
        case 23: { if (s16(b) === 0) throw new Error('division by zero'); return this.store(Math.trunc(s16(a) / s16(b))); }
        case 24: { if (s16(b) === 0) throw new Error('division by zero'); return this.store(s16(a) % s16(b)); }
        case 25: { const store = this.b(this.pc++); return this.call(a, [b], store); }   // call_2s
        case 26: return this.call(a, [b], -1);                                           // call_2n
        case 27: return;                                                                 // set_colour
        case 28: { // throw value, frame
          while (this.frames.length > b) this.popFrame();
          return this.ret(a);
        }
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
        case 8: { const store = this.b(this.pc++); return this.call(a, [], store); }   // call_1s
        case 9: this.removeObj(a); return;
        case 10: this.print(this.objName(a)); return;
        case 11: return this.ret(a);
        case 12: this.pc = this.pc + s16(a) - 2; return;
        case 13: this.print(this.decodeString(a * this.pk).text); return;
        case 14: return this.store(this.getVarInd(a));
        case 15: if (this.version >= 5) return this.call(a, [], -1); return this.store(~a);   // call_1n / not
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
        case 5: { // save (v3: branch; v4: store)
          if (this.version >= 5) throw new Error('illegal 0OP save in v5');
          if (this.version === 4) { const store = this.b(this.pc++); return this.setVar(store, this.doSave({ store }) ? 1 : 0); }
          const br = this.readBranch();
          return this.doBranch(br, this.doSave({ br }));
        }
        case 6: { // restore
          if (this.version >= 5) throw new Error('illegal 0OP restore in v5');
          if (this.version === 4) { const store = this.b(this.pc++); const extra = this.doRestore(); if (extra) { this.setVar(extra.store, 2); return; } return this.setVar(store, 0); }
          const br = this.readBranch();
          const extra = this.doRestore();
          if (extra) { if (extra.br) this.doBranch(extra.br, true); return; }   // continue as though the original save had just succeeded
          return this.doBranch(br, false);
        }
        case 7: { // restart
          const io = this.io;
          this.reset();
          if (io.onRestart) io.onRestart();
          return;
        }
        case 8: return this.ret(this.getVar(0));
        case 9: if (this.version >= 5) return this.store(this.frames.length); this.getVar(0); return;   // catch / pop
        case 10: this.quit = true; return;
        case 11: this.print('\n'); return;
        case 12: if (this.v3) this.showStatus(); return;
        case 13: { // verify
          let sum = 0;
          for (let i = 0x40; i < this.story.length; i++) sum = (sum + this.story[i]) & 0xffff;
          return this.branch(sum === this.w(0x1c));
        }
        case 15: return this.branch(true);   // piracy
        default: throw new Error('unknown 0OP opcode ' + op);
      }
    }

    doSave(extra) {
      try { return !!(this.io.saveData && this.io.saveData(this.snapshot(extra))); } catch (e) { return false; }
    }
    // restores the saved game; returns its `extra` record, or null when there is nothing to restore
    doRestore() {
      let blob = null;
      try { blob = this.io.loadData ? this.io.loadData() : null; } catch (e) { blob = null; }
      if (!blob) return null;
      try { return this.restoreSnapshot(blob) || {}; } catch (e) { return null; }
    }

    execVAR(op, o) {
      const s16 = ZMachine.s16;
      switch (op) {
        case 0: { const store = this.b(this.pc++); return this.call(o[0], o.slice(1), store); }
        case 1: this.sw((o[0] + 2 * s16(o[1])) & 0xffff, o[2]); return;
        case 2: this.sb((o[0] + s16(o[1])) & 0xffff, o[2]); return;
        case 3: this.putProp(o[0], o[1], o[2]); return;
        case 4: { // sread / aread
          const store = this.version >= 5 ? this.b(this.pc++) : -1;
          this.showStatus();
          this.waiting = { text: o[0], parse: o[1] || 0, store };
          if (this.io.onRead) this.io.onRead();
          return;
        }
        case 5: this.print(String.fromCharCode(o[0])); return;
        case 6: this.print(String(s16(o[0]))); return;
        case 7: return this.store(this.random(s16(o[0])));
        case 8: this.stack.push(o[0]); return;
        case 9: this.setVarInd(o[0], this.getVar(0)); return;
        case 10: return; // split_window
        case 11: this.setWindow(o[0]); return;
        case 12: { const store = this.b(this.pc++); return this.call(o[0], o.slice(1), store); }   // call_vs2
        case 13: if (s16(o[0]) < 0 || o[0] === 0) { if (this.io.clear) this.io.clear(); } return;   // erase_window
        case 14: return; // erase_line
        case 15: if (this.window === 1) this.statusSegs.push(''); return;   // set_cursor: a new piece of the status line
        case 16: this.sw(o[0], 1); this.sw(o[0] + 2, 1); return;             // get_cursor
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
        case 22: { // read_char
          const store = this.b(this.pc++);
          this.showStatus();
          this.waiting = { char: true, store };
          if (this.io.onRead) this.io.onRead();
          return;
        }
        case 23: { // scan_table x table len form -> (result) ?(label)
          const form = o.length > 3 ? o[3] : 0x82;
          const words = !!(form & 0x80), size = form & 0x7f;
          let found = 0;
          for (let i = 0, a = o[1]; i < o[2]; i++, a += size) {
            const v = words ? this.w(a) : this.b(a);
            if (v === o[0]) { found = a; break; }
          }
          this.store(found);
          return this.branch(found !== 0);
        }
        case 24: return this.store(~o[0]);                                    // not
        case 25: return this.call(o[0], o.slice(1), -1);                      // call_vn
        case 26: return this.call(o[0], o.slice(1), -1);                      // call_vn2
        case 27: { // tokenise text parse dictionary flag
          this.tokenise(this.bufferText(o[0]), o[1], o[0], o[2] || 0);
          return;
        }
        case 28: { // encode_text zscii-text length from coded-text
          let s = '';
          for (let i = 0; i < o[1]; i++) s += String.fromCharCode(this.b(o[0] + o[2] + i));
          const enc = this.encodeWord(s);
          for (let i = 0; i < enc.length; i++) this.sw(o[3] + 2 * i, enc[i]);
          return;
        }
        case 29: { // copy_table first second size
          const first = o[0], second = o[1], size = s16(o[2]);
          if (second === 0) { for (let i = 0; i < size; i++) this.sb(first + i, 0); return; }
          const n = Math.abs(size);
          const tmp = Array.from(this.mem.subarray(first, first + n));
          for (let i = 0; i < n; i++) this.sb(second + i, tmp[i]);
          return;
        }
        case 30: { // print_table zscii-text width height skip
          const width = o[1], height = o.length > 2 ? o[2] : 1, skip = o.length > 3 ? o[3] : 0;
          let a = o[0];
          for (let r = 0; r < height; r++) {
            let line = '';
            for (let c = 0; c < width; c++) line += String.fromCharCode(this.b(a++));
            this.print(line + (r < height - 1 ? '\n' : ''));
            a += skip;
          }
          return;
        }
        case 31: return this.branch(this.argc >= o[0]);                       // check_arg_count
        default: throw new Error('unknown VAR opcode ' + op);
      }
    }

    execEXT(op, o) {
      const s16 = ZMachine.s16;
      switch (op) {
        case 0: { const store = this.b(this.pc++); return this.setVar(store, this.doSave({ store }) ? 1 : 0); }   // save -> 1 ok, and 2 when restored
        case 1: { const store = this.b(this.pc++); const extra = this.doRestore(); if (extra) { this.setVar(extra.store, 2); return; } return this.setVar(store, 0); }
        case 2: { const n = s16(o[1]); return this.store(n >= 0 ? (o[0] << n) & 0xffff : o[0] >>> -n); }        // log_shift
        case 3: { const n = s16(o[1]); return this.store(n >= 0 ? (s16(o[0]) << n) & 0xffff : s16(o[0]) >> -n); } // art_shift
        case 4: return this.store(1);                                                                            // set_font: only font 1
        case 9: { const store = this.b(this.pc++); this.undo = this.snapshotObj({ store }); return this.setVar(store, 1); }  // save_undo
        case 10: { // restore_undo
          const store = this.b(this.pc++);
          if (!this.undo) return this.setVar(store, 0);
          const extra = this.restoreObj(this.undo);
          return this.setVar(extra.store, 2);
        }
        case 11: this.print(String.fromCharCode(o[0])); return;   // print_unicode
        case 12: return this.store(o[0] < 128 ? 3 : 0);           // check_unicode
        case 13: return;                                          // set_true_colour
        default: throw new Error('unknown EXT opcode ' + op);
      }
    }
  }

  global.ZMachine = ZMachine;
})(typeof window !== 'undefined' ? window : globalThis);
