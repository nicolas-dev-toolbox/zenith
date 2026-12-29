package app.zenith;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class Boot extends BroadcastReceiver {

  @Override
  public void onReceive(Context c, Intent i) {
    if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) try {
      Lang.init(c);
      Updater.doneOne(c);
    } catch (Exception e) {
      /* Not important. */
    }
    Watch.sync(c);
  }
}
