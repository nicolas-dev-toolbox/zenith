package app.zenith;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.net.URL;
import java.util.Calendar;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Surveille le ciel en arrière-plan (service au premier plan, notification discrète permanente). */
public class Watch extends Service {

  static final String CH_ON = "veille",
    CH_AL = "passages",
    CH_RA = "rares",
    CH_DI = "discret";
  private final Object lock = new Object();
  private volatile boolean run = false;
  private boolean kick = false;
  private PowerManager.WakeLock wake;
  private final Map<String, Long> seen = new HashMap<String, Long>();
  private int errors = 0;
  private long next = 30000;

  static boolean wanted(Context c) {
    JSONObject o = Store.cfg(c);
    return o.optBoolean("alerts", false) || o.optBoolean("issAlerts", false) || o.optBoolean("collect", false);
  }

  private static boolean droit(Context c, String p) {
    return c.checkSelfPermission("android.permission." + p) == android.content.pm.PackageManager.PERMISSION_GRANTED;
  }

  /** Position autorisée même appli fermée (« Toujours »). */
  static boolean fond(Context c) {
    return android.os.Build.VERSION.SDK_INT < 29 || droit(c, "ACCESS_BACKGROUND_LOCATION");
  }

  /** Android 14 et suivants ferment l'appli si la veille démarre sans avoir droit à la position : dans ce cas elle attend la prochaine ouverture. */
  private static boolean possible34(Context c) {
    return (
      android.os.Build.VERSION.SDK_INT < 34 ||
      ((droit(c, "ACCESS_FINE_LOCATION") || droit(c, "ACCESS_COARSE_LOCATION")) && (MainActivity.visible || fond(c)))
    );
  }

