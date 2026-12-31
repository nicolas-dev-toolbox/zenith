// Engines: real recordings (FlightGear, GPL licence), chosen by aircraft. The speed of the engine sets the pitch, the lever sets the strength.
const FILES = {},
  KIT = {
    /* [file, volume and playback speed from r = engine speed, g = throttle] */
    piston: [
      ['piston-idle', (r, g) => 0.8 * r * Math.max(0, 1 - g * 1.7), (r, g) => 0.55 + 0.45 * r + g * 0.5],
      ['piston', (r, g) => 0.12 * r + 0.75 * g * r, (r, g) => 0.5 + 0.22 * r + g * 0.36],
    ],
    turboprop: [
      ['piston', (r, g) => 0.16 * r + 0.55 * g * r, (r, g) => 0.72 + 0.2 * r + g * 0.3],
      ['turbine', (r, g) => 0.13 * r + 0.16 * g, (r, g) => 0.45 + 0.4 * r + g * 0.2],
    ],
    jet: [
      ['jet', (r, g) => 0.22 * r + 0.75 * g * r, (r, g) => 0.5 + 0.28 * r + g * 0.5],
      ['turbine', (r, g) => 0.1 * r + 0.08 * g, (r, g) => 0.5 + 0.3 * r + g * 0.42],
    ],
    heli: [
      ['rotor', (r, g) => 0.75 * r * r + 0.3 * g * r, (r, g) => 0.35 + 0.63 * r + g * 0.05],
      ['turbine', (r, g) => 0.2 * Math.sqrt(r) + 0.06 * g, (r, g) => 0.4 + 0.52 * r + g * 0.05],
    ],
  },
  AIR = [
    ['wind', 0],
    ['roll', 0],
  ];
let M = null;
const load = (ac, f) =>
  (FILES[f] ||= fetch('sounds/' + f + '.mp3')
    .then((r) => r.arrayBuffer())
    .then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
    .catch(() => {
      delete FILES[f];
      return null;
    }));
export function preload(ac, kind) {
  for (const [f] of [...KIT[kind], ...AIR]) load(ac, f);
  if (kind === 'piston') load(ac, 'start');
}
export function motor(ac, kind) {
  stopMotor(ac);
  const out = ac.createGain(),
    m = (M = { kind, out, L: [], air: {} });
  out.gain.value = 0.2;
  out.connect(ac.destination);
  const add = async (f) => {
    const b = await load(ac, f);
    if (!b || M !== m) return null;
    const s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = b;
    s.loop = true;
    s.loopStart = b.duration / 3;
    s.loopEnd = (b.duration * 2) / 3;
    g.gain.value = 0;
    s.connect(g).connect(out);
    s.start(0, b.duration / 3);
    return { s, g };
  };
  for (const [f, v, p] of KIT[kind]) add(f).then((q) => q && m.L.push({ ...q, v, p }));
  for (const [f] of AIR) add(f).then((q) => q && (m.air[f] = q));
  if (kind === 'piston')
    load(ac, 'start').then((b) => {
      if (!b || M !== m) return;
      const s = ac.createBufferSource(),
        g = ac.createGain();
      s.buffer = b;
      g.gain.value = 0.5;
      s.connect(g).connect(out);
      s.start();
    });
}
/* r: engine speed 0 to 1, g: throttle 0 to 1, v: speed 0 to 1, ground: rolling */
export function drive(ac, r, g, v = 0, ground = 0, vol = 1) {
  if (!M) return;
  const t = ac.currentTime;
  for (const o of M.L) {
    o.g.gain.setTargetAtTime(vol * o.v(r, g), t, 0.1);
    o.s.playbackRate.setTargetAtTime(o.p(r, g), t, 0.12);
  }
  const w = M.air.wind,
    q = M.air.roll;
  if (w) {
    w.g.gain.setTargetAtTime(vol * Math.min(0.5, v * v * 0.42), t, 0.15);
    w.s.playbackRate.setTargetAtTime(0.7 + v * 0.5, t, 0.2);
  }
  if (q) {
    q.g.gain.setTargetAtTime(vol * ground * Math.min(0.6, v * 1.1), t, 0.05);
    q.s.playbackRate.setTargetAtTime(0.6 + v * 0.7, t, 0.1);
  }
}
/* Cut: the speed falls like a real engine that stops. */
export function stopMotor(ac) {
  if (!M) return;
  const m = M,
    t = ac.currentTime;
  M = null;
  for (const o of m.L) {
    o.g.gain.setTargetAtTime(0, t, 0.7);
    o.s.playbackRate.setTargetAtTime(0.25, t, 0.9);
  }
  for (const k in m.air) m.air[k].g.gain.setTargetAtTime(0, t, 0.15);
  setTimeout(() => {
    for (const o of [...m.L, ...Object.values(m.air)])
      try {
        o.s.stop();
      } catch (e) {
        /* already stopped */
      }
    m.out.disconnect();
  }, 4000);
}
