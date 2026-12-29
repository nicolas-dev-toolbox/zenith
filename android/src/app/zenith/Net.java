package app.zenith;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.Socket;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLSession;
import javax.net.ssl.SSLSocketFactory;
import org.json.JSONArray;
import org.json.JSONObject;

/** Network: if the DNS of the phone does not resolve a name, resolve it with DNS-over-HTTPS (Cloudflare / Google, by IP). */
class Net {

  static String doh(String host) throws Exception {
    String[] eps = {
      "https://1.1.1.1/dns-query?name=",
      "https://8.8.8.8/resolve?name=",
      "https://1.0.0.1/dns-query?name=",
    };
    Exception last = null;
    for (String ep : eps) {
      try {
        HttpURLConnection c = (HttpURLConnection) new URL(ep + host + "&type=A").openConnection();
        c.setConnectTimeout(6000);
        c.setReadTimeout(6000);
        c.setRequestProperty("accept", "application/dns-json");
        InputStream in = c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] b = new byte[2048];
        int n;
        while ((n = in.read(b)) > 0) bo.write(b, 0, n);
        JSONArray a = new JSONObject(bo.toString("UTF-8")).optJSONArray("Answer");
        if (a != null) for (int i = 0; i < a.length(); i++) {
          JSONObject r = a.getJSONObject(i);
          if (r.optInt("type") == 1) return r.getString("data");
        }
      } catch (Exception e) {
        last = e;
      }
    }
    throw last != null ? last : new java.net.UnknownHostException(host);
  }

  static HttpURLConnection open(String url, boolean viaDoh) throws Exception {
    URL u = new URL(url);
    if (!viaDoh) return (HttpURLConnection) u.openConnection();
    final String host = u.getHost(),
      ip = doh(host);
    URL u2 = new URL(u.getProtocol(), ip, u.getPort(), u.getFile());
    HttpURLConnection c = (HttpURLConnection) u2.openConnection();
    if (c instanceof HttpsURLConnection) {
      HttpsURLConnection h = (HttpsURLConnection) c;
      final SSLSocketFactory base = (SSLSocketFactory) SSLSocketFactory.getDefault();
      h.setSSLSocketFactory(
        new SSLSocketFactory() {
          public String[] getDefaultCipherSuites() {
            return base.getDefaultCipherSuites();
          }

          public String[] getSupportedCipherSuites() {
            return base.getSupportedCipherSuites();
          }

          public Socket createSocket(Socket s, String h2, int p, boolean auto) throws java.io.IOException {
            return base.createSocket(s, host, p, auto);
          }

          public Socket createSocket(String h2, int p) throws java.io.IOException {
            return base.createSocket(host, p);
          }

          public Socket createSocket(String h2, int p, InetAddress la, int lp) throws java.io.IOException {
            return base.createSocket(host, p, la, lp);
          }

          public Socket createSocket(InetAddress a, int p) throws java.io.IOException {
            return base.createSocket(host, p);
          }

          public Socket createSocket(InetAddress a, int p, InetAddress la, int lp) throws java.io.IOException {
            return base.createSocket(host, p, la, lp);
          }
        }
      );
      h.setHostnameVerifier(
        new javax.net.ssl.HostnameVerifier() {
          public boolean verify(String x, SSLSession s) {
            return HttpsURLConnection.getDefaultHostnameVerifier().verify(host, s);
          }
        }
      );
    }
    c.setRequestProperty("Host", host);
    return c;
  }
}
