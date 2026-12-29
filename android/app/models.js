/* type OACI -> modèle 3D ; p = [allongement avant, arrière, zones de fuselage] ; real = [longueur, envergure] en mètres (constructeur) */
var MODELS = (function () {
  var o = {};
  function a(c, m, real, p) {
    c.split(' ').forEach(function (k) {
      o[k] = { m: m, real: real, p: p };
    });
  }
  function y(c, m, real, near) {
    c.split(' ').forEach(function (k) {
      o[k] = { x: m, real: real, near: near };
    });
  }
  var Z = [6, 13, -10, -3];
  a('A20N', 'a20n', [37.57, 35.8]);
  a('A320', 'a320', [37.57, 35.8]);
  a('A21N', 'a20n', [44.51, 35.8], [4.27, 2.67].concat(Z));
  a('A321', 'a320', [44.51, 35.8], [4.27, 2.67].concat(Z));
  a('A19N', 'a20n', [33.84, 35.8], [-1.6, -2.13].concat(Z));
  a('A319', 'a320', [33.84, 35.8], [-1.6, -2.13].concat(Z));
  a('A318', 'a320', [31.44, 35.8], [-2.4, -3.73].concat(Z));
  a('A332', 'a332', [58.82, 60.3]);
  a('A333', 'a333', [63.66, 60.3]);
  a('A338', 'a332', [58.82, 64.0]);
  a('A339', 'a333', [63.66, 64.0]);
  a('A346', 'a346', [75.36, 63.45]);
  a('A306', 'a306', [54.08, 44.84]);
  a('B738', 'b738', [39.47, 35.79]);
  a('B38M', 'b738', [39.47, 35.92]);
  a('B737', 'b737', [33.63, 35.79], [-1.5, -2.0, 5, 12, -10, -3]);
  a('B37M', 'b737', [35.56, 35.92], [-0.7, -0.86, 5, 12, -10, -3]);
  a('B739', 'b739', [42.11, 35.79]);
  a('B39M', 'b739', [42.16, 35.92]);
  a('B733', 'b733', [33.4, 28.88]);
  a('B744', 'b744', [70.66, 64.44]);
  a('B748', 'b748', [76.25, 68.4]);
  a('B752', 'b752', [47.32, 38.05]);
  a('B763', 'b763', [54.94, 47.57]);
  a('B772', 'b772', [63.73, 60.93]);
  a('B77L', 'b772', [63.73, 64.8]);
  a('B773', 'b773', [73.86, 60.93]);
  a('B77W', 'b773', [73.86, 64.8]);
  a('B788', 'b788', [56.72, 60.12]);
  a('B789', 'b789', [62.81, 60.12]);
  a('B78X', 'b78x', [68.28, 60.12]);
  a('AT72 AT75 AT76', 'at72', [27.17, 27.05]);
  a('DH8D', 'dh8d', [32.83, 28.42]);
  a('E170', 'e170', [29.9, 26.0]);
  a('E75L E75S', 'e175', [31.68, 26.0]);
  a('E190', 'e190', [36.24, 28.72]);
  a('E195', 'e195', [38.65, 28.72]);
  a('CRJ7', 'crj7', [32.51, 23.24]);
  a('CRJ9', 'crj9', [36.4, 24.85]);
  a('E145', 'e145', [29.87, 20.04]);
  a('MD11', 'md11', [61.2, 51.7]);
  a('MD82', 'md82', [45.06, 32.87]);
  /* hélicoptères et avions légers : pas de compagnie, peinture du modèle ; jamais le modèle d'un voisin : sans modèle exact, c'est la photo (photos.js) */
  y('EC35 H135', 'ec35', [12.16, 10.2]);
  y('GAZL', 'gazl', [11.97, 10.5]);
  y('B407', 'b407', [12.7, 10.67]);
  y('DR40', 'dr40', [6.96, 8.72]);
  y('C182', 'c182', [8.84, 10.97]);
  y('PA28 P28A', 'pa28', [7.16, 10.67]);
  y('SR22 SR20', 'sr22', [7.92, 11.68]);
  y('PC12', 'pc12', [14.4, 16.28]);
  y('C550', 'c550', [14.39, 15.9]);
  y('PC21', 'pc21', [11.23, 9.11]);
  /* v = traits propres à cette version, ajoutés à la coque de la version sœur (plane.js, VAR) */
  var Q = { B38M: 'max', B37M: 'max', B39M: 'max', A338: 'neo', A339: 'neo', B773: 'b773', B772: 'b772', B77L: 'b77l' };
  Object.keys(Q).forEach(function (k) {
    o[k].v = Q[k];
  });
  return o;
})();
/* livrées actuelles, contrôlées à l'œil une par une (numéro du fichier chez FlightGear) */
var LIV = {
  a20n: {
    AAL: '1',
    ACA: '1',
    AFR: '1',
    AUA: '1',
    BAW: '1',
    CFG: '1',
    CSA: '1',
    CTN: '1',
    DAL: '1',
    DLH: '1',
    EDW: '1',
    EIN: '1',
    EWG: '1',
    EWE: '1',
    EZY: '1',
    FIN: '1',
    IBE: '1',
    IBS: '1',
    LDA: '1',
    PGT: '1',
    QTR: '1',
    SAS: '1',
    SWR: '1',
    TAP: '1',
    THY: '1',
    WZZ: '1',
    CES: '1',
    CCA: '1',
    ANA: '1',
    AVA: '1',
    TAM: '1',
    SEY: '1',
  },
  b738: {
    AAL: '1',
    DAL: '1',
    KLM: '3',
    LOT: '2',
    NOS: '1',
    RYR: '1',
    THY: '2',
    TUI: '2',
    UAL: '1',
    EXS: '1',
    MSR: '2',
    KAL: '1',
    QFA: '1',
    CAL: '1',
  },
  b737: { KLM: '3', RAM: '1', UAL: '2', ETH: '1', ANA: '2' },
  e190: { KLC: '1', KLM: '1', FIN: '1', TUI: '1', AAL: '1' },
  e195: { DLA: '1', LOT: '1' },
  e170: { LOT: '1', FIN: '1', BAW: '1' },
  b789: { DLH: '1', KLM: '1', THY: '1', UAL: '1', VIR: '1', TOM: '1' },
  b788: { AAL: '1', ACA: '1', AEA: '1', AIC: '1', TOM: '1', UAL: '1' },
  b78x: { KLM: '1', UAL: '1', ETD: '1', SVA: '2', EVA: '1' },
  b772: {
    AAL: '2',
    ACA: '1',
    AFR: '1',
    BAW: '1',
    KLM: '3',
    QTR: '1',
    UAE: '1',
    UAL: '1',
    ETH: '1',
    KAL: '2',
    SIA: '1',
    CPA: '1',
    CSN: '2',
    CCA: '3',
    ANA: '2',
    ELY: '1',
    KAC: '1',
    SVA: '1',
    THA: '1',
  },
  b773: {
    AAL: '1',
    ACA: '1',
    AFR: '2',
    BAW: '1',
    KLM: '4',
    QTR: '1',
    SWR: '1',
    THY: '1',
    UAE: '4',
    MSR: '1',
    SIA: '2',
    CPA: '2',
    CSN: '1',
    CES: '1',
    CCA: '2',
    ANA: '2',
    JAL: '2',
    SVA: '1',
    AIC: '1',
    EVA: '1',
    THA: '1',
  },
  a332: {
    AAL: '1',
    AEA: '1',
    AFR: '1',
    DAL: '1',
    DLH: '1',
    EWG: '2',
    IBE: '1',
    KLM: '5',
    QTR: '2',
    SWR: '1',
    TAP: '2',
    THY: '3',
    ETD: '1',
    MSR: '2',
    KAL: '1',
    CPA: '1',
    FWI: '1',
    TSC: '1',
    CSN: '1',
    CES: '1',
    CCA: '2',
    HVN: '1',
    MEA: '1',
    RJA: '1',
    KAC: '1',
    OMA: '1',
    AVA: '1',
    QFA: '2',
    MAS: '1',
    SEY: '1',
  },
  a333: {
    AEA: '1',
    DLH: '1',
    EWG: '2',
    IBE: '1',
    KLM: '5',
    QTR: '2',
    SWR: '1',
    THY: '2',
    CPA: '1',
    QFA: '2',
    MAS: '1',
    EVA: '1',
  },
  at72: { FDX: '1' },
  dh8d: { LOT: '1', LGL: '1', QFA: '1' },
  b763: { DAL: '1', UAL: '5', ETH: '1', FDX: '2', UPS: '1', DHL: '1', ICE: '1', ANA: '1', JAL: '2', ELY: '1' },
  b752: { DAL: '2', UAL: '1', ICE: '1' },
  b748: { DLH: '2', UPS: '1', KAL: '1', QTR: '1', CCA: '1' },
  b744: { DLH: '1', KLM: '5', SIA: '1', CPA: '1', UPS: '1' },
};
LIV.a320 = LIV.a20n;
/* filiales et sociétés sœurs qui volent aux couleurs de la maison mère. Pas AJet (TKJ) ni LEVEL (LVL) : elles ont leurs propres couleurs */
var ALIAS = {
  EJU: 'EZY',
  EZS: 'EZY',
  WMT: 'WZZ',
  WUK: 'WZZ',
  WAZ: 'WZZ',
  RUK: 'RYR',
  MAY: 'RYR',
  RYS: 'RYR',
  CFE: 'BAW',
  SHT: 'BAW',
  EFW: 'BAW',
  CLH: 'DLH',
  GEC: 'DLH',
  SZS: 'SAS',
  SVS: 'SAS',
  KLC: 'KLC',
  TOM: 'TOM',
  TUI: 'TUI',
  JAF: 'TUI',
  TFL: 'TUI',
  BLX: 'TUI',
  LGL: 'LGL',
  BCS: 'DHL',
  DHK: 'DHL',
  DAE: 'DHL',
  DHX: 'DHL',
  DHA: 'DHL',
  DHV: 'DHL',
  LHX: 'DLH',
  EUK: 'EIN',
  EWL: 'EWG',
  WVL: 'WZZ',
  WAU: 'WZZ',
  LRC: 'AVA',
  TAI: 'AVA',
  GLG: 'AVA',
  AVR: 'AVA',
  OVA: 'AEA',
  TVL: 'TVS',
  TVP: 'TVS',
  TVQ: 'TVS',
  SXD: 'SXS',
  CND: 'CAI',
  CXI: 'CAI',
  FJA: 'FJI',
  NAX: 'NOZ',
  NSZ: 'NOZ',
  IBK: 'NOZ',
  NAN: 'NOZ',
  SEU: 'SQP',
  VGI: 'VIR',
  CAJ: 'FWI',
  ICV: 'CLX',
  DSM: 'LAN',
  LAP: 'LAN',
  LPE: 'LAN',
  LNE: 'LAN',
};
/* vols vendus et numérotés par une compagnie, assurés par une autre avec ses propres avions et ses couleurs : le type suffit à le savoir. Ryanair n'a aucun Airbus à elle, SWISS aucun Embraer, Iberia aucun CRJ ni ATR */
function opere(t, a) {
  return a === 'RYR' && /^A(19N|20N|21N|318|319|320|321)$/.test(t)
    ? 'LDA'
    : a === 'SWR' && /^E(170|190|195|290|295)$/.test(t)
      ? 'OAW'
      : a === 'IBE' && /^(CRJ|AT7)/.test(t)
        ? 'ANE'
        : '';
}
function peint(t, a) {
  a = opere(t, a) || a;
  return ALIAS[a] || a;
}
/* 737-800 dont la livrée n'existe que sur le modèle 737-700 : même fuselage, rallongé */
var LONG = { RAM: 1, ETH: 1 };
/* que montrer en 3D pour ce type et cette compagnie ? null = pas de vraie livrée, donc photo */
function model3d(type, call) {
  var d = MODELS[type],
    a = (call || '').slice(0, 3);
  if (!d) return null;
  if (d.x) return { def: d, file: '', near: !!d.near };
  var L = LIV[d.m] || {},
    k = peint(type, a);
  if (!L[k] && k === 'TOM') k = 'TUI';
  if (!L[k] && k === 'TUI') k = 'TOM';
  if (!L[k] && k === 'KLC') k = 'KLM';
  if (!L[k] && k === 'LAN') k = 'TAM';
  else if (!L[k] && k === 'TAM') k = 'LAN';
  if (!L[k] && (type === 'B738' || type === 'B38M') && LONG[k])
    return {
      def: { m: 'b737', p: [1.15, 1.2, 5, 12, -10, -3], real: d.real, v: d.v },
      file: k + '-' + LIV.b737[k] + '.webp',
    };
  if (!L[k] || !/^[A-Z]{3}\d/.test(call || '')) return null;
  return { def: d, file: (d.m === 'a320' ? '../../a20n/liv/' : '') + k + '-' + L[k] + '.webp' };
}
/* livrée de la compagnie absente en 3D : le bon avion, tout blanc et sans marque (tools/blanc.py), jamais les couleurs d'une autre compagnie. null = pas encore reçu */
var BLANC = { a333: { m: 'a332', p: [2.45, 2.45, 8, 20, -18, -6] }, a320: { f: '../../a20n/liv/', s: 'a20n' } };
function blanc(t) {
  var d = MODELS[t];
  if (!d || d.x) return null;
  var b = BLANC[d.m] || {},
    m = b.m || d.m;
  if (!Live.a('modeles/' + (b.s || m) + '/liv/BLC-1.webp')) return null;
  return { def: b.m ? { m: m, p: b.p, real: d.real, v: d.v } : d, file: (b.f || '') + 'BLC-1.webp', blanc: 1 };
}
/* styles : plusieurs peintures pour un appareil sans compagnie (privé, SAMU, police, pompiers, armée…). Catalogue « styles » : {type:[{k,n,en,d,c}]}, d = celui d'office, c = indicatifs qui le portent à coup sûr. Images x3d/<type>_<k>.webp et vignettes/<type>_<k>.webp. Choix gardé dans la collection (G.st), '' = le modèle tel quel. */
var STYLES = {};
function styleDe(t, call) {
  var L = STYLES[t];
  if (!L) return null;
  var c;
  if (call)
    try {
      c = L.find(function (s) {
        return s.c && new RegExp('^(?:' + s.c + ')').test(call);
      });
    } catch (e) {}
  if (c) return c;
  var g = (typeof Col !== 'undefined' && Col.game && Col.game().st) || {};
  if (g[t] != null)
    return (
      L.find(function (s) {
        return s.k === g[t];
      }) || null
    );
  return (
    L.find(function (s) {
      return s.d;
    }) || null
  );
}
/* avion de ligne montré sans les couleurs de sa compagnie (a = son code) : la vraie photo de l'appareil passe alors devant le modèle neutre */
/* même coque 3D que la version d'avant (bouts d'aile, moteurs ou hélices différents) : la photo de l'appareil passe d'abord */
var PROCHE = { AT72: 1 };
/* Compagnie et modèle vont-ils ensemble ? Une grande compagnie (600 lignes connues ou plus) ne vole que sur des avions de ligne ; une plus petite peut avoir hélicoptères, avions d'affaires et petits avions de desserte, jamais un avion d'aéroclub. Sinon le type ou l'indicatif reçu est faux : la compagnie n'est ni écrite ni comptée (DA42 « easyJet Europe »). Même règle : Names.sure (Java), Noms.sure (Swift) */
var GRANDES = /^(MAY|LDA|CLH|EWE|FBU)$/,
  MIXTES = /^(LOG BN2P|RYR LJ45|SVA (GL|F9|FA|H25|C)\w*|KAL [A-Z]\w*)$/,
  DESSERTE = /^(BN2P|TRIS|C402|C404|P212|PA31)$/;
