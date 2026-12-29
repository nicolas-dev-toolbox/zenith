/* Models added without reinstalling: catalogue of the repository, merged over the one of the app.
   types {code: {x|m, real, p, rot, near}}, liv {model: {airline: number}}, fleet {airline: [codes]}, spec, cie, esp [{re, k, n, s, w, spec, rot}], files {path: {sha, n}} */
var Live = (function () {
  var cat = null,
    appliedAt = 0,
    busy = false,
    state = '',
    thumbnail = {},
    esp = [];
  function apply(j) {
    var content;
    try {
      content = typeof j === 'string' ? JSON.parse(j) : j;
    } catch (e) {
      return false;
    }
    if (!content || !content.files) return false;
    if (LG !== 'fr') {
      Object.keys(content.cie || {}).forEach(function (a) {
        content.cie[a][1] = TD(content.cie[a][1]);
      });
      Object.keys(content.spec || {}).forEach(function (t) {
        content.spec[t][0] = TD(String(content.spec[t][0]));
      });
      (content.esp || []).forEach(function (e) {
        e.n = TD(e.n);
        e.s = TD(e.s);
        (e.spec || []).forEach(function (q) {
          q[0] = TD(q[0]);
          q[1] = TD(q[1]);
        });
      });
    }
    Object.keys(content.types || {}).forEach(function (t) {
      MODELS[t] = content.types[t];
    });
    Object.keys(content.liv || {}).forEach(function (m) {
      LIV[m] = Object.assign(LIV[m] || {}, content.liv[m]);
    });
    LIV.a320 = LIV.a20n;
    Object.keys(content.fleet || {}).forEach(function (a) {
      var F = (FLEET[a] = FLEET[a] || []);
      content.fleet[a].forEach(function (t) {
        if (F.indexOf(t) < 0) F.push(t);
      });
    });
    Object.assign(SPEC, content.spec || {});
    Object.keys(content.cie || {}).forEach(function (a) {
      CIE[a] = content.cie[a];
      AIRLINES[a] = CIE[a][0];
    });
    STYLES = content.styles || {};
    esp = content.esp || [];
    thumbnail = {};
    Object.keys(content.files).forEach(function (f) {
      var m = /^vignettes\/(.+)\.webp$/.exec(f);
      if (m) thumbnail[m[1]] = 1;
    });
    cat = content;
    Rejected.byRarity(content.files);
    return true;
  }
  /* What a catalogue brings compared with the previous one, in words. */
  function diff(before, after) {
    var news = [];
    before = before || {};
    Object.keys(after.types || {}).forEach(function (t) {
      if (!(before.types || {})[t]) news.push(typeName(t));
    });
    Object.keys(after.liv || {}).forEach(function (m) {
      Object.keys(after.liv[m]).forEach(function (c) {
        if (!((before.liv || {})[m] || {})[c] && news.indexOf('livery ' + (CIE[c] || [c])[0]) < 0)
          news.push('livery ' + (CIE[c] || [c])[0]);
      });
    });
    (after.esp || []).forEach(function (e) {
      if (
        !(before.esp || []).some(function (z) {
          return z.k === e.k;
        })
      )
        news.push(e.n);
    });
    Object.keys(after.styles || {}).forEach(function (t) {
      var x = (before.styles || {})[t] || [],
        m = after.styles[t].filter(function (s) {
          return !x.some(function (z) {
            return z.k === s.k;
          });
        }).length;
      if (m) news.push(typeName(t) + ' (paint)');
    });
    return news;
  }
  window.__models = function (result) {
    busy = false;
    latest = null;
    if (result === 'reseau' || /^http-5/.test(result)) {
      clearTimeout(restart);
      if (polls++ < 8)
        restart = setTimeout(function () {
          check(true);
        }, 6e4);
    } else polls = 0;
    state = result;
    appliedAt = Date.now();
    if (result === 'neuf') {
      var old = cat;
      if (apply(N.getModels())) {
        var d = diff(old, cat);
        if (d.length)
          ZENITH.toast(
            (d.length > 1 ? d.length + ' new 3D models: ' : 'New in 3D: ') +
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
    if (result === 'neuf' && window.Hangar && Hangar.refresh) Hangar.refresh();
    var s = document.getElementById('lvst');
    if (s) s.textContent = text();
  };
  /* Progress: say what is coming and how much is left, instead of several minutes of silence. */
  var latest = null,
    describe = 0,
    polls = 0,
    restart = 0;
  function progress() {
    if (!busy) return;
    try {
      latest = JSON.parse(N.modelsProgress());
    } catch (e) {
      return;
    }
    if (latest[1] > 5 && Date.now() - describe > 6e5) {
      describe = Date.now();
      ZENITH.toast(
        'New 3D models on their way: ' + latest[1] + ' files, ' + Math.max(1, Math.round(latest[2] / 1048576)) + ' MB',
      );
    }
    var s = document.getElementById('lvst');
    if (s) s.textContent = text();
    var h = document.getElementById('lvp');
    if (h) {
      h.hidden = !latest[1];
      if (latest[1]) h.textContent = sentence();
    }
    setTimeout(progress, 700);
  }
  function sentence() {
    return latest && latest[1]
      ? 'New 3D models: ' + latest[0] + ' of ' + latest[1] + ' received. Keep the app open.'
      : '';
  }
  function check(force) {
    if (!N.syncModels || busy || (!force && Date.now() - appliedAt < 18e5)) return;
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
        ? 'Catalogue of ' +
          new Date(cat.date).toLocaleDateString(LOC, { day: 'numeric', month: 'long' }) +
          ', ' +
          n +
          (n > 1 ? ' additions' : ' addition') +
          '. '
        : '';
    return busy
      ? sentence() || 'Checking…'
      : b +
          (state === 'http-404'
            ? 'The online catalogue is unavailable. Models already received are kept.'
            : state === 'reseau' || /^http/.test(state)
              ? 'Could not check, will try again later.'
              : state
                ? 'Up to date.'
                : '');
  }
  try {
    if (!N.getModels || !apply(N.getModels() || '')) Rejected.byRarity({});
  } catch (e) {}
  return {
    refuse: function (t) {
      Rejected.modelRejected(t, cat && cat.files);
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
