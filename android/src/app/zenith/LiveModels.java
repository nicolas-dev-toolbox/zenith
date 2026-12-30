package app.zenith;

import android.content.Context;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;
import org.json.JSONObject;

/** 3D models added without reinstalling: public repository (Config), read without a key. */
class LiveModels {

  static final int MAX = 40 << 20;
  private static JSONObject files;

  static boolean okPath(String p) {
    return (
      p.matches("(x3d|space|thumbnails|airliners/[a-z0-9]{3,5}(/tex|/liv)?)/[A-Za-z0-9_.-]{1,60}\\.(glb|webp)") &&
      !p.contains("..")
    );
  }

  static File dir(Context c) {
    File d = new File(c.getFilesDir(), "live");
    d.mkdirs();
    return d;
  }

  private static byte[] fetch(Context c, String path, boolean doh) throws Exception {
    return readEntry(Settings.s(c, "models", "") + path, "", doh);
  }

  private static byte[] readEntry(String url, String key, boolean doh) throws Exception {
    HttpURLConnection h = Net.open(url, doh);
    try {
      h.setInstanceFollowRedirects(false);
      h.setConnectTimeout(9000);
      h.setReadTimeout(30000);
      h.setRequestProperty("User-Agent", Api.UA);
      if (key.length() > 0) {
        h.setRequestProperty("Accept", "application/vnd.github.raw+json");
        h.setRequestProperty("Authorization", "Bearer " + key);
      }
      int code = h.getResponseCode();
      if (code != 200) throw new Api.Http(code);
      if (h.getContentLength() > MAX) throw new Exception("too large");
      return Api.read(h.getInputStream());
    } finally {
      h.disconnect();
    }
  }

  private static byte[] fetch(Context c, String path) throws Exception {
    try {
      return fetch(c, path, false);
    } catch (java.net.UnknownHostException e) {
      return fetch(c, path, true);
    }
  }

  static String sha(byte[] b) throws Exception {
    StringBuilder s = new StringBuilder();
    for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x));
    return s.toString();
  }

  private static void write(File f, byte[] b) throws Exception {
    File t = File.createTempFile("live", null, f.getParentFile());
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
  }

  static synchronized String catalogue(Context c) {
    try {
      File f = new File(dir(c), "catalogue.json");
      return f.exists() ? new String(Api.read(new FileInputStream(f)), "UTF-8") : "";
    } catch (Exception e) {
      return "";
    }
  }

  /** Fingerprint of a file of the catalogue, or null when the catalogue does not have it. */
  private static synchronized String fingerprint(Context c, String path) throws Exception {
    if (files == null) {
      String j = catalogue(c);
      files = j.length() > 0 ? new JSONObject(j).getJSONObject("files") : new JSONObject();
    }
    JSONObject o = files.optJSONObject(path);
    return o == null ? null : o.getString("sha");
  }

  /** File of the catalogue: from the phone, or downloaded the first time it is shown, then kept. null when the catalogue does not have it. */
  static InputStream open(final Context c, final String path) {
    try {
      final String sha = fingerprint(c, path);
      if (sha == null) return null;
      final File f = new File(dir(c), sha);
      if (f.length() > 0) return new FileInputStream(f);
      return new Later() {
        InputStream load() throws Exception {
          synchronized (("zenith " + sha).intern()) {
            if (f.length() == 0) take(c, path, sha);
          }
          return new FileInputStream(f);
        }
      };
    } catch (Exception e) {
      return null;
    }
  }

  private static final Object ONE = new Object();
  /** A dropped connection does not fail at once: a second attempt. A refusal from GitHub stops there. */
  private static void take(Context c, String path, String sha) throws Exception {
    for (int i = 0; ; i++) try {
      byte[] d = fetch(c, path);
      if (!sha(d).equals(sha)) throw new Exception("damaged file");
      write(new File(dir(c), sha), d);
      return;
    } catch (Api.Http e) {
      throw e;
    } catch (Exception e) {
      if (i > 0) throw e;
      Thread.sleep(700);
    }
  }

  /** Only the list is downloaded: each file comes when it is shown for the first time. Files that left the catalogue are removed. Returns "new", "ok" or an error. */
  static String sync(Context c) {
    synchronized (ONE) {
      try {
        byte[] b = fetch(c, "catalogue.json");
        String j = new String(b, "UTF-8");
        if (j.equals(catalogue(c))) return "ok";
        JSONObject f = new JSONObject(j).getJSONObject("files");
        Set<String> used = new HashSet<String>();
        used.add("catalogue.json");
        Iterator<String> it = f.keys();
        while (it.hasNext()) {
          String p = it.next(),
            s = f.getJSONObject(p).getString("sha");
          if (!okPath(p) || !s.matches("[0-9a-f]{64}")) throw new Exception("catalogue");
          used.add(s);
        }
        synchronized (LiveModels.class) {
          write(new File(dir(c), "catalogue.json"), b);
          files = f;
        }
        File[] all = dir(c).listFiles();
        if (all != null) for (File x : all) if (!used.contains(x.getName())) x.delete();
        return "new";
      } catch (Api.Http e) {
        return "http-" + e.code;
      } catch (Exception e) {
        android.util.Log.w("Zenith", "models", e);
        return "network";
      }
    }
  }
}
