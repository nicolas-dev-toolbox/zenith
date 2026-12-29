package app.zenith;

import android.content.Context;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Le bon média pour le bon appareil : une photo n'est gardée que si l'adresse de sa page nomme ce modèle. Même règle que app/media.js, motifs dans motifs.txt (tools/motifs.js). */
class Media {
    private static Map<String, String> M;
    private static Set<String> FAB = new HashSet<String>();
    private static final Pattern PAGE = Pattern.compile("planespotters\\.net/photo/\\d+/([^?#]+)");
    static String legende(String u) { Matcher m = PAGE.matcher(u == null ? "" : u); return m.find() ? m.group(1).toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "") : ""; }
    static synchronized void charge(BufferedReader r) throws java.io.IOException {
        Map<String, String> o = new HashMap<String, String>(); FAB = new HashSet<String>(Arrays.asList(r.readLine().split(" "))); String l;
        while ((l = r.readLine()) != null) { int i = l.indexOf('\t'); if (i > 0) o.put(l.substring(0, i), l.substring(i + 1)); }
        M = o;
    }
    static synchronized boolean photo(Context c, String u, String type) {
        String s = legende(u); if (type == null || type.length() == 0 || s.length() == 0) return true;
        try {
            if (M == null) { BufferedReader r = new BufferedReader(new InputStreamReader(c.getAssets().open("motifs.txt"), "UTF-8")); try { charge(r); } finally { r.close(); } }
            String m = M.get(type); if (m != null && Pattern.compile(m).matcher(s.replaceFirst("^n\\d[a-z0-9]*-", "")).find()) return true;
            for (String w : s.split("-")) if (FAB.contains(w)) return false;
            return true;
        } catch (Exception e) { return false; }
    }
}
