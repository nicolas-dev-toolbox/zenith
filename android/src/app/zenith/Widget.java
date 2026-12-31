package app.zenith;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.widget.RemoteViews;
import java.io.InputStream;
import java.util.Date;
import org.json.JSONObject;

/** Home screen widget: the last pass, and how many today. Drawn from what the watch and the page have already counted: it never looks at the sky by itself. */
public class Widget extends AppWidgetProvider {

  @Override
  public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
    drawLater(c, goAsync());
  }

  /** A pass has just been counted by the watch. */
  static void passed(Context c, String type, String call, double km, long t) {
    try {
      JSONObject o = kept(c);
      String carrier = Names.sure(c, type, call),
        name = Names.type(c, type),
        airline = Names.airline(c, carrier);
      keep(
        c,
        new JSONObject()
          .put("n", (sameDay(o.optLong("t"), t) ? o.optInt("n") : 0) + 1)
          .put("t", t)
          .put("name", name.length() > 0 ? name : Lang.t("Unknown aircraft"))
          .put("airline", airline)
          .put("d", km)
          .put("pic", type.length() == 0 ? "" : carrier.length() > 0 ? carrier + "-" + type : type)
          .put("type", type)
      );
      draw(c);
    } catch (Exception e) {
      android.util.Log.w("Zenith", "widget", e);
    }
  }

  /** The page knows better: it has the whole collection. */
  static void fromPage(final Context c, String json) {
    try {
      keep(c, new JSONObject(json));
    } catch (Exception e) {
      return;
    }
    drawLater(c, null);
  }

  private static void drawLater(final Context c, final android.content.BroadcastReceiver.PendingResult result) {
    new Thread() {
      public void run() {
        try {
          draw(c);
        } catch (RuntimeException e) {
          android.util.Log.w("Zenith", "widget", e); // A widget never takes the app down.
        } finally {
          if (result != null) result.finish();
        }
      }
    }
      .start();
  }

  private static JSONObject kept(Context c) {
    try {
      return new JSONObject(Store.p(c).getString("widget", "{}"));
    } catch (Exception e) {
      return new JSONObject();
    }
  }

  private static void keep(Context c, JSONObject o) {
    Store.p(c).edit().putString("widget", o.toString()).apply();
  }

  static boolean sameDay(long a, long b) {
    java.util.Calendar x = java.util.Calendar.getInstance(),
      y = java.util.Calendar.getInstance();
    x.setTimeInMillis(a);
    y.setTimeInMillis(b);
    return (
      x.get(java.util.Calendar.YEAR) == y.get(java.util.Calendar.YEAR) &&
      x.get(java.util.Calendar.DAY_OF_YEAR) == y.get(java.util.Calendar.DAY_OF_YEAR)
    );
  }

  private static synchronized void draw(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    ComponentName me = new ComponentName(c, Widget.class);
    if (m == null || m.getAppWidgetIds(me).length == 0) return;
    Lang.init(c);
    JSONObject o = kept(c);
    long t = o.optLong("t");
    int today = sameDay(t, System.currentTimeMillis()) ? o.optInt("n") : 0;
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
    v.setTextViewText(R.id.widget_name, t > 0 ? o.optString("name") : "Zénith");
    v.setTextViewText(R.id.widget_line, t > 0 ? line(c, o, t) : Lang.t("Nothing has passed yet"));
    v.setTextViewText(
      R.id.widget_today,
      today == 0
        ? Lang.t("Nothing yet today")
        : today == 1
          ? Lang.t("1 pass today")
          : Lang.f("{0} passes today", Lang.nb(today))
    );
    Bitmap picture = picture(c, o);
    if (picture != null) v.setImageViewBitmap(R.id.widget_picture, picture);
    else v.setImageViewResource(R.id.widget_picture, R.mipmap.ic_launcher);
    v.setOnClickPendingIntent(R.id.widget, Watch.open(c, "", 90));
    m.updateAppWidget(me, v);
  }

  /** "easyJet, 4 km away, 14:32"; the day instead of the time when it was not today. */
  private static String line(Context c, JSONObject o, long t) {
    String airline = o.optString("airline"),
      when = sameDay(t, System.currentTimeMillis())
        ? android.text.format.DateFormat.getTimeFormat(c).format(new Date(t))
        : android.text.format.DateUtils.formatDateTime(c, t, android.text.format.DateUtils.FORMAT_SHOW_DATE);
    double d = o.optDouble("d", -1);
    return (
      (airline.length() > 0 ? airline + ", " : "") +
      (d < 0 ? "" : d < 1 ? Lang.t("less than 1 km away") + ", " : Lang.f("{0} km away", Lang.nb(Math.round(d))) + ", ") +
      when
    );
  }

  /** The picture of the card: with the airline when it exists, otherwise the model alone, otherwise the airliner in white. */
  private static Bitmap picture(Context c, JSONObject o) {
    String type = o.optString("type");
    for (String name : new String[] { o.optString("pic"), type, "BLC-" + type }) {
      Bitmap b = type.isEmpty() ? null : read(c, name);
      if (b != null) return b;
    }
    return null;
  }

  private static Bitmap read(Context c, String name) {
    if (!name.matches("[A-Za-z0-9_-]{2,40}")) return null;
    String path = "thumbnails/" + name + ".webp";
    try (InputStream i = open(c, path)) {
      return BitmapFactory.decodeStream(i);
    } catch (Exception e) {
      return null;
    }
  }

  private static InputStream open(Context c, String path) throws Exception {
    InputStream i = LiveModels.open(c, path);
    return i != null ? i : c.getAssets().open(path);
  }
}
