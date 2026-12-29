package app.zenith;

import android.app.Activity;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Handler;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileOutputStream;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;

/** Sends a card or the showcase to another app: the image is the part of the screen that shows it, nothing else. This provider only gives access to that image. */
public final class ShareProvider extends ContentProvider {

  private static File document(android.content.Context c) {
    return new File(c.getCacheDir(), "zenith.png");
  }

  static void sendText(Activity a, String t) {
    a.startActivity(
      Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null)
    );
  }

  /** PixelCopy (Android 8) copies the screen as displayed, effects included. */
  static void image(final Activity a, int x, int y, int w, int h, final String t) {
    try {
      android.view.View v = a.getWindow().getDecorView();
      Rect r = new Rect(Math.max(0, x), Math.max(0, y), Math.min(v.getWidth(), x + w), Math.min(v.getHeight(), y + h));
      if (r.width() < 50 || r.height() < 50) {
        sendText(a, t);
        return;
      }
      final Bitmap b = Bitmap.createBitmap(r.width(), r.height(), Bitmap.Config.ARGB_8888);
      Class<?> k = Class.forName("android.view.PixelCopy"),
        l = Class.forName("android.view.PixelCopy$OnPixelCopyFinishedListener");
      Object fini = Proxy.newProxyInstance(
        l.getClassLoader(),
        new Class<?>[] { l },
        new InvocationHandler() {
          public Object invoke(Object p, Method m, Object[] q) {
            if (!"onPixelCopyFinished".equals(m.getName())) return "hashCode".equals(m.getName())
              ? (Object) 1
              : "equals".equals(m.getName())
                ? (Object) (p == q[0])
                : "partage";
            if ((Integer) q[0] == 0) send(a, b, t);
            else sendText(a, t);
            return null;
          }
        }
      );
      k.getMethod("request", android.view.Window.class, Rect.class, Bitmap.class, l, Handler.class).invoke(
        null,
        a.getWindow(),
        r,
        b,
        fini,
        new Handler(a.getMainLooper())
      );
    } catch (Exception e) {
      android.util.Log.w("Zenith", "partage", e);
      sendText(a, t);
    }
  }

  private static void send(Activity a, Bitmap b, String t) {
    try (FileOutputStream o = new FileOutputStream(document(a))) {
      b.compress(Bitmap.CompressFormat.PNG, 100, o);
    } catch (Exception e) {
      sendText(a, t);
      return;
    }
    Uri u = Uri.parse("content://app.zenith.partage/zenith-" + System.currentTimeMillis() + ".png");
    Intent i = new Intent(Intent.ACTION_SEND)
      .setType("image/png")
      .putExtra(Intent.EXTRA_STREAM, u)
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    if (t.length() > 0) i.putExtra(Intent.EXTRA_TEXT, t);
    i.setClipData(android.content.ClipData.newRawUri("", u));
    a.startActivity(Intent.createChooser(i, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
  }

  @Override
  public boolean onCreate() {
    return true;
  }

  @Override
  public String getType(Uri u) {
    return "image/png";
  }

  @Override
  public ParcelFileDescriptor openFile(Uri u, String m) throws java.io.FileNotFoundException {
    return ParcelFileDescriptor.open(document(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
  }

  @Override
  public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    String[] c = p == null ? new String[] { "_display_name", "_size" } : p;
    Object[] v = new Object[c.length];
    for (int i = 0; i < c.length; i++) v[i] = "_display_name".equals(c[i])
      ? "zenith.png"
      : "_size".equals(c[i])
        ? (Object) document(getContext()).length()
        : null;
    MatrixCursor r = new MatrixCursor(c);
    r.addRow(v);
    return r;
  }

  @Override
  public Uri insert(Uri u, ContentValues v) {
    return null;
  }

  @Override
  public int delete(Uri u, String s, String[] a) {
    return 0;
  }

  @Override
  public int update(Uri u, ContentValues v, String s, String[] a) {
    return 0;
  }
}
