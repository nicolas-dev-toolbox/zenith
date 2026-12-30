/* What the home screen widget shows: the last aircraft that passed and how many today. Only sent when it changed. */
import { native } from './base.js';

let sent = '';

function lastAircraft() {
  const all = Col.all('v');
  return Object.keys(all)
    .map((id) => all[id])
    .reduce((last, v) => (!last || v.t > last.t ? v : last), null);
}

export function updateWidget(today) {
  const v = native.widget && lastAircraft();
  if (!v) return;
  const airline = Col.airlineCode(v),
    json = JSON.stringify({
      n: today,
      t: v.t,
      name: v.type ? typeName(v.type) : TD('Unknown aircraft'),
      airline: airline ? AIRLINES[airline] : '',
      d: v.d == null ? -1 : v.d,
      pic: airline ? airline + '-' + v.type : v.type,
      type: v.type,
    });
  if (json === sent) return;
  sent = json;
  native.widget(json);
}
