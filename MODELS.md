# 3D models: how they are made, and how to add one

Installed apps read `catalogue.json` and the files it lists directly from this repository, at most every 30 minutes. **Merging a model is enough: no new version of the app is needed.**

- [Principles](#principles)
- [The right aircraft](#the-right-aircraft)
- [Avoid duplicates](#avoid-duplicates)
- [Sources](#sources)
- [Making a model](#making-a-model)
- [Liveries and markings](#liveries-and-markings)
- [Paints to choose from](#paints-to-choose-from)
- [The catalogue](#the-catalogue)
- [Checks](#checks)
- [For AI assistants](#for-ai-assistants)

## Principles

- **Free licence only**, read in the source itself: GPL, CC0, CC BY, CC BY-SA, public domain, NASA. No CC BY-NC, no file without a licence. Author and licence go into `credits`.
- **Never a false livery.** Only the one worn today, checked by eye on the render. In doubt, leave it out.
- **You never see through an aircraft**: opaque dark windows, no hole in the hull. Only spinning propeller and rotor discs are transparent.
- **Real size**, landing gear up if it is up in flight, blades at rest.
- **Light**: 3 MB if possible, 15 MB at most, textures up to 1024 px (2048 for an airliner livery), 60,000 triangles for a small aircraft.
- Facts (length, span, cruise, range, first flight) come from a named source. Unknown means blank.

## The right aircraft

The model must match what is written on the card **and** what a photo of that exact type shows. Same rule as for photos: a close cousin is wrong.

1. `node tools/reference.js <CODES>` gives the exact name expected, a checked reference photo, and the list of points to compare.
2. Look at that photo before drawing, then side by side with the renders. A photo of a neighbour in the same family does not count.
3. Write it in `sources.json`, section `references`: `"RV6": {"photo": "<title or address>", "checked": "<what was compared>"}`. `test/catalogue.js` refuses a new type without it.
4. No photo could be seen: do not publish, note it and move on. The app then shows the photo listed in `app/photos.js`.

Models published before this rule are being checked: `node tools/reference.js --to-check 30`.

### To redo, and how to look

- Withdrawn because the shape was too generic, to be redrawn from photos first: CH7A PA11 HUSK C140 M4 PTS2 PUMA B212 B412 NH90 S92 A189 A119 B505. Their photo is in `photos.js`.
- Never borrow the model of a neighbour (a C172 for a C152). The 737 MAX, A330neo and 777 variants start from the sister hull and get their own engines, wing tips and span in `VAR` (`plane.js`). AT72 (first ATR 72) still has the later hull, so its photo comes first.
- `docs/review.html`, on the GitHub Pages site, draws contact sheets to check by eye: `?m=3d` puts each published model beside a photo, `?m=photos` shows the chosen photos, `?m=without` lists the types with nothing yet and proposes photos, most common first (`&p=` page, `&n=` per page, `&c=` choices, `&t=CODE,CODE`, `&q=CODE:free search;CODE:…`). Open every image before adding it to `photos.js`: file names lie (cockpits, wrecks, a bird called Jabiru).

## Avoid duplicates

A key is a type (`A388`), a livery (`a20n/VLG`) or a space object (`esp/sl16`).

```bash
cd android
node tools/missing.js 60             # types without a model, most flown in the world first
node test/duplicates.js free NH90 A388  # free, already published, or reserved
```

- Read [`android/sources.json`](android/sources.json) before searching. It lists every repository already examined, its licence, the conversion options that worked, and why some were rejected. Add what you examine, including failures.
- Without write access, open an issue "Model: NH90" before starting. With write access: `node test/duplicates.js reserve <run> <keys>`, then `check <run>` before each push and `release <run>` at the end.
- A type marked `near` in the catalogue shows a similar model and is still free.

## Sources

In this order:

1. [`Angel-Informatico/atlaspop-models`](https://github.com/Angel-Informatico/atlaspop-models), airliners and liveries. The commit is pinned in `android/fetch-models.sh`.
2. [`FGMEMBERS`](https://github.com/FGMEMBERS), mirrors of FlightGear aircraft. Check `COPYING` in each repository.
3. The AI traffic of FlightGear (`fgdata`, folder `AI/Aircraft`): simple models, many airline liveries.
4. [`Ysurac/FlightAirMap-3dmodels`](https://github.com/Ysurac/FlightAirMap-3dmodels) and [`nasa/NASA-3D-Resources`](https://github.com/nasa/NASA-3D-Resources).
5. Any other public repository with a clear free licence.
6. Nothing free exists: draw it from its published dimensions, see below.

## Making a model

Tools are in `android/tools`; each file starts with its full instructions.

| Case | Tool |
|---|---|
| FlightGear aircraft (`.ac` and XML animations) | `ac2glb.py`: gear up, doors closed, hidden parts removed, windows made opaque, real scale |
| FlightGear aircraft in `.gltf` | `gltf2ac.py`, then `ac2glb.py` |
| No free model exists | `aircraft.py`: aircraft and helicopters built from their real dimensions and layout, white, no brand |
| Rocket stages and satellites | `orbit.py`, then `space-images.js` for the images |
| Longer or shorter variant | `lengthen.py`, `wing_tips.py`, `stretch.py` |
| Livery texture | `livery.py` (convert, erase outdated text, whiten), `white_model.py` (plain white from all liveries) |
| Livery that exists nowhere | `draw_livery.py`: drawn in metres from photos, titles written on each side, carried over to the hull; `transfer_paint.py` when the airline already has it on another type |

```bash
pip install numpy pillow embreex scipy pyfqmr
git clone --depth 1 https://github.com/FGMEMBERS/<aircraft> /tmp/src
python3 -I tools/ac2glb.py /tmp/src <aircraft>-set.xml ../x3d/<name>.glb length=8.3 span=11.0
```

Axes: `x3d/` has the nose towards +z and up towards +y, in metres. Airliners with liveries (`airliners/<m>/`) have the nose towards +x.

## Liveries and markings

- **Airliner without a verified livery**: plain white model. Never the colours of another airline.
- **Everything without an airline** (private, rescue, police, fire, military, survey, training…) gets several paints to choose from: see [Paints to choose from](#paints-to-choose-from).
- Text that is outdated or belongs to one aircraft (registration, old airline name) is erased.

## Paints to choose from

An `x3d` model never changes for this. A paint is one small image projected on it, whatever its UVs: dark parts (windows, seams) stay dark, transparent areas keep the original. The user picks one on the detail page; the card, the album and the map follow.

```bash
cd android
node tools/paint.js template FA7X /tmp/g.png                         # template: the aircraft under the three bands
node tools/paint.js place FA7X charcoal paints/FA7X_charcoal.svg   # writes the image and its thumbnail
node tools/paint.js sheet /tmp/p.jpg FA7X_charcoal FA7X_azure    # front, rear, both sides, top, night
```

The drawing is an SVG of 1024 x 1536, kept in `android/paints/<TYPE>_<k>.svg`, with three bands of 512:

1. left side, nose on the left;
2. right side, nose on the right. Usually band 1 mirrored, but **text is drawn separately on each side**, so that it reads correctly;
3. from above, centre line at the top, wing tip at the bottom: only what sticks out of the fuselage (wings, winglets, tailplane, side engines).

Catalogue: `"styles":{"FA7X":[{"k":"azure","n":"Navy and gold","fr":"Bleu nuit et or","d":1}, …]}`

| Field | Meaning |
|---|---|
| `k` | 2 to 16 lowercase letters or digits |
| `n`, `fr` | name in English, in French |
| `d` | `1` on the paint shown by default, one at most |
| `c` | callsign start that always wears it, as a regular expression (`SAMU`), only if certain |
| `b` | brightness of the original paint, 0.55 if absent (white). For an olive or dark model, about 0.1 |
| `l` | half-width of the fuselage in metres, if the yellow line of the template is wrong |

Rules:

- **Two kinds, never mixed up.** *Generic*: invented, elegant, named by its colours, no operator, logo or registration. *Real*: a national or public scheme (SAMU, gendarmerie, coastguard, air force…), named after its operator, checked on at least two photos or descriptions, and only on types this operator really flies. In doubt, make a generic one.
- No private company, no private owner, no logo. Official words and national roundels are allowed on real schemes.
- At least two paints per type, up to six, really different. A new model is published with its paints: light, dark, two-tone, bright. Not the same recolour everywhere: follow the lines of each aircraft (cheat line, swoosh, tail block, belly colour, winglets, engines).
- `d` goes to a generic paint for private aircraft. For a type mostly flown by public services, no `d` unless the scheme is certain for most of them.
- 40 KB at most per image. Add the files to the credit entry "Paints for aircraft without an airline".

## The catalogue

`catalogue.json`. Add entries, never remove a valid one.

| Key | Example |
|---|---|
| `types` | `{"NH90":{"x":"nh90","real":[length,span],"rot":[x,y,z]}}`, or `{"A359":{"m":"a359","real":[...]}}` for an airliner with liveries. `near:1` when the model is only similar |
| `liveries`, `fleet` | `{"b738":{"TRA":"1"}}`, `{"TRA":["B738"]}` |
| `airlines` | `{"XXX":["Name","Country","site"]}` when the airline is unknown to the app |
| `spec` | `{"NH90":["20",300,900,1995]}`: seats or use, cruise km/h, range km, first flight |
| `space` | space objects: `re` is the start of the CelesTrak name |
| `credits` | `[{"name","author","license","url","files":[...]}]`, one entry per model or livery |
| `styles` | paints to choose from, see above |
| `fr` | French translation of the English texts of `spec`, `airlines` and `space`: `{"Seaplane":"Hydravion"}` |
| `files`, `date` | written by `node test/catalogue.js --sha` |

## Checks

```bash
cd android && bash fetch-models.sh && M=$PWD/.cache/airliners
node tools/sheet.js /tmp/sheet.png ../x3d/<name>.glb     # look at it: every angle, day and night
node tools/nose.js /tmp/nose.jpg ../x3d/<name>.glb          # nose and windows, where holes hide
node test/gaps.js $M --new                                 # see-through parts of the types just added (--batch: all)
node test/thumbnails.js $M --batch --missing             # missing thumbnails, for every livery (without one, the card comes out white)
python3 tools/twins.py 0.93                              # two types that look the same: fix the real differences
node test/catalogue.js --sha && node test/catalogue.js     # fingerprints, then everything must be ok
python3 tools/credits.py                                   # licences, and CREDITS.md
```

Look at every render yourself: right livery, nose the right way, gear up, no floating part. A doubtful model is left out and noted in `sources.json`.

## For AI assistants

- To run this regularly from your own fork, start from the example in [resources/scheduled-task.txt](resources/scheduled-task.txt).
- Follow this file in order, and reserve before you build.
- Check licences in the repository, not in a search result.
- Do not reuse a photo or texture whose origin you cannot establish.
- Do not reduce the bar to add more models. Report how many were added, how many were rejected and why.
- Nothing personal in the files or commit messages: no name, no place, no real passages.
