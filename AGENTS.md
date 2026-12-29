# Guide for AI assistants

For Claude, Gemini, ChatGPT / Codex, Copilot and any other coding agent. Read it before changing anything. `CLAUDE.md` and `GEMINI.md` point here.

## The project in one paragraph

Zénith is an Android app. It watches a 25 km circle around the user and turns each aircraft, satellite, rocket stage or balloon that crosses it into a collectible card with a 3D model. The interface is a web page inside a WebView. A thin Java shell gives it what a page cannot do: background location, notifications, sensors, encrypted storage, sharing.

## Map

```
android/app/          interface (classic scripts, one global per file, no bundler, no framework)
  app.js              screens, settings, plane services in relay (RADAR, releve)      global ZENITH
  sky.js              geometry, sun, moon, satellites, route checks                   global Sky
  media.js            is this photo really this model? the only judge                 global Media
  updates.js              app update from the GitHub releases                             global Maj
  collection.js              the collection                                                  global Col
  game.js rarity.js    points, levels, medals, versions; world rarity table            globals Jeu, RARE
  hangar.js           card album, detail page, card opening, showcase                 global Hangar
  card.js            card drawing (SVG, one frame per rarity)                        global Carte
  friends.js relays.js   friends screens; Nostr, encryption, signatures                  globals Amis, Relais
  plane.js scenery.js   3D (three.js), the only ES modules                              global Plane
  photos.js           one checked photo per type without a 3D model            global PHOTOS
  data.js models.js families.js glossary.js airlines.js   facts, types, airlines
  alerts.js credits.js language.js live.js                    alerts, credits, languages, downloaded models
android/src/app/zenith/   Java shell
  MainActivity        WebView and the bridge `N` (every method the page can call)
  Watch Plan Rythme   background watch, when to look next, quiet hours learnt locally
  Api Net Quota       allowed hosts, fallbacks, daily budgets of the free services
  Store Coffre        data; keys encrypted with the phone's Keystore
  Live Partage Sauvegarde Notif Route Lang    models, sharing, backup, alerts, routes, translations
ios/                  Swift shell for iPhone, see below
android/langues/      one file per language: French text -> translation
android/test tools/   checks, generators
catalogue.json x3d/ modeles/ espace/ vignettes/   published 3D models: see MODELS.md
docs/                 web page (GitHub Pages), in English, also opened by friend links
resources/            example of a scheduled task for an AI agent that adds models
```

Names in the code are French. Keep them that way, comments included.

## Build and check (Android)

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk nodejs npm python3
cd android
bash build.sh                       # zenith.apk
npm i -g playwright && npx playwright install chromium   # once, for the checks
bash check.sh                    # languages, screens in French and English, friends, watch, catalogue: about 1 min
node test/quick.js liste           # names of the longer check blocks; pass a word to run one
adb install -r zenith.apk
```

- `build.sh` runs aapt, javac, dx, zipalign and apksigner directly. Java 8 syntax only, no AndroidX, newer APIs through reflection.
- Signing: `ZENITH_KS` and `ZENITH_KS_PASS`, or a `signature.conf` (ignored by git). With neither, a test key is made.
- `targetSdkVersion` is 35. Play Protect blocks a first install when it falls more than two versions behind the phone. Raising it changes system behaviour (watch, alarms, screen edges): read the Android notes first.
- Version: `versionCode` (+1) and `versionName` (+0.01: 1.01, 1.02…) in `AndroidManifest.xml`.
- `release.sh "v1.02"` is the owner's release script: build, checks, secret scan, commit, push.
- Publishing: the owner presses **Run workflow** on the `Release` workflow. It builds, signs and publishes the Android file with the version of `AndroidManifest.xml`; `Release iPhone` then adds `Zenith.ipa` when a Mac is free, without ever failing the release. An assistant prepares the version, and starts that workflow only when the owner asked for it. The app is only ever handed over through the releases: never send an APK in a chat.
- Every version starts with an entry at the top of `app/changelog.js`, in every language, for the user: what changed, not how. `tools/changelog.js` turns it into `CHANGELOG.md`, the release page and the updates page of the app.
- Commit names stay short and generic (`v1.08`, `Release`, `Models`): no story, no description of a past problem.
- README and web page images: `node tools/captures.js`, its header says how. No real place on them.
- The page also runs in a desktop browser with a fake bridge: see how `test/ui.js` defines `window.N`.

## iOS

`ios/` holds a Swift shell (iOS 16.4+) around the very same `android/app`. No Xcode project, no paid Apple account.

```
ios/build.sh          Zenith.ipa, unsigned; with "simulateur": an app for the simulator
ios/walkthrough.sh          simulator walk-through with live data: screenshots and log in ios/essai
ios/bridge.js           the bridge `N` in the page
ios/src/Ecran.swift   WKWebView, native side of `N`, sharing, backup
        Appli Lieu    app life cycle, automatic walk-through; position, motion sensors
        Veille Regles background watch, notifications, aircraft services; pure rules
        Reseau Modeles Reserve Langue   hosts and budgets, 3D models, storage, translations
