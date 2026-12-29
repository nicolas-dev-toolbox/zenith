package app.zenith;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Calendar;
import org.json.JSONObject;

/** Règles des notifications, choisies dans Réglages > Notifications. Mêmes règles que notif.js. */
class Notif {

  static JSONObject of(JSONObject cfg) {
    JSONObject n = cfg.optJSONObject("n");
    if (n != null) return n;
    n = new JSONObject();
    try {
      n.put("on", cfg.optBoolean("alerts", false) || cfg.optBoolean("issAlerts", false));
    } catch (Exception e) {
      /* impossible */
    }
    return n;
  }

  static boolean ouvert(int de, int a, String jours, int jour, int h) {
    return jours.indexOf('0' + jour) >= 0 && (de < a ? h >= de && h < a : h >= de || h < a);
  }

  static boolean ouvert(JSONObject n) {
    Calendar c = Calendar.getInstance();
    return ouvert(
      n.optInt("de", 9),
      n.optInt("a", 20),
      n.optString("jours", "1234567"),
      ((c.get(Calendar.DAY_OF_WEEK) + 5) % 7) + 1,
      c.get(Calendar.HOUR_OF_DAY)
    );
  }

  /** 0 : non ; 1 : oui, dans la limite du temps minimum ; 2 : toujours (nouveauté, légendaire). */
  static int veut(
    boolean neuf,
    int rare0,
    int prox,
    String cat,
    boolean fort,
    boolean ouvert,
    boolean nu,
    int rare,
    double km,
    String cats
  ) {
    if (fort && rare >= 5) return 2;
    if (!ouvert) return 0;
    if (cat.length() < 5) {
      boolean ok = false;
      for (char c : cats.toCharArray()) ok |= cat.indexOf(c) >= 0;
      if (!ok) return 0;
    }
    if (neuf && nu) return 2;
    if ((rare0 > 0 && rare >= rare0) || (prox > 0 && km <= prox)) return rare >= 5 ? 2 : 1;
    return 0;
  }

  static boolean espace(int esp, boolean nu, boolean iss, double km) {
    return (esp >= 1 && nu) || (esp >= 2 && iss) || (esp == 3 && km <= 7);
  }

  static long minuit() {
    Calendar c = Calendar.getInstance();
    c.add(Calendar.DAY_OF_YEAR, 1);
    c.set(Calendar.HOUR_OF_DAY, 0);
    c.set(Calendar.MINUTE, 0);
    c.set(Calendar.SECOND, 0);
    return c.getTimeInMillis();
  }

  static boolean muet(Context c) {
    return Store.p(c).getLong("muet", 0) > System.currentTimeMillis();
  }

  static int jour() {
    Calendar c = Calendar.getInstance();
    return c.get(Calendar.YEAR) * 1000 + c.get(Calendar.DAY_OF_YEAR);
  }

  private static int faits(Context c) {
    SharedPreferences p = Store.p(c);
    return p.getInt("nj", 0) == jour() ? p.getInt("nc", 0) : 0;
  }

  /** Reste-t-il de la place aujourd'hui ? Un légendaire passe toujours. */
  static boolean place(Context c, JSONObject n, int rare) {
    int m = n.optInt("max", 0);
    return m == 0 || rare >= 5 || faits(c) < m;
  }

  static void compte(Context c) {
    int k = faits(c);
    Store.p(c)
      .edit()
      .putInt("nj", jour())
      .putInt("nc", k + 1)
      .putLong("lastAlert", System.currentTimeMillis())
      .apply();
  }

  static boolean avion(Context c, JSONObject cfg, String type, boolean nu, double km) {
    JSONObject n = of(cfg);
    if (!n.optBoolean("on", false) || muet(c)) return false;
    int rare = Names.rare(c, type, "");
    int v = veut(
      n.optBoolean("neuf", true),
      n.optInt("rare", 0),
      n.optInt("prox", 0),
      n.optString("cat", "LMHAG"),
      n.optBoolean("fort", false),
      ouvert(n),
      nu,
      rare,
      km,
      Names.cats(c, type)
    );
    if (v == 0 || !place(c, n, rare)) return false;
    return v == 2 || System.currentTimeMillis() - Store.p(c).getLong("lastAlert", 0) >= n.optLong("gap", 0) * 60000L;
  }

  static boolean objet(Context c, JSONObject cfg, String id, boolean nu, double km) {
    JSONObject n = of(cfg);
    return (
      n.optBoolean("on", false) &&
      !muet(c) &&
      ouvert(n) &&
      place(c, n, 0) &&
      espace(n.optInt("esp", 1), nu, "sat:25544".equals(id), km)
    );
  }

  static boolean active(Context c, JSONObject cfg) {
    JSONObject n = of(cfg);
    return n.optBoolean("on", false) && !muet(c) && (ouvert(n) || n.optBoolean("fort", false));
  }

  /** Compteurs du jour pour le résumé, tenus appli ouverte ou fermée. */
  static void note(Context c, String nom, boolean nu, int rare) {
    SharedPreferences p = Store.p(c);
    boolean j = p.getInt("bj", 0) == jour();
    SharedPreferences.Editor e = p
      .edit()
      .putInt("bj", jour())
      .putInt("bn", (j ? p.getInt("bn", 0) : 0) + 1)
      .putInt("bu", (j ? p.getInt("bu", 0) : 0) + (nu ? 1 : 0));
    if (!j || rare > p.getInt("br", 0)) e.putInt("br", rare).putString("bt", nom);
    e.apply();
  }

  static String[] resume(int n, int nu, int rare, String top) {
    String s = nu == 0 ? Lang.t("Aucune nouveauté.") : nu == 1 ? Lang.t("1 nouveauté.") : Lang.f("{0} nouveautés.", nu);
    if (rare > 1 && top.length() > 0) s +=
      " " +
      Lang.t("Le plus rare :") +
      " " +
      top +
      ", " +
      Lang.t(Names.NIV[rare]).toLowerCase(java.util.Locale.FRANCE) +
      ".";
    return new String[] { Lang.f(n > 1 ? "{0} passages aujourd'hui" : "{0} passage aujourd'hui", n), s };
  }

  static void bilan(Context c, JSONObject cfg) {
    JSONObject n = of(cfg);
    int h = n.optInt("bilan", 0);
    SharedPreferences p = Store.p(c);
    if (
      !n.optBoolean("on", false) ||
      h == 0 ||
      Calendar.getInstance().get(Calendar.HOUR_OF_DAY) != h ||
      p.getInt("bd", 0) == jour() ||
      p.getInt("bj", 0) != jour()
    ) return;
    p.edit().putInt("bd", jour()).apply();
    String[] r = resume(p.getInt("bn", 0), p.getInt("bu", 0), p.getInt("br", 0), p.getString("bt", ""));
    Watch.alert(c, "", r[0], r[1], null, 5);
  }
}
