# Mainframe Zork — phone PWA

A self-contained progressive web app that plays mainframe Zork, the original
MIT game, on a phone screen. The story file is `zork4.z5`: ZDungeon release 13,
Ethan Dicks' Inform port of the 1981 MDL sources, from the IF Archive. (The
app once also carried Zork I-III; the game kept its number 4 in file names and
save keys when those were removed.)

* **Top** – the painted "New Zork Map" with a pulsing red locator beacon that
  follows the room you are in. Drag to pan, pinch (or mouse-wheel / double-tap)
  to zoom, and use the buttons: `+` / `−` zoom levels, `▣` fit the whole map,
  `◎` toggle "follow me" (re-centres on the beacon after every move),
  `⇢` toggle beacon travel: off by default (the beacon moves straight to the
  new room); on, it travels along the painted paths between rooms, and fades
  across magical connections (the Temple's magic words, the mirrors, the Bank's
  curtain of light, the rainbow). The painting
  is the map of this very game: every room is drawn except the endgame, where
  the beacon hides and the room label says "not on map". Positions and routes
  live in `rooms4.js` and `routes4.js` and can be edited with
  `../tools/editor.html`.
* **Middle** – a green-phosphor CRT with scanlines and glow and the game's own
  status line (room / score / moves).
* **Bottom** – quick-command row (compass directions, UP/DN, LOOK, INV) and a
  QWERTY keyboard with a `?123` symbol layer. Hardware / Bluetooth keyboards
  also work.

The game's own `SAVE` and `RESTORE` commands use one slot in `localStorage`,
and `UNDO` takes back a turn. The app also autosaves after every turn, so
closing and reopening the app resumes where you left off. `RESTART` starts
over.

## Files

| file | purpose |
|---|---|
| `index.html`, `app.css`, `app.js` | the UI |
| `zmachine.js` | a from-scratch Z-machine interpreter (versions 3, 4, 5 and 8; v5 covers Inform-compiled games such as ZDungeon, including undo) |
| `rooms4.js` | room object number → map pixel position |
| `routes4.js` | beacon travel paths between adjacent rooms |
| `map.jpg` | web-sized copy of "New Zork Map.jpg" (2400 px wide) |
| `zork4.z5` | the story file (ZDungeon, mainframe Zork) |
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
