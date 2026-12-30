package app.zenith;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.List;

/** HTTPS reading limited to known sources, with a DNS-over-HTTPS fallback (Net). */
class Api {

  static final String UA = "Zenith/1 (Android; +https://github.com/nicolas-dev-toolbox/zenith)";
  static final List<String> HOSTS = Arrays.asList(
    "hexdb.io",
    "db.satnogs.org",
    "api.adsb.lol",
    "adsb.lol",
    "opendata.adsb.fi",
    "api.flyitalyadsb.com",
    "opensky-network.org",
    "avioadsb.org",
    "live.glidernet.org",
    "api.v2.sondehub.org",
    "api.adsbdb.com",
    "api.planespotters.net",
    "vrs-standing-data.adsb.lol",
    "en.wikipedia.org",
    "commons.wikimedia.org",
    "celestrak.org",
    "api.open-meteo.com",
    "raw.githubusercontent.com",
    "api.github.com"
  );

  static class Http extends Exception {

    final int code;

    Http(int c) {
      super("HTTP " + c);
      code = c;
    }
  }

  static byte[] read(InputStream in) throws Exception {
    try {
      ByteArrayOutputStream o = new ByteArrayOutputStream();
      byte[] b = new byte[16384];
      int n;
      while ((n = in.read(b)) > 0) o.write(b, 0, n);
      return o.toByteArray();
    } finally {
      in.close();
    }
  }

  /** Position readings: first in line, short timeouts. */
  static boolean radar(String u) {
    try {
      return Quota.S.containsKey(new URL(u).getHost());
    } catch (Exception e) {
      return false;
    }
  }

  static byte[] once(String url, boolean doh) throws Exception {
    HttpURLConnection h = Net.open(url, doh);
    try {
      boolean r = radar(url);
      h.setConnectTimeout(r ? 5000 : 9000);
      h.setReadTimeout(r ? 8000 : 14000);
      h.setRequestProperty("User-Agent", UA);
      h.setRequestProperty("Accept", "*/*");
      String s = new URL(url).getHost();
      if (KEY.equals(s)) h.setRequestProperty("X-Api-Key", secretKey());
      int c = h.getResponseCode();
      if (r) {
        String a = h.getHeaderField("Retry-After");
        if (a == null) a = h.getHeaderField("X-Rate-Limit-Retry-After-Seconds");
        long w = 0;
        try {
          w = a == null ? 0 : Long.parseLong(a.trim());
        } catch (NumberFormatException e) {
          /* A date: default wait. */
        }
        Quota.record(s, c, w, System.currentTimeMillis());
      }
      if (c != 200) throw new Http(c);
      return read(h.getInputStream());
    } finally {
      h.disconnect();
    }
  }

  /** Service that asks for a free key: pasted in the settings, never given back to the page. */
  static final String KEY = "api.flyitalyadsb.com";

  static String secretKey() {
    return Quota.ctx == null ? "" : Vault.readKey(Quota.ctx, "fiKey");
  }

  /** Last reading of each service, shared by the app and the background watch: one request serves both. */
  private static class Rec {

    double a, b;
    long t;
    byte[] o;
  }

  private static final java.util.Map<String, Rec> REC = new java.util.concurrent.ConcurrentHashMap<String, Rec>();
  private static final java.util.regex.Pattern NB = java.util.regex.Pattern.compile("-?\\d+\\.\\d\\d");

  private static double[] placeName(String u) {
    java.util.regex.Matcher m = NB.matcher(u);
    double[] d = new double[2];
    for (int i = 0; i < 2; i++) {
      if (!m.find()) return null;
      d[i] = Double.parseDouble(m.group());
    }
    return d;
  }

  private static String keyFor(String u) throws Exception {
    URL x = new URL(u);
    return x.getHost() + (x.getHost().endsWith("sondehub.org") ? x.getPath() : "");
  }

  /** Reading less than "age" ms old at the same place (within 3 km): {content, time}, otherwise null. */
  static Object[] recent(String u, long age) throws Exception {
    Rec r = REC.get(keyFor(u));
    double[] d = placeName(u);
    return r == null ||
      d == null ||
      System.currentTimeMillis() - r.t > age ||
      Math.abs(d[0] - r.a) > .03 ||
      Math.abs(d[1] - r.b) > .03
      ? null
      : new Object[] { r.o, r.t };
  }

  private static byte[] readSky(String u, String h) throws Exception {
    Object[] x = recent(u, 4000);
    if (x != null) return (byte[]) x[0];
    if ((KEY.equals(h) && secretKey().length() == 0) || !Quota.take(h, System.currentTimeMillis())) throw new Http(
      Quota.REFUSED
    );
    byte[] o;
    try {
      o = once(u, false);
    } catch (java.net.UnknownHostException e) {
      o = once(u, true);
    }
    double[] d = placeName(u);
    if (d != null) {
      Rec r = new Rec();
      r.a = d[0];
      r.b = d[1];
      r.t = System.currentTimeMillis();
      r.o = o;
      REC.put(keyFor(u), r);
    }
    return o;
  }

  static byte[] get(String url) throws Exception {
    URL u = new URL(url);
    if (!"https".equals(u.getProtocol()) || !HOSTS.contains(u.getHost())) throw new Exception("source refused");
    if (radar(url)) return readSky(url, u.getHost());
    try {
      return once(url, false);
    } catch (java.net.UnknownHostException e) {
      return once(url, true);
    }
  }

  /** 3D models and liveries: downloaded the first time they are shown (pinned version), then kept on the phone. */
  static final String MODELS =
    "https://raw.githubusercontent.com/Angel-Informatico/atlaspop-models/a5e5d0cc6366d2e37c8bde62bd38609acaff190c/";

  static boolean modelPath(String p) {
    return p.matches("[a-z0-9]{3,5}/(model\\.glb|(tex|liv)/[A-Za-z0-9 _.+-]{1,60}\\.webp)") && !p.contains("..");
  }

  static InputStream model(Context c, final String p) throws Exception {
    if (!modelPath(p)) throw new Exception("model");
    final File folder = new File(c.getFilesDir(), "airliners"),
      former = new File(c.getFilesDir(), "modeles"); // Name of the folder before 1.38.
    if (former.exists() && !folder.exists()) former.renameTo(folder);
    return new Later() {
      InputStream load() throws Exception {
        synchronized (p.intern()) {
          return new FileInputStream(keep(folder, p.replace('/', '_'), MODELS + p.replace(" ", "%20")));
        }
      }
    };
  }

  static File keep(File dir, String name, String url) throws Exception {
    File f = new File(dir, name);
    if (f.length() > 0) return f;
    dir.mkdirs();
    byte[] b = get(url);
    File t = File.createTempFile("model", null, dir);
    try {
      FileOutputStream o = new FileOutputStream(t);
      try {
        o.write(b);
      } finally {
        o.close();
      }
      if (!t.renameTo(f)) throw new Exception("write");
    } finally {
      t.delete();
    }
    return f;
  }
}
