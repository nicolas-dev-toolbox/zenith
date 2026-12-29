package app.zenith;

import android.content.Context;
import java.util.LinkedHashMap;
import java.util.Map;

/** Budget de demandes par service d'avions, commun à l'appli et à la veille. Un service épuisé, fermé ou en panne est laissé tranquille ; le budget des services limités est étalé sur 24 h pour qu'il en reste toujours la nuit. */
class Quota {

  static final int NON = -1; // demande retenue ici, rien n'est parti
  /** Service : {demandes par jour (0 = sans limite), écart mini en ms}. Limites publiées, avec une petite marge. */
  static final Map<String, int[]> S = new LinkedHashMap<String, int[]>();

  static {
    S.put("opendata.adsb.fi", new int[] { 0, 1100 });
    S.put("api.flyitalyadsb.com", new int[] { 9500, 2100 });
    S.put("api.adsb.lol", new int[] { 480, 20000 });
    S.put("opensky-network.org", new int[] { 390, 20000 });
    S.put("avioadsb.org", new int[] { 95, 60000 });
    S.put("api.v2.sondehub.org", new int[] { 240, 1500 }); // le service demande de ne pas l'interroger en boucle
    S.put("live.glidernet.org", new int[] { 3000, 15000 });
  }

  static Context ctx;
  /** {jour UTC, demandes, pause jusqu'à, dernière demande, dernière réponse, dernier code} */
  private static final Map<String, long[]> E = new LinkedHashMap<String, long[]>();

  private static long[] etat(String h, long now) {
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

  private static void garde(String h, long[] e) {
    if (ctx == null) return;
    StringBuilder b = new StringBuilder();
    for (int i = 0; i < 6; i++) b.append(i > 0 ? "," : "").append(e[i]);
    Store.p(ctx)
      .edit()
      .putString("q:" + h, b.toString())
      .apply();
  }

  /** Demandes permises à cette heure : 15 % d'avance, le reste au fil de la journée. */
  static long permis(int max, long now) {
    return Math.round(max * (.15 + (.85 * (now % 86400000L)) / 86400000.0));
  }

  static synchronized boolean prend(String h, long now) {
    int[] r = S.get(h);
    if (r == null) return true;
    long[] e = etat(h, now);
    if (now < e[2] || (r[0] > 0 && e[1] >= permis(r[0], now)) || (now - e[3] < r[1] && now >= e[3])) return false;
    e[1]++;
    e[3] = now;
    garde(h, e);
    return true;
  }

  /** Réponse reçue. 429 : pause demandée par le service ; accès refusé ou adresse disparue : 12 h ; panne du service : 1 min. */
  static synchronized void note(String h, int code, long attente, long now) {
    if (!S.containsKey(h)) return;
    long[] e = etat(h, now);
    e[5] = code;
    if (code == 200) {
      e[4] = now;
      e[2] = 0;
    } else if (code == 429) e[2] = now + (attente > 0 ? Math.min(attente, 86400) : 900) * 1000;
    else if (code == 401 || code == 403 || code == 404 || code == 410) e[2] = now + 12 * 3600000L;
    else if (code >= 500) e[2] = now + 60000;
    garde(h, e);
  }

  /** « Tester » ou nouvelle clé : les refus sont réessayés ; jamais les pauses demandées par un service, ni les budgets. */
  static synchronized void leve() {
    long now = System.currentTimeMillis();
    for (String h : S.keySet()) {
      long[] e = etat(h, now);
      if (e[5] != 429) {
        e[2] = 0;
        garde(h, e);
      }
    }
  }

  static synchronized String json() {
    long now = System.currentTimeMillis();
    StringBuilder b = new StringBuilder("{");
    for (String h : S.keySet()) {
      long[] e = etat(h, now);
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
