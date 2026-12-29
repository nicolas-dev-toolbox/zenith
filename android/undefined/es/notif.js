/* Centre de notifications : quoi, quand, combien, comment. Les mêmes règles sont appliquées appli fermée par Notif.java ; les deux doivent rester identiques. */
(function(){
var DEF={on:false,neuf:true,rare:0,prox:0,cat:'LMHAG',esp:1,de:9,a:20,jours:'1234567',gap:0,max:0,fort:false,bilan:0,style:0};
var PRE=[['Novedades',{neuf:true,rare:0,prox:0,esp:1}],['Novedades y rarezas',{neuf:true,rare:3,prox:0,esp:2}],['Todo lo que pasa',{neuf:true,rare:3,prox:7,esp:3}]];
var CAT=[['L','Línea'],['M','Militares'],['H','Helicópteros'],['A','Negocios'],['G','Avionetas']],NJ=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],JR=NJ.map(function(j){return j[0]});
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
function dit(n){var q=[];if(n.neuf)q.push('una aeronave nunca vista');if(n.rare)q.push(['','','','una aeronave rara o mejor','una aeronave épica o mejor','una legendaria o una mítica'][n.rare]);if(n.prox)q.push('todo lo que pasa a menos de '+n.prox+' km de ti');if(n.esp)q.push(['','un objeto espacial nunca visto','un objeto espacial nunca visto o la ISS','un objeto espacial encima de ti'][n.esp]);
 return q.length?'Te avisamos por '+(q.length>1?q.slice(0,-1).join(', ')+' y '+q[q.length-1]:q[0])+'.':'No hay nada marcado: no recibirás ningún aviso.'}
var DP=['Una aeronave o un objeto espacial nunca visto','También los raros ya vistos, y la ISS','Además, todo lo que pasa a menos de 7 km de ti'];
function hr(h){return h===24||h===0?'medianoche':h===12?'mediodía':PHR('{0}:00',h)}
/* l'état en une ligne, pour l'accueil des réglages */
function resume(){var n=get(ZENITH.cfg),i=pre(),mu=N.muet?N.muet():0;return!n.on?'Desactivadas':mu>Date.now()?'En pausa hasta medianoche':(i<0?'A medida':PRE[i][0])+(n.de===0&&n.a===24?', a cualquier hora':', de '+hr(n.de)+' a '+hr(n.a))}
function page(){var n=get(ZENITH.cfg),mu=N.muet?N.muet():0,o='<div class="bx grl">'+sw('on','Avisarme','Incluso con la app cerrada')+'</div>';if(!n.on)return o;
 var i=pre(),r=rejoue(n);
 if(mu>Date.now())o+='<div class="bx grl"><button class="ln" id="nrep"><span><b>En pausa hasta medianoche</b></span><em>Reanudar</em></button></div>';
 o+='<h3>Cuándo avisarme</h3><div class="bx grl" id="npre" role="radiogroup">'+PRE.map(function(p,j){return'<button class="ln" role="radio" data-np="'+j+'" aria-checked="'+(i===j)+'"><i class="rd"></i><span><b>'+p[0]+'</b><small>'+DP[j]+'</small></span></button>'}).join('')
 +'<button class="ln" data-pg="perso"><i class="rd'+(i<0?' on':'')+'"></i><span><b>Personalizar</b><small>'+(i<0?dit(n):'Rarezas, distancia, horas, sonido')+'</small></span><svg class="ch" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>';
 return o+'<p class="txt0"><b>'+(r.sur?r.k?'Unas '+r.k+' notificación'+(r.k>1?'s':'')+' en las últimas 24 h':'Ninguna notificación en las últimas 24 h':'Aún no hay pasos para comprobar')+'</b>'+(r.sur?' con estos ajustes, de '+ZENITH.fr(r.sur)+' aeronaves que pasaron.':'.')+'</p><button class="btn" id="ntest">Enviar un ejemplo</button>'}
/* une ligne, une question, une réponse à droite */
function liste(k,t,d,A){return'<label class="ln"><span><b>'+t+'</b>'+(d?'<small>'+d+'</small>':'')+'</span><select data-ns="'+k+'">'+A.map(function(v){return'<option value="'+v[0]+'"'+(ZENITH.cfg.n[k]===v[0]?' selected':'')+'>'+v[1]+'</option>'}).join('')+'</select></label>'}
function heures(a,b){var o=[];for(var h=a;h<=b;h++)o.push([h,hr(h)]);return o}
function perso(){get(ZENITH.cfg);return'<h3>Qué</h3><div class="bx grl">'+sw('neuf','Novedades','Una aeronave nunca vista')
 +liste('rare','Rarezas','Aunque ya las hayas visto',[[0,'No'],[3,'Raras y más'],[4,'Épicas y más'],[5,'Legendarias']])
 +liste('prox','Cerca de mí','Todo lo que pasa a menos de',[[0,'No'],[2,'2 km'],[4,'4 km'],[7,'7 km']])
 +liste('esp','Espacio','5 minutos antes del paso',[[0,'No'],[1,'Nuevos'],[2,'Nuevos e ISS'],[3,'Todos']])+'</div>'
 +'<h3>Qué aeronaves</h3>'+multi('cat',CAT)
 +'<h3>Cuándo</h3><div class="bx grl">'+liste('de','A partir de las','',heures(0,23))+liste('a','Hasta','',heures(1,24))+sw('fort','Legendarias a cualquier hora','Incluso fuera de este horario')+'</div>'+multi('jours',JR.map(function(l,j){return[String(j+1),l,NJ[j]]}))
 +'<h3>Cuántas</h3><div class="bx grl">'+liste('gap','Tiempo entre dos avisos','Salvo novedades',[[0,'Ninguno'],[15,'15 min'],[60,'1 h'],[180,'3 h']])+liste('max','Máximo al día','',[[0,'Sin límite'],[3,'3'],[10,'10'],[20,'20']])+'</div>'
 +'<h3>Cómo</h3><div class="bx grl">'+liste('style','Aviso','',[[0,'Con sonido'],[1,'Discreto']])+liste('bilan','Resumen del día','',[[0,'Nunca']].concat(heures(1,23)))+'</div>'}
/* renvoie vrai si le clic était pour nous */
function clic(e){var n=ZENITH.cfg.n,b=e.target.closest('[data-nb],[data-nk],[data-nm],[data-np],#ntest,#nrep');if(!b)return 0;var d=b.dataset;
 if(b.id==='ntest'){N.testNotif();return 1}if(b.id==='nrep'){N.demute();return 2}
 if(d.nb)n[d.nb]=!n[d.nb];else if(d.nk)n[d.nk]=+d.nv;else if(d.np)Object.assign(n,PRE[+d.np][1],{cat:'LMHAG'});
 else{var s=n[d.nm];s=s.indexOf(d.nv)>=0?s.replace(d.nv,''):s+d.nv;if(!s)return 3;n[d.nm]=d.nm==='jours'?s.split('').sort().join(''):s}sync(ZENITH.cfg);return 4}
function choix(e){var k=e.target.dataset.ns;if(!k)return false;ZENITH.cfg.n[k]=+e.target.value;sync(ZENITH.cfg);return true}
window.Notif={get:get,sync:sync,veut:veut,ouvert:ouvert,espace:espace,rejoue:rejoue,resume:resume,page:page,perso:perso,clic:clic,choix:choix};
})();
