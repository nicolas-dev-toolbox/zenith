/* codes OACI qui désignent une famille d'appareils et non un modèle : sans eux la fiche était vide (« ULAC »).
   nom, article, recherche photo de secours, légende, silhouette, chiffres, phrase. Le glossaire et les raretés ont aussi ces codes (tools/glossaire.py, tools/rarete.py). */
var FAM = {
  ULAC: {
    g: 'ULM',
    a: 'un ULM',
    w: 'Ultralight_aviation',
    q: ['Ultralight', 'aircraft'],
    s: [
      ['1 ou 2', 'places'],
      ['500 kg', 'masse maximale, environ'],
      ['70 km/h', 'peut voler aussi lentement'],
    ],
    t: 'Un avion ultraléger, le plus souvent construit en petite série ou en kit. On le pilote avec un simple brevet, pour le loisir, à basse altitude.',
  },
  GLID: {
    g: 'Planeur, sans moteur',
    a: 'un planeur',
    w: 'Glider_(sailplane)',
    q: ['Glider', 'sailplane'],
    i: 'PLN',
    s: [
      ['Aucun', 'moteur'],
      ['1 ou 2', 'places'],
      ['40 km', 'parcourus en perdant 1 000 m, environ'],
    ],
    t: 'Il vole sans moteur, en montant dans l’air chaud ou le vent qui remonte les reliefs. Un avion ou un treuil le met en l’air.',
  },
  GLIM: {
    g: 'Planeur à moteur',
    a: 'un motoplaneur',
    w: 'Motor_glider',
    q: ['glider', 'motor'],
    i: 'PLN',
    s: [
      ['1', 'moteur d’appoint'],
      ['1 ou 2', 'places'],
    ],
    t: 'Un planeur avec un moteur : il décolle seul, puis peut le couper et planer.',
  },
  BALL: {
    g: 'Ballon, sans moteur',
    a: 'un ballon',
    w: 'Hot_air_balloon',
    q: ['Balloon', 'hot air'],
    i: 'BAL',
    s: [
      ['Aucun', 'moteur'],
      ['1783', 'premier vol habité'],
      ['100 °C', 'air dans l’enveloppe, environ'],
    ],
    t: 'Porté par l’air chaud ou par un gaz léger. Il va là où le vent l’emmène : le pilote ne choisit que l’altitude.',
  },
  SHIP: {
    g: 'Dirigeable',
    a: 'un dirigeable',
    w: 'Airship',
    q: ['Airship', 'flight'],
    i: 'DIR',
    s: [
      ['1852', 'premier vol'],
      ['Hélium', 'le gaz qui le porte aujourd’hui'],
    ],
    t: 'Un ballon qui se dirige, avec moteurs et gouvernes. Il n’en vole que quelques dizaines dans le monde.',
  },
  GYRO: {
    g: 'Autogire',
    a: 'un autogire',
    w: 'Autogyro',
    q: ['Autogyro', 'flight'],
    s: [
      ['1 ou 2', 'places'],
      ['1923', 'premier vol'],
    ],
    t: 'Il ressemble à un hélicoptère, mais son rotor tourne librement, poussé par l’air. C’est une hélice qui le fait avancer.',
  },
  UHEL: {
    g: 'Hélicoptère ultraléger',
    a: 'un hélicoptère ultraléger',
    w: 'Revolution_Mini-500',
    q: ['helicopter', 'ultralight'],
    s: [
      ['1 ou 2', 'places'],
      ['Loisir', 'usage'],
    ],
    t: 'Un tout petit hélicoptère de loisir, souvent vendu en kit.',
  },
  PARA: {
    g: 'Aile souple à moteur',
    a: 'une aile souple à moteur',
    w: 'Powered_paragliding',
    q: ['Paramotor', 'flight'],
    i: 'VOI',
    s: [
      ['1 ou 2', 'places'],
      ['50 km/h', 'vitesse, environ'],
    ],
    t: 'Une voile de parapente ou une aile en toile, avec un petit moteur. L’un des appareils volants les plus lents.',
  },
  DRON: {
    g: 'Sans pilote à bord',
    a: 'un drone',
    w: 'Quadcopter',
    q: ['Quadcopter', 'drone'],
    i: 'DRO',
    s: [
      ['Aucun', 'pilote à bord'],
      ['À distance', 'pilotage'],
    ],
    t: 'Un appareil sans personne à bord, piloté depuis le sol.',
  },
  RS41: {
    x: 1,
    g: 'Ballon météo',
    a: 'un ballon-sonde',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['Finlande', 'pays du fabricant, Vaisala'],
      ['100 g', 'poids de la sonde, environ'],
      ['20 à 30 km', 'altitude où le ballon éclate'],
      ['Aucun', 'moteur'],
    ],
    t: 'Un ballon gonflé au gaz léger emporte une petite boîte qui mesure la température, l’humidité et le vent, puis éclate et la laisse retomber. Beaucoup de stations météo en lâchent un ou deux par jour. La RS41 est l’une des plus répandues.',
  },
  MM10: {
    x: 1,
    g: 'Ballon météo',
    a: 'un ballon-sonde',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['France', 'pays du fabricant, Meteomodem'],
      ['20 à 30 km', 'altitude où le ballon éclate'],
      ['Aucun', 'moteur'],
    ],
    t: 'Un ballon gonflé au gaz léger emporte une petite boîte qui mesure la température, l’humidité et le vent, puis éclate et la laisse retomber. Beaucoup de stations météo en lâchent un ou deux par jour. La M10 est française, comme sa remplaçante, la M20.',
  },
  MM20: {
    x: 1,
    g: 'Ballon météo',
    a: 'un ballon-sonde',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['France', 'pays du fabricant, Meteomodem'],
      ['36 g', 'poids de la sonde, pile comprise'],
      ['20 à 30 km', 'altitude où le ballon éclate'],
      ['Aucun', 'moteur'],
    ],
    t: 'Un ballon gonflé au gaz léger emporte une petite boîte qui mesure la température, l’humidité et le vent, puis éclate et la laisse retomber. Beaucoup de stations météo en lâchent un ou deux par jour. La M20 est française, et l’une des plus légères.',
  },
  GDFM: {
    x: 1,
    g: 'Ballon météo',
    a: 'un ballon-sonde',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['Allemagne', 'pays du fabricant, GRAW'],
      ['20 à 30 km', 'altitude où le ballon éclate'],
      ['Aucun', 'moteur'],
    ],
    t: 'Un ballon gonflé au gaz léger emporte une petite boîte qui mesure la température, l’humidité et le vent, puis éclate et la laisse retomber. Beaucoup de stations météo en lâchent un ou deux par jour. ',
  },
  IMET: {
    x: 1,
    g: 'Ballon météo',
    a: 'un ballon-sonde',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['États-Unis', 'pays du fabricant, InterMet'],
      ['20 à 30 km', 'altitude où le ballon éclate'],
      ['Aucun', 'moteur'],
    ],
    t: 'Un ballon gonflé au gaz léger emporte une petite boîte qui mesure la température, l’humidité et le vent, puis éclate et la laisse retomber. Beaucoup de stations météo en lâchent un ou deux par jour. ',
  },
  SOND: {
    x: 1,
    g: 'Ballon météo',
    a: 'un ballon-sonde',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['20 à 30 km', 'altitude où le ballon éclate'],
      ['Aucun', 'moteur'],
    ],
    t: 'Un ballon gonflé au gaz léger emporte une petite boîte qui mesure la température, l’humidité et le vent, puis éclate et la laisse retomber. Beaucoup de stations météo en lâchent un ou deux par jour. Celle-ci est d’un modèle peu répandu.',
  },
  HAMB: {
    x: 2,
    g: 'Ballon à haute altitude',
    a: 'un ballon amateur',
    w: 'High-altitude_balloon',
    q: ['High-altitude', 'balloon'],
    i: 'BAL',
    s: [
      ['Passionnés', 'lancé par des particuliers ou des écoles'],
      ['Aucun', 'moteur'],
    ],
    t: 'Un ballon lancé par des radioamateurs, une école ou une association, suivi par radio. Certains éclatent après deux heures, d’autres dérivent pendant des jours.',
  },
  ZZZZ: {
    g: 'Modèle sans code officiel',
    a: '',
    w: 'Homebuilt_aircraft',
    q: ['Homebuilt', 'aircraft'],
    s: [],
    t: 'Ce modèle n’a pas de code officiel : c’est souvent un appareil construit par un amateur, un prototype ou un modèle ancien.',
  },
};
var FAMW = {};
Object.keys(FAM).forEach(function (k) {
  var f = FAM[k];
  TYPES[k] = [GLO[k].n, f.w];
  f.ex = f.a ? 'Exemple : ' + f.a + ', pas celui que tu as croisé' : 'Exemple de construction amateur';
  FAMW[f.w] = f.ex;
  FAMW[f.q.join(' ')] = f.ex;
});
/* indicatif français des ULM : F-J suivi de 3 lettres (l'immatriculation, elle, commence par le numéro du département) */
function indicUlm(r) {
  return /^F-?J[A-Z]{3}$/.test(r || '');
}

/* introuvables : retirés du service partout, ou absents d'une base mondiale de 650 000 appareils réels. Ils ne sont pas proposés à la recherche ; s'ils passent quand même, la carte est donnée comme les autres.
   Retraits vérifiés : Beluga A300-600ST (dernier vol le 29 janvier 2026), An-225 (détruit en 2022), KC-135E, A-3 et BAC One-Eleven. */
var FINI = { A3ST: 1, A225: 1, K35E: 1, A3: 1, BA11: 1 };
function introuvable(t) {
  return FINI[t] ? 'fini' : typeof t === 'string' && GLO[t] && !FAM[t] && RARE.t[t] && !RARE.t[t].n ? 'jamais' : '';
}
