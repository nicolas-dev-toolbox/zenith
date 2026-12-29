package app.zenith;

import android.content.Context;
import org.json.JSONObject;

/** Réglages de fabrication (assets/config.json) : adresses publiques seulement, jamais de secret. */
class Conf {

  private static JSONObject j;

  static synchronized String s(Context c, String k, String d) {
    if (j == null) try {
      j = new JSONObject(new String(Api.read(c.getAssets().open("config.json")), "UTF-8"));
    } catch (Exception e) {
      j = new JSONObject();
    }
    return j.optString(k, d);
  }
}
