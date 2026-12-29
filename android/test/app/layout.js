// Faults of layout seen by the page itself.

/* Sky screen: separate blocks, nothing cut or sticking out, no name twice, buttons large enough. */
const layoutFaults = (q) =>
  q.evaluate(() => {
    const R = (e) => e.getBoundingClientRect(),
      visibleOnes = (e) => e && getComputedStyle(e).display !== 'none' && R(e).height > 0,
      o = [],
      B = ['stage', 'info', 'ph'].map((i) => document.getElementById(i)).filter(visibleOnes);
    B.push(document.getElementById('view'));
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const a = R(B[i]),
          b = R(B[j]);
        const c = document.body,
          ok1 = c.classList.contains('t-ciel') && B[i].id === 'stage' && a.bottom - Math.min(b.top, a.bottom) < 30,
          medal = c.classList.contains('t-affiche') && B[i].id === 'stage' && a.width < 160;
        if (!ok1 && !medal && a.top < b.bottom - 1 && b.top < a.bottom - 1) o.push(B[i].id + ' overlaps ' + B[j].id);
      }
    const T = [...document.querySelectorAll('#info *,#view *')].filter(
      (e) => !e.children.length && e.textContent.trim() && R(e).width,
    );
    T.forEach((e) => {
      const r = R(e);
      if (r.right > innerWidth + 1 || r.left < -1) o.push('sticks out ' + e.textContent);
      if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== 'inline')
        o.push('cut ' + e.textContent);
    });
    const L = T.filter((e) => !e.closest('svg'));
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = R(L[i]),
          b = R(L[j]),
          x = Math.min(a.right, b.right) - Math.max(a.left, b.left),
          y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 2 && y > 6) o.push('« ' + L[i].textContent + ' » sur « ' + L[j].textContent + ' »');
      }
    const c = [...document.querySelectorAll('#c1,#sub,#note')].map((e) => e.textContent).filter(Boolean);
    if (new Set(c).size < c.length) o.push('shown twice');
    const st = document.getElementById('stage');
    if (R(st).height < 110) o.push('map too small ' + R(st).height);
    document.querySelectorAll('#info button,#view button,#mapb button,#tog').forEach((b) => {
      const r = R(b);
      if (r.width && r.height < 44) o.push('button too small ' + b.id + r.height);
    });
    return o;
  });

/* Texts of the cards matching a selector: none sticks out or covers another. */
const overlaps = (q, sel) =>
  q.evaluate((sel) => {
    const o = [];
    document.querySelectorAll(sel).forEach((c) => {
      const L = [...c.querySelectorAll('.ct,.nu,.cd,.rb,.rn>b,.rn>small,.ss b,.ss i,.rn em,.tx b,.tx small')]
          .filter((e) => e.textContent.trim())
          .map((e) => {
            const g = document.createRange();
            g.selectNodeContents(e);
            const r = g.getBoundingClientRect(),
              v = getComputedStyle(e).overflow === 'hidden' ? e.getBoundingClientRect() : r;
            return [
              e.textContent,
              {
                left: Math.max(r.left, v.left),
                right: Math.min(r.right, v.right),
                top: Math.max(r.top, v.top),
                bottom: Math.min(r.bottom, v.bottom),
              },
            ];
          }),
        C = c.getBoundingClientRect();
      L.forEach(([n, a], i) => {
        if (a.left < C.left - 1 || a.right > C.right + 1 || a.bottom > C.bottom + 1) o.push('sticks out ' + n);
        L.slice(i + 1).forEach(([m, b]) => {
          const x = Math.min(a.right, b.right) - Math.max(a.left, b.left),
            y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (x > 2 && y > 9) o.push(n + ' over ' + m);
        });
      });
    });
    return o;
  }, sel);
module.exports = { layoutFaults, overlaps };
