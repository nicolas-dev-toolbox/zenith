/* Approximate colours per airline (ICAO prefix of the callsign): [background, ink, wide stripe, thin stripe, fin of the 3D model]. */
var LIVERY = (function () {
  var o = {};
  function a(c, v) {
    c.split(' ').forEach(function (k) {
      o[k] = v.split(' ');
    });
  }
  a('EJU EZY EZS', '#ff5a12 #1d0a02 #ffffff #c93c00 #ff5a12');
  a('AFR HOP', '#0a2a5c #ffffff #e9eef5 #e0162b #0a2a5c');
  a('RYR RUK MAY LDA', '#073590 #ffffff #f1c933 #0a48c0 #073590');
  a('TVF TRA', '#00c165 #04230f #ffffff #007a40 #00b45e');
  a('VLG', '#ffcc00 #2b2500 #ffffff #6d6e71 #ffcc00');
  a('VOE', '#b5121b #ffffff #ffffff #7d0b12 #b5121b');
  a('BAW CFE SHT', '#0b2250 #ffffff #e8ecf3 #d0112b #0b2250');
  a('DLH CLH', '#05164d #ffffff #dfe5ef #ffad00 #05164d');
  a('EWG OCN', '#7a1846 #ffffff #ffffff #00a7c4 #a3195b');
  a('KLM KLC', '#00a1de #04222f #ffffff #0077b0 #00a1de');
  a('SWR EDW', '#d3121e #ffffff #ffffff #96080f #d3121e');
  a('IBE IBS ANE', '#c4101c #ffffff #f7b500 #8c0a13 #c4101c');
  a('ITY DLA', '#0a4da2 #ffffff #dfe9f6 #22356f #0a4da2');
  a('TAP', '#c8102e #ffffff #ffffff #00843d #c8102e');
  a('BEL', '#1c2f5e #ffffff #ffffff #d6232a #1c2f5e');
  a('SAS', '#0a1a5c #ffffff #dfe3f2 #3b54c4 #0a1a5c');
  a('NOZ NSZ IBK NAX', '#cf1126 #ffffff #ffffff #0b2a55 #cf1126');
  a('WZZ WUK WMT', '#c6007e #ffffff #ffffff #1d0f6b #c6007e');
  a('PGT', '#ffcb05 #2a2100 #ffffff #d2131b #ffcb05');
  a('THY', '#c70a0c #ffffff #ffffff #8d0607 #c70a0c');
  a('DAH', '#a5152a #ffffff #ffffff #0b6b3a #a5152a');
  a('TAR', '#c8102e #ffffff #ffffff #870a1e #c8102e');
  a('RAM', '#8f1026 #ffffff #ffffff #00704a #8f1026');
  a('MAC', '#c4122f #ffffff #ffffff #1b1b1b #c4122f');
  a('CCM', '#0c3f7a #ffffff #ffffff #d9352c #0c3f7a');
  a('FPO', '#0d2d62 #ffffff #ffffff #ffcc00 #0d2d62');
  a('UAE', '#c8102e #ffffff #ffffff #00732f #c8102e');
  a('QTR', '#5c0632 #ffffff #e2dfe1 #8c1d58 #5c0632');
  a('ETD', '#a87b2b #1b1204 #f2ead8 #6d4d14 #b98f45');
  a('DAL', '#0b1f41 #ffffff #ffffff #c8102e #0b1f41');
  a('AAL', '#0b3d7a #ffffff #dfe4ea #c8102e #0b3d7a');
  a('UAL', '#0a2f8a #ffffff #ffffff #4b7be5 #0a2f8a');
  a('ACA', '#111111 #ffffff #ffffff #d8131f #111111');
  a('EIN', '#00694e #ffffff #ffffff #8fd0b3 #00694e');
  a('AEE', '#1b3b78 #ffffff #ffffff #6fa3dc #1b3b78');
  a('FDX', '#4d148c #ffffff #ffffff #ff6200 #4d148c');
  a('UPS', '#4a2511 #ffffff #ffb500 #2c1407 #4a2511');
  a('BCS DHK DAE', '#ffcc00 #2b1a00 #ffffff #d40511 #ffcc00');
  a('CTM', '#1f3352 #ffffff #dfe5ec #d8232a #5b6b7d');
  return o;
})();
