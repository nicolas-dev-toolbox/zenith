/* Language of this build. tools fill in LG, DICO and REGL for each language file. */
var LG = 'en',
  DICO = {},
  REGL = [];
/* Date and number formats: the region of the phone if it speaks this language. */
var LOC = (function () {
  var n = typeof navigator === 'undefined' ? '' : navigator.language || '';
  return n.slice(0, 2) === LG ? n : { fr: 'fr-FR', en: 'en-GB' }[LG] || LG;
})();
/* Sentence with gaps: PHR('{0} min ago', 5); the word order changes from one language to another. */
function PHR(s) {
  for (var i = 1; i < arguments.length; i++) s = s.split('{' + (i - 1) + '}').join(arguments[i]);
  return s;
}
/* Text coming from the online catalogue, so missing from the code: its English, then the same rules as a translation file. */
function TD(s) {
  if (LG === 'en' || typeof s !== 'string') return s;
  if (DICO[s]) return DICO[s];
  for (var i = 0; i < REGL.length; i++)
    if (new RegExp(REGL[i][0]).test(s)) s = s.replace(new RegExp(REGL[i][0], 'g'), REGL[i][1]);
  return s;
}
/* Name of a space object already saved: in English, or in French by an older version. */
function TN(n) {
  return TD(
    { 'Station Tiangong': 'Tiangong station', 'Télescope Hubble': 'Hubble telescope' }[n] ||
      String(n || '').replace(/^Étage de fusée /, 'Rocket stage '),
  );
}

/* After restoring a copy: what the page kept itself, put back before everything else. */
try {
  var RP = window.N && N.takeRestored && N.takeRestored();
  if (RP) {
    RP = JSON.parse(RP);
    Object.keys(RP).forEach(function (k) {
      localStorage.setItem(k, String(RP[k]));
    });
  }
} catch (e) {}
