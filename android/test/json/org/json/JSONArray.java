package org.json;
import java.util.*;
public class JSONArray {
    final List<Object> l = new ArrayList<Object>();
    public JSONArray() { } public JSONArray(String s) { } public JSONArray(Collection c) { l.addAll(c); }
    public int length() { return l.size(); } public JSONArray put(Object v) { l.add(v); return this; } public JSONArray put(int v) { l.add(v); return this; } public JSONArray put(long v) { l.add(v); return this; } public JSONArray put(double v) { l.add(v); return this; }
    public Object opt(int i) { return i < l.size() ? l.get(i) : null; } public JSONObject getJSONObject(int i) { return (JSONObject) l.get(i); } public JSONObject optJSONObject(int i) { Object v = opt(i); return v instanceof JSONObject ? (JSONObject) v : null; }
    public JSONArray optJSONArray(int i) { Object v = opt(i); return v instanceof JSONArray ? (JSONArray) v : null; }
    public int optInt(int i) { Object v = opt(i); return v instanceof Number ? ((Number) v).intValue() : 0; } public int optInt(int i, int d) { Object v = opt(i); return v instanceof Number ? ((Number) v).intValue() : d; } public double optDouble(int i) { Object v = opt(i); return v instanceof Number ? ((Number) v).doubleValue() : Double.NaN; }
    public String optString(int i) { Object v = opt(i); return v == null ? "" : String.valueOf(v); }
}
