/* Centre de notifications : quoi, quand, combien, comment. Les mêmes règles sont appliquées appli fermée par Notif.java ; les deux doivent rester identiques. */
(function(){
var DEF={on:false,neuf:true,rare:0,prox:0,cat:'LMHAG',esp:1,de:9,a:20,jours:'1234567',gap:0,max:0,fort:false,bilan:0,style:0};
var PRE=[['Neue Funde',{neuf:true,rare:0,prox:0,esp:1}],['Neue Funde und Seltenes',{neuf:true,rare:3,prox:0,esp:2}],['Alles, was vorbeifliegt',{neuf:true,rare:3,prox:7,esp:3}]];
var CAT=[['L','Linie'],['M','Militär'],['H','Hubschrauber'],['A','Geschäft'],['G','Kleinflugzeuge']],NJ=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'],JR=NJ.map(function(j){return j[0]});
function get(c){if(!c.n){c.n=Object.assign({},DEF,{on:!!(c.alerts||c.issAlerts)});if(c.quiet===false){c.n.de=0;c.n.a=24}}return c.n=Object.assign({},DEF,c.n)}
/* la veille lit aussi ces deux champs pour savoir si elle doit tourner */
function sync(c){var n=get(c);c.alerts=n.on&&!!(n.neuf||n.rare||n.prox||n.fort);c.issAlerts=n.on&&n.esp>0;c.onlyNew=false;c.gap=n.gap}
function ouvert(n,t){var d=new Date(t),h=d.getHours(),j=(d.getDay()+6)%7+1;return n.jours.indexOf(j)>=0&&(n.de<n.a?h>=n.de&&h<n.a:h>=n.de||h<n.a)}
/* 0 : non ; 1 : oui, dans la limite du temps minimum ; 2 : toujours (nouveauté, légendaire) */
function veut(n,t,nu,rare,km,cats){if(!n.on)return 0;if(n.fort&&rare>=5)return 2;if(!ouvert(n,t))return 0;if(n.cat.length<5&&!cats.split('').some(function(c){return n.cat.indexOf(c)>=0}))return 0;if(n.neuf&&nu)return 2;if(n.rare&&rare>=n.rare||n.prox&&km<=n.prox)return rare>=5?2:1;return 0}
function espace(n,nu,iss,km){return n.on&&(n.esp>=1&&nu||n.esp>=2&&iss||n.esp===3&&km<=7)}
/* rejoue les vraies dernières 24 heures avec ces réglages */
function rejoue(n){var now=Date.now(),J=now-864e5,V=Col.all('v'),T=Col.all('t'),S=Col.all('s'),L=[],vu={},k=0,der=0,fait=0;
 Object.keys(V).forEach(function(i){if(V[i].l>J&&V[i].type)L.push(V[i])});L.sort(function(a,b){return a.l-b.l});
 L.forEach(function(v){var e=T[v.type],nu=!!e&&e.f>J&&!vu[v.type];vu[v.type]=1;var r=veut(n,v.l,nu,Jeu.r('t',v.type),v.d==null?99:v.d,CAT.map(function(c){return Jeu.cat(v.type,c[0])?c[0]:''}).join(''));if(!r||r===1&&v.l-der<n.gap*6e4)return;if(n.max&&k>=n.max&&Jeu.r('t',v.type)<5)return;der=v.l;k++});
 Object.keys(S).forEach(function(i){var e=S[i];if(e.l>J&&ouvert(n,e.l)&&espace(n,e.f>J,i==='sat:25544',e.d==null?99:e.d))k++});return{k:k,sur:L.length}}
function sw(k,t,d){return'<button class="row" role="switch" aria-checked="'+!!ZENITH.cfg.n[k]+'" data-nb="'+k+'"><span><b>'+t+'</b>'+(d||'')+'</span><span class="sw"></span></button>'}
function multi(k,A){return'<div class="opt mu'+(k==='jours'?' jr':'')+'">'+A.map(function(v){var o=ZENITH.cfg.n[k].indexOf(v[0])>=0;return'<button data-nm="'+k+'" data-nv="'+v[0]+'" aria-pressed="'+o+'"'+(v[2]?' aria-label="'+v[2]+'"':'')+' class="'+(o?'on':'')+'">'+v[1]+'</button>'}).join('')+'</div>'}
function pre(){var n=ZENITH.cfg.n;return PRE.findIndex(function(p){return n.cat.length===5&&Object.keys(p[1]).every(function(k){return n[k]===p[1][k]})})}
function dit(n){var q=[];if(n.neuf)q.push('ein noch nie gesehenes Flugzeug');if(n.rare)q.push(['','','','ein seltenes oder besseres Flugzeug','ein episches oder besseres Flugzeug','ein legendäres oder mythisches'][n.rare]);if(n.prox)q.push('alles, was näher vorbeifliegt als '+n.prox+' km neben dir');if(n.esp)q.push(['','ein noch nie gesehenes Weltraumobjekt','ein noch nie gesehenes Weltraumobjekt oder die ISS','ein Weltraumobjekt über dir'][n.esp]);
 return q.length?'Du bekommst Bescheid über '+(q.length>1?q.slice(0,-1).join(', ')+' und '+q[q.length-1]:q[0])+'.':'Nichts ausgewählt: Du bekommst keine Hinweise.'}
var DP=['Ein noch nie gesehenes Flugzeug oder Weltraumobjekt','Auch schon gesehene seltene und die ISS','Dazu alles, was weniger als 7 km neben dir vorbeifliegt'];
function hr(h){return h===24||h===0?'Mitternacht':h===12?'Mittag':PHR('{0}:00',h)}
/* l'état en une ligne, pour l'accueil des réglages */
function resume(){var n=get(ZENITH.cfg),i=pre(),mu=N.muet?N.muet():0;return!n.on?'Aus':mu>Date.now()?'Pause bis Mitternacht':(i<0?'Eigene Auswahl':PRE[i][0])+(n.de===0&&n.a===24?', rund um die Uhr':', von '+hr(n.de)+' bis '+hr(n.a))}
function page(){var n=get(ZENITH.cfg),mu=N.muet?N.muet():0,o='<div class="bx grl">'+sw('on','Bescheid geben','Auch bei geschlossener App')+'</div>';if(!n.on)return o;
 var i=pre(),r=rejoue(n);
 if(mu>Date.now())o+='<div class="bx grl"><button class="ln" id="nrep"><span><b>Pause bis Mitternacht</b></span><em>Fortsetzen</em></button></div>';
 o+='<h3>Wann Bescheid geben</h3><div class="bx grl" id="npre" role="radiogroup">'+PRE.map(function(p,j){return'<button class="ln" role="radio" data-np="'+j+'" aria-checked="'+(i===j)+'"><i class="rd"></i><span><b>'+p[0]+'</b><small>'+DP[j]+'</small></span></button>'}).join('')
 +'<button class="ln" data-pg="perso"><i class="rd'+(i<0?' on':'')+'"></i><span><b>Anpassen</b><small>'+(i<0?dit(n):'Seltenheit, Entfernung, Zeiten, Ton')+'</small></span><svg class="ch" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>';
 return o+'<p class="txt0"><b>'+(r.sur?r.k?'Etwa '+r.k+' Mitteilung'+(r.k>1?'s':'')+' in den letzten 24 h':'Keine Mitteilung in den letzten 24 h':'Noch kein Durchflug zum Nachrechnen')+'</b>'+(r.sur?' mit diesen Einstellungen, bei '+ZENITH.fr(r.sur)+' Durchflügen.':'.')+'</p><button class="btn" id="ntest">Beispiel senden</button>'}
/* une ligne, une question, une réponse à droite */
function liste(k,t,d,A){return'<label class="ln"><span><b>'+t+'</b>'+(d?'<small>'+d+'</small>':'')+'</span><select data-ns="'+k+'">'+A.map(function(v){return'<option value="'+v[0]+'"'+(ZENITH.cfg.n[k]===v[0]?' selected':'')+'>'+v[1]+'</option>'}).join('')+'</select></label>'}
function heures(a,b){var o=[];for(var h=a;h<=b;h++)o.push([h,hr(h)]);return o}
function perso(){get(ZENITH.cfg);return'<h3>Was</h3><div class="bx grl">'+sw('neuf','Neue Funde','Ein noch nie gesehenes Flugzeug')
 +liste('rare','Seltenes','Auch wenn schon gesehen',[[0,'Nein'],[3,'Selten und mehr'],[4,'Episch und mehr'],[5,'Legendär']])
 +liste('prox','In meiner Nähe','Alles, was näher vorbeifliegt als',[[0,'Nein'],[2,'2 km'],[4,'4 km'],[7,'7 km']])
 +liste('esp','Weltraum','5 Minuten vor dem Überflug',[[0,'Nein'],[1,'Neue'],[2,'Neue und ISS'],[3,'Alle']])+'</div>'
 +'<h3>Welche Flugzeuge</h3>'+multi('cat',CAT)
 +'<h3>Wann</h3><div class="bx grl">'+liste('de','Ab','',heures(0,23))+liste('a','Bis','',heures(1,24))+sw('fort','Legendäre rund um die Uhr','Auch außerhalb dieser Zeiten')+'</div>'+multi('jours',JR.map(function(l,j){return[String(j+1),l,NJ[j]]}))
 +'<h3>Wie viele</h3><div class="bx grl">'+liste('gap','Zeit zwischen zwei Hinweisen','Außer bei neuen Funden',[[0,'Keiner'],[15,'15 min'],[60,'1 h'],[180,'3 h']])+liste('max','Höchstens pro Tag','',[[0,'Ohne Limit'],[3,'3'],[10,'10'],[20,'20']])+'</div>'
 +'<h3>Wie</h3><div class="bx grl">'+liste('style','Hinweis','',[[0,'Mit Ton'],[1,'Still']])+liste('bilan','Tagesübersicht','',[[0,'Nie']].concat(heures(1,23)))+'</div>'}
/* renvoie vrai si le clic était pour nous */
function clic(e){var n=ZENITH.cfg.n,b=e.target.closest('[data-nb],[data-nk],[data-nm],[data-np],#ntest,#nrep');if(!b)return 0;var d=b.dataset;
 if(b.id==='ntest'){N.testNotif();return 1}if(b.id==='nrep'){N.demute();return 2}
 if(d.nb)n[d.nb]=!n[d.nb];else if(d.nk)n[d.nk]=+d.nv;else if(d.np)Object.assign(n,PRE[+d.np][1],{cat:'LMHAG'});
 else{var s=n[d.nm];s=s.indexOf(d.nv)>=0?s.replace(d.nv,''):s+d.nv;if(!s)return 3;n[d.nm]=d.nm==='jours'?s.split('').sort().join(''):s}sync(ZENITH.cfg);return 4}
function choix(e){var k=e.target.dataset.ns;if(!k)return false;ZENITH.cfg.n[k]=+e.target.value;sync(ZENITH.cfg);return true}
window.Notif={get:get,sync:sync,veut:veut,ouvert:ouvert,espace:espace,rejoue:rejoue,resume:resume,page:page,perso:perso,clic:clic,choix:choix};
})();
