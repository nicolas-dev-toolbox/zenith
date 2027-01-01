package app.zenith;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.Vibrator;
import android.util.SizeF;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class MainActivity extends Activity implements SensorEventListener {

  static final String HOME = "https://zenith.local/";
  static volatile boolean visible = false;
  WebView web;
  android.widget.FrameLayout frameBox;
  final ExecutorService pool = Executors.newFixedThreadPool(5);
  /** Aircraft positions have their own queue: they never wait for photos, orbits or models. */
  final ExecutorService radar = Executors.newFixedThreadPool(3);
  SensorManager sm;
  boolean wantSensors = false;
  final float[] rot = { 1, 0, 0, 0, 1, 0, 0, 0, 1 };
  volatile int accuracy = 3;
  volatile float light = -1;
  volatile boolean gotRot = false;
  volatile String target = "";

  /** Calls a function of the page, if the page is already there to receive it. */
  void js(String call) {
    final String s = call.replaceFirst("^window\\.(__\\w+)\\(", "window.$1&&window.$1(");
    runOnUiThread(
      new Runnable() {
        public void run() {
          if (web != null) web.evaluateJavascript(s, null);
        }
      }
    );
  }

  boolean has(String p) {
    return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED;
  }

  class Bridge {

    @JavascriptInterface
    public void get(final int id, final String url) {
      (Api.radar(url) ? radar : pool).execute(
        new Runnable() {
          public void run() {
            int code = 0;
            String t = "";
            try {
              t = new String(Api.get(url), "UTF-8");
              code = 200;
            } catch (Api.Http e) {
              code = e.code;
            } catch (Exception e) {
              t = String.valueOf(e.getMessage());
            }
            js("window.__cb(" + id + "," + code + "," + JSONObject.quote(t) + ")");
          }
        }
      );
    }

    @JavascriptInterface
    public String getCfg() {
      return Store.p(MainActivity.this).getString("cfg", "{}");
    }

    @JavascriptInterface
    public void setCfg(String json, boolean restart) {
      Store.p(MainActivity.this).edit().putString("cfg", json).apply();
      if (restart) runOnUiThread(
        new Runnable() {
          public void run() {
            Watch.channels(MainActivity.this);
            Watch.sync(MainActivity.this);
          }
        }
      );
    }

    /** App update: state, download, installation, Android permission. */
    @JavascriptInterface
    public String updateState() {
      return Updater.status(MainActivity.this);
    }

    @JavascriptInterface
    public void updateDownload(final String tag, final String sha) {
      pool.execute(
        new Runnable() {
          public void run() {
            Updater.download(getApplicationContext(), tag, sha);
          }
        }
      );
    }

    @JavascriptInterface
    public void updateInstall() {
      pool.execute(
        new Runnable() {
          public void run() {
            Updater.install(getApplicationContext());
          }
        }
      );
    }

    @JavascriptInterface
    public void updatePermission() {
      go(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + getPackageName())));
    }

    @JavascriptInterface
    public String getModels() {
      return LiveModels.catalogue(MainActivity.this);
    }

    /** The key comes in here and never goes back to the page. */
    /** Aircraft services: state of each, free FlyItalyADSB key (it never goes back to the page). */
    @JavascriptInterface
    public String services() {
      return Quota.json();
    }

    @JavascriptInterface
    public void retryServices() {
      Quota.retryServices();
    }

    @JavascriptInterface
    public boolean hasFi() {
      return Api.secretKey().length() > 0;
    }

    @JavascriptInterface
    public boolean setFi(String k) {
      boolean b = Vault.storeKey(MainActivity.this, "fiKey", k);
      Quota.retryServices();
      return b;
    }

    @JavascriptInterface
    public void syncModels() {
      pool.execute(
        new Runnable() {
          public void run() {
            js("window.__models&&window.__models('" + LiveModels.sync(MainActivity.this) + "')");
          }
        }
      );
    }

    @JavascriptInterface
    public String getCol() {
      return Store.p(MainActivity.this).getString("col", "");
    }

    @JavascriptInterface
    public void setCol(String json) {
      Store.p(MainActivity.this).edit().putString("col", json).apply();
    }

    /** Minutes of background watch lost since the last opening. */
    /** Last pass and number of the day, for the widget. */
    @JavascriptInterface
    public void widget(String json) {
      Widget.fromPage(MainActivity.this, json);
    }

    @JavascriptInterface
    public String watchStats() {
      return Store.p(MainActivity.this).getString("actif", "{}");
    }

    @JavascriptInterface
    public int takeGap() {
      return (int) (Store.takeGap(MainActivity.this, System.currentTimeMillis()) / 60000);
    }

    @JavascriptInterface
    public String takeCaught() {
      return Store.takeCaught(MainActivity.this);
    }

    @JavascriptInterface
    public String tracks() {
      return Store.json();
    }

    @JavascriptInterface
    public String knownTypes() {
      return Watch.knownTypes();
    }

    @JavascriptInterface
    public String takeTarget() {
      String t = target;
      target = "";
      return t;
    }

    @JavascriptInterface
    public String lastPos() {
      return Store.loc(Store.pos(MainActivity.this), 0);
    }

    /** Follows the position while the app is open (asks for permission if needed). */
    @JavascriptInterface
    public void follow() {
      runOnUiThread(
        new Runnable() {
          public void run() {
            if (located()) followNow();
            else requestPermissions(
              new String[] { "android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION" },
              11
            );
          }
        }
      );
    }

    /** Height of the status bar in physical pixels (the map goes under it). */
    @JavascriptInterface
    public int inset() {
      int i = getResources().getIdentifier("status_bar_height", "dimen", "android");
      return i > 0 ? getResources().getDimensionPixelSize(i) : 0;
    }

    @JavascriptInterface
    public void bars(final String color, final boolean darkNav, final boolean darkStatus) {
      runOnUiThread(
        new Runnable() {
          public void run() {
            try {
              int k = android.graphics.Color.parseColor(color);
              getWindow().setNavigationBarColor(k);
              if (frameBox != null) frameBox.setBackgroundColor(k);
            } catch (Exception e) {
              return;
            }
            chrome((darkNav ? 0x10 : 0) | (darkStatus ? 0x2000 : 0));
          }
        }
      );
    }

    @JavascriptInterface
    public void askAlways() {
      runOnUiThread(
        new Runnable() {
          public void run() {
            requestPermissions(new String[] { "android.permission.ACCESS_BACKGROUND_LOCATION" }, 13);
          }
        }
      );
    }

    @JavascriptInterface
    public void details() {
      go(new Intent("android.settings.APPLICATION_DETAILS_SETTINGS", Uri.parse("package:" + getPackageName())));
    }

    @JavascriptInterface
    public void askCamera() {
      runOnUiThread(
        new Runnable() {
          public void run() {
            if (has("android.permission.CAMERA")) js("window.__cam(true)");
            else requestPermissions(new String[] { "android.permission.CAMERA" }, 12);
          }
        }
      );
    }

    @JavascriptInterface
    public void sensors(final boolean on) {
      runOnUiThread(
        new Runnable() {
          public void run() {
            wantSensors = on;
            listen(on);
          }
        }
      );
    }

    @JavascriptInterface
    public String rot() {
      if (!gotRot) return "";
      StringBuilder b = new StringBuilder();
      synchronized (rot) {
        for (float f : rot) b.append(f).append(',');
      }
      return b.append(accuracy).toString();
    }

    /** Light received (lux), -1 without a sensor: tells the outdoors from a room. */
    @JavascriptInterface
    public double light() {
      return light;
    }

    @JavascriptInterface
    public double declination(double lat, double lon, double alt) {
      return new GeomagneticField((float) lat, (float) lon, (float) alt, System.currentTimeMillis()).getDeclination();
    }

    /** Focal length / long side of the sensor, for the main rear camera. */
    @JavascriptInterface
    public double focal() {
      try {
        CameraManager m = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
        for (String id : m.getCameraIdList()) {
          CameraCharacteristics c = m.getCameraCharacteristics(id);
          Integer f = c.get(CameraCharacteristics.LENS_FACING);
          if (f == null || f != CameraCharacteristics.LENS_FACING_BACK) continue;
          float[] fl = c.get(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS);
          SizeF s = c.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE);
          if (fl != null && fl.length > 0 && s != null) return fl[0] / Math.max(s.getWidth(), s.getHeight());
        }
      } catch (Exception e) {
        /* Default value. */
      }
      return 0;
    }

    /** Pattern "wait,duration,wait,duration…" in ms, capped: the reveal of a card. */
    @JavascriptInterface
    public void vibe(String p) {
      try {
        String[] a = p.split(",");
        long[] t = new long[Math.min(a.length, 24)];
        for (int i = 0; i < t.length; i++) t[i] = Math.max(0, Math.min(800, Long.parseLong(a[i].trim())));
        ((Vibrator) getSystemService(Context.VIBRATOR_SERVICE)).vibrate(t, -1);
      } catch (Exception e) {
        /* Ignored. */
      }
    }

    @JavascriptInterface
    public void buzz() {
      try {
        ((Vibrator) getSystemService(Context.VIBRATOR_SERVICE)).vibrate(35);
      } catch (Exception e) {
        /* Ignored. */
      }
    }

    /** Friends' profile: keys encrypted by the phone. */
    @JavascriptInterface
    public String vault() {
      return Vault.readKey(MainActivity.this, "potes");
    }

    @JavascriptInterface
    public boolean setVault(String v) {
      return Vault.storeKey(MainActivity.this, "potes", v);
    }

    @JavascriptInterface
    public void copyText(String t) {
      ((android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(
        android.content.ClipData.newPlainText("Zénith", t)
      );
    }

    @JavascriptInterface
    public void shareText(String t) {
      ShareProvider.sendText(MainActivity.this, t);
    }

    @JavascriptInterface
    public void shareImage(final int x, final int y, final int w, final int h, final String t) {
      runOnUiThread(
        new Runnable() {
          public void run() {
            ShareProvider.image(MainActivity.this, x, y, w, h, t);
          }
        }
      );
    }

    /** Copy of the app: the page gives what it keeps itself, the user chooses where to store the file. */
    @JavascriptInterface
    public void saveBackup(String p) {
      page = p;
      String n =
        "Zenith-" +
        new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date()) +
        ".json";
      pickFile(
        new Intent(Intent.ACTION_CREATE_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType(Backup.MIME)
          .putExtra(Intent.EXTRA_TITLE, n),
        21
      );
    }

    @JavascriptInterface
    public void openBackup() {
      pickFile(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 22);
    }

    /** After a restore, only once: the memory of the page. */
    @JavascriptInterface
    public String takeRestored() {
      String r = takeRestored;
      takeRestored = "";
      return r;
    }

    @JavascriptInterface
    public String phoneLanguage() {
      return Lang.phoneOnly(MainActivity.this);
    }

    @JavascriptInterface
    public void open(String url) {
      if (url.startsWith("https://")) go(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
    }

    @JavascriptInterface
    public void askNotif() {
      runOnUiThread(
        new Runnable() {
          public void run() {
            if (!requestNotifications()) appSettings();
          }
        }
      );
    }

    @JavascriptInterface
    public void askBattery() {
      go(new Intent("android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS", Uri.parse("package:" + getPackageName())));
    }

    @JavascriptInterface
    public void appSettings() {
      go(
        new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra(
          "android.provider.extra.APP_PACKAGE",
          getPackageName()
        )
      );
    }

    /** Android setting of the "watch in progress" channel: turning it off hides the permanent notification without stopping the watch. */
    @JavascriptInterface
    public void hideOngoing() {
      go(Watch.hideNotice(MainActivity.this));
    }

    @JavascriptInterface
    public String health() {
      boolean n = true,
        b = false;
      try {
        Object nm = getSystemService(Context.NOTIFICATION_SERVICE);
        n = (Boolean) nm.getClass().getMethod("areNotificationsEnabled").invoke(nm);
      } catch (Exception e) {
        /* Ignored. */
      }
      try {
        b = ((PowerManager) getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName());
      } catch (Exception e) {
        /* Ignored. */
      }
      boolean w = android.os.Build.VERSION.SDK_INT < 29 || has("android.permission.ACCESS_BACKGROUND_LOCATION");
      return "{\"notif\":" + n + ",\"battery\":" + b + ",\"always\":" + w + "}";
    }

    /** One message later, or none when at is 0: the Island uses it for an aircraft that comes back. */
    @JavascriptInterface
    public void remind(double at, String title, String text) {
      Reminder.set(MainActivity.this, (long) at, title, text);
    }

    @JavascriptInterface
    public void testNotif() {
      Watch.alert(
        MainActivity.this,
        "",
        Lang.t("Example: New! Airbus A380"),
        Lang.t("You will see its photo, its route and how far from you it passes."),
        null,
        4
      );
    }

    @JavascriptInterface
    public double mutedUntil() {
      return Store.p(MainActivity.this).getLong("muet", 0);
    }

    @JavascriptInterface
    public void unmute() {
      Store.p(MainActivity.this).edit().remove("muet").commit();
    }
  }

  /* Copy and restore */
  volatile String page = "{}",
    takeRestored = "";

  void saysAloud(String t) {
    js("window.__toast(" + JSONObject.quote(Lang.t(t)) + ")");
  }

  void pickFile(final Intent i, final int code) {
    runOnUiThread(
      new Runnable() {
        public void run() {
          try {
            startActivityForResult(i, code);
          } catch (Exception e) {
            saysAloud("This page cannot be opened");
          }
        }
      }
    );
  }

  @Override
  protected void onActivityResult(int code, int ok, Intent i) {
    super.onActivityResult(code, ok, i);
    final Uri u = i == null ? null : i.getData();
    if (ok != RESULT_OK || u == null) return;
    if (code == 22) {
      restoreCopy(u);
      return;
    }
    if (code == 21) pool.execute(
      new Runnable() {
        public void run() {
          try (java.io.OutputStream o = getContentResolver().openOutputStream(u)) {
            o.write(Backup.createKey(MainActivity.this, page).getBytes("UTF-8"));
            saysAloud("Copy saved");
          } catch (Exception e) {
            android.util.Log.w("Zenith", "copie", e);
            saysAloud("Copy not saved");
          }
        }
      }
    );
  }

  /** Reads the copy, says what it holds, and replaces nothing without consent. */
  void restoreCopy(final Uri u) {
    pool.execute(
      new Runnable() {
        public void run() {
          try (java.io.InputStream f = getContentResolver().openInputStream(u)) {
            final JSONObject o = new JSONObject(new String(Api.read(f), "UTF-8"));
            final int n = Backup.cards(o);
            final String dayOf = java.text.DateFormat.getDateInstance(java.text.DateFormat.LONG, Lang.loc()).format(
              new java.util.Date(o.getLong("date"))
            );
            runOnUiThread(
              new Runnable() {
                public void run() {
                  new android.app.AlertDialog.Builder(
                    MainActivity.this,
                    android.R.style.Theme_DeviceDefault_Light_Dialog_Alert
                  )
                    .setTitle(Lang.t("Restore this collection?"))
                    .setMessage(Lang.f("{0} cards, copy from {1}. It replaces what is in the app.", n, dayOf))
                    .setNegativeButton(Lang.t("Cancel"), null)
                    .setPositiveButton(
                      Lang.t("Restore"),
                      new android.content.DialogInterface.OnClickListener() {
                        public void onClick(android.content.DialogInterface d, int w) {
                          applyBackup(o, n);
                        }
                      }
                    )
                    .show();
                }
              }
            );
          } catch (Exception e) {
            android.util.Log.w("Zenith", "reprise", e);
            saysAloud("This file is not a Zénith copy");
          }
        }
      }
    );
  }

  /** The page is closed first: it can no longer write the old collection over the new one. */
  void applyBackup(final JSONObject o, final int n) {
    stopService(new Intent(this, Watch.class));
    web.loadUrl("about:blank");
    new android.os.Handler(getMainLooper()).postDelayed(
      new Runnable() {
        public void run() {
          if (web == null) return;
          boolean ok = false;
          try {
            takeRestored = Backup.restoreFrom(MainActivity.this, o);
            ok = true;
          } catch (Exception e) {
            android.util.Log.w("Zenith", "reprise", e);
          }
          web.loadUrl(HOME);
          web.clearHistory();
          final String t = ok ? Lang.f("{0} cards restored", n) : Lang.t("Restore failed");
          new android.os.Handler(getMainLooper()).postDelayed(
            new Runnable() {
              public void run() {
                js("window.__toast&&window.__toast(" + JSONObject.quote(t) + ")");
              }
            },
            2500
          );
        }
      },
      700
    );
  }

  void go(final Intent i) {
    runOnUiThread(
      new Runnable() {
        public void run() {
          try {
            startActivity(i);
          } catch (Exception e) {
            js("window.__toast('" + Lang.t("This page cannot be opened") + "')");
          }
        }
      }
    );
  }

  void chrome(int extra) {
    getWindow()
      .getDecorView()
      .setSystemUiVisibility(
        android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | extra
      );
  }

  /* ── position en direct ── */
  boolean located() {
    return has("android.permission.ACCESS_FINE_LOCATION") || has("android.permission.ACCESS_COARSE_LOCATION");
  }

  Location lastFix;
  final LocationListener fix = new LocationListener() {
    public void onLocationChanged(Location l) {
      // An imprecise position (cell towers) does not replace a recent GPS point.
      if (
        lastFix != null && l.getAccuracy() > lastFix.getAccuracy() * 2 + 20 && l.getTime() - lastFix.getTime() < 30000
      ) return;
      lastFix = l;
      Store.pos(MainActivity.this, l);
      js(
        "window.__loc(" +
          Store.loc(
            new double[] { l.getLatitude(), l.getLongitude(), l.hasAltitude() ? l.getAltitude() : 50 },
            l.getAccuracy()
          ) +
          ")"
      );
    }

    public void onStatusChanged(String p, int s, Bundle b) {}

    public void onProviderEnabled(String p) {}

    public void onProviderDisabled(String p) {}
  };

  void unfollow() {
    try {
      ((LocationManager) getSystemService(Context.LOCATION_SERVICE)).removeUpdates(fix);
    } catch (Exception e) {
      /* Ignored. */
    }
  }

  void followNow() {
    LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
    unfollow();
    int n = 0;
    Location best = null;
    for (String p : new String[] { LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER })
      try {
        if (!lm.isProviderEnabled(p)) continue;
        Location l = lm.getLastKnownLocation(p);
        if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
        lm.requestLocationUpdates(p, 3000, 5, fix);
        n++;
      } catch (Exception e) {
        android.util.Log.w("Zenith", "position", e);
      }
    if (best != null && lastFix == null) fix.onLocationChanged(best);
    if (n == 0) js("window.__loc(null,'off')");
    else Watch.sync(this); // Restarted while the app is visible: the watch keeps access to the position.
  }

  /** Android 13: notifications have to be asked for. Only once automatically, then with the button in the settings. */
  boolean requestNotifications() {
    if (
      android.os.Build.VERSION.SDK_INT < 33 ||
      has("android.permission.POST_NOTIFICATIONS") ||
      Store.p(this).getBoolean("notifVu", false)
    ) return false;
    Store.p(this).edit().putBoolean("notifVu", true).apply();
    requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 14);
    return true;
  }

  @Override
  public void onRequestPermissionsResult(int code, String[] p, int[] r) {
    boolean ok = false;
    for (int v : r) ok |= v == PackageManager.PERMISSION_GRANTED;
    if (code == 14) js("window.__resume&&window.__resume(true)");
    if (code == 11) {
      if (ok) {
        followNow();
        requestNotifications();
      } else js("window.__loc(null,'denied')");
    }
    if (code == 13) js("window.__resume&&window.__resume(true)");
    if (code == 12) js("window.__cam(" + ok + ")");
  }

  /* Sensors: ROTATION_VECTOR merges accelerometer, gyroscope and compass */
  void listen(boolean on) {
    sm.unregisterListener(this);
    if (!on) {
      gotRot = false;
      light = -1;
      return;
    }
    Sensor r = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR),
      m = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
    if (r == null) {
      js("window.__toast('" + Lang.t("No compass or gyroscope on this phone") + "')");
      return;
    }
    sm.registerListener(this, r, SensorManager.SENSOR_DELAY_GAME);
    if (m != null) sm.registerListener(this, m, SensorManager.SENSOR_DELAY_NORMAL);
    Sensor l = sm.getDefaultSensor(Sensor.TYPE_LIGHT);
    if (l != null) sm.registerListener(this, l, SensorManager.SENSOR_DELAY_NORMAL);
  }

  @Override
  public void onSensorChanged(SensorEvent e) {
    if (e.sensor.getType() == Sensor.TYPE_LIGHT) light = e.values[0];
    if (e.sensor.getType() != Sensor.TYPE_ROTATION_VECTOR) return;
    synchronized (rot) {
      SensorManager.getRotationMatrixFromVector(rot, e.values);
    }
    gotRot = true;
  }

  @Override
  public void onAccuracyChanged(Sensor s, int a) {
    if (s.getType() == Sensor.TYPE_MAGNETIC_FIELD) accuracy = a;
  }

  @Override
  protected void onCreate(Bundle b) {
    super.onCreate(b);
    Quota.ctx = getApplicationContext();
    sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    String t = targetOf(getIntent());
    if (t != null) target = t;
    web = new WebView(this);
    web.setBackgroundColor(0xFF0C1A1F);
    applySettings(web.getSettings());
    web.addJavascriptInterface(new Bridge(), "N");
    web.setWebChromeClient(cameraPermission());
    web.setWebViewClient(localFiles());
    getWindow().setStatusBarColor(0);
    chrome(0);
    frameBox = new android.widget.FrameLayout(this);
    frameBox.setBackgroundColor(0xFF0C1A1F);
    frameBox.addView(web, -1, -1);
    if (android.os.Build.VERSION.SDK_INT >= 35) takeWholeScreen();
    setContentView(frameBox);
    web.loadUrl(HOME);
    Rescue.watch(this, web);
    if (copyText(getIntent())) restoreCopy(getIntent().getData());
  }

  private void applySettings(WebSettings s) {
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
  }

  /** The page may use the camera of the viewfinder, nothing else. */
  private WebChromeClient cameraPermission() {
    return new WebChromeClient() {
      @Override
      public void onPermissionRequest(final PermissionRequest r) {
        runOnUiThread(
          new Runnable() {
            public void run() {
              boolean cam = false;
              for (String x : r.getResources()) cam |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x);
              if (cam && "zenith.local".equals(r.getOrigin().getHost()) && has("android.permission.CAMERA")) r.grant(
                new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }
              );
              else r.deny();
            }
          }
        );
      }
    };
  }

  /** The page lives at zenith.local: its files come from the app, or from the models already downloaded. */
  private WebViewClient localFiles() {
    return new WebViewClient() {
      @Override
      public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
        return "zenith.local".equals(q.getUrl().getHost()) ? localFile(q.getUrl().getPath()) : null;
      }

      @Override
      public boolean shouldOverrideUrlLoading(WebView v, String url) {
        return !url.startsWith(HOME);
      }
    };
  }

  private WebResourceResponse localFile(String p) {
    try {
      java.io.InputStream lv = LiveModels.open(this, p.substring(1));
      if (lv != null) return new WebResourceResponse(mimeOf(p), null, lv);
      if (p.startsWith("/airliners/")) return new WebResourceResponse(
        mimeOf(p),
        null,
        Api.model(this, p.substring("/airliners/".length()))
      );
      if (p.equals("/")) {
        p = "/index.html";
        Lang.init(this);
        Watch.channels(this);
      }
      return new WebResourceResponse(mimeOf(p), "UTF-8", Lang.open(getAssets(), p.substring(1)));
    } catch (Exception e) {
      return new WebResourceResponse(
        "text/plain",
        "UTF-8",
        404,
        "Not Found",
        null,
        new ByteArrayInputStream(new byte[0])
      );
    }
  }

  private static String mimeOf(String p) {
    String[][] types = {
      { ".html", "text/html" },
      { ".js", "text/javascript" },
      { ".css", "text/css" },
      { ".webp", "image/webp" },
      { ".woff2", "font/woff2" },
      { ".glb", "model/gltf-binary" },
      { ".json", "application/json" },
      { ".mp3", "audio/mpeg" }
    };
    for (String[] t : types) if (p.endsWith(t[0])) return t[1];
    return "application/octet-stream";
  }

  /** Android 15: the app takes the whole screen; room for the bottom buttons and the keyboard is up to us. */
  private void takeWholeScreen() {
    getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
    try {
      getWindow().getClass().getMethod("setNavigationBarContrastEnforced", boolean.class).invoke(getWindow(), false);
    } catch (Exception e) {
      /* Ignored. */
    }
    frameBox.setOnApplyWindowInsetsListener(
      new android.view.View.OnApplyWindowInsetsListener() {
        public android.view.WindowInsets onApplyWindowInsets(android.view.View v, android.view.WindowInsets i) {
          v.setPadding(0, 0, 0, i.getSystemWindowInsetBottom());
          return i.replaceSystemWindowInsets(0, 0, 0, 0);
        }
      }
    );
  }

  /** What the app has to open: a notification, or a friend's link. */
  static String targetOf(Intent i) {
    Uri d = i.getData();
    if (d == null) return i.getStringExtra("target");
    if (copyText(i)) return null;
    String s = d.toString();
    return s.length() < 400 ? "lien:" + s : null;
  }

  static boolean copyText(Intent i) {
    return i.getData() != null && "content".equals(i.getData().getScheme());
  }

  @Override
  protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    if (copyText(i)) {
      restoreCopy(i.getData());
      return;
    }
    String t = targetOf(i);
    if (t != null && t.length() > 0) {
      target = t;
      js("window.__target&&window.__target()");
    }
  }

  @Override
  public void onBackPressed() {
    web.evaluateJavascript(
      "window.__back?window.__back():false",
      new android.webkit.ValueCallback<String>() {
        public void onReceiveValue(String v) {
          if (!"true".equals(v)) finish();
        }
      }
    );
  }

  @Override
  protected void onResume() {
    super.onResume();
    visible = true;
    Updater.screen = this;
    web.onResume();
    if (located()) followNow();
    if (wantSensors) listen(true);
    js("window.__resume&&window.__resume(true)");
  }

  @Override
  protected void onPause() {
    visible = false;
    web.evaluateJavascript("window.__resume&&window.__resume(false)", null);
    sm.unregisterListener(this);
    unfollow();
    web.onPause();
    super.onPause();
  }

  @Override
  protected void onStop() {
    super.onStop();
    Updater.whenIdle(getApplicationContext());
  }

  @Override
  protected void onDestroy() {
    if (Updater.screen == this) Updater.screen = null;
    WebView w = web;
    web = null;
    if (w != null) w.destroy();
    pool.shutdown();
    radar.shutdown();
    super.onDestroy();
  }
}
