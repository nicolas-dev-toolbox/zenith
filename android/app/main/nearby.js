/* Models that the services see around, but that never came into the circle: what is most likely to be found next. */
const KEPT = 30 * 864e5,
  SEEN_AGAIN = 6 * 36e5;
let counted = {};

/* Col.game().nb = {type: [aircraft met, last time, nearest distance in km]}. A model that becomes owned leaves the list. */
export function noteNearby(targets) {
  const nearby = (Col.game().nb = Col.game().nb || {}),
    now = Date.now();
  let changed = false;
  targets.forEach((p) => {
    if (!p.type || !GLO[p.type] || p.sonde || !p.lk || Col.eu(p.type)) return;
    const known = nearby[p.type],
      km = Math.round(p.lk.d);
    if (known && counted[p.id] > now - SEEN_AGAIN && !(km < known[2])) return;
    const again = counted[p.id] > now - SEEN_AGAIN;
    if (!again) counted[p.id] = now;
    nearby[p.type] = [(known ? known[0] : 0) + (again ? 0 : 1), now, Math.min(km, known ? known[2] : km)];
    changed = true;
  });
  Object.keys(nearby).forEach((type) => {
    if (!Col.eu(type) && nearby[type][1] > now - KEPT) return;
    delete nearby[type];
    changed = true;
  });
  if (changed) Col.save();
}
