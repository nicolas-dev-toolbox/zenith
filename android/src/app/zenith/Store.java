package app.zenith;

import android.content.Context;
import android.content.SharedPreferences;
import android.location.Location;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Settings (JSON written by the interface) and paths observed during the watch. */
class Store {

  static SharedPreferences p(Context c) {
    return c.getSharedPreferences("zenith", Context.MODE_PRIVATE);
  }

  static JSONObject cfg(Context c) {
    try {
      return new JSONObject(p(c).getString("cfg", "{}"));
    } catch (Exception e) {
      return new JSONObject();
    }
  }

  static void pos(Context c, Location l) {
    p(c)
      .edit()
      .putString("lat", String.valueOf(l.getLatitude()))
      .putString("lon", String.valueOf(l.getLongitude()))
      .putString("alt", String.valueOf(l.hasAltitude() ? l.getAltitude() : 50))
      .apply();
  }

  static double[] pos(Context c) {
    try {
      SharedPreferences q = p(c);
      return new double[] {
        Double.parseDouble(q.getString("lat", "")),
        Double.parseDouble(q.getString("lon", "")),
        Double.parseDouble(q.getString("alt", "50")),
      };
    } catch (Exception e) {
      return null;
    }
  }

  static String loc(double[] q, float accuracyM) {
    return q == null
      ? "null"
      : String.format(Locale.US, "{\"lat\":%.6f,\"lon\":%.6f,\"alt\":%.1f,\"acc\":%.0f}", q[0], q[1], q[2], accuracyM);
  }

  static final Map<String, ArrayList<double[]>> tracks = new HashMap<String, ArrayList<double[]>>();

  static synchronized void add(String hex, double lat, double lon, double alt, long t) {
    ArrayList<double[]> l = tracks.get(hex);
    if (l == null) {
      l = new ArrayList<double[]>();
      tracks.put(hex, l);
    }
    l.add(new double[] { lat, lon, alt, t });
    while (l.size() > 150) l.remove(0);
  }

  static synchronized void trim(long now) {
    Iterator<Map.Entry<String, ArrayList<double[]>>> it = tracks.entrySet().iterator();
    while (it.hasNext()) {
      ArrayList<double[]> l = it.next().getValue();
      if (l.isEmpty() || now - l.get(l.size() - 1)[3] > 600000) it.remove();
    }
  }

  static synchronized List<String> ids() {
    return new ArrayList<String>(tracks.keySet());
  }

  static synchronized String json() {
    try {
      JSONObject o = new JSONObject();
      for (Map.Entry<String, ArrayList<double[]>> e : tracks.entrySet()) {
        JSONArray a = new JSONArray();
        for (double[] d : e.getValue()) {
          JSONArray q = new JSONArray();
          for (double v : d) q.put(v);
          a.put(q);
        }
        o.put(e.getKey(), a);
      }
      return o.toString();
    } catch (Exception e) {
      return "{}";
    }
  }

  static double[] toKm(double lat0, double lon0, double lat, double lon) {
    return new double[] { (lon - lon0) * 111.32 * Math.cos(Math.toRadians(lat0)), (lat - lat0) * 110.57 };
  }

  /** Seconds before entering the circle in a straight line, -1 if the aircraft does not enter it within 10 minutes. */
  static double entry(double e, double n, double gsKt, double track, double r) {
    double v = (gsKt * 1.852) / 3600,
      ve = v * Math.sin(Math.toRadians(track)),
      vn = v * Math.cos(Math.toRadians(track));
    double A = ve * ve + vn * vn,
      B = e * ve + n * vn,
      C = e * e + n * n - r * r,
      D = B * B - A * C;
    if (C <= 0) return 0;
    if (A < 1e-9 || B >= 0 || D < 0) return -1;
    double t = (-B - Math.sqrt(D)) / A;
    return t < 600 ? t : -1;
  }

  /** {aircraft never seen, airline never seen} from the collection of the interface and the pending passes. */
  static synchronized boolean[] fresh(Context c, String type, String carrier) {
    try {
      String j = p(c).getString("col", "");
      JSONObject o = j.length() > 0 ? new JSONObject(j) : new JSONObject();
      JSONObject t = o.optJSONObject("t"),
        a = o.optJSONObject("a");
      boolean nt = type.length() > 0 && (t == null || !t.has(type)),
        na = carrier.length() > 0 && Names.airline(c, carrier).length() > 0 && (a == null || !a.has(carrier));
      JSONArray w = new JSONArray(p(c).getString("caught", "[]"));
      for (JSONObject x : got.values()) w.put(x);
      for (int i = 0; i < w.length(); i++) {
        JSONObject x = w.getJSONObject(i);
        if (type.equals(x.optString("type"))) nt = false;
        if (carrier.equals(Names.code(x.optString("call")))) na = false;
      }
      /* Same model under another official code: already owned. Same rule in the page. */
      String nameText = nt ? Names.type(c, type) : "";
      if (nameText.length() > 0 && t != null) for (Iterator<String> i = t.keys(); nt && i.hasNext(); ) if (
        nameText.equals(Names.type(c, i.next()))
      ) nt = false;
      if (nameText.length() > 0) for (int i = 0; nt && i < w.length(); i++) if (
        nameText.equals(Names.type(c, w.getJSONObject(i).optString("type")))
      ) nt = false;
      return new boolean[] { nt, na };
    } catch (Exception e) {
      return new boolean[] { false, false };
    }
  }

