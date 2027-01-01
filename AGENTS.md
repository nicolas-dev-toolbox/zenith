# Guide for AI assistants

For Claude, Gemini, ChatGPT / Codex, Copilot and any other coding agent. Read it before changing anything. `CLAUDE.md` and `GEMINI.md` point here.

## The project in one paragraph

Zénith is an Android app. It watches a 25 km circle around the user and turns each aircraft, satellite, rocket stage or balloon that crosses it into a collectible card with a 3D model. The interface is a web page inside a WebView. A thin Java shell gives it what a page cannot do: background location, notifications, sensors, encrypted storage, sharing.

## Map

```
android/app/          interface: classic scripts, one global per file, no framework
  main/               the app, one module per subject; built into app.js              global ZENITH
    read-sky.js services.js gliders.js balloons.js planes.js   services in relay, from a reading to an aircraft
    sky-screen.js sky-actions.js pictures.js themes.js         the Sky screen
    map*.js viewfinder.js gestures.js                          map and viewfinder
    settings*.js services-page.js                              settings
    heavens.js regions.js witness.js                           night sky, regions of the logbook, aircraft held in the finder
    report.js widget.js                                        reporting a problem, what the widget shows
    state.js                                                   what several of these modules change
    index.js                                                   the public functions, window.ZENITH
  island/             the game around the cards, a 3D island; built into island.js, read when its tab opens
    page.js icons.js sheets.js       its own page (shadow DOM, island.css), pictures of the commands, panels
    visit.js cards.js read-model.js  opening and leaving, the collection seen from there, models of the app
    my-aircraft.js airline.js games.js circuits.js rivals.js   fleet, airline, games, timed circuits, friends
    hints.js balloons.js             help for take-off and landing, balloons of the day
    ambience.js boards.js folk.js    birds, steps and music; painted signs; requests and talk of the islanders
    places.js mado.js flights.js     the six buildings (one page each, never two ways to the same thing), the guide, aircraft sent away
    guest.js share.js                visiting a friend, presents; what friends receive of an island
    flight.js courses.js accidents.js motor.js                 flying, landing, crashes, engines
    stage.js gfx.js plants.js night.js loop.js saved.js now.js          scene, shaders, plants, each frame, what is kept, what modules change
  hangar/             card album, detail page, card opening, showcase; built into hangar.js   global Hangar
    list.js filters.js rows.js cards.js                        lists
    details.js airline-page.js enter.js facts.js               pages
    logbook.js world-map.js                                    logbook: stamps, map of the world
    squadron.js guess.js travel.js coming-up.js                 what there is to do, fleets, logbook
    recap.js                                                   summary of the month and of the year
    pack.js reveal.js effects.js card-back.js showcase.js      opening cards, showing them
    state.js index.js                                          as in main/
  sky.js              geometry, sun, moon, satellites, route checks                   global Sky
  media.js            is this photo really this model? the only judge                 global Media
  updates.js          app update from the GitHub releases                             global Updates
  collection.js       the collection                                                  global Col
  play.js             what the player decides: squadron, guessing, fleets, logbook, relays     global Play
  heavens.js          showers, comets, asteroids: names and geometry                 globals SHOWERS, Heavens
  scenes.js           illustrated tiles: one scene per activity                      global Scenes
  guides.js           short guides, first opening of each page, list in the settings   global Guides
  forecasts.js        forecasts between friends: rules and screens                     global Forecasts
  game.js rarity.js   points, levels, medals, versions; world rarity table            globals Game, RARE
  card.js             card drawing (SVG, one frame per rarity)                        global Card
  poster.js           the picture that is shared: a card, a summary                  global Poster
  live-view.js        when a picture turns into the live 3D model, everywhere         global LiveView
  friends.js relays.js   friends screens; Nostr, encryption, signatures               globals Friends, Relays
  plane.js scenery.js 3D (three.js), ES modules loaded as they are                    global Plane
  photos.js           one checked photo per type without a 3D model                   global PHOTOS
  data.js models.js families.js glossary.js airlines.js   facts, types, airlines
  alerts.js credits.js language.js live.js changelog.js   alerts, credits, languages, downloaded models, what is new
android/src/app/zenith/   Java shell
  MainActivity        WebView and the bridge `N` (every method the page can call)
  Watch Planner Rhythm    background watch, when to look next, quiet hours learnt locally
  Api Net Quota       allowed hosts, fallbacks, daily budgets of the free services
  Store Vault         data; keys encrypted with the phone's Keystore
  LiveModels Later ShareProvider Backup Alerts Route Lang Updater    models (downloaded when shown, then kept), sharing, backup, alerts, routes, translations, app update
  Reminder            one message at a given time: an aircraft of the Island is back
  Widget              home screen widget: last pass, number of the day
ios/                  Swift shell for iPhone, see below
android/languages/    one file per translation, French included
android/test/         checks: screens/ (one file per subject), app/ (fake phone and services), watch, models
android/tools/        generators and modelling tools; bundle.js gathers main/ and hangar/, model-page.js renders a model
Branch "sky"         data read live by the app: meteors, asteroids and comets (tools/sky-data.js, workflow Sky data, twice a day), outlines of the regions, by squares and by country (tools/regions.py)
catalogue.json x3d/ airliners/ space/ thumbnails/   published 3D models: see MODELS.md
docs/                 web page (GitHub Pages), in English, also opened by friend links
resources/            example of a scheduled task for an AI agent that adds models
```

