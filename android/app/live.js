/* Modèles ajoutés sans réinstaller : catalogue du dépôt (modeles/catalogue.json), fusionné par-dessus celui de l'APK.
   types {code: {x|m, real, p, rot, near}}, liv {modèle: {compagnie: n°}}, fleet {compagnie: [codes]}, spec, cie, esp [{re, k, n, s, w, spec, rot}], files {chemin: {sha, n}} */
var Live = (function () {
  var cat = null,
    at = 0,
    busy = false,
    state = '',
    vig = {},
    esp = [];
  function apply(j) {
    var c;
    try {
      c = typeof j === 'string' ? JSON.parse(j) : j;
    } catch (e) {
      return false;
    }
    if (!c || !c.files) return false;
    if (LG !== 'fr') {
      Object.keys(c.cie || {}).forEach(function (a) {
        c.cie[a][1] = TD(c.cie[a][1]);
      });
      Object.keys(c.spec || {}).forEach(function (t) {
        c.spec[t][0] = TD(String(c.spec[t][0]));
      });
      (c.esp || []).forEach(function (e) {
        e.n = TD(e.n);
        e.s = TD(e.s);
        (e.spec || []).forEach(function (q) {
          q[0] = TD(q[0]);
          q[1] = TD(q[1]);
        });
      });
    }
    Object.keys(c.types || {}).forEach(function (t) {
      MODELS[t] = c.types[t];
    });
    Object.keys(c.liv || {}).forEach(function (m) {
      LIV[m] = Object.assign(LIV[m] || {}, c.liv[m]);
    });
    LIV.a320 = LIV.a20n;
    Object.keys(c.fleet || {}).forEach(function (a) {
      var F = (FLEET[a] = FLEET[a] || []);
      c.fleet[a].forEach(function (t) {
        if (F.indexOf(t) < 0) F.push(t);
      });
    });
    Object.assign(SPEC, c.spec || {});
    Object.keys(c.cie || {}).forEach(function (a) {
      CIE[a] = c.cie[a];
      AIRLINES[a] = CIE[a][0];
    });
    STYLES = c.styles || {};
    esp = c.esp || [];
    vig = {};
    Object.keys(c.files).forEach(function (f) {
      var m = /^vignettes\/(.+)\.webp$/.exec(f);
      if (m) vig[m[1]] = 1;
    });
    cat = c;
    Refus.trie(c.files);
    return true;
  }
  /* nouveautés d'un catalogue par rapport au précédent, en clair */
  function diff(a, b) {
    var o = [];
    a = a || {};
    Object.keys(b.types || {}).forEach(function (t) {
      if (!(a.types || {})[t]) o.push(nomType(t));
    });
    Object.keys(b.liv || {}).forEach(function (m) {
      Object.keys(b.liv[m]).forEach(function (c) {
        if (!((a.liv || {})[m] || {})[c] && o.indexOf('livrée ' + (CIE[c] || [c])[0]) < 0)
          o.push('livrée ' + (CIE[c] || [c])[0]);
      });
    });
    (b.esp || []).forEach(function (e) {
      if (
        !(a.esp || []).some(function (z) {
          return z.k === e.k;
        })
      )
        o.push(e.n);
    });
    Object.keys(b.styles || {}).forEach(function (t) {
      var x = (a.styles || {})[t] || [],
        m = b.styles[t].filter(function (s) {
          return !x.some(function (z) {
            return z.k === s.k;
          });
        }).length;
      if (m) o.push(nomType(t) + ' (peinture)');
    });
    return o;
  }
  window.__models = function (r) {
    busy = false;
    P = null;
    if (r === 'reseau' || /^http-5/.test(r)) {
      clearTimeout(re);
      if (n++ < 8)
        re = setTimeout(function () {
          check(true);
        }, 6e4);
    } else n = 0;
    state = r;
    at = Date.now();
    if (r === 'neuf') {
      var old = cat;
      if (apply(N.getModels())) {
        var d = diff(old, cat);
        if (d.length)
          ZENITH.toast(
            (d.length > 1 ? d.length + ' nouveautés 3D : ' : 'Nouveau en 3D : ') +
              d.slice(0, 3).join(', ') +
              (d.length > 3 ? '\u2026' : ''),
          );
        Col.refam(Satcat.brut);
        ZENITH.redraw();
        ZENITH.rattrape();
      }
    }
    var h = document.getElementById('lvp');
    if (h) h.hidden = true;
    if (r === 'neuf' && window.Hangar && Hangar.refresh) Hangar.refresh();
    var s = document.getElementById('lvst');
    if (s) s.textContent = text();
  };
  /* avancement : on dit ce qui arrive et combien il en reste, au lieu d'un silence de plusieurs minutes */
  var P = null,
    dit = 0,
    n = 0,
    re = 0;
  function avance() {
    if (!busy) return;
    try {
      P = JSON.parse(N.avanceModels());
    } catch (e) {
      return;
    }
    if (P[1] > 5 && Date.now() - dit > 6e5) {
      dit = Date.now();
      ZENITH.toast(
        'Nouveaux modèles 3D en route : ' + P[1] + ' fichiers, ' + Math.max(1, Math.round(P[2] / 1048576)) + ' Mo',
      );
    }
    var s = document.getElementById('lvst');
    if (s) s.textContent = text();
    var h = document.getElementById('lvp');
    if (h) {
      h.hidden = !P[1];
      if (P[1]) h.textContent = phrase();
    }
    setTimeout(avance, 700);
  }
  function phrase() {
    return P && P[1] ? 'Nouveaux modèles 3D : ' + P[0] + ' sur ' + P[1] + ' reçus. Garde l\u2019appli ouverte.' : '';
  }
  function check(force) {
    if (!N.syncModels || busy || (!force && Date.now() - at < 18e5)) return;
    busy = true;
    N.syncModels();
    if (N.avanceModels) setTimeout(avance, 1200);
    var s = document.getElementById('lvst');
    if (s) s.textContent = text();
  }
  function text() {
    var n = cat
        ? Object.keys(cat.types || {}).length +
          Object.keys(cat.liv || {}).reduce(function (t, m) {
            return t + Object.keys(cat.liv[m]).length;
          }, 0) +
          (cat.esp || []).length
        : 0,
      b = cat
        ? 'Catalogue du ' +
          new Date(cat.date).toLocaleDateString(LOC, { day: 'numeric', month: 'long' }) +
          ', ' +
          n +
          (n > 1 ? ' ajouts' : ' ajout') +
          '. '
        : '';
    return busy
      ? phrase() || 'Vérification en cours\u2026'
      : b +
          (state === 'http-404'
            ? 'Le catalogue en ligne n\u2019est pas disponible. Les modèles déjà reçus restent.'
            : state === 'reseau' || /^http/.test(state)
              ? 'Vérification impossible, nouvel essai plus tard.'
              : state
                ? 'À jour.'
                : '');
  }
  try {
    if (!N.getModels || !apply(N.getModels() || '')) Refus.trie({});
  } catch (e) {}
  return {
    refuse: function (t) {
      Refus.modele(t, cat && cat.files);
    },
    phrase: phrase,
    hist: function () {
      return cat && cat.hist;
    },
    apply: apply,
    check: check,
    text: text,
    diff: diff,
    a: function (f) {
      return !!(cat && cat.files[f]);
    },
    vig: function (k) {
      return !!vig[k];
    },
    esp: function () {
      return esp;
    },
    objet: function (raw) {
      return (
        esp.find(function (e) {
          return String(raw || '').indexOf(e.re) === 0;
        }) || null
      );
    },
  };
})();
