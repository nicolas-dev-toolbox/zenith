# Orbit of the Station computed by PyEphem, for sky.js (pip install ephem)
import ephem, math, datetime, json, os

n = datetime.datetime(2026, 12, 22, 16, 0)
doy = 356 + 16 / 24
l1 = "1 25544U 98067A   26%012.8f  .00016000  00000-0  29000-3 0  9990" % doy
l2 = "2 25544  51.6400 120.0000 0006000  90.0000 270.0000 15.50000000400000"
ck = lambda l: l[:68].ljust(68) + str(sum(int(c) if c.isdigit() else c == "-" for c in l[:68]) % 10)
l1, l2 = ck(l1), ck(l2)
o = ephem.Observer()
o.lat, o.lon, o.elevation = "43.3", "5.4", 50
o.pressure = 0
out = []
for m in range(0, 72 * 60, 7):
    o.date = n + datetime.timedelta(minutes=m)
    s = ephem.readtle("ISS", l1, l2)
    s.compute(o)
    u = ephem.Sun(o)
    out.append(
        [
            int((n - datetime.datetime(1970, 1, 1)).total_seconds() + m * 60) * 1000,
            math.degrees(s.az),
            math.degrees(s.alt),
            s.range / 1000,
            bool(s.eclipsed),
            math.degrees(u.alt),
        ]
    )
json.dump({"l1": l1, "l2": l2, "r": out}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "iss-reference.json"), "w"))
