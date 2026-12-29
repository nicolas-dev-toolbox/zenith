package app.zenith;

import android.content.Context;
import java.util.LinkedHashMap;
import java.util.Map;

/** Request budget per aircraft service, shared by the app and the background watch. An exhausted, closed or failing service is left alone; the budget of limited services is spread over 24 h so that some is always left at night. */
class Quota {

  static final int REFUSED = -1; // Request held back here, nothing was sent.
  /** Service: {requests per day (0 = no limit), minimum gap in ms}. Published limits, with a small margin. */
  static final Map<String, int[]> S = new LinkedHashMap<String, int[]>();

  static {
    S.put("opendata.adsb.fi", new int[] { 0, 1100 });
    S.put("api.flyitalyadsb.com", new int[] { 9500, 2100 });
    S.put("api.adsb.lol", new int[] { 480, 20000 });
    S.put("opensky-network.org", new int[] { 390, 20000 });
    S.put("avioadsb.org", new int[] { 95, 60000 });
    S.put("api.v2.sondehub.org", new int[] { 240, 1500 }); // The service asks not to be polled in a loop.
    S.put("live.glidernet.org", new int[] { 3000, 15000 });
  }

  static Context ctx;
  /** {UTC day, requests, paused until, last request, last answer, last code} */
  private static final Map<String, long[]> E = new LinkedHashMap<String, long[]>();

  private static long[] status(String h, long now) {
    long[] e = E.get(h);
    if (e == null) {
      e = new long[6];
      if (ctx != null) try {
        String[] v = Store.p(ctx)
          .getString("q:" + h, "")
          .split(",");
        if (v.length == 6) for (int i = 0; i < 6; i++) e[i] = Long.parseLong(v[i]);
      } catch (Exception x) {
        e = new long[6];
      }
      E.put(h, e);
    }
    long j = now / 86400000L;
    if (e[0] != j) {
      e[0] = j;
      e[1] = 0;
    }
    return e;
  }

  private static void keepIt(String h, long[] e) {
    if (ctx == null) return;
    StringBuilder b = new StringBuilder();
    for (int i = 0; i < 6; i++) b.append(i > 0 ? "," : "").append(e[i]);
    Store.p(ctx)
      .edit()
      .putString("q:" + h, b.toString())
      .apply();
  }

  /** Requests allowed at this hour: 15 % ahead, the rest along the day. */
  static long permis(int max, long now) {
    return Math.round(max * (.15 + (.85 * (now % 86400000L)) / 86400000.0));
  }

  static synchronized boolean take(String h, long now) {
    int[] r = S.get(h);
    if (r == null) return true;
    long[] e = status(h, now);
    if (now < e[2] || (r[0] > 0 && e[1] >= permis(r[0], now)) || (now - e[3] < r[1] && now >= e[3])) return false;
    e[1]++;
    e[3] = now;
    keepIt(h, e);
    return true;
  }

  /** Answer received. 429: pause requested by the service; access refused or address gone: 12 h; service down: 1 min. */
  static synchronized void record(String h, int code, long pauseMs, long now) {
    if (!S.containsKey(h)) return;
    long[] e = status(h, now);
    e[5] = code;
    if (code == 200) {
      e[4] = now;
      e[2] = 0;
    } else if (code == 429) e[2] = now + (pauseMs > 0 ? Math.min(pauseMs, 86400) : 900) * 1000;
    else if (code == 401 || code == 403 || code == 404 || code == 410) e[2] = now + 12 * 3600000L;
    else if (code >= 500) e[2] = now + 60000;
    keepIt(h, e);
  }

  /** "Test" or a new key: refusals are tried again; never the pauses requested by a service, nor the budgets. */
  static synchronized void retryServices() {
    long now = System.currentTimeMillis();
    for (String h : S.keySet()) {
      long[] e = status(h, now);
      if (e[5] != 429) {
        e[2] = 0;
        keepIt(h, e);
      }
    }
  }

  static synchronized String json() {
    long now = System.currentTimeMillis();
    StringBuilder b = new StringBuilder("{");
    for (String h : S.keySet()) {
      long[] e = status(h, now);
      b.append(b.length() > 1 ? "," : "").append(
        "\"" +
          h +
          "\":{\"n\":" +
          e[1] +
          ",\"max\":" +
          S.get(h)[0] +
          ",\"pause\":" +
          e[2] +
          ",\"ok\":" +
          e[4] +
          ",\"code\":" +
          e[5] +
          "}"
      );
    }
    return b.append("}").toString();
  }
}
