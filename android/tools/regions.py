"""Outlines of the regions of the world (Natural Earth, public domain), cut into 5 degree squares for the logbook of the app.
   python3 tools/regions.py <ne_10m_admin_1_states_provinces.geojson> <folder of the branch "sky">
   regions/<lat>_<lon>.json   [{i: ISO code, c: country, n: {language: name}, p: [ring, …]}], rings as flat [lon, lat, …] in thousandths of a degree"""
import json, os, re, sys
from shapely.geometry import box, shape

LANGUAGES = ['en', 'fr', 'es', 'de', 'it', 'pt', 'nl']
SIDE = 5


def names(p):
    local = p.get('name') or p.get('name_en') or ''
    found = {l: p.get('name_' + l) or p.get('name_en') or local for l in LANGUAGES}
    english = found['en']
    return {l: n for l, n in found.items() if l == 'en' or n != english}


def rings(g):
    if g.geom_type == 'Polygon':
        for r in [g.exterior, *g.interiors]:
            yield [round(v * 1000) for xy in r.coords for v in xy]
    elif hasattr(g, 'geoms'):
        for q in g.geoms:
            yield from rings(q)


def main(source, folder):
    squares = {}
    for f in json.load(open(source))['features']:
        p = f['properties']
        if not f['geometry'] or not (p.get('name') or p.get('name_en')):
            continue
        g = shape(f['geometry']).buffer(0).simplify(0.004)
        country = p.get('iso_a2') if len(p.get('iso_a2') or '') == 2 and p['iso_a2'] != '-1' else ''
        code = p.get('iso_3166_2') or ''
        # Codes invented by Natural Earth ("-99", "~", "?"): its own identifier is unique.
        if not re.fullmatch(r'[A-Z]{2}-[A-Z0-9]{1,3}', code) or '-99' in code:
            code = re.sub(r'[^A-Z0-9-]', '', p['adm1_code'])
        a, b, c, d = g.bounds
        for x in range(int(a // SIDE), int(c // SIDE) + 1):
            for y in range(int(b // SIDE), int(d // SIDE) + 1):
                part = g.intersection(box(x * SIDE, y * SIDE, (x + 1) * SIDE, (y + 1) * SIDE))
                outline = [r for r in rings(part) if len(r) >= 8]
                if outline:
                    squares.setdefault((y * SIDE, x * SIDE), []).append(
                        {'i': code, 'c': country, 'n': names(p), 'p': outline})
    os.makedirs(folder + '/regions', exist_ok=True)
    for (y, x), content in squares.items():
        with open(f'{folder}/regions/{y}_{x}.json', 'w') as o:
            json.dump(content, o, ensure_ascii=False, separators=(',', ':'))
    print(len(squares), 'squares')


main(*sys.argv[1:])
