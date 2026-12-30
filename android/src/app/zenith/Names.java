package app.zenith;

import android.content.Context;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** Names of aircraft and airlines for the notifications, read from the same files as the interface. */
class Names {

  static Map<String, String> types;
  private static JSONObject airlines;

  private static String text(Context c, String f) throws Exception {
    return new String(
      Api.read(f.equals("glossary.js") ? Lang.open(c.getAssets(), f) : c.getAssets().open(f)),
      "UTF-8"
    );
  }

  static Map<String, String> parseTypes(String s) {
    Map<String, String> m = new HashMap<String, String>();
    for (String l : s.substring(s.indexOf('`') + 1, s.lastIndexOf('`')).split("\n")) {
      String[] v = l.split("\\|");
      if (v.length > 2) m.put(v[0], (v[1] + " " + v[2]).trim());
    }
    return m;
  }

  static synchronized String type(Context c, String code) {
    try {
      if (types == null) types = parseTypes(text(c, "glossary.js"));
      String n = types.get(code);
      return n == null ? "" : n;
    } catch (Exception e) {
      return "";
    }
  }

  /** Rarity 1 to 6 (same source as the interface); 0 if unknown. */
  static final String[] LEVELS = { "", "Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic" };
  private static Map<String, Integer> rare;

  static Map<String, Integer> parseRare(String s) {
    Map<String, Integer> m = new HashMap<String, Integer>();
    String[] b = s.split("`");
    for (String z : b[1].split(" ")) {
      java.util.regex.Matcher q = java.util.regex.Pattern.compile("(\\w+?)([1-6])[LAGMH]\\d*").matcher(z);
      if (q.matches()) m.put("t" + q.group(1), Integer.valueOf(q.group(2)));
    }
    for (String z : b[3].split(" ")) if (z.length() > 3) m.put("a" + z.substring(0, 3), z.charAt(3) - '0');
    return m;
  }

  static synchronized int rare(Context c, String type, String carrier) {
    try {
      if (rare == null) rare = parseRare(text(c, "rarity.js"));
      Integer t = rare.get("t" + type),
        a = rare.get("a" + carrier);
      return Math.max(t == null ? 0 : t, a == null ? 0 : a);
    } catch (Exception e) {
      return 0;
    }
  }

  /** Categories of a type: L airliners, A business, G light, M military, H helicopters (a military helicopter has both). */
  private static Map<String, String> cats;

  static Map<String, String> parseCats(String r, String g) {
    Map<String, String> m = new HashMap<String, String>();
    for (String z : r.split("`")[1].split(" ")) {
      java.util.regex.Matcher q = java.util.regex.Pattern.compile("(\\w+?)[1-6]([LAGMH])\\d*").matcher(z);
      if (q.matches()) m.put(q.group(1), q.group(2));
    }
    for (String l : g.substring(g.indexOf('`') + 1, g.lastIndexOf('`')).split("\n")) {
      String[] v = l.split("\\|");
      if (v.length > 3 && v[3].startsWith("H")) {
        String u = m.get(v[0]);
        m.put(v[0], u == null ? "H" : u.contains("H") ? u : u + "H");
      }
    }
    return m;
  }

  static synchronized String cats(Context c, String type) {
    try {
      if (cats == null) cats = parseCats(text(c, "rarity.js"), text(c, "glossary.js"));
      String s = cats.get(type);
      return s == null ? "" : s;
    } catch (Exception e) {
      return "";
    }
  }

  /** Registration sent as a flight number: it is not an airline. Same rule in main/routes.js. */
  static String flight(String c, String r) {
    return c.matches("[A-Z]{3}\\d.*") && r.indexOf('-') > 0 && r.replace("-", "").equals(c) ? r : c;
  }

  /** Same rules as in models.js: an airline is written and counted only if it goes with the model; a model is believed only if it can fly this way. */
  private static Map<String, Integer> rows;
  private static Map<String, String> engines;

  static Map<String, Integer> parseLines(String s) {
    Map<String, Integer> m = new HashMap<String, Integer>();
    for (String z : s.split("`")[3].split(" ")) {
      java.util.regex.Matcher q = java.util.regex.Pattern.compile("(\\w{3})[1-6]\\D*(\\d+)").matcher(z);
      if (q.matches()) m.put(q.group(1), Integer.valueOf(q.group(2)));
    }
    return m;
  }

  static Map<String, String> parseEngines(String g) {
    Map<String, String> m = new HashMap<String, String>();
    for (String l : g.substring(g.indexOf('`') + 1, g.lastIndexOf('`')).split("\n")) {
      String[] v = l.split("\\|");
      if (v.length > 3 && v[3].length() > 0) m.put(v[0], v[3]);
    }
    return m;
  }

  static boolean sure(String t, String a, String cat, String engine, int n) {
    if (
      a.length() == 0 ||
      t.length() == 0 ||
      (a + " " + t).matches("LOG BN2P|RYR LJ45|SVA (GL|F9|FA|H25|C)\\w*|KAL [A-Z]\\w*")
    ) return true;
    if (n >= 600 || a.matches("MAY|LDA|CLH|EWE|FBU")) return cat.length() == 0 || cat.indexOf('L') >= 0;
    return !(n >= 100 && engine.startsWith("P") && !t.matches("BN2P|TRIS|C402|C404|P212|PA31"));
  }

  /** engine: letter and number of engines. "P0" (balloon, glider) has no limit: a weather balloon climbs to 30 km. */
  static boolean possible(String engine, double kt, double m) {
    if (engine.equals("P0")) return true;
    return engine.startsWith("P") ? !(kt > 400 || m > 10700) : !engine.startsWith("H") || !(kt > 230 || m > 7600);
  }

  private static synchronized String engine(Context c, String t) {
    try {
      if (engines == null) engines = parseEngines(text(c, "glossary.js"));
      String s = engines.get(t);
      return s == null ? "" : s;
    } catch (Exception e) {
      return "";
    }
  }

  /** Airline code of a flight, empty if it does not go with the model. */
  static synchronized String sure(Context c, String type, String call) {
    String a = code(call);
    try {
      if (rows == null) rows = parseLines(text(c, "rarity.js"));
      Integer n = rows.get(a);
      return sure(type, a, cats(c, type), engine(c, type), n == null ? 0 : n) ? a : "";
    } catch (Exception e) {
      return a;
    }
  }

  /** ZZZZ, unknown model: too fast for a home-built aircraft, it is looked up by its address. */
  static boolean possible(Context c, String type, double kt, double m) {
    return possible(type.equals("ZZZZ") ? "P" : engine(c, type), kt, m);
  }

  static String code(String call) {
    return call.matches("[A-Z]{3}\\d.*") ? call.substring(0, 3) : "";
  }

  static synchronized String airline(Context c, String code) {
    try {
      if (airlines == null) {
        String s = text(c, "airlines.js");
        airlines = new JSONObject(s.substring(s.indexOf('{'), s.lastIndexOf('}') + 1));
      }
      return airlines.optString(code, "");
    } catch (Exception e) {
      return "";
    }
  }
}
