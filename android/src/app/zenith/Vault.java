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

/** Keys pasted by the user: encrypted with a key of the phone (Android Keystore), never given back to the page nor shipped in the app. */
class Vault {

  private static final String A = "zenith";
  private static final java.util.Map<String, String> VU = new java.util.concurrent.ConcurrentHashMap<String, String>();

  private static SecretKey secretKey() throws Exception {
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

  /** True if the key is really kept; empty = removed. */
  static synchronized boolean storeKey(Context c, String n, String v) {
    v = v.trim();
    try {
      android.content.SharedPreferences.Editor e = Store.p(c).edit().remove(n);
      if (v.length() == 0) {
        VU.put(n, "");
        return e.remove("c_" + n).commit();
      }
      Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
      x.init(Cipher.ENCRYPT_MODE, secretKey());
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

  static synchronized String readKey(Context c, String n) {
    String m = VU.get(n);
    if (m != null) return m;
    /* Key pasted in clear text in a version before 8.2: encrypted on the first run. */
    String oldValue = Store.p(c).getString(n, "");
    if (oldValue.length() > 0) return storeKey(c, n, oldValue) ? oldValue.trim() : oldValue;
    String s = Store.p(c).getString("c_" + n, ""),
      v = "";
    int i = s.indexOf(':');
    if (i > 0) try {
      Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
      x.init(Cipher.DECRYPT_MODE, secretKey(), new GCMParameterSpec(128, Base64.decode(s.substring(0, i), 0)));
      v = new String(x.doFinal(Base64.decode(s.substring(i + 1), 0)), "UTF-8");
    } catch (Exception e) {
      android.util.Log.w("Zenith", "coffre", e);
      return "";
    }
    VU.put(n, v);
    return v;
  }
}
