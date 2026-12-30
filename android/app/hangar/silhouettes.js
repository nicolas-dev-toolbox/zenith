/* Thumbnails of the types, and silhouettes for those without one. */

var THUMBNAILS =
  'A19N A20N A21N A318 A319 A320 A321 A332 A333 A338 A339 AS50 AT75 B37M B38M B407 B737 B738 B744 B748 B752 B763 B772 B77L B77W B788 B789 B78X C172 C182 C550 DH8D DR40 E170 E190 E195 EC35 EC45 GAZL P28A PC12 PC21 SR22'.split(
    ' ',
  );
/* Thumbnail of the type, otherwise the one of the type sharing the same model; empty = shown as a photo. */
export function thumbnailFor(t, a) {
  if (!MODELS[t]) return '';
  var sy = MODELS[t] && MODELS[t].x && styleOf(t);
  if (sy && Live.hasThumbnail(t + '_' + sy.k)) return 'thumbnails/' + t + '_' + sy.k + '.webp';
  if (Live.hasThumbnail(a ? a + '-' + t : t)) return 'thumbnails/' + (a ? a + '-' : '') + t + '.webp';
  if (a && (FLEET[a] || []).indexOf(t) >= 0) return 'thumbnails/' + a + '-' + t + '.webp';
  if (a && paintOf(t, a) !== a && !(MODELS[t] && MODELS[t].x)) return thumbnailFor(t, paintOf(t, a));
  if (a && !(MODELS[t] && MODELS[t].x)) return '';
  if (THUMBNAILS.indexOf(t) >= 0) return 'thumbnails/' + t + '.webp';
  var d = MODELS[t],
    k =
      d &&
      d.x &&
      THUMBNAILS.filter(function (o) {
        return MODELS[o] && MODELS[o].x === d.x;
      })[0];
  return k ? 'thumbnails/' + k + '.webp' : '';
}

/* Silhouettes seen from above for types without a thumbnail. */
export var SILHOUETTES = {
  J: 'M50 4c4 0 5 10 5 20v14l38 24v8L55 60v20l12 9v5l-17-4-17 4v-5l12-9V60L7 70v-8l38-24V24c0-10 1-20 5-20z',
  P: 'M48 8h4l3 10h13v3H55l1 9h38v13H56l-3 32h12v9H35v-9h12l-3-32H6V30h38l1-9H32v-3h13z',
  T: 'M50 5c4 0 5 8 5 16v11h10v-8h5v8h25v9l-40 5-2 32 12 5v6l-15-3-15 3v-6l12-5-2-32-40-5v-9h25v-8h5v8h10V21c0-8 1-16 5-16z',
  H: 'M50 26c8 0 11 9 11 18 0 8-5 13-8 16v24h9v5H38v-5h9V60c-3-3-8-8-8-16 0-9 3-18 11-18zM12 10l34 32-3 3L9 13zM88 10l3 3-34 32-3-3zM12 78l28-26 3 3-28 26zM88 78l-3 3-28-26 3-3z',
};
SILHOUETTES.S = 'M4 34h30v32H4zM66 34h30v32H66zM34 46h8v8h-8zM58 46h8v8h-8zM42 30h16v40H42z';

SILHOUETTES.D =
  'M50 3c3 0 4 8 5 18l3 14 32 30v9L62 68l2 12 11 9v6l-19-4-2 5h-8l-2-5-19 4v-6l11-9 2-12-28 6v-9l32-30 3-14C46 11 47 3 50 3z';

SILHOUETTES.BAL = 'M50 5c21 0 35 14 35 32 0 17-15 28-24 41H39C30 65 15 54 15 37 15 19 29 5 50 5zM41 83h18v12H41z';

SILHOUETTES.PLN = 'M50 8c2 0 3 5 3 12v10l45 6v5l-45 4-1 32 12 3v5H36v-5l12-3-1-32-45-4v-5l45-6V20c0-7 1-12 3-12z';

SILHOUETTES.DIR = 'M5 46c8-14 26-20 45-20 16 0 28 5 36 13l9-8v30l-9-8c-8 8-20 13-36 13-19 0-37-6-45-20zM40 70h20v8H40z';

SILHOUETTES.VOI =
  'M7 40C13 18 32 9 50 9s37 9 43 31c-12-8-26-11-43-11S19 32 7 40zM12 42l3-1 35 32 35-32 3 1-34 34v14h-8V76z';

SILHOUETTES.DRO =
  'M24 12a13 13 0 1 0 5 25l12 12v4L29 65a13 13 0 1 0 6 6l11-11h8l11 11a13 13 0 1 0 6-6L59 53v-4l12-12a13 13 0 1 0-6-6L54 42h-8L35 31A13 13 0 0 0 24 12z';

/* Drawing that suits a type, everywhere: Hangar, Sky and map. '*' = a space object. */
export function silhouetteKey(t) {
  if (FAM[t] && FAM[t].i) return FAM[t].i;
  if (t === '*') return 'S';
  var g = GLO[t];
  if (!g) return 'J';
  if (g.c === 'G' || g.c === 'V') return 'H';
  if (g.c === 'J' && RARE.t[t] && RARE.t[t].u === 'M' && g.m[0] !== '4') return 'D';
  return SILHOUETTES[g.c] ? g.c : 'P';
}

export function silhouette(t) {
  return (
    '<svg class="sil" viewBox="0 0 100 100" aria-hidden="true"><path d="' + SILHOUETTES[silhouetteKey(t)] + '"/></svg>'
  );
}
