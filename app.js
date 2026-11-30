(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  /* ======================= CRT output ======================= */
  const out = $('out'), screen = $('screen'), cursor = $('cursor');
  const statusRoom = $('status-room'), statusScore = $('status-score');
  const inputSpan = document.createElement('span');
  inputSpan.id = 'inline-input';
  cursor.parentNode.insertBefore(inputSpan, cursor);

  let pending = '', flushScheduled = false;
  function print(s) {
    pending += s;
    if (!flushScheduled) { flushScheduled = true; requestAnimationFrame(flush); }
  }
  function flush() {
    flushScheduled = false;
    if (pending) {
      out.textContent += pending;
      pending = '';
      if (out.textContent.length > 80000) out.textContent = out.textContent.slice(-50000);
    }
    screen.scrollTop = screen.scrollHeight;
  }
  function clearScreen() { pending = ''; out.textContent = ''; }

  /* ======================= Map ======================= */
  const vp = $('map-viewport'), world = $('map-world'), img = $('map-img'), beacon = $('beacon');
  const mapRoom = $('map-room'), mapZoom = $('map-zoom');
  const M = {
    scale: 1, tx: 0, ty: 0, fit: 0.1, maxScale: 3,
    follow: true, pos: null, ready: false,
  };
  const ZOOM_STEP = 1.6;

  function fitScale() { return Math.min(vp.clientWidth / img.naturalWidth, vp.clientHeight / img.naturalHeight); }
  function clampView() {
    const vw = vp.clientWidth, vh = vp.clientHeight;
    const w = img.naturalWidth * M.scale, h = img.naturalHeight * M.scale;
    if (w <= vw) M.tx = (vw - w) / 2; else M.tx = Math.min(0, Math.max(vw - w, M.tx));
    if (h <= vh) M.ty = (vh - h) / 2; else M.ty = Math.min(0, Math.max(vh - h, M.ty));
  }
  function applyView(animate) {
    if (!M.ready) return;
    clampView();
    world.classList.toggle('animate', !!animate);
    world.style.transform = `translate(${M.tx}px, ${M.ty}px) scale(${M.scale})`;
    beacon.style.transform = `scale(${1 / M.scale})`;
    mapZoom.textContent = (M.scale / M.fit).toFixed(1).replace(/\.0$/, '') + '×';
  }
  function zoomAt(factor, cx, cy, animate) {
    const ns = Math.min(M.maxScale, Math.max(M.fit, M.scale * factor));
    const k = ns / M.scale;
    M.tx = cx - (cx - M.tx) * k;
    M.ty = cy - (cy - M.ty) * k;
    M.scale = ns;
    applyView(animate);
  }
  function centerOn(x, y, animate) {
    M.tx = vp.clientWidth / 2 - x * M.scale;
    M.ty = vp.clientHeight / 2 - y * M.scale;
    applyView(animate);
  }
  function setFollow(on) {
    M.follow = on;
    $('zoom-me').classList.toggle('on', on);
    if (on && M.pos) centerOn(M.pos.x, M.pos.y, true);
  }
  function beaconScreenPoint() {
    if (!M.pos) return { x: vp.clientWidth / 2, y: vp.clientHeight / 2 };
    return { x: M.tx + M.pos.x * M.scale, y: M.ty + M.pos.y * M.scale };
  }
  function zoomStep(dir) {
    const p = M.follow ? beaconScreenPoint() : { x: vp.clientWidth / 2, y: vp.clientHeight / 2 };
    zoomAt(dir > 0 ? ZOOM_STEP : 1 / ZOOM_STEP, p.x, p.y, true);
    if (M.follow && M.pos) centerOn(M.pos.x, M.pos.y, true);
  }
  function setRoom(objNum, name) {
    const r = window.ZORK_MAP.rooms[objNum];
    mapRoom.textContent = name || '—';
    if (!r) { M.pos = null; beacon.hidden = true; return; }
    const x = r[0] / window.ZORK_MAP.srcWidth * img.naturalWidth;
    const y = r[1] / window.ZORK_MAP.srcHeight * img.naturalHeight;
    const first = !M.pos;
    const moved = first || M.pos.x !== x || M.pos.y !== y;
    M.pos = { x, y };
    beacon.style.left = x + 'px';
    beacon.style.top = y + 'px';
    beacon.hidden = false;
    if (!M.follow || !M.ready || !moved) return;
    if (first) { M.scale = Math.max(M.scale, M.fit * 3); centerOn(x, y, false); }
    else centerOn(x, y, true);
  }

  // ---- pointer handling: drag to pan, pinch to zoom, wheel, double-tap ----
  const pointers = new Map();
  let pinchStart = null, lastTap = 0, dragMoved = false;
  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#map-controls')) return;
    vp.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragMoved = false;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale: M.scale };
    }
    vp.classList.add('dragging');
    world.classList.remove('animate');
  });
  vp.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const cur = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, cur);
    const rect = vp.getBoundingClientRect();
    if (pointers.size === 1) {
      const dx = cur.x - prev.x, dy = cur.y - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) dragMoved = true;
      M.tx += dx; M.ty += dy;
      if (dragMoved && M.follow) setFollow(false);
      applyView(false);
    } else if (pointers.size === 2 && pinchStart) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
      // previous midpoint
      const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)[1];
      const pmid = { x: (prev.x + other.x) / 2 - rect.left, y: (prev.y + other.y) / 2 - rect.top };
      M.tx += mid.x - pmid.x; M.ty += mid.y - pmid.y;
      const target = pinchStart.scale * (dist / pinchStart.dist);
      zoomAt(target / M.scale, mid.x, mid.y, false);
      dragMoved = true;
      if (M.follow) setFollow(false);
    }
  });
  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (pointers.size === 0) {
      vp.classList.remove('dragging');
      if (!dragMoved) {
        const now = Date.now();
        if (now - lastTap < 320) { // double tap -> zoom in at point
          const rect = vp.getBoundingClientRect();
          zoomAt(ZOOM_STEP, e.clientX - rect.left, e.clientY - rect.top, true);
          lastTap = 0;
        } else lastTap = now;
      }
    }
  }
  vp.addEventListener('pointerup', endPointer);
  vp.addEventListener('pointercancel', endPointer);
  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = vp.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top, false);
    if (M.follow) setFollow(false);
  }, { passive: false });

  $('zoom-in').addEventListener('click', () => zoomStep(1));
  $('zoom-out').addEventListener('click', () => zoomStep(-1));
  $('zoom-fit').addEventListener('click', () => { M.scale = M.fit; applyView(true); setFollow(false); });
  $('zoom-me').addEventListener('click', () => { setFollow(!M.follow); if (M.follow && M.scale < M.fit * 2.5) { M.scale = M.fit * 3; if (M.pos) centerOn(M.pos.x, M.pos.y, true); } });

  function layoutMap() {
    if (!img.naturalWidth || !vp.clientWidth || !vp.clientHeight) return;
    const fit = fitScale();
    if (!isFinite(fit) || fit <= 0) return;
    if (!M.ready) {
      M.fit = fit;
      M.maxScale = Math.max(3, fit * 10);
      M.ready = true;
      if (M.pos) { M.scale = fit * 3; centerOn(M.pos.x, M.pos.y, false); }
      else { M.scale = fit; applyView(false); }
      return;
    }
    const oldFit = M.fit;
    M.fit = fit;
    M.maxScale = Math.max(3, fit * 10);
    M.scale = Math.max(fit, Math.min(M.maxScale, M.scale * (fit / oldFit)));
    if (M.follow && M.pos) centerOn(M.pos.x, M.pos.y, false); else applyView(false);
  }
  if (window.ResizeObserver) new ResizeObserver(layoutMap).observe(vp);
  window.addEventListener('resize', layoutMap);
  img.addEventListener('load', layoutMap);
  if (img.complete && img.naturalWidth) layoutMap();

  /* ======================= Z-machine wiring ======================= */
  let zm = null, gameOver = false;
  const SAVE_KEY = 'zork1-save', AUTO_KEY = 'zork1-autosave';

  const io = {
    print,
    status(room, name, a, b, timeMode) {
      statusRoom.textContent = name;
      statusScore.textContent = timeMode
        ? `${a}:${String(b).padStart(2, '0')}`
        : `Score: ${a}  Turns: ${b}`;
      setRoom(room, name);
    },
    saveData(blob) { try { localStorage.setItem(SAVE_KEY, blob); setTimeout(() => $('btn-restore').disabled = false, 0); return true; } catch (e) { return false; } },
    loadData() { return localStorage.getItem(SAVE_KEY); },
    onRead() { cursor.classList.remove('off'); autosave(); },
    onRestart() { clearScreen(); localStorage.removeItem(AUTO_KEY); },
    onQuit() {
      gameOver = true;
      cursor.classList.remove('off');
      print('\n\n*** The game has ended. Press ENTER to start again. ***\n');
      localStorage.removeItem(AUTO_KEY);
    },
  };

  function autosave() {
    if (!zm || !zm.waiting) return;
    try {
      flush();
      const blob = zm.snapshot({ waiting: zm.waiting });
      localStorage.setItem(AUTO_KEY, JSON.stringify({ blob, screen: out.textContent.slice(-6000) }));
    } catch (e) { /* ignore quota errors */ }
  }
  function tryAutoRestore() {
    const raw = localStorage.getItem(AUTO_KEY);
    if (!raw) return false;
    try {
      const saved = JSON.parse(raw);
      const extra = zm.restoreSnapshot(saved.blob);
      if (!extra || !extra.waiting) return false;
      zm.waiting = extra.waiting;
      out.textContent = saved.screen || '';
      zm.showStatus();
      flush();
      return true;
    } catch (e) { console.warn('autosave restore failed', e); return false; }
  }

  /* ======================= Input ======================= */
  const hw = $('hw'); // hidden input: captures hardware/bluetooth keyboards without a native soft keyboard
  let line = '';
  function renderLine() { inputSpan.textContent = line; hw.value = line; screen.scrollTop = screen.scrollHeight; }
  function typeChar(ch) {
    if (!zm || (!zm.waiting && !gameOver)) return;
    if (line.length >= 77) return;
    line += ch; renderLine();
  }
  function backspace() { line = line.slice(0, -1); renderLine(); }
  function submit(text) {
    if (!zm) return;
    if (gameOver) {
      gameOver = false; line = ''; renderLine();
      clearScreen(); zm.reset(); cursor.classList.add('off'); zm.run();
      return;
    }
    if (!zm.waiting) return;
    const cmd = (text !== undefined ? text : line);
    line = ''; renderLine();
    print(cmd + '\n');
    cursor.classList.add('off');
    setTimeout(() => zm.input(cmd), 0);
  }
  function focusHw() { try { hw.focus({ preventScroll: true }); } catch (e) { hw.focus(); } }

  // physical keyboard (desktop / bluetooth): text arrives through the hidden input
  hw.addEventListener('input', () => {
    const v = hw.value.replace(/[\r\n]/g, '').slice(0, 77);
    if (!zm || (!zm.waiting && !gameOver)) { hw.value = ''; return; }
    line = v; renderLine();
  });
  hw.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
  });
  document.addEventListener('keydown', (e) => {
    if (document.activeElement === hw) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'Backspace') { e.preventDefault(); backspace(); }
    else if (e.key.length === 1) { e.preventDefault(); typeChar(e.key); }
    focusHw();
  });
  screen.addEventListener('click', focusHw);
  window.addEventListener('focus', focusHw);

  // on-screen keyboard
  const LAYOUTS = {
    abc: ['q w e r t y u i o p', 'a s d f g h j k l', '?123 z x c v b n m ⌫', ', space . ↵'],
    sym: ['1 2 3 4 5 6 7 8 9 0', '- / : ; ( ) $ & @ "', 'abc # + = ? ! \' ⌫', ', space . ↵'],
  };
  const kb = $('keyboard');
  function buildKeyboard(name) {
    kb.innerHTML = '';
    LAYOUTS[name].forEach((row, ri) => {
      const r = document.createElement('div'); r.className = 'row';
      if (ri === 1 && name === 'abc') { const s = document.createElement('div'); s.className = 'spacer'; r.appendChild(s); }
      row.split(' ').forEach((k) => {
        const b = document.createElement('button');
        b.type = 'button';
        if (k === 'space') { b.textContent = ''; b.className = 'space'; b.dataset.k = ' '; }
        else if (k === '↵') { b.textContent = 'ENTER'; b.className = 'enter'; b.dataset.k = '\n'; }
        else if (k === '⌫') { b.textContent = '⌫'; b.className = 'wide'; b.dataset.k = '\b'; }
        else if (k === '?123' || k === 'abc') { b.textContent = k; b.className = 'wide'; b.dataset.k = k === 'abc' ? '\u0001abc' : '\u0001sym'; }
        else { b.textContent = k; b.dataset.k = k; }
        r.appendChild(b);
      });
      if (ri === 1 && name === 'abc') { const s = document.createElement('div'); s.className = 'spacer'; r.appendChild(s); }
      kb.appendChild(r);
    });
  }
  buildKeyboard('abc');
  let bsTimer = null;
  kb.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    e.preventDefault();
    const k = b.dataset.k;
    if (k === '\n') submit();
    else if (k === '\b') { backspace(); bsTimer = setTimeout(function rep() { backspace(); bsTimer = setTimeout(rep, 60); }, 450); }
    else if (k === '\u0001abc') buildKeyboard('abc');
    else if (k === '\u0001sym') buildKeyboard('sym');
    else typeChar(k);
    if (navigator.vibrate) navigator.vibrate(8);
  });
  const stopRepeat = () => { if (bsTimer) { clearTimeout(bsTimer); bsTimer = null; } };
  kb.addEventListener('pointerup', stopRepeat);
  kb.addEventListener('pointercancel', stopRepeat);
  kb.addEventListener('pointerleave', stopRepeat);
  kb.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---- SAVE / RESTORE / 80-column row ---- */
  const crt = $('crt'), btnSave = $('btn-save'), btnRestore = $('btn-restore'), btnCols = $('btn-cols');
  const COLS_KEY = 'zork1-cols80';
  function refreshRestore() { btnRestore.disabled = !localStorage.getItem(SAVE_KEY); }
  refreshRestore();
  function sendCommand(cmd) {
    if (gameOver) { submit(); return; }
    if (!zm || !zm.waiting) return;
    line = ''; renderLine();
    submit(cmd);
    if (navigator.vibrate) navigator.vibrate(8);
  }
  btnSave.addEventListener('pointerdown', (e) => { e.preventDefault(); sendCommand('save'); setTimeout(refreshRestore, 200); });
  btnRestore.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!btnRestore.disabled) sendCommand('restore'); });

  // 80-column mode: size the font so exactly 80 characters span the screen width.
  const ruler = document.createElement('span');
  ruler.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font-family:inherit;font-size:100px;line-height:1';
  ruler.textContent = 'M'.repeat(80);
  crt.appendChild(ruler);
  let cols80 = localStorage.getItem(COLS_KEY) === '1';
  function applyColumns() {
    crt.classList.toggle('cols80', cols80);
    btnCols.classList.toggle('on', cols80);
    btnCols.setAttribute('aria-pressed', String(cols80));
    if (!cols80) { crt.style.removeProperty('--crt-font'); return; }
    const cs = getComputedStyle(screen);
    const inner = screen.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const emPer80 = ruler.getBoundingClientRect().width / 100; // width of 80 chars in em
    if (!inner || !emPer80) return;
    const fs = Math.floor((inner / emPer80) * 100) / 100;
    crt.style.setProperty('--crt-font', fs + 'px');
    screen.scrollTop = screen.scrollHeight;
  }
  btnCols.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cols80 = !cols80;
    localStorage.setItem(COLS_KEY, cols80 ? '1' : '0');
    applyColumns();
    if (navigator.vibrate) navigator.vibrate(8);
  });
  if (window.ResizeObserver) new ResizeObserver(() => { if (cols80) applyColumns(); }).observe(screen);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(applyColumns); else applyColumns();

  $('quick').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    e.preventDefault();
    if (gameOver) { submit(); return; }
    if (!zm || !zm.waiting) return;
    line = ''; renderLine();
    submit(b.dataset.cmd);
    if (navigator.vibrate) navigator.vibrate(8);
  });

  /* ======================= Boot ======================= */
  async function boot() {
    try {
      const res = await fetch('zork1.z3');
      if (!res.ok) throw new Error('could not load zork1.z3 (' + res.status + ')');
      const buf = await res.arrayBuffer();
      zm = new window.ZMachine(buf, io);
      $('loading').classList.add('hide');
      cursor.classList.add('off');
      if (!tryAutoRestore()) zm.run();
      else cursor.classList.remove('off');
      focusHw();
    } catch (e) {
      $('loading').firstElementChild.textContent = 'ERROR: ' + e.message;
      console.error(e);
    }
  }
  boot();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
