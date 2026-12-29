# Rareté des types et des compagnies : python3 -I tools/rarete.py <dossier> > app/rarete.js
# <dossier> contient ac.csv.gz et db/ (github.com/wiedehopf/tar1090-db : 650 000 appareils réels, base Mictronics) et vrs/ (vradarserver/standing-data : lignes régulières).
# Aucun lieu n'entre dans le calcul : la rareté est mondiale, la même partout.
# Type : heures de vol dans le monde = appareils recensés x heures par an selon l'usage. Compagnie : nombre de lignes connues dans le monde.
import sys, os, re, gzip, json, csv, glob, collections

D = sys.argv[1]
APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../app/")


def rd(f):
    return (
        json.loads(gzip.decompress(open(D + "/db/db/" + f, "rb").read()).decode())
        if open(D + "/db/db/" + f, "rb").read(2) == b"\x1f\x8b"
        else json.load(open(D + "/db/db/" + f))
    )


OPS = rd("operators.js")
DESC = rd("icao_aircraft_types2.js")
GLO = {v[0]: v for v in (l.split("|") for l in open(APP + "glossaire.js").read().split("`")[1].split("\n"))}
AIR = json.loads(re.search(r"\{.*\}", open(APP + "airlines.js").read(), re.S).group(0))
n = collections.Counter()
mil = collections.Counter()
for l in gzip.open(D + "/ac.csv.gz", "rt", encoding="utf-8", errors="replace"):
    v = l.split(";")
    if len(v) < 4 or not v[2]:
        continue
    n[v[2]] += 1
    mil[v[2]] += v[3][:1] == "1"
W = lambda s: set(s.split())
AFF = W(
    "ASTR G150 G280 GALX GLEX GL5T GL6T GL7T GL8T CL30 CL35 CL60 E35L E50P E55P E545 E550 HDJT H25A H25B H25C HA4T BE40 PRM1 PC24 SF50 EA50 WW23 WW24 SBR1 SBR2 MU30 JCOM L29A L29B P180 BE20 B350 BE30 BE9L BE9T BE10 PC12 TBM7 TBM8 TBM9 TBM M600 P46T C441 C425 MU2 E121 EPIC GA5C GA6C GA7C GA8C FA10 FA20 FA50 F900 F2TH FA6X FA7X FA8X FA5X STAR L101 AJ25 AC90 AC95"
)


def usage(t):
    g = GLO[t]
    d, w = (DESC.get(t) or ["", "", "L"])[1:3]
    if g[3][0] in "HGV":
        return "M" if t in MILH or (n[t] >= 3 and mil[t] / n[t] > 0.75) else "H"
    if t in MIL or (n[t] >= 3 and mil[t] / n[t] > 0.6):
        return "M"
    if t in AFF or re.match(r"^(C5[0-9][0-9A-Z]|C25[A-Z]|C6[58][0-9A]|C68A|C7[05]0|LJ\d\d|GLF\d|GA\dC)$", t):
        return "A"
    if g[3][0] == "J" and w in "MHJ":
        return "L"
    if g[3][0] == "T" and w == "M":
        return "L"
    if t in LIGNE:
        return "L"
    return "G"


MIL = W(
    "RFAL MIR2 F16 F15 F18H F18S F18 F22 F35 EUFI TOR HAR AV8B A10 B1 B2 B52 GRIF SU27 SU24 SU25 SU30 SU34 SU35 SU57 MG21 MG23 MG25 MG29 MG31 JAGR MRF1 MIRA ETAR AJET HAWK T38 T45 M346 L39 L159 MB39 F4 F5 F104 F14 F117 U2 SR71 A4 A6 A7 K35R K35E K35A KC2 K46 E3TF E3CF E767 E737 E8 E2 E6 C5M C5 C17 C130 C30J A400 C160 CN35 C295 C27 G222 A124 P3 P8 P1 ATLA NIM R135 VULC VICT CUB AN12 AN22 AN72 IL76 C2 KC39 T160 TU95 TU22 TU16 T154 M28 SPIT HURI P51 B17 B24 B25 LANC MOSQ ME09 F260 PC9 PC7 PC21 TUCA TEX2 EPSI TB30 C101 V10 S3"
)
MILH = W("TIGR H64 NH90 H47 H53 H53S V22 MI24 MI28 KA50 KA52 A129 H1 UH1Y LYNX EH10 H60 PUMA SUCO GAZL RATH")
LIGNE = W("B190 SF34 JS31 JS32 D228 SW4 SW3 E110 L410 BN2T DHC6 E120 C208 SH33 SH36 BE99 J328 D328 JS41")
H = {"L": 3000, "A": 420, "G": 90, "M": 190, "H": 260}
# la base sous-estime les militaires (transpondeur coupé, adresses cachées) : niveau fixé à la main d'après la taille des flottes dans le monde
# ballons-sondes (SondeHub) : absents de la base des avions, niveau fixé à la main d'après l'usage dans le monde
FIX = dict(
    p.split(":")
    for p in "RS41:2 MM10:3 MM20:3 GDFM:3 IMET:4 SOND:5 HAMB:4 RFAL:4 MIR2:5 TIGR:4 NH90:4 AJET:4 EUFI:4 TOR:5 F35:4 F16:3 F15:4 F18H:4 F18S:4 F22:5 A10:4 HAR:5 AV8B:5 SU27:5 SU30:5 MG29:5 E3TF:5 E3CF:5 C5M:4 A124:5 A225:6 B52:5 B1:5 B2:5 U2:5 CONC:6 SR71:6 F117:6 GLID:2 ULAC:2 T154:5 IL76:4 AN12:5 A3ST:5 A337:5 CL2T:4 CL41:5".split()
)


