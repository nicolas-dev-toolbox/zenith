# World glossary of aircraft types: python3 tools/glossary.py types.csv > app/glossary.js
# Source: github.com/vradarserver/standing-data (model-type/schema-01), one line per variant.
import csv, sys, re, collections

G = collections.defaultdict(list)
for r in csv.reader(open(sys.argv[1], encoding="utf-8-sig")):
    if len(r) >= 9 and r[8] == "1" and re.match(r"^[A-Z][A-Z0-9]{1,3}$", r[0]) and r[1] and r[2] and r[4]:
        G[r[0]].append(r)
JOIN = {
    "Airbus",
    "Airbus Helicopters",
    "Eurocopter",
    "Aerospatiale",
    "Robin",
    "Agusta",
    "AgustaWestland",
    "Leonardo",
    "Cirrus",
    "Diamond",
    "Sud",
    "Sud-Est",
    "Tecnam",
    "Extra",
    "HOAC",
    "Dyn Aero",
}
FAB = {
    "Van'S": "Van's",
    "Beech": "Beechcraft",
    "SAAB": "Saab",
    "Aerospatiale": "Aérospatiale",
    "Gulfstream Aerospace": "Gulfstream",
    "Hawker Beechcraft": "Beechcraft",
    "Raytheon": "Beechcraft",
    "McDonnell Douglas": "McDonnell Douglas",
    "Israel Aerospace Industries": "IAI",
    "Airbus Military": "Airbus",
    "ICP": "ICP",
}


def base(L):
    f = collections.Counter(r[1] for r in L).most_common()
    pref = [
        x
        for x in (
            "Airbus Helicopters",
            "Airbus",
            "Boeing",
            "Bell",
            "Cessna",
            "Piper",
            "Beechcraft",
            "Lockheed",
            "Dassault",
            "Embraer",
            "General Dynamics",
            "ATR",
            "Sikorsky",
            "Robinson",
            "Pilatus",
            "Daher",
        )
        if any(a == x for a, _ in f)
    ]
    m = pref[0] if pref and dict(f)[pref[0]] >= f[0][1] * 0.3 else f[0][0]
    N = [re.sub(r"\s*\(.*?\)", "", r[2]).strip() for r in L if r[1] == m]
    N = [n for n in N if n]
    # prefix of words shared by at least 60 % of the variants, as long as possible; otherwise the shortest name
    c = collections.Counter()
    for n in N:
        w = n.split(" ")
        for i in range(1, len(w) + 1):
            c[" ".join(w[:i])] += 1
    ok = [k for k, v in c.items() if v >= max(1, len(N) * 0.6) and not re.search(r"[+/]$", k)]
    n = max(ok, key=len) if ok and len(max(ok, key=len)) > 2 else min(N, key=lambda z: (len(z), z))
    if len(N) == 1 or not ok:
        n = min(N, key=lambda z: (len(z), z))
    if m in JOIN:
        n = re.sub(r"^([A-Z]{1,3})-(\d)", r"\1\2", n)
    if m == "Daher":
        n = re.sub(r"^TBM-", "TBM ", n)
    return FAB.get(m, m), n


