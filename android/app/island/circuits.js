import * as O from './things.js';
import * as T from 'three';
import { $, escapeText, icon, toast } from './base.js';
import { fade, stick } from './character.js';
import { perf } from './courses.js';
import { land, lever, takeoff } from './flight.js';
import { happened, todo } from './goals.js';
import { svg } from './icons.js';
import { landMap, onMap, showSea } from './map.js';
import { fetchExpo, shown } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { closeSheet, panel } from './panels.js';
import { burst } from './particles.js';
import { challengesHtml, publish, rivals } from './rivals.js';
import { game, save } from './saved.js';
import { SHAPES, plots } from './shaping.js';
import { PANELS } from './sheets.js';
import { chime, tone } from './sounds.js';
import { scene } from './stage.js';

/* Timed circuits: the same rings for everyone, above the sea, so that times compare on the same aircraft. */
export const CIRCUITS = ['The big loop', 'The slalom', 'The waves', 'Wave skimming', 'The spiral'];
export const MEDAL = ['', 'Bronze', 'Silver', 'Gold'];
export const secs = (t) => t.toFixed(1).replace('.', COMMA) + ' s';
export function circuit(k, n) {
  const c = EXPO[k].cat,
    span = c === 'heli' ? 3.3 : c === 'liner' ? 5.6 : 4.8,
    N0 = c === 'liner' ? 9 : 11,
    size = c === 'heli' ? 5.5 : c === 'light' ? 6.5 : c === 'special' ? 9.5 : 20,
    /* Wider than the path was drawn for: the way, and so the times already flown, stay the same. */
    open = c === 'liner' ? 24 : size * 1.35,
    wide = c === 'liner' ? 13 : c === 'special' ? 24 : c === 'light' ? 27 : 17,
    a0 = 0.6 + n * 1.1,
    out = [];
  for (let i = 0; i < N0; i++) {
    const u = i / (N0 - 1),
      a = a0 + u * span,
      alt1 = i % 2 ? 1 : -1,
      r = Math.max(292, perf(k).r * 1.55) + (n === 1 ? alt1 * wide : n === 4 ? 34 - 68 * u : Math.sin(i * 1.4) * 9),
      y =
        n === 2
          ? alt1 > 0
            ? 44
            : 13 + size
          : n === 3
            ? size + 4 + Math.sin(i) * 1.5
            : n === 4
              ? 16 + size + 52 * u
              : 26 + 9 * Math.sin(i * 1.7);
    out.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      y,
      on: 1,
      s: open / 5.4,
    });
  }
  out.forEach((p, i) => {
    const a = out[Math.max(0, i - 1)],
      b = out[Math.min(N0 - 1, i + 1)];
    p.a = Math.atan2(b.x - a.x, b.z - a.z);
  });
  let len = 0;
  for (let i = 1; i < N0; i++)
    len += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y, out[i].z - out[i - 1].z);
  const v = perf(k).v * (c === 'heli' ? 0.97 : c === 'liner' ? 1.02 : 1.42);
  return {
    rings: out,
    size: open,
    gold: len / v,
    len,
  };
}
export const medalOf = (k, n, t) => {
  const g = circuit(k, n).gold;
  return t <= g ? 3 : t <= g * 1.15 ? 2 : t <= g * 1.45 ? 1 : 0;
};
export const recOf = (k, n) => (game.rec ||= {})[k + '|' + n];
now.ghost = null;
now.trail = [];
/* The best run, transparent, flies along. */
function showGhost(k, r) {
  const m = shown[k].clone(true),
    mt = new T.MeshBasicMaterial({
      color: '#bfeaff',
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
  m.traverse((q) => {
    if (q.isMesh) {
      if (q.material.isShaderMaterial) q.visible = false;
      else q.material = mt;
      q.castShadow = false;
    }
  });
  m.visible = false;
  scene.add(m);
  now.ghost = {
    m,
    g: r.g,
  };
}
/* Already in the air, in line with the first ring. */
function flyingStart(f, pf, a) {
  const back = f.heli ? 45 : Math.max(75, pf.v * 3.2),
    o = f.p.m.position;
  f.yaw = f.hd = a.a;
  o.set(a.x - Math.sin(a.a) * back, a.y, a.z - Math.cos(a.a) * back);
  f.air = true;
  f.t = 9;
  f.v = pf.v;
  f.pitch = f.ga = f.roll = 0;
  f.up = 0;
  f.p.m.rpm = 1;
  f.cut = 1;
  if (f.heli) {
    f.vx = f.vz = 0;
  } else {
    lever(0.72);
    f.pw = 0.72;
  }
}
export function race(k, n) {
  if (now.flight) land(0);
  if (!game.fleet.includes(k)) return;
  closeSheet();
  if (!shown[k]) {
    fetchExpo(k);
    toast('The aircraft is coming, one moment');
    return setTimeout(() => shown[k] && race(k, n), 900);
  }
  const was = game.dmg?.[k];
  if (was) delete game.dmg[k];
  takeoff(
    {
      m: shown[k],
      k,
      heli: !!shown[k].heli,
    },
    'free',
  );
  if (was) game.dmg[k] = 1;
  const f = now.flight,
    C = circuit(k, n),
    a = C.rings[0],
    pf = perf(k);
  f.kind = 'timed';
  f.race = {
    n,
    hold: 3.2,
    t: 0,
    on: 0,
  };
  f.m = f.p.m;
  now.rings = C.rings;
  now.courseInfo = {
    c: EXPO[k].cat,
    name: CIRCUITS[n],
    n: C.rings.length,
    t: 0,
    best: C.gold,
    on: 0,
    size: C.size,
  };
  flyingStart(f, pf, a);
  fade();
  now.trail = [];
  const r = recOf(k, n);
  if (now.ghost) scene.remove(now.ghost.m);
  now.ghost = null;
  if (r && r.g) {
    showGhost(k, r);
  }
  todo();
}
export function raceTick(f, dt) {
  const r = f.race;
  if (r.hold > 0) {
    const a = Math.ceil(r.hold);
    r.hold -= dt;
    const b = Math.ceil(r.hold);
    if (a !== b) {
      big(b > 0 ? String(b) : 'Go!');
      tone(b > 0 ? 440 : 880, 0, b > 0 ? 0.15 : 0.5, 0.09, 'triangle');
    }
    return true;
  }
  if (r.end) return false;
  if (now.courseInfo.on && !r.on) {
    r.on = 1;
    r.t = 0;
  }
  if (r.on) {
    r.t += dt;
    const i = Math.floor(r.t * 5);
    if (now.trail.length <= i && i < 1500) {
      const o = f.p.m.position;
      now.trail.push([o.x, o.y, o.z, f.yaw * 57, f.pitch * 57, f.roll * 57].map(Math.round));
    }
    if (now.ghost) {
      const u = r.t * 5,
        j = Math.floor(u),
        a = now.ghost.g[j],
        b = now.ghost.g[j + 1];
      now.ghost.m.visible = !!b;
      if (b) {
        const w = u - j,
          L = (i) => a[i] + (b[i] - a[i]) * w;
        now.ghost.m.position.set(L(0), L(1), L(2));
        now.ghost.m.rotation.set(-L(4) / 57, Math.abs(b[3] - a[3]) > 180 ? b[3] / 57 : L(3) / 57, L(5) / 57, 'YXZ');
      }
    }
  }
  return false;
}
now.bigT = 0;
export function big(t) {
  const e = $('big');
  e.textContent = t;
  e.hidden = false;
  e.style.animation = 'none';
  void e.offsetWidth;
  e.style.animation = '';
  clearTimeout(now.bigT);
  now.bigT = setTimeout(() => {
    e.hidden = true;
  }, 950);
}
export function finish(f) {
  const r = f.race,
    k = f.k,
    n = r.n,
    t = r.t;
  r.end = 1;
  if (r.miss * 2 > now.courseInfo.n) {
    toast('Too many rings missed, starting again');
    setTimeout(() => now.flight === f && race(k, n), 1200);
    return;
  }
  const old = recOf(k, n),
    m = medalOf(k, n, t),
    first = !old,
    rec = first || t < old.t,
    up = m > (old ? medalOf(k, n, old.t) : 0);
  if (rec) {
    publish(k, n, Math.round(t * 100) / 100);
    game.rec[k + '|' + n] = {
      t: Math.round(t * 100) / 100,
      d: Date.now(),
      g: now.trail,
    };
    const L = Object.values(game.rec)
      .filter((q) => q.g)
      .sort((a, b) => b.d - a.d);
    L.slice(8).forEach((q) => {
      delete q.g;
    });
  }
  let xp = 2;
  if (up) xp = [2, 6, 10, 16][m];
  else if (rec) xp = 4;
  game.xp += xp;
  if (up) for (const q in O.MATS) game.mat[q] = (game.mat[q] || 0) + m;
  save();
  happened('timed');
  chime(m);
  burst(f.p.m.position.x, f.p.m.position.y, f.p.m.position.z, 60, ['#ffd24a', '#ffffff', game.co[1]], 16, 1);
  setTimeout(() => {
    if (now.flight !== f || f.crash) return;
    stick.x = stick.y = 0;
    f.pause = 1;
    $('gift').innerHTML =
      `<div class="gc" style="--r:${['#7b8b92', '#b0713a', '#8d9aa3', '#d9a21b'][m]}"><small>${CIRCUITS[n]}, ${EXPO[k].n}</small><b class="chr">${secs(t)}</b><em>${m ? MEDAL[m] : rec ? 'Record' : 'Finished'}</em><p>${rec ? (first ? 'First time recorded' : PHR('New record, {0} faster', secs(old.t - t))) : PHR('Your record: {0}', secs(old.t))}</p>${m < 3 ? `<p class="nt">${PHR('{0}: {1}', MEDAL[m + 1], secs(circuit(k, n).gold * [1.45, 1.15, 1][m]))}</p>` : ''}<div class="ms"><span>${icon('xp')}+${xp}</span>${
        up
          ? Object.keys(O.MATS)
              .map((q) => `<span>${icon(q)}+${m}</span>`)
              .join('')
          : ''
      }</div><div class="gb"><button class="btn" data-g="re">Again</button><button class="btn alt" data-g="li">Circuits</button></div></div>`;
    $('gift').hidden = false;
    $('gift').onclick = (e) => {
      const b = e.target.closest('[data-g]');
      if (!b) return;
      $('gift').hidden = true;
      if (b.dataset.g === 're') race(k, n);
      else {
        land(0);
        now.current = k;
        panel('circuits');
      }
    };
  }, 1100);
}
export const COMMA = (1.5).toLocaleString(document.documentElement.lang || 'fr').charAt(1);
PANELS.circuits = () => {
  if (!game.fleet.includes(now.current)) now.current = game.fleet[0];
  if (!now.current)
    return `<h2>${svg('circuits')}Circuits</h2><p>First bring in an aircraft from your cards.</p><button class="btn" data-p="cards">My cards</button>`;
  return `<h2>${svg('circuits')}Circuits</h2><p>The same rings for everyone. Flying start: the clock starts at the first ring.</p>${challengesHtml()}<div class="ch">${game.fleet.map((k) => `<button data-cx="${k}" class="${k === now.current ? 'on' : ''}">${EXPO[k].n}</button>`).join('')}</div>${CIRCUITS.map(
    (c, n) => {
      const r = recOf(now.current, n),
        m = r ? medalOf(now.current, n, r.t) : 0,
        g = circuit(now.current, n).gold,
        L = [
          ...(r
            ? [
                {
                  n: 'You',
                  t: r.t,
                  me: 1,
                },
              ]
            : []),
          ...rivals(now.current, n),
        ].sort((a, b) => a.t - b.t);
      return `<div class="ct"><i class="md m${m}"></i><span><b>${c}</b><small>${r ? secs(r.t) + '. ' + (m < 3 ? PHR('{0}: {1}', MEDAL[m + 1], secs(g * [1.45, 1.15, 1][m])) : 'Gold medal') : PHR('Not flown yet. Gold: {0}', secs(g))}</small>${
        L.length > 1
          ? `<ol>${L.slice(0, 4)
              .map((q) => `<li class="${q.me ? 'me' : ''}">${escapeText(q.n)} <b>${secs(q.t)}</b></li>`)
              .join('')}</ol>`
          : ''
      }</span><button class="btn" data-ra="${n}">${r ? 'Beat' : 'Race'}</button>${r ? `<button class="lk" data-cq="${n}">Challenge a friend</button>` : ''}</div>`;
    },
  ).join('')}`;
};
/** Another choice on the page of the extension. */
export function extensionClick(d) {
  if (d.side) now.extension[0] = +d.side;
  else if (d.shape) now.extension[1] = d.shape;
  else return false;
  return true;
}
PANELS.extend = () => {
  const shape = now.extension[1],
    spots = plots(shape),
    side = Math.min(now.extension[0], spots.length - 1),
    p = spots[side],
    room = !!p;
  now.extension[0] = Math.max(0, side);
  showSea(spots);
  return `<h2>${svg('island')}New land</h2><p>It rises from the sea, next to your island. Nothing you have built moves. Choose where:</p>${landMap(
    p,
    spots
      .map(
        (q, i) =>
          `<button class="spot ${i === side ? 'on' : ''} " data-side="${i}" style="${onMap({ x: q.cx, z: q.cz })}" aria-label="${PHR('Place {0}', i + 1)}">${svg(i === side ? 'check' : 'add')}</button>`,
      )
      .join(''),
  )}<h3>With what?</h3><div class="mt">${Object.entries(SHAPES)
    .map(
      ([k, q]) =>
        `<button data-shape="${k}" class="${shape === k ? 'pick' : ''}"><b>${q[0]}</b><small>${q[1]}</small></button>`,
    )
    .join(
      '',
    )}</div>${room ? '' : '<p class="nt">Your island now fills the whole sea.</p>'}<div class="gb"><button class="btn" id="exg" ${room ? '' : 'disabled'}>Add this land</button></div>`;
};
