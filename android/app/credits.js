/* Credits, licences and privacy (Settings). One line = [name, what it is for, licence or condition, address]. Every new source must be added here. */
var Credits = (function () {
  var L = [
    [
      'Avions en direct',
      [
        ['adsb.fi', 'Position des avions', 'Usage personnel, non commercial', 'https://adsb.fi'],
        ['FlyItalyADSB', 'Position des avions, avec ta clé', 'CC BY-SA 4.0', 'https://flyitalyadsb.com'],
        ['adsb.lol', 'Position des avions', 'ODbL 1.0', 'https://adsb.lol'],
        ['OpenSky Network', 'Position des avions', 'Recherche et usage non commercial', 'https://opensky-network.org'],
        ['AvioADSB', 'Position des avions', 'CC BY-NC 4.0', 'https://avioadsb.org'],
        ['Open Glider Network', 'Planeurs et ballons', 'ODbL 1.0', 'https://www.glidernet.org'],
        ['SondeHub', 'Ballons-sondes', 'CC BY-SA 2.0', 'https://sondehub.org'],
      ],
    ],
    [
      'Identification et trajets',
      [
        ['adsbdb', 'Modèle, compagnie et trajet', 'Accès libre', 'https://www.adsbdb.com'],
        ['hexdb.io', 'Modèle, en secours', 'Accès libre', 'https://hexdb.io'],
        [
          'VRS Standing Data',
          'Trajets, types et compagnies',
          'Accès libre',
          'https://github.com/vradarserver/standing-data',
        ],
        ['OpenFlights', 'Anciens noms des compagnies', 'Open Database License', 'https://openflights.org/data'],
        [
          'tar1090-db, Mictronics',
          'Nombre d\u2019appareils, pour la rareté',
          'Base communautaire publique',
          'https://github.com/wiedehopf/tar1090-db',
        ],
      ],
    ],
    [
      'Espace, météo et carte',
      [
        ['CelesTrak', 'Orbites et registre des satellites', 'Accès libre', 'https://celestrak.org'],
        ['SatNOGS DB', 'Opérateur des satellites', 'CC BY-SA 4.0', 'https://db.satnogs.org'],
        ['Open-Meteo', 'Météo', 'CC BY 4.0, usage non commercial', 'https://open-meteo.com'],
        [
          'Esri, Vantor, Earthstar Geographics',
          'Images satellite et noms de lieux',
          'Avec la communauté SIG',
          'https://www.esri.com',
        ],
        ['IGN Géoplateforme', 'Images satellite, en secours', 'Licence Ouverte 2.0', 'https://geoservices.ign.fr'],
      ],
    ],
    [
      'Amis',
      [
        [
          'Relais Nostr',
          'Transport des profils, chiffrés',
          'damus.io, primal.net, ditto.pub, coinos.io, nos.lol, offchain.pub',
          'https://nostr.com',
        ],
      ],
    ],
    [
      'Photos et textes',
      [
        [
          'Planespotters.net',
          'Photo de l\u2019appareil exact',
          'Photo de son auteur, nommé sous l\u2019image',
          'https://www.planespotters.net',
        ],
        ['Wikimedia Commons', 'Photos', 'Licence de chaque photo, auteur nommé', 'https://commons.wikimedia.org'],
        ['Wikipédia', 'Photos et articles', 'CC BY-SA 4.0', 'https://www.wikipedia.org'],
      ],
    ],
    [
      'Modèles 3D et livrées',
      [
        [
          'FlightGear et ses contributeurs',
          'Avions, hélicoptères et livrées',
          'GPL v2 ou ultérieure',
          'https://www.flightgear.org',
          'LICENSE-modeles-GPL2.txt',
        ],
        ['NASA', 'Station spatiale et satellites', 'Libre d\u2019usage, source citée', 'https://nasa3d.arc.nasa.gov'],
        [
          'Zénith',
          'Fusées, satellites et avions dessinés pour l\u2019appli',
          'GPL v2 ou ultérieure',
          'https://github.com/nicolas-dev-toolbox/zenith',
        ],
        [
          'Auteur de chaque modèle',
          'Liste complète, modèle par modèle',
          'GPL',
          'https://github.com/nicolas-dev-toolbox/zenith/blob/main/CREDITS.md',
        ],
      ],
    ],
    [
      'Logiciels',
      [
        ['three.js', 'Rendu 3D', 'MIT', 'https://threejs.org', 'LICENSE-three.txt'],
        [
          'noble-curves',
          'Signature des profils',
          'MIT',
          'https://github.com/paulmillr/noble-curves',
          'LICENSE-noble.txt',
        ],
        [
          'qrcode-generator',
          'QR code',
          'MIT',
          'https://github.com/kazuhikoarase/qrcode-generator',
          'LICENSE-qrcode.txt',
        ],
        [
          'satellite.js',
          'Calcul des orbites',
          'MIT',
          'https://github.com/shashwatak/satellite-js',
          'LICENSE-satellite.js.txt',
        ],
      ],
    ],
    [
      'Polices',
      [
        ['Anybody', 'Titres', 'OFL 1.1', 'https://github.com/Etcetera-Type-Co/Anybody', 'LICENSE-Anybody.txt'],
        ['B612', 'Thème Radar', 'OFL 1.1', 'https://github.com/polarsys/b612', 'LICENSE-B612.txt'],
        [
          'Schibsted Grotesk',
          'Thème Billet',
          'OFL 1.1',
          'https://github.com/schibsted/schibsted-grotesk',
          'LICENSE-schibsted-grotesk.txt',
        ],
        [
          'League Spartan',
          'Thème Affiche',
          'OFL 1.1',
          'https://github.com/theleagueof/league-spartan',
          'LICENSE-league-spartan.txt',
        ],
        ['Mona Sans', 'Thème Ciel', 'OFL 1.1', 'https://github.com/github/mona-sans', 'LICENSE-mona-sans.txt'],
        ['Archivo', 'Thème Hublot', 'OFL 1.1', 'https://github.com/Omnibus-Type/Archivo', 'LICENSE-archivo.txt'],
        [
          'Hanken Grotesk',
          'Thème Hublot',
          'OFL 1.1',
          'https://github.com/marcologous/hanken-grotesk',
          'LICENSE-hanken-grotesk.txt',
        ],
      ],
    ],
  ];
  var CO = [
    [
      'Gratuite, sans publicité',
      'Zénith ne se vend pas, n\u2019affiche aucune publicité et ne contient aucun achat. Plusieurs services sont gratuits à cette condition : ne revends pas l\u2019appli et n\u2019en fais pas un usage commercial.',
    ],
    [
      'Pour le plaisir, jamais pour voler',
      'Les positions viennent de bénévoles qui captent les signaux des avions. Elles peuvent être fausses, en retard ou manquer. N\u2019utilise jamais Zénith pour piloter ou pour une question de sécurité.',
    ],
    [
      'Ce qui sort du téléphone',
      'Ta position arrondie à environ un kilomètre, envoyée aux services d\u2019avions, de ballons et de météo pour savoir ce qui passe. La carte demande les images de l\u2019endroit affiché. Chaque service voit aussi ton adresse internet, comme n\u2019importe quel site.',
    ],
    [
      'Ce qui reste sur le téléphone',
      'Ta collection, ton journal, tes réglages et tes clés. Zénith n\u2019a ni compte, ni serveur, ni mesure d\u2019audience.',
    ],
    [
      'Si tu crées un profil pour tes amis',
      'Ton pseudo, tes cartes, le jour où tu les as eues et ta vitrine partent chiffrés sur des relais publics. Seuls ceux qui ont ton lien peuvent les lire. Jamais ta position, ni l\u2019heure ou la distance d\u2019un passage. « Supprimer mon profil » demande aux relais de le vider, mais un relais peut en garder une copie, illisible sans ton lien.',
    ],
    ['Tout effacer', 'Désinstalle Zénith, ou efface ses données dans les réglages Android.'],
    [
      'Marques',
      'Les noms et couleurs des compagnies et des constructeurs leur appartiennent. Zénith n\u2019est lié à aucun d\u2019eux.',
    ],
  ];
  function e(s) {
    return ZENITH.esc(s);
  }
  function page() {
    return (
      '<p class="txt0">Zénith existe grâce à ces services et à ces auteurs. Touche une ligne pour voir la source.</p>' +
      L.map(function (g, i) {
        return (
          '<h3>' +
          g[0] +
          '</h3><div class="bx grl">' +
          g[1]
            .map(function (x, j) {
              return (
                '<button class="ln" data-cr="' +
                i +
                '.' +
                j +
                '"><span><b>' +
                e(x[0]) +
                '</b><small>' +
                x[1] +
                '</small><small class="lc">' +
                x[2] +
                '</small></span>' +
                CHV +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        );
      }).join('') +
      '<h3>Textes des licences</h3><div class="bx grl">' +
      [].concat
        .apply(
          [],
          L.map(function (g) {
            return g[1];
          }),
        )
        .filter(function (x) {
          return x[4];
        })
        .map(function (x) {
          return (
            '<button class="ln" data-lic="' +
            x[4] +
            '"><span><b>' +
            e(x[0]) +
            '</b><small>' +
            x[2] +
            '</small></span>' +
            CHV +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  var CHV = '<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  function life() {
    return CO.map(function (c) {
      return '<h3>' + c[0] + '</h3><p class="txt0">' + c[1] + '</p>';
    }).join('');
  }
  function handleClick(ev, va) {
    var b = ev.target.closest('[data-cr],[data-lic]');
    if (!b) return false;
    if (b.dataset.cr) {
      var i = b.dataset.cr.split('.');
      N.open(L[i[0]][1][i[1]][3]);
      return true;
    }
    fetch(b.dataset.lic)
      .then(function (r) {
        return r.text();
      })
      .then(function (t) {
        va('licence');
        var p = document.getElementById('lict');
        if (p) p.textContent = t;
      });
    return true;
  }
  return { page: page, life: life, handleClick: handleClick };
})();
