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
      p.matches("(x3d|espace|vignettes|modeles/[a-z0-9]{3,5}(/tex|/liv)?)/[A-Za-z0-9_.-]{1,60}\\.(glb|webp)") &&
      !p.contains("..")
    );
  }

  static File dir(Context c) {
    File d = new File(c.getFilesDir(), "live");
    d.mkdirs();
    return d;
  }

  private static byte[] fetch(Context c, String path, boolean doh) throws Exception {
    return readEntry(Settings.s(c, "modeles", "") + path, "", doh);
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
      if (h.getContentLength() > MAX) throw new Exception("trop gros");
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
      if (!t.renameTo(f)) throw new Exception("ecriture");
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

  /** Catalogue file, if it was downloaded; otherwise null (the app then uses its own). */
  static synchronized InputStream open(Context c, String path) {
    try {
      if (files == null) {
        String j = catalogue(c);
        files = j.length() > 0 ? new JSONObject(j).getJSONObject("files") : new JSONObject();
      }
      JSONObject o = files.optJSONObject(path);
      return o == null ? null : new FileInputStream(new File(dir(c), o.getString("sha")));
    } catch (Exception e) {
      return null;
    }
  }

  private static final Object ONE = new Object();
  /** Download progress: files received, files to receive, bytes left at the start. */
  static final java.util.concurrent.atomic.AtomicInteger doneFiles = new java.util.concurrent.atomic.AtomicInteger();
  static volatile int totalBytes = 0;
  static volatile long oct = 0;

  static String progress() {
    return "[" + doneFiles.get() + "," + totalBytes + "," + oct + "]";
  }

  /** A dropped connection does not fail everything: three attempts per file. A refusal from GitHub stops at once. */
  private static void take(Context c, String p, String s) throws Exception {
    for (int i = 0; ; i++) try {
      byte[] d = fetch(c, p);
      if (!sha(d).equals(s)) throw new Exception("fichier abime");
      write(new File(dir(c), s), d);
      doneFiles.incrementAndGet();
      return;
    } catch (Api.Http e) {
      if (e.code < 500 || i >= 2) throw e;
      Thread.sleep(1500);
    } catch (InterruptedException e) {
      throw e;
    } catch (Exception e) {
      if (i >= 2) throw e;
      Thread.sleep(1500L * (i + 1));
    }
  }

  /** Everything is downloaded and checked before the new catalogue is activated. Returns "neuf", "ok" or an error. */
  static String sync(final Context c) {
    synchronized (ONE) {
      try {
        byte[] b = fetch(c, "catalogue.json");
        String j = new String(b, "UTF-8");
        if (j.equals(catalogue(c))) return "ok";
        JSONObject f = new JSONObject(j).getJSONObject("files");
        Set<String> used = new HashSet<String>();
        used.add("catalogue.json");
        java.util.LinkedHashMap<String, String> missing = new java.util.LinkedHashMap<String, String>();
        long o = 0;
        Iterator<String> it = f.keys();
        while (it.hasNext()) {
          String p = it.next(),
            s = f.getJSONObject(p).getString("sha");
          if (!okPath(p) || !s.matches("[0-9a-f]{64}")) throw new Exception("catalogue");
          used.add(s);
          if (new File(dir(c), s).length() == 0 && missing.put(s, p) == null) o += f.getJSONObject(p).optLong("n");
        }
        doneFiles.set(0);
        oct = o;
        totalBytes = missing.size();
        java.util.concurrent.ExecutorService six = java.util.concurrent.Executors.newFixedThreadPool(6);
        try {
          java.util.List<java.util.concurrent.Future<Object>> L = new java.util.ArrayList<
            java.util.concurrent.Future<Object>
          >();
          for (final java.util.Map.Entry<String, String> m : missing.entrySet())
            L.add(
              six.submit(
                new java.util.concurrent.Callable<Object>() {
                  public Object call() throws Exception {
                    take(c, m.getValue(), m.getKey());
                    return null;
                  }
                }
              )
            );
          for (java.util.concurrent.Future<Object> x : L)
            try {
              x.get();
            } catch (java.util.concurrent.ExecutionException e) {
              if (e.getCause() instanceof Exception) throw (Exception) e.getCause();
              throw e;
            }
        } finally {
          six.shutdownNow();
          six.awaitTermination(40, java.util.concurrent.TimeUnit.SECONDS);
        }
        synchronized (LiveModels.class) {
          write(new File(dir(c), "catalogue.json"), b);
          files = f;
        }
        File[] all = dir(c).listFiles();
        if (all != null) for (File x : all) if (!used.contains(x.getName())) x.delete();
        return "neuf";
      } catch (Api.Http e) {
        return "http-" + e.code;
      } catch (Exception e) {
        android.util.Log.w("Zenith", "modeles", e);
        return "reseau";
      } finally {
        totalBytes = 0;
      }
    }
  }
}
