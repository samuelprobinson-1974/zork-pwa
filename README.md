# Zork I, II, III and mainframe Zork — phone PWA

A self-contained progressive web app that plays the original Zork trilogy story
files (`zork1.z3` release 119, `zork2.z3` release 63, `zork3.z3` release 25) and
mainframe Zork (`zork4.z5`: ZDungeon release 13, Ethan Dicks' Inform port of the
MIT original, from the IF Archive) on a phone screen. The game button above the
keyboard (`ZORK I` … `DUNGEON`) switches game; each game keeps its own autosave
and saved-game slot.

* **Top** – the painted "New Zork Map" with a pulsing red locator beacon that
  follows the room you are in. Drag to pan, pinch (or mouse-wheel / double-tap)
  to zoom, and use the buttons: `+` / `−` zoom levels, `▣` fit the whole map,
  `◎` toggle "follow me" (re-centres on the beacon after every move).
  `⇢` toggle beacon travel: off by default (the beacon moves straight to the
  new room); on, it travels along the painted paths between rooms. The painting is the
  map of mainframe Zork, so it covers that game almost entirely (only the endgame
  is missing) and all of Zork I, but only the parts of Zork II (Volcano, Bank of
  Zork, well, tea room, crypt…) and Zork III (Royal Puzzle, coal mine, slide) that
  are drawn on it; elsewhere the beacon hides and the room label says "not on map". Positions and routes live in `rooms<n>.js` and
  `routes<n>.js` and can be edited with `../tools/editor.html`.
* **Middle** – a green-phosphor CRT with rounded corners, scanlines, glow and a
  classic Infocom status bar (room / score / moves).
* **Bottom** – quick-command row (compass directions, UP/DN, LOOK, INV) and a
  QWERTY keyboard with a `?123` symbol layer. Hardware / Bluetooth keyboards
  also work.

The game's own `SAVE` and `RESTORE` commands use one slot in `localStorage`.
The app also autosaves after every turn, so closing and reopening the app
resumes where you left off. `RESTART` starts over.

## Files

| file | purpose |
|---|---|
| `index.html`, `app.css`, `app.js` | the UI |
| `zmachine.js` | a from-scratch Z-machine interpreter (versions 3, 4, 5 and 8; v5 covers Inform-compiled games such as ZDungeon, including undo) |
| `rooms1.js` … `rooms4.js` | room object number → map pixel position, per game |
| `routes1.js` … `routes4.js` | beacon travel paths between adjacent rooms, per game |
| `map.jpg` | web-sized copy of "New Zork Map.jpg" (2400 px wide) |
| `zork1.z3`, `zork2.z3`, `zork3.z3`, `zork4.z5` | the story files (`zork4.z5` is ZDungeon, mainframe Zork) |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA install + offline cache |

## Running it

Any static web server will do. For local testing:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory app
```

then open http://localhost:8765/ on this machine. To install it on a phone
the files must be served over **HTTPS** (GitHub Pages, Netlify, Cloudflare
Pages, an S3 bucket behind CloudFront, etc.); `localhost` is the only
exception browsers allow. Once loaded over HTTPS, use the browser's
"Add to Home Screen" / "Install app" option; after the first visit the
service worker serves everything offline.

When you change any file, bump the `CACHE` name in `sw.js` so installed
copies pick up the new version.
