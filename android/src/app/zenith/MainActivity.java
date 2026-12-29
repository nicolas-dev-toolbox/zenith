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
  android.widget.FrameLayout cadre;
  final ExecutorService pool = Executors.newFixedThreadPool(5);
  /** Les positions des avions ont leur propre file : elles n'attendent jamais les photos, les orbites ou les modèles. */
  final ExecutorService radar = Executors.newFixedThreadPool(3);
  SensorManager sm;
  boolean wantSensors = false;
  final float[] rot = { 1, 0, 0, 0, 1, 0, 0, 0, 1 };
  volatile int accuracy = 3;
  volatile boolean gotRot = false;
  volatile String target = "";

  void js(final String s) {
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

    /** Mise à jour de l'appli : état, téléchargement, installation, autorisation d'Android. */
    @JavascriptInterface
    public String majEtat() {
      return Maj.etat(MainActivity.this);
    }

    @JavascriptInterface
    public void majCharge(final String tag, final String sha) {
      pool.execute(
        new Runnable() {
          public void run() {
            Maj.telecharge(getApplicationContext(), tag, sha);
          }
        }
      );
    }

    @JavascriptInterface
    public void majPose() {
      pool.execute(
        new Runnable() {
          public void run() {
            Maj.installe(getApplicationContext());
          }
        }
      );
    }

    @JavascriptInterface
    public void majDroit() {
      go(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + getPackageName())));
    }

    @JavascriptInterface
    public String getModels() {
      return Live.catalogue(MainActivity.this);
    }

    /** La clé entre ici et ne ressort jamais vers la page. */
    /** Services d'avions : état de chacun, clé gratuite FlyItalyADSB (elle ne ressort jamais vers la page). */
    @JavascriptInterface
    public String services() {
      return Quota.json();
    }

    @JavascriptInterface
    public void leve() {
      Quota.leve();
    }

    @JavascriptInterface
    public boolean hasFi() {
      return Api.cle().length() > 0;
    }

    @JavascriptInterface
    public boolean setFi(String k) {
      boolean b = Coffre.met(MainActivity.this, "fiKey", k);
      Quota.leve();
      return b;
    }

    @JavascriptInterface
    public String avanceModels() {
      return Live.avance();
    }

    @JavascriptInterface
    public void syncModels() {
      pool.execute(
        new Runnable() {
          public void run() {
            js("window.__models&&window.__models('" + Live.sync(MainActivity.this) + "')");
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

    /** Minutes de veille perdues depuis la dernière ouverture. */
    @JavascriptInterface
    public String veille() {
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
    public String connus() {
      return Watch.connus();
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

    /** Suit la position tant que l'appli est ouverte (demande l'autorisation si besoin). */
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

    /** Hauteur de la barre d'état en pixels physiques (la carte passe dessous). */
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
              if (cadre != null) cadre.setBackgroundColor(k);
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

    @JavascriptInterface
    public double decl(double lat, double lon, double alt) {
      return new GeomagneticField((float) lat, (float) lon, (float) alt, System.currentTimeMillis()).getDeclination();
    }

    /** Focale / grand côté du capteur, pour la caméra arrière principale. */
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
        /* valeur par défaut */
      }
      return 0;
    }

    /** Motif « attente,durée,attente,durée… » en ms, plafonné : la révélation d'une carte. */
    @JavascriptInterface
    public void vibe(String p) {
      try {
        String[] a = p.split(",");
        long[] t = new long[Math.min(a.length, 24)];
        for (int i = 0; i < t.length; i++) t[i] = Math.max(0, Math.min(800, Long.parseLong(a[i].trim())));
        ((Vibrator) getSystemService(Context.VIBRATOR_SERVICE)).vibrate(t, -1);
      } catch (Exception e) {
        /* ignoré */
      }
    }

    @JavascriptInterface
    public void buzz() {
      try {
        ((Vibrator) getSystemService(Context.VIBRATOR_SERVICE)).vibrate(35);
      } catch (Exception e) {
        /* ignoré */
      }
    }

    /** Profil des amis : clés chiffrées par le téléphone. */
    @JavascriptInterface
    public String coffre() {
      return Coffre.lit(MainActivity.this, "potes");
    }

    @JavascriptInterface
    public boolean setCoffre(String v) {
      return Coffre.met(MainActivity.this, "potes", v);
    }

    @JavascriptInterface
    public void copie(String t) {
      ((android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(
        android.content.ClipData.newPlainText("Zénith", t)
      );
    }

    @JavascriptInterface
    public void partage(String t) {
      Partage.texte(MainActivity.this, t);
    }

    @JavascriptInterface
    public void partageImage(final int x, final int y, final int w, final int h, final String t) {
      runOnUiThread(
        new Runnable() {
          public void run() {
            Partage.image(MainActivity.this, x, y, w, h, t);
          }
        }
      );
    }

    /** Copie de l'appli : la page donne ce qu'elle garde elle-même, l'utilisateur choisit où ranger le fichier. */
    @JavascriptInterface
    public void sauve(String p) {
      page = p;
      String n =
        "Zenith-" +
        new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date()) +
        ".json";
      choisir(
        new Intent(Intent.ACTION_CREATE_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType(Sauvegarde.MIME)
          .putExtra(Intent.EXTRA_TITLE, n),
        21
      );
    }

    @JavascriptInterface
    public void ouvreCopie() {
      choisir(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 22);
    }

    /** Après une reprise, une seule fois : la mémoire de la page. */
    @JavascriptInterface
    public String repris() {
      String r = repris;
      repris = "";
      return r;
    }

    @JavascriptInterface
    public String langTel() {
      return Lang.tel(MainActivity.this);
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
            if (!demandeNotif()) appSettings();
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

    /** Réglage Android du canal « Surveillance en cours » : le couper masque la notification permanente sans arrêter la veille. */
    @JavascriptInterface
    public void hideOngoing() {
      go(Watch.cacher(MainActivity.this));
    }

    @JavascriptInterface
    public String health() {
      boolean n = true,
        b = false;
      try {
        Object nm = getSystemService(Context.NOTIFICATION_SERVICE);
        n = (Boolean) nm.getClass().getMethod("areNotificationsEnabled").invoke(nm);
      } catch (Exception e) {
        /* ignoré */
      }
      try {
        b = ((PowerManager) getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName());
      } catch (Exception e) {
        /* ignoré */
      }
      boolean w = android.os.Build.VERSION.SDK_INT < 29 || has("android.permission.ACCESS_BACKGROUND_LOCATION");
      return "{\"notif\":" + n + ",\"battery\":" + b + ",\"always\":" + w + "}";
    }

    @JavascriptInterface
    public void testNotif() {
      Watch.alert(
        MainActivity.this,
        "",
        Lang.t("Exemple : Nouveau ! Airbus A380"),
        Lang.t("Tu verras ici sa photo, son trajet et à quelle distance de toi il passe."),
        null,
        4
      );
    }

    @JavascriptInterface
    public double muet() {
      return Store.p(MainActivity.this).getLong("muet", 0);
    }

    @JavascriptInterface
    public void demute() {
      Store.p(MainActivity.this).edit().remove("muet").commit();
    }
  }

  /* ── copie et reprise ── */
  volatile String page = "{}",
    repris = "";

  void dit(String t) {
    js("window.__toast(" + JSONObject.quote(Lang.t(t)) + ")");
  }

  void choisir(final Intent i, final int code) {
    runOnUiThread(
      new Runnable() {
        public void run() {
          try {
            startActivityForResult(i, code);
          } catch (Exception e) {
            dit("Impossible d’ouvrir cette page");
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
      reprise(u);
      return;
    }
    if (code == 21) pool.execute(
      new Runnable() {
        public void run() {
          try (java.io.OutputStream o = getContentResolver().openOutputStream(u)) {
            o.write(Sauvegarde.cree(MainActivity.this, page).getBytes("UTF-8"));
            dit("Copie enregistrée");
          } catch (Exception e) {
            android.util.Log.w("Zenith", "copie", e);
            dit("Copie non enregistrée");
          }
        }
      }
    );
  }

  /** Lit la copie, dit ce qu'elle contient, et ne remplace rien sans accord. */
  void reprise(final Uri u) {
    pool.execute(
      new Runnable() {
        public void run() {
          try (java.io.InputStream f = getContentResolver().openInputStream(u)) {
            final JSONObject o = new JSONObject(new String(Api.read(f), "UTF-8"));
            final int n = Sauvegarde.cartes(o);
            final String jour = java.text.DateFormat.getDateInstance(java.text.DateFormat.LONG, Lang.loc()).format(
              new java.util.Date(o.getLong("date"))
            );
            runOnUiThread(
              new Runnable() {
                public void run() {
                  new android.app.AlertDialog.Builder(
                    MainActivity.this,
                    android.R.style.Theme_DeviceDefault_Light_Dialog_Alert
                  )
                    .setTitle(Lang.t("Reprendre cette collection ?"))
                    .setMessage(Lang.f("{0} cartes, copie du {1}. Elle remplace ce qui est dans l’appli.", n, jour))
                    .setNegativeButton(Lang.t("Annuler"), null)
                    .setPositiveButton(
                      Lang.t("Reprendre"),
                      new android.content.DialogInterface.OnClickListener() {
                        public void onClick(android.content.DialogInterface d, int w) {
                          applique(o, n);
                        }
                      }
                    )
                    .show();
                }
              }
            );
          } catch (Exception e) {
            android.util.Log.w("Zenith", "reprise", e);
            dit("Ce fichier n’est pas une copie de Zénith");
          }
        }
      }
    );
  }

  /** La page est d'abord fermée : elle ne peut plus réécrire l'ancienne collection par-dessus. */
  void applique(final JSONObject o, final int n) {
    stopService(new Intent(this, Watch.class));
    web.loadUrl("about:blank");
    new android.os.Handler(getMainLooper()).postDelayed(
      new Runnable() {
        public void run() {
          if (web == null) return;
          boolean ok = false;
          try {
            repris = Sauvegarde.reprend(MainActivity.this, o);
            ok = true;
          } catch (Exception e) {
            android.util.Log.w("Zenith", "reprise", e);
          }
          web.loadUrl(HOME);
          web.clearHistory();
          final String t = ok ? Lang.f("{0} cartes retrouvées", n) : Lang.t("Reprise impossible");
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
            js("window.__toast('" + Lang.t("Impossible d’ouvrir cette page") + "')");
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
      // une position imprécise (antennes) ne remplace pas un point GPS récent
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
      /* ignoré */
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
    else Watch.sync(this); // relancée appli visible : la veille garde l'accès à la position
  }

  /** Android 13 : les notifications se demandent. Une seule fois d'office, ensuite par le bouton des réglages. */
  boolean demandeNotif() {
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
        demandeNotif();
      } else js("window.__loc(null,'denied')");
    }
    if (code == 13) js("window.__resume&&window.__resume(true)");
    if (code == 12) js("window.__cam(" + ok + ")");
  }

  /* ── capteurs : ROTATION_VECTOR fusionne accéléromètre, gyroscope et boussole ── */
  void listen(boolean on) {
    sm.unregisterListener(this);
    if (!on) {
      gotRot = false;
      return;
    }
    Sensor r = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR),
      m = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
    if (r == null) {
      js("window.__toast('" + Lang.t("Boussole ou gyroscope indisponible sur ce téléphone") + "')");
      return;
    }
    sm.registerListener(this, r, SensorManager.SENSOR_DELAY_GAME);
    if (m != null) sm.registerListener(this, m, SensorManager.SENSOR_DELAY_NORMAL);
  }

  @Override
  public void onSensorChanged(SensorEvent e) {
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
    String t = cible(getIntent());
    if (t != null) target = t;
    web = new WebView(this);
    web.setBackgroundColor(0xFF0C1A1F);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.addJavascriptInterface(new Bridge(), "N");
    web.setWebChromeClient(
      new WebChromeClient() {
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
      }
    );
    web.setWebViewClient(
      new WebViewClient() {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
          Uri u = q.getUrl();
          if (!"zenith.local".equals(u.getHost())) return null;
          String p = u.getPath();
          try {
            java.io.InputStream lv = Live.open(MainActivity.this, p.substring(1));
            if (lv != null) return new WebResourceResponse(
              p.endsWith(".glb") ? "model/gltf-binary" : "image/webp",
              null,
              lv
            );
            if (p.startsWith("/modeles/")) return new WebResourceResponse(
              p.endsWith(".glb") ? "model/gltf-binary" : "image/webp",
              null,
              Api.model(MainActivity.this, p.substring(9))
            );
            if (p.equals("/")) {
              p = "/index.html";
              Lang.init(MainActivity.this);
              Watch.channels(MainActivity.this);
            }
            String mime = p.endsWith(".html")
              ? "text/html"
              : p.endsWith(".js")
                ? "text/javascript"
                : p.endsWith(".css")
                  ? "text/css"
                  : p.endsWith(".webp")
                    ? "image/webp"
                    : p.endsWith(".woff2")
                      ? "font/woff2"
                      : p.endsWith(".glb")
                        ? "model/gltf-binary"
                        : "application/octet-stream";
            return new WebResourceResponse(mime, "UTF-8", Lang.open(getAssets(), p.substring(1)));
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

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
          return !url.startsWith(HOME);
        }
      }
    );
    getWindow().setStatusBarColor(0);
    chrome(0);
    cadre = new android.widget.FrameLayout(this);
    cadre.setBackgroundColor(0xFF0C1A1F);
    cadre.addView(web, -1, -1);
    /* Android 15 : l'appli occupe tout l'écran ; la place des boutons du bas et du clavier est à laisser soi-même */
    if (android.os.Build.VERSION.SDK_INT >= 35) {
      getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
      try {
        getWindow().getClass().getMethod("setNavigationBarContrastEnforced", boolean.class).invoke(getWindow(), false);
      } catch (Exception e) {
        /* ignoré */
      }
      cadre.setOnApplyWindowInsetsListener(
        new android.view.View.OnApplyWindowInsetsListener() {
          public android.view.WindowInsets onApplyWindowInsets(android.view.View v, android.view.WindowInsets i) {
            v.setPadding(0, 0, 0, i.getSystemWindowInsetBottom());
            return i.replaceSystemWindowInsets(0, 0, 0, 0);
          }
        }
      );
    }
    setContentView(cadre);
    web.loadUrl(HOME);
    if (copie(getIntent())) reprise(getIntent().getData());
  }

  /** Ce que l'appli doit ouvrir : une notification, ou le lien d'un ami. */
  static String cible(Intent i) {
    Uri d = i.getData();
    if (d == null) return i.getStringExtra("target");
    if (copie(i)) return null;
    String s = d.toString();
    return s.length() < 400 ? "lien:" + s : null;
  }

  static boolean copie(Intent i) {
    return i.getData() != null && "content".equals(i.getData().getScheme());
  }

  @Override
  protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    if (copie(i)) {
      reprise(i.getData());
      return;
    }
    String t = cible(i);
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
    Maj.ecran = this;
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
    Maj.discret(getApplicationContext());
  }

  @Override
  protected void onDestroy() {
    if (Maj.ecran == this) Maj.ecran = null;
    WebView w = web;
    web = null;
    if (w != null) w.destroy();
    pool.shutdown();
    radar.shutdown();
    super.onDestroy();
  }
}
