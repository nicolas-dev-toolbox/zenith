"""Outlines of the regions of the world (Natural Earth, public domain), cut into 5 degree squares for the logbook of the app.
   python3 tools/regions.py <ne_10m_admin_1_states_provinces.geojson> <ne_50m_admin_0_countries.geojson> <folder of the branch "sky">
   regions/<lat>_<lon>.json   [{i: ISO code, c: country, n: {language: name}, p: [ring, …]}], rings as flat [lon, lat, …] in thousandths of a degree
   shapes/<country>.json      {code: [units per degree, {language: name}, [ring, …]]}: whole regions, lighter, for the stamps and the map of the logbook
   app/world-map.js           the countries of the map: [code, number of regions, [ring, …]] in tenths of a degree"""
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


def lighter(g, tolerance, smallest, units, most=99):
    """The main islands, simplified."""
    g = g.simplify(tolerance)
    parts = sorted(getattr(g, 'geoms', [g]), key=lambda q: -q.area)
    kept = [q for i, q in enumerate(parts) if i == 0 or q.area > smallest(parts[0].area)][:most]
    return [r for r in ([round(v * units) for xy in q.exterior.coords for v in xy] for q in kept) if len(r) >= 8]


def world(source, shapes):
    countries = []
    for f in json.load(open(source))['features']:
        code = f['properties'].get('ISO_A2_EH') or ''
        if code != 'AQ':
            g = shape(f['geometry']).buffer(0)
            countries.append([code, len(shapes.get(code, {})), lighter(g, 0.12, lambda a: 0.15, 10)])
    with open(os.path.join(os.path.dirname(__file__), '../app/world-map.js'), 'w') as o:
        o.write('/* Countries of the map of the logbook (Natural Earth, public domain): made by tools/regions.py. */\nvar WORLD = ')
        json.dump(countries, o, separators=(',', ':'))
        o.write(';\n')


def main(source, countries, folder):
    squares = {}
    shapes = {}
    for f in json.load(open(source))['features']:
        p = f['properties']
        if not f['geometry'] or not (p.get('name') or p.get('name_en')):
            continue
        whole = shape(f['geometry']).buffer(0)
        g = whole.simplify(0.004)
        country = p.get('iso_a2') if len(p.get('iso_a2') or '') == 2 and p['iso_a2'] != '-1' else ''
        code = p.get('iso_3166_2') or ''
        # Codes invented by Natural Earth ("-99", "~", "?"): its own identifier is unique.
        if not re.fullmatch(r'[A-Z]{2}-[A-Z0-9]{1,3}', code) or '-99' in code:
            code = re.sub(r'[^A-Z0-9-]', '', p['adm1_code'])
        a, b, c, d = g.bounds
        units = 1000 if whole.area < 0.05 else 100
        shapes.setdefault(country or 'XX', {})[code] = [
            units,
            names(p),
            lighter(whole, max(c - a, d - b) / 120, lambda area: area * 0.01, units, 12),
        ]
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
    os.makedirs(folder + '/shapes', exist_ok=True)
    for country, content in shapes.items():
        with open(f'{folder}/shapes/{country}.json', 'w') as o:
            json.dump(content, o, ensure_ascii=False, separators=(',', ':'))
    world(countries, shapes)
    print(len(squares), 'squares,', len(shapes), 'countries,', sum(map(len, shapes.values())), 'regions')


main(*sys.argv[1:])
