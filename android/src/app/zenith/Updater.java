package app.zenith;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;

/**
 * Update from the "Releases" page of the public repository, the only accepted source.
 * The file is kept only if its fingerprint is the one published by GitHub, and if it carries the same name, the same signature and a higher number.
 * Android 12 and later: an app that updates itself can do so without a question. Before that, or if it decides so, Android asks for confirmation.
 */
public class Updater extends BroadcastReceiver {

  static final String BASE = "https://github.com/nicolas-dev-toolbox/zenith/releases/download/";
  static volatile int pct = -1; // -1: no download in progress
  static volatile String fault = ""; // '', network, file, refused
  static volatile MainActivity screen;

  static File document(Context c) {
    return new File(c.getCacheDir(), "maj.apk");
  }

  static PackageInfo info(Context c) {
    try {
      return c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNATURES);
    } catch (Exception e) {
      return null;
    }
  }

  static String version(Context c) {
    PackageInfo p = info(c);
    return p == null ? "" : p.versionName;
  }

  /** Version downloaded and checked, ready to install; '' otherwise. */
  private static long seenTime;
  private static String vu = "";

  static synchronized String ready(Context c) {
    File f = document(c);
    if (f.length() == 0) return "";
    if (f.lastModified() == seenTime) return vu; // The check reads the whole file again: once is enough.
    PackageInfo n = c.getPackageManager().getPackageArchiveInfo(f.getPath(), PackageManager.GET_SIGNATURES),
      a = info(c);
    boolean ok =
      n != null &&
      a != null &&
      a.packageName.equals(n.packageName) &&
      n.versionCode > a.versionCode &&
      // Some Androids do not read the signature of a file: the installation checks it anyway.
      (n.signatures == null || n.signatures.length == 0 || Arrays.equals(n.signatures, a.signatures));
    if (!ok) {
      f.delete();
      return "";
    }
    seenTime = f.lastModified();
    vu = n.versionName;
    return vu;
  }

  static boolean allowed(Context c) {
    try {
      return (Boolean) PackageManager.class.getMethod("canRequestPackageInstalls").invoke(c.getPackageManager());
    } catch (Exception e) {
      return false;
    }
  }

  static boolean wifi(Context c) {
    try {
      return !((ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE)).isActiveNetworkMetered();
    } catch (Exception e) {
      return false;
    }
  }

  static String status(Context c) {
    return (
      "{\"v\":\"" +
      version(c) +
      "\",\"ready\":\"" +
      (pct < 0 ? ready(c) : "") +
      "\",\"allowed\":" +
      allowed(c) +
      ",\"wifi\":" +
      wifi(c) +
      ",\"pct\":" +
      pct +
      ",\"fault\":\"" +
      fault +
      "\"}"
    );
  }

  static final String API = "https://api.github.com/repos/nicolas-dev-toolbox/zenith/releases/latest",
    CH = "maj";
  private static volatile boolean busy = false;

  static boolean plus(String a, String b) {
    try {
      String[] x = a.split("\\."),
        y = b.split("\\.");
      int p = Integer.parseInt(x[0]) - Integer.parseInt(y[0]);
      return p > 0 || (p == 0 && Integer.parseInt(x[1]) > Integer.parseInt(y[1]));
    } catch (Exception e) {
      return false;
    }
  }

  /** Latest published version: {number, fingerprint}, or null if the Android file is not there yet. Same reading as in the page. */
  static String[] readEntry(org.json.JSONObject j) {
    String t = j.optString("tag_name", "");
    if (!t.matches("v\\d{1,3}\\.\\d{1,3}") || j.optBoolean("draft") || j.optBoolean("prerelease")) return null;
    org.json.JSONArray a = j.optJSONArray("assets");
    for (int i = 0; a != null && i < a.length(); i++) {
      org.json.JSONObject x = a.optJSONObject(i);
      String d = x == null ? "" : x.optString("digest", "");
      if (
        x != null && "zenith.apk".equals(x.optString("name")) && d.matches("sha256:[0-9a-f]{64}")
      ) return new String[] { t.substring(1), d.substring(7) };
    }
    return null;
  }

  static String[] latest() throws Exception {
    return readEntry(new org.json.JSONObject(new String(Api.get(API), "UTF-8")));
  }

  /** A version is announced only once, then every three days until it is installed; never at night. */
  static boolean say(String v, String deja, long passTime, long now, int hourOf) {
    return hourOf >= 9 && hourOf < 21 && (!v.equals(deja) || now - passTime > 3 * 86400000L);
  }

  /** Called by the background watch: every quarter of an hour, looks for something new, installs it if allowed, otherwise notifies. */
  static void watchStats(final Context c, final org.json.JSONObject cfg) {
    final android.content.SharedPreferences p = Store.p(c);
    final long now = System.currentTimeMillis();
    if (busy || Math.abs(now - p.getLong("majT", 0)) < 900000L) return;
    busy = true;
    p.edit().putLong("majT", now).apply();
    new Thread(
      new Runnable() {
        public void run() {
          android.os.PowerManager.WakeLock w = (
            (android.os.PowerManager) c.getSystemService(Context.POWER_SERVICE)
          ).newWakeLock(1, "zenith:maj");
          try {
            w.acquire(300000);
            String[] r = latest();
            if (r == null || !plus(r[0], version(c))) return;
            boolean auto = cfg.optBoolean("majAuto", true);
            if (auto && wifi(c) && !r[0].equals(ready(c))) download(c, "v" + r[0], r[1]);
            if (
              auto &&
              Build.VERSION.SDK_INT >= 31 &&
              allowed(c) &&
              !MainActivity.visible &&
              r[0].equals(ready(c)) &&
              !r[0].equals(p.getString("majEssai", ""))
            ) {
              p.edit().putString("majEssai", r[0]).commit();
              install(c);
              Thread.sleep(45000);
            } // If it succeeds, the app stops here.
            announces(c, r[0]);
          } catch (Exception e) {
            p.edit()
              .putLong("majT", now - 600000L)
              .apply(); /* No network: another attempt in 5 min. */
          } finally {
            busy = false;
            if (w.isHeld()) w.release();
          }
        }
      }
    ).start();
  }

  private static void channel(Context c) {
    try {
      Class<?> k = Class.forName("android.app.NotificationChannel");
      Object n = c.getSystemService(Context.NOTIFICATION_SERVICE);
      n.getClass()
        .getMethod("createNotificationChannel", k)
        .invoke(
          n,
          k.getConstructor(String.class, CharSequence.class, int.class).newInstance(CH, Lang.t("Updates"), 3)
        );
    } catch (Exception e) {
      /* Android 7 and earlier. */
    }
  }

  private static boolean permis(Context c) {
    return Store.cfg(c).optBoolean("majNotif", true) && !Alerts.mutedUntil(c);
  }

  static void announces(Context c, String v) {
    android.content.SharedPreferences p = Store.p(c);
    long now = System.currentTimeMillis();
    if (
      MainActivity.visible ||
      !permis(c) ||
      !say(
        v,
        p.getString("majDit", ""),
        p.getLong("majDitT", 0),
        now,
        java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)
      )
    ) return;
    p.edit().putString("majDit", v).putLong("majDitT", now).apply();
    channel(c);
    present(c, CH, Lang.f("Zénith {0} is available", v), Lang.t("Tap to install, your cards stay"), "maj");
  }

  /** After an update: the announcement is removed and replaced, silently, by the installed number. */
  static void doneOne(Context c) {
    android.app.NotificationManager n = (android.app.NotificationManager) c.getSystemService(
      Context.NOTIFICATION_SERVICE
    );
    n.cancel(8);
    if (!permis(c)) return;
    Watch.channels(c);
    present(c, Watch.CH_DI, Lang.f("Zénith {0} is installed", version(c)), Lang.t("Tap to open"), "");
  }

  private static void present(Context c, String ch, String t, String s, String targetOf) {
    ((android.app.NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(
      8,
      Watch.builder(c, ch)
        .setContentTitle(t)
        .setContentText(s)
        .setAutoCancel(true)
        .setShowWhen(true)
        .setContentIntent(Watch.open(c, targetOf, 98))
        .build()
    );
  }

  static HttpURLConnection openTarget(String u) throws Exception {
    try {
      HttpURLConnection h = Net.open(u, false);
      h.setInstanceFollowRedirects(false);
      h.setConnectTimeout(12000);
      h.setReadTimeout(30000);
      h.setRequestProperty("User-Agent", Api.UA);
      h.getResponseCode();
      return h;
    } catch (java.net.UnknownHostException e) {
      HttpURLConnection h = Net.open(u, true);
      h.setInstanceFollowRedirects(false);
      h.setConnectTimeout(12000);
      h.setReadTimeout(30000);
      h.setRequestProperty("User-Agent", Api.UA);
      return h;
    }
  }

  /** Tag "v1.08", sha-256 fingerprint in hexadecimal: both given by the GitHub API. */
  static void download(Context c, String tag, String sha) {
    synchronized (Updater.class) {
      if (pct >= 0) return;
      pct = 0;
    }
    fault = "";
    File f = document(c),
      t = new File(c.getCacheDir(), "maj.tmp");
    try {
      if (!tag.matches("v\\d{1,3}\\.\\d{1,3}") || !sha.matches("[0-9a-f]{64}")) throw new Exception("adresse");
      HttpURLConnection h = null;
      String u = BASE + tag + "/zenith.apk";
      for (int i = 0; i < 5; i++) {
        URL x = new URL(u);
        if (
          !"https".equals(x.getProtocol()) ||
          !(x.getHost().equals("github.com") || x.getHost().endsWith(".githubusercontent.com"))
        ) throw new Exception("source refused");
        h = openTarget(u);
        int k = h.getResponseCode();
        if (k == 200) break;
        String l = h.getHeaderField("Location");
        h.disconnect();
        h = null;
        if (k < 300 || k > 399 || l == null) throw new Exception("HTTP " + k);
        u = new URL(x, l).toString();
      }
      if (h == null) throw new Exception("redirections");
      MessageDigest d = MessageDigest.getInstance("SHA-256");
      long n = 0,
        totalBytes = h.getContentLength();
      InputStream in = h.getInputStream();
      try {
        OutputStream o = new FileOutputStream(t);
        try {
          byte[] b = new byte[65536];
          int k;
          while ((k = in.read(b)) > 0) {
            o.write(b, 0, k);
            d.update(b, 0, k);
            n += k;
            if (n > 200000000L) throw new Exception("taille");
            int q = totalBytes > 0 ? (int) ((n * 100) / totalBytes) : 0;
            if (q != pct) {
              pct = q;
              saysAloud();
            }
          }
        } finally {
          o.close();
        }
      } finally {
        in.close();
        h.disconnect();
      }
      StringBuilder s = new StringBuilder();
      for (byte b : d.digest()) s.append(String.format("%02x", b));
      if (!s.toString().equals(sha)) {
        fault = "file";
        throw new Exception("empreinte");
      }
      f.delete();
      if (!t.renameTo(f) || ready(c).length() == 0) {
        fault = "file";
        throw new Exception("contrôle");
      }
    } catch (Exception e) {
      if (fault.length() == 0) fault = "network";
      android.util.Log.w("Zenith", "update: " + e.getMessage());
    } finally {
      t.delete();
      pct = -1;
      saysAloud();
    }
  }

  static void saysAloud() {
    MainActivity m = screen;
    if (m != null) m.js("window.__updated&&window.__updated()");
  }

  /** App left for 20 s: a version that is ready installs itself, if allowed and possible without a question (Android 12). */
  static void whenIdle(final Context c) {
    if (Build.VERSION.SDK_INT < 31 || document(c).length() == 0) return;
    new Thread(
      new Runnable() {
        public void run() {
          try {
            Thread.sleep(20000);
            if (
              !MainActivity.visible &&
              new org.json.JSONObject(Store.p(c).getString("cfg", "{}")).optBoolean("majAuto", true) &&
              allowed(c)
            ) install(c);
          } catch (Exception e) {
            /* Next time the app is left. */
          }
        }
      }
    ).start();
  }

  static void install(Context c) {
    if (ready(c).length() == 0) return;
    try {
      PackageInstaller pi = c.getPackageManager().getPackageInstaller();
      PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(
        PackageInstaller.SessionParams.MODE_FULL_INSTALL
      );
      p.setAppPackageName(c.getPackageName());
      if (Build.VERSION.SDK_INT >= 31) try {
        PackageInstaller.SessionParams.class.getMethod("setRequireUserAction", int.class).invoke(p, 2);
      } catch (Exception e) {
        /* Android demandera */
      }
      int id = pi.createSession(p);
      PackageInstaller.Session s = pi.openSession(id);
      File f = document(c);
      try {
        InputStream in = new FileInputStream(f);
        try {
          OutputStream o = s.openWrite("zenith", 0, f.length());
          try {
            byte[] b = new byte[65536];
            int k;
            while ((k = in.read(b)) > 0) o.write(b, 0, k);
            s.fsync(o);
          } finally {
            o.close();
          }
        } finally {
          in.close();
        }
        s.commit(
          PendingIntent.getBroadcast(
            c,
            id,
            new Intent(c, Updater.class).setAction("app.zenith.MAJ"),
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 1 << 25 : 0)
          ).getIntentSender()
        );
      } finally {
        s.close();
      }
    } catch (Exception e) {
      fault = "refused";
      android.util.Log.w("Zenith", "installation", e);
      saysAloud();
    }
  }

  /** Answer from Android. Confirmation requested: shown only if the app is on screen, otherwise it waits for the button. */
  @Override
  public void onReceive(Context c, Intent i) {
    int k = i.getIntExtra(PackageInstaller.EXTRA_STATUS, 99);
    if (k == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      Intent q = (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT);
      MainActivity m = screen;
      if (q != null && MainActivity.visible && m != null) try {
        m.startActivity(q);
      } catch (Exception e) {
        fault = "refused";
      }
      else try {
        c.getPackageManager().getPackageInstaller().abandonSession(i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, 0));
      } catch (Exception e) {
        /* Already closed. */
      }
      if (!MainActivity.visible) {
        String v = ready(c);
        if (v.length() > 0) {
          Lang.init(c);
          announces(c, v);
        }
      }
    } else if (k != PackageInstaller.STATUS_SUCCESS && k != PackageInstaller.STATUS_FAILURE_ABORTED) {
      fault = "refused";
      android.util.Log.w("Zenith", "installation : " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
    }
    saysAloud();
  }
}
