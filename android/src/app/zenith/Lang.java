package app.zenith;

import android.content.Context;
import android.content.res.AssetManager;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Locale;
import org.json.JSONObject;

/** Langue de l'appli : celle choisie dans les réglages, sinon celle du téléphone si elle est traduite, sinon l'anglais. Le français est la source ; les autres sont fabriquées par tools/langues.js. */
final class Lang {

  static String code = "fr";
  private static JSONObject D = new JSONObject();

  private Lang() {}

  static synchronized void init(Context c) {
    String v = Store.cfg(c).optString("lang", ""),
      l = v.equals("fr") || (v.length() > 0 && existe(c, v)) ? v : tel(c);
    if (l.equals(code)) return;
    JSONObject d = new JSONObject();
    if (!l.equals("fr")) try (InputStream i = c.getAssets().open(l + "/natif.json")) {
      ByteArrayOutputStream o = new ByteArrayOutputStream();
      byte[] b = new byte[16384];
      int n;
      while ((n = i.read(b)) > 0) o.write(b, 0, n);
      d = new JSONObject(o.toString("UTF-8"));
    } catch (Exception e) {
      l = "fr";
    }
    D = d;
    code = l;
    Names.types = null;
  }

  /** Langue du téléphone si elle est traduite, sinon l'anglais. */
  static String tel(Context c) {
    String l = android.content.res.Resources.getSystem().getConfiguration().locale.getLanguage();
    return l.equals("fr") || existe(c, l) ? l : "en";
  }

  private static boolean existe(Context c, String l) {
    try (InputStream i = c.getAssets().open(l + "/natif.json")) {
      return true;
    } catch (Exception e) {
      return false;
    }
  }

  /** Fichier de l'appli dans la langue choisie, sinon le fichier commun. */
  static InputStream open(AssetManager a, String f) throws java.io.IOException {
    if (!code.equals("fr")) try {
      return a.open(code + "/" + f);
    } catch (java.io.IOException e) {
      /* pas traduit : fichier commun */
    }
    return a.open(f);
  }

  static String t(String s) {
    return D.optString(s.replace('\u2019', '\''), s);
  }

  /** t() avec un trou {0}. */
  static String f(String s, Object x, Object y) {
    return f(s, x).replace("{1}", String.valueOf(y));
  }

  static java.util.Locale loc() {
    return new java.util.Locale(code.length() > 0 ? code : "fr");
  }

  static String f(String s, Object x) {
    return t(s).replace("{0}", String.valueOf(x));
  }

  static String nb(long n) {
    return String.format(code.equals("fr") ? Locale.FRANCE : Locale.forLanguageTag(code), "%,d", n);
  }
}
