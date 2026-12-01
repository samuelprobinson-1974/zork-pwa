(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  /* ======================= Game selection ======================= */
  const GAME_KEY = 'zork-game';
  const GAMES = {
    1: { file: 'zork1.z3', title: 'Zork I' },
    2: { file: 'zork2.z3', title: 'Zork II' },
    3: { file: 'zork3.z3', title: 'Zork III' },
    4: { file: 'zork4.z5', title: 'Dungeon (mainframe Zork)', label: 'DUNGEON' },   // ZDungeon, Ethan Dicks' port of the MIT original
  };
  let GAME = parseInt(localStorage.getItem(GAME_KEY), 10);
  if (!GAMES[GAME]) GAME = 1;
  const MAP = (window.ZORK_ROOMS || {})[GAME] || { srcWidth: 3856, srcHeight: 2348, rooms: {} };
  document.title = GAMES[GAME].title;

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
  /* ---- beacon travel: follow the hand-drawn path between rooms ---- */
  const ROUTES = (window.ZORK_ROUTES || {})[GAME] || {};
  const TRAVEL_SPEED = 150;   // map-image pixels per second (image is 2400 px wide)
  const TRAVEL_MIN = 0.8, TRAVEL_MAX = 5;   // seconds
  const JUMP_SRC_PX = 1100;   // further than this with no drawn route = magic movement: fade and reappear
  // Travel animation is off by default (the beacon moves straight to the new room); the ⇢ map
  // button turns it on and the choice is remembered. The routes stay loaded either way.
  const TRAVEL_KEY = 'zork-travel';
  let travel = localStorage.getItem(TRAVEL_KEY) === '1';
  let anim = null;
  // map.jpg is the painting with MAP.cropTop rows cut off the top; coordinates stay in painting pixels
  const CROP_TOP = MAP.cropTop || 0;
  function toImg(p) { return [p[0] / MAP.srcWidth * img.naturalWidth, (p[1] - CROP_TOP) / (MAP.srcHeight - CROP_TOP) * img.naturalHeight]; }
  function routeBetween(a, b) {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    const r = ROUTES[key];
    if (!r) return null;
    const pts = r.map(toImg);
    return a < b ? pts : pts.reverse();
  }
  function placeBeacon(x, y) { beacon.style.left = x + 'px'; beacon.style.top = y + 'px'; }
  function finishAnim() {
    if (!anim) return;
    const end = anim.pts[anim.pts.length - 1];
    cancelAnimationFrame(anim.raf);
    anim = null;
    placeBeacon(end[0], end[1]);
  }
  function startAnim(pts) {
    const seg = [], total = pts.reduce((acc, p, i) => {
      if (!i) return 0;
      const d = Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      seg.push(d); return acc + d;
    }, 0);
    const dur = Math.min(TRAVEL_MAX, Math.max(TRAVEL_MIN, total / TRAVEL_SPEED)) * 1000;
    const t0 = performance.now();
    anim = { pts, seg, total, dur, t0, raf: 0 };
    const tick = (now) => {
      if (!anim) return;
      let t = Math.min(1, (now - t0) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // ease in-out
      let s = e * total, i = 0;
      while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
      const a = pts[i], b = pts[i + 1], f = seg[i] ? s / seg[i] : 1;
      const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      placeBeacon(x, y);
      if (M.follow) centerOn(x, y, false);
      if (t < 1) anim.raf = requestAnimationFrame(tick); else anim = null;
    };
    anim.raf = requestAnimationFrame(tick);
  }
  function teleport(x, y) {
    beacon.classList.add('jump');
    setTimeout(() => {
      placeBeacon(x, y);
      beacon.classList.remove('jump');
      if (M.follow) centerOn(x, y, true);
    }, 260);
  }
  function setRoom(objNum, name) {
    const r = MAP.rooms[objNum];
    mapRoom.textContent = name || '—';
    // rooms that are not drawn on the map (most of Zork II and III): hide the beacon
    if (!r) { finishAnim(); M.pos = null; M.obj = null; beacon.hidden = true; mapRoom.textContent += ' · not on map'; return; }
    const [x, y] = toImg(r);
    const prevObj = M.obj, prevPos = M.pos;
    const first = !prevPos;
    M.obj = objNum;
    if (!first && prevPos.x === x && prevPos.y === y) return;   // same place
    finishAnim();
    M.pos = { x, y };
    beacon.hidden = false;
    if (first || !M.ready) {
      placeBeacon(x, y);
      if (M.follow && M.ready) { M.scale = Math.max(M.scale, M.fit * 3); centerOn(x, y, false); }
      return;
    }
    if (!travel) { placeBeacon(x, y); if (M.follow) centerOn(x, y, true); return; }
    let pts = routeBetween(prevObj, objNum);
    const straight = Math.hypot(x - prevPos.x, y - prevPos.y);
    if (!pts) {
      if (straight > JUMP_SRC_PX / MAP.srcWidth * img.naturalWidth) { teleport(x, y); return; }
      pts = [[prevPos.x, prevPos.y], [x, y]];
    }
    pts[0] = [prevPos.x, prevPos.y];
    pts[pts.length - 1] = [x, y];
    startAnim(pts);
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
  const btnTravel = $('travel');
  function applyTravel() {
    btnTravel.classList.toggle('on', travel);
    btnTravel.setAttribute('aria-pressed', String(travel));
    btnTravel.title = 'Beacon travels along the paths (' + (travel ? 'on' : 'off') + ')';
  }
  btnTravel.addEventListener('click', () => {
    travel = !travel;
    if (!travel) finishAnim();
    localStorage.setItem(TRAVEL_KEY, travel ? '1' : '0');
    applyTravel();
  });
  applyTravel();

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
  const SAVE_KEY = 'zork' + GAME + '-save', AUTO_KEY = 'zork' + GAME + '-autosave';

  const io = {
    print,
    status(room, name, a, b, timeMode, text) {
      statusRoom.textContent = name;
      statusScore.textContent = text != null ? text   // v5 games draw their own status line
        : timeMode ? `${a}:${String(b).padStart(2, '0')}`
        : `Score: ${a}  Turns: ${b}`;
      setRoom(room, name);
    },
    clear: clearScreen,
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

  /* ---- GAME / SAVE / RESTORE / 80-column row ---- */
  const crt = $('crt'), btnSave = $('btn-save'), btnRestore = $('btn-restore'), btnCols = $('btn-cols');
  const btnGame = $('btn-game'), gameMenu = $('game-menu');
  btnGame.textContent = GAMES[GAME].label || GAMES[GAME].title.toUpperCase();
  gameMenu.querySelectorAll('button[data-game]').forEach((b) => b.classList.toggle('current', +b.dataset.game === GAME));
  btnGame.addEventListener('pointerdown', (e) => { e.preventDefault(); gameMenu.hidden = false; });
  gameMenu.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) { if (e.target === gameMenu) gameMenu.hidden = true; return; }
    if (b.dataset.game) {
      const n = +b.dataset.game;
      if (n !== GAME) { autosave(); localStorage.setItem(GAME_KEY, String(n)); location.reload(); return; }
    }
    gameMenu.hidden = true;
  });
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
      const res = await fetch(GAMES[GAME].file);
      if (!res.ok) throw new Error('could not load ' + GAMES[GAME].file + ' (' + res.status + ')');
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
