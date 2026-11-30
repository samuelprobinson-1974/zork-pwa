# Zork I — phone PWA

A self-contained progressive web app that plays the original Zork I story file
(`zork1.z3`, release 119 / serial 880429) on a phone screen:

* **Top** – the painted "New Zork Map" with a pulsing red locator beacon that
  follows the room you are in. Drag to pan, pinch (or mouse-wheel / double-tap)
  to zoom, and use the buttons: `+` / `−` zoom levels, `▣` fit the whole map,
  `◎` toggle "follow me" (re-centres on the beacon after every move).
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
| `zmachine.js` | a from-scratch Z-machine (version 3) interpreter |
| `rooms.js` | Zork I room object number → map pixel position |
| `map.jpg` | web-sized copy of "New Zork Map.jpg" (2400 px wide) |
| `zork1.z3` | the story file |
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
