package app.zenith;

import java.util.*;

/** Contrôle de la veille : combien de passages un relevé intelligent attrape, et à quel coût. Voir test/veille.sh */
public class Veille {

  static int bad = 0;

  static void ok(String n, boolean c) {
    System.out.println((c ? "ok " : "ECHEC ") + n);
    if (!c) bad++;
  }

  static org.json.JSONArray avions(int n) throws Exception {
    org.json.JSONArray L = new org.json.JSONArray();
    for (int i = 0; i < n; i++) L.put(
      new org.json.JSONObject()
        .put("hex", "a" + i)
        .put("lat", 43.2)
        .put("lon", 5.4)
        .put("alt_baro", 30000)
        .put("gs", 400)
        .put("track", 90)
        .put("t", "A320")
    );
    return L;
  }

  static int rel(org.json.JSONArray a, org.json.JSONArray b, org.json.JSONArray c) throws Exception {
    return Watch.enVol(Watch.releve(43.3, 5.4, 111, new org.json.JSONArray[] { a, b, c }));
  }

  /** Une liste vide n'est jamais crue sur parole (nuit du 24/12). */
  static void sources() throws Exception {
    String h = new String(new char[64]).replace('\0', 'a');
    org.json.JSONObject rel = new org.json.JSONObject()
      .put("tag_name", "v1.13")
      .put(
        "assets",
        new org.json.JSONArray()
          .put(new org.json.JSONObject().put("name", "Zenith.ipa"))
          .put(new org.json.JSONObject().put("name", "zenith.apk").put("digest", "sha256:" + h))
      );
    ok(
      "mise à jour lue",
      Maj.lis(rel) != null &&
        Maj.lis(rel)[0].equals("1.13") &&
        Maj.lis(rel)[1].equals(h) &&
        Maj.lis(new org.json.JSONObject().put("tag_name", "v1.13")) == null &&
        Maj.plus("1.13", "1.9") &&
        Maj.plus("2.0", "1.99") &&
        !Maj.plus("1.13", "1.13")
    );
    ok(
      "mise à jour annoncée une fois, rappelée 3 jours après, jamais la nuit",
      Maj.dire("1.13", "1.12", 0, 1000000000L, 10) &&
        !Maj.dire("1.13", "1.13", 1000, 2000, 10) &&
        Maj.dire("1.13", "1.13", 0, 4 * 86400000L, 10) &&
        !Maj.dire("1.13", "", 0, 1000000000L, 3)
    );
    ok("source vide : une autre prend le relais", rel(avions(0), avions(5), avions(4)) == 5);
    ok("la bonne source est gardée", rel(avions(0), avions(6), avions(9)) == 6 && Watch.src == 1);
    ok("source en panne puis vide : la troisième répond", rel(avions(3), null, avions(0)) == 3);
    ok("toutes vides : ciel vide", rel(avions(0), avions(0), avions(0)) == 0);
    Watch.src = 0;
    ok(
      "silence suspect : tous les services réunis",
      Watch.fouille(43.3, 5.4, 111, new org.json.JSONArray[] { avions(0), null, avions(3), avions(6) }).length() == 6 &&
        Watch.src == 3
    );
    Watch.src = 0;
    long bn = 1766646000000L;
    org.json.JSONObject bj = new org.json.JSONObject()
      .put(
        "M20-1",
        new org.json.JSONObject()
          .put("lat", 43.3)
          .put("lon", 5.4)
          .put("alt", 9000.0)
          .put("vel_v", 5.0)
          .put("vel_h", 20.0)
          .put("heading", 90.0)
          .put("type", "M20")
          .put("datetime", "2025-12-25T06:58:20.000000Z")
      )
      .put(
        "POSEE",
        new org.json.JSONObject()
          .put("lat", 43.3)
          .put("lon", 5.4)
          .put("alt", 120.0)
          .put("vel_v", 0.1)
          .put("vel_h", 0.0)
          .put("type", "RS41")
          .put("datetime", "2025-12-25T06:58:20Z")
      )
      .put(
        "VIEILLE",
        new org.json.JSONObject()
          .put("lat", 43.3)
          .put("lon", 5.4)
          .put("alt", 9000.0)
          .put("vel_v", 5.0)
          .put("type", "RS41")
          .put("datetime", "2025-12-25T03:00:00Z")
      );
    org.json.JSONArray bl = Watch.sondes(bj, bn, false);
    org.json.JSONObject b0 = bl.optJSONObject(0);
    ok(
      "ballons : en vol seulement, ramenés à maintenant",
      bl.length() == 1 &&
        "MM20".equals(b0.optString("t")) &&
        Math.abs(b0.optDouble("alt_geom") * .3048 - 9500) < 1 &&
        Math.abs(b0.optDouble("lon") - 5.4247) < .001
    );
    ok(
      "batterie : jamais tenu éveillé la nuit, sauf branché",
      !Watch.veiller(2, false) && !Watch.veiller(23, false) && Watch.veiller(2, true) && Watch.veiller(12, false)
    );
    ok("union : ajoute sans doublon", Watch.union(avions(2), avions(5)).length() == 5);
    org.json.JSONArray s = new org.json.JSONArray();
    for (Object v : new Object[] {
      "39c4a1",
      "AFR12  ",
      "France",
      1000.0,
      1000.0,
      5.4,
      43.3,
      10000.0,
      false,
      200.0,
      90.0,
      -5.0,
      null,
      10100.0,
    })
      s.put(v);
    org.json.JSONObject a = Watch.opensky(new org.json.JSONArray().put(s), 1004).optJSONObject(0);
    ok(
      "OpenSky converti",
      Math.abs(a.optDouble("gs") - 388.8) < .1 &&
        Math.round(a.optDouble("alt_geom")) == 33136 &&
        a.optDouble("seen_pos") == 4 &&
        a.optString("flight").startsWith("AFR12")
    );
    org.json.JSONArray g = Watch.ogn(
      "<markers><m a=\"43.3,5.4,DRF,F-CABC,1000,20:45:52,14,293,100,-0.8,1,LFMA,DD0C07,db9d\"/><m a=\"43.3,5.4,x,F-CXYZ,100,20:45:52,14,293,0,0,1,LFMA,DD0C08,db9e\"/><m a=\"43.3,5.4,_0e,a07f,900,20:47:57,15,0,40,-0.3,7,LFMA,0,a07f\"/></markers>"
    );
    ok(
      "planeurs : en vol seulement",
      g.length() == 1 &&
        "GLID".equals(g.optJSONObject(0).optString("t")) &&
        "dd0c07".equals(g.optJSONObject(0).optString("hex"))
    );
    long j = 20000 * 86400000L;
    int k = 0,
      nuit = 0;
    for (int i = 0; i < 14400; i++) if (Quota.prend("api.adsb.lol", j + i * 6000L)) {
      k++;
      if (i > 11400) nuit++;
    }
    ok("budget étalé : " + k + " demandes, dont " + nuit + " après 19 h", k <= 480 && k > 470 && nuit > 60);
    long m = j + 3 * 86400000L;
    Quota.note("opendata.adsb.fi", 429, 300, m);
    ok(
      "pause demandée par le service",
      !Quota.prend("opendata.adsb.fi", m + 299000) && Quota.prend("opendata.adsb.fi", m + 301000)
    );
    Quota.note("avioadsb.org", 403, 0, m);
    ok(
      "service fermé : laissé tranquille 12 h",
      !Quota.prend("avioadsb.org", m + 3600000L) && Quota.prend("avioadsb.org", m + 13 * 3600000L)
    );
    Rythme r = new Rythme();
    ok("heure inconnue : prudence", r.cap(3, 0) == 210);
    r.note(3, 11000, 0);
    r.note(4, 11000, 30);
    r.note(14, 11000, 40);
    ok(
      "heure calme apprise, heure chargée surveillée",
      r.cap(3, 0) == 300 && r.cap(3, 55) == 210 && r.cap(14, 0) == 210 && r.cap(27, 0) == 210
    );
  }