# usual names when the database only keeps a rare variant
FIX = dict(
    l.split("=")
    for l in """F16=General Dynamics|F-16 Fighting Falcon;C130=Lockheed|C-130 Hercules;C30J=Lockheed Martin|C-130J Super Hercules;P28A=Piper|PA-28 Cherokee;GLF6=Gulfstream|G650;GLF5=Gulfstream|G550;GLF4=Gulfstream|G450;MIR2=Dassault|Mirage 2000;AS32=Airbus Helicopters|Super Puma;AT72=ATR|72-200;AT75=ATR|72-500;AT76=ATR|72-600;AT43=ATR|42-300;AT45=ATR|42-500;AT46=ATR|42-600;B06=Bell|206 JetRanger;GLEX=Bombardier|Global 6000;GL5T=Bombardier|Global 5000;GL7T=Bombardier|Global 7500;BE20=Beechcraft|King Air 200;B350=Beechcraft|King Air 350;BE9L=Beechcraft|King Air C90;GAZL=Aérospatiale|Gazelle;AS50=Airbus Helicopters|H125 Écureuil;AS55=Airbus Helicopters|AS355 Écureuil 2;AS65=Airbus Helicopters|AS365 Dauphin;EC45=Airbus Helicopters|H145;EC35=Airbus Helicopters|H135;EC30=Airbus Helicopters|H130;EC20=Airbus Helicopters|H120 Colibri;EC55=Airbus Helicopters|H155;EC75=Airbus Helicopters|H175;K35R=Boeing|KC-135R Stratotanker;CRJ2=Bombardier|CRJ200;CRJ7=Bombardier|CRJ700;CRJ9=Bombardier|CRJ900;CRJX=Bombardier|CRJ1000;DH8A=De Havilland Canada|Dash 8-100;DH8B=De Havilland Canada|Dash 8-200;DH8C=De Havilland Canada|Dash 8-300;DH8D=De Havilland Canada|Dash 8 Q400;A3ST=Airbus|Beluga;A337=Airbus|BelugaXL;R44=Robinson|R44;R22=Robinson|R22;R66=Robinson|R66;NH90=NHIndustries|NH90;TIGR=Airbus Helicopters|Tigre;CL60=Bombardier|Challenger 600;CL30=Bombardier|Challenger 300;CL35=Bombardier|Challenger 350;TBM7=Daher|TBM 700;TBM8=Daher|TBM 850;TBM9=Daher|TBM 900;E3TF=Boeing|E-3 Sentry AWACS;E3CF=Boeing|E-3F Sentry AWACS;A139=Leonardo|AW139;A109=Leonardo|AW109;A169=Leonardo|AW169;A189=Leonardo|AW189;C172=Cessna|172 Skyhawk;C182=Cessna|182 Skylane;C152=Cessna|152;C150=Cessna|150;C25A=Cessna|Citation CJ2;C25B=Cessna|Citation CJ3;C25C=Cessna|Citation CJ4;C525=Cessna|Citation CJ1;C510=Cessna|Citation Mustang;C550=Cessna|Citation II;C560=Cessna|Citation V;C56X=Cessna|Citation Excel;C68A=Cessna|Citation Latitude;C700=Cessna|Citation Longitude;C750=Cessna|Citation X;C680=Cessna|Citation Sovereign;C650=Cessna|Citation III;E50P=Embraer|Phenom 100;E55P=Embraer|Phenom 300;E545=Embraer|Praetor 500;E550=Embraer|Praetor 600;E35L=Embraer|Legacy 600;E170=Embraer|170;E75L=Embraer|175;E75S=Embraer|175;E290=Embraer|190-E2;E295=Embraer|195-E2;EUFI=Eurofighter|Typhoon;F18H=Boeing|F/A-18 Hornet;F18S=Boeing|F/A-18 Super Hornet;F15=Boeing|F-15 Eagle;F35=Lockheed Martin|F-35 Lightning II;F22=Lockheed Martin|F-22 Raptor;C17=Boeing|C-17 Globemaster III;C5M=Lockheed|C-5M Super Galaxy;V22=Bell-Boeing|V-22 Osprey;H60=Sikorsky|Black Hawk;H47=Boeing|CH-47 Chinook;H64=Boeing|AH-64 Apache;SR20=Cirrus|SR20;SR22=Cirrus|SR22;S22T=Cirrus|SR22T;DV20=Diamond|DA20 Katana;AJET=Dassault-Dornier|Alpha Jet;BCS1=Airbus|A220-100;BCS3=Airbus|A220-300;P180=Piaggio|P.180 Avanti;MD11=McDonnell Douglas|MD-11;PC21=Pilatus|PC-21;B407=Bell|407;S76=Sikorsky|S-76;H500=MD Helicopters|MD 500;A332=Airbus|A330-200;A338=Airbus|A330-800neo;A339=Airbus|A330-900neo;A359=Airbus|A350-900;A35K=Airbus|A350-1000;A388=Airbus|A380;A306=Airbus|A300-600;A30B=Airbus|A300B4;B737=Boeing|737-700;B38M=Boeing|737 MAX 8;B742=Boeing|747-200;B752=Boeing|757-200;B762=Boeing|767-200;B78X=Boeing|787-10;E135=Embraer|ERJ-135;E145=Embraer|ERJ-145;DA42=Diamond|DA42;EC25=Airbus Helicopters|H225;MD82=McDonnell Douglas|MD-82;MD83=McDonnell Douglas|MD-83;MD87=McDonnell Douglas|MD-87;MD88=McDonnell Douglas|MD-88;MD90=McDonnell Douglas|MD-90;AN24=Antonov|An-24;E120=Embraer|EMB-120 Brasilia;E110=Embraer|EMB-110 Bandeirante;H25B=Hawker|800;LJ35=Learjet|35;GA5C=Gulfstream|G500;GA6C=Gulfstream|G600;GA7C=Gulfstream|G700;GA8C=Gulfstream|G800;HDJT=Honda|HondaJet;SF50=Cirrus|Vision Jet;PC6T=Pilatus|PC-6 Porter;TOR=Panavia|Tornado;F4=McDonnell Douglas|F-4 Phantom II;SU27=Sukhoi|Su-27;HAWK=BAE Systems|Hawk;T6=North American|T-6 Texan;SPIT=Supermarine|Spitfire;P51=North American|P-51 Mustang;DC3=Douglas|DC-3;B703=Boeing|707;B721=Boeing|727-100;B732=Boeing|737-200;AN2=Antonov|An-2;PA18=Piper|PA-18 Super Cub;J3=Piper|J-3 Cub;C185=Cessna|185 Skywagon;H53=Sikorsky|CH-53 Sea Stallion;H53S=Sikorsky|CH-53E Super Stallion;LYNX=Westland|Lynx;PUMA=Aérospatiale|Puma;EH10=Leonardo|AW101;UH1=Bell|UH-1 Iroquois;S61=Sikorsky|S-61 Sea King;S64=Sikorsky|S-64 Skycrane;G2CA=Guimbal|Cabri G2;EXPL=MD Helicopters|MD Explorer;ALO2=Aérospatiale|Alouette II;ALO3=Aérospatiale|Alouette III;LAMA=Aérospatiale|Lama;C208=Cessna|208 Caravan;P46T=Piper|PA-46 Meridian;PA46=Piper|PA-46 Malibu;BE35=Beechcraft|Bonanza 35;BE36=Beechcraft|Bonanza 36;BE58=Beechcraft|Baron 58;BE55=Beechcraft|Baron 55;BE76=Beechcraft|Duchess""".split(
        ";"
    )
)
out = []
for k in sorted(G):
    L = G[k]
    f, n = FIX[k].split("|") if k in FIX else base(L)
    r = L[0]
    s = r[6]
    e = r[4]
    num = r[3]
    cat = "H" if s == "H" else "G" if s == "G" else "V" if s == "T" else e
    if n.lower().startswith(f.lower() + " "):
        n = n[len(f) + 1 :]
    out.append("%s|%s|%s|%s%s" % (k, f, n, cat, (num if num.isdigit() else "") + (e if s in "HGT" else "")))
