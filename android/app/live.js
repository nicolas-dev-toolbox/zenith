/* Models added without reinstalling: catalogue of the repository, merged over the one of the app.
   types {code: {x|m, real, p, rot, near}}, liv {model: {airline: number}}, fleet {airline: [codes]}, spec, cie, esp [{re, k, n, s, w, spec, rot}], files {path: {sha, n}} */
var Live = (function () {
  var cat = null,
    at = 0,
    busy = false,
    state = '',
    thumbnail = {},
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
    thumbnail = {};
    Object.keys(c.files).forEach(function (f) {
      var m = /^vignettes\/(.+)\.webp$/.exec(f);
      if (m) thumbnail[m[1]] = 1;
    });
    cat = c;
    Refus.byRarity(c.files);
    return true;
  }
  /* What a catalogue brings compared with the previous one, in words. */
  function diff(a, b) {
    var o = [];
    a = a || {};
    Object.keys(b.types || {}).forEach(function (t) {
      if (!(a.types || {})[t]) o.push(typeName(t));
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
      if (m) o.push(typeName(t) + ' (peinture)');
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
        Col.regroup(Satcat.rawText);
        ZENITH.redraw();
        ZENITH.catchUp();
      }
    }
    var h = document.getElementById('lvp');
    if (h) h.hidden = true;
    if (r === 'neuf' && window.Hangar && Hangar.refresh) Hangar.refresh();
    var s = document.getElementById('lvst');
    if (s) s.textContent = text();
  };
  /* Progress: say what is coming and how much is left, instead of several minutes of silence. */
  var P = null,
    describe = 0,
    n = 0,
    re = 0;
  function progress() {
    if (!busy) return;
    try {
      P = JSON.parse(N.modelsProgress());
    } catch (e) {
      return;
    }
    if (P[1] > 5 && Date.now() - describe > 6e5) {
      describe = Date.now();
      ZENITH.toast(
        'Nouveaux modèles 3D en route : ' + P[1] + ' fichiers, ' + Math.max(1, Math.round(P[2] / 1048576)) + ' Mo',
      );
    }
    var s = document.getElementById('lvst');
    if (s) s.textContent = text();
    var h = document.getElementById('lvp');
    if (h) {
      h.hidden = !P[1];
      if (P[1]) h.textContent = sentence();
    }
    setTimeout(progress, 700);
  }
  function sentence() {
    return P && P[1] ? 'Nouveaux modèles 3D : ' + P[0] + ' sur ' + P[1] + ' reçus. Garde l\u2019appli ouverte.' : '';
  }
  function check(force) {
    if (!N.syncModels || busy || (!force && Date.now() - at < 18e5)) return;
    busy = true;
    N.syncModels();
    if (N.modelsProgress) setTimeout(progress, 1200);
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
      ? sentence() || 'Vérification en cours\u2026'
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
    if (!N.getModels || !apply(N.getModels() || '')) Refus.byRarity({});
  } catch (e) {}
  return {
    refuse: function (t) {
      Refus.modele(t, cat && cat.files);
    },
    sentence: sentence,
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
    hasThumbnail: function (k) {
      return !!thumbnail[k];
    },
    esp: function () {
      return esp;
    },
    object: function (raw) {
      return (
        esp.find(function (e) {
          return String(raw || '').indexOf(e.re) === 0;
        }) || null
      );
    },
  };
})();
