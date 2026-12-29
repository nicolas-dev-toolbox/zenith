/* Langue de cette version. Le français est la source ; tools/langues.js fabrique les autres à partir de langues/<code>.json et remplit LG, DICO et REGL. */
var LG = 'fr',
  DICO = {},
  REGL = [];
/* formats de dates et de nombres : la région du téléphone si elle parle cette langue */
var LOC = (function () {
  var n = typeof navigator === 'undefined' ? '' : navigator.language || '';
  return n.slice(0, 2) === LG ? n : { fr: 'fr-FR', en: 'en-GB' }[LG] || LG;
})();
/* phrase à trous : PHR('il y a {0} min',5) ; l'ordre des mots change d'une langue à l'autre */
function PHR(s) {
  for (var i = 1; i < arguments.length; i++) s = s.split('{' + (i - 1) + '}').join(arguments[i]);
  return s;
}
/* texte venu des données (catalogue en ligne), donc absent du code */
function TD(s) {
  if (LG === 'fr' || typeof s !== 'string') return s;
  if (DICO[s]) return DICO[s];
  for (var i = 0; i < REGL.length; i++)
    if (new RegExp(REGL[i][0]).test(s)) s = s.replace(new RegExp(REGL[i][0], 'g'), REGL[i][1]);
  return s;
}
/* nom d'objet spatial déjà enregistré, quand la langue a changé depuis */
function TN(n) {
  if (LG !== 'fr') return TD(n);
  return (
    { 'Tiangong station': 'Station Tiangong', 'Hubble telescope': 'Télescope Hubble' }[n] ||
    String(n || '').replace(/^Rocket stage /, 'Étage de fusée ')
  );
}

/* après la reprise d'une copie : ce que la page gardait elle-même, remis avant tout le reste */
try {
  var RP = window.N && N.repris && N.repris();
  if (RP) {
    RP = JSON.parse(RP);
    Object.keys(RP).forEach(function (k) {
      localStorage.setItem(k, String(RP[k]));
    });
  }
} catch (e) {}