# families without a model (special ICAO codes), described in app/families.js
out += """ULAC||Microlight|P1
GLID||Glider|P0
GLIM||Motor glider|P1
BALL||Balloon|P0
SHIP||Airship|P0
GYRO||Autogyro|G1P
UHEL||Microlight helicopter|H1P
PARA||Paramotor|P1
DRON||Drone|E0
ZZZZ||Aircraft not in the catalogue|P0
RS41||RS41 weather balloon|P0
MM10||M10 weather balloon|P0
MM20||M20 weather balloon|P0
GDFM||DFM weather balloon|P0
IMET||iMet weather balloon|P0
SOND||Rare weather balloon|P0
HAMB||Amateur balloon|P0""".split("\n")
abs_ = [k for k in FIX if k not in G]
if abs_:
    print("codes missing from the database:", abs_, file=sys.stderr)
assert not any("`" in o or "\\" in o for o in out)
print(
    "/* Generated by tools/glossary.py from vradarserver/standing-data: ICAO code|manufacturer|model|category and engines */"
)
print(
    "var GLO={};`"
    + "\n".join(out)
    + "`.split('\\n').forEach(function(l){var v=l.split('|');GLO[v[0]]={f:v[1],n:v[2],c:v[3][0],m:v[3].slice(1)}});"
)
