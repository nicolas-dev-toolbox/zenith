package app.zenith;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Iterator;
import java.util.Map;
import org.json.JSONObject;

/**
 * Copy of the app in a JSON file: collection, settings and friends' profile, to change phones.
 * The service keys are not in it ("c_": encrypted for this phone only).
 */
class Backup {

  static final String MIME = "application/json";

  private static boolean keepIt(String k) {
    return (
      !k.startsWith("c_") && !k.startsWith("q:") && !k.equals("fiKey") && !k.equals("potes") && !k.equals("notifVu")
    );
  }

  static String createKey(Context c, String page) throws Exception {
    JSONObject r = new JSONObject();
    for (Map.Entry<String, ?> e : Store.p(c).getAll().entrySet()) {
      Object v = e.getValue();
      if (v == null || !keepIt(e.getKey())) continue;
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
      .put("profil", Vault.readKey(c, "potes"))
      .toString();
  }

  /** Number of cards in the copy; exception if it is not a Zénith copy. */
  static int cards(JSONObject o) throws Exception {
    if (o.getInt("zenith") != 1) throw new Exception("version");
    JSONObject r = o.getJSONObject("reglages"),
      k = r.optJSONObject("col");
    if (k == null || k.getString("v").length() == 0) return 0;
    JSONObject col = new JSONObject(k.getString("v")),
      t = col.optJSONObject("t"),
      s = col.optJSONObject("s");
    return (t == null ? 0 : t.length()) + (s == null ? 0 : s.length());
  }

  /** Replaces everything except the service keys. Returns what the page has to put back in its own memory. */
  static String restoreFrom(Context c, JSONObject o) throws Exception {
    JSONObject r = o.getJSONObject("reglages");
    SharedPreferences p = Store.p(c);
    SharedPreferences.Editor e = p.edit();
    for (String k : p.getAll().keySet()) if (keepIt(k)) e.remove(k);
    for (Iterator<String> i = r.keys(); i.hasNext(); ) {
      String k = i.next();
      if (!keepIt(k)) continue;
      JSONObject x = r.getJSONObject(k);
      String t = x.getString("t");
      if (t.equals("s")) e.putString(k, x.getString("v"));
      else if (t.equals("l")) e.putLong(k, x.getLong("v"));
      else if (t.equals("i")) e.putInt(k, x.getInt("v"));
      else if (t.equals("b")) e.putBoolean(k, x.getBoolean("v"));
    }
    if (!e.commit()) throw new Exception("ecriture");
    String a = o.optString("profil");
    if (a.length() > 0) Vault.storeKey(c, "potes", a);
    JSONObject secretKey = o.optJSONObject("cles");
    if (secretKey != null && secretKey.optString("fiKey").length() > 0) Vault.storeKey(c, "fiKey", secretKey.getString("fiKey"));
    JSONObject g = o.optJSONObject("page");
    return g == null ? "{}" : g.toString();
  }
}
