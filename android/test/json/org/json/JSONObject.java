package org.json;

import java.util.*;

/** Small stand-in for the checks: the classes of android.jar are empty shells. */
public class JSONObject {

  public static final Object NULL = new Object() {
    public String toString() {
      return "null";
    }
  };
  final Map<String, Object> m = new LinkedHashMap<String, Object>();

  public JSONObject() {}

  public JSONObject(String text) throws JSONException {
    Object o = new Parser(text).whole();
    if (!(o instanceof JSONObject)) throw new JSONException("not an object");
    m.putAll(((JSONObject) o).m);
  }

  public JSONObject put(String k, Object v) {
    if (v == null) m.remove(k);
    else m.put(k, v);
    return this;
  }

  public JSONObject put(String k, int v) {
    return put(k, (Object) v);
  }

  public JSONObject put(String k, long v) {
    return put(k, (Object) v);
  }

  public JSONObject put(String k, double v) {
    return put(k, (Object) v);
  }

  public JSONObject put(String k, boolean v) {
    return put(k, (Object) v);
  }

  public Iterator<String> keys() {
    return m.keySet().iterator();
  }

  public int length() {
    return m.size();
  }

  public boolean has(String k) {
    return m.containsKey(k);
  }

  public boolean isNull(String k) {
    return !m.containsKey(k) || m.get(k) == NULL;
  }

  public Object remove(String k) {
    return m.remove(k);
  }

  public Object opt(String k) {
    return m.get(k);
  }

  private Object needed(String k) throws JSONException {
    if (!m.containsKey(k)) throw new JSONException("No value for " + k);
    return m.get(k);
  }

  public Object get(String k) throws JSONException {
    return needed(k);
  }

  public String getString(String k) throws JSONException {
    return String.valueOf(needed(k));
  }

  public double getDouble(String k) throws JSONException {
    needed(k);
    return optDouble(k);
  }

  public int getInt(String k) throws JSONException {
    return (int) getDouble(k);
  }

  public long getLong(String k) throws JSONException {
    needed(k);
    return optLong(k);
  }

  public JSONObject getJSONObject(String k) throws JSONException {
    Object v = needed(k);
    if (!(v instanceof JSONObject)) throw new JSONException(k + " is not an object");
    return (JSONObject) v;
  }

  public JSONArray getJSONArray(String k) throws JSONException {
    Object v = needed(k);
    if (!(v instanceof JSONArray)) throw new JSONException(k + " is not an array");
    return (JSONArray) v;
  }

  public String optString(String k) {
    return optString(k, "");
  }

  public String optString(String k, String d) {
    return m.containsKey(k) ? String.valueOf(m.get(k)) : d;
  }

  public double optDouble(String k) {
    return optDouble(k, Double.NaN);
  }

  public double optDouble(String k, double d) {
    return Parser.number(m.get(k), d);
  }

  public int optInt(String k) {
    return optInt(k, 0);
  }

  public int optInt(String k, int d) {
    return (int) optDouble(k, d);
  }

  public long optLong(String k) {
    return optLong(k, 0);
  }

  public long optLong(String k, long d) {
    Object v = m.get(k);
    return v instanceof Number ? ((Number) v).longValue() : (long) optDouble(k, d);
  }

  public boolean optBoolean(String k) {
    return optBoolean(k, false);
  }

  public boolean optBoolean(String k, boolean d) {
    Object v = m.get(k);
    return v instanceof Boolean ? (Boolean) v : d;
  }

  public JSONObject optJSONObject(String k) {
    Object v = m.get(k);
    return v instanceof JSONObject ? (JSONObject) v : null;
  }

  public JSONArray optJSONArray(String k) {
    Object v = m.get(k);
    return v instanceof JSONArray ? (JSONArray) v : null;
  }

  public String toString() {
    StringBuilder b = new StringBuilder("{");
    for (Map.Entry<String, Object> e : m.entrySet()) {
      if (b.length() > 1) b.append(',');
      b.append(Parser.quoted(e.getKey())).append(':').append(Parser.text(e.getValue()));
    }
    return b.append('}').toString();
  }
}