  /** Relance de la veille par un réveil ou un bouton. Sans « Toujours », on ne peut que parler à une veille déjà en route. */
  private static PendingIntent relance(Context c, int code, Intent i) throws Exception {
    String m = android.os.Build.VERSION.SDK_INT < 34 || fond(c) ? "getForegroundService" : "getService";
    return (PendingIntent) PendingIntent.class
      .getMethod(m, Context.class, int.class, Intent.class, int.class)
      .invoke(null, c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** Premier plan de type « position » ; refusé : court passage au premier plan (exigé par Android), puis arrêt. */
  private boolean devant(Notification n) {
    if (android.os.Build.VERSION.SDK_INT < 34) {
      startForeground(1, n);
      return true;
    }
    try {
      type(n, 8);
      return true;
    } catch (Exception e) {
      android.util.Log.w("Zenith", "premier plan", e);
      if (run) return true;
      try {
        type(n, 2048);
      } catch (Exception x) {
        /* ignoré */
      }
      stopSelf();
      return false;
    }
  }

  private void type(Notification n, int t) throws Exception {
    Service.class.getMethod("startForeground", int.class, Notification.class, int.class).invoke(this, 1, n, t);
  }

  /** Démarre ou arrête selon les réglages. */
  static void sync(Context c) {
    try {
      Intent i = new Intent(c, Watch.class);
      if (wanted(c)) {
        if (possible34(c)) c.getClass().getMethod("startForegroundService", Intent.class).invoke(c, i);
      } else c.stopService(i);
    } catch (Exception e) {
      android.util.Log.w("Zenith", "veille", e);
    }
  }

  static void channels(Context c) {
    try {
      NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
      Class<?> k = Class.forName("android.app.NotificationChannel");
      Object a = k
        .getConstructor(String.class, CharSequence.class, int.class)
        .newInstance(CH_ON, Lang.t("Surveillance en cours"), 1);
      Object b = k
        .getConstructor(String.class, CharSequence.class, int.class)
        .newInstance(CH_AL, Lang.t("Passages au-dessus de toi"), 4);
      nm.getClass().getMethod("createNotificationChannel", k).invoke(nm, a);
      nm.getClass().getMethod("createNotificationChannel", k).invoke(nm, b);
      Object r = k
        .getConstructor(String.class, CharSequence.class, int.class)
        .newInstance(CH_RA, Lang.t("Raretés au-dessus de toi"), 4);
      k.getMethod("enableVibration", boolean.class).invoke(r, true);
      k.getMethod("setVibrationPattern", long[].class).invoke(r, new long[] { 0, 80, 60, 80, 60, 260 });
      nm.getClass().getMethod("createNotificationChannel", k).invoke(nm, r);
      nm.getClass()
        .getMethod("createNotificationChannel", k)
        .invoke(
          nm,
          k
            .getConstructor(String.class, CharSequence.class, int.class)
            .newInstance(CH_DI, Lang.t("Annonces discrètes"), 2)
        );
    } catch (Exception e) {
      android.util.Log.w("Zenith", "canaux", e);
    }
  }

  static final int[] COUL = { 0xFF2B5BD7, 0xFF2B5BD7, 0xFF1C7446, 0xFF1D5BD0, 0xFF7B34CF, 0xFFF5B521, 0xFFC0144F };

  static Notification.Builder builder(Context c, String ch) {
    Notification.Builder b = new Notification.Builder(c);
    try {
      b.getClass().getMethod("setChannelId", String.class).invoke(b, ch);
    } catch (Exception e) {
      /* ignoré */
    }
    return b.setSmallIcon(R.drawable.ic_notif).setColor(0xFF2B5BD7);
  }

  /** Page Android du seul canal « Surveillance en cours » : le couper cache la notification permanente, la veille continue. */
  static Intent cacher(Context c) {
    return new Intent("android.settings.CHANNEL_NOTIFICATION_SETTINGS")
      .putExtra("android.provider.extra.APP_PACKAGE", c.getPackageName())
      .putExtra("android.provider.extra.CHANNEL_ID", CH_ON)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  }

  static PendingIntent open(Context c, String target, int code) {
    Intent i = new Intent(c, MainActivity.class)
      .putExtra("target", target)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** Discret : sans son ni vibration, dans le volet seulement. Sinon le canal habituel, ou celui des raretés. */
  static String canal(Context c, int ra) {
    return Notif.of(Store.cfg(c)).optInt("style", 0) == 1 ? CH_DI : ra > 2 ? CH_RA : CH_AL;
  }

  /** Bouton de la notification : plus rien jusqu'à minuit, sans ouvrir l'appli. */
  private static void bouton(Context c, Notification.Builder b, int nid) {
    try {
      PendingIntent pi = relance(c, nid, new Intent(c, Watch.class).putExtra("muet", true).putExtra("nid", nid));
      b.addAction(new Notification.Action.Builder(null, Lang.t("Pause jusqu'à demain"), pi).build());
    } catch (Exception e) {
      android.util.Log.w("Zenith", "bouton", e);
    }
  }

  static void alert(Context c, String target, String title, String text, Bitmap pic, int id) {
    channels(c);
    Notification.Builder b = builder(c, canal(c, 0))
      .setContentTitle(title)
      .setContentText(text)
      .setAutoCancel(true)
      .setShowWhen(true)
      .setContentIntent(open(c, target, 100 + (target.hashCode() & 0xfff)));
    if (pic != null) b.setLargeIcon(pic).setStyle(
      new Notification.BigPictureStyle().bigPicture(pic).setSummaryText(text)
    );
    ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, b.build());
  }

  @Override
  public IBinder onBind(Intent i) {
    return null;
  }

  @Override
  public int onStartCommand(Intent i, int f, int id) {
    veille().acquire(30000); // le réveil ne garde le processeur que jusqu'ici : le temps que le fil du relevé reprenne
    Lang.init(this);
    channels(this);
    Quota.ctx = getApplicationContext();
    String dit = Notif.active(this, Store.cfg(this))
      ? Lang.t("Je note ce qui passe et je te préviens selon tes réglages.")
      : Lang.t("Je compte en silence, sans rien annoncer.");
    Notification.Builder vb = builder(this, CH_ON)
      .setContentTitle(Lang.t("Zénith veille"))
      .setContentText(dit)
      .setStyle(
        new Notification.BigTextStyle().bigText(
          dit +
            "\n" +
            Lang.t(
              "Pour me cacher : touche « Masquer », puis coupe « Surveillance en cours ». Les annonces continuent."
            )
        )
      )
      .setOngoing(true)
      .setShowWhen(false)
      .setContentIntent(open(this, "", 1));
    vb.addAction(
      new Notification.Action.Builder(
        null,
        Lang.t("Masquer"),
        PendingIntent.getActivity(
          this,
          2,
          cacher(this),
          PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        )
      ).build()
    );
    if (!devant(vb.build())) return START_NOT_STICKY;
    if (!wanted(this)) {
      stopSelf();
      return START_NOT_STICKY;
    }
    if (i != null && i.getBooleanExtra("muet", false)) {
      Store.p(this).edit().putLong("muet", Notif.minuit()).apply();
      ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(i.getIntExtra("nid", 0));
    }
    boolean tic = i != null && i.getBooleanExtra("tic", false);
    if (!run || !tic) follow();
    if (run) synchronized (lock) {
      kick = true;
      lock.notifyAll();
    }
    else {
      run = true;
      new Thread(
        new Runnable() {
          public void run() {
            loop();
          }
        },
        "zenith-veille"
      ).start();
    }
    return START_STICKY;
  }

  private synchronized PowerManager.WakeLock veille() {
    if (wake == null) {
      wake = ((PowerManager) getSystemService(Context.POWER_SERVICE)).newWakeLock(
        PowerManager.PARTIAL_WAKE_LOCK,
        "zenith:veille"
      );
      wake.setReferenceCounted(false);
    }
    return wake;
  }

  /** Position par antennes et Wi-Fi (peu de batterie). Sans l'autorisation « Toujours », Android ne la donne que si la veille a été lancée depuis l'appli. */
  private final LocationListener here = new LocationListener() {
    public void onLocationChanged(Location l) {
      Store.pos(Watch.this, l);
    }

    public void onStatusChanged(String p, int s, Bundle b) {}

    public void onProviderEnabled(String p) {}

    public void onProviderDisabled(String p) {}
  };

  private void follow() {
    LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
    try {
      lm.removeUpdates(here);
    } catch (Exception e) {
      /* ignoré */
    }
    for (String p : new String[] { LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER })
      try {
        lm.requestLocationUpdates(p, 180000, 300, here, Looper.getMainLooper());
      } catch (Exception e) {
        android.util.Log.w("Zenith", "position", e);
      }
  }

  @Override
  public void onDestroy() {
    run = false;
    try {
      ((LocationManager) getSystemService(Context.LOCATION_SERVICE)).removeUpdates(here);
    } catch (Exception e) {
      /* ignoré */
    }
    synchronized (lock) {
      lock.notifyAll();
    }
    if (wake != null && wake.isHeld()) wake.release();
    super.onDestroy();
  }

  /** Un relevé, puis le téléphone dort vraiment jusqu'au réveil suivant. Si Android retarde trop les réveils, on reste éveillé quelques heures plutôt que de rater des passages. */
  private long due = 0,
    tenir = 0;
  private int retards = 0;

  private void loop() {
    while (run) {
      long t0 = android.os.SystemClock.elapsedRealtime(),
        pause = 60000;
      veille().acquire(120000);
      if (due > 0 && t0 - due > 75000 && !kick) {
        if (++retards >= 3) {
          tenir = t0 + 3600000L;
          retards = 0;
        }
      } else if (due > 0 && retards > 0 && t0 - due < 20000) retards--;
      reveil(this, 600000); // filet : si le relevé échoue ou si la veille est tuée
      JSONObject cfg = Store.cfg(this);
      try {
        space(cfg);
        Notif.bilan(this, cfg);
        Maj.veille(getApplicationContext(), cfg);
      } catch (Exception e) {
        android.util.Log.w("Zenith", "iss", e);
      }
      if (cfg.optBoolean("alerts", false) || cfg.optBoolean("collect", false)) {
        try {
          planes(cfg);
          errors = 0;
          pause = next;
        } catch (Exception e) {
          errors++;
          android.util.Log.w("Zenith", "releve", e);
          pause = Math.min(120000, 30000L * errors);
        }
      } else pause = 300000;
      Store.actif(this, System.currentTimeMillis(), android.os.SystemClock.elapsedRealtime() - t0);
      due = android.os.SystemClock.elapsedRealtime() + pause;
      boolean tient =
          due < tenir && veiller(java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY), branche()),
        court = pause < 25000 || tient;
      if (tient) Store.actif(this, System.currentTimeMillis(), pause, 0); // compté comme éveillé dans Réglages > Batterie
      synchronized (lock) {
        if (!kick && run) {
          if (court) veille().acquire(pause + 30000);
          else {
            reveil(this, pause);
            if (wake.isHeld()) wake.release();
          }
          try {
            do {
              long reste = due - android.os.SystemClock.elapsedRealtime();
              if (reste <= 0) break;
              lock.wait(reste);
            } while (!kick && run);
          } catch (InterruptedException e) {
            return;
          }
        }
        kick = false;
      }
    }
  }

  /** Réveils retardés par Android (veille profonde : un toutes les 9 min au mieux) : on ne garde le téléphone éveillé que s'il est branché, ou le jour. La nuit, 97 à 98 % des passages de la journée sont captés quand même (test/rejeu.sh) et le rattrapage du matin complète ; rester éveillé 4 h vidait la batterie. */
  static boolean veiller(int heure, boolean branche) {
    return branche || (heure >= 7 && heure < 23);
  }

  private boolean branche() {
    try {
      Intent b = registerReceiver(null, new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED));
      return b != null && b.getIntExtra("plugged", 0) != 0;
    } catch (Exception e) {
      return false;
    }
  }

