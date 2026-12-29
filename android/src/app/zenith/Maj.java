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
public class Maj extends BroadcastReceiver {

  static final String BASE = "https://github.com/nicolas-dev-toolbox/zenith/releases/download/";
  static volatile int pct = -1; // -1: no download in progress
  static volatile String faute = ""; // '', reseau, fichier, refus
  static volatile MainActivity ecran;

  static File fichier(Context c) {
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
  private static long vuT;
  private static String vu = "";

  static synchronized String prete(Context c) {
    File f = fichier(c);
    if (f.length() == 0) return "";
    if (f.lastModified() == vuT) return vu; // The check reads the whole file again: once is enough.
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
    vuT = f.lastModified();
    vu = n.versionName;
    return vu;
  }

  static boolean droit(Context c) {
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

  static String etat(Context c) {
    return (
      "{\"v\":\"" +
      version(c) +
      "\",\"pret\":\"" +
      (pct < 0 ? prete(c) : "") +
      "\",\"droit\":" +
      droit(c) +
      ",\"wifi\":" +
      wifi(c) +
      ",\"pct\":" +
      pct +
      ",\"faute\":\"" +
      faute +
      "\"}"
    );
  }

  static final String API = "https://api.github.com/repos/nicolas-dev-toolbox/zenith/releases/latest",
    CH = "maj";
  private static volatile boolean occupe = false;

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
  static String[] lis(org.json.JSONObject j) {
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

  /** A version is announced only once, then every three days until it is installed; never at night. */
  static boolean dire(String v, String deja, long quand, long now, int heure) {
    return heure >= 9 && heure < 21 && (!v.equals(deja) || now - quand > 3 * 86400000L);
  }

  /** Called by the background watch: every quarter of an hour, looks for something new, installs it if allowed, otherwise notifies. */
  static void veille(final Context c, final org.json.JSONObject cfg) {
    final android.content.SharedPreferences p = Store.p(c);
    final long now = System.currentTimeMillis();
    if (occupe || Math.abs(now - p.getLong("majT", 0)) < 900000L) return;
    occupe = true;
    p.edit().putLong("majT", now).apply();
    new Thread(
      new Runnable() {
        public void run() {
          android.os.PowerManager.WakeLock w = (
            (android.os.PowerManager) c.getSystemService(Context.POWER_SERVICE)
          ).newWakeLock(1, "zenith:maj");
          try {
            w.acquire(300000);
            String[] r = lis(new org.json.JSONObject(new String(Api.get(API), "UTF-8")));
            if (r == null || !plus(r[0], version(c))) return;
            boolean auto = cfg.optBoolean("majAuto", true);
            if (auto && wifi(c) && !r[0].equals(prete(c))) telecharge(c, "v" + r[0], r[1]);
            if (
              auto &&
              Build.VERSION.SDK_INT >= 31 &&
              droit(c) &&
              !MainActivity.visible &&
              r[0].equals(prete(c)) &&
              !r[0].equals(p.getString("majEssai", ""))
            ) {
              p.edit().putString("majEssai", r[0]).commit();
              installe(c);
              Thread.sleep(45000);
            } // If it succeeds, the app stops here.
            annonce(c, r[0]);
          } catch (Exception e) {
            p.edit()
              .putLong("majT", now - 600000L)
              .apply(); /* No network: another attempt in 5 min. */
          } finally {
            occupe = false;
            if (w.isHeld()) w.release();
          }
        }
      }
    ).start();
  }

  private static void canal(Context c) {
    try {
      Class<?> k = Class.forName("android.app.NotificationChannel");
      Object n = c.getSystemService(Context.NOTIFICATION_SERVICE);
      n.getClass()
        .getMethod("createNotificationChannel", k)
        .invoke(
          n,
          k.getConstructor(String.class, CharSequence.class, int.class).newInstance(CH, Lang.t("Mises à jour"), 3)
        );
    } catch (Exception e) {
      /* Android 7 and earlier. */
    }
  }

  private static boolean permis(Context c) {
    return Store.cfg(c).optBoolean("majNotif", true) && !Notif.muet(c);
  }

  static void annonce(Context c, String v) {
    android.content.SharedPreferences p = Store.p(c);
    long now = System.currentTimeMillis();
    if (
      MainActivity.visible ||
      !permis(c) ||
      !dire(
        v,
        p.getString("majDit", ""),
        p.getLong("majDitT", 0),
        now,
        java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)
      )
    ) return;
    p.edit().putString("majDit", v).putLong("majDitT", now).apply();
    canal(c);
    montre(c, CH, Lang.f("Zénith {0} est disponible", v), Lang.t("Touche pour l'installer, tes cartes restent"), "maj");
  }

  /** After an update: the announcement is removed and replaced, silently, by the installed number. */
  static void faite(Context c) {
    android.app.NotificationManager n = (android.app.NotificationManager) c.getSystemService(
      Context.NOTIFICATION_SERVICE
    );
    n.cancel(8);
    if (!permis(c)) return;
    Watch.channels(c);
    montre(c, Watch.CH_DI, Lang.f("Zénith {0} est installée", version(c)), Lang.t("Touche pour l'ouvrir"), "");
  }

  private static void montre(Context c, String ch, String t, String s, String cible) {
    ((android.app.NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(
      8,
      Watch.builder(c, ch)
        .setContentTitle(t)
        .setContentText(s)
        .setAutoCancel(true)
        .setShowWhen(true)
        .setContentIntent(Watch.open(c, cible, 98))
        .build()
    );
  }

  static HttpURLConnection ouvre(String u) throws Exception {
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
  static void telecharge(Context c, String tag, String sha) {
    synchronized (Maj.class) {
      if (pct >= 0) return;
      pct = 0;
    }
    faute = "";
    File f = fichier(c),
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
        ) throw new Exception("source refusée");
        h = ouvre(u);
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
        tot = h.getContentLength();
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
            int q = tot > 0 ? (int) ((n * 100) / tot) : 0;
            if (q != pct) {
              pct = q;
              dit();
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
        faute = "fichier";
        throw new Exception("empreinte");
      }
      f.delete();
      if (!t.renameTo(f) || prete(c).length() == 0) {
        faute = "fichier";
        throw new Exception("contrôle");
      }
    } catch (Exception e) {
      if (faute.length() == 0) faute = "reseau";
      android.util.Log.w("Zenith", "mise à jour : " + e.getMessage());
    } finally {
      t.delete();
      pct = -1;
      dit();
    }
  }

  static void dit() {
    MainActivity m = ecran;
    if (m != null) m.js("window.__maj&&window.__maj()");
  }

  /** App left for 20 s: a version that is ready installs itself, if allowed and possible without a question (Android 12). */
  static void discret(final Context c) {
    if (Build.VERSION.SDK_INT < 31 || fichier(c).length() == 0) return;
    new Thread(
      new Runnable() {
        public void run() {
          try {
            Thread.sleep(20000);
            if (
              !MainActivity.visible &&
              new org.json.JSONObject(Store.p(c).getString("cfg", "{}")).optBoolean("majAuto", true) &&
              droit(c)
            ) installe(c);
          } catch (Exception e) {
            /* Next time the app is left. */
          }
        }
      }
    ).start();
  }

  static void installe(Context c) {
    if (prete(c).length() == 0) return;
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
      File f = fichier(c);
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
            new Intent(c, Maj.class).setAction("app.zenith.MAJ"),
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 1 << 25 : 0)
          ).getIntentSender()
        );
      } finally {
        s.close();
      }
    } catch (Exception e) {
      faute = "refus";
      android.util.Log.w("Zenith", "installation", e);
      dit();
    }
  }

  /** Answer from Android. Confirmation requested: shown only if the app is on screen, otherwise it waits for the button. */
  @Override
  public void onReceive(Context c, Intent i) {
    int k = i.getIntExtra(PackageInstaller.EXTRA_STATUS, 99);
    if (k == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      Intent q = (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT);
      MainActivity m = ecran;
      if (q != null && MainActivity.visible && m != null) try {
        m.startActivity(q);
      } catch (Exception e) {
        faute = "refus";
      }
      else try {
        c.getPackageManager().getPackageInstaller().abandonSession(i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, 0));
      } catch (Exception e) {
        /* Already closed. */
      }
      if (!MainActivity.visible) {
        String v = prete(c);
        if (v.length() > 0) {
          Lang.init(c);
          annonce(c, v);
        }
      }
    } else if (k != PackageInstaller.STATUS_SUCCESS && k != PackageInstaller.STATUS_FAILURE_ABORTED) {
      faute = "refus";
      android.util.Log.w("Zenith", "installation : " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
    }
    dit();
  }
}
