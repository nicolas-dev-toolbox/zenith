/* Every free aircraft service covers the world, but not equally well everywhere: remember, place by place, the one that sees the most. Same rule in BestService.java and SkyWatch.swift. */
var KEY = 'bestService',
  PLACES = 40;

/* About 300 km wide: the reach of a few receivers. */
function placeOf(here) {
  return Math.round(here[0] / 3) + ',' + Math.round(here[1] / 3);
}

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch (e) {
    return [];
  }
}

/* Service to ask first here: 0, the one with the largest budget, unless another one has proved better. */
export function bestService(here, count) {
  var place = placeOf(here),
    known = read().filter(function (entry) {
      return entry[0] === place;
    })[0];
  return known && known[1] < count ? known[1] : 0;
}

/* Service 0 is not written down: it is the rule when nothing is known. */
export function rememberService(here, index) {
  var place = placeOf(here),
    others = read().filter(function (entry) {
      return entry[0] !== place;
    });
  if (index) others.unshift([place, index]);
  try {
    localStorage.setItem(KEY, JSON.stringify(others.slice(0, PLACES)));
  } catch (e) {}
}
