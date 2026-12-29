package app.zenith;

import android.content.Context;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** The right picture for the right aircraft: the caption is compared with every model, ours has to be the best match. Same rule as app/media.js, patterns in the generated patterns file. */
class Media {

  private static Map<String, Object[]> M;
  private static final Pattern PAGE = Pattern.compile("planespotters\\.net/photo/\\d+/([^?#]+)"),
    VAGUE_TYPES = Pattern.compile("ULAC|GLID|GLIM|BALL|SHIP|GYRO|PARA|DRON|ZZZZ");

  static String caption(String u) {
    Matcher m = PAGE.matcher(u == null ? "" : u);
    return m.find()
      ? m.group(1).toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "")
      : "";
  }

  static synchronized void downloading(BufferedReader r) throws java.io.IOException {
    Map<String, Object[]> o = new HashMap<String, Object[]>();
    String l;
    while ((l = r.readLine()) != null) {
      String[] c = l.split("\t", -1);
      if (c.length > 2) o.put(c[0], new Object[] { Pattern.compile(c[1]), c[2].split(" ") });
    }
    M = o;
  }

  /** Match between a caption and a model: a recognised figure counts three times, the right manufacturer wins. */
  static int score(String s, Object[] t) {
    if (t == null) return 0;
    Matcher m = ((Pattern) t[0]).matcher(s);
    int n = 0;
    boolean word = false;
    while (m.find()) {
      String w = m.group().replace("-", "");
      if (w.length() == 0) continue;
      boolean c = false,
        a = false;
      for (int i = 0; i < w.length(); i++) if (Character.isDigit(w.charAt(i))) c = true;
      else a = true;
      n += w.length() * (c ? 3 : 1);
      if (a && w.length() > 2) word = true;
    }
    if (n == 0) return 0;
    String W = "-" + s + "-";
    for (String f : (String[]) t[1]) if (f.length() > 0 && W.contains("-" + f + "-")) return n + 100;
    return word ? n : 0;
  }

  static synchronized boolean photo(String u, String type) {
    if (type == null || type.length() == 0) return true;
    String s = caption(u);
    if (s.length() == 0 || M == null) return false;
    if (VAGUE_TYPES.matcher(type).matches()) return true;
    s = s.replaceFirst("^n\\d[a-z0-9]*-", "");
    int n = score(s, M.get(type));
    if (n == 0) return false;
    for (Map.Entry<String, Object[]> e : M.entrySet())
      if (!VAGUE_TYPES.matcher(e.getKey()).matches() && score(s, e.getValue()) > n) return false;
    return true;
  }

  static boolean photo(Context c, String u, String type) {
    try {
      if (M == null) {
        BufferedReader r = new BufferedReader(new InputStreamReader(c.getAssets().open("patterns.txt"), "UTF-8"));
        try {
          downloading(r);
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