def niveau(t):
    if t in FIX:
        return int(FIX[t])
    if not n[t]:
        return 6
    v = n[t] * H[usage(t)]
    for z, k in ((1, 3.2e6), (2, 4.5e5), (3, 8e4), (4, 9e3)):
        if v >= k:
            return z
    return 5


T = collections.Counter()
for f in glob.glob(D + "/vrs/routes/schema-01/**/*.csv", recursive=True):
    for r in csv.reader(open(f, encoding="utf-8-sig")):
        if len(r) >= 5 and r[0] != "Callsign":
            T[r[3]] += 1
from babel import Locale

en, fr = Locale("en").territories, Locale("fr").territories
ISO = {v.lower(): k for k, v in en.items() if len(k) == 2}
ISO.update(
    {
        "czech republic": "CZ",
        "turkey": "TR",
        "russian federation": "RU",
        "ivory coast": "CI",
        "cape verde": "CV",
        "macedonia": "MK",
        "hong kong": "HK",
        "macau": "MO",
        "burma": "MM",
        "myanmar": "MM",
        "congo": "CG",
        "democratic republic of the congo": "CD",
        "swaziland": "SZ",
        "bosnia and herzegovina": "BA",
        "trinidad and tobago": "TT",
        "antigua and barbuda": "AG",
        "sao tome and principe": "ST",
        "saint kitts and nevis": "KN",
        "reunion": "RE",
        "curacao": "CW",
        "palestine": "PS",
        "brunei darussalam": "BN",
        "the gambia": "GM",
        "the netherlands": "NL",
        "bosnia-herzegovina": "BA",
        "viet nam": "VN",
        "korea": "KR",
        "republic of korea": "KR",
        "moldavia": "MD",
        "lao": "LA",
        "congo (brazzaville)": "CG",
        "congo (kinshasa)": "CD",
        "cote d'ivoire": "CI",
        "saint vincent and the grenadines": "VC",
    }
)


def pays(a):
    c = (OPS.get(a) or {}).get("c", "").strip().lower()
    return ISO.get(c, "")


# grandes flottes sans ligne régulière dans la base : fret, affaires, armées
FA = dict(
    p.split(":")
    for p in "FDX:1 UPS:1 EJA:1 NJE:2 LXJ:2 VJT:3 BCS:3 GTI:3 RCH:3 CNV:3 RRR:4 FAF:4 CTM:4 GAF:4 IAM:4 AME:4 CFC:4".split()
)
# noms de compagnies qui ne volent plus (les lignes de la base datent parfois) : niveau 6
MORT = set(
    """Germania|Niki|Germanwings|Hamburg International|Transaero Airlines|Malév Hungarian Airlines|Blue Panorama Airlines|SunExpress Germany|Primera Air Nordic|Air Italy|First Choice Airways|Blue Air|Eurofly|Volare Airlines|XL Airways France|Air Berlin|Monarch Airlines|Thomas Cook Airlines|Flybe|Aigle Azur|Alitalia|Adria Airways|Darwin Airline|VIM Airlines|Orenburg Airlines|Air One|Meridiana|WOW air|Cobalt|Spanair|Air Mediterranee|Hamburg Airways|South African Express|Jet Airways|Swissair|Sabena|Pan American World Airways|Trans World Airlines|Air Littoral|Air Liberte|AOM French Airlines|Skyways|Intairline|Smartavia|US Airways|Midwest Airlines|Shuttle America|Belair Airlines|Intersky|OLT Express Germany|Eurolot|Blue1|JALways|Air VIA|LAN Express""".split(
        "|"
    )
)


def niv(a):
    if AIR[a] in MORT:
        return 6
    if a in FA:
        return int(FA[a])
    for z, k in ((1, 900), (2, 250), (3, 60), (4, 12), (5, 1)):
        if T[a] >= k:
            return z
    return 3  # taxi aérien, école, armée : aucune ligne connue, donc ni commun ni légendaire


types = ["%s%d%s%s" % (t, niveau(t), usage(t), n[t] or "") for t in sorted(GLO)]
cies = ["%s%d%s%s" % (a, niv(a), pays(a) or "--", T[a] or "") for a in sorted(AIR)]
C = sorted({pays(a) for a in AIR} - {""})
if "--voir" in sys.argv:
    for k in "123456":
        L = [t for t in sorted(GLO, key=lambda t: -n[t]) if str(niveau(t)) == k]
        print("T", k, len(L), " ".join(t + usage(t) for t in L[:90]))
    for k in "123456":
        L = [a for a in sorted(AIR, key=lambda a: -T[a]) if str(niv(a)) == k]
        print("A", k, len(L), ", ".join(AIR[a] + " %d" % T[a] for a in L[:60]))
    print(
        collections.Counter(usage(t) for t in GLO),
        sorted({(OPS.get(a) or {}).get("c") or "" for a in AIR if not pays(a)})[:80],
    )
    sys.exit()
print(
    "/* généré par tools/rarete.py : niveau de rareté 1 à 6 ; types = code, niveau, usage, nombre recensé ; compagnies = code, niveau, pays, lignes connues dans le monde */"
)
print("var RARE={t:{},a:{},p:" + json.dumps({c: fr[c] for c in C}, ensure_ascii=False, separators=(",", ":")) + "};")
print(
    "`%s`.split(' ').forEach(function(z){var m=/^(\\w+?)([1-6])([LAGMH])(\\d*)$/.exec(z);RARE.t[m[1]]={r:+m[2],u:m[3],n:+m[4]||0}});"
    % " ".join(types)
)
print(
    "`%s`.split(' ').forEach(function(z){RARE.a[z.slice(0,3)]={r:+z[3],c:z.slice(4,6)==='--'?'':z.slice(4,6),n:+z.slice(6)||0}});"
    % " ".join(cies)
)