  public static void main(String[] x) throws Exception {
    sources();
    double[] sol = { -21.5, 12.7, 20, 150, 0, 0, 1 },
      vol = { -23, 15, 160, 310, 300, 60000, 0 };
    ok("roulage au bord du cercle : pas un passage", Plan.closest(sol, vol)[0] > 25);
    double[] part = { 100, 3, 450, 90, 11000, 600000, 0 },
      vient = { -100, 3, 450, 90, 11000, 0, 0 };
    ok(
      "coupure : route remontée et prolongée",
      Math.abs(Plan.avant(part, 700)[0] - 3) < .1 &&
        Math.abs(Plan.apres(vient, 700)[0] - 3) < .1 &&
        Plan.avant(vient, 700) == null &&
        Plan.avant(part, 100)[0] > 70
    );
    /* trafic simulé : croisières droites, arrivées et départs qui virent, décollages d'un aéroport à 22 km, petits avions qui tournent */
    String[] nom = {
      "jour",
      "jour, services limités seulement",
      "nuit calme",
      "nuit calme, services limités seulement",
    };
    double jour = 0,
      secours = 0;
    for (int q = 0; q < 4; q++) {
      boolean nuit = q > 1,
        eco = q % 2 == 1;
      double r = Store.RAYON,
        zone = Plan.ZONE;
      Rythme ry = new Rythme();
      int S = 16 * 3600;
      Random R = new Random(11);
      List<double[][]> V = new ArrayList<double[][]>();
      for (int i = 0; i < (nuit ? 50 : 880); i++) V.add(vol(R, S, i % 10));
      Map<Integer, double[]> prev = new HashMap<Integer, double[]>();
      Map<Integer, Double> pris = new HashMap<Integer, Double>();
      int polls = 0;
      double last = 0;
      long j = 21000 * 86400000L + (q + 1) * 86400000L;
      int retenus = 0;
      for (double t = 0; t < S; ) {
        if (eco) {
          long n = j + (long) (t * 1000) + 6 * 3600000L;
          boolean oui =
            Quota.prend("api.adsb.lol", n) || Quota.prend("opensky-network.org", n) || Quota.prend("avioadsb.org", n);
          if (!oui) {
            retenus++;
            t += 30;
            continue;
          }
        }
        polls++;
        int ap = 0;
        double cap = ry.cap(2, 0);
        zone = Plan.ZONE;
        List<double[]> L = new ArrayList<double[]>();
        for (int i = 0; i < V.size(); i++) {
          double[] o = V.get(i)[(int) t];
          if (o == null || Math.hypot(o[0], o[1]) > zone) {
            prev.remove(i);
            continue;
          }
          L.add(o);
          double d = Math.hypot(o[0], o[1]);
          double[] p = prev.get(i),
            c = p != null ? Plan.closest(p, o) : o[Plan.SOL] == 0 ? Plan.avant(o, t - last) : null;
          if (p == null && o[Plan.SOL] == 0 && o[Plan.ALT] < 5000 && d < 60) ap++;
          if (c != null) d = Math.min(d, c[0]);
          if (d <= r && o[Plan.SOL] == 0) pris.put(i, Math.min(d, pris.containsKey(i) ? pris.get(i) : 99));
          prev.put(i, o);
        }
        if (nuit && last > 0) ry.note(2, t - last, ap);
        last = t;
        t += Plan.next(L, r, zone, cap, eco ? 120 : 90) + 2;
      }
      int vrais = 0,
        ok = 0,
        faux = 0;
      List<Double> err = new ArrayList<Double>();
      for (int i = 0; i < V.size(); i++) {
        double d = 99;
        for (int t = 120; t < S - 450; t++) {
          double[] o = V.get(i)[t];
          if (o != null && o[Plan.SOL] == 0) d = Math.min(d, Math.hypot(o[0], o[1]));
        }
        if (d < r - .25) {
          vrais++;
          if (pris.containsKey(i)) {
            ok++;
            err.add(Math.abs(pris.get(i) - d));
          }
        } else if (d > r + .5 && pris.containsKey(i)) faux++;
      }
      Collections.sort(err);
      double h = (polls * 3600.0) / S;
      if (q == 0) jour = h;
      System.out.printf(
        Locale.FRANCE,
        "%s : %d passages, %.1f %% captés, %d faux, écart médian %.0f m, 9 sur 10 sous %.0f m, %.0f relevés par heure, %d retenus%n",
        nom[q],
        vrais,
        (100.0 * ok) / vrais,
        faux,
        err.get(err.size() / 2) * 1000,
        err.get((err.size() * 9) / 10) * 1000,
        h,
        retenus
      );
      ok(
        nom[q],
        vrais - ok <= Math.max(1, vrais * (eco ? .05 : .02)) /* 27 vols la nuit : un raté pèse 4 % */ &&
          faux <= vrais / 40 + 1
      );
    }
    Map<String, String> m = Names.parseTypes(
      new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(x[0] + "/glossaire.js")), "UTF-8")
    );
    ok(
      "noms",
      m.size() > 2600 &&
        "Airbus A319".equals(m.get("A319")) &&
        "Boeing 737-800".equals(m.get("B738")) &&
        "VOE".equals(Names.code("VOE60EZ")) &&
        "".equals(Names.code("FGABC"))
    );
    String[] w = Watch.words(
      "Airbus A319",
      "Volotea",
      new boolean[] { true, true },
      "Lyon vers Ajaccio",
      11160,
      887,
      "EC-NDG"
    );
    System.out.println(String.join(" | ", w));
    ok(
      "nouveau",
      w[0].equals("Nouveau ! Airbus A319, Volotea") &&
        w[1].contains("Lyon vers Ajaccio. À 11") &&
        w[1].endsWith("m, 887 km/h.")
    );
    Map<String, Integer> ra = Names.parseRare(
      new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(x[0] + "/rarete.js")), "UTF-8")
    );
    ok(
      "rareté",
      ra.size() > 8000 &&
        ra.get("tA320") == 1 &&
        ra.get("tA388") == 2 &&
        ra.get("tC172") == 2 &&
        ra.get("aRYR") == 1 &&
        ra.get("aAAL") == 1
    );
    String rr = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(x[0] + "/rarete.js")), "UTF-8"),
      gg = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(x[0] + "/glossaire.js")), "UTF-8");
    Map<String, Integer> ln = Names.parseLignes(rr);
    Map<String, String> mt = Names.parseMoteurs(gg),
      ct = Names.parseCats(rr, gg);
    StringBuilder cs = new StringBuilder();
    for (String z : "EJU DA42,EJU A320,AFR EC45,AFR GLF6,RYR LJ45,RYR C172,LOG BN2P,KAP C402,GRL EC25,DLH A400,FDX C208,TVF B738,WIA DHC6,AUR C172".split(
      ","
    )) {
      String[] v = z.split(" ");
      Integer n = ln.get(v[0]);
      String k = ct.get(v[1]),
        o = mt.get(v[1]);
      cs.append(Names.sure(v[1], v[0], k == null ? "" : k, o == null ? "" : o, n == null ? 0 : n) ? 1 : 0);
    }
    ok("compagnie et modèle vont ensemble " + cs, cs.toString().equals("01001011101110"));
    ok(
      "modèle impossible à cette allure",
      !Names.possible("P", 450, 11000) &&
        !Names.possible("H", 90, 11000) &&
        Names.possible("P", 180, 5000) &&
        Names.possible("J", 480, 12000)
    );
    ok(
      "passage au plus près",
      Math.abs(Store.cpa(-5, 0.2, 400, 90) - 0.2) < 0.01 &&
        Store.cpa(5, 0, 400, 90) > 4.9 &&
        Math.abs(Store.cpa(0, -8, 300, 0)) < 0.01
    );
    ok(
      "écart annoncé",
      Watch.near(0.04).equals("Pile au-dessus de toi.") && Watch.near(0.846).equals("Passe 850 m à côté de toi.")
    );
    double[] q0 = { 0, -20, 450, 0, 11000, 0, 0, 0, 0, 1 },
      q1 = Plan.allure(q0, 10, -10, 60000, -1, -1),
      q2 = Plan.allure(null, 30, 0, 0, -1, -1),
      q3 = Plan.allure(q0, 10, -10, 60000, 430, 200);
    ok(
      "vitesse et cap déduits des positions",
      Math.abs(q1[0] - 458.2) < 1 && Math.abs(q1[1] - 45) < .1 && q1[2] == 0 && Math.abs(q0[3] - 45) < .1 && q0[9] == 0
    );
    ok(
      "cap inconnu : supposé vers l'observateur ; données du service gardées",
      q2[1] == 270 && q2[2] == 1 && q3[0] == 430 && q3[1] == 200
    );
    ok(
      "annonce rare",
      Watch.words("Airbus A380", "Emirates", new boolean[] { true, true }, "", 9000, 900, "", 3)[0].equals(
        "Rare ! Nouveau : Airbus A380, Emirates"
      ) &&
        Watch.words("Airbus A380", "Emirates", new boolean[] { false, false }, "", 9000, 900, "", 3)[0].equals(
          "Rare ! Airbus A380, Emirates"
        )
    );
    ok(
      "compagnie nouvelle : pas une nouveauté",
      Watch.words("Airbus A319", "Volotea", new boolean[] { false, true }, "", 900, 300, "")[0].equals(
        "Airbus A319, Volotea"
      )
    );
    ok(
      "déjà vu",
      Watch.words("Robin DR400", "", new boolean[] { false, false }, "", 900, 300, "F-GABC")[0].equals("Robin DR400")
    );
    boolean q = true;
    for (int h = 0; h < 24; h++) q &=
      Notif.ouvert(9, 20, "1234567", 3, h) == (h >= 9 && h < 20) &&
      Notif.ouvert(22, 6, "1234567", 3, h) == (h >= 22 || h < 6) &&
      Notif.ouvert(0, 24, "1234567", 3, h) &&
      !Notif.ouvert(0, 24, "67", 3, h);
    ok("horaires et jours", q);
    String t = "LMHAG";
    ok(
      "notif : nouveautés seules",
      Notif.veut(true, 0, 0, t, false, true, true, 1, 20, "L") == 2 &&
        Notif.veut(true, 0, 0, t, false, true, false, 6, 0, "L") == 0
    );
    ok(
      "notif : raretés, distance, catégories",
      Notif.veut(true, 3, 0, t, false, true, false, 3, 20, "L") == 1 &&
        Notif.veut(true, 0, 4, t, false, true, false, 1, 4.1, "L") == 0 &&
        Notif.veut(true, 0, 4, t, false, true, false, 1, 3, "L") == 1 &&
        Notif.veut(true, 0, 0, "MH", false, true, true, 1, 1, "L") == 0 &&
        Notif.veut(true, 0, 0, "H", false, true, true, 1, 1, "MH") == 2
    );
    ok(
      "notif : la nuit, seulement un légendaire si demandé",
      Notif.veut(true, 3, 7, t, false, false, true, 6, 0, "L") == 0 &&
        Notif.veut(true, 3, 7, t, true, false, false, 5, 9, "L") == 2 &&
        Notif.veut(true, 3, 7, t, true, false, true, 4, 0, "L") == 0
    );
    ok(
      "notif : espace",
      Notif.espace(1, true, false, 20) &&
        !Notif.espace(1, false, true, 0) &&
        Notif.espace(2, false, true, 20) &&
        Notif.espace(3, false, false, 6) &&
        !Notif.espace(3, false, false, 8) &&
        !Notif.espace(0, true, true, 0)
    );
    ok(
      "résumé du jour",
      Notif.resume(42, 2, 4, "Airbus A380")[1].equals("2 nouveautés. Le plus rare : Airbus A380, épique.")
    );
    System.exit(bad > 0 ? 1 : 0);
  }

  /** Un vol, une observation par seconde ; k choisit le genre. */
  static double[][] vol(Random R, int S, int k) {
    double[][] o = new double[S][];
    int t0 = R.nextInt(S);
    double cap = R.nextDouble() * 360,
      e,
      n,
      gs,
      alt,
      vs = 0;
    int roule = 0;
    double vire = 0,
      but = cap;
    if (k < 5) {
      double lat = (R.nextDouble() * 2 - 1) * 60,
        a = Math.toRadians(cap);
      e = -150 * Math.sin(a) + lat * Math.cos(a);
      n = -150 * Math.cos(a) - lat * Math.sin(a);
      gs = 400 + R.nextDouble() * 100;
      alt = 9000 + R.nextDouble() * 3000;
    } else if (k < 7) {
      double a = Math.toRadians(cap),
        lat = (R.nextDouble() * 2 - 1) * 30;
      e = -100 * Math.sin(a) + lat * Math.cos(a);
      n = -100 * Math.cos(a) - lat * Math.sin(a);
      gs = 280;
      alt = 4500;
      vs = -5;
    } else if (k < 9) {
      e = -17;
      n = 14;
      gs = 14;
      alt = 0;
      roule = 200;
      cap = R.nextBoolean() ? 135 : 315;
    } else {
      e = (R.nextDouble() * 2 - 1) * 30;
      n = (R.nextDouble() * 2 - 1) * 30;
      gs = 95 + R.nextDouble() * 30;
      alt = 700;
    }
    but = cap;
    for (int t = t0; t < S && t < t0 + 3000; t++) {
      boolean sol = t < t0 + roule;
      if (roule > 0 && t == t0 + roule) {
        gs = 150;
        vs = 9;
      }
      o[t] = new double[] { e, n, gs, ((cap % 360) + 360) % 360, alt, t * 1000.0, sol ? 1 : 0 };
      if (Math.hypot(e, n) > 175) break;
      if (k >= 5 && k < 7 && alt < 300) {
        o[t] = null;
        break;
      }
      double v = sol ? 0.007 : (gs * 1.852) / 3600;
      e += v * Math.sin(Math.toRadians(cap));
      n += v * Math.cos(Math.toRadians(cap));
      if (sol) continue;
      alt = Math.max(250, Math.min(11000, alt + vs));
      if (roule > 0 && gs < 300) gs += .8;
      if (k >= 5 && R.nextInt(k == 9 ? 160 : 260) == 0) but = cap + (R.nextDouble() * 2 - 1) * 130;
      double dc = but - cap;
      cap += Math.max(-1, Math.min(1, dc)) * Math.min(Math.abs(dc), k == 9 ? 3 : 1.8);
    }
    return o;
  }
}
