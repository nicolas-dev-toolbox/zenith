/* Sharing a card as an image. */

/* Lazy list: [function, argument] or a title; rendered in slices while scrolling. */
export function share(L, k, f, id) {
  var a = L.filter(function (x) {
      return Col.has(k, id(x));
    }).sort(function (x, y) {
      return Col.get(k, id(y)).l - Col.get(k, id(x)).l;
    }),
    b = L.filter(function (x) {
      return !Col.has(k, id(x));
    });
  return {
    a: a.map(function (x) {
      return [f, x];
    }),
    b: b.map(function (x) {
      return [f, x];
    }),
  };
}
