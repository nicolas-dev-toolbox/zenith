package app.zenith;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Iterator;
import java.util.Map;
import org.json.JSONObject;

/**
 * Copie de l'appli dans un fichier JSON : collection, réglages et profil d'ami, pour changer de téléphone.
 * Les clés de services n'y sont pas (« c_ » : chiffrées pour ce téléphone seulement).
 */
class Sauvegarde {

  static final String MIME = "application/json";

  private static boolean garde(String k) {
    return (
      !k.startsWith("c_") && !k.startsWith("q:") && !k.equals("fiKey") && !k.equals("potes") && !k.equals("notifVu")
    );
  }

  static String cree(Context c, String page) throws Exception {
    JSONObject r = new JSONObject();
    for (Map.Entry<String, ?> e : Store.p(c).getAll().entrySet()) {
      Object v = e.getValue();
      if (v == null || !garde(e.getKey())) continue;
      String t =
        v instanceof String
          ? "s"
          : v instanceof Long
            ? "l"
            : v instanceof Integer
              ? "i"
              : v instanceof Boolean
                ? "b"
                : null;
      if (t != null) r.put(e.getKey(), new JSONObject().put("t", t).put("v", v));
    }
    return new JSONObject()
      .put("zenith", 1)
      .put("date", System.currentTimeMillis())
      .put("reglages", r)
      .put("page", new JSONObject(page))
      .put("profil", Coffre.lit(c, "potes"))
      .toString();
  }

  /** Nombre de cartes de la copie ; exception si ce n'est pas une copie de Zénith. */
  static int cartes(JSONObject o) throws Exception {
    if (o.getInt("zenith") != 1) throw new Exception("version");
    JSONObject r = o.getJSONObject("reglages"),
      k = r.optJSONObject("col");
    if (k == null || k.getString("v").length() == 0) return 0;
    JSONObject col = new JSONObject(k.getString("v")),
      t = col.optJSONObject("t"),
      s = col.optJSONObject("s");
    return (t == null ? 0 : t.length()) + (s == null ? 0 : s.length());
  }

  /** Remplace tout, sauf les clés de services. Rend ce que la page doit remettre dans sa propre mémoire. */
  static String reprend(Context c, JSONObject o) throws Exception {
    JSONObject r = o.getJSONObject("reglages");
    SharedPreferences p = Store.p(c);
    SharedPreferences.Editor e = p.edit();
    for (String k : p.getAll().keySet()) if (garde(k)) e.remove(k);
    for (Iterator<String> i = r.keys(); i.hasNext(); ) {
      String k = i.next();
      if (!garde(k)) continue;
      JSONObject x = r.getJSONObject(k);
      String t = x.getString("t");
      if (t.equals("s")) e.putString(k, x.getString("v"));
      else if (t.equals("l")) e.putLong(k, x.getLong("v"));
      else if (t.equals("i")) e.putInt(k, x.getInt("v"));
      else if (t.equals("b")) e.putBoolean(k, x.getBoolean("v"));
    }
    if (!e.commit()) throw new Exception("ecriture");
    String a = o.optString("profil");
    if (a.length() > 0) Coffre.met(c, "potes", a);
    JSONObject cle = o.optJSONObject("cles");
    if (cle != null && cle.optString("fiKey").length() > 0) Coffre.met(c, "fiKey", cle.getString("fiKey"));
    JSONObject g = o.optJSONObject("page");
    return g == null ? "{}" : g.toString();
  }
}
