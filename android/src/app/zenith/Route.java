package app.zenith;

import org.json.JSONArray;
import org.json.JSONObject;

/** Does the announced route fit the observed flight? Same rule as Sky.fits in app/sky.js (compared by the routes test). */
class Route {

  static final double R = Math.PI / 180;

  static double km(double a, double b, double c, double d) {
    double s =
      Math.pow(Math.sin(((c - a) * R) / 2), 2) +
      Math.cos(a * R) * Math.cos(c * R) * Math.pow(Math.sin(((d - b) * R) / 2), 2);
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  static double bearing(double a, double b, double c, double d) {
    double y = Math.sin((d - b) * R) * Math.cos(c * R),
      x = Math.cos(a * R) * Math.sin(c * R) - Math.sin(a * R) * Math.cos(c * R) * Math.cos((d - b) * R);
    return (((Math.atan2(y, x) / R) % 360) + 360) % 360;
  }

  static double turn(double a, double b) {
    return Math.abs(((a - b + 540) % 360) - 180);
  }

  /** oa, ob = departure; da, db = arrival; alt in m, vs in m/s, gs in knots. Score (small = better) or -1 if inconsistent. */
  static double fits(
    double oa,
    double ob,
    double da,
    double db,
    double lat,
    double lon,
    double track,
    double gs,
    double alt,
    double vs
  ) {
    double a = km(oa, ob, lat, lon),
      b = km(lat, lon, da, db),
      dd = km(oa, ob, da, db),
      near = Math.min(a, b),
      det = a + b - dd;
    if (dd < 40) return -1;
    double lim = near < 90 ? Math.min(110, 2 * near + 15) : 30 + dd * .03;
    if (det > lim) return -1;
    double h = turn(track, bearing(lat, lon, da, db));
    if (gs > 120) {
      if (near > 110 && h > 34) return -1;
      if (b > 70 && a > 45 && h > 95) return -1;
    }
    if (alt > 900 + a * 170 || alt > 1500 + b * 110) return -1;
    if (b > 250 && a > 60 && alt < 2200 && dd > 400) return -1;
    if (b < 70 && a > 150 && vs > 6) return -1;
    if (a < 80 && b > 200 && vs < -6) return -1;
    return det / lim + (h / 90) * (near > 60 ? 1 : .3);
  }

  /** "Nantes to Lisbon", or "" if neither database gives a consistent route. */
  static String text(String call, double lat, double lon, double track, double gs, double alt, double vs) {
    if (!call.matches("[A-Z]{3}\\d[A-Z0-9]*")) return "";
    String best = "";
    double bs = 9;
    try {
      JSONObject f = new JSONObject(new String(Api.get("https://api.adsbdb.com/v0/callsign/" + call), "UTF-8"))
          .getJSONObject("response")
          .getJSONObject("flightroute"),
        o = f.getJSONObject("origin"),
        d = f.getJSONObject("destination");
      double s = fits(
        o.getDouble("latitude"),
        o.getDouble("longitude"),
        d.getDouble("latitude"),
        d.getDouble("longitude"),
        lat,
        lon,
        track,
        gs,
        alt,
        vs
      );
      if (s >= 0 && s < bs) {
        bs = s;
        best =
          TextRepair.clean(o.optString("municipality")) +
          " " +
          Lang.t("vers") +
          " " +
          TextRepair.clean(d.optString("municipality"));
      }
    } catch (Exception e) {
      /* inconnu */
    }
    try {
      JSONArray l = new JSONObject(
        new String(
          Api.get("https://vrs-standing-data.adsb.lol/routes/" + call.substring(0, 2) + "/" + call + ".json"),
          "UTF-8"
        )
      ).getJSONArray("_airports");
      for (int i = 1; i < l.length(); i++) {
        JSONObject o = l.getJSONObject(i - 1),
          d = l.getJSONObject(i);
        double s = fits(
          o.getDouble("lat"),
          o.getDouble("lon"),
          d.getDouble("lat"),
          d.getDouble("lon"),
          lat,
          lon,
          track,
          gs,
          alt,
          vs
        );
        if (s >= 0 && s < bs) {
          bs = s;
          best = TextRepair.clean(o.optString("location")) + " " + Lang.t("vers") + " " + TextRepair.clean(d.optString("location"));
        }
      }
    } catch (Exception e) {
      /* inconnu */
    }
    return best;
  }
}
