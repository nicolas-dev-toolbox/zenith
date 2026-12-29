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

/** Watches the sky in the background (foreground service, discreet permanent notification). */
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

  private static boolean allowed(Context c, String p) {
    return c.checkSelfPermission("android.permission." + p) == android.content.pm.PackageManager.PERMISSION_GRANTED;
  }

  /** Position allowed even when the app is closed ("Always"). */
  static boolean backdrop(Context c) {
    return android.os.Build.VERSION.SDK_INT < 29 || allowed(c, "ACCESS_BACKGROUND_LOCATION");
  }

  /** Android 14 and later close the app if the watch starts without a right to the position: it then waits for the next opening. */
  private static boolean possible34(Context c) {
    return (
      android.os.Build.VERSION.SDK_INT < 34 ||
      ((allowed(c, "ACCESS_FINE_LOCATION") || allowed(c, "ACCESS_COARSE_LOCATION")) && (MainActivity.visible || backdrop(c)))
    );
  }

  /** Restarts the watch from an alarm or a button. Without "Always", we can only talk to a watch already running. */
  private static PendingIntent restartWatch(Context c, int code, Intent i) throws Exception {
    String m = android.os.Build.VERSION.SDK_INT < 34 || backdrop(c) ? "getForegroundService" : "getService";
    return (PendingIntent) PendingIntent.class
      .getMethod(m, Context.class, int.class, Intent.class, int.class)
      .invoke(null, c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** Foreground of type "location"; refused: short stay in the foreground (required by Android), then stop. */
  private boolean toForeground(Notification n) {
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
        /* Ignored. */
      }
      stopSelf();
      return false;
    }
  }

  private void type(Notification n, int t) throws Exception {
    Service.class.getMethod("startForeground", int.class, Notification.class, int.class).invoke(this, 1, n, t);
  }

  /** Starts or stops according to the settings. */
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

  static final int[] COLORS = { 0xFF2B5BD7, 0xFF2B5BD7, 0xFF1C7446, 0xFF1D5BD0, 0xFF7B34CF, 0xFFF5B521, 0xFFC0144F };

  static Notification.Builder builder(Context c, String ch) {
    Notification.Builder b = new Notification.Builder(c);
    try {
      b.getClass().getMethod("setChannelId", String.class).invoke(b, ch);
    } catch (Exception e) {
      /* Ignored. */
    }
    return b.setSmallIcon(R.drawable.ic_notif).setColor(0xFF2B5BD7);
  }

  /** Android page of the "watch in progress" channel alone: turning it off hides the permanent notification, the watch goes on. */
  static Intent hideNotice(Context c) {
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

  /** Discreet: no sound or vibration, only in the drawer. Otherwise the usual channel, or that of rarities. */
  static String channel(Context c, int ra) {
    return Alerts.of(Store.cfg(c)).optInt("style", 0) == 1 ? CH_DI : ra > 2 ? CH_RA : CH_AL;
  }

  /** Button of the notification: nothing more until midnight, without opening the app. */
  private static void button(Context c, Notification.Builder b, int nid) {
    try {
      PendingIntent pi = restartWatch(c, nid, new Intent(c, Watch.class).putExtra("muet", true).putExtra("nid", nid));
      b.addAction(new Notification.Action.Builder(null, Lang.t("Pause jusqu'à demain"), pi).build());
    } catch (Exception e) {
      android.util.Log.w("Zenith", "bouton", e);
    }
  }

  static void alert(Context c, String target, String title, String text, Bitmap pic, int id) {
    channels(c);
    Notification.Builder b = builder(c, channel(c, 0))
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
    watchStats().acquire(30000); // The alarm keeps the processor awake only until here: time for the reading thread to take over.
    Lang.init(this);
    channels(this);
    Quota.ctx = getApplicationContext();
    String saysAloud = Alerts.active(this, Store.cfg(this))
      ? Lang.t("Je note ce qui passe et je te préviens selon tes réglages.")
      : Lang.t("Je compte en silence, sans rien annoncer.");
    Notification.Builder vb = builder(this, CH_ON)
      .setContentTitle(Lang.t("Zénith veille"))
      .setContentText(saysAloud)
      .setStyle(
        new Notification.BigTextStyle().bigText(
          saysAloud +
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
          hideNotice(this),
          PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        )
      ).build()
    );
    if (!toForeground(vb.build())) return START_NOT_STICKY;
    if (!wanted(this)) {
      stopSelf();
      return START_NOT_STICKY;
    }
    if (i != null && i.getBooleanExtra("muet", false)) {
      Store.p(this).edit().putLong("muet", Alerts.midnight()).apply();
      ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(i.getIntExtra("nid", 0));
    }
    boolean wakeTick = i != null && i.getBooleanExtra("tic", false);
    if (!run || !wakeTick) follow();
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

  private synchronized PowerManager.WakeLock watchStats() {
    if (wake == null) {
      wake = ((PowerManager) getSystemService(Context.POWER_SERVICE)).newWakeLock(
        PowerManager.PARTIAL_WAKE_LOCK,
        "zenith:veille"
      );
      wake.setReferenceCounted(false);
    }
    return wake;
  }

  /** Position from cell towers and Wi-Fi (little battery). Without the "Always" permission, Android only gives it if the watch was started from the app. */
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
      /* Ignored. */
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
      /* Ignored. */
    }
    synchronized (lock) {
      lock.notifyAll();
    }
    if (wake != null && wake.isHeld()) wake.release();
    super.onDestroy();
  }

  /** One reading, then the phone really sleeps until the next alarm. If Android delays the alarms too much, stay awake a few hours rather than miss passes. */
  private long dueAt = 0,
    keepAwake = 0;
  private int lateCount = 0;

  private void loop() {
    while (run) {
      long t0 = android.os.SystemClock.elapsedRealtime(),
        pause = 60000;
      watchStats().acquire(120000);
      if (dueAt > 0 && t0 - dueAt > 75000 && !kick) {
        if (++lateCount >= 3) {
          keepAwake = t0 + 3600000L;
          lateCount = 0;
        }
      } else if (dueAt > 0 && lateCount > 0 && t0 - dueAt < 20000) lateCount--;
      alarm(this, 600000); // Safety net: if the reading fails or the watch is killed.
      JSONObject cfg = Store.cfg(this);
      try {
        space(cfg);
        Alerts.summary(this, cfg);
        Updater.watchStats(getApplicationContext(), cfg);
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
      Store.activity(this, System.currentTimeMillis(), android.os.SystemClock.elapsedRealtime() - t0);
      dueAt = android.os.SystemClock.elapsedRealtime() + pause;
      boolean holds =
          dueAt < keepAwake && stayAwake(java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY), pluggedIn()),
        shortText = pause < 25000 || holds;
      if (holds) Store.activity(this, System.currentTimeMillis(), pause, 0); // Counted as awake in Settings > Battery.
      synchronized (lock) {
        if (!kick && run) {
          if (shortText) watchStats().acquire(pause + 30000);
          else {
            alarm(this, pause);
            if (wake.isHeld()) wake.release();
          }
          try {
            do {
              long remaining = dueAt - android.os.SystemClock.elapsedRealtime();
              if (remaining <= 0) break;
              lock.wait(remaining);
            } while (!kick && run);
          } catch (InterruptedException e) {
            return;
          }
        }
        kick = false;
      }
    }
  }

  /** Alarms delayed by Android (deep sleep: one every 9 min at best): keep the phone awake only if it is plugged in, or by day. At night 97 to 98 % of the passes of the day are caught anyway and the morning catch-up completes them; staying awake 4 h drained the battery. */
  static boolean stayAwake(int hourOf, boolean pluggedIn) {
    return pluggedIn || (hourOf >= 7 && hourOf < 23);
  }

  private boolean pluggedIn() {
    try {
      Intent b = registerReceiver(null, new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED));
      return b != null && b.getIntExtra("plugged", 0) != 0;
    } catch (Exception e) {
      return false;
    }
  }

  /** Exact alarm of the next reading, which also restarts the watch if Android killed it. Only one at a time. */
  static void alarm(Context c, long ms) {
    try {
      PendingIntent pi = restartWatch(c, 7, new Intent(c, Watch.class).putExtra("tic", true));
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

  /** Overflights computed by the interface at each opening (5 days): space objects that will pass in the circle. Notify 5 minutes before, once each. */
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
        if (!Alerts.object(this, cfg, p.optString("id"), p.optBoolean("nu"), p.optDouble("d", 0))) continue;
        Alerts.tally(this);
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

  /** Empty record: the service sometimes sends zeros for what it does not know. */
  static boolean withoutSpeed(JSONObject a) {
    return a.optDouble("gs", 0) == 0 && a.optDouble("track", a.optDouble("true_heading", 0)) == 0;
  }

  /** Reading where half of the flying aircraft have neither speed nor type. */
  static boolean isThin(JSONArray L) {
    int n = 0,
      k = 0;
    for (int i = 0; i < L.length(); i++) {
      JSONObject a = L.optJSONObject(i);
      if (a == null || !a.has("lat") || "ground".equals(a.optString("alt_baro"))) continue;
      n++;
      if (withoutSpeed(a) || (a.optString("t").length() == 0 && !a.has("os"))) k++;
    }
    return n > 1 && k * 2 > n;
  }

  /** Completes the records of A with those of B; the position of A is kept. */
  static JSONArray fusion(JSONArray A, JSONArray B) throws Exception {
    Map<String, JSONObject> m = new HashMap<String, JSONObject>();
    for (int i = 0; i < B.length(); i++) m.put(B.getJSONObject(i).optString("hex"), B.getJSONObject(i));
    for (int i = 0; i < A.length(); i++) {
      JSONObject a = A.getJSONObject(i),
        b = m.get(a.optString("hex"));
      if (b == null) continue;
      for (String k : new String[] { "t", "flight", "r" })
        if (a.optString(k).trim().length() == 0 && b.optString(k).trim().length() > 0) a.put(k, b.optString(k));
      if (withoutSpeed(a) && !withoutSpeed(b)) {
        a.put("gs", b.optDouble("gs", 0));
        a.put("track", b.optDouble("track", 0));
      }
    }
    return A;
  }

  /** Aircraft flying in a reading. */
  static int flying(JSONArray L) {
    int n = 0;
    for (int i = 0; i < L.length(); i++) {
      JSONObject a = L.optJSONObject(i);
      if (a != null && a.has("lat") && !"ground".equals(a.optString("alt_baro"))) n++;
    }
    return n;
  }

  /** Aircraft services, by order of preference (same list as in app.js); budgets in Quota. */
  static final String[] U = {
    "https://opendata.adsb.fi/api/v3/lat/%.2f/lon/%.2f/dist/60",
    "https://api.flyitalyadsb.com/v2/lat/%.2f/lon/%.2f/dist/111",
    "https://api.adsb.lol/v2/point/%.2f/%.2f/60",
    "",
    "https://avioadsb.org/v1/point/%.2f/%.2f/60",
  };
  static final int OS = 3;

  /** Last reading made by a service with a tight budget: the watch spaces itself out. */
  static boolean tightBudget() {
    return src > 1 && src < 5;
  }

  static String boundingBox(double lat, double lon, double km, String f) {
    double a = km / 111,
      o = a / Math.cos(Math.toRadians(lat));
    return String.format(Locale.US, f, lat - a, lon - o, lat + a, lon + o);
  }

  static JSONArray queryService(int i, double lat, double lon, double km) throws Exception {
    String u =
      i == OS
        ? boundingBox(lat, lon, km, "https://opensky-network.org/api/states/all?lamin=%.2f&lomin=%.2f&lamax=%.2f&lomax=%.2f")
        : String.format(Locale.US, U[i], lat, lon);
    if (km > Planner.ZONE) u = u.replaceAll("/60$", "/" + (int) Math.ceil(km / 1.852)).replaceAll("/111$", "/" + (int) km);
    Object[] r = MainActivity.visible ? Api.recent(u, 25000) : null;
    double age = r == null ? 0 : (System.currentTimeMillis() - (Long) r[1]) / 1000.0; // The open app has just asked for it: reuse it.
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

  /** OpenSky: arrays in metric units, without the aircraft model (found later from the aircraft address). */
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

  /** Open Glider Network: gliders, balloons and small aircraft missing from the other services. Same rule in app.js. */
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
        boolean engine =
          (g == 2 || g == 3 || g == 5 || g == 8 || g == 9) &&
          f[3].matches("[A-Z0-9]{1,2}-[A-Z0-9]{3,5}") &&
          id.matches("[0-9a-f]{6}");
        if ((g != 1 && !ball && !engine) || (!ball && v < 30) || age > 60) continue;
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
        /* Incomplete line. */
      }
    return L;
  }

  /** SondeHub: weather and amateur balloons, position brought to now. Same rule in app.js. */
  static JSONArray weatherBalloons(JSONObject j, long now, boolean amateur) throws Exception {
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
      if (al + vv * g < 300 || (Math.abs(vv) < 1 && al < 2500)) continue; // Landed.
      String t = v.optString("type").toUpperCase(Locale.US);
      t = amateur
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
      /* Incomplete record. */
    }
    return L;
  }

  private long soundAt = 0;

  /** Every 30 min, 5 min if a balloon is within 150 km. */
  private JSONArray balloons(double lat, double lon, long now) {
    JSONArray L = new JSONArray();
    if (now < soundAt) return L;
    soundAt = now + 1800000;
    for (int h = 0; h < 2; h++) try {
      if (h > 0) Thread.sleep(1600);
      L = union(
        L,
        weatherBalloons(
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
    if (L.length() > 0) soundAt = now + 280000;
    return L;
  }

  /** Adds to A the aircraft only B knows. */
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
    thinAt = 0,
    ctrlAt = 0,
    videAt = 0,
    ognAt = 0;
  private static int turnIndex = 0;

  /** Same rule as in app.js: an empty list is believed only if confirmed (3 services at most), an empty record neither; every 20 minutes another service, each in turn, completes the reading. */
  static JSONArray readSky(double lat, double lon, double km) throws Exception {
    return readSky(lat, lon, km, null);
  }

  /** Suspicious silence (no pass for 45 min): every service is asked and their lists are merged. */
  static JSONArray searchEverywhere(double lat, double lon, double km, JSONArray[] test) throws Exception {
    JSONArray T = null;
    int max = -1;
    Exception err = new Exception("fouille");
    for (int i = 0; i < U.length; i++) try {
      JSONArray L = test == null ? queryService(i, lat, lon, km) : i < test.length ? test[i] : null;
      if (L == null) continue;
      int v = flying(L);
      if (v > max + 1) {
        max = v;
        src = i;
        srcAt = System.currentTimeMillis();
      }
      T = T == null ? L : isThin(T) || isThin(L) ? union(fusion(T, L), L) : union(T, L);
    } catch (Exception e) {
      err = e;
    }
    if (T == null) throw err;
    ctrlAt = System.currentTimeMillis();
    return T;
  }

  /** test: simulated answers, one per source (null = down or budget exhausted). */
  static JSONArray readSky(double lat, double lon, double km, JSONArray[] test) throws Exception {
    long now = System.currentTimeMillis();
    if (src > 0 && now - srcAt > 1800000) src = 0;
    boolean everything = now - thinAt > 600000,
      ctrl = now - ctrlAt > 1200000;
    JSONArray better = null,
      valid = null;
    Exception err = null;
    int n = U.length,
      i0 = src,
      emptyCount = 0,
      d = ctrl ? turnIndex++ % (n - 1) : 0;
    for (int k = 0; k < n; k++) try {
      int i = k == 0 ? i0 : (i0 + 1 + ((k - 1 + d) % (n - 1))) % n;
      JSONArray L = test == null ? queryService(i, lat, lon, km) : i < test.length ? test[i] : null;
      if (L == null) throw new Exception("panne");
      int v = flying(L);
      if (v == 0) {
        emptyCount++;
        if (valid != null || emptyCount > 2 || now - videAt < 900000) break;
        continue;
      }
      if (isThin(L)) {
        better = better == null ? L : fusion(better, L);
        if (valid != null || !everything) break;
        continue;
      }
      if (valid == null) {
        valid = L;
        if (src != i) {
          src = i;
          srcAt = now;
        }
        if (!ctrl || emptyCount > 0) break;
        ctrlAt = now;
        continue;
      }
      if (v > flying(valid) * 1.3 + 2) {
        src = i;
        srcAt = now;
        valid = union(L, valid);
      } else valid = union(valid, L);
      break;
    } catch (Exception e) {
      if (err == null || !(e instanceof Api.Http && ((Api.Http) e).code == Quota.REFUSED)) err = e;
      if (better != null && !everything) break;
    }
    if (valid != null) {
      thinAt = 0;
      return valid;
    }
    if (better != null) {
      thinAt = now;
      return better;
    }
    if (emptyCount > 0) {
      if (emptyCount > 1) videAt = now;
      return new JSONArray();
    }
    throw err;
  }

  /** What was already known of an aircraft completes a record received without type, flight or registration. */
  private static final Map<String, String[]> su = new java.util.concurrent.ConcurrentHashMap<String, String[]>();

  /** Model, flight and registration of the followed aircraft, for the opening of the app. */
  static String knownTypes() {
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

  private void learn(String hex, JSONObject a) throws Exception {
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

  /** Type from the aircraft address (adsbdb); empty if unknown: the app will try again at the opening. */
  private String identify(String hex, JSONObject a) {
    if (!hex.matches("[0-9a-f]{6}")) return "";
    for (int b = 0; b < 2; b++) try {
      // Two databases: adsbdb, then hexdb.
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

  private Rhythm ry;
  private long earlierAt = 0,
    passedAt = 0,
    searchedAt = 0;
  /** Can this model still give a notification? If not, no need to aim at the exact moment of the pass: it is counted afterwards. */
  private final Map<String, Boolean> announced = new HashMap<String, Boolean>();
  private long announcedAt = 0;

  private boolean possible(JSONObject cfg, String type) {
    if (type.length() == 0) return true;
    long t = System.currentTimeMillis();
    if (t - announcedAt > 600000) {
      announced.clear();
      announcedAt = t;
    }
    Boolean b = announced.get(type);
    if (b == null) announced.put(type, (b = Alerts.aircraft(this, cfg, type, Store.fresh(this, type, "")[0], 0)));
    return b;
  }

  /** Memory of the watch on the phone: if Android stops it or the phone restarts, it takes the paths up where they were. */
  private void remember(long now) {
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

  private void recall(long now) {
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
      earlierAt = t;
    } catch (Exception e) {
      /* premier lancement */
    }
  }

  /** Last observation of each aircraft in the zone: {east, north, speed, heading, altitude, time, on the ground, latitude, longitude}. */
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
    java.util.Calendar hereNow = java.util.Calendar.getInstance();
    int h = hereNow.get(java.util.Calendar.HOUR_OF_DAY),
      cr = Rhythm.slot(hereNow);
    String li = Rhythm.placeName(lat, lon);
    if (ry == null || !ry.placeName.equals(li)) ry = Rhythm.load(this, li);
    double cap = ry.cap(cr, hereNow.get(java.util.Calendar.MINUTE)),
      radiusKm = Planner.ZONE;
    if (earlierAt == 0) recall(now);
    if (earlierAt > 0 && now - earlierAt > 400000) radiusKm = Planner.LARGE; // After an interruption: those already gone are still visible further away.
    if (passedAt == 0) passedAt = now;
    boolean silence = now - Math.max(passedAt, searchedAt) > 2700000;
    if (silence) searchedAt = now;
    JSONArray ac = silence ? searchEverywhere(lat, lon, radiusKm, null) : readSky(lat, lon, radiusKm);
    next = 120000;
    if (ac == null) return;
    if (h > 7 && h < 21 && now - ognAt > 170000) {
      ognAt = now;
      try {
        ac = union(
          ac,
          ogn(
            new String(
              Api.get(boundingBox(lat, lon, 45, "https://live.glidernet.org/lxml.php?a=0&c=%.2f&e=%.2f&b=%.2f&d=%.2f")),
              "UTF-8"
            )
          )
        );
      } catch (Exception e) {
        android.util.Log.w("Zenith", "planeurs", e);
      }
    }
    ac = union(ac, balloons(lat, lon, now));
    double elapsed = earlierAt > 0 ? (now - earlierAt) / 1000.0 : 0;
    earlierAt = now;
    int appeared = 0;
    boolean announces = cfg.optBoolean("alerts", false) && Alerts.active(this, cfg) && !MainActivity.visible;
    java.util.List<double[]> zone = new java.util.ArrayList<double[]>();
    java.util.Set<String> seenSet = new java.util.HashSet<String>();
    for (int i = 0; i < ac.length(); i++) {
      JSONObject a = ac.getJSONObject(i);
      if (!a.has("lat") || !a.has("lon") || a.optDouble("seen_pos", 0) > 45) continue;
      if (a.optString("t").matches("GND|TWR|SERV|EMER")) continue; // Airport vehicles and beacons.
      if (withoutSpeed(a)) {
        a.remove("gs");
        a.remove("track");
        a.remove("true_heading");
      } // Zeros are not a measurement.
      boolean landed = "ground".equals(a.optString("alt_baro"));
      String hex = a.optString("hex");
      double[] p = prev.get(hex);
      learn(hex, a);
      String type = a.optString("t"),
        call = Names.flight(a.optString("flight").trim(), a.optString("r"));
      double alt = landed ? 0 : a.optDouble("alt_geom", a.optDouble("alt_baro", 0)) * 0.3048,
        la = a.getDouble("lat"),
        lo = a.getDouble("lon");
      double[] en = Store.toKm(lat, lon, la, lo);
      long vu = now - (long) (1000 * a.optDouble("seen_pos", 0));
      double[] pe = p == null ? null : Store.toKm(lat, lon, p[7], p[8]);
      if (p != null) {
        p[0] = pe[0];
        p[1] = pe[1];
      } // l'utilisateur a pu bouger
      double[] vc = Planner.speedAndTrack(
        p,
        en[0],
        en[1],
        vu,
        a.optDouble("gs", -1),
        a.optDouble("track", a.optDouble("true_heading", -1))
      );
      double gs = vc[0],
        tr = vc[1];
      boolean blurred = vc[2] > 0;
      if (!blurred) {
        a.put("gs", gs);
        a.put("track", tr);
      }
      if (!landed && type.length() > 0 && !Names.possible(this, type, blurred ? 0 : gs, alt)) {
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
        landed ? 1 : 0,
        la,
        lo,
        vc[2],
        announces && !landed && possible(cfg, type) ? 1 : 0,
        seen.containsKey(hex) && now - seen.get(hex) < 3600000 ? 1 : 0,
      };
      prev.put(hex, o);
      boolean sonde = hex.startsWith("so-");
      if (!sonde) zone.add(o);
      seenSet.add(hex);
      double d = Math.hypot(en[0], en[1]);
      if (landed) continue;
      if (d < 60) Store.add(hex, la, lo, alt, now);
      /* Since the previous reading: did it cross the circle, and how far away? The position may have moved, compute again. */
      long quand = now;
      double seg = d,
        highestAlt = alt,
        radius = Store.reachKm(alt);
      boolean inside = d <= radius;
      if (p != null && o[5] > p[5] && o[5] - p[5] < (alt > 5000 && p[4] > 5000 ? 1500000 : 480000)) {
        double[] c = Planner.closest(p, o);
        if (c[0] < seg) {
          seg = c[0];
          if (!inside) {
            quand = (long) c[1];
            highestAlt = c[2];
            radius = Store.reachKm(highestAlt);
          }
        }
      }
      if (p == null && elapsed > 0) {
        if (alt < 5000 && d < 60 && !sonde) appeared++;
        double[] c = blurred || inside ? null : Planner.earlier(o, elapsed);
        if (c != null && c[0] < radius) {
          seg = c[0];
          quand = (long) c[1];
          highestAlt = c[2];
        }
      } // Took off between two readings, or passed during an interruption.
      if (seg > radius) continue;
      double fwd = inside && !blurred ? Store.closestApproach(en[0], en[1], gs, tr) : seg;
      Long s = seen.get(hex);
      seen.put(hex, now);
      o[Planner.COUNTED] = 1;
      passedAt = now;
      if (s != null && now - s < 3600000) {
        Store.closer(this, hex, seg, fwd);
        continue;
      }
      alt = highestAlt;
      if (type.length() == 0) {
        type = identify(hex, a);
        if (!Names.possible(this, type, blurred ? 0 : gs, alt)) {
          type = "";
          a.remove("t");
        }
        learn(hex, a);
      }
      boolean[] fresh = Store.fresh(this, type, Names.sure(this, type, call));
      Store.caught(hex, type, call, a.optString("r"), alt, quand, Math.min(seg, fwd));
      boolean nu = fresh[0];
      double km = Math.min(seg, fwd);
      Alerts.record(this, Names.type(this, type), nu, Names.rare(this, type, ""));
      if (MainActivity.visible || now - quand > 300000 || !Alerts.aircraft(this, cfg, type, nu, km)) continue; // Counted, without disturbing.
      Alerts.tally(this);
      tell(a, type, call, alt, fresh, Math.min(seg, fwd));
    }
    if (seen.size() > 600) {
      java.util.Iterator<Long> it = seen.values().iterator();
      while (it.hasNext()) if (now - it.next() > 3600000) it.remove();
    }
    Store.trim(now);
    Store.keep(this, now);
    Store.scanned(this, now);
    /* Interruption (network, services, phone): those that were arriving and are no longer seen passed in the meantime, extend their route. */
    if (elapsed > 300) for (Map.Entry<String, double[]> e : prev.entrySet()) {
      String hex = e.getKey();
      double[] p = e.getValue();
      if (seenSet.contains(hex) || p[6] > 0 || hex.startsWith("so-")) continue;
      double[] q = Store.toKm(lat, lon, p[7], p[8]);
      p[0] = q[0];
      p[1] = q[1];
      double[] c = Planner.after(p, (now - p[5]) / 1000);
      Long s = seen.get(hex);
      String[] v = su.get(hex);
      if (c == null || c[0] > Store.RADIUS || (s != null && now - s < 3600000) || v == null) continue;
      seen.put(hex, now);
      p[6] = 1;
      Store.caught(hex, v[0], v[1], v[2], c[2], (long) c[1], c[0]);
    }
    for (java.util.Iterator<double[]> it = prev.values().iterator(); it.hasNext(); ) if (
      now - it.next()[5] > 1500000
    ) it.remove();
    remember(now);
    if (elapsed > 0 && elapsed < 480) {
      ry.note(cr, elapsed, appeared);
      ry.keepIt(this);
    }
    next = (long) (1000 * Planner.next(zone, Store.RADIUS, Planner.ZONE, cap, tightBudget() ? 120 : 90));
  }

  /** Announced distance: on the ground, between its path and the point right above the user. */
  static String near(double km) {
    long m = Math.round(km * 1000);
    m = m < 1000 ? Math.round(m / 10.0) * 10 : Math.round(m / 50.0) * 50;
    return m < 150 ? Lang.t("Pile au-dessus de toi.") : Lang.f("Passe {0} m à côté de toi.", Lang.nb(m));
  }

  /** Title and text: what is new first, then who, what, where. */
  static String[] words(String type, String carrier, boolean[] fresh, String route, long alt, long kmh, String reg) {
    return words(type, carrier, fresh, route, alt, kmh, reg, 0);
  }

  static String[] words(
    String type,
    String carrier,
    boolean[] fresh,
    String route,
    long alt,
    long kmh,
    String reg,
    int rare
  ) {
    String who = carrier.length() > 0 ? type + ", " + carrier : type;
    String title = fresh[0] ? Lang.t("Nouveau !") + " " + who : who;
    if (rare > 2) title =
      Lang.t(Names.LEVELS[rare]) +
      (Lang.code.equals("fr") ? " ! " : "! ") +
      (fresh[0] ? Lang.t("Nouveau :") + " " + who : who);
    String line =
      (route.length() > 0 ? route + ". " : "") +
      Lang.f("À {0} m", Lang.nb(alt)) +
      (kmh > 0 ? ", " + kmh + " km/h" : "") +
      (carrier.length() == 0 && reg.length() > 0 ? ", " + reg : "") +
      ".";
    return new String[] { title, line, fresh[0] ? Lang.t("Ajouté à ta collection") : Lang.t("Au-dessus de toi") };
  }

  private void tell(JSONObject a, String code, String call, double altM, boolean[] fresh, double gap) {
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
      /* No photo. */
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
    w[1] = near(gap) + " " + w[1];
    channels(this);
    Notification.Builder b = builder(this, channel(this, ra))
      .setColor(COLORS[ra])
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
      /* Ignored. */
    }
    button(this, b, 1000 + (hex.hashCode() & 0xfff));
    ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(
      1000 + (hex.hashCode() & 0xfff),
      b.build()
    );
  }
}
