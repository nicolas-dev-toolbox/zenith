/* Credits, licences and privacy (Settings). One line = [name, what it is for, licence or condition, address]. Every new source must be added here. */
var Credits = (function () {
  var L = [
    [
      'Live aircraft',
      [
        ['adsb.fi', 'Aircraft positions', 'Personal, non-commercial use', 'https://adsb.fi'],
        ['FlyItalyADSB', 'Aircraft positions, with your key', 'CC BY-SA 4.0', 'https://flyitalyadsb.com'],
        ['adsb.lol', 'Aircraft positions', 'ODbL 1.0', 'https://adsb.lol'],
        ['OpenSky Network', 'Aircraft positions', 'Research and non-commercial use', 'https://opensky-network.org'],
        ['AvioADSB', 'Aircraft positions', 'CC BY-NC 4.0', 'https://avioadsb.org'],
        ['Open Glider Network', 'Gliders and balloons', 'ODbL 1.0', 'https://www.glidernet.org'],
        ['SondeHub', 'Weather balloons', 'CC BY-SA 2.0', 'https://sondehub.org'],
      ],
    ],
    [
      'Identification and routes',
      [
        ['adsbdb', 'Model, airline and route', 'Free access', 'https://www.adsbdb.com'],
        ['hexdb.io', 'Model, as a fallback', 'Free access', 'https://hexdb.io'],
        [
          'VRS Standing Data',
          'Routes, types and airlines',
          'Free access',
          'https://github.com/vradarserver/standing-data',
        ],
        ['OpenFlights', 'Former airline names', 'Open Database License', 'https://openflights.org/data'],
        [
          'tar1090-db, Mictronics',
          'Number of aircraft, for rarity',
          'Public community database',
          'https://github.com/wiedehopf/tar1090-db',
        ],
      ],
    ],
    [
      'Space, weather and map',
      [
        ['CelesTrak', 'Orbits and satellite registry', 'Free access', 'https://celestrak.org'],
        ['SatNOGS DB', 'Satellite operators', 'CC BY-SA 4.0', 'https://db.satnogs.org'],
        ['Global Meteor Network', 'Shooting stars', 'CC BY 4.0', 'https://globalmeteornetwork.org'],
        ['NASA/JPL, CNEOS and Horizons', 'Asteroids and comets', 'Public data', 'https://cneos.jpl.nasa.gov'],
        ['Natural Earth', 'Regions of the logbook', 'Public domain', 'https://www.naturalearthdata.com'],
        ['Open-Meteo', 'Weather', 'CC BY 4.0, non-commercial use', 'https://open-meteo.com'],
        [
          'Esri, Vantor, Earthstar Geographics',
          'Satellite imagery and place names',
          'With the GIS community',
          'https://www.esri.com',
        ],
        [
          'IGN Géoplateforme',
          'Satellite imagery, as a fallback',
          'Open Licence 2.0 (France)',
          'https://geoservices.ign.fr',
        ],
        ['IGN, PNOA', 'Satellite imagery, as a fallback', 'CC BY 4.0 (Spain), scne.es', 'https://pnoa.ign.es'],
        ['swisstopo', 'Satellite imagery, as a fallback', 'Open data (Switzerland)', 'https://www.swisstopo.admin.ch'],
        ['basemap.at', 'Satellite imagery, as a fallback', 'CC BY 4.0 (Austria)', 'https://basemap.at'],
        ['PDOK, Beeldmateriaal', 'Satellite imagery, as a fallback', 'CC BY 4.0 (Netherlands)', 'https://www.pdok.nl'],
        ['USGS', 'Satellite imagery, as a fallback', 'Public domain (United States)', 'https://www.usgs.gov'],
        ['GSI', 'Satellite imagery, as a fallback', 'Reuse with credit (Japan)', 'https://maps.gsi.go.jp'],
      ],
    ],
    [
      'Friends',
      [
        [
          'Nostr relays',
          'Carry the profiles, encrypted',
          'damus.io, primal.net, ditto.pub, coinos.io, nos.lol, offchain.pub',
          'https://nostr.com',
        ],
      ],
    ],
    [
      'Photos and texts',
      [
        [
          'Planespotters.net',
          'Photo of the exact aircraft',
          'Belongs to its author, named under the image',
          'https://www.planespotters.net',
        ],
        ['Wikimedia Commons', 'Photos', 'Licence of each photo, author named', 'https://commons.wikimedia.org'],
        ['Wikipedia', 'Photos and articles', 'CC BY-SA 4.0', 'https://www.wikipedia.org'],
      ],
    ],
    [
      '3D models and liveries',
      [
        [
          'FlightGear and its contributors',
          'Aircraft, helicopters and liveries',
          'GPL v2 or later',
          'https://www.flightgear.org',
          'LICENSE-models-GPL2.txt',
        ],
        [
          'NASA',
          'Space station, satellites, shapes of the asteroids',
          'Free to use, source credited',
          'https://nasa3d.arc.nasa.gov',
        ],
        [
          'Zénith',
          'Rockets, satellites and aircraft drawn for the app',
          'GPL v2 or later',
          'https://github.com/nicolas-dev-toolbox/zenith',
        ],
        [
          'Author of each model',
          'Full list, model by model',
          'GPL',
          'https://github.com/nicolas-dev-toolbox/zenith/blob/main/CREDITS.md',
        ],
      ],
    ],
    [
      'The Island',
      [
        ['FlightGear', 'Sounds of the engines', 'GPL v2 or later', 'https://www.flightgear.org'],
        ['Quaternius', 'Plants and rocks', 'CC0, public domain', 'https://quaternius.com'],
        ['Kayque Rotondo', 'Characters', 'CC0, public domain', 'https://quaternius.com'],
        ['ambientCG', 'Ground and walls', 'CC0, public domain', 'https://ambientcg.com'],
        ['Sketchbook', 'Idea of the controls', 'MIT', 'https://github.com/swift502/Sketchbook'],
        [
          'Gabarito',
          'Lettering',
          'SIL Open Font License',
          'https://github.com/naipefoundry/gabarito',
          'LICENSE-gabarito.txt',
        ],
      ],
    ],
    [
      'Software',
      [
        ['three.js', '3D rendering', 'MIT', 'https://threejs.org', 'LICENSE-three.txt'],
        ['noble-curves', 'Profile signatures', 'MIT', 'https://github.com/paulmillr/noble-curves', 'LICENSE-noble.txt'],
        [
          'qrcode-generator',
          'QR code',
          'MIT',
          'https://github.com/kazuhikoarase/qrcode-generator',
          'LICENSE-qrcode.txt',
        ],
        [
          'satellite.js',
          'Orbit calculations',
          'MIT',
          'https://github.com/shashwatak/satellite-js',
          'LICENSE-satellite.js.txt',
        ],
      ],
    ],
    [
      'Fonts',
      [
        ['Anybody', 'Titles', 'OFL 1.1', 'https://github.com/Etcetera-Type-Co/Anybody', 'LICENSE-Anybody.txt'],
        ['B612', 'Radar theme', 'OFL 1.1', 'https://github.com/polarsys/b612', 'LICENSE-B612.txt'],
        [
          'Schibsted Grotesk',
          'Ticket theme',
          'OFL 1.1',
          'https://github.com/schibsted/schibsted-grotesk',
          'LICENSE-schibsted-grotesk.txt',
        ],
        [
          'League Spartan',
          'Poster theme',
          'OFL 1.1',
          'https://github.com/theleagueof/league-spartan',
          'LICENSE-league-spartan.txt',
        ],
        ['Mona Sans', 'Sky theme', 'OFL 1.1', 'https://github.com/github/mona-sans', 'LICENSE-mona-sans.txt'],
        ['Archivo', 'Window theme', 'OFL 1.1', 'https://github.com/Omnibus-Type/Archivo', 'LICENSE-archivo.txt'],
        [
          'Hanken Grotesk',
          'Window theme',
          'OFL 1.1',
          'https://github.com/marcologous/hanken-grotesk',
          'LICENSE-hanken-grotesk.txt',
        ],
      ],
    ],
  ];
  var CO = [
    [
      'Free, no ads',
      'Zénith is not for sale, shows no ads and contains no purchases. Several services are free on that condition: do not resell the app or use it commercially.',
    ],
    [
      'For fun, never for flying',
      'Positions come from volunteers who receive aircraft signals. They can be wrong, late or missing. Never use Zénith to fly or for anything related to safety.',
    ],
    [
      'What leaves the phone',
      'Your position rounded to about one kilometre, sent to the aircraft, balloon and weather services to know what is passing. The map requests imagery of the place shown. Each service also sees your internet address, like any website.',
    ],
    [
      'What stays on the phone',
      'Your collection, log, settings and keys. Zénith has no account, no server and no analytics.',
    ],
    [
      'If you create a friends profile',
      'Your nickname, your cards, the day you got them and your showcase are sent encrypted to public relays. Only people with your link can read them. Never your position, nor the time or distance of a pass. “Delete my profile” asks the relays to empty it, but a relay may keep a copy, unreadable without your link.',
    ],
    ['Clear all', 'Uninstall Zénith, or clear its data in the Android settings.'],
    [
      'Trademarks',
      'Airline and manufacturer names and colours belong to them. Zénith is not affiliated with any of them.',
    ],
  ];
  function e(s) {
    return ZENITH.esc(s);
  }
  function page() {
    return (
      '<p class="txt0">Zénith exists thanks to these services and authors. Tap a line to see the source.</p>' +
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
      '<h3>Licence texts</h3><div class="bx grl">' +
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