## Code rules

1. **English everywhere**: names of variables, functions, files and folders, comments, texts, commit names. The only French is in `languages/`, in the French part of `changelog.js`, and in the data listed below. `node tools/english.js`, part of `check.sh`, refuses the rest.
2. **Names that say what the thing is**: `readSky`, `sureAirline`, `publishProfile`. A very short name is fine for a coordinate or inside three lines, nowhere else.
3. **One place per rule.** Before writing a function, search for it: `sideText`, `whenText`, `thumbnailFor`, `airlineOf`, `kindOf` exist. Two screens that do the same thing share the same code (`live-view.js` is the example to follow). What cannot be shared, because it exists in JavaScript, Java and Swift, is listed in rule 10 below.
   Modules of `main/` and `hangar/`: one subject per file, its first line says which. A value changed by several modules goes in `state.js` (`state.position`); a value changed by one module stays there and is exported. The other scripts only use `window.ZENITH` and `window.Hangar`. Do not read an import while a module is loading, except a plain constant: modules import each other.
4. **Small functions** (80 lines at most, `node tools/long-functions.js` checks it), **early returns, no dead code**, no commented-out code, no setting nobody uses. A comment says why, not what.
5. **No new dependency.** The build only gathers `main/`, `hangar/` and `island/`, translates and lightens. Format before committing: 2 spaces, 120 columns, single quotes in JavaScript.
6. **Never a regression**: run the checks before changing anything, and the same ones after. For a refactoring, prove that nothing changed (same screens, same texts, same generated files) rather than hope so. A failed check is fixed, never disabled.
7. **A new case of an old bug means the rule was wrong**: look for every case of the same kind, and add a check that covers them all.
8. **Every version has its changelog entry**, in every language.
9. **Every page has its guide** (`guides.js`): a short sheet shown the first time it opens, read again from the settings. A new feature comes with its guide or completes one; a page without an entry in `OF` fails `test/screens/guides.js`.

### The Island

Its scenery (`x3d/island_*`) is downloaded the first time, like the models. It pauses the map while it is open, and saves in `zenith.island` (in the backup). Every command has a picture and a word (`button()` in `icons.js`). Which module may use another while loading is a real constraint there: a `const` read at the top level of a file must come from a module without a way back to it; panels go in `PANELS` (`sheets.js`).

### Data that keeps its French names

These names are stored on phones or read live by apps already installed. Renaming them would lose cards or break old versions, so do not touch them without a migration.

- Material names inside the 3D files (`peint`, `verre`): changing them would make every phone download every model again.
- `old-names.js`: the French names used before 1.38, read once on the phones that still have them.
- Storage keys: `potes`, `ouvert`, `regl`, `satVu`, `zn.non`…, settings (`theme: 'affiche'`, `majAuto`, `neuf`, `jours`…), fields of the collection, notification ids and channels.

## Which checks to run

A change is delivered after the checks it concerns, not after all of them. Whatever the assistant, the steps are the same:

1. **While working**: `bash build.sh`, then `node test/screens.js changed`. It compares the code with `origin/main` (`changed <commit>` for another point), finds the functions touched, and runs the checks that execute them, at most 6 per function, the quickest. `test/coverage.json` holds the list. Seconds to a few minutes.
2. **To deliver**: `bash check.sh`. The same, plus what is quick and covers everything: every screen opened in two languages, translations, background watch, friends, photos, catalogue.
3. **After the push**: the `Complete pass` workflow runs all the checks on GitHub, on twelve machines at once (a few minutes). It is the safety net: targeted checks cannot see an effect on code that never runs the changed function. If it fails, fix that before anything else.

| Changed | Runs |
| --- | --- |
| a function of `app/` | the checks that execute it |
| code outside a function, a new function | those that execute the rest of the file |
| `.css`, `.html` | layout, themes, large map, icons |
| `languages/` | general pass, in two languages |
| published folders, `catalogue.json` | `node test/paths.js`, `node test/catalogue.js`: page, Java and Swift read the same names |
| `src/` (Java) | `test/watch.sh`, always; `test/watch-compare.sh` for a refactoring of the watch: same readings through the old and the new code, same result expected line by line |
| `ios/` | nothing here: the `iOS` workflow builds it |

