package org.json;
import java.util.*;
/** Mini-version pour les tests seulement (android.jar n'a que des coquilles vides). */
public class JSONObject {
    final Map<String, Object> m = new LinkedHashMap<String, Object>();
    public java.util.Iterator<String> keys() { return m.keySet().iterator(); } public JSONObject getJSONObject(String k) { return (JSONObject) m.get(k); }
    public JSONObject() { } public JSONObject(String s) { }
    public JSONObject put(String k, Object v) { m.put(k, v); return this; } public JSONObject put(String k, int v) { m.put(k, v); return this; } public JSONObject put(String k, long v) { m.put(k, v); return this; } public JSONObject put(String k, double v) { m.put(k, v); return this; } public JSONObject put(String k, boolean v) { m.put(k, v); return this; }
    public boolean has(String k) { return m.containsKey(k); } public Object remove(String k) { return m.remove(k); } public Object opt(String k) { return m.get(k); }
    public String optString(String k) { return optString(k, ""); } public String optString(String k, String d) { Object v = m.get(k); return v == null ? d : String.valueOf(v); }
    public double optDouble(String k) { return optDouble(k, Double.NaN); } public double optDouble(String k, double d) { Object v = m.get(k); return v instanceof Number ? ((Number) v).doubleValue() : d; }
    public int optInt(String k) { return optInt(k, 0); } public int optInt(String k, int d) { return (int) optDouble(k, d); } public long optLong(String k) { return optLong(k, 0); } public long optLong(String k, long d) { return (long) optDouble(k, d); }
    public boolean optBoolean(String k) { return optBoolean(k, false); } public boolean optBoolean(String k, boolean d) { Object v = m.get(k); return v instanceof Boolean ? (Boolean) v : d; }
    public double getDouble(String k) { return optDouble(k); } public String getString(String k) { return optString(k); }
    public JSONObject optJSONObject(String k) { Object v = m.get(k); return v instanceof JSONObject ? (JSONObject) v : null; } public JSONArray optJSONArray(String k) { Object v = m.get(k); return v instanceof JSONArray ? (JSONArray) v : null; }
}
