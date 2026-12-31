/* The collection of a phone that has been watching for weeks, old entries included. Runs in the page (its text is sent there) or here. */
module.exports = function filledCollection() {
  const now = Date.now(),
    day = 864e5,
    col = { r: 3, t: {}, a: {}, p: {}, s: {}, v: {}, g: { med: 3, q: [] }, f: {} },
    met = [
      ['A320', 'EZY12AB', 'EZY'],
      ['B738', 'RYR45CD', 'RYR'],
      ['A21N', 'AFR67EF', 'AFR'],
      ['EC45', 'SAMU13', ''],
      ['', '', ''],
    ],
    add = (kind, id, t, more) => {
      const e = (col[kind][id] = col[kind][id] || { n: 0, f: t, l: t, ...more });
      e.n++;
      e.f = Math.min(e.f, t);
      e.l = Math.max(e.l, t);
    };
  for (let i = 0; i < 120; i++) {
    const [type, call, airline] = met[i % met.length],
      t = now - i * 0.6 * day;
    col.v['4b' + i] = {
      type,
      call,
      reg: 'X-' + i,
      n: 1 + (i % 3),
      f: t,
      l: t,
      d: i % 7 ? (i % 24) + 0.4 : undefined,
    };
    if (type) add('t', type, t, { d: 3 });
    if (airline) add('a', airline, t, { d: 3 });
    if (airline) add('p', airline + '-' + type, t);
  }
  add('s', '25544', now - 40 * day, { name: 'ISS', kind: 'station' });
  /* Entries as very old versions left them. */
  col.v.old = { type: 'A320', call: '', n: 1 };
  col.t.C172 = { n: 1 };
  return col;
};