```

- No Mac needed: the `iOS` GitHub workflow builds it on every push that touches it and keeps `Zenith.ipa`. Started by hand (Run workflow), it also runs the walk-through; screenshots are in the job log as base64 `IMAGE` lines. Still to confirm there: at least two background readings after the location settings were fixed. Installing it: [ios/README.md](ios/README.md).
- `N` calls that return a value go through `prompt()`, which WKWebView answers synchronously. A new method in `MainActivity` needs a line in `bridge.js` and a case in `Ecran.swift`. In the page, `N.ios` is true there.
- The background watch lives on continuous location updates, the only thing that keeps an iOS app running. It stops if the user swipes the app away. There is no permanent notification, so the page hides that block (`N.hideOngoing` is missing).
- The App Store would need a paid account, and its terms add restrictions the GPL models do not allow: get the authors' agreement or use other models.

## Rules that must not break

0. **The right picture for the right aircraft**, the heart of the app. Order: 3D model with the verified livery of the airline that flew, then a photo of that very aircraft, then the plain white model. The caption is scored against **every** known type and the photo is shown only if ours wins (`porte` and `note`); no caption, no photo; a family article or a generic picture never stands in for a model (`media.js`, `Media.java`, `Regles.swift`, one shared file `motifs.txt` made by `tools/patterns.js`). Every type that can be met has a 3D model or a photo: `photos.js` holds one hand-checked photo per type without a model (`tools/reference.js --sans` lists what is left). Never search by a military number: the French Navy has a Rafale 9 and an Atlantique 9. `node test/media.js` must be green.
1. **Nothing false.** A route that does not fit the aircraft's position is shown as not confirmed. A livery that is not certain is not shown: use the white model. Unknown figures stay blank. A type that no longer flies, or that no tracker has ever seen, is not offered as something to find (`introuvable` in `families.js`).
2. **Never remove a card someone has**, even when a rule changes. Migrate the data.
3. **The circle is 25 km**, measured on the ground, around the current position. Outside it: shown on the map, never counted. There is no home position.
4. **No luck, no currency, no energy, no fights.** A card changes only through real passages.
5. **Rarity shows first**: frame, background and panel keep the colours of the level.
6. **3D first**: photo only when no model exists or when an airliner has no 3D livery yet, always with its credit.
7. **Privacy**: a friend profile never contains position, time, distance or registration. No secret and no personal data in the repository or the APK (`tools/secrets.sh`).
8. **Free services are shared**: respect their budgets (`Quota.java`), keep them in relay, never add one that forbids this use. Add every new source, font or library to `app/credits.js`.
9. **Copies of the same rule**: `cieSure` / `typePossible` and `Names.sure` / `Names.possible` (does this airline fly this type? can this type fly this way?), `alerts.js` and `Notif.java`, `releve()` and `Watch.releve`, `Sky.fits` and `Route`, `Col.eu` and `Store.fresh` (is this model already owned?). Change both, and the Swift version in `ios/src` (`Regles.swift`, `Veille.swift`).

## Interface

- Buttons are as wide as their text. Actions go in the header as icons, settings in lists. No full-width bars.
- One idea per screen, plain words, no jargon. In French use « ami », and do not use « verticale » for a distance: say how far to the side it passed.
- Text contrast at least 4.5:1, touch targets at least 44 px, no text over a picture.
- Animate `transform` and `opacity` only. Nothing heavy on the main thread: long computations go to a Worker, card artwork is painted once before a pack opens (`Carte.prepare`).
- Before adding a CSS class, `grep` it: short names are often taken.
- Every text is written in French in the code, then added to every file in `langues/`. For a sentence with a value, use `PHR('il y a {0} min', n)`, never glued pieces. `node tools/languages.js --manque` must print 0.

## Adding a language

Copy `langues/en.json` to `langues/<code>.json`, translate the right-hand side, add the code to `LANGS` in `app.js`, then run the checks with `LANGUE=<code>`.

## Tone with the owner

Short, factual, in French. Check the smallest thing that proves the change works, say what was not tested on a real phone, and never claim more.