4. **Before anything is published**, the `Release` workflow refuses to go on unless the complete pass is green on that commit **and** the new file survived `android/test/on-phone.js`: a real Android phone (emulator) that already has the published version and weeks of collection is updated, every tab is opened with a real tap, a 3D model is downloaded then read without network. Never publish another way.

**Check on data that already exists.** A new user has nothing; a real one has months of cards. Anything that runs at start or reads the collection is tried with `test/app/filled-collection.js`: `existing-collection` always runs. Version 1.46 passed every check and opened blank on every phone in use, because all of them started from an almost empty collection.

- One file per subject in `test/screens/`, each with a new browser session: a check never depends on another. Run one by its name: `node test/screens.js balloons`. List: `node test/screens.js list`.
- New feature or bug fixed: add its check to the file of its subject, or a new file. Check that it fails without the fix.
- Many functions moved or renamed, or a new check file: `node test/screens.js all --map` rewrites `coverage.json` (about 15 min).
- A name inside a string (code sent to a Worker, a bridge call) is invisible to every tool that renames. Do not write code in strings.

## Build and check (Android)

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk nodejs npm python3
cd android
bash build.sh                       # zenith.apk
npm i -g playwright && npx playwright install chromium   # once, for the checks
bash check.sh                       # languages, screens in French and English, friends, watch, catalogue: about 1 min
node test/screens.js changed        # only the screen checks concerned by what changed
adb install -r zenith.apk
```

- `build.sh` runs aapt, javac, dx, zipalign and apksigner directly. Java 8 syntax only, no AndroidX, newer APIs through reflection.
- Signing: `ZENITH_KS` and `ZENITH_KS_PASS`, or a `signature.conf` (ignored by git). With neither, a test key is made.
- `targetSdkVersion` is 35. Play Protect blocks a first install when it falls more than two versions behind the phone. Raising it changes system behaviour (watch, alarms, screen edges): read the Android notes first.
- Version: `versionCode` (+1) and `versionName` (+0.01: 1.01, 1.02…) in `AndroidManifest.xml`.
- `release.sh "v1.02"` is the owner's release script: build, checks, secret scan, commit, push.
- Publishing: the owner presses **Run workflow** on the `Release` workflow. It builds, signs and publishes the Android file with the version of `AndroidManifest.xml`; `Release iPhone` then adds `Zenith.ipa` when a Mac is free, without ever failing the release. An assistant prepares the version, and starts that workflow only when the owner asked for it. The app is only ever handed over through the releases: never send an APK in a chat.
- Every version starts with an entry at the top of `app/changelog.js`, in every language, for the user: what changed, not how. `tools/changelog.js` turns it into `CHANGELOG.md`, the release page and the updates page of the app.
- An assistant working for the owner signs every commit, scheduled tasks included, with the owner's name, never its own: `git config user.name nicolas-dev-toolbox; git config user.email 15720096+nicolas-dev-toolbox@users.noreply.github.com` right after cloning. No `Co-Authored-By` line, no link to a session. Check with `git log -1 --format='%an %B'` before pushing.
- Commit names stay short and generic (`v1.08`, `Release`, `Models`): no story, no description of a past problem.
- README and web page images: `node tools/captures-play.js` and `node tools/captures.js`; film at the top of both: `node tools/demo.js`. Their headers say how. No real place on them.
- The page also runs in a desktop browser with a fake bridge: see `test/app/phone.js`, which defines `window.N`, and `test/app/harness.js`.

## iOS

`ios/` holds a Swift shell (iOS 16.4+) around the very same `android/app`. No Xcode project, no paid Apple account.

```
ios/build.sh          Zenith.ipa, unsigned; with "simulator": an app for the simulator
ios/walkthrough.sh    simulator walk-through with live data: screenshots and log in ios/walkthrough
ios/bridge.js         the bridge `N` in the page
ios/src/Screen.swift  WKWebView, native side of `N`, sharing, backup
        AppDelegate Place    app life cycle, automatic walk-through; position, motion sensors
        SkyWatch Rules       background watch, notifications, aircraft services; pure rules
        Network Models Storage Language   hosts and budgets, 3D models, storage, translations
