package org.json;

import java.util.*;

/** See JSONObject. */
public class JSONArray {

  final List<Object> l = new ArrayList<Object>();

  public JSONArray() {}

  public JSONArray(Collection<?> c) {
    l.addAll(c);
  }

  public JSONArray(String text) throws JSONException {
    Object o = new Parser(text).whole();
    if (!(o instanceof JSONArray)) throw new JSONException("not an array");
    l.addAll(((JSONArray) o).l);
  }

  public int length() {
    return l.size();
  }

  public JSONArray put(Object v) {
    l.add(v);
    return this;
  }

  public JSONArray put(int v) {
    return put((Object) v);
  }

  public JSONArray put(long v) {
    return put((Object) v);
  }

  public JSONArray put(double v) {
    return put((Object) v);
  }

  public JSONArray put(boolean v) {
    return put((Object) v);
  }

  public Object opt(int i) {
    return i >= 0 && i < l.size() ? l.get(i) : null;
  }

  private Object needed(int i) throws JSONException {
    if (i < 0 || i >= l.size()) throw new JSONException("No value at " + i);
    return l.get(i);
  }

  public Object get(int i) throws JSONException {
    return needed(i);
  }

  public String getString(int i) throws JSONException {
    return String.valueOf(needed(i));
  }

  public double getDouble(int i) throws JSONException {
    return Parser.number(needed(i), Double.NaN);
  }

  public int getInt(int i) throws JSONException {
    return (int) getDouble(i);
  }

  public long getLong(int i) throws JSONException {
    needed(i);
    return optLong(i);
  }

  public JSONObject getJSONObject(int i) throws JSONException {
    Object v = needed(i);
    if (!(v instanceof JSONObject)) throw new JSONException(i + " is not an object");
    return (JSONObject) v;
  }

  public JSONArray getJSONArray(int i) throws JSONException {
    Object v = needed(i);
    if (!(v instanceof JSONArray)) throw new JSONException(i + " is not an array");
    return (JSONArray) v;
  }

  public JSONObject optJSONObject(int i) {
    Object v = opt(i);
    return v instanceof JSONObject ? (JSONObject) v : null;
  }

  public JSONArray optJSONArray(int i) {
    Object v = opt(i);
    return v instanceof JSONArray ? (JSONArray) v : null;
  }

  public double optDouble(int i) {
    return optDouble(i, Double.NaN);
  }

  public double optDouble(int i, double d) {
    return Parser.number(opt(i), d);
  }

  public int optInt(int i) {
    return optInt(i, 0);
  }

  public int optInt(int i, int d) {
    return (int) optDouble(i, d);
  }

  public long optLong(int i) {
    return optLong(i, 0);
  }

  public long optLong(int i, long d) {
    Object v = opt(i);
    return v instanceof Number ? ((Number) v).longValue() : (long) optDouble(i, d);
  }

  public boolean optBoolean(int i) {
    return Boolean.TRUE.equals(opt(i));
  }

  public String optString(int i) {
    return optString(i, "");
  }

  public String optString(int i, String d) {
    Object v = opt(i);
    return v == null ? d : String.valueOf(v);
  }

  public String toString() {
    StringBuilder b = new StringBuilder("[");
    for (Object v : l) b.append(b.length() > 1 ? "," : "").append(Parser.text(v));
    return b.append(']').toString();
  }
}
