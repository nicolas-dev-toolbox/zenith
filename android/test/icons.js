// Icône de Zénith : node test/icons.js  (« la traînée », une traînée d'avion fend le disque du ciel, à 45°)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();process.chdir(__dirname+'/..');
const D='M79.600 224.500A108 108 0 1 0 31.500 176.400L192 64Z',marque=(d,c)=>`<path transform="scale(${d/216}) translate(-128 -128)" d="${D}" fill="${c}"/>`;
const fond='<defs><linearGradient id="n" gradientUnits="userSpaceOnUse" x1="0" y1="-36" x2="0" y2="36"><stop stop-color="#0b1645"/><stop offset="1" stop-color="#2257d8"/></linearGradient></defs><rect x="-54" y="-54" width="108" height="108" fill="url(#n)"/>';
async function shot(f,size,vb,svg){await p.setViewportSize({width:size,height:size});await p.setContent(`<body style="margin:0;background:transparent"><svg width="${size}" height="${size}" viewBox="${vb}">${svg}</svg>`);await p.screenshot({path:f,omitBackground:true})}
const m=marque(40,'#fff'),plein='<clipPath id="c"><rect x="-36" y="-36" width="72" height="72" rx="19"/></clipPath><g clip-path="url(#c)">'+fond+m+'</g>';
await shot('res/drawable-nodpi/ic_bg.png',432,'-54 -54 108 108',fond);await shot('res/drawable-nodpi/ic_fg.png',432,'-54 -54 108 108',m);
await shot('res/mipmap-xxxhdpi/ic_launcher.png',192,'-36 -36 72 72',plein);await shot('app/logo.png',288,'-36 -36 72 72',plein);
await shot('res/drawable-xxhdpi/ic_notif.png',72,'-12 -12 24 24',marque(20,'#fff'));await shot('../ios/icone.png',1024,'-36 -36 72 72',fond+m);await b.close()})()