function cieSure(t, a) {
  var g = GLO[t],
    u = RARE.t[t] && RARE.t[t].u,
    n = RARE.a[a] ? RARE.a[a].n || 0 : 0;
  if (!a || !t) return a || '';
  if (FAM[t] && FAM[t].x) return '';
  if (MIXTES.test(a + ' ' + t)) return a;
  if (n >= 600 || GRANDES.test(a)) return u && u !== 'L' ? '' : a;
  return n >= 100 && g && g.c === 'P' && !DESSERTE.test(t) ? '' : a;
}
/* un avion à pistons ne vole ni à 740 km/h ni à 10 700 m, un hélicoptère ni à 430 km/h ni à 7 600 m : le type reçu est faux, on ne donne pas sa carte. kt = nœuds, m = mètres */
function typePossible(t, kt, m) {
  var g = GLO[t];
  return !g || (g.c === 'P' ? !(kt > 400 || m > 10700) : g.c === 'H' ? !(kt > 230 || m > 7600) : true);
}
function neutre(t, a) {
  var d = MODELS[t];
  if (!d) return false;
  if (PROCHE[t] && !d.x) return true;
  if (!d.x) return !model3d(t, (a || '') + '1');
  var s = SPEC[t],
    L = STYLES[t] || [];
  if (!(s && parseInt(s[0], 10) >= 30) || (typeof Col !== 'undefined' && Col.game && (Col.game().st || {})[t]))
    return false;
  return !(
    a &&
    L.some(function (z) {
      return z.c && new RegExp('^(?:' + z.c + ')').test(a + '1');
    })
  );
}
function habille(q, t, call) {
  var s = q && q.def && q.def.x && styleDe(t, call);
  return s
    ? Object.assign({}, q, {
        def: Object.assign({}, q.def, { st: t + '_' + s.k, sl: s.l || 0, sb: s.b || 0 }),
        near: false,
      })
    : q;
}