  /** Same rule as in the page: inside the circle, nothing else. */
  /** Radius of the circle in km, fixed: same value in main/config.js. */
  /** PRES: close circle, where a notification aims at the exact moment of the pass (Planner). */
  static final double RADIUS = 25,
    CLOSE_KM = 7;

  /** Everything flying inside the circle counts, even low. Same rule in main/config.js. */
  static double reachKm(double altM) {
    return RADIUS;
  }

  static boolean over(double km, double radius) {
    return km <= radius;
  }

  /** Passes read while the app is closed, handed to the interface at the next opening. */
  private static final Map<String, JSONObject> got = new HashMap<String, JSONObject>();
  private static final Map<String, Long> last = new HashMap<String, Long>();

  /** Shortest ground distance to come if the aircraft keeps its heading, in km (less than 5 minutes). */
  static double closestApproach(double e, double n, double gs, double track) {
    return closestApproach(e, n, gs, track, 300);
  }

  static double closestApproach(double e, double n, double gs, double track, double max) {
    double v = (gs * 1.852) / 3600,
      a = Math.toRadians(track),
      ve = v * Math.sin(a),
      vn = v * Math.cos(a);
    double t = v > 0 ? Math.max(0, Math.min(max, -(e * ve + n * vn) / (v * v))) : 0;
    return Math.hypot(e + ve * t, n + vn * t);
  }

  static synchronized void caught(String hex, String type, String call, String reg, double alt, long t, double d) {
    Long p = last.get(hex);
    last.put(hex, t);
    if (p != null && t - p < 3600000) return;
    try {
      got.put(
        hex + "@" + t,
        new JSONObject()
          .put("id", hex)
          .put("type", type)
          .put("call", call)
          .put("reg", reg)
          .put("alt", Math.round(alt))
          .put("t", t)
          .put("d", Math.round(d * 100) / 100.0)
      );
    } catch (Exception e) {
      /* Ignored. */
    }
  }

  /** The pass goes on: keep the smallest distance, corrected at each reading (the aircraft can turn). seg = closest since the previous reading, fwd = to come. */
  private static final Map<String, Double> real = new HashMap<String, Double>();

  static synchronized void closer(Context c, String hex, double seg, double fwd) {
    Double r = real.get(hex);
    double past = r == null ? seg : Math.min(r, seg);
    real.put(hex, past);
    double d = Math.round(Math.min(past, fwd) * 100) / 100.0;
    try {
      JSONArray a = new JSONArray(p(c).getString("caught", "[]"));
      for (int i = a.length() - 1; i >= 0; i--) if (hex.equals(a.getJSONObject(i).optString("id"))) {
        if (a.getJSONObject(i).optDouble("d", -1) != d) {
          a.getJSONObject(i).put("d", d);
          p(c).edit().putString("caught", a.toString()).apply();
        }
        return;
      }
    } catch (Exception e) {
      /* Ignored. */
    }
  }

  static synchronized void keep(Context c, long now) {
    if (got.isEmpty()) return;
    try {
      JSONArray a = new JSONArray(p(c).getString("caught", "[]")),
        b = new JSONArray();
      for (int i = Math.max(0, a.length() + got.size() - 3000); i < a.length(); i++) b.put(a.get(i));
      for (JSONObject o : got.values()) b.put(o);
      p(c).edit().putString("caught", b.toString()).commit();
      got.clear();
      if (real.size() > 300) real.clear();
      Iterator<Long> it = last.values().iterator();
      while (it.hasNext()) if (now - it.next() > 7200000) it.remove();
    } catch (Exception e) {
      android.util.Log.w("Zenith", "collection", e);
    }
  }

  /** Time during which the watch could not read anything (more than 15 min without a reading), to say it frankly at the opening. */
  /** Counter of the watch, per hour over 24 h: readings and activity time. */
  static void activity(Context c, long now, long ms) {
    activity(c, now, ms, 1);
  }

  /** n = 0: time spent awake without a reading. */
  static synchronized void activity(Context c, long now, long ms, int n0) {
    try {
      JSONObject o = new JSONObject(p(c).getString("actif", "{}")),
        n = new JSONObject();
      long h = now / 3600000;
      Iterator<String> it = o.keys();
      while (it.hasNext()) {
        String k = it.next();
        if (h - Long.parseLong(k) < 24) n.put(k, o.get(k));
      }
      JSONArray a = n.optJSONArray("" + h);
      n.put("" + h, new JSONArray().put((a == null ? 0 : a.optInt(0)) + n0).put((a == null ? 0 : a.optLong(1)) + ms));
      p(c).edit().putString("actif", n.toString()).apply();
    } catch (Exception e) {
      /* Ignored. */
    }
  }

  static synchronized void scanned(Context c, long now) {
    long l = p(c).getLong("scan", 0),
      g = p(c).getLong("trou", 0);
    if (l > 0 && now - l > 900000) g += now - l;
    p(c).edit().putLong("scan", now).putLong("trou", g).apply();
  }

  static synchronized long takeGap(Context c, long now) {
    long l = p(c).getLong("scan", 0),
      g = p(c).getLong("trou", 0);
    if (l > 0 && now - l > 900000) g += now - l;
    p(c).edit().putLong("scan", now).putLong("trou", 0).commit();
    return g;
  }

  static synchronized String takeCaught(Context c) {
    String s = p(c).getString("caught", "[]");
    p(c).edit().remove("caught").commit();
    return s;
  }
}