```

- No Mac needed: the `iOS` GitHub workflow builds it on every push that touches it and keeps `Zenith.ipa`. Started by hand (Run workflow), it also runs the walk-through; screenshots are in the job log as base64 `IMAGE` lines. Still to confirm there: at least two background readings after the location settings were fixed. Installing it: [ios/README.md](ios/README.md).
- `N` calls that return a value go through `prompt()`, which WKWebView answers synchronously. A new method in `MainActivity` needs a line in `bridge.js` and a case in `Screen.swift`. In the page, `N.ios` is true there.
- The background watch lives on continuous location updates, the only thing that keeps an iOS app running. It stops if the user swipes the app away. There is no permanent notification, so the page hides that block (`N.hideOngoing` is missing). There is no widget either: it would need an app extension.
- The App Store would need a paid account, and its terms add restrictions the GPL models do not allow: get the authors' agreement or use other models.

## Rules that must not break

0. **The right picture for the right aircraft**, the heart of the app. Order: 3D model with the verified livery of the airline that flew, then a photo of that very aircraft, then the plain white model. The caption is scored against **every** known type and the photo is shown only if ours wins (`gate` and `note`); no caption, no photo; a family article or a generic picture never stands in for a model (`media.js`, `Media.java`, `Rules.swift`, one shared file `patterns.txt` made by `tools/patterns.js`). Every type that can be met has a 3D model or a photo: `photos.js` holds one hand-checked photo per type without a model (`tools/reference.js --without` lists what is left). Never search by a military number: the French Navy has a Rafale 9 and an Atlantique 9. `node test/media.js` must be green.
1. **Nothing false.** A route that does not fit the aircraft's position is shown as not confirmed. A livery that is not certain is not shown: use the white model. Unknown figures stay blank. A type that no longer flies, or that no tracker has ever seen, is not offered as something to find (`unfindable` in `families.js`).
2. **Never remove a card someone has**, even when a rule changes. Migrate the data.
3. **The circle is 25 km**, measured on the ground, around the current position. Outside it: shown on the map, never counted. There is no home position. Meteors, comets and asteroids are the exception: they are far too high for a circle, so they count if they were above the horizon of the user, at night, while the user was there.
4. **No luck, no currency, no energy, no fights on the cards.** A card changes only through real passages. The Island is the exception and the place for chance, materials and building: nothing won there ever changes a card, a level of the app or what passes in the sky. The other way is free: cards, real passes and levels give something on the Island.
5. **Rarity shows first**: frame, background and panel keep the colours of the level.
6. **3D first**: photo only when no model exists or when an airliner has no 3D livery yet, always with its credit.
7. **Privacy**: a friend profile never contains position, time, distance or registration. Neither does the island that friends can visit (`share.js`), encrypted like the profile. Relays, off by default, send coded prints (aircraft and day, hashed with a secret shared by the two friends). No secret and no personal data in the repository or the APK (`tools/secrets.sh`).
8. **Free services are shared**: respect their budgets (`Quota.java`), keep them in relay, never add one that forbids this use. Add every new source, font or library to `app/credits.js`.
9. **Sources by place**: every free aircraft service is worldwide, so none is tied to a country; `best-service.js` remembers which one sees the most in each place. Aerial images do exist by country: `map-regions.js`, one line per country, tried when the world map does not answer.
10. **Copies of the same rule**: `best-service.js`, `BestService.java` and `BestService` in `Network.swift`, `sureAirline` / `typePossible` and `Names.sure` / `Names.possible` (does this airline fly this type? can this type fly this way?), `alerts.js` and `Alerts.java`, `readSky()` and `Watch.readSky`, `Sky.fits` and `Route`, `Col.eu` and `Store.fresh` (is this model already owned?). Change both, and the Swift version in `ios/src` (`Rules.swift`, `SkyWatch.swift`).

## Interface

- Buttons are as wide as their text. Actions go in the header as icons, settings in lists. No full-width bars.
- One idea per screen, plain words, no jargon. An activity is an illustrated tile (`scenes.js`), never a title, a paragraph and a button. In French, write "ami" for a friend, and never "verticale" for a distance: say how far to the side it passed.
- Text contrast at least 4.5:1, touch targets at least 44 px, no text over a picture.
- Animate `transform` and `opacity` only. Nothing heavy on the main thread: long computations go to a Worker, card artwork is painted once before a pack opens (`Card.prepare`).
- Before adding a CSS class, `grep` it: short names are often taken.
- Every text is written in English in the code, then translated in every file of `languages/`, French included. For a sentence with a value, use `PHR('{0} min ago', n)`, never glued pieces. Two uses of the same English text that differ elsewhere are told apart by a context that is never displayed: `'Back¦go back'`, `'Back¦other side'`. `node tools/languages.js --missing` must print 0.

## Adding a language

Copy `languages/es.json` to `languages/<code>.json`, translate the right-hand side, add the code to `LANGS` in `main/languages.js`, then run the checks with `APP_LANG=<code>`. The header of `tools/languages.js` explains the three parts of the file.

## Tone with the owner

Short, factual, in French. Check the smallest thing that proves the change works, say what was not tested on a real phone, and never claim more.
