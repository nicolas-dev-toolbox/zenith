/* Mise à jour : la dernière version publiée sur GitHub, comparée à celle du téléphone. Android télécharge, vérifie et installe (Maj.java) ; sur iPhone, l'appli ouvre la page de la version. */
var Maj=(function(){
var API='https://api.github.com/repos/nicolas-dev-toolbox/zenith/releases/latest',PAGE='https://github.com/nicolas-dev-toolbox/zenith/releases/latest',S={},cours=0,ko=0;
try{S=JSON.parse(localStorage.getItem('maj'))||{}}catch(e){}
function etat(){try{return N.majEtat?JSON.parse(N.majEtat()):null}catch(e){return null}}
function plus(a,b){a=String(a).split('.');b=String(b).split('.');return(+a[0]-+b[0]||(+a[1]||0)-(+b[1]||0))>0}
/* version plus récente que celle installée, ou '' */
function neuve(e){e=e||etat();return e&&S.v&&plus(S.v,e.v)?S.v:''}
function lis(j){var m=/^v(\d{1,3}\.\d{1,3})$/.exec(j.tag_name||''),a=(j.assets||[]).find(function(x){return x.name==='zenith.apk'}),d=/^sha256:([0-9a-f]{64})$/.exec(a&&a.digest||'');if(!m||j.draft||j.prerelease)throw 0;return{v:m[1],sha:d?d[1]:'',mo:a?Math.round(a.size/1048576):0}}
function charge(){if(S.sha)N.majCharge('v'+S.v,S.sha);else N.open(PAGE)}
/* à l'ouverture, au retour, puis toutes les 3 min appli ouverte ; tout de suite en ouvrant les réglages. Jamais plus d'une demande par 2 min (1 min dans les réglages), GitHub en accepte 60 par heure. Appli fermée : Maj.veille, tous les quarts d'heure */
function check(force,delai){var e=etat();if(!e||cours)return;if(!force&&Math.abs(Date.now()-(S.t||0))<(delai||12e4))return suite(e);cours=1;ko=0;if(force)window.__maj();ZENITH.get(API).then(function(j){var r=lis(j);r.t=Date.now();r.dit=S.dit;S=r;garde()}).catch(function(){ko=1}).then(function(){cours=0;var e=etat();suite(e);if(force&&!neuve(e))ZENITH.toast(ko?'GitHub is not answering':'Zénith is up to date');window.__maj()})}
function garde(){try{localStorage.setItem('maj',JSON.stringify(S))}catch(e){}}
/* pastille sur « Réglages » tant qu'une version attend */
function badge(){var b=document.getElementById('gear'),v=neuve();if(!b)return;if(v)b.dataset.n='1';else delete b.dataset.n;b.setAttribute('aria-label',v?'Settings, an update is waiting':'Settings')}
/* en haut des réglages */
function avis(ico,chv){var e=etat(),v=neuve(e);return v?'<button class="avis maj" data-pg="maj">'+ico+'<span><b>'+PHR('Zénith {0} is available',v)+'</b><small>'+(e.pct>=0?PHR('Downloading: {0}%',e.pct):e.pret===v?'Ready, tap to install':'Tap to see')+'</small></span>'+chv+'</button>':''}
function suite(e){badge();var v=neuve(e);if(!v)return;if(!e.ios&&ZENITH.cfg.majAuto&&e.wifi&&e.pret!==v&&e.pct<0&&S.sha)charge();if(S.dit!==v){S.dit=v;garde();ZENITH.toast(PHR('Zénith {0} is available',v))}}
function resume(){var e=etat(),v=neuve(e);return v?PHR('Version {0} is available',v):e?PHR('Version {0}',e.v):''}
function page(act,sw,droit){var e=etat(),v=neuve(e);/* le téléphone ne répond pas : la page des versions reste accessible */if(!e)return'<div class="bx grl">'+act('mjo','Open the versions page','GitHub')+'</div>';var o='<p class="txt0">'+PHR('Installed version: {0}',e.v)+'</p><div class="bx grl">';
 if(e.ios)o+=v?act('mjo',PHR('See version {0}',v),'On iPhone, install it the same way as the first time'):act('mjc',cours?'Checking…':'Check now',ko?'GitHub is not answering':'Zénith is up to date');
 else{o+=e.pct>=0?'<div class="ln"><span><b>'+PHR('Downloading: {0}%',e.pct)+'</b></span></div>':v&&e.pret===v?act('mjp',PHR('Install version {0}',v),'Zénith closes for a few seconds, your cards stay'):v?act('mjt',PHR('Download version {0}',v),S.mo?PHR('{0} Mo',S.mo):''):act('mjc',cours?'Checking…':'Check now',ko?'GitHub is not answering':'Zénith is up to date');
  o+=droit(e.droit,'mjd','Installation by Zénith','Android asks only once','Allowed')+sw('majNotif','Alert me','A notification when a version is available')+sw('majAuto','Automatic update','Downloaded on Wi-Fi, installed when Zénith is closed')}
 return o+'</div>'+(e.faute?'<p class="txt0 al">'+(e.faute==='reseau'?'The download failed. Try again with a better connection.':e.faute==='fichier'?'The file received was not the right one: it was deleted.':'Android refused the installation.')+'</p>':'')}
function clics(on){on('mjo',function(){N.open(PAGE)});on('mjc',function(){check(true)});on('mjt',charge);on('mjp',function(){var e=etat();if(e.droit)N.majPose();else N.majDroit()});on('mjd',function(){N.majDroit()})}
return{badge:badge,avis:avis,check:check,neuve:neuve,resume:resume,page:page,clics:clics,etat:etat,lis:lis,plus:plus}})();
