package app.zenith;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** One message at a given time, asked by the page: an aircraft of the Island is back. Only the last one asked is kept. */
public class Reminder extends BroadcastReceiver {

  private static final int ID = 61;

  /** at: in milliseconds; 0 cancels. */
  static void set(Context c, long at, String title, String text) {
    try {
      PendingIntent p = PendingIntent.getBroadcast(
        c,
        ID,
        new Intent(c, Reminder.class).putExtra("title", title).putExtra("text", text),
        PendingIntent.FLAG_UPDATE_CURRENT | (android.os.Build.VERSION.SDK_INT >= 23 ? 0x04000000 : 0)
      );
      AlarmManager m = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
      m.cancel(p);
      if (at > System.currentTimeMillis()) m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    } catch (Exception e) {
      android.util.Log.w("Zenith", "reminder", e);
    }
  }

  @Override
  public void onReceive(Context c, Intent i) {
    String title = i.getStringExtra("title");
    if (title == null || MainActivity.visible || Alerts.mutedUntil(c)) return;
    Lang.init(c);
    Watch.alert(c, "", title, i.getStringExtra("text"), null, ID);
  }
}
