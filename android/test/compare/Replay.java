package app.zenith;

import android.content.*;
import java.io.*;
import java.util.*;
import org.json.*;

/** Plays the same 500 invented readings through the watch, whatever its code, and writes down everything it does. Used by watch-compare.sh. */
class Replay {

  static long clock = 1797950000000L;

  static long now() {
    return clock;
  }

  static Calendar cal() {
    Calendar c = new GregorianCalendar(TimeZone.getTimeZone("Europe/Paris"));
    c.setTimeInMillis(clock);
    return c;
  }

  static void told(JSONObject a, String type, String call, double alt, boolean[] fresh, double gap) {
    note("TELL " + a.optString("hex") + " " + type + " " + call + " " + alt + " " + Arrays.toString(fresh) + " " + gap);
  }

  static StringBuilder log = new StringBuilder();

  static void note(String s) {
    log.append(s).append('\n');
  }

  static Random random = new Random(42);
  static List<double[]> fleet = new ArrayList<double[]>();
  static List<String[]> ids = new ArrayList<String[]>();
  static JSONArray sky;
  static int mode;
  static JSONObject probes;

  static byte[] get(String u) throws Exception {
    note("GET " + u);
    if (u.contains("adsbdb.com/v0/aircraft") || u.contains("hexdb.io/api/v2")) {
      String h = u.substring(u.lastIndexOf('/') + 1);
      int k = Math.abs(h.hashCode()) % 5;
      if (k == 0) throw new Exception("404");
      String ty = new String[] { "A320", "B738", "EC35", "C172", "A388" }[k];
      return (
        u.contains("adsbdb")
          ? "{\"response\":{\"aircraft\":{\"icao_type\":\"" + ty + "\",\"registration\":\"F-" + h + "\"}}}"
          : "{\"ICAOTypeCode\":\"" + ty + "\",\"Registration\":\"F-" + h + "\"}"
      ).getBytes("UTF-8");
    }
    if (u.contains("sondehub")) return (u.contains("amateur") ? "{}" : probes.toString()).getBytes("UTF-8");
    if (u.contains("glidernet")) return "<markers></markers>".getBytes();
    if (u.contains("opensky")) throw new Exception("403");
    if (mode == 1) throw new Exception("429");
    if (mode == 2) return "{\"ac\":[]}".getBytes();
    if (u.contains("adsb") || u.contains("flyitaly")) return new JSONObject()
      .put("ac", sky)
      .toString()
      .getBytes("UTF-8");
    throw new Exception("404");
  }

  static class Prefs implements SharedPreferences {

    TreeMap<String, Object> m = new TreeMap<String, Object>();

    public Map<String, ?> getAll() {
      return m;
    }

    public String getString(String k, String d) {
      return m.containsKey(k) ? (String) m.get(k) : d;
    }

    @SuppressWarnings("unchecked")
    public Set<String> getStringSet(String k, Set<String> d) {
      return m.containsKey(k) ? (Set<String>) m.get(k) : d;
    }

    public int getInt(String k, int d) {
      return m.containsKey(k) ? (Integer) m.get(k) : d;
    }

    public long getLong(String k, long d) {
      return m.containsKey(k) ? (Long) m.get(k) : d;
    }

    public float getFloat(String k, float d) {
      return m.containsKey(k) ? (Float) m.get(k) : d;
    }

    public boolean getBoolean(String k, boolean d) {
      return m.containsKey(k) ? (Boolean) m.get(k) : d;
    }

    public boolean contains(String k) {
      return m.containsKey(k);
    }

    public Editor edit() {
      return new Editor() {
        Editor p(String k, Object v) {
          m.put(k, v);
          return this;
        }

        public Editor putString(String k, String v) {
          return p(k, v);
        }

        public Editor putStringSet(String k, Set<String> v) {
          return p(k, v);
        }

        public Editor putInt(String k, int v) {
          return p(k, v);
        }

        public Editor putLong(String k, long v) {
          return p(k, v);
        }

        public Editor putFloat(String k, float v) {
          return p(k, v);
        }

        public Editor putBoolean(String k, boolean v) {
          return p(k, v);
        }

        public Editor remove(String k) {
          m.remove(k);
          return this;
        }

        public Editor clear() {
          m.clear();
          return this;
        }

        public boolean commit() {
          return true;
        }

        public void apply() {}
      };
    }

    public void registerOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l) {}

