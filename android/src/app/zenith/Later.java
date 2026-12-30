package app.zenith;

import java.io.IOException;
import java.io.InputStream;

/** File that is fetched only when somebody reads it: a slow download then blocks its own picture, never the rest of the page. */
abstract class Later extends InputStream {

  private InputStream file;
  private IOException failure;

  abstract InputStream load() throws Exception;

  private synchronized InputStream file() throws IOException {
    if (failure != null) throw failure;
    if (file == null) try {
      file = load();
    } catch (Exception e) {
      failure = new IOException(String.valueOf(e));
      throw failure;
    }
    return file;
  }

  @Override
  public int read() throws IOException {
    return file().read();
  }

  @Override
  public int read(byte[] b, int from, int n) throws IOException {
    return file().read(b, from, n);
  }

  @Override
  public int available() throws IOException {
    return file().available();
  }

  @Override
  public long skip(long n) throws IOException {
    return file().skip(n);
  }

  @Override
  public synchronized void close() throws IOException {
    if (file != null) file.close();
  }
}
