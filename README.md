# Tito Flap

A Flappy Bird–style pocket arcade game starring Tito, a pixel-art French bulldog. Tap, click, press **Space**, or press **↑** to flap through the pipes. Your best score stays on your device. Medals unlock at 10 (bronze), 20 (silver), 30 (gold), and 40 (platinum).

## Tito Turbo

Open [Tito Turbo](./turbo/) for a separate three-lap mountain kart race. The kart accelerates automatically. Hold either half of the screen, use the arrow keys or press A/D to steer. Aim for yellow arrows to boost, and avoid grass and rival karts. Pause with the pause button, P or Escape. Your fastest time stays on this device.

Install from the `turbo/` URL for a separate Home Screen icon. This game has its own cache version in `turbo/sw.js`. The [Russo One font license](turbo/OFL.txt) is bundled with the game.

## Play on iPhone and share with family

The easiest way to distribute Tito Flap is as a link, not an App Store install. Publish this repository on an HTTPS static host such as GitHub Pages. To use GitHub Pages, push the project to your own GitHub repository and under **Settings → Pages** choose **Deploy from a branch**, then select the branch and **/(root)**. Send the published URL to family; they can play immediately in a browser.

For an app-like shortcut on iPhone, open the link in Safari, tap **Share → Add to Home Screen**, and tap **Add**. Leave **Open as Web App** enabled if Safari shows that option. Open Tito Flap from the home screen once while online; after the game files are cached, it can also be played offline.

## Run locally

No install or build step is needed. From the project directory:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000/>. The offline service worker requires HTTPS or localhost. If you change the shipped files, bump the cache version in `sw.js`; an update takes effect after existing game tabs are closed.

## Browser smoke test

The optional test requires Python's `websockets` package and Chrome. With the local HTTP server running, launch Chrome in a separate terminal with `google-chrome --headless --remote-debugging-port=9229 --user-data-dir=/path/to/test-profile about:blank`. Run `python3 tests/smoke.py http://localhost:8000/` using a fresh test profile. Pass `--shots /path/to/existing/directory` to save the three game screens.

For Tito Turbo, use `python3 tests/turbo.py http://localhost:8000/turbo/` with the same setup.