  /** Réveil exact du prochain relevé, qui relance aussi la veille si Android l'a tuée. Un seul à la fois. */
  static void reveil(Context c, long ms) {
    try {
      PendingIntent pi = relance(c, 7, new Intent(c, Watch.class).putExtra("tic", true));
      AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
      long t = android.os.SystemClock.elapsedRealtime() + ms;
      try {
        am.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, t, pi);
      } catch (SecurityException e) {
        am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, t, pi);
      }
    } catch (Exception e) {
      android.util.Log.w("Zenith", "reveil", e);
    }
  }

  /** Survols calculés par l'interface à chaque ouverture (5 jours) : objets spatiaux qui passeront dans le cercle. On prévient 5 minutes avant, une fois chacun. */
  private void space(JSONObject cfg) {
    JSONArray a = cfg.optJSONArray("passes");
    if (a == null) return;
    long now = System.currentTimeMillis();
    for (int i = 0; i < a.length(); i++) {
      JSONObject p = a.optJSONObject(i);
      if (p == null || !p.has("name")) continue;
      long t = p.optLong("t");
      if (t - now < 330000 && t - now > -60000 && t > Store.p(this).getLong("issLast", 0)) {
        Store.p(this).edit().putLong("issLast", t).apply();
        if (!Notif.objet(this, cfg, p.optString("id"), p.optBoolean("nu"), p.optDouble("d", 0))) continue;
        Notif.compte(this);
        long m = Math.max(0, Math.round((t - now) / 60000.0));
        alert(
          this,
          p.optString("id"),
          p.optString("name") + " " + (m > 0 ? Lang.f("passe dans {0} min", m) : Lang.t("passe maintenant")),
          p.optString("text"),
          null,
          3
        );
      }
    }
  }

  /** Fiche vide : le service envoie parfois des zéros à la place de ce qu'il ne sait pas. */
  static boolean sansAllure(JSONObject a) {
    return a.optDouble("gs", 0) == 0 && a.optDouble("track", a.optDouble("true_heading", 0)) == 0;
  }

  /** Relevé où la moitié des avions en vol n'ont ni vitesse ni type. */
  static boolean maigre(JSONArray L) {
    int n = 0,
      k = 0;
    for (int i = 0; i < L.length(); i++) {
      JSONObject a = L.optJSONObject(i);
      if (a == null || !a.has("lat") || "ground".equals(a.optString("alt_baro"))) continue;
      n++;
      if (sansAllure(a) || (a.optString("t").length() == 0 && !a.has("os"))) k++;
    }
    return n > 1 && k * 2 > n;
  }

  /** Complète les fiches de A avec celles de B ; la position de A est gardée. */
  static JSONArray fusion(JSONArray A, JSONArray B) throws Exception {
    Map<String, JSONObject> m = new HashMap<String, JSONObject>();
    for (int i = 0; i < B.length(); i++) m.put(B.getJSONObject(i).optString("hex"), B.getJSONObject(i));
    for (int i = 0; i < A.length(); i++) {
      JSONObject a = A.getJSONObject(i),
        b = m.get(a.optString("hex"));
      if (b == null) continue;
      for (String k : new String[] { "t", "flight", "r" })
        if (a.optString(k).trim().length() == 0 && b.optString(k).trim().length() > 0) a.put(k, b.optString(k));
      if (sansAllure(a) && !sansAllure(b)) {
        a.put("gs", b.optDouble("gs", 0));
        a.put("track", b.optDouble("track", 0));
      }
    }
    return A;
  }

  /** Avions en vol dans un relevé. */
  static int enVol(JSONArray L) {
    int n = 0;
    for (int i = 0; i < L.length(); i++) {
      JSONObject a = L.optJSONObject(i);
      if (a != null && a.has("lat") && !"ground".equals(a.optString("alt_baro"))) n++;
    }
    return n;
  }

  /** Services d'avions, dans l'ordre de préférence (même liste que RADAR dans app.js) ; budgets dans Quota. */
  static final String[] U = {
    "https://opendata.adsb.fi/api/v3/lat/%.2f/lon/%.2f/dist/60",
    "https://api.flyitalyadsb.com/v2/lat/%.2f/lon/%.2f/dist/111",
    "https://api.adsb.lol/v2/point/%.2f/%.2f/60",
    "",
    "https://avioadsb.org/v1/point/%.2f/%.2f/60",
  };
  static final int OS = 3;

  /** Dernier relevé fait par un service au budget serré : la veille s'espace. */
  static boolean serre() {
    return src > 1 && src < 5;
  }

  static String boite(double lat, double lon, double km, String f) {
    double a = km / 111,
      o = a / Math.cos(Math.toRadians(lat));
    return String.format(Locale.US, f, lat - a, lon - o, lat + a, lon + o);
  }

  static JSONArray demande(int i, double lat, double lon, double km) throws Exception {
    String u =
      i == OS
        ? boite(lat, lon, km, "https://opensky-network.org/api/states/all?lamin=%.2f&lomin=%.2f&lamax=%.2f&lomax=%.2f")
        : String.format(Locale.US, U[i], lat, lon);
    if (km > Plan.ZONE) u = u.replaceAll("/60$", "/" + (int) Math.ceil(km / 1.852)).replaceAll("/111$", "/" + (int) km);
    Object[] r = MainActivity.visible ? Api.recent(u, 25000) : null;
    double age = r == null ? 0 : (System.currentTimeMillis() - (Long) r[1]) / 1000.0; // l'appli ouverte vient de le demander : on réutilise
    JSONObject o = new JSONObject(new String(r == null ? Api.get(u) : (byte[]) r[0], "UTF-8"));
    JSONArray L;
    if (i == OS) {
      if (!o.has("states")) throw new Exception("releve");
      return opensky(o.optJSONArray("states"), System.currentTimeMillis() / 1000.0);
    }
    L = o.optJSONArray("ac");
    if (L == null) L = o.optJSONArray("aircraft");
    if (L == null) throw new Exception("releve");
    if (age > 1) for (int k = 0; k < L.length(); k++) {
      JSONObject a = L.getJSONObject(k);
      a.put("seen_pos", a.optDouble("seen_pos", 0) + age);
    }
    return L;
  }

  /** OpenSky : tableaux en unités métriques, sans modèle d'avion (retrouvé ensuite par le code de l'appareil). */
  static JSONArray opensky(JSONArray S, double now) throws Exception {
    JSONArray L = new JSONArray();
    for (int i = 0; S != null && i < S.length(); i++) {
      JSONArray s = S.optJSONArray(i);
      if (s == null) continue;
      double la = s.optDouble(6),
        lo = s.optDouble(5),
        h = s.optDouble(13),
        b = s.optDouble(7),
        v = s.optDouble(9),
        c = s.optDouble(10),
        z = s.optDouble(11),
        t = s.optDouble(3);
      if (Double.isNaN(la) || Double.isNaN(lo)) continue;
      JSONObject a = new JSONObject()
        .put("hex", s.optString(0))
        .put("lat", la)
        .put("lon", lo)
        .put("os", 1)
        .put("seen_pos", Double.isNaN(t) ? 60 : Math.max(0, now - t));
      Object n = s.opt(1);
      if (n instanceof String) a.put("flight", n);
      if (Boolean.TRUE.equals(s.opt(8))) a.put("alt_baro", "ground");
      else {
        if (Double.isNaN(h) && Double.isNaN(b)) continue;
        a.put("alt_baro", (Double.isNaN(b) ? h : b) / .3048);
        if (!Double.isNaN(h)) a.put("alt_geom", h / .3048);
      }
      if (!Double.isNaN(v)) a.put("gs", v * 1.943844);
      if (!Double.isNaN(c)) a.put("track", c);
      if (!Double.isNaN(z)) a.put("baro_rate", z * 196.85);
      L.put(a);
    }
    return L;
  }

  private static final java.util.regex.Pattern OGN = java.util.regex.Pattern.compile("<m a=\"([^\"]*)\"");

  /** Open Glider Network : planeurs, ballons et petits avions absents des autres services. Même règle que ogn() dans app.js. */
  static JSONArray ogn(String x) throws Exception {
    JSONArray L = new JSONArray();
    java.util.regex.Matcher m = OGN.matcher(x);
    while (m.find())
      try {
        String[] f = m.group(1).split(",", -1);
        if (f.length < 14) continue;
        int g = Integer.parseInt(f[10]);
        double v = Double.parseDouble(f[8]),
          age = Double.parseDouble(f[6]);
        boolean ball = g == 11 || g == 12;
        String id = f[12].toLowerCase(Locale.US);
        boolean moteur =
          (g == 2 || g == 3 || g == 5 || g == 8 || g == 9) &&
          f[3].matches("[A-Z0-9]{1,2}-[A-Z0-9]{3,5}") &&
          id.matches("[0-9a-f]{6}");
        if ((g != 1 && !ball && !moteur) || (!ball && v < 30) || age > 60) continue;
        L.put(
          new JSONObject()
            .put("hex", id.matches("[0-9a-f]{6}") ? id : "ogn" + f[13])
            .put("lat", Double.parseDouble(f[0]))
            .put("lon", Double.parseDouble(f[1]))
            .put("t", g == 1 ? "GLID" : g == 11 ? "BALL" : g == 12 ? "SHIP" : "")
            .put("r", f[3].indexOf('-') > 0 ? f[3] : "")
            .put("alt_geom", Double.parseDouble(f[4]) / .3048)
            .put("track", Double.parseDouble(f[7]))
            .put("gs", v / 1.852)
            .put("baro_rate", Double.parseDouble(f[9]) * 196.85)
            .put("seen_pos", age)
            .put("os", 1)
        );
      } catch (NumberFormatException e) {
        /* ligne incomplète */
      }
    return L;
  }

  /** SondeHub : ballons-sondes et ballons amateurs, position ramenée à maintenant. Même règle que sondes() dans app.js. */
  static JSONArray sondes(JSONObject j, long now, boolean ham) throws Exception {
    JSONArray L = new JSONArray();
    java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
    f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
    for (java.util.Iterator<String> it = j.keys(); it.hasNext(); ) try {
      String k = it.next();
      JSONObject v = j.getJSONObject(k);
      if (!v.has("lat")) {
        String z = "";
        for (java.util.Iterator<String> i = v.keys(); i.hasNext(); ) {
          String x = i.next();
          if (x.compareTo(z) > 0) z = x;
        }
        v = v.getJSONObject(z);
      }
      double g = (now - f.parse(v.getString("datetime")).getTime()) / 1000.0,
        vv = v.optDouble("vel_v", 0),
        vh = v.optDouble("vel_h", 0),
        c = Math.toRadians(v.optDouble("heading", 0)),
        la = v.getDouble("lat"),
        lo = v.getDouble("lon"),
        al = v.getDouble("alt");
      if (g < -120 || g > 900) continue;
      g = Math.max(0, g);
      if (al + vv * g < 300 || (Math.abs(vv) < 1 && al < 2500)) continue; // posée au sol
      String t = v.optString("type").toUpperCase(Locale.US);
      t = ham
        ? "HAMB"
        : t.contains("RS41")
          ? "RS41"
          : t.contains("M10")
            ? "MM10"
            : t.contains("M20")
              ? "MM20"
              : t.contains("DFM")
                ? "GDFM"
                : t.contains("IMET")
                  ? "IMET"
                  : "SOND";
      L.put(
        new JSONObject()
          .put("hex", "so-" + k)
          .put("lat", la + (vh * g * Math.cos(c)) / 111195)
          .put("lon", lo + (vh * g * Math.sin(c)) / (111195 * Math.cos(Math.toRadians(la))))
          .put("t", t)
          .put("r", k)
          .put("alt_geom", (al + vv * g) / .3048)
          .put("gs", vh * 1.943844)
          .put("track", v.optDouble("heading", 0))
          .put("baro_rate", vv * 196.85)
          .put("seen_pos", 0)
          .put("os", 1)
      );
    } catch (Exception e) {
      /* fiche incomplète */
    }
    return L;
  }

  private long sonAt = 0;

  /** Toutes les 30 min, 5 min si un ballon est à moins de 150 km. */
  private JSONArray ballons(double lat, double lon, long now) {
    JSONArray L = new JSONArray();
    if (now < sonAt) return L;
    sonAt = now + 1800000;
    for (int h = 0; h < 2; h++) try {
      if (h > 0) Thread.sleep(1600);
      L = union(
        L,
        sondes(
          new JSONObject(
            new String(
              Api.get(
                String.format(
                  Locale.US,
                  "https://api.v2.sondehub.org/%s?lat=%.2f&lon=%.2f&distance=150000&last=900",
                  h == 0 ? "sondes" : "amateur",
                  lat,
                  lon
                )
              ),
              "UTF-8"
            )
          ),
          now,
          h > 0
        )
      );
    } catch (Exception e) {
      android.util.Log.w("Zenith", "ballons", e);
    }
    if (L.length() > 0) sonAt = now + 280000;
    return L;
  }

  /** Ajoute à A les appareils que seul B connaît. */
  static JSONArray union(JSONArray A, JSONArray B) {
    java.util.Set<String> h = new java.util.HashSet<String>();
    for (int i = 0; i < A.length(); i++) h.add(A.optJSONObject(i).optString("hex"));
    for (int i = 0; i < B.length(); i++) {
      JSONObject b = B.optJSONObject(i);
      if (b != null && b.has("lat") && b.optDouble("seen_pos", 0) <= 45 && h.add(b.optString("hex"))) A.put(b);
    }
    return A;
  }

  static int src = 0;
  private static long srcAt = 0,
    maigreAt = 0,
    ctrlAt = 0,
    videAt = 0,
    ognAt = 0;
  private static int tour = 0;

  /** Même règle que releve() dans app.js : une liste vide n'est crue que confirmée (3 services au plus), une fiche vide non plus ; toutes les 20 minutes, un autre service, chacun son tour, complète le relevé. */
  static JSONArray releve(double lat, double lon, double km) throws Exception {
    return releve(lat, lon, km, null);
  }

  /** Silence suspect (aucun passage depuis 45 min) : tous les services sont interrogés et leurs listes réunies. */
  static JSONArray fouille(double lat, double lon, double km, JSONArray[] test) throws Exception {
    JSONArray T = null;
    int max = -1;
    Exception err = new Exception("fouille");
    for (int i = 0; i < U.length; i++) try {
      JSONArray L = test == null ? demande(i, lat, lon, km) : i < test.length ? test[i] : null;
      if (L == null) continue;
      int v = enVol(L);
      if (v > max + 1) {
        max = v;
        src = i;
        srcAt = System.currentTimeMillis();
      }
      T = T == null ? L : maigre(T) || maigre(L) ? union(fusion(T, L), L) : union(T, L);
    } catch (Exception e) {
      err = e;
    }
    if (T == null) throw err;
    ctrlAt = System.currentTimeMillis();
    return T;
  }

  /** test : réponses simulées, une par source (null = panne ou budget épuisé). */
  static JSONArray releve(double lat, double lon, double km, JSONArray[] test) throws Exception {
    long now = System.currentTimeMillis();
    if (src > 0 && now - srcAt > 1800000) src = 0;
    boolean tout = now - maigreAt > 600000,
      ctrl = now - ctrlAt > 1200000;
    JSONArray mieux = null,
      bon = null;
    Exception err = null;
    int n = U.length,
      i0 = src,
      vides = 0,
      d = ctrl ? tour++ % (n - 1) : 0;
    for (int k = 0; k < n; k++) try {
      int i = k == 0 ? i0 : (i0 + 1 + ((k - 1 + d) % (n - 1))) % n;
      JSONArray L = test == null ? demande(i, lat, lon, km) : i < test.length ? test[i] : null;
      if (L == null) throw new Exception("panne");
      int v = enVol(L);
      if (v == 0) {
        vides++;
        if (bon != null || vides > 2 || now - videAt < 900000) break;
        continue;
      }
      if (maigre(L)) {
        mieux = mieux == null ? L : fusion(mieux, L);
        if (bon != null || !tout) break;
        continue;
      }
      if (bon == null) {
        bon = L;
        if (src != i) {
          src = i;
          srcAt = now;
        }
        if (!ctrl || vides > 0) break;
        ctrlAt = now;
        continue;
      }
      if (v > enVol(bon) * 1.3 + 2) {
        src = i;
        srcAt = now;
        bon = union(L, bon);
      } else bon = union(bon, L);
      break;
    } catch (Exception e) {
      if (err == null || !(e instanceof Api.Http && ((Api.Http) e).code == Quota.NON)) err = e;
      if (mieux != null && !tout) break;
    }
    if (bon != null) {
      maigreAt = 0;
      return bon;
    }
    if (mieux != null) {
      maigreAt = now;
      return mieux;
    }
    if (vides > 0) {
      if (vides > 1) videAt = now;
      return new JSONArray();
    }
    throw err;
  }

  /** Ce qu'on savait déjà d'un appareil complète une fiche reçue sans type, vol ou immatriculation. */
  private static final Map<String, String[]> su = new java.util.concurrent.ConcurrentHashMap<String, String[]>();

  /** Modèle, vol et immatriculation des avions suivis, pour l'ouverture de l'appli. */
  static String connus() {
    try {
      JSONObject o = new JSONObject();
      for (String k : Store.ids()) {
        String[] v = su.get(k);
        if (v != null) o.put(k, new JSONArray(java.util.Arrays.asList(v)));
      }
      return o.toString();
    } catch (Exception e) {
      return "{}";
    }
  }

  private void savoir(String hex, JSONObject a) throws Exception {
    String[] k = { "t", "flight", "r" },
      v = su.get(hex);
    if (v == null) {
      if (su.size() > 800) su.clear();
      su.put(hex, (v = new String[] { "", "", "" }));
    }
    for (int i = 0; i < 3; i++) {
      String z = a.optString(k[i]).trim();
      if (z.length() > 0) v[i] = z;
      else if (v[i].length() > 0) a.put(k[i], v[i]);
    }
  }

  /** Type d'après le code de l'appareil (base adsbdb) ; vide si inconnu : l'appli réessaiera à l'ouverture. */
  private String identifie(String hex, JSONObject a) {
    if (!hex.matches("[0-9a-f]{6}")) return "";
    for (int b = 0; b < 2; b++) try {
      // deux bases : adsbdb, puis hexdb
      JSONObject o = new JSONObject(
        new String(
          Api.get((b == 0 ? "https://api.adsbdb.com/v0/aircraft/" : "https://hexdb.io/api/v2/aircraft/") + hex),
          "UTF-8"
        )
      );
      if (b == 0) o = o.getJSONObject("response").getJSONObject("aircraft");
      String t = o.optString(b == 0 ? "icao_type" : "icao_type_code").toUpperCase(Locale.US);
      if (Names.type(this, t).length() == 0) continue;
      a.put("t", t);
      if (a.optString("r").length() == 0) a.put("r", o.isNull("registration") ? "" : o.optString("registration"));
      return t;
    } catch (Exception e) {
      /* base suivante */
    }
    return "";
  }

  private Rythme ry;
  private long avantAt = 0,
    passeAt = 0,
    fouilleAt = 0;
  /** Ce modèle peut-il encore donner une annonce ? Sinon, inutile de viser le moment exact du passage : il sera compté après coup. */
  private final Map<String, Boolean> anno = new HashMap<String, Boolean>();
  private long annoAt = 0;

  private boolean possible(JSONObject cfg, String type) {
    if (type.length() == 0) return true;
    long t = System.currentTimeMillis();
    if (t - annoAt > 600000) {
      anno.clear();
      annoAt = t;
    }
    Boolean b = anno.get(type);
    if (b == null) anno.put(type, (b = Notif.avion(this, cfg, type, Store.fresh(this, type, "")[0], 0)));
    return b;
  }

  /** Mémoire de la veille sur le téléphone : si Android l'arrête ou s'il redémarre, elle reprend les trajectoires où elles en étaient. */
  private void retiens(long now) {
    try {
      JSONObject m = new JSONObject(),
        a = new JSONObject(),
        s = new JSONObject();
      for (Map.Entry<String, double[]> e : prev.entrySet()) {
        JSONArray l = new JSONArray();
        for (double x : e.getValue()) l.put(Math.round(x * 1e5) / 1e5);
        String[] v = su.get(e.getKey());
        for (int i = 0; i < 3; i++) l.put(v == null ? "" : v[i]);
        a.put(e.getKey(), l);
      }
      for (Map.Entry<String, Long> e : seen.entrySet())
        if (now - e.getValue() < 3600000) s.put(e.getKey(), e.getValue());
      java.io.File f = new java.io.File(getFilesDir(), "veille.tmp");
      try (java.io.FileOutputStream o = new java.io.FileOutputStream(f)) {
        o.write(m.put("t", now).put("a", a).put("s", s).toString().getBytes("UTF-8"));
      }
      f.renameTo(new java.io.File(getFilesDir(), "veille.json"));
    } catch (Exception e) {
      android.util.Log.w("Zenith", "mémoire", e);
    }
  }

  private void rappelle(long now) {
    try (java.io.FileInputStream f = new java.io.FileInputStream(new java.io.File(getFilesDir(), "veille.json"))) {
      JSONObject m = new JSONObject(new String(Api.read(f), "UTF-8")),
        a = m.getJSONObject("a"),
        s = m.getJSONObject("s");
      long t = m.getLong("t");
      if (t > now) return;
      for (java.util.Iterator<String> i = s.keys(); i.hasNext(); ) {
        String k = i.next();
        if (now - s.getLong(k) < 3600000) seen.put(k, s.getLong(k));
      }
      if (now - t < 1500000) for (java.util.Iterator<String> i = a.keys(); i.hasNext(); ) {
        String k = i.next();
        JSONArray l = a.getJSONArray(k);
        double[] o = new double[12];
        for (int n = 0; n < 12; n++) o[n] = l.getDouble(n);
        prev.put(k, o);
        su.put(k, new String[] { l.getString(12), l.getString(13), l.getString(14) });
      }
      avantAt = t;
    } catch (Exception e) {
      /* premier lancement */
    }
  }

  /** Dernière observation de chaque appareil de la zone : {est, nord, vitesse, cap, altitude, temps, au sol, latitude, longitude}. */
  private final Map<String, double[]> prev = new HashMap<String, double[]>();

  private void planes(JSONObject cfg) throws Exception {
    double[] at = Store.pos(this);
    if (at == null) {
      next = 60000;
      return;
    }
    double lat = at[0],
      lon = at[1];
    long now = System.currentTimeMillis();
    java.util.Calendar ici = java.util.Calendar.getInstance();
    int h = ici.get(java.util.Calendar.HOUR_OF_DAY),
      cr = Rythme.creneau(ici);
    String li = Rythme.lieu(lat, lon);
    if (ry == null || !ry.lieu.equals(li)) ry = Rythme.lit(this, li);
    double cap = ry.cap(cr, ici.get(java.util.Calendar.MINUTE)),
      rayon = Plan.ZONE;
    if (avantAt == 0) rappelle(now);
    if (avantAt > 0 && now - avantAt > 400000) rayon = Plan.LARGE; // après une coupure : ceux qui sont déjà repartis sont encore visibles plus loin
    if (passeAt == 0) passeAt = now;
    boolean silence = now - Math.max(passeAt, fouilleAt) > 2700000;
    if (silence) fouilleAt = now;
    JSONArray ac = silence ? fouille(lat, lon, rayon, null) : releve(lat, lon, rayon);
    next = 120000;
    if (ac == null) return;
    if (h > 7 && h < 21 && now - ognAt > 170000) {
      ognAt = now;
      try {
        ac = union(
          ac,
          ogn(
            new String(
              Api.get(boite(lat, lon, 45, "https://live.glidernet.org/lxml.php?a=0&c=%.2f&e=%.2f&b=%.2f&d=%.2f")),
              "UTF-8"
            )
          )
        );
      } catch (Exception e) {
        android.util.Log.w("Zenith", "planeurs", e);
      }
    }
    ac = union(ac, ballons(lat, lon, now));
    double depuis = avantAt > 0 ? (now - avantAt) / 1000.0 : 0;
    avantAt = now;
    int apparus = 0;
    boolean annonce = cfg.optBoolean("alerts", false) && Notif.active(this, cfg) && !MainActivity.visible;
    java.util.List<double[]> zone = new java.util.ArrayList<double[]>();
    java.util.Set<String> vus = new java.util.HashSet<String>();
    for (int i = 0; i < ac.length(); i++) {
      JSONObject a = ac.getJSONObject(i);
      if (!a.has("lat") || !a.has("lon") || a.optDouble("seen_pos", 0) > 45) continue;
      if (a.optString("t").matches("GND|TWR|SERV|EMER")) continue; // véhicules et balises d'aéroport
      if (sansAllure(a)) {
        a.remove("gs");
        a.remove("track");
        a.remove("true_heading");
      } // des zéros ne sont pas une mesure
      boolean sol = "ground".equals(a.optString("alt_baro"));
      String hex = a.optString("hex");
      double[] p = prev.get(hex);
      savoir(hex, a);
      String type = a.optString("t"),
        call = Names.vol(a.optString("flight").trim(), a.optString("r"));
      double alt = sol ? 0 : a.optDouble("alt_geom", a.optDouble("alt_baro", 0)) * 0.3048,
        la = a.getDouble("lat"),
        lo = a.getDouble("lon");
      double[] en = Store.enKm(lat, lon, la, lo);
      long vu = now - (long) (1000 * a.optDouble("seen_pos", 0));
      double[] pe = p == null ? null : Store.enKm(lat, lon, p[7], p[8]);
      if (p != null) {
        p[0] = pe[0];
        p[1] = pe[1];
      } // l'utilisateur a pu bouger
      double[] vc = Plan.allure(
        p,
        en[0],
        en[1],
        vu,
        a.optDouble("gs", -1),
        a.optDouble("track", a.optDouble("true_heading", -1))
      );
      double gs = vc[0],
        tr = vc[1];
      boolean flou = vc[2] > 0;
      if (!flou) {
        a.put("gs", gs);
        a.put("track", tr);
      }
      if (!sol && type.length() > 0 && !Names.possible(this, type, flou ? 0 : gs, alt)) {
        type = "";
        a.remove("t");
      }
      double[] o = {
        en[0],
        en[1],
        gs,
        tr,
        alt,
        vu,
        sol ? 1 : 0,
        la,
        lo,
        vc[2],
        annonce && !sol && possible(cfg, type) ? 1 : 0,
        seen.containsKey(hex) && now - seen.get(hex) < 3600000 ? 1 : 0,
      };
      prev.put(hex, o);
      boolean sonde = hex.startsWith("so-");
      if (!sonde) zone.add(o);
      vus.add(hex);
      double d = Math.hypot(en[0], en[1]);
      if (sol) continue;
      if (d < 60) Store.add(hex, la, lo, alt, now);
      /* depuis le relevé précédent : a-t-il traversé le cercle, et à quel écart ? la position a pu bouger, on recalcule */
      long quand = now;
      double seg = d,
        haut = alt,
        radius = Store.portee(alt);
      boolean dans = d <= radius;
      if (p != null && o[5] > p[5] && o[5] - p[5] < (alt > 5000 && p[4] > 5000 ? 1500000 : 480000)) {
        double[] c = Plan.closest(p, o);
        if (c[0] < seg) {
          seg = c[0];
          if (!dans) {
            quand = (long) c[1];
            haut = c[2];
            radius = Store.portee(haut);
          }
        }
      }
      if (p == null && depuis > 0) {
        if (alt < 5000 && d < 60 && !sonde) apparus++;
        double[] c = flou || dans ? null : Plan.avant(o, depuis);
        if (c != null && c[0] < radius) {
          seg = c[0];
          quand = (long) c[1];
          haut = c[2];
        }
      } // décollé entre deux relevés, ou passé pendant une coupure
      if (seg > radius) continue;
      double fwd = dans && !flou ? Store.cpa(en[0], en[1], gs, tr) : seg;
      Long s = seen.get(hex);
      seen.put(hex, now);
      o[Plan.DEJA] = 1;
      passeAt = now;
      if (s != null && now - s < 3600000) {
        Store.closer(this, hex, seg, fwd);
        continue;
      }
      alt = haut;
      if (type.length() == 0) {
        type = identifie(hex, a);
        if (!Names.possible(this, type, flou ? 0 : gs, alt)) {
          type = "";
          a.remove("t");
        }
        savoir(hex, a);
      }
      boolean[] fresh = Store.fresh(this, type, Names.sure(this, type, call));
      Store.caught(hex, type, call, a.optString("r"), alt, quand, Math.min(seg, fwd));
      boolean nu = fresh[0];
      double km = Math.min(seg, fwd);
      Notif.note(this, Names.type(this, type), nu, Names.rare(this, type, ""));
      if (MainActivity.visible || now - quand > 300000 || !Notif.avion(this, cfg, type, nu, km)) continue; // compté, sans déranger
      Notif.compte(this);
      tell(a, type, call, alt, fresh, Math.min(seg, fwd));
    }
    if (seen.size() > 600) {
      java.util.Iterator<Long> it = seen.values().iterator();
      while (it.hasNext()) if (now - it.next() > 3600000) it.remove();
    }
    Store.trim(now);
    Store.keep(this, now);
    Store.scanned(this, now);
    /* coupure (réseau, services, téléphone) : ceux qui arrivaient et qu'on ne voit plus sont passés entre-temps, on prolonge leur route */
    if (depuis > 300) for (Map.Entry<String, double[]> e : prev.entrySet()) {
      String hex = e.getKey();
      double[] p = e.getValue();
      if (vus.contains(hex) || p[6] > 0 || hex.startsWith("so-")) continue;
      double[] q = Store.enKm(lat, lon, p[7], p[8]);
      p[0] = q[0];
      p[1] = q[1];
      double[] c = Plan.apres(p, (now - p[5]) / 1000);
      Long s = seen.get(hex);
      String[] v = su.get(hex);
      if (c == null || c[0] > Store.RAYON || (s != null && now - s < 3600000) || v == null) continue;
      seen.put(hex, now);
      p[6] = 1;
      Store.caught(hex, v[0], v[1], v[2], c[2], (long) c[1], c[0]);
    }
    for (java.util.Iterator<double[]> it = prev.values().iterator(); it.hasNext(); ) if (
      now - it.next()[5] > 1500000
    ) it.remove();
    retiens(now);
    if (depuis > 0 && depuis < 480) {
      ry.note(cr, depuis, apparus);
      ry.garde(this);
    }
    next = (long) (1000 * Plan.next(zone, Store.RAYON, Plan.ZONE, cap, serre() ? 120 : 90));
  }

  /** Écart au zénith annoncé : distance au sol entre sa trajectoire et le point juste au-dessus de l'utilisateur. */
  static String near(double km) {
    long m = Math.round(km * 1000);
    m = m < 1000 ? Math.round(m / 10.0) * 10 : Math.round(m / 50.0) * 50;
    return m < 150 ? Lang.t("Pile au-dessus de toi.") : Lang.f("Passe {0} m à côté de toi.", Lang.nb(m));
  }

  /** Titre et texte : ce qui est nouveau d'abord, puis qui, quoi, où. */
  static String[] words(String type, String cie, boolean[] fresh, String route, long alt, long kmh, String reg) {
    return words(type, cie, fresh, route, alt, kmh, reg, 0);
  }

  static String[] words(
    String type,
    String cie,
    boolean[] fresh,
    String route,
    long alt,
    long kmh,
    String reg,
    int rare
  ) {
    String who = cie.length() > 0 ? type + ", " + cie : type;
    String title = fresh[0] ? Lang.t("Nouveau !") + " " + who : who;
    if (rare > 2) title =
      Lang.t(Names.NIV[rare]) +
      (Lang.code.equals("fr") ? " ! " : "! ") +
      (fresh[0] ? Lang.t("Nouveau :") + " " + who : who);
    String line =
      (route.length() > 0 ? route + ". " : "") +
      Lang.f("À {0} m", Lang.nb(alt)) +
      (kmh > 0 ? ", " + kmh + " km/h" : "") +
      (cie.length() == 0 && reg.length() > 0 ? ", " + reg : "") +
      ".";
    return new String[] { title, line, fresh[0] ? Lang.t("Ajouté à ta collection") : Lang.t("Au-dessus de toi") };
  }

  private void tell(JSONObject a, String code, String call, double altM, boolean[] fresh, double ecart) {
    String hex = a.optString("hex"),
      type = Names.type(this, code),
      credit = "";
    if (type.length() == 0) type = code.length() > 0 ? code : Lang.t("Appareil inconnu");
    String route = Route.text(
      call,
      a.optDouble("lat"),
      a.optDouble("lon"),
      a.optDouble("track", 0),
      a.optDouble("gs", 0),
      altM,
      (a.optDouble("baro_rate", 0) * 0.3048) / 60
    );
    Bitmap pic = null;
    if (!hex.startsWith("so-")) try {
      JSONArray ph = new JSONObject(
        new String(Api.get("https://api.planespotters.net/pub/photos/hex/" + hex), "UTF-8")
      ).getJSONArray("photos");
      if (!Media.photo(this, ph.getJSONObject(0).optString("link"), code)) throw new Exception("autre modèle");
      String src = ph.getJSONObject(0).getJSONObject("thumbnail_large").getString("src");
      if (src.startsWith("https://") && new URL(src).getHost().endsWith(".plnspttrs.net")) {
        byte[] b = Api.once(src, false);
        pic = BitmapFactory.decodeByteArray(b, 0, b.length);
        credit = "Photo © " + ph.getJSONObject(0).optString("photographer") + ", Planespotters";
      }
    } catch (Exception e) {
      /* pas de photo */
    }
    int ra = Names.rare(this, code, "");
    String[] w = words(
      type,
      Names.airline(this, Names.sure(this, code, call)),
      fresh,
      route,
      Math.round(altM / 10) * 10,
      Math.round(a.optDouble("gs", 0) * 1.852),
      a.optString("r"),
      ra
    );
    w[1] = near(ecart) + " " + w[1];
    channels(this);
    Notification.Builder b = builder(this, canal(this, ra))
      .setColor(COUL[ra])
      .setContentTitle(w[0])
      .setContentText(w[1])
      .setSubText(w[2])
      .setAutoCancel(true)
      .setShowWhen(true)
      .setContentIntent(open(this, "vu:" + hex, 100 + (hex.hashCode() & 0xfff)));
    if (pic != null) b.setLargeIcon(pic).setStyle(
      new Notification.BigPictureStyle()
        .bigPicture(pic)
        .bigLargeIcon((Bitmap) null)
        .setBigContentTitle(w[0])
        .setSummaryText(w[1] + " " + credit)
    );
    else b.setStyle(new Notification.BigTextStyle().bigText(w[1]));
    try {
      b.getClass().getMethod("setTimeoutAfter", long.class).invoke(b, 7200000L);
    } catch (Exception e) {
      /* ignoré */
    }
    bouton(this, b, 1000 + (hex.hashCode() & 0xfff));
    ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(
      1000 + (hex.hashCode() & 0xfff),
      b.build()
    );
  }
}
