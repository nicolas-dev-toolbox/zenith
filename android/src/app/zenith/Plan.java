package app.zenith;

import java.util.Collection;

/** Quand relever le ciel, et qui a traversé le cercle entre deux relevés. Sans Android : simulé par test/Veille.java.
    Une observation = {est km, nord km, vitesse kt, cap, altitude m, temps ms, au sol 0 ou 1}. */
class Plan {

  static final double ZONE = 111,
    LARGE = 250; // 60 milles nautiques ; après une coupure, on regarde plus loin
  static final int E = 0,
    N = 1,
    GS = 2,
    TR = 3,
    ALT = 4,
    T = 5,
    SOL = 6,
    AN = 10,
    DEJA = 11;

  /** Secondes avant le prochain relevé. Un avion de croisière est prévisible : vu avant et après, son passage est reconstitué, inutile de le suivre. On ne revient plus tôt que pour ce qu'on ne peut pas prévoir.
        zone = rayon relevé (km) ; cap = délai maximal à cette heure (Rythme) ; pas = délai minimal voulu pour un avion bas, plus long quand il ne reste que des services limités ;
        o[AN] = 1 si ce passage peut donner une annonce : seul cas où l'on vise le moment exact ; o[DEJA] = 1 si son passage est déjà compté.
        Réglé sur le trafic réel des 23 et 24/12/2026 (test/rejeu.sh). */
  static double next(Collection<double[]> L, double r, double zone, double cap, double pas) {
    double best = Math.min((zone - r) / 0.28, cap); // rien de plus rapide que 0,28 km/s ne peut arriver du bord de la zone avant ce délai
    for (double[] o : L) {
      double d = Math.hypot(o[E], o[N]),
        p = Store.portee(o[ALT]);
      if (o.length > AN && o[AN] > 0 && o[SOL] == 0 && d > Store.PRES) {
        double t = Store.entry(o[E], o[N], o[GS], o[TR], Store.PRES * .97);
        if (t >= 0) best = Math.min(best, Math.max(15, t + 4));
      }
      if (o.length > DEJA && o[DEJA] > 0 && d > Store.PRES) continue; // déjà compté : plus rien à apprendre de lui
      if (d <= p) {
        if (o[SOL] == 0 && o[ALT] < 5000 && d <= Store.PRES) best = Math.min(best, pas);
        continue;
      } // bas et tout proche : il peut virer, on affine l'écart
      if (o[SOL] > 0) continue; // au sol : s'il décolle, sa route sera remontée (avant)
      if (o[ALT] < 5000 && d < 60 && o[GS] > 20) best = Math.min(best, Math.max(pas, reach(o, p) + 12)); // bas : il manœuvre
    }
    return Math.max(15, best);
  }

  /** Appareil vu pour la première fois alors qu'il s'éloigne : on remonte sa route. Appareil perdu de vue (coupure) : on la prolonge. En croisière, 15 min au plus ; bas, 2 min et 2 km de marge, car il peut tourner. */
  static double[] avant(double[] b, double depuis) {
    return droit(b, Math.min(depuis, b[ALT] > 5000 ? 900 : 120), -1);
  }

  static double[] apres(double[] a, double duree) {
    return a[SOL] > 0 ? null : droit(a, Math.min(duree, a[ALT] > 5000 ? 900 : 120), 1);
  }

  private static double[] droit(double[] o, double u, int sens) {
    double[] v = vit(o);
    double c = v[0] * v[0] + v[1] * v[1],
      s = -sens * (o[E] * v[0] + o[N] * v[1]);
    if (c < 1e-6 || s <= 0 || (o.length > 9 && o[9] > 0)) return null;
    u = Math.min(u, s / c);
    return new double[] {
      Math.hypot(o[E] + sens * v[0] * u, o[N] + sens * v[1] * u) + (o[ALT] > 5000 ? 0 : 2),
      o[T] + sens * u * 1000,
      o[ALT],
    };
  }

  /** Temps minimal pour atteindre le cercle, virage compris (30° d'inclinaison). */
  static double reach(double[] o, double r) {
    double d = Math.hypot(o[E], o[N]),
      v = ((Math.max(o[GS], 60) * 1.852) / 3600) * 1.1,
      go = (d - r) / v;
    double off =
      Math.abs(((((Math.toDegrees(Math.atan2(-o[E], -o[N])) - o[TR]) % 360) + 540) % 360) - 180) -
      Math.toDegrees(Math.asin(Math.min(1, r / d)));
    return off <= 0 ? go : Math.max(go, off / Math.min(5, 324 / (v * 1000)) + .7 * go);
  }

  /** Au plus près entre deux relevés du même appareil, sur la courbe qui respecte ses deux caps : {écart km, temps ms, altitude m}. */
  static double[] closest(double[] a, double[] b) {
    double dt = (b[T] - a[T]) / 1000,
      best = 1e9,
      at = b[T],
      alt = b[ALT];
    double[] va = vit(a),
      vb = vit(b);
    if (a[SOL] > 0) {
      double air = Math.min(dt, Math.max(5, b[ALT] / 16)),
        sol = Math.hypot(a[E], a[N]),
        d = Math.hypot(b[E], b[N]);
      if (sol < Store.RAYON - 1) return d < sol
        ? new double[] { d, b[T], b[ALT] }
        : new double[] { sol, b[T] - air * 1000, b[ALT] / 2 }; // aéroport dans le cercle
      double[] c = droit(b, air, -1);
      return c != null && c[0] < d ? c : new double[] { d, b[T], b[ALT] };
    } // il roulait encore : seul ce qu'il a volé compte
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

  /** Vitesse (nœuds) et cap, tirés des deux dernières positions quand le service ne les donne pas : {vitesse, cap, 1 si inconnus}.
        Inconnus : on suppose un avion de ligne qui vient droit sur l'utilisateur, pour relever tôt plutôt que le rater. L'ancienne observation, si elle était supposée, est corrigée. */
  static double[] allure(double[] p, double e, double n, double t, double gs, double tr) {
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
