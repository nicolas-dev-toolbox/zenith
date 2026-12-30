/* Forecasts between friends: the same model, each under their own sky, for a day or a week. Who guesses best how many times it will pass?
   Nothing is staked and nobody loses anything. Travels inside the encrypted word to the friend (friends.js): each phone writes only its own side.
   A guess leaves as a print (hash); the number itself is sent once the days are over, so nobody can adjust theirs. Only totals are sent, never a time or a distance. */
var Forecasts = (function () {
  var DAY = 864e5,
    LENGTHS = [1, 7],
    ANSWER_DAYS = 7,
    MOST = 5,
    MAX_GUESS = 9999,
    app;
  function today() {
    return Col.dayOf(Date.now());
  }
  function mine() {
    return (app.me().pr = app.me().pr || []);
  }
  function sealed(id, salt, guess) {
    return Nobl.hash(id + '|' + salt + '|' + guess).slice(0, 24);
  }
  function hex(n) {
    return Nobl.hex(Relays.randomBytes(n));
  }

  /* ── rules ── */
  /* Relative gap: 12 for 10 is as good as 120 for 100, so a quiet sky has the same chances as a busy one. */
  function gap(guess, passes) {
    return Math.abs(guess - passes) / Math.max(guess, passes, 1);
  }
  function outcome(f) {
    var a = gap(f.g, f.r),
      b = gap(f.o.g, f.o.r);
    return Math.abs(a - b) < 1e-9 ? 'even' : a < b ? 'won' : 'lost';
  }
  function sides(f) {
    return ((app.received()[f.f] || {}).fc || []).filter(function (x) {
      return x.i === f.i;
    })[0];
  }
  /* What my friend wrote since last time. Their print is kept as it first came. */
  function listen(f) {
    var x = sides(f);
    if (!x) return;
    f.o = f.o || {};
    if (x.x) f.w = 'refused';
    if (x.c && !f.o.c) f.o.c = x.c;
    if (!f.d && x.d > f.a && x.d <= f.a + ANSWER_DAYS + 1) f.d = x.d;
    if (x.r != null && f.o.r == null && f.o.c === sealed(f.i, x.s, x.g)) {
      f.o.g = x.g;
      f.o.r = x.r;
    }
  }
  /* Moves every forecast forward; returns the friends to write to. */
  function advance() {
    var write = {},
      now = today();
    mine().forEach(function (f) {
      if (f.w) return;
      listen(f);
      if (f.w) return;
      if (f.d && now >= f.d + f.k && f.r == null) {
        f.r = Col.passes(f.t, f.d, f.k);
        write[f.f] = 1;
      }
      if (f.r != null && f.o && f.o.r != null) {
        f.w = outcome(f);
        f.e = now;
        if (f.w !== 'lost') Play.forecast(f.t);
        ZENITH.toast(
          f.w === 'lost'
            ? PHR('{0} was closer: {1}', app.nameOf(f.f), typeName(f.t))
            : PHR('Forecast won: {0}', typeName(f.t)) + ', +' + Play.FORECAST + ' points',
        );
      } else if (now > (f.d ? f.d + f.k + 14 : f.a + ANSWER_DAYS + 3)) {
        f.w = 'silent';
        f.e = now;
      }
    });
    app.me().pr = mine().filter(function (f) {
      return !f.w || now - (f.e || f.a) < 30;
    });
    return Object.keys(write);
  }
  /* My side, as my friend will read it. */
  function outgoing(friend) {
    return mine()
      .filter(function (f) {
        return f.f === friend;
      })
      .map(function (f) {
        if (f.x) return { i: f.i, x: 1 };
        var o = { i: f.i, t: f.t, k: f.k, a: f.a, d: f.d || 0, c: sealed(f.i, f.s, f.g) };
        if (f.r != null) Object.assign(o, { g: f.g, s: f.s, r: f.r });
        return o;
      });
  }
  function whole(n, most) {
    return Number.isInteger(n) && n >= 0 && n <= most;
  }
  /* Never trust what comes from outside. */
  function readable(list) {
    return (Array.isArray(list) ? list : []).slice(0, 40).filter(function (x) {
      if (!x || !/^[0-9a-f]{12}$/.test(x.i)) return false;
      if (x.x) return true;
      return (
        /^[A-Z0-9]{2,4}$/.test(x.t) &&
        LENGTHS.indexOf(x.k) >= 0 &&
        whole(x.a, 1e5) &&
        whole(x.d, 1e5) &&
        /^[0-9a-f]{24}$/.test(x.c) &&
        (x.r == null || (whole(x.r, 1e5) && whole(x.g, MAX_GUESS) && /^[0-9a-f]{16}$/.test(x.s)))
      );
    });
  }
  function invitations() {
    var known = {};
    mine().forEach(function (f) {
      known[f.i] = 1;
    });
    return app.friends().reduce(function (all, friend) {
      return all.concat(
        ((app.received()[friend.p] || {}).fc || [])
          .filter(function (x) {
            return !x.x && !x.d && !known[x.i] && Col.has('t', x.t) && today() <= x.a + ANSWER_DAYS;
          })
          .map(function (x) {
            return { friend: friend, x: x };
          }),
      );
    }, []);
  }
  function running(friend) {
    return mine().filter(function (f) {
      return f.f === friend && !f.w;
    }).length;
  }
  function add(friend, f) {
    mine().push(Object.assign({ f: friend, s: hex(8), a: today() }, f));
    app.keep();
    app.word(friend);
  }

  /* ── screens ── */
  function dateText(d) {
    return d === today() + 1
      ? 'tomorrow'
      : new Date(d * DAY + DAY / 2).toLocaleDateString(LOC, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  }
  function lengthText(k) {
    return k === 1 ? 'over one day' : 'over one week';
  }
  function perDay(type) {
    var e = Col.get('t', type);
    return e ? e.n / Math.max(1, (Date.now() - e.f) / DAY) : 0;
  }
  function usualText(type) {
    var n = perDay(type);
    return n >= 0.95
      ? PHR('About {0} a day above you', ZENITH.fr(n, n < 10 ? 1 : 0))
      : PHR('About {0} a week above you', ZENITH.fr(n * 7, n * 7 < 10 ? 1 : 0));
  }
  function stateText(f) {
    var name = app.nameOf(f.f),
      said = PHR('You said {0}.', f.g);
    if (f.w === 'refused') return PHR('{0} is not playing this one.', name);
    if (f.w === 'silent') return PHR('No answer from {0}.', name);
    if (f.w)
      return (
        { won: 'Won. ', lost: 'Lost. ', even: 'Equal, you both win. ' }[f.w] +
        PHR('You: {0} said, {1} flown.', f.g, f.r) +
        ' ' +
        PHR('{0}: {1} said, {2} flown.', name, f.o.g, f.o.r)
      );
    if (!f.d) return PHR('Waiting for the answer of {0}.', name) + ' ' + said;
    if (today() < f.d) return PHR('Starts {0}, {1}.', dateText(f.d), lengthText(f.k)) + ' ' + said;
    if (f.r == null)
      return (
        PHR('{0} so far.', Col.passes(f.t, f.d, f.k)) +
        ' ' +
        said +
        ' ' +
        (f.d + f.k - 1 === today() ? 'Last day.' : PHR('Until {0}.', dateText(f.d + f.k - 1)))
      );
    return PHR('Over: {0} flown.', f.r) + ' ' + said + ' ' + PHR('Waiting for the total of {0}.', name);
  }
  function rowHtml(f) {
    return (
      '<button class="ln" data-mine="t|' +
      f.t +
      '">' +
      app.crest('t|' + f.t) +
      '<span><b>' +
      ZENITH.esc(PHR('{0}, with {1}', typeName(f.t), app.nameOf(f.f))) +
      '</b><small>' +
      ZENITH.esc(stateText(f)) +
      '</small></span></button>'
    );
  }
  function invitationHtml(v) {
    return (
      '<div class="bx dmd"><b>' +
      ZENITH.esc(PHR('{0} challenges you: {1}', v.friend.n, typeName(v.x.t))) +
      '</b><p class="nt">' +
      (v.x.k === 1
        ? 'How many times will it pass above you in one day?'
        : 'How many times will it pass above you in one week?') +
      '</p><div class="wr"><button class="on" data-fc="yes" data-i="' +
      v.x.i +
      '">Answer</button><button data-fc="no" data-i="' +
      v.x.i +
      '">Not this one</button></div></div>'
    );
  }
  /* Theirs and mine, the ones still going first. */
  function shownOnes() {
    return mine()
      .filter(function (f) {
        return !f.x;
      })
      .sort(function (a, b) {
        return (a.w ? 1 : 0) - (b.w ? 1 : 0) || b.a - a.a;
      });
  }
  function boardOf(f) {
    var type = f ? f.t : favourite();
    return Scenes.board(
      type ? app.picture(type) : '',
      type || 'A320',
      f && f.d && today() >= f.d ? Col.passes(f.t, f.d, f.k) : '?',
      f ? f.g : '?',
    );
  }
  /* The model that both see most often. */
  function favourite() {
    return app.friends().reduce(function (found, a) {
      return found || common(a)[0] || '';
    }, '');
  }
  function tileHtml() {
    var going = shownOnes().filter(function (f) {
      return !f.w;
    });
    return Scenes.tile(
      {
        name: 'board',
        title: 'Forecasts',
        line: going.length
          ? PHR(going.length > 1 ? '{0} under way' : '{0} is under way', going.length)
          : 'How many passes?',
        attributes: 'data-fc="home"',
      },
      boardOf(going[0]),
    );
  }
  function homePage() {
    var L = shownOnes().slice(0, 12);
    app.place(
      'Forecasts',
      Scenes.header('board', boardOf(L[0] && !L[0].w ? L[0] : null)) +
        '<p class="lead">The same model, each under your own sky. Who guesses best how many times it will pass?</p>' +
        '<div class="wr"><button class="pil main" data-fc="new">Challenge a friend</button></div>' +
        (L.length ? '<div class="bx grl">' + L.map(rowHtml).join('') + '</div>' : ''),
    );
  }
  function common(friend) {
    var theirs = (friend.d && friend.d.t) || {},
      T = Col.all('t');
    return Object.keys(T)
      .filter(function (t) {
        return theirs[t] && GLO[t];
      })
      .sort(function (a, b) {
        return perDay(b) - perDay(a);
      });
  }
  function friendStep() {
    app.place(
      'Challenge',
      '<p class="txt0">With whom?</p><div class="bx grl">' +
        app
          .friends()
          .filter(function (a) {
            return a.d;
          })
          .map(function (a) {
            return (
              '<button class="ln" data-fc="with" data-p="' +
              a.p +
              '">' +
              app.crest('', a) +
              '<span><b>' +
              ZENITH.esc(a.n) +
              '</b><small>' +
              PHR('{0} models in common', common(a).length) +
              '</small></span></button>'
            );
          })
          .join('') +
        '</div>',
    );
  }
  function modelStep(s) {
    var friend = app.friends().filter(function (a) {
        return a.p === s.p;
      })[0],
      all = friend ? common(friend) : [];
    app.place(
      'Which model?',
      all.length
        ? '<input class="cle" id="fcq" type="search" autocomplete="off" placeholder="Model" aria-label="Search a model"><div class="bx grl" id="fcl"></div>'
        : '<p class="txt0">You have no model in common yet.</p>',
    );
    if (!all.length) return;
    function fill(q) {
      document.getElementById('fcl').innerHTML = all
        .filter(function (t) {
          return (typeName(t) + ' ' + t).toLowerCase().indexOf(q.trim().toLowerCase()) >= 0;
        })
        .slice(0, 60)
        .map(function (t) {
          return (
            '<button class="ln" data-fc="model" data-t="' +
            t +
            '">' +
            app.crest('t|' + t) +
            '<span><b>' +
            ZENITH.esc(typeName(t)) +
            '</b><small>' +
            usualText(t) +
            '</small></span></button>'
          );
        })
        .join('');
    }
    fill('');
    document.getElementById('fcq').oninput = function () {
      fill(this.value);
    };
  }
  /* s = {p, t, k, i}: i when it answers an invitation, whose length is already chosen. */
  function guessStep(s) {
    var start = Math.max(1, Math.round(perDay(s.t) * s.k));
    app.place(
      typeName(s.t),
      '<div class="fcg">' +
        app.crest('t|' + s.t) +
        '<p class="txt0"><b>' +
        'How many times will it pass above you?' +
        '</b> ' +
        usualText(s.t) +
        '. ' +
        (s.i ? 'It starts tomorrow.' : PHR('It starts the day after the answer of {0}.', ZENITH.esc(app.nameOf(s.p)))) +
        '</p></div>' +
        (s.i
          ? ''
          : '<div class="opt">' +
            LENGTHS.map(function (k) {
              return (
                '<button data-fc="days" data-k="' +
                k +
                '" class="' +
                (k === s.k ? 'on' : '') +
                '">' +
                (k === 1 ? 'One day' : 'One week') +
                '</button>'
              );
            }).join('') +
            '</div>') +
        '<div class="fcn"><button class="pil" data-fc="less" aria-label="One less">−</button><input class="cle" id="fcv" inputmode="numeric" maxlength="4" aria-label="Number of passes" value="' +
        start +
        '"><button class="pil" data-fc="more" aria-label="One more">+</button></div>' +
        '<p class="nt">' +
        PHR(
          'The closest earns the Forecast version of the card and {0} points. The other loses nothing.',
          Play.FORECAST,
        ) +
        '</p><div class="wr"><button class="pil main" data-fc="send">Send</button></div>',
    );
  }
  function page(s) {
    if (s.t) guessStep(s);
    else if (s.p) modelStep(s);
    else friendStep();
  }
  function send(s) {
    var guess = +document.getElementById('fcv').value;
    if (!whole(guess, MAX_GUESS)) return ZENITH.toast('Enter a whole number');
    if (s.i) add(s.p, { i: s.i, t: s.t, k: s.k, g: guess, d: today() + 1 });
    else add(s.p, { i: hex(6), t: s.t, k: s.k, g: guess });
    if (N.vibe) N.vibe('0,14');
    app.home({ k: 'fhome' });
    ZENITH.toast(PHR('Sent to {0}', app.nameOf(s.p)));
  }
  /* A tap on one of these screens; true when it was for us. */
  function click(data, s) {
    var act = data.fc,
      box = document.getElementById('fcv');
    if (!act) return false;
    var invitation = invitations().filter(function (v) {
      return v.x.i === data.i;
    })[0];
    if (act === 'home') app.goTo({ k: 'fhome' });
    else if (act === 'new') {
      var ready = app.friends().filter(function (a) {
        return a.d;
      });
      if (!ready.length) ZENITH.toast('Waiting for their profile');
      else app.goTo({ k: 'fcast', p: ready.length === 1 ? ready[0].p : '' });
    } else if (act === 'with') app.goTo({ k: 'fcast', p: data.p });
    else if (act === 'model') {
      if (running(s.p) >= MOST) ZENITH.toast(PHR('{0} at a time at most with the same friend', MOST));
      else app.goTo({ k: 'fcast', p: s.p, t: data.t, k2: 1 });
    } else if (act === 'days') {
      s.k2 = +data.k;
      app.show();
    } else if (act === 'less' || act === 'more')
      box.value = Math.max(0, Math.min(MAX_GUESS, (+box.value || 0) + (act === 'more' ? 1 : -1)));
    else if (act === 'send') send({ p: s.p, t: s.t, k: s.k2, i: s.i });
    else if (invitation && act === 'yes')
      app.goTo({ k: 'fcast', p: invitation.friend.p, t: invitation.x.t, k2: invitation.x.k, i: invitation.x.i });
    else if (invitation && act === 'no') {
      add(invitation.friend.p, { i: invitation.x.i, x: 1, t: invitation.x.t, w: 'refused' });
      app.show();
    }
    return true;
  }
  return {
    /* What friends.js lends: its state, its page and its exchange. */
    start: function (lent) {
      app = lent;
    },
    advance: advance,
    outgoing: outgoing,
    readable: readable,
    count: function () {
      return invitations().length;
    },
    /* At the top of the page: someone is waiting for an answer. */
    invited: function () {
      return invitations().map(invitationHtml).join('');
    },
    tile: tileHtml,
    home: homePage,
    page: function (s) {
      page({ p: s.p, t: s.t, k: s.k2, i: s.i });
    },
    click: click,
  };
})();
