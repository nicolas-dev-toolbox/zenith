package app.zenith;

import android.content.Context;
import java.util.Calendar;
import java.util.Locale;

/** Habits of the sky where the phone is, learnt on its own, hour by hour, weekdays and weekends apart: how many low aircraft show up without warning (take-offs, helicopters). Quiet, well-known hour: wait longer. Unknown place or hour: caution. */
class Rhythm {

  /** o[t]: seconds observed; s[t]: appearances; t = (weekend ? 24 : 0) + hour. */
  double[] o = new double[48],
    s = new double[48];
  String placeName = "";

  static String placeName(double lat, double lon) {
    return String.format(Locale.US, "%.1f,%.1f", Math.round(lat * 2) / 2.0, Math.round(lon * 2) / 2.0);
  }

  void note(int t, double secondes, int appeared) {
    o[t] += secondes;
    s[t] += appeared;
    if (o[t] > 72000) {
      o[t] /= 2;
      s[t] /= 2;
    }
  } // Old weeks fade away little by little.

  /** Longest delay without looking, in seconds. At least 3 h already observed on this slot. */
  double cap(int t, int min) {
    double a = slotCap(t);
    if (min >= 50) a = Math.min(a, slotCap((((t % 24) + 1) % 24) + (t / 24) * 24));
    return a;
  }

  private double slotCap(int t) {
    if (o[t] < 10800) return 210;
    double h = s[t] / (o[t] / 3600);
    return h < .7 ? 300 : h < 1.5 ? 255 : 210;
  }

  static Rhythm load(Context c, String placeName) {
    Rhythm r = new Rhythm();
    r.placeName = placeName;
    try {
      String[] v = Store.p(c).getString("rythme", "").split(";");
      if (v.length == 3 && v[0].equals(placeName)) {
        r.o = tab(v[1]);
        r.s = tab(v[2]);
      }
    } catch (Exception e) {
      /* Starts again from zero. */
    }
    return r;
  }

  void keepIt(Context c) {
    Store.p(c)
      .edit()
      .putString("rythme", placeName + ";" + txt(o) + ";" + txt(s))
      .apply();
  }

  private static double[] tab(String x) {
    String[] v = x.split(",");
    double[] d = new double[48];
    for (int i = 0; i < 48; i++) d[i] = Double.parseDouble(v[i]);
    return d;
  }

  private static String txt(double[] d) {
    StringBuilder b = new StringBuilder();
    for (int i = 0; i < d.length; i++) b.append(i > 0 ? "," : "").append(Math.round(d[i] * 10) / 10.0);
    return b.toString();
  }

  static int slot(Calendar k) {
    int j = k.get(Calendar.DAY_OF_WEEK);
    return (j == Calendar.SATURDAY || j == Calendar.SUNDAY ? 24 : 0) + k.get(Calendar.HOUR_OF_DAY);
  }
}
