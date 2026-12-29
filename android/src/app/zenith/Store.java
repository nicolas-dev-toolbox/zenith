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

/** Réglages (JSON écrit par l'interface) et chemins observés pendant la veille. */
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

  static String loc(double[] q, float acc) {
    return q == null
      ? "null"
      : String.format(Locale.US, "{\"lat\":%.6f,\"lon\":%.6f,\"alt\":%.1f,\"acc\":%.0f}", q[0], q[1], q[2], acc);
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

  static double[] enKm(double lat0, double lon0, double lat, double lon) {
    return new double[] { (lon - lon0) * 111.32 * Math.cos(Math.toRadians(lat0)), (lat - lat0) * 110.57 };
  }

  /** Secondes avant l'entrée dans le cercle en ligne droite, -1 si l'avion n'y entre pas dans les 10 minutes. */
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

  /** {appareil jamais croisé, compagnie jamais croisée} d'après la collection de l'interface et les passages en attente. */
  static synchronized boolean[] fresh(Context c, String type, String cie) {
    try {
      String j = p(c).getString("col", "");
      JSONObject o = j.length() > 0 ? new JSONObject(j) : new JSONObject();
      JSONObject t = o.optJSONObject("t"),
        a = o.optJSONObject("a");
      boolean nt = type.length() > 0 && (t == null || !t.has(type)),
        na = cie.length() > 0 && Names.airline(c, cie).length() > 0 && (a == null || !a.has(cie));
      JSONArray w = new JSONArray(p(c).getString("caught", "[]"));
      for (JSONObject x : got.values()) w.put(x);
      for (int i = 0; i < w.length(); i++) {
        JSONObject x = w.getJSONObject(i);
        if (type.equals(x.optString("type"))) nt = false;
        if (cie.equals(Names.code(x.optString("call")))) na = false;
      }
      /* même modèle sous un autre code officiel : déjà obtenu. Même règle que Col.eu */
      String nom = nt ? Names.type(c, type) : "";
      if (nom.length() > 0 && t != null) for (Iterator<String> i = t.keys(); nt && i.hasNext(); ) if (
        nom.equals(Names.type(c, i.next()))
      ) nt = false;
      if (nom.length() > 0) for (int i = 0; nt && i < w.length(); i++) if (
        nom.equals(Names.type(c, w.getJSONObject(i).optString("type")))
      ) nt = false;
      return new boolean[] { nt, na };
    } catch (Exception e) {
      return new boolean[] { false, false };
    }
  }

  /** Même règle que Col.over côté interface : dans le cercle choisi, rien d'autre. */
  /** Rayon du cercle en km, fixe : même valeur que cfg.radius dans app.js. */
  /** PRES : cercle proche, où une annonce vise le moment exact du passage (Plan). */
  static final double RAYON = 25,
    PRES = 7;

  /** Tout ce qui vole dans le cercle compte, même bas. Même règle que portee() dans app.js. */
  static double portee(double altM) {
    return RAYON;
  }

  static boolean over(double km, double radius) {
    return km <= radius;
  }

  /** Passages relevés appli fermée, remis à l'interface à la prochaine ouverture. */
  private static final Map<String, JSONObject> got = new HashMap<String, JSONObject>();
  private static final Map<String, Long> last = new HashMap<String, Long>();

  /** Distance au sol la plus courte à venir si l'appareil garde son cap, en km (moins de 5 minutes). */
  static double cpa(double e, double n, double gs, double track) {
    return cpa(e, n, gs, track, 300);
  }

  static double cpa(double e, double n, double gs, double track, double max) {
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
      /* ignoré */
    }
  }

  /** Le passage continue : on garde l'écart le plus petit, corrigé à chaque relevé (l'avion peut tourner). seg = au plus près depuis le relevé précédent, fwd = à venir. */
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
      /* ignoré */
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

  /** Temps pendant lequel la veille n'a rien pu relever (plus de 15 min sans relevé), pour le dire franchement à l'ouverture. */
  /** Compteur de la veille, par heure sur 24 h : relevés et temps d'activité. */
  static void actif(Context c, long now, long ms) {
    actif(c, now, ms, 1);
  }

  /** n = 0 : temps passé éveillé sans relevé. */
  static synchronized void actif(Context c, long now, long ms, int n0) {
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
      /* ignoré */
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
