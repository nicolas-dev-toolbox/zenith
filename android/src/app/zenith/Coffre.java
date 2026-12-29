package app.zenith;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Clés collées par l'utilisateur : chiffrées avec une clé du téléphone (Android Keystore), jamais rendues à la page ni embarquées dans l'appli. */
class Coffre {

  private static final String A = "zenith";
  private static final java.util.Map<String, String> VU = new java.util.concurrent.ConcurrentHashMap<String, String>();

  private static SecretKey cle() throws Exception {
    KeyStore s = KeyStore.getInstance("AndroidKeyStore");
    s.load(null);
    SecretKey k = (SecretKey) s.getKey(A, null);
    if (k != null) return k;
    KeyGenerator g = KeyGenerator.getInstance("AES", "AndroidKeyStore");
    g.init(
      new KeyGenParameterSpec.Builder(A, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes("GCM")
        .setEncryptionPaddings("NoPadding")
        .build()
    );
    return g.generateKey();
  }

  /** Vrai si la clé est bien gardée ; vide = retirée. */
  static synchronized boolean met(Context c, String n, String v) {
    v = v.trim();
    try {
      android.content.SharedPreferences.Editor e = Store.p(c).edit().remove(n);
      if (v.length() == 0) {
        VU.put(n, "");
        return e.remove("c_" + n).commit();
      }
      Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
      x.init(Cipher.ENCRYPT_MODE, cle());
      e.putString(
        "c_" + n,
        Base64.encodeToString(x.getIV(), Base64.NO_WRAP) +
          ":" +
          Base64.encodeToString(x.doFinal(v.getBytes("UTF-8")), Base64.NO_WRAP)
      );
      VU.put(n, v);
      return e.commit();
    } catch (Exception e) {
      android.util.Log.w("Zenith", "coffre", e);
      return false;
    }
  }

  static synchronized String lit(Context c, String n) {
    String m = VU.get(n);
    if (m != null) return m;
    /* clé collée en clair dans une version d'avant la 8.2 : chiffrée au premier passage */
    String vieux = Store.p(c).getString(n, "");
    if (vieux.length() > 0) return met(c, n, vieux) ? vieux.trim() : vieux;
    String s = Store.p(c).getString("c_" + n, ""),
      v = "";
    int i = s.indexOf(':');
    if (i > 0) try {
      Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
      x.init(Cipher.DECRYPT_MODE, cle(), new GCMParameterSpec(128, Base64.decode(s.substring(0, i), 0)));
      v = new String(x.doFinal(Base64.decode(s.substring(i + 1), 0)), "UTF-8");
    } catch (Exception e) {
      android.util.Log.w("Zenith", "coffre", e);
      return "";
    }
    VU.put(n, v);
    return v;
  }
}
