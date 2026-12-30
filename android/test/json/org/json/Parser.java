package org.json;

/** Reads and writes JSON text. */
class Parser {

  private final String s;
  private int i;

  Parser(String s) {
    this.s = s;
  }

  Object whole() throws JSONException {
    Object v = value();
    if (peek() != 0) throw new JSONException("text after the end at " + i);
    return v;
  }

  private char peek() {
    while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
    return i < s.length() ? s.charAt(i) : 0;
  }

  private void expect(char c) throws JSONException {
    if (peek() != c) throw new JSONException("expected " + c + " at " + i);
    i++;
  }

  private Object value() throws JSONException {
    char c = peek();
    if (c == '{') return object();
    if (c == '[') return array();
    if (c == '"') return string();
    int from = i;
    while (i < s.length() && ",]}".indexOf(s.charAt(i)) < 0 && !Character.isWhitespace(s.charAt(i))) i++;
    return literal(s.substring(from, i));
  }

  private static Object literal(String t) throws JSONException {
    if (t.equals("true") || t.equals("false")) return t.equals("true");
    if (t.equals("null")) return JSONObject.NULL;
    try {
      if (t.matches("-?\\d{1,9}")) return Integer.valueOf(t);
      if (t.matches("-?\\d{10,18}")) return Long.valueOf(t);
      return Double.valueOf(t);
    } catch (NumberFormatException e) {
      throw new JSONException("unexpected " + t);
    }
  }

  private JSONObject object() throws JSONException {
    JSONObject o = new JSONObject();
    expect('{');
    if (peek() == '}') i++;
    else for (;;) {
      String k = string();
      expect(':');
      o.m.put(k, value());
      if (ends('}')) break;
    }
    return o;
  }

  private JSONArray array() throws JSONException {
    JSONArray a = new JSONArray();
    expect('[');
    if (peek() == ']') i++;
    else for (;;) {
      a.l.add(value());
      if (ends(']')) break;
    }
    return a;
  }

  private boolean ends(char close) throws JSONException {
    if (peek() == ',') {
      i++;
      return false;
    }
    expect(close);
    return true;
  }

  private String string() throws JSONException {
    expect('"');
    StringBuilder b = new StringBuilder();
    for (; i < s.length() && s.charAt(i) != '"'; i++) {
      char c = s.charAt(i);
      if (c != '\\') {
        b.append(c);
        continue;
      }
      c = s.charAt(++i);
      if (c == 'u') {
        b.append((char) Integer.parseInt(s.substring(i + 1, i + 5), 16));
        i += 4;
      } else {
        int k = "nrtbf".indexOf(c);
        b.append(k < 0 ? c : "\n\r\t\b\f".charAt(k));
      }
    }
    expect('"');
    return b.toString();
  }

  static double number(Object v, double d) {
    if (v instanceof Number) return ((Number) v).doubleValue();
    if (v instanceof String) try {
      return Double.parseDouble((String) v);
    } catch (NumberFormatException e) {
      return d;
    }
    return d;
  }

  static String quoted(String t) {
    return '"' + t.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n") + '"';
  }

  static String text(Object v) {
    return v instanceof String ? quoted((String) v) : String.valueOf(v);
  }
}
