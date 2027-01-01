import * as O from './things.js';
import { $, toast } from './base.js';
import { cut, player } from './character.js';
import { select } from './gestures.js';
import { happened } from './goals.js';
import { level } from './level.js';
import { pic, shown } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { closeSheet, keepY, panel, put } from './panels.js';
import { settle, sync } from './placed.js';
import { plantAll } from './plants.js';
import { game, save } from './saved.js';
import { chime, playSound } from './sounds.js';
import { eye } from './stage.js';

/** A part is there, the machine still needs it, and there is enough metal. */
export const canFit = (k) => game.part[k] > 0 && (game.mus[k] || 0) < 5 && (game.mat.metal || 0) >= 2;
export function mount(k) {
  if (!(game.part[k] > 0) || game.mus[k] > 4) return;
  if ((game.mat.metal || 0) < 2) return toast('You need 2 metal to fit the part');
  game.mat.metal -= 2;
  game.part[k]--;
  const from = (game.mus[k] || 0) / 5;
  game.mus[k] = (game.mus[k] || 0) + 1;
  save();
  happened('mount');
  const t = game.things.find((t) => t.e === k),
    done = game.mus[k] > 4 && (game.xp += 40),
    end = () => {
      if (done) {
        chime(3);
        $('gift').innerHTML =
          `<div class="gc" style="--r:${O.RC[EXPO[k].r]}"><small>Restoration finished</small>${pic(k)}<b>${EXPO[k].n}</b><em>${EXPO[k].a}</em><p>${EXPO[k].t}</p><div class="gb"><button class="btn" data-g="ok">${t ? 'Admire it' : 'Display it'}</button></div></div>`;
        $('gift').hidden = false;
        $('gift').onclick = (e) => {
          if (!e.target.closest('button')) return;
          $('gift').hidden = true;
          if (!t) hang(k);
          level();
        };
      } else level();
    };
  if (t && shown[k] && now.view !== 'hall') {
    closeSheet();
    eye.tx = t.x;
    eye.tz = t.z;
    if (!now.wasOrb) cut();
    eye.x = t.x;
    eye.z = t.z;
    eye.td = eye.d = Math.max(14, EXPO[k].e * 2.4);
    eye.tp = eye.pit = 0.28;
    eye.ty = eye.yaw = player.cy;
    now.sweep = {
      k,
      t,
      a: from,
      b: game.mus[k] / 5,
      u: 0,
      end,
    };
    playSound('craft');
  } else {
    toast(PHR('Part fitted: {0}', EXPO[k].q[game.mus[k] - 1]));
    playSound('craft');
    if (now.sheet) keepY();
    end();
  }
}
/* Displays without searching: a free stand, otherwise one is placed if the chest has it. */
export function hang(k) {
  let t = now.spot && game.things.includes(now.spot) ? now.spot : game.things.find((t) => t.k === 'pad' && !t.e);
  if (!t && game.inv.pad > 0) {
    put('pad');
    t = now.sel;
    select(null);
  }
  if (!t) {
    toast('Build a stand first: 3 stone');
    return panel('build');
  }
  for (const o of game.things) if (o.e === k) o.e = null;
  t.e = k;
  now.spot = null;
  closeSheet();
  settle(t);
  sync();
  plantAll();
  save();
  eye.tx = t.x;
  eye.tz = t.z;
  eye.td = Math.max(30, EXPO[k].e * 2.8);
  eye.tp = 0.35;
  toast(PHR('{0} is on display', EXPO[k].n));
  happened('expo');
  level();
}
/* A large machine needs room: finds open ground, then levels it under the stand. */
