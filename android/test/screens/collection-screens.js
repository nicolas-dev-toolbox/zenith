module.exports = {
  title: 'Collection, animated cards, paint, enlarged map, packs, download of the models',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'livree' }, '__m.air="empty";N.tracks=()=>"{}"');
    await q.evaluate(() => {
      ['B752', 'A319', 'EC35'].forEach((t, i) =>
        Col.plane(
          { id: 'aa000' + i, type: t, call: 'VOE60EZ', reg: 'X', alt: 9000, d: i ? 3 : 20.75 },
          Date.now() - 9e5,
        ),
      );
      Col.save();
      __dbg.ingest([
        {
          hex: 'bb0001',
          lat: 43.6,
          lon: 5.4,
          alt_geom: 36000,
          gs: 430,
          track: 180,
          seen_pos: 0,
          flight: 'AFR1',
          t: 'A320',
        },
      ]);
    });
    await q.waitForTimeout(1500);
    const t = await q.locator('#info').innerText();
    ok('approche', /Dans (1.min|\d+.s)/.test(t) && /A320 approche par le nord/.test(t));
    await snap(q, 'approche');
    /* map zoomed by hand: tapping a visible aircraft does not move it, choosing one off screen brings back the circle */
    {
      const b = await openPage({ theme: 'ciel' }, () => {
        __m.air = 'empty';
        N.tracks = () => '{}';
      });
      const R = await b.evaluate(async () => {
        __dbg.s.cfg.radius = 25;
        window.__radius = 25;
        const g = (h, y, a) => ({
          hex: h,
          lat: 43.3 + y,
          lon: 5.4,
          alt_geom: a,
          seen: 0,
          t: 'A320',
          flight: 'BAS1',
          r: 'F-BAS',
          gs: 150,
          track: 0,
        });
        __dbg.ingest([g('bb7777', 0.16, 2500), g('bb8888', 0.27, 2500)]);
        await new Promise((r) => setTimeout(r, 600));
        __dbg.collect();
        return [ZENITH.nearest().map((p) => p.id), Col.has('v', 'bb7777'), Col.has('v', 'bb8888')];
      });
      ok(
        'low aircraft 18 km away: counted; 30 km away: shown, not counted ' + JSON.stringify(R),
        R[0].join() === 'bb8888' && R[1] && !R[2],
      );
      /* catch-up: nothing double, nothing twice, nothing far from the reference point */
      const h = await b.evaluate(() => {
        const T = Date.now() - 9e7,
          o = { lat: 43.3, lon: 5.4 },
          V = Col.all('v'),
          Y = Col.all('t');
        V.aaa001 = { n: 1, f: T, l: T + 100, t: T, type: 'A320', call: '', reg: '' };
        Y.A320 = Y.A320 || { n: 1, f: T, l: T };
        const n0 = Y.A320.n,
          H = {
            '2026-01-01': {
              ref: [43.29, 5.41],
              p: [
                ['aaa001', T, 3, 900, 'AFR1', 'A320', 'F-A'],
                ['aaa002', T, 12, 600, '', 'DV20', 'F-B'],
                ['aaa002', T + 72e5, 2, 500, '', 'DV20', 'F-B'],
                ['aaa003', T, 40, 600, '', 'C172', 'F-C'],
              ],
            },
          };
        const farAway = Col.histo(H, { lat: 48, lon: 2 }).n,
          a = Col.histo(H, o),
          z = Col.histo(H, o),
          q = Game.file().some((x) => x.id === 'DV20');
        return {
          loin: farAway,
          a,
          z: z.n,
          v: V.aaa001.n,
          w: V.aaa002.n,
          x: !!V.aaa003,
          d: Y.DV20.n,
          dd: Y.DV20.d,
          A: Y.A320.n - n0,
          q,
        };
      });
      ok(
        'rattrapage ' + JSON.stringify(h),
        h.loin === 0 &&
          h.a.n === 2 &&
          h.a.k === 1 &&
          h.z === 0 &&
          h.v === 1 &&
          h.w === 2 &&
          !h.x &&
          h.d === 2 &&
          h.dd === 2 &&
          h.A === 0 &&
          h.q,
      );
      const C = require('fs').readFileSync(__dirname + '/../../published/catalogue.json', 'utf8');
      if (JSON.parse(C).hist) {
        const r = await b.evaluate(async (c) => {
          const n = Col.count('v'),
            k = Col.count('t');
          Live.apply(c);
          const o = Object.values(Live.hist())[0].ref,
            t0 = performance.now(),
            x = Col.histo(Live.hist(), { lat: o[0], lon: o[1] });
          return [
            x,
            Col.count('v') - n,
            Col.count('t') - k,
            Math.round(performance.now() - t0),
            Col.histo(Live.hist(), { lat: o[0], lon: o[1] }).n,
          ];
        }, C);
        ok('rattrapage, vrai fichier ' + JSON.stringify(r), r[0].n > 300 && r[4] === 0 && r[3] < 800);
      }
      await b.close();
    }
    ok(
      'aircraft outside the circle: seen, not counted',
      await q.evaluate(() => ZENITH.around().length + Object.keys(__dbg.s.planes).length > 0 && !Col.has('t', 'A320')),
    );
    await q.click('#vis');
    ok('viewfinder', await q.evaluate(() => /aim/.test(document.body.className)));
    await q.waitForTimeout(500);
    ok(
      'viewfinder: aircraft outside the circle announced',
      /A320 en vue, à \d+.km/.test(await q.locator('#hint').innerText()),
    );
    {
      const o = () => q.evaluate(() => __dbg.s.cfg.azOff + '/' + __dbg.s.cfg.elOff),
        gl = async () => {
          await q.mouse.move(150, 250);
          await q.mouse.down();
          await q.mouse.move(210, 300, { steps: 4 });
          await q.mouse.up();
        },
        a = await o();
      await gl();
      ok('sliding by accident shifts nothing', (await o()) === a);
      await q.click('#cal');
      await gl();
      const c = (await o()).split('/');
      ok('realignment asked for: left-right only', +c[0] !== 0 && +c[1] === 0);
      await q.click('#cal');
    }
    await snap(q, 'viseur');
    await q.click('#vis');
    await q.click('#gear');
    await q.click('#hangar');
    await q.waitForTimeout(300);
    ok(
      'menu in the Hangar',
      await q.evaluate(
        () =>
          document.querySelector('#view .on').id === 'hangar' &&
          document.elementFromPoint(40, innerHeight - 30).closest('button').id === 'sky',
      ),
    );
    await snap(q, 'menu');
    await q.click('#sky');
    ok('back to the sky', await q.locator('#hg').isHidden());
    await q.click('#hangar');
    await q.click('#hs [data-t=defi]');
    ok('missions', /Missions du jour/.test(await q.locator('#hg').innerText()));
    {
      await q.click('[data-span=long]');
      const m = await q.evaluate(() => {
        const o = [],
          R = (e) => {
            const g = document.createRange();
            g.selectNodeContents(e);
            return g.getBoundingClientRect();
          };
        hg.querySelectorAll('[data-part=long] .df.tf').forEach((d) => {
          const i = d.firstElementChild.getBoundingClientRect(),
            x = d.lastElementChild.getBoundingClientRect();
          if (x.left < i.right + 8 || x.left > i.right + 30) o.push('icône ' + d.innerText.slice(0, 20));
          d.querySelectorAll('b,span,small').forEach((e) => {
            if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) o.push('cut ' + e.textContent);
          });
        });
        return [o, hg.querySelectorAll('[data-part=long] .df.tf').length];
      });
      ok('challenges and trophies: icon beside the text ' + m[0].slice(0, 4), !m[0].length && m[1] > 5);
      await q.evaluate(() => document.querySelector('[data-part=long] .df.tf').scrollIntoView());
      await snap(q, 'defis-v');
      await q.evaluate(() => {
        const L = hg.querySelectorAll('[data-part=long] .df.tf');
        L[L.length - 6].scrollIntoView();
      });
      await snap(q, 'trophees-v');
    }
    {
      const m = await q.evaluate(() => {
        const d = document.createElement('div');
        d.className = 'gr';
        hg.appendChild(d);
        const L = Object.keys(GLO)
            .sort((a, b) => Hangar.nameOf(b).length - Hangar.nameOf(a).length)
            .slice(0, 30)
            .concat(['C56X', 'C25B', 'EC35']),
          o = [];
        L.forEach((k) => {
          const n = Hangar.nameOf(k);
          d.innerHTML =
            '<button class="hr kc z3"><span class="nw"></span><span class="tx' +
            (n.length > 27 ? ' xl' : n.length > 19 ? ' lg' : '') +
            '"><b>' +
            n +
            '</b><small>croisé une fois</small></span></button>';
          const c = d.firstChild.getBoundingClientRect(),
            x = d.querySelector('.tx'),
            g = document.createRange();
          g.selectNodeContents(x);
          const r = g.getBoundingClientRect();
          if (
            r.left < c.left + 8 ||
            r.right > c.right - 8 ||
            r.bottom > c.bottom - 6 ||
            r.top < c.top + c.height * 0.62
          )
            o.push(n);
        });
        d.remove();
        return o;
      });
      ok('small cards: no name cut or overflowing ' + m.slice(0, 5).join(' ; '), !m.length);
    }
    await q.click('#sky');
    await q.evaluate(() =>
      Hangar.open({ plane: { id: 'aa0001', type: 'A319', call: 'EZY60EZ', reg: 'X', track: 90 } }),
    );
    await q.waitForSelector('#hv canvas', { state: 'attached' });
    await q.waitForTimeout(600);
    ok('scenery: 8 moods', (await q.locator('#hu button').count()) === 8);
    await snap(q, 'decor');
    await q.evaluate(() => document.querySelector('#hu [data-l=storm]').click());
    await q.waitForTimeout(3500);
    ok('storm displayed', (await q.locator('#hv canvas').count()) === 1);
    await snap(q, 'decor2');
    await q.evaluate(() => document.getElementById('sky').click());
    await q.evaluate(() => Hangar.open({ rev: 1 }));
    await q.waitForTimeout(500);
    await snap(q, 'paquet');
    await q.click('#pq', { force: true });
    await q.waitForTimeout(1000);
    await q.click('#rc');
    await q.waitForFunction(() => !document.getElementById('rn').disabled);
    {
      const wrongOnes = await q.evaluate(async () => {
        const o = [],
          L = Object.keys(GLO)
            .sort((a, b) => (GLO[b].f + GLO[b].n).length - (GLO[a].f + GLO[a].n).length)
            .slice(0, 14)
            .concat(['DV20', 'A388', 'EC35', 'C172']),
          t = Date.now();
        for (const k of L) {
          Col.all('t')[k] = { n: 1, f: t, l: t, d: 1.4, o: { h: 760 } };
          Hangar.open({ card: ['t', k] });
          await new Promise((r) => setTimeout(r, k === L[0] ? 400 : 40));
          const rn = document.querySelector('.rn'),
            R = { bottom: rn.offsetTop + rn.offsetHeight };
          [...rn.querySelectorAll('b,small,i,em')].forEach((e) => {
            if (
              (e.scrollHeight > e.clientHeight + 3 && getComputedStyle(e).overflow === 'hidden') ||
              e.scrollWidth > rn.clientWidth + 1
            )
              o.push(k + ' coupé : ' + e.textContent);
          });
          const E = [...rn.children].map((e) => ({
            top: rn.offsetTop + e.offsetTop,
            bottom: rn.offsetTop + e.offsetTop + e.offsetHeight,
          }));
          for (let i = 1; i < E.length; i++)
            if (E[i].top < E[i - 1].bottom - 2)
              o.push(
                k +
                  ' overlaps ' +
                  rn.children[i - 1].tagName +
                  '/' +
                  rn.children[i].tagName +
                  ' ' +
                  Math.round(E[i - 1].bottom - E[i].top) +
                  ' ' +
                  rn.children[i].textContent.slice(0, 50),
              );
          if (E[E.length - 1].bottom > R.bottom + 2) o.push(k + ' dépasse');
        }
        return o;
      });
      ok('cards: no text cut, even long names ' + wrongOnes.slice(0, 5).join(' ; '), !wrongOnes.length);
      await q.evaluate(() => {
        Col.all('t').DV20.o = {};
        Hangar.open({ rev: 1, only: [{ k: 't', id: 'DV20' }] });
      });
      await q.waitForTimeout(400);
      await q.evaluate(() => document.getElementById('rc').click());
      await q.waitForTimeout(3000);
      await snap(q, 'carte-da20');
      await q.evaluate(() => Hangar.open({ card: ['t', 'LW20'] }));
      await q.waitForTimeout(1300);
      await snap(q, 'carte-lw');
    }
    {
      await q.evaluate(() => {
        const t = Date.now();
        Hangar.close();
        /* A waiting card would join the pack. */
        Game.empty(Game.file());
        ['B738', 'EC35', 'C172', 'A388'].forEach((k) => {
          Col.all('t')[k] = { n: 1, f: t, l: t, d: 2 };
        });
        Hangar.open({ rev: 1, only: ['B738', 'EC35', 'C172', 'A388'].map((id) => ({ k: 't', id })) });
      });
      await q.waitForTimeout(300);
      await q.click('#pq', { force: true });
      await q.waitForTimeout(1000);
      ok('pile: 3 cards behind the first', (await q.locator('.tas').count()) === 3);
      await q.click('#rc');
      await q.waitForFunction(() => !document.getElementById('rn').disabled);
      await q.waitForTimeout(900);
      await snap(q, 'pile');
      const T = () => q.locator('.hd p').innerText(),
        B = await q.locator('#rc').boundingBox(),
        X = B.x + B.width / 2,
        Y = B.y + B.height * 0.35,
        gl = async (d, finish) => {
          await q.mouse.move(X, Y);
          await q.mouse.down();
          await q.mouse.move(X + d, Y + 6, { steps: 6 });
          if (finish) await finish();
          await q.mouse.up();
          await q.waitForTimeout(700);
        };
      await q.waitForTimeout(300);
      await gl(-30, () => q.waitForTimeout(300));
      ok(
        'small slide: the card comes back',
        /1 sur 4/.test(await T()) && (await q.evaluate(() => !document.getElementById('rc').style.translate)),
      );
      await gl(-170, () => snap(q, 'pile2'));
      ok('sliding left goes to the next', /2 sur 4/.test(await T()) && (await q.locator('.tas').count()) === 2);
      await gl(170);
      ok('sliding right too', /3 sur 4/.test(await T()));
      await q.click('#rn');
      await q.waitForTimeout(500);
      ok(
        'the button always works, last card without a pile',
        /4 sur 4/.test(await T()) && (await q.locator('.tas').count()) === 0,
      );
      await gl(-170);
      ok('sliding the last one ends the pack', !/4 sur 4/.test(await q.locator('#hg').innerText()));
      ok(
        'end screen clear: button and cards can be touched',
        await q.evaluate(() => {
          const r = document.getElementById('rp'),
            b = getComputedStyle(r);
          return b.backgroundImage === 'none' && b.filter === 'none';
        }),
      );
      await snap(q, 'fin');
      await q.locator('#rn').scrollIntoViewIfNeeded();
      await q.click('#rn');
      const closed = await q
        .waitForFunction(() => document.getElementById('hg').hidden, null, { timeout: 5000 })
        .catch(() => null);
      ok('Continue closes the end screen', !!closed);
      await q.evaluate(() => {
        const t = Date.now();
        ['PC12', 'E55P', 'C56X', 'SF50'].forEach((k, i) => {
          Col.all('t')[k] = { n: 1, f: t, l: t + i, d: 2 };
          Col.all('v')['aaa00' + i] = {
            n: 1,
            l: t,
            t: t,
            type: k,
            call: 'JFA71V',
            pic: 'https://x.test/' + k + '.jpg',
          };
        });
        document.getElementById('hangar').click();
      });
      await q.waitForTimeout(400);
      await q.click('#hs [data-t=col]');
      await q.fill('#hq', '');
      await q.waitForTimeout(600);
      const im = await q.evaluate(() =>
        ['PC12', 'E55P', 'C56X', 'SF50'].map((k) => {
          const e = document.querySelector('.kc[data-go=type][data-v=' + k + '] .nw img');
          return e ? e.getAttribute('src') : '';
        }),
      );
      ok(
        'small cards: the 3D when it exists, never a photo without a caption ' + im,
        /^thumbnails/.test(im[0]) && !/x\.test/.test(im),
      );
      {
        await q.evaluate(() => {
          const t = Date.now();
          ['WT9', 'H160'].forEach((k, i) => {
            Col.all('t')[k] = { n: 1, f: t, l: t + 99 + i, d: 2 };
            Col.all('v')['bbb00' + i] = { n: 1, l: t + 99, t: t, type: k, call: '' };
          });
          document.querySelector('#hs [data-t=vus]').click();
          document.querySelector('#hs [data-t=col]').click();
        });
        const px =
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        await q.waitForTimeout(3500);
        const v = await q.evaluate(() =>
          ['WT9', 'H160'].map((k) => [
            !!document.querySelector('.kc[data-v=' + k + '] .ph1 img'),
            !!Col.get('t', k).im,
          ]),
        );
        ok(
          'small card without a picture: photo found, displayed and remembered ' + JSON.stringify(v),
          v.every((x) => x[0] && x[1]),
        );
      }
      await q.evaluate(() => document.querySelector('.kc[data-v=PC12]').scrollIntoView({ block: 'center' }));
      ok(
        'small cards without figures, badges away from the label',
        await q.evaluate(() => {
          const c = document.querySelector('.kc[data-v=PC12]');
          document
            .querySelector('.kc[data-v=PC12] .nw')
            .insertAdjacentHTML(
              'beforeend',
              '<i class="ed essai"><i class="e1"></i><i class="e2"></i><i class="e4"></i></i>',
            );
          const e = c.querySelector('.essai').getBoundingClientRect(),
            b = c.querySelector('.rb').getBoundingClientRect(),
            C = c.getBoundingClientRect(),
            n = c.querySelector('.md');
          return (
            !document.querySelector('.kc .ct,.kc .nu') &&
            e.bottom < b.top &&
            e.right < C.right - C.width * 0.25 &&
            e.top > C.top
          );
        }),
      );
      await snap(q, 'petites');
      /* detail page: the same photo as the card, then a broken image replaced by the silhouette */
      const px =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      await q.evaluate((px) => {
        const t = Date.now();
        Col.all('t').ASTR = { n: 1, f: t, l: t, d: 9.9 };
        Col.all('v').aaa0a9 = {
          n: 1,
          l: t,
          t,
          type: 'ASTR',
          call: 'TYW431',
          reg: 'OE-GBD',
          pic: px,
          cr: '© Test',
          link: '',
        };
        document.getElementById('sky').click();
      }, px);
      await q.waitForTimeout(400);
      await q.click('#hangar');
      await q.waitForTimeout(400);
      const openFriend = async () => {
        await q.fill('#hq', 'OE-GBD').catch(() => {});
        await q.evaluate(() => {
          const b = document.createElement('button');
          b.dataset.go = 'type';
          b.dataset.v = 'ASTR';
          document.getElementById('hg').appendChild(b);
          b.click();
        });
        await q.waitForTimeout(900);
      };
      await openFriend();
      ok(
        'detail page: the photo of the aircraft met',
        await q.evaluate((px) => {
          const i = document.querySelector('#hv>img');
          return (
            !!i &&
            i.src === px &&
            !document.getElementById('hm').textContent &&
            document.querySelector('.hc').textContent === '© Test'
          );
        }, px),
      );
      await q.evaluate(() => {
        Col.all('v').aaa0a9.pic = 'data:image/png;base64,AAAA';
      });
      await q.click('#hb');
      await openFriend();
      await q
        .waitForFunction(
          () =>
            document.querySelector('#hv>.fsil') || (document.querySelector('#hv>img') && document.querySelector('.hc')),
          null,
          { timeout: 8000 },
        )
        .catch(() => {});
      ok(
        'detail page never empty',
        await q.evaluate(
          () => !!document.querySelector('#hv>.fsil svg,#hv>.fsil img') || !!document.querySelector('.hc'),
        ),
      );
      await q.evaluate(() => {
        ['wiki', 'wikiq', 'commonsPhoto', 'phototype', 'exact', 'get'].forEach(
          (k) => (ZENITH[k] = () => Promise.reject()),
        );
      });
      await q.click('#hb');
      await openFriend();
      ok(
        'no photo anywhere: silhouette',
        (await q.locator('#hv .fsil').count()) === 1 && (await q.locator('#hv>img').count()) === 0,
      );
      await snap(q, 'fiche-vide');
    }
    await q.evaluate(() => Hangar.open({ card: ['t', 'B752'] }));
    await q.waitForTimeout(1200);
    await snap(q, 'carte');
    /* cards to discover: opened by themselves on the Sky screen, even common ones seen live */
    {
      const init = () => {
        localStorage.setItem('ouvert', Date.now() - 5e3);
        localStorage.setItem(
          'col',
          JSON.stringify({
            t: { A319: { n: 1, f: 1, l: 1 }, DR40: { n: 1, f: 1, l: 1 }, A388: { n: 1, f: 1, l: 1 } },
            a: {},
            p: {},
            s: {},
            v: {},
            g: {
              q: [
                { k: 't', id: 'A319' },
                { k: 't', id: 'DR40' },
                { k: 't', id: 'A388' },
              ],
            },
          }),
        );
      };
      const q = await openPage({ withCards: 1 }, init);
      await q.waitForTimeout(700);
      const R = () =>
        q.evaluate(
          () => !document.getElementById('hg').hidden && document.getElementById('hg').classList.contains('rv'),
        );
      ok('waiting card: opened at start', await R());
      await snap(q, 'direct');
      await q.click('#rs');
      await q.waitForTimeout(600);
      if (await R()) await q.click('#rs');
      await q.waitForTimeout(600);
      ok('put off: not offered again in a loop', !(await R()));
      const n = +(await q.getAttribute('#hangar', 'data-n'));
      ok('badge on the Hangar ' + n, n >= 1);
      await q.click('#hangar');
      await q.waitForTimeout(500);
      ok('banner of the Hangar', /à découvrir/.test(await q.locator('#hr0').innerText()));
      await snap(q, 'bandeau');
      await q.click('#hr0');
      await q.waitForTimeout(400);
      ok('the banner opens the cards', await R());
      await q.close();
    }
    /* cards won while a pack is opening: opened right after, nothing is left in the Hangar */
    {
      const init = () => {
        localStorage.setItem('ouvert', Date.now() - 5e3);
        const t = {},
          g = [];
        ['A319', 'DR40', 'A320', 'B738'].forEach((k) => {
          t[k] = { n: 1, f: 1, l: 1 };
          g.push({ k: 't', id: k });
        });
        localStorage.setItem('col', JSON.stringify({ t, a: {}, p: {}, s: {}, v: {}, g: { q: g } }));
      };
      for (const mode of ['une par une', 'tout passer']) {
        const q = await openPage({ withCards: 1 }, init);
        await q.waitForTimeout(900);
        await q.evaluate(() => document.getElementById('pq').click());
        await q.waitForTimeout(1300);
        await q.evaluate(() => document.getElementById('rc').click());
        await q.waitForTimeout(1600);
        await q.evaluate(() => {
          const n = Date.now();
          Col.plane({ id: 'abc001', type: 'A332', call: '', alt: 9e3, d: 3 }, n);
          Col.plane({ id: 'abc002', type: 'E190', call: '', alt: 9e3, d: 3 }, n);
        });
        if (mode === 'tout passer') await q.evaluate(() => document.getElementById('rs').click());
        else
          for (let i = 0; i < 9 && (await q.locator('#rc').count()); i++) {
            await q.waitForTimeout(700);
            await q.evaluate(() => {
              const b = document.getElementById('rn');
              if (!b.disabled) b.click();
            });
            await q.waitForTimeout(700);
          }
        await q.waitForTimeout(500);
        const R = await q.evaluate(() => [
          Game.file().length,
          document.querySelector('.su') && document.querySelector('.su').textContent,
        ]);
        ok('complete pack, ' + mode + ' ' + R, R[0] === 0 && (parseInt(R[1]) >= 6 || /niveau/.test(R[1])));
        await q.close();
      }
    }
    /* download of the models: progress visible, Hangar up to date at the end, new attempt after an interruption */
    {
      const c = catalogue();
      const q = await openPage({ theme: 'ciel' }, () => {
        __m.air = 'empty';
        localStorage.setItem(
          'satcat',
          JSON.stringify({
            t: Date.now(),
            o: { 22220: ['SL-16 R/B', 'CIS', '1992-11-17', 'TYMSC', 101, 827, 848, '', 'R/B'] },
          }),
        );
        __m.av = [40, 204, 84934656];
        __m.sy = 0;
        let g = '';
        N.getModels = () => g;
        __m.don = (c) => {
          g = c;
        };
        N.hasKey = () => true;
        N.syncModels = () => {
          __m.sy++;
        };
        N.modelsProgress = () => JSON.stringify(__m.av);
      });
      await q.evaluate(() => {
        Col.space({ id: 'sat:22220', name: 'Étage de fusée SL-16', raw: 'SL-16 R/B' }, Date.now(), 3);
        Col.game().q = [];
        Hangar.open({});
      });
      await q.waitForTimeout(1500);
      await snap(q, 'dl');
      const a = await q.evaluate(() => {
        const e = document.getElementById('lvp');
        return [e && !e.hidden && e.textContent, /rocketstage-sun/.test(document.getElementById('hg').innerHTML)];
      });
      ok('models: progress ' + a, /40 sur 204/.test(a[0]));
      await q.evaluate((c) => {
        __m.av = [204, 204, 0];
        __m.don(c);
        __models('new');
      }, c);
      await q.waitForTimeout(900);
      await snap(q, 'dl2');
      const z = await q.evaluate(() => [
        document.getElementById('lvp').hidden,
        /roczenit-sun/.test(document.getElementById('hg').innerHTML),
        Col.get('s', 'sat:22220').kind,
        Col.get('s', 'sat:22220').name,
        /lancé en 1992, croisé une fois/.test(document.getElementById('hg').textContent),
      ]);
      ok('models: visible at once ' + z, z.join() === 'true,true,roczenit,Étage de fusée Zenit-2,true');
      await q.close();
    }
    /* notification centre: earlier settings taken over, rules, screen */
    ok('distance 7 km at most', !/20.750/.test(await q.locator('#hg').innerText()));
    await q.evaluate(() => {
      Col.all('t').B752.d = 20.75;
      Col.save();
    });
    await q.reload();
    await q.waitForTimeout(900);
    ok('old distance removed', await q.evaluate(() => Col.has('t', 'B752') && Col.get('t', 'B752').d == null));
    await q.close();
  },
};
