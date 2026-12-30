module.exports = {
  title: 'A turning model never starts with the picture of another aircraft (shared 3D canvas)',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      window.__first = [];
      const copy = (canvas) => {
        const small = document.createElement('canvas');
        small.width = small.height = 32;
        const pen = small.getContext('2d', { willReadFrequently: true });
        pen.drawImage(canvas, 0, 0, 32, 32);
        return Array.from(pen.getImageData(0, 0, 32, 32).data);
      };
      window.__copy = copy;
      /* The very image shown when the canvas enters the page. */
      const append = Element.prototype.appendChild;
      Element.prototype.appendChild = function (node) {
        const done = append.call(this, node);
        if (node.tagName === 'CANVAS' && node.style.touchAction === 'none' && !node.closest('.nope'))
          __first.push({ image: copy(node), box: this });
        return done;
      };
    });
    /* An airliner turns on the Sky screen, a helicopter is first in the showcase. */
    await q.waitForSelector('#viv canvas', { timeout: 40000 }).catch(() => {});
    await q.waitForTimeout(600);
    const r = await q.evaluate(async () => {
      const wait = (ms) => new Promise((done) => setTimeout(done, ms)),
        gap = (a, b) => a.reduce((sum, x, i) => sum + Math.abs(x - b[i]), 0) / a.length;
      Col.plane({ id: 'h1', type: 'EC35', call: 'SAMU13', reg: 'F-HX' }, Date.now());
      Col.game().vt = ['t|EC35'];
      const sky = document.querySelector('#viv canvas'),
        before = sky && __copy(sky);
      __first.length = 0;
      Hangar.open({ vit: 1 });
      for (let i = 0; i < 200 && !__first.length; i++) await wait(100);
      if (!__first.length) return { shown: false };
      const start = __first[0];
      /* Soon enough: the model turns by itself. */
      await wait(150);
      const after = __copy(start.box.querySelector('canvas'));
      return {
        shown: true,
        sky: !!before,
        withItself: Math.round(gap(start.image, after)),
        empty: start.image.every((x) => !x),
      };
    });
    ok('first image: the right model ' + JSON.stringify(r), r.shown && !r.empty && r.withItself < 10);
    await q.close();
  },
};
