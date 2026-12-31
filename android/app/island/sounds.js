import { rand } from './base.js';
import { motor, stopMotor } from './motor.js';
import { EXPO } from './museum.js';
import { now } from './now.js';

/* Sounds */
now.audio = null;
now.mute = false;
now.engineOn = 0;
now.seaGain = null;
now.windGain = null;
export function sound() {
  if (now.audio || now.mute) return;
  try {
    now.audio = new (window.AudioContext || window.webkitAudioContext)();
    const n = now.audio.createBuffer(1, now.audio.sampleRate * 3, now.audio.sampleRate),
      d = n.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      l = l * 0.985 + (rand() * 2 - 1) * 0.12;
      d[i] = l;
    }
    const mk = (f, q, v) => {
      const s = now.audio.createBufferSource(),
        b = now.audio.createBiquadFilter(),
        g = now.audio.createGain();
      s.buffer = n;
      s.loop = true;
      b.type = 'lowpass';
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.value = v;
      s.connect(b).connect(g).connect(now.audio.destination);
      s.start();
      return g;
    };
    now.seaGain = mk(700, 0.3, 0.1);
    now.windGain = mk(420, 3, 0.03);
  } catch (e) {
    now.audio = null;
  }
}
export const tone = (f, t = 0, d = 0.5, v = 0.08, ty = 'sine') => {
  if (!now.audio || now.mute) return;
  const o = now.audio.createOscillator(),
    g = now.audio.createGain(),
    a = now.audio.currentTime + t;
  o.type = ty;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, a);
  g.gain.linearRampToValueAtTime(v, a + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0004, a + d);
  o.connect(g).connect(now.audio.destination);
  o.start(a);
  o.stop(a + d + 0.05);
};
export const chime = (n) =>
  [523, 659, 784, 1047, 1319].slice(0, n + 2).forEach((f, i) => tone(f, i * 0.09, 0.9, 0.07, 'triangle'));
/* A browser only lets sound play after a real tap has ended. */
for (const e of ['pointerup', 'touchend', 'keydown'])
  addEventListener(
    e,
    () => {
      sound();
      if (now.audio && now.audio.state === 'suspended' && !now.mute) now.audio.resume();
    },
    {
      passive: true,
    },
  );
export const engineOf = (k) => EXPO[k].engine || 'piston';
export function playSound(k, v) {
  if (k === 'engine') {
    if (!now.audio) return;
    if (v) {
      motor(now.audio, engineOf(v));
      now.engineOn = 1;
    } else {
      stopMotor(now.audio);
      now.engineOn = 0;
    }
  } else if (k === 'open') {
    tone(220, 0, 0.12, 0.1, 'square');
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.25 + i * 0.07, 0.6, 0.07, 'triangle'));
  } else if (k === 'boom') {
    tone(70, 0, 0.9, 0.3, 'sawtooth');
    tone(46, 0.02, 1.3, 0.3, 'triangle');
  } else if (k === 'thud') tone(90, 0, 0.25, 0.16);
  else if (k === 'put') {
    tone(330, 0, 0.12, 0.09, 'triangle');
    tone(494, 0.07, 0.25, 0.08, 'triangle');
  } else if (k === 'craft') [0, 0.11, 0.22].forEach((t, i) => tone(240 + i * 90, t, 0.1, 0.08, 'square'));
}
/* Loop */
