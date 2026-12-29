package app.zenith;

import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Texts badly encoded by the databases they come from ("KrakÃ³w"). Same rule in app/data.js. */
class TextRepair {

  static final Pattern P = Pattern.compile("[\\u00c2-\\u00df][^\\x00-\\x7f]|[\\u00e0-\\u00ef][^\\x00-\\x7f]{2}");

  static String clean(String s) {
    if (s == null) return "";
    for (int k = 0; k < 2; k++) {
      Matcher m = P.matcher(s);
      StringBuffer o = new StringBuffer();
      boolean ch = false;
      while (m.find()) {
        String r = readEntry(m.group());
        if (r != null) ch = true;
        m.appendReplacement(o, Matcher.quoteReplacement(r == null ? m.group() : r));
      }
      m.appendTail(o);
      if (!ch) break;
      s = o.toString();
    }
    return s
      .replace("&quot;", "\"")
      .replace("&#39;", "'")
      .replace("&apos;", "'")
      .replace("&amp;", "&")
      .replace('\u00a0', ' ')
      .trim();
  }

  private static String readEntry(String g) {
    byte[] b = new byte[g.length()];
    for (int i = 0; i < b.length; i++) {
      char c = g.charAt(i);
      if (c < 256) b[i] = (byte) c;
      else {
        byte[] w = String.valueOf(c).getBytes(Charset.forName("windows-1252"));
        if (w.length != 1 || w[0] == '?') return null;
        b[i] = w[0];
      }
    }
    try {
      return Charset.forName("UTF-8").newDecoder().decode(ByteBuffer.wrap(b)).toString();
    } catch (CharacterCodingException e) {
      return null;
    }
  }
}
