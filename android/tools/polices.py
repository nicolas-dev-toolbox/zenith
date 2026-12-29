# Lettres accentuées d'Europe centrale et de l'Est (ł č š ő ş ț…), absentes des polices de base : python3 tools/polices.py <dossier des paquets npm @fontsource décompressés>
# Produit app/<police>-x.woff2, déclarées avec unicode-range (voir style.css et themes.css). Chaque paquet : npm pack @fontsource-variable/<nom>.
import sys, os, subprocess
from fontTools.ttLib import TTFont

A = os.path.dirname(os.path.abspath(__file__)) + "/../app/"
D = sys.argv[1]
U = "U+0100-017F,U+0218-021B,U+0228-0229,U+02BB,U+1E80-1E85,U+1E9E,U+1EF2-1EF3"
for o, p, f in [
    ("anybody", "anybody", "anybody-latin-ext-standard-normal"),
    ("schibsted", "schibsted-grotesk", "schibsted-grotesk-latin-ext-wght-normal"),
    ("spartan", "league-spartan", "league-spartan-latin-ext-wght-normal"),
    ("mona", "mona-sans", "mona-sans-latin-ext-standard-normal"),
    ("archivo", "archivo", "archivo-latin-ext-standard-normal"),
    ("archivo-i", "archivo", "archivo-latin-ext-standard-italic"),
    ("hanken", "hanken-grotesk", "hanken-grotesk-latin-ext-wght-normal"),
]:
    s = "%s/%s/package/files/%s.woff2" % (D, p, f)
    d = A + o + "-x.woff2"
    subprocess.check_call(
        ["pyftsubset", s, "--unicodes=" + U, "--flavor=woff2", "--layout-features=*", "--output-file=" + d]
    )
    t = TTFont(d)
    c = t.getBestCmap()
    print(
        o,
        len(c),
        os.path.getsize(d) // 1024,
        "ko",
        [(a.axisTag, a.minValue, a.maxValue) for a in t["fvar"].axes],
        "manque",
        "".join(x for x in "ąćčďěęğłńňőřśşšťůűźžżĀēīŁŠŽČİıĲȘșȚțȨȩ" if ord(x) not in c),
    )
