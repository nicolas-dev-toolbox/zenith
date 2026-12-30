/* Picture to send: a card, the showcase or a summary, framed for messages and social networks. Only .afc is captured. */
var Poster = (function () {
  var SITE = 'https://nicolas-dev-toolbox.github.io/zenith/',
    RINGS =
      '<svg class="afs" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#fff"><circle cx="200" cy="215" r="120" opacity=".3"/><circle cx="200" cy="215" r="180" opacity=".22"/><circle cx="200" cy="215" r="250" opacity=".14"/><circle cx="200" cy="215" r="330" opacity=".08"/></g></svg>';
  function box() {
    return document.getElementById('af');
  }
  /* o = {level of rarity for the colours, look (class), content, title, line, text sent with the picture}. */
  function show(o) {
    var b = box(),
      colours = Card.N[o.level].c;
    b.hidden = false;
    b.style.setProperty('--h', colours[0]);
    b.style.setProperty('--n', colours[1]);
    b.style.setProperty('--l', colours[2]);
    b.innerHTML =
      '<div class="afc ' +
      (o.look || '') +
      '">' +
      RINGS +
      '<p class="af1"><img alt="" src="logo.png"><span><b>Zénith</b><small>' +
      SITE.replace(/^https:\/\/|\/$/g, '') +
      '</small></span></p>' +
      o.content +
      '<div class="af2"><b>' +
      o.title +
      '</b><small>' +
      o.line +
      '</small></div></div><div class="afb"><button class="pil" id="ax">Close</button><button class="pil main" id="ae">Send</button></div>';
    document.getElementById('ax').onclick = close;
    document.getElementById('ae').onclick = function () {
      send(b.querySelector('.afc'), o.text);
    };
    return b;
  }
  function send(picture, text) {
    var r = window.devicePixelRatio || 1,
      at = picture.getBoundingClientRect();
    if (N.shareImage)
      N.shareImage(
        Math.round(at.left * r),
        Math.round(at.top * r),
        Math.round(at.width * r),
        Math.round(at.height * r),
        text,
      );
    else if (navigator.share) navigator.share({ text: text }).catch(function () {});
  }
  function close() {
    if (box().hidden) return false;
    box().hidden = true;
    box().innerHTML = '';
    return true;
  }
  return { SITE: SITE, show: show, close: close };
})();
