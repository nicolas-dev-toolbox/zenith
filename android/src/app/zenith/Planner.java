package app.zenith;

import java.util.Collection;

/**
 * When to read the sky, and who crossed the circle between two readings. No Android here: simulated by the watch test.
 * An observation = {east km, north km, speed kt, heading, altitude m, time ms, on the ground 0 or 1}.
 */
class Planner {

  static final double ZONE = 111,
    LARGE = 250; // 60 nautical miles; after an interruption, look further.
  static final int E = 0,
    N = 1,
    GS = 2,
    TR = 3,
    ALT = 4,
    T = 5,
    SOL = 6,
    AN = 10,
    COUNTED = 11;

  /**
   * Seconds before the next reading. A cruising aircraft is predictable: seen before and after, its pass is rebuilt, no need to follow it. Come back sooner only for what cannot be predicted.
   * zone = radius read (km); cap = longest delay at this hour (Rhythm); shortest = shortest delay wanted for a low aircraft, longer when only limited services are left;
   * o[AN] = 1 if this pass can give a notification: the only case where the exact moment is aimed at; o[DEJA] = 1 if its pass is already counted.
   * Tuned on real traffic of 23 and 24 December 2026.
   */
  static double next(Collection<double[]> L, double r, double zone, double cap, double shortest) {
    double best = Math.min((zone - r) / 0.28, cap); // Nothing faster than 0.28 km/s can arrive from the edge of the zone before this delay.
    for (double[] o : L) {
      double d = Math.hypot(o[E], o[N]),
        p = Store.reachKm(o[ALT]);
      if (o.length > AN && o[AN] > 0 && o[SOL] == 0 && d > Store.CLOSE_KM) {
        double t = Store.entry(o[E], o[N], o[GS], o[TR], Store.CLOSE_KM * .97);
        if (t >= 0) best = Math.min(best, Math.max(15, t + 4));
      }
      if (o.length > COUNTED && o[COUNTED] > 0 && d > Store.CLOSE_KM) continue; // Already counted: nothing more to learn from it.
      if (d <= p) {
        if (o[SOL] == 0 && o[ALT] < 5000 && d <= Store.CLOSE_KM) best = Math.min(best, shortest);
        continue;
      } // Low and very close: it can turn, refine the distance.
      if (o[SOL] > 0) continue; // On the ground: if it takes off, its route will be traced back.
      if (o[ALT] < 5000 && d < 60 && o[GS] > 20) best = Math.min(best, Math.max(shortest, reach(o, p) + 12)); // Low: it is manoeuvring.
    }
    return Math.max(15, best);
  }

  /** Aircraft first seen while moving away: trace its route back. Aircraft lost from sight (interruption): extend it. Cruising, 15 min at most; low, 2 min and a 2 km margin, because it can turn. */
  static double[] earlier(double[] b, double elapsed) {
    return straightAhead(b, Math.min(elapsed, b[ALT] > 5000 ? 900 : 120), -1);
  }

  static double[] after(double[] a, double seconds) {
    return a[SOL] > 0 ? null : straightAhead(a, Math.min(seconds, a[ALT] > 5000 ? 900 : 120), 1);
  }

  private static double[] straightAhead(double[] o, double u, int direction) {
    double[] v = vit(o);
    double c = v[0] * v[0] + v[1] * v[1],
      s = -direction * (o[E] * v[0] + o[N] * v[1]);
    if (c < 1e-6 || s <= 0 || (o.length > 9 && o[9] > 0)) return null;
    u = Math.min(u, s / c);
    return new double[] {
      Math.hypot(o[E] + direction * v[0] * u, o[N] + direction * v[1] * u) + (o[ALT] > 5000 ? 0 : 2),
      o[T] + direction * u * 1000,
      o[ALT],
    };
  }

