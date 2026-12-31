package app.zenith;

import android.app.AlertDialog;
import android.content.DialogInterface;
import android.os.Handler;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.widget.Toast;

/** When the page did not start, nothing in it can offer the update that repairs it. This looks from outside, and offers it with Android alone. */
class Rescue {

  private static final long DELAY = 12000;
  /** What a page that started has. */
  private static final String STARTED = "!!(window.ZENITH&&window.Col&&window.Hangar&&window.Friends)";

  static void watch(final MainActivity screen, final WebView page) {
    new Handler(screen.getMainLooper()).postDelayed(
      new Runnable() {
        public void run() {
          if (!MainActivity.visible || screen.isFinishing()) return;
          page.evaluateJavascript(
            STARTED,
            new ValueCallback<String>() {
              public void onReceiveValue(String started) {
                if ("false".equals(started)) offer(screen);
              }
            }
          );
        }
      },
      DELAY
    );
  }

  private static void offer(final MainActivity screen) {
    if (screen.isFinishing()) return;
    new AlertDialog.Builder(screen, android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
      .setTitle(Lang.t("Zénith did not open properly"))
      .setMessage(Lang.t("Your cards are safe: do not uninstall the app. A newer version may repair it."))
      .setNegativeButton(Lang.t("Close"), null)
      .setPositiveButton(
        Lang.t("Look for a repair"),
        new DialogInterface.OnClickListener() {
          public void onClick(DialogInterface d, int button) {
            repair(screen);
          }
        }
      )
      .show();
  }

  private static void repair(final MainActivity screen) {
    say(screen, Lang.t("Looking for a newer version"));
    new Thread() {
      public void run() {
        try {
          String[] latest = Updater.latest();
          if (latest == null || !Updater.plus(latest[0], Updater.version(screen))) {
            say(screen, Lang.t("No newer version yet, try again later"));
            return;
          }
          if (!latest[0].equals(Updater.ready(screen))) Updater.download(screen, "v" + latest[0], latest[1]);
          if (!latest[0].equals(Updater.ready(screen))) say(screen, Lang.t("The download failed. Try again with a better connection."));
          else Updater.install(screen);
        } catch (Exception e) {
          say(screen, Lang.t("GitHub is not answering"));
        }
      }
    }
      .start();
  }

  private static void say(final MainActivity screen, final String text) {
    screen.runOnUiThread(
      new Runnable() {
        public void run() {
          Toast.makeText(screen, text, Toast.LENGTH_LONG).show();
        }
      }
    );
  }
}
