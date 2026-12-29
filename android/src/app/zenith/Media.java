package app.zenith;

import android.content.Context;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Le bon média pour le bon appareil : la légende est comparée à tous les modèles, le nôtre doit être le meilleur. Même règle que app/media.js (porte, note), motifs dans motifs.txt (tools/motifs.js). */
class Media {

  private static Map<String, Object[]> M;
  private static final Pattern PAGE = Pattern.compile("planespotters\\.net/photo/\\d+/([^?#]+)"),
    VAGUE = Pattern.compile("ULAC|GLID|GLIM|BALL|SHIP|GYRO|PARA|DRON|ZZZZ");

  static String legende(String u) {
    Matcher m = PAGE.matcher(u == null ? "" : u);
    return m.find()
      ? m.group(1).toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "")
      : "";
  }

  static synchronized void charge(BufferedReader r) throws java.io.IOException {
    Map<String, Object[]> o = new HashMap<String, Object[]>();
    String l;
    while ((l = r.readLine()) != null) {
      String[] c = l.split("\t", -1);
      if (c.length > 2) o.put(c[0], new Object[] { Pattern.compile(c[1]), c[2].split(" ") });
    }
    M = o;
  }

  /** accord entre une légende et un modèle : un chiffre reconnu compte triple, le bon constructeur l'emporte */
  static int note(String s, Object[] t) {
    if (t == null) return 0;
    Matcher m = ((Pattern) t[0]).matcher(s);
    int n = 0;
    boolean mot = false;
    while (m.find()) {
      String w = m.group().replace("-", "");
      if (w.length() == 0) continue;
      boolean c = false,
        a = false;
      for (int i = 0; i < w.length(); i++) if (Character.isDigit(w.charAt(i))) c = true;
      else a = true;
      n += w.length() * (c ? 3 : 1);
      if (a && w.length() > 2) mot = true;
    }
    if (n == 0) return 0;
    String W = "-" + s + "-";
    for (String f : (String[]) t[1]) if (f.length() > 0 && W.contains("-" + f + "-")) return n + 100;
    return mot ? n : 0;
  }

  static synchronized boolean photo(String u, String type) {
    if (type == null || type.length() == 0) return true;
    String s = legende(u);
    if (s.length() == 0 || M == null) return false;
    if (VAGUE.matcher(type).matches()) return true;
    s = s.replaceFirst("^n\\d[a-z0-9]*-", "");
    int n = note(s, M.get(type));
    if (n == 0) return false;
    for (Map.Entry<String, Object[]> e : M.entrySet())
      if (!VAGUE.matcher(e.getKey()).matches() && note(s, e.getValue()) > n) return false;
    return true;
  }

  static boolean photo(Context c, String u, String type) {
    try {
      if (M == null) {
        BufferedReader r = new BufferedReader(new InputStreamReader(c.getAssets().open("motifs.txt"), "UTF-8"));
        try {
          charge(r);
        } finally {
          r.close();
        }
      }
      return photo(u, type);
    } catch (Exception e) {
      return false;
    }
  }
}