  /** Shortest time to reach the circle, turn included (30° bank). */
  static double reach(double[] o, double r) {
    double d = Math.hypot(o[E], o[N]),
      v = ((Math.max(o[GS], 60) * 1.852) / 3600) * 1.1,
      go = (d - r) / v;
    double off =
      Math.abs(((((Math.toDegrees(Math.atan2(-o[E], -o[N])) - o[TR]) % 360) + 540) % 360) - 180) -
      Math.toDegrees(Math.asin(Math.min(1, r / d)));
    return off <= 0 ? go : Math.max(go, off / Math.min(5, 324 / (v * 1000)) + .7 * go);
  }

  /** Closest point between two readings of the same aircraft, on the curve that respects both headings: {distance km, time ms, altitude m}. */
  static double[] closest(double[] a, double[] b) {
    double dt = (b[T] - a[T]) / 1000,
      best = 1e9,
      at = b[T],
      alt = b[ALT];
    double[] va = vit(a),
      vb = vit(b);
    if (a[SOL] > 0) {
      double air = Math.min(dt, Math.max(5, b[ALT] / 16)),
        landed = Math.hypot(a[E], a[N]),
        d = Math.hypot(b[E], b[N]);
      if (landed < Store.RADIUS - 1) return d < landed
        ? new double[] { d, b[T], b[ALT] }
        : new double[] { landed, b[T] - air * 1000, b[ALT] / 2 }; // Airport inside the circle.
      double[] c = straightAhead(b, air, -1);
      return c != null && c[0] < d ? c : new double[] { d, b[T], b[ALT] };
    } // It was still taxiing: only what it flew counts.
    int n = (int) Math.max(8, Math.min(240, dt));
    for (int i = 0; i <= n; i++) {
      double u = (double) i / n,
        u2 = u * u,
        u3 = u2 * u,
        h0 = 2 * u3 - 3 * u2 + 1,
        h1 = u3 - 2 * u2 + u,
        h2 = 3 * u2 - 2 * u3,
        h3 = u3 - u2;
      double x = h0 * a[E] + h1 * dt * va[0] + h2 * b[E] + h3 * dt * vb[0],
        y = h0 * a[N] + h1 * dt * va[1] + h2 * b[N] + h3 * dt * vb[1],
        d = Math.hypot(x, y);
      if (d < best) {
        best = d;
        at = a[T] + u * (b[T] - a[T]);
        alt = a[ALT] + u * (b[ALT] - a[ALT]);
      }
    }
    return new double[] { best, at, alt };
  }

  /**
   * Speed (knots) and heading, from the last two positions when the service does not give them: {speed, heading, 1 if unknown}.
   * Unknown: assume an airliner coming straight at the user, to read early rather than miss it. The previous observation, if it was assumed, is corrected.
   */
  static double[] speedAndTrack(double[] p, double e, double n, double t, double gs, double tr) {
    double v = -1,
      c = 0,
      dt = p == null ? 0 : (t - p[T]) / 1000;
    if (dt >= 5 && dt < 480) {
      v = ((Math.hypot(e - p[E], n - p[N]) / dt) * 3600) / 1.852;
      c = (Math.toDegrees(Math.atan2(e - p[E], n - p[N])) + 360) % 360;
      if (v > 900) v = -1;
    }
    if (v >= 0 && p.length > 9 && p[9] > 0) {
      p[GS] = v;
      p[TR] = c;
      p[9] = 0;
    }
    if (gs > 0 && tr >= 0) return new double[] { gs, tr, 0 };
    if (v >= 0) return new double[] { gs > 0 ? gs : v, tr >= 0 ? tr : c, 0 };
    if (gs == 0 && tr >= 0) return new double[] { 0, tr, 0 };
    return new double[] { gs > 0 ? gs : 450, tr >= 0 ? tr : (Math.toDegrees(Math.atan2(-e, -n)) + 360) % 360, 1 };
  }

  private static double[] vit(double[] o) {
    double v = (o[GS] * 1.852) / 3600,
      k = Math.toRadians(o[TR]);
    return new double[] { v * Math.sin(k), v * Math.cos(k) };
  }
}
