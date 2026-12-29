/* Registre des objets spatiaux : lancement, pays, orbite et état réels, d'après CelesTrak (SATCAT, groupe « visual » : le même que les orbites, une demande par mois).
   Avant, toutes les fusées affichaient les chiffres d'un étage Agena et tous les satellites ceux de Jason-2. SatNOGS DB complète avec l'opérateur, quand il le connaît. */
var Satcat = (function () {
  var K = 'satcat',
    T = {},
    lu = 0;
  var P = {
    US: 'États-Unis',
    CIS: 'Ex-URSS',
    PRC: 'Chine',
    FR: 'France',
    ESA: 'Europe (ESA)',
    JPN: 'Japon',
    IND: 'Inde',
    ISRO: 'Inde',
    GER: 'Allemagne',
    IT: 'Italie',
    UK: 'Royaume-Uni',
    CA: 'Canada',
    ISS: 'International',
    EUME: 'Europe (Eumetsat)',
    KOR: 'Corée du Sud',
    SKOR: 'Corée du Sud',
    NKOR: 'Corée du Nord',
    ISRA: 'Israël',
    BRAZ: 'Brésil',
    CHBZ: 'Chine et Brésil',
    SPN: 'Espagne',
    TURK: 'Turquie',
    UAE: 'Émirats arabes unis',
    KAZ: 'Kazakhstan',
    UKR: 'Ukraine',
    ARGN: 'Argentine',
    AUS: 'Australie',
    IRAN: 'Iran',
    GLOB: 'Globalstar',
    IRID: 'Iridium',
    ORB: 'Orbcomm',
    SAUD: 'Arabie saoudite',
    FRIT: 'France et Italie',
    FGER: 'France et Allemagne',
    SWED: 'Suède',
    NOR: 'Norvège',
    FIN: 'Finlande',
    POL: 'Pologne',
    EGYP: 'Égypte',
    SEAL: 'Sea Launch',
  };
  var L = {
    AFETR: 'Cap Canaveral',
    AFWTR: 'Vandenberg, Californie',
    TYMSC: 'Baïkonour',
    PLMSC: 'Plessetsk',
    FRGUI: 'Kourou, Guyane',
    TAISC: 'Taiyuan, Chine',
    JSC: 'Jiuquan, Chine',
    XICLF: 'Xichang, Chine',
    WSC: 'Wenchang, Chine',
    TANSC: 'Tanegashima, Japon',
    KSCUT: 'Uchinoura, Japon',
    SRILR: 'Sriharikota, Inde',
    WLPIS: 'Wallops, Virginie',
    RLLB: 'Mahia, Nouvelle-Zélande',
    VOSTO: 'Vostotchny',
    SVOBO: 'Svobodny',
    KYMSC: 'Kapoustine Iar',
    DLS: 'Dombarovski',
    SEAL: 'Une plateforme en mer',
    NSC: 'Naro, Corée du Sud',
    KODAK: 'Kodiak, Alaska',
    STARB: 'Starbase, Texas',
    YAVNE: 'Palmachim, Israël',
    SEMLS: 'Semnan, Iran',
    YUN: 'Sohae, Corée du Nord',
    SNMLP: 'San Marco, Kenya',
    WOMRA: 'Woomera, Australie',
    ANDSP: 'Andøya, Norvège',
  };
  /* nom de la fusée, d'après celui du registre : les codes SL sont ceux de l'armée américaine pour les fusées soviétiques et russes */
  var F = [
    [/^SL-3\b/, 'Vostok'],
    [/^SL-4\b/, 'Soyouz'],
    [/^SL-6\b/, 'Molnia'],
    [/^SL-8\b/, 'Cosmos-3M'],
    [/^SL-11\b/, 'Tsiklon-2'],
    [/^SL-12\b/, 'Proton'],
    [/^SL-14\b/, 'Tsiklon-3'],
    [/^SL-16\b/, 'Zenit-2'],
    [/^SL-19\b/, 'Rokot'],
    [/^SL-24\b/, 'Dniepr'],
    [/^CZ-(\w+)/, 'Longue Marche $1'],
    [/^ARIANE 40/, 'Ariane 4'],
    [/^ARIANE (\d)/, 'Ariane $1'],
    [/^H-2A/, 'H-IIA'],
    [/^H-2/, 'H-II'],
    [/^THOR/, 'Thor'],
    [/^DELTA/, 'Delta'],
    [/^ATLAS/, 'Atlas'],
    [/^TITAN/, 'Titan'],
    [/^FALCON 9/, 'Falcon 9'],
    [/^PSLV/, 'PSLV'],
    [/^GSLV/, 'GSLV'],
    [/^VEGA/, 'Vega'],
    [/^PEGASUS/, 'Pegasus'],
  ];
  function fusee(n) {
    for (var i = 0; i < F.length; i++) {
      var m = F[i][0].exec(n || '');
      if (m) return { n: F[i][1].replace('$1', m[1] || '') };
    }
    return null;
  }
  /* une ligne du registre → [nom, pays, jour de lancement, lieu, période, périgée, apogée, état, genre] */
  function court(j) {
    var o = {};
    (Array.isArray(j) ? j : []).forEach(function (r) {
      if (r && r.NORAD_CAT_ID)
        o[r.NORAD_CAT_ID] = [
          r.OBJECT_NAME || '',
          r.OWNER || '',
          r.LAUNCH_DATE || '',
          r.LAUNCH_SITE || '',
          +r.PERIOD || 0,
          +r.PERIGEE || 0,
          +r.APOGEE || 0,
          r.OPS_STATUS_CODE || '',
          r.OBJECT_TYPE || '',
        ];
    });
    return o;
  }
  function lire() {
    if (lu) return;
    lu = 1;
    try {
      T = JSON.parse(localStorage.getItem(K) || '{}').o || {};
    } catch (e) {
      T = {};
    }
  }
  function charge(getJ) {
    lire();
    var t = 0;
    try {
      t = JSON.parse(localStorage.getItem(K) || '{}').t || 0;
    } catch (e) {}
    if (Date.now() - t < 30 * 864e5 && Object.keys(T).length) return Promise.resolve();
    return getJ('https://celestrak.org/satcat/records.php?GROUP=visual&FORMAT=JSON')
      .then(function (j) {
        var o = court(j);
        if (Object.keys(o).length < 1) return;
        Object.assign(T, o);
        try {
          localStorage.setItem(K, JSON.stringify({ t: Date.now(), o: T }));
        } catch (e) {}
      })
      .catch(function () {});
  }
  function num(id) {
    return String(id || '').replace('sat:', '');
  }
  /* objet sorti de la liste depuis qu'il a été croisé : demandé seul */
  function un(id, getJ) {
    lire();
    var k = num(id);
    if (T[k]) return Promise.resolve(T[k]);
    return getJ('https://celestrak.org/satcat/records.php?CATNR=' + k + '&FORMAT=JSON').then(function (j) {
      var o = court(j);
      if (!o[k]) throw 0;
      T[k] = o[k];
      try {
        var s = JSON.parse(localStorage.getItem(K) || '{}');
        localStorage.setItem(K, JSON.stringify({ t: s.t || 0, o: T }));
      } catch (e) {}
      return T[k];
    });
  }
  function fr(n) {
    return Math.round(n).toLocaleString(LOC);
  }
  /* tout ce que l'on sait, en clair ; rien quand on ne sait pas */
  function info(id, now) {
    lire();
    var r = T[num(id)];
    if (!r) return null;
    now = now || Date.now();
    var d = Date.parse(r[2]),
      an = d ? (now - d) / 31557600000 : 0,
      f = /R\/B/.test(r[0] + r[8]) ? fusee(r[0]) : null,
      pays = P[r[1]] || '',
      lieu = L[r[3]] || '';
    var h =
        r[5] && r[6]
          ? r[6] - r[5] < 40
            ? fr(Math.round((r[5] + r[6]) / 20) * 10) + ' km'
            : fr(Math.round(r[5] / 10) * 10) + ' à ' + fr(Math.round(r[6] / 10) * 10) + ' km'
          : '',
      tours = r[4] && an > 0.05 ? (an * 525960) / r[4] : 0,
      etage = /R\/B/.test(r[0] + r[8]),
      etat = etage
        ? ''
        : {
            '+': 'En service',
            P: 'En partie en service',
            B: 'De secours',
            S: 'En réserve',
            X: 'En service, mission prolongée',
            '-': 'Hors service',
          }[r[7]] || '';
    var A = [];
    if (f) A.push([f.n, 'fusée']);
    if (d)
      A.push([
        new Date(d).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
        'lancement',
      ]);
    if (lieu) A.push([lieu, 'lieu de lancement']);
    if (pays) A.push([pays, 'pays ou organisation']);
    if (an >= 1) A.push([Math.floor(an) + (an >= 2 ? ' ans' : ' an'), 'en orbite']);
    if (h) A.push([h, 'altitude']);
    /* un objet bas est descendu avec les années : son nombre de tours serait surestimé, on ne le donne pas */ if (
      tours > 100 &&
      ((r[5] + r[6]) / 2 >= 600 || an < 3)
    )
      A.push([
        fr(tours >= 1e4 ? Math.round(tours / 1e3) * 1e3 : Math.round(tours / 100) * 100),
        'tours de la Terre, environ',
      ]);
    if (etat) A.push([etat, 'état']);
    var C = [];
    if (d) C.push([String(new Date(d).getUTCFullYear()), 'lancement']);
    if (f && f.n.length < 12) C.push([f.n, 'fusée']);
    else if (pays && pays.length < 12) C.push([pays, 'pays']);
    if (an >= 1) C.push([Math.floor(an) + (an >= 2 ? ' ans' : ' an'), 'en orbite']);
    if (r[5]) C.push([fr(Math.round((r[5] + r[6]) / 20) * 10) + ' km', 'altitude']);
    return {
      A: A,
      C: C,
      f: f,
      etage: etage,
      phrase: d
        ? (etage ? (f ? 'Fusée ' + f.n + ', lancée' : 'Lancé') : 'Lancé') +
          ' en ' +
          new Date(d).getUTCFullYear() +
          (lieu ? ', depuis ' + lieu.replace(/^Une /, 'une ').replace(/,.*/, '') : '') +
          '.'
        : '',
    };
  }
  /* opérateur, s'il est connu de SatNOGS DB (CC BY-SA 4.0) */
  function operateur(id, getJ) {
    var k = 'sn:' + num(id),
      c = null;
    try {
      c = JSON.parse(localStorage.getItem(k));
    } catch (e) {}
    if (c && Date.now() - c.t < 60 * 864e5) return Promise.resolve(c.o);
    return getJ('https://db.satnogs.org/api/satellites/?format=json&norad_cat_id=' + num(id)).then(function (j) {
      var s = (Array.isArray(j) ? j : (j && j.results) || [])[0],
        o = s && s.operator && s.operator !== 'None' ? String(s.operator).slice(0, 60) : '';
      try {
        localStorage.setItem(k, JSON.stringify({ t: Date.now(), o: o }));
      } catch (e) {}
      return o;
    });
  }
  /* nom exact du registre : c'est lui qui donne la famille, donc le bon modèle 3D */
  function brut(id) {
    lire();
    var r = T[num(id)];
    return r ? r[0] : '';
  }
  return { brut: brut, charge: charge, un: un, info: info, operateur: operateur, court: court, fusee: fusee };
})();
