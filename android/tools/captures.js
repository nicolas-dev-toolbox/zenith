// Images of the README (../docs/img) and of the web page (../docs/img/en), in English: bash build.sh; export APPLI=$PWD/build/assets APP_LANG=en; node tools/theme-previews.js; node test/friends.js; copy /tmp/th?.png and /tmp/ui-p-*.png to /tmp/shots/en/; node tools/captures-play.js (see its header); node tools/captures.js
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  A = path.join(__dirname, '../build/assets'),
  M = path.join(__dirname, '../published'),
  O = path.join(__dirname, '../../docs/img');
fs.mkdirSync(O, { recursive: true });
const LG = process.env.APP_LANG || 'en',
  W = O + '/' + LG;
fs.mkdirSync(W, { recursive: true });
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
    }),
    p = await b.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1.5 });
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.host === 'shots') return r.fulfill({ path: '/tmp' + u.pathname });
    if (u.host !== 'zenith.local') return r.abort();
    const n = u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname);
    for (const d of [LG === 'en' ? A : A + '/' + LG, A, M])
      if (fs.existsSync(path.join(d, n)))
        return r.fulfill({ path: path.join(d, n), contentType: n.endsWith('.js') ? 'text/javascript' : undefined });
    r.fulfill({ status: 404, body: '' });
  });
  await p.addInitScript(
    'window.__noGuides=1;window.__cat=' +
      JSON.stringify(fs.readFileSync(M + '/catalogue.json', 'utf8')) +
      ';window.N=new Proxy({getCfg:()=>JSON.stringify({theme:"ciel",radius:25,ver:33}),getModels:()=>__cat,lastPos:()=>"null",takeTarget:()=>"",tracks:()=>"{}",health:()=>"{}",phoneLanguage:()=>"' +
      LG +
      '"},{get:(o,k)=>k in o?o[k]:()=>{}})',
  );
  await p.goto('https://zenith.local/');
  await p.waitForTimeout(1200);
  const css =
    '<style>body>*{display:none!important}body>.sc{display:flex!important}.sc{position:fixed;inset:0;z-index:99;color:#fff;font-family:Mona,sans-serif}.kc{flex:none}.kc *{animation:none!important}</style>';
  const place = async (h, w, H, n) => {
    await p.setViewportSize({ width: w, height: H });
    await p.evaluate(
      ([c, h]) => {
        document.querySelectorAll('.sc,.scs').forEach((x) => x.remove());
        const d = document.createElement('div');
        d.className = 'scs';
        d.innerHTML = c;
        document.head.append(...d.childNodes);
        const s = document.createElement('div');
        s.className = 'sc';
        s.innerHTML = h;
        document.body.append(s);
        return Promise.all(
          ['800 76px Anybody', '800 20px Anybody', '400 25px Mona'].map((f) => document.fonts.load(f, 'Zénith')),
        );
      },
      [css, h],
    );
    await p.waitForTimeout(900);
    await p.screenshot({ path: O + '/' + n, type: 'jpeg', quality: 88 });
    console.log(n, Math.round(fs.statSync(O + '/' + n).size / 1024) + ' ko');
  };
  const C = await p.evaluate(() => {
    const c = (k, id, a, o) =>
        Hangar.cardPicture(Object.assign({ k, id, a, z: Game.r(k, id, (o || {}).kd), n: 1, e: 0, m: 0 }, o)),
      out = {},
      L = [1, 2, 3, 4, 5, 6].map((z) =>
        Object.keys(GLO).filter(
          (t) => MODELS[t] && !FAM[t] && Game.r('t', t) === z && Hangar.pimg({ k: 't', id: t, a: '' }),
        ),
      );
    out.l = L.map((x) => x.slice(0, 60).join(' '));
    out.un = {
      a320: c('t', 'A20N', 'EZY'),
      a380: c('t', 'A388', 'UAE'),
      h135: c('t', 'EC35', ''),
      raf: c('t', 'RFAL', ''),
      c172: c('t', 'C172', ''),
      iss: c('s', 'sat:25544', '', { kd: 'iss', nm: 'ISS' }),
      hub: c('s', 'sat:20580', '', { kd: 'hubble', nm: LG === 'fr' ? 'Télescope Hubble' : 'Hubble telescope' }),
      b777: c('t', 'B77W', 'AFR'),
    };
    out.z = L.map((x, i) => x.map((t) => [t, c('t', t, '')]).slice(0, 40));
    return out;
  });
  if (process.argv[2] === 'list') {
    console.log(C.l.map((x, i) => i + 1 + ' : ' + x).join('\n'));
    process.exit();
  }
  const Z = (i, t) => (C.z[i - 1].find((x) => x[0] === t) || C.z[i - 1][0] || [0, ''])[1],
    six = [C.un.a320, C.un.c172, C.un.h135, C.un.raf, C.un.hub, C.un.iss];
  /* the site: cut-out cards and screens, in every language */
  await p.setViewportSize({ width: 1700, height: 460 });
  await p.evaluate(
    ([c, h]) => {
      const d = document.createElement('div');
      d.className = 'scs';
      d.innerHTML =
        c +
        '<style>html,body{background:none!important}.sc{background:none;gap:30px;padding:24px}.sc .kc{width:240px}</style>';
      document.head.append(...d.childNodes);
      const s = document.createElement('div');
      s.className = 'sc';
      s.innerHTML = h;
      document.body.append(s);
    },
    [css, six.join('')],
  );
  await p.waitForTimeout(900);
  const sh = require('child_process');
  for (let i = 0; i < 6; i++) {
    const x = await p.locator('.sc>.kc').nth(i).boundingBox();
    await p.screenshot({
      path: '/tmp/c.png',
      omitBackground: true,
      clip: { x: x.x - 12, y: x.y - 6, width: x.width + 24, height: x.height + 12 },
    });
    sh.execFileSync('python3', [
      '-c',
      "from PIL import Image;import sys;Image.open('/tmp/c.png').save(sys.argv[1],quality=86)",
      W + '/c' + (i + 1) + '.webp',
    ]);
  }
  for (const [n, f] of Object.entries({
    s1: 'th1',
    s2: 'th2',
    s3: 'th3',
    s4: 'th4',
    s5: 'th5',
    friends: 'ui-p-accueil',
    showcase: 'ui-p-moi',
    image: 'ui-p-image',
    forecast: 'ui-p-forecast-guess',
    together: 'ui-p-forecast-ready',
  }))
    sh.execFileSync('python3', [
      '-c',
      "from PIL import Image;import sys;m=Image.open(sys.argv[1]).convert('RGB');m.thumbnail((620,1400));m.save(sys.argv[2],quality=80)",
      '/tmp/shots/' + LG + '/' + f + '.png',
      W + '/' + n + '.webp',
    ]);
  if (LG !== 'en') {
    await b.close();
    return;
  }
  /* 3D views: a whole detail page for the site, and a sheet of scenes for the README */
  {
    const q = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await q.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.host !== 'zenith.local') return r.abort();
      const n = u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname),
        C = process.env.AIRLINERS || path.join(__dirname, '../.cache/airliners'),
        L = [
          (LG === 'en' ? A : A + '/' + LG) + '/' + n,
          A + '/' + n,
          M + '/' + n,
          path.join(C, n.replace(/^.airliners./, '')),
          path.join(M, n.replace(/^.airliners./, '')),
          path.join(__dirname, '../..', n),
        ];
      const f = L.find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
      f
        ? r.fulfill({ path: f, contentType: f.endsWith('.js') ? 'text/javascript' : undefined })
        : r.fulfill({ status: 404, body: '' });
    });
    await q.addInitScript(
      'window.__noGuides=1;window.__cat=' +
        JSON.stringify(fs.readFileSync(path.join(__dirname, '../../catalogue.json'), 'utf8')) +
        ';window.N=new Proxy({getCfg:()=>JSON.stringify({theme:"ciel",radius:25,ver:33}),getModels:()=>__cat,lastPos:()=>"null",takeTarget:()=>"",tracks:()=>"{}",health:()=>"{}",phoneLanguage:()=>"en",inset:()=>70,follow:()=>setTimeout(()=>window.__loc({lat:45,lon:0,alt:60}),50)},{get:(o,k)=>k in o?o[k]:()=>{}})',
    );
    await q.goto('https://zenith.local/');
    await q.waitForTimeout(1500);
    console.log(
      'chiffres',
      await q.evaluate(() => {
        const t = Date.now() - 6e5;
        Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, t, 3);
        [
          ['A20N', 'EZY12AB'],
          ['B77W', 'AFR66AB'],
          ['RFAL', ''],
          ['EC35', ''],
          ['C172', ''],
        ].forEach((x, i) => {
          for (let k = 0; k < 4; k++)
            Col.plane({ id: 'n' + i, type: x[0], call: x[1], reg: '', alt: 9000, d: 3 }, t - k * 9e7);
        });
        Col.game().q = [];
        return JSON.stringify({
          types3D: Object.keys(MODELS).length,
          liveries: Object.values(FLEET).reduce((a, x) => a + x.length, 0),
          paints: Object.values(STYLES).reduce((a, x) => a + x.length, 0),
          airlines: Object.keys(AIRLINES).length,
          models: Object.keys(GLO).length,
        });
      }),
    );
    const view = async (o, l, n) => {
      await q.evaluate((o) => Hangar.open(o), o);
      await q.waitForTimeout(900);
      await q.evaluate((l) => document.querySelector('#hu [data-l=' + l + ']').click(), l);
      await q.waitForFunction(() => document.querySelector('#hv canvas') && !document.querySelector('.hat'), null, {
        timeout: 60000,
      });
      await q.waitForTimeout(3500);
      const f = '/tmp/shots/en/' + n + '.png';
      await q.screenshot({ path: f });
      return f;
    };
    const pl = (t, c) => ({ plane: { id: '', type: t, call: c, reg: '', track: 200 } }),
      S = [];
    for (const [o, l, n] of [
      [{ sat: { id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' } }, 'orbit', 'f1'],
      [{ sat: { id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' } }, 'aurora', 'f2'],
      [pl('B77W', 'AFR66AB'), 'sunset', 'f3'],
      [pl('RFAL', ''), 'storm', 'f4'],
      [pl('EC35', ''), 'morning', 'f5'],
      [pl('A20N', 'EZY12AB'), 'day', 'f6'],
    ])
      await view(o, l, n);
    await q.close();
    sh.execFileSync('python3', [
      '-c',
      "from PIL import Image\nimport sys\nw,h=640,608\no=Image.new('RGB',(w*3,h*2))\nfor i in range(6):\n  m=Image.open('/tmp/shots/en/f%d.png'%(i+1)).convert('RGB').crop((0,0,780,742));k=w/780\n  m=m.resize((w,int(742*k)));m2=Image.new('RGB',(w,h));m2.paste(m,(0,0));o.paste(m2.crop((0,0,w,h)),(i%3*w,i//3*h))\no=o.resize((1440,912));o.save(sys.argv[1],quality=86)\nfor a,n in ((1,'f1'),(3,'f3')):\n  m=Image.open('/tmp/shots/en/f%d.png'%a).convert('RGB');m.thumbnail((620,1400));m.save(sys.argv[2]+'/'+n+'.webp',quality=82)",
      O + '/scenes.jpg',
      W,
    ]);
  }
  const skyPage =
    'background:radial-gradient(circle at 50% 118%,#ffd9a0 0,#f08a5a 16%,#7a3fa8 42%,#1b1458 70%,#070b26)';
  await place(
    '<style>.sc{' +
      skyPage +
      ';flex-direction:column;align-items:center}.sc h1{margin:44px 0 0;font:800 76px/1 Anybody;letter-spacing:-.01em}.sc p{font-size:25px;margin:14px 0 0;color:#e4defb;max-width:none}.ev{position:relative;width:1240px;height:400px;margin-top:20px}.ev .kc{position:absolute;width:212px;left:calc(50% - 106px);top:44px;transform-origin:50% 620px}' +
      [-28, -17, -5.6, 5.6, 17, 28]
        .map((a, i) => '.ev .kc:nth-child(' + (i + 1) + '){transform:rotate(' + a + 'deg)}')
        .join('') +
      '</style><h1>Zénith</h1><p>Look up. Whatever flies over you becomes a card.</p><div class="ev">' +
      six.join('') +
      '</div>',
    1280,
    560,
    'banner.jpg',
  );
  await place(
    '<style>.sc{background:#0a1330;gap:26px;align-items:center;justify-content:center}.sc .kc{width:180px}</style>' +
      six.join(''),
    1280,
    350,
    'cards.jpg',
  );
  const phone = (L, n, bg, w) =>
    place(
      '<style>.sc{background:' +
        bg +
        ';gap:26px;align-items:center;justify-content:center}.sc img{width:' +
        (w || 228) +
        'px;border-radius:26px;box-shadow:0 18px 50px rgba(0,0,0,.45);border:5px solid #05070f}</style>' +
        L.map((f) => '<img src="https://shots/' + f + '.png">').join(''),
      1280,
      ((w || 228) * 2.12 + 44) | 0,
      n,
    );
  await phone(
    ['shots/en/th1', 'shots/en/th2', 'shots/en/th3', 'shots/en/th4', 'shots/en/th5'],
    'themes.jpg',
    'linear-gradient(120deg,#12205a,#3a72c4)',
  );
  await phone(
    ['shots/en/ui-p-accueil', 'shots/en/ui-p-cmp', 'shots/en/ui-p-vitrine', 'shots/en/ui-p-web'],
    'friends.jpg',
    'linear-gradient(120deg,#1d0f4d,#7a35c9)',
    250,
  );
  await phone(
    ['shots/en/squadron', 'shots/en/finder', 'shots/en/ui-p-forecast-ready', 'shots/en/ui-p-forecast-guess'],
    'play.jpg',
    'linear-gradient(120deg,#0d2a4a,#c4653a)',
    250,
  );
  await phone(
    ['shots/en/asteroid', 'shots/en/comet', 'shots/en/fireball'],
    'night.jpg',
    'linear-gradient(120deg,#05070f,#2a2560)',
    290,
  );
  await phone(
    ['shots/en/logbook-world', 'shots/en/logbook-country', 'shots/en/logbook-stamps'],
    'logbook.jpg',
    'linear-gradient(120deg,#0a1a38,#1d6a78)',
    290,
  );
  await b.close();
})();
