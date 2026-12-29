package app.zenith;

import android.content.Context;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** Noms d'appareils et de compagnies pour les notifications, lus dans les mêmes fichiers que l'interface. */
class Names {

  static Map<String, String> types;
  private static JSONObject cies;

  private static String text(Context c, String f) throws Exception {
    return new String(
      Api.read(f.equals("glossaire.js") ? Lang.open(c.getAssets(), f) : c.getAssets().open(f)),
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
      if (types == null) types = parseTypes(text(c, "glossaire.js"));
      String n = types.get(code);
      return n == null ? "" : n;
    } catch (Exception e) {
      return "";
    }
  }

  /** Rareté 1 à 6 (rarete.js, même source que l'interface) ; 0 si inconnue. */
  static final String[] NIV = { "", "Commun", "Peu commun", "Rare", "Épique", "Légendaire", "Mythique" };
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

  static synchronized int rare(Context c, String type, String cie) {
    try {
      if (rare == null) rare = parseRare(text(c, "rarete.js"));
      Integer t = rare.get("t" + type),
        a = rare.get("a" + cie);
      return Math.max(t == null ? 0 : t, a == null ? 0 : a);
    } catch (Exception e) {
      return 0;
    }
  }

  /** Catégories d'un type : L ligne, A affaires, G légers, M militaires, H hélicoptères (un hélicoptère militaire a les deux). */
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
      if (cats == null) cats = parseCats(text(c, "rarete.js"), text(c, "glossaire.js"));
      String s = cats.get(type);
      return s == null ? "" : s;
    } catch (Exception e) {
      return "";
    }
  }

  /** Immatriculation envoyée comme numéro de vol : ce n'est pas une compagnie. Même règle que vraiVol (app.js). */
  static String vol(String c, String r) {
    return c.matches("[A-Z]{3}\\d.*") && r.indexOf('-') > 0 && r.replace("-", "").equals(c) ? r : c;
  }

  /** Même règle que cieSure et typePossible (models.js) : une compagnie n'est écrite et comptée que si elle va avec le modèle ; un modèle n'est cru que s'il peut voler ainsi. */
  private static Map<String, Integer> lignes;
  private static Map<String, String> moteurs;

  static Map<String, Integer> parseLignes(String s) {
    Map<String, Integer> m = new HashMap<String, Integer>();
    for (String z : s.split("`")[3].split(" ")) {
      java.util.regex.Matcher q = java.util.regex.Pattern.compile("(\\w{3})[1-6]\\D*(\\d+)").matcher(z);
      if (q.matches()) m.put(q.group(1), Integer.valueOf(q.group(2)));
    }
    return m;
  }

  static Map<String, String> parseMoteurs(String g) {
    Map<String, String> m = new HashMap<String, String>();
    for (String l : g.substring(g.indexOf('`') + 1, g.lastIndexOf('`')).split("\n")) {
      String[] v = l.split("\\|");
      if (v.length > 3 && v[3].length() > 0) m.put(v[0], v[3].substring(0, 1));
    }
    return m;
  }

  static boolean sure(String t, String a, String cat, String moteur, int n) {
    if (
      a.length() == 0 ||
      t.length() == 0 ||
      (a + " " + t).matches("LOG BN2P|RYR LJ45|SVA (GL|F9|FA|H25|C)\\w*|KAL [A-Z]\\w*")
    ) return true;
    if (n >= 600 || a.matches("MAY|LDA|CLH|EWE|FBU")) return cat.length() == 0 || cat.indexOf('L') >= 0;
    return !(n >= 100 && moteur.equals("P") && !t.matches("BN2P|TRIS|C402|C404|P212|PA31"));
  }

  static boolean possible(String moteur, double kt, double m) {
    return moteur.equals("P") ? !(kt > 400 || m > 10700) : !moteur.equals("H") || !(kt > 230 || m > 7600);
  }

  private static synchronized String moteur(Context c, String t) {
    try {
      if (moteurs == null) moteurs = parseMoteurs(text(c, "glossaire.js"));
      String s = moteurs.get(t);
      return s == null ? "" : s;
    } catch (Exception e) {
      return "";
    }
  }

  /** Code de la compagnie d'un vol, vide si elle ne va pas avec le modèle. */
  static synchronized String sure(Context c, String type, String call) {
    String a = code(call);
    try {
      if (lignes == null) lignes = parseLignes(text(c, "rarete.js"));
      Integer n = lignes.get(a);
      return sure(type, a, cats(c, type), moteur(c, type), n == null ? 0 : n) ? a : "";
    } catch (Exception e) {
      return a;
    }
  }

  static boolean possible(Context c, String type, double kt, double m) {
    return possible(moteur(c, type), kt, m);
  }

  static String code(String call) {
    return call.matches("[A-Z]{3}\\d.*") ? call.substring(0, 3) : "";
  }

  static synchronized String airline(Context c, String code) {
    try {
      if (cies == null) {
        String s = text(c, "airlines.js");
        cies = new JSONObject(s.substring(s.indexOf('{'), s.lastIndexOf('}') + 1));
      }
      return cies.optString(code, "");
    } catch (Exception e) {
      return "";
    }
  }
}
