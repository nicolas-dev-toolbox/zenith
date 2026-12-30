package app.zenith;

import android.content.Context;

/** The aircraft service that sees the most, place by place. Same rule in main/best-service.js and SkyWatch.swift. */
class BestService {

  private static final int PLACES = 40;
  /** "place:service;place:service", the latest first. */
  private static String known;

  private static String placeOf(double lat, double lon) {
    return Math.round(lat / 3) + "," + Math.round(lon / 3);
  }

  private static String read() {
    Context c = Quota.ctx;
    if (known == null) known = c == null ? "" : Store.p(c).getString("bestService", "");
    return known;
  }

  /** Service to ask first here: 0, the one with the largest budget, unless another one has proved better. */
  static synchronized int at(double lat, double lon, int count) {
    String place = placeOf(lat, lon) + ":";
    for (String entry : read().split(";")) if (entry.startsWith(place)) {
      int i = Integer.parseInt(entry.substring(place.length()));
      return i < count ? i : 0;
    }
    return 0;
  }

  /** Service 0 is not written down: it is the rule when nothing is known. */
  static synchronized void remember(double lat, double lon, int service) {
    String place = placeOf(lat, lon) + ":";
    StringBuilder b = new StringBuilder(service > 0 ? place + service : "");
    int n = 1;
    for (String entry : read().split(";")) if (entry.length() > 0 && !entry.startsWith(place) && n++ < PLACES) b
      .append(b.length() > 0 ? ";" : "")
      .append(entry);
    if (b.toString().equals(known)) return;
    known = b.toString();
    if (Quota.ctx != null) Store.p(Quota.ctx)
      .edit()
      .putString("bestService", known)
      .apply();
  }
}
