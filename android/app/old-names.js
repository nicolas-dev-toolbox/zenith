/* Names used before 1.38 and still kept on phones: kinds of space objects, paints chosen. Read once, then saved under their new name. */
var OldNames = (function () {
  var PAINTS =
    'bleu:blue gris:grey rouge:red vert:green jaune:yellow sable:sand marine:navy noir:black nuit:night foret:forest bordeaux:burgundy blanc:white ecole:school argent:silver eclats:splinter azur:azure ardoise:slate rubis:ruby ciel:sky brun:brown sombre:dark secours:rescue mer:sea lagon:lagoon lagune:laguna creme:cream anthracite:charcoal acier:steel soleil:sun sapin:fir petrole:petrol sarcelle:teal grenat:garnet emeraude:emerald cuivre:copper corail:coral voltige:aerobatic violet:purple violette:violet or:gold menthe:mint feu:fire damier:checker brique:brick titane:titanium terre:earth prune:plum perle:pearl grisbleu:greyblue carbone:carbon brousse:bush aurore:dawn annees50:fifties ambre:amber vagues:waves vague:wave tricolore:tricolour safran:saffron polaire:polar montagne:mountain minuit:midnight lac:lake fret:freight classique:classic clair:light carmin:carmine arctique:arctic ventre:belly uni:plain trois:three tournesol:sunflower tilleul:linden tabac:tobacco sourire:smile soir:evening saphir:sapphire roi:king remorqueur:tug recherche:search prairie:meadow platine:platinum patrouille:patrol outremer:ultramarine ombre:shade navette:shuttle mousse:moss moka:mocha militaire:military mesure:survey marron:chestnut lin:flax lie:wine lezard:lizard levage:lift lave:lava lavande:lavender jour:day ivoire:ivory incendie:firefighting humanitaire:relief havane:havana grenade:pomegranate frelon:hornet framboise:raspberry fondu:fade flamme:flame filets:pinstripe erable:maple epoque:period eclair:lightning ebene:ebony diplomate:diplomat deux:two comete:comet citron:lemon chasse:fighter champ:field cerise:cherry cannelle:cinnamon canard:duck cafe:coffee braise:ember bande:stripe annees60:sixties annees30:thirties anis:anise anglais:english alpin:alpine agricole:crop aggresseur:aggressor agresseur:aggressor acajou:mahogany chocolat:chocolate demonstration:demo bicolore:twotone';
  /* fusee: a rocket stage; fuszenit, fusf9…: the stage of that rocket. */
  function kind(k) {
    return k === 'fusee' ? 'rocketstage' : String(k || '').replace(/^fus/, 'roc');
  }
  /* chosen: {type: paint} */
  function paints(chosen) {
    if (!chosen) return;
    var renamed = {};
    PAINTS.split(' ').forEach(function (pair) {
      renamed[pair.split(':')[0]] = pair.split(':')[1];
    });
    Object.keys(chosen).forEach(function (type) {
      chosen[type] = renamed[chosen[type]] || chosen[type];
    });
  }
  return { kind: kind, paints: paints };
})();
