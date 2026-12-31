/* The same circuit, the same aircraft: the times of my friends, and challenges between us. */
import { escapeText, toast } from './base.js';
import { CIRCUITS, recOf, secs } from './circuits.js';
import { button, svg } from './icons.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { panel } from './panels.js';
import { PANELS } from './sheets.js';

export const rivals = (type, circuit) => Friends.timesOf(type, circuit);

/** My best time leaves with my profile, for my friends only. */
export function publish(type, circuit, time) {
  const game = Col.game();
  (game.rc ||= {})[type + '|' + circuit] = time;
  Col.save();
  setTimeout(() => Friends.publishProfile(), 3000);
}
export const challengesHtml = () =>
  Friends.challenges()
    .map(({ n, c: [type, circuit, time] }) => {
      const mine = recOf(type, circuit),
        won = mine && mine.t < time;
      return `<div class="ch1"><span>${svg('circuits')}<b>${PHR('{0} challenges you', escapeText(n))}</b><small>${CIRCUITS[circuit]}, ${escapeText(EXPO[type]?.n || Hangar.nameOf(type))}, ${secs(time)}</small></span>${
        won
          ? `<span class="ok">${svg('check')}Beaten</span>`
          : EXPO[type]
            ? button('fly', 'Accept', `data-ac="${type}|${circuit}"`)
            : '<small>You do not have this card yet</small>'
      }</div>`;
    })
    .join('');

let subject = null;
export function askFriend(type, circuit) {
  subject = [type, circuit];
  panel('challenge');
}
PANELS.challenge = () => {
  const [type, circuit] = subject,
    time = recOf(type, circuit).t,
    all = Friends.all();
  return `<h2>${svg('circuits')}Challenge a friend</h2><p>${CIRCUITS[circuit]}, ${escapeText(EXPO[type].n)}, ${secs(time)}</p>${
    all.length
      ? all
          .map(
            (a) =>
              `<div class="ch1"><span><b>${escapeText(a.n)}</b></span>${button('send', 'Challenge¦verb', `data-cf="${a.p}"`)}</div>`,
          )
          .join('')
      : '<p class="nt">Add a friend first, in the Friends tab.</p>'
  }`;
};
/** Taps of these panels. true: it was one of them. */
export function rivalsClick(d, race) {
  if (d.cf) {
    const [type, circuit] = subject;
    Friends.challenge(d.cf, type, circuit, recOf(type, circuit).t);
    toast('Challenge sent');
    panel('circuits');
  } else if (d.cq) askFriend(now.current, +d.cq);
  else if (d.ac) {
    const [type, circuit] = d.ac.split('|');
    race(type, +circuit);
  } else return false;
  return true;
}