    public void unregisterOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l) {}
  }

  static class Assets extends android.content.res.AssetManager {

    public InputStream open(String n) throws IOException {
      return new FileInputStream("build/assets/" + n);
    }
  }

  static class FakeWatch extends Watch {

    Map<String, Prefs> P = new HashMap<String, Prefs>();
    Assets a = new Assets();

    public SharedPreferences getSharedPreferences(String n, int m) {
      if (!P.containsKey(n)) P.put(n, new Prefs());
      return P.get(n);
    }

    public android.content.res.AssetManager getAssets() {
      return a;
    }

    public File getFilesDir() {
      return folder;
    }

    public Context getApplicationContext() {
      return this;
    }

    public String getPackageName() {
      return "app.zenith";
    }
  }

  static File folder;

  static Object field(Object o, String n) throws Exception {
    java.lang.reflect.Field x = Watch.class.getDeclaredField(n);
    x.setAccessible(true);
    return x.get(o);
  }

  static double between(double a, double b) {
    return a + (b - a) * random.nextDouble();
  }

  static void add() {
    double an = between(0, 6.283),
      d = between(5, 110),
      h = Math.toDegrees(an) + 180 + between(-35, 35);
    String[] T = { "A320", "B738", "EC35", "C172", "", "ZZZZ", "A388", "DA42", "GND", "E190" },
      C = { "EZY", "RYR", "AFR", "SAMU", "FAB", "" };
    String c = C[random.nextInt(6)];
    fleet.add(new double[] {
      43.3 + (d * Math.cos(an)) / 111.2,
      5.4 + (d * Math.sin(an)) / 81,
      (h + 360) % 360,
      between(60, 480),
      between(300, 12000),
      random.nextInt(9)
    });
    ids.add(new String[] {
      String.format("%06x", random.nextInt(0xffffff)),
      T[random.nextInt(10)],
      c.length() == 0 ? "" : c + (100 + random.nextInt(899))
    });
  }

  static void step(double s) throws Exception {
    sky = new JSONArray();
    for (int i = fleet.size() - 1; i >= 0; i--) {
      double[] p = fleet.get(i);
      double k = (p[3] * 1.852 * s) / 3600;
      p[0] += (k * Math.cos(Math.toRadians(p[2]))) / 111.2;
      p[1] += (k * Math.sin(Math.toRadians(p[2]))) / 81;
      if (Math.hypot((p[0] - 43.3) * 111.2, (p[1] - 5.4) * 81) > 140) {
        fleet.remove(i);
        ids.remove(i);
      }
    }
    while (fleet.size() < 45) add();
    for (int i = 0; i < fleet.size(); i++) {
      double[] p = fleet.get(i);
      String[] d = ids.get(i);
      if (random.nextInt(12) == 0) continue;
      JSONObject a = new JSONObject()
        .put("hex", d[0])
        .put("lat", p[0])
        .put("lon", p[1])
        .put("flight", d[2] + " ")
        .put("seen_pos", random.nextInt(15) == 0 ? 50 : random.nextInt(20));
      if (d[1].length() > 0) a.put("t", d[1]);
      if (p[5] == 0 && random.nextInt(3) == 0) a.put("alt_baro", "ground");
      else {
        a.put("alt_geom", p[4] / .3048);
        a.put("alt_baro", p[4] / .3048);
      }
      if (p[5] != 1) {
        a.put("gs", p[5] == 2 ? 0 : p[3]);
        a.put("track", p[5] == 2 ? 0 : p[2]);
      }
      if (random.nextInt(4) > 0) a.put("r", "F-" + d[0]);
      sky.put(a);
    }
    probes = new JSONObject();
    if (random.nextInt(3) == 0) probes.put(
      "M20-" + random.nextInt(3),
      new JSONObject()
        .put("lat", 43.3 + between(-.2, .2))
        .put("lon", 5.4 + between(-.2, .2))
        .put("alt", between(2000, 28000))
        .put("vel_v", 5)
        .put("vel_h", 10)
        .put("heading", 80)
        .put("type", "M20")
        .put(
          "datetime",
          new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss") {
            {
              setTimeZone(TimeZone.getTimeZone("UTC"));
            }
          }.format(new Date(clock))
        )
    );
  }

  public static void main(String[] x) throws Exception {
    folder = new File(x[0]);
    folder.mkdirs();
    TimeZone.setDefault(TimeZone.getTimeZone("Europe/Paris"));
    FakeWatch w = new FakeWatch();
    Prefs p = (Prefs) w.getSharedPreferences("zenith", 0);
    p.m.put("lat", "43.3");
    p.m.put("lon", "5.4");
    JSONObject cfg = new JSONObject(x[2]);
    p.m.put("cfg", cfg.toString());
    java.lang.reflect.Method pl = Watch.class.getDeclaredMethod("planes", JSONObject.class);
    pl.setAccessible(true);
    int err = 0;
    for (int i = 0; i < 500; i++) {
      double s = random.nextInt(25) == 0 ? between(400, 2400) : between(25, 170);
      clock += (long) (s * 1000);
      mode = random.nextInt(14) == 0 ? 1 + random.nextInt(2) : 0;
      MainActivity.visible = random.nextInt(10) == 0;
      if (random.nextInt(60) == 0) {
        p.m.put("lat", "" + (43.3 + between(-.1, .1)));
      }
      step(s);
      try {
        pl.invoke(w, cfg);
      } catch (java.lang.reflect.InvocationTargetException e) {
        err++;
        note("ERR " + e.getCause());
      }
      TreeMap<String, Object> S = new TreeMap<String, Object>((Map) field(w, "seen"));
      TreeMap<String, String> V = new TreeMap<String, String>();
      for (Map.Entry<String, double[]> e : ((Map<String, double[]>) (Map) field(w, "prev")).entrySet())
        V.put(e.getKey(), Arrays.toString(e.getValue()));
      note(
        i +
          " next=" +
          field(w, "next") +
          " seen=" +
          S.hashCode() +
          "/" +
          S.size() +
          " prev=" +
          V.hashCode() +
          " n=" +
          V.size() +
          " tracks=" +
          Store.json().length() +
          " prefs=" +
          new TreeMap<String, Object>(p.m).toString().hashCode()
      );
    }
    try (FileWriter o = new FileWriter(x[1])) {
      o.write(log.toString());
    }
    int tells = log.toString().split("TELL").length - 1;
    System.out.println(
      "errors " +
        err +
        " tells " +
        tells +
        " caught " +
        Store.takeCaught(w).length() +
        " seen " +
        ((Map) field(w, "seen")).size()
    );
  }
}
