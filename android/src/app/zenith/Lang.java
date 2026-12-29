package app.zenith;

import android.content.Context;
import android.content.res.AssetManager;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Locale;
import org.json.JSONObject;

/** Language of the app: the one chosen in the settings, otherwise that of the phone if it is translated, otherwise English. */
final class Lang {

  static String code = "";
  private static JSONObject D = new JSONObject();

  private Lang() {}

  static synchronized void init(Context c) {
    String v = Store.cfg(c).optString("lang", ""),
      l = v.length() > 0 && isThere(c, v) ? v : phoneOnly(c);
    if (l.equals(code)) return;
    JSONObject d = new JSONObject();
    try (InputStream i = c.getAssets().open(folder(l) + "native.json")) {
      ByteArrayOutputStream o = new ByteArrayOutputStream();
      byte[] b = new byte[16384];
      int n;
      while ((n = i.read(b)) > 0) o.write(b, 0, n);
      d = new JSONObject(o.toString("UTF-8"));
    } catch (Exception e) {
      l = "en";
    }
    use(l, d);
  }

  /** Also called by the watch test, which runs without Android. */
  static synchronized void use(String l, JSONObject d) {
    D = d;
    code = l;
    Names.types = null;
  }

  /** The source language, English, is at the root of the assets; each translation has its folder. */
  private static String folder(String l) {
    return l.isEmpty() || l.equals("en") ? "" : l + "/";
  }

  /** Language of the phone if it is translated, otherwise English. */
  static String phoneOnly(Context c) {
    String l = android.content.res.Resources.getSystem().getConfiguration().locale.getLanguage();
    return isThere(c, l) ? l : "en";
  }

  private static boolean isThere(Context c, String l) {
    try (InputStream i = c.getAssets().open(folder(l) + "native.json")) {
      return true;
    } catch (Exception e) {
      return false;
    }
  }

  /** App file in the chosen language, otherwise the common file. */
  static InputStream open(AssetManager a, String f) throws java.io.IOException {
    try {
      return a.open(folder(code) + f);
    } catch (java.io.IOException e) {
      /* Not translated: common file. */
    }
    return a.open(f);
  }

  static String t(String s) {
    return D.optString(s.replace('\u2019', '\''), s);
  }

  /** t() with a {0} gap. */
  static String f(String s, Object x, Object y) {
    return f(s, x).replace("{1}", String.valueOf(y));
  }

  static java.util.Locale loc() {
    return new java.util.Locale(code.length() > 0 ? code : "en");
  }

  static String f(String s, Object x) {
    return t(s).replace("{0}", String.valueOf(x));
  }

  static String nb(long n) {
    return String.format(code.equals("fr") ? Locale.FRANCE : Locale.forLanguageTag(code), "%,d", n);
  }
}
