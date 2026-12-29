/* Centre de notifications : quoi, quand, combien, comment. Les mêmes règles sont appliquées appli fermée par Notif.java ; les deux doivent rester identiques. */
(function(){
var DEF={on:false,neuf:true,rare:0,prox:0,cat:'LMHAG',esp:1,de:9,a:20,jours:'1234567',gap:0,max:0,fort:false,bilan:0,style:0};
var PRE=[['Novità',{neuf:true,rare:0,prox:0,esp:1}],['Novità e rarità',{neuf:true,rare:3,prox:0,esp:2}],['Tutto ciò che passa',{neuf:true,rare:3,prox:7,esp:3}]];
var CAT=[['L','Linea'],['M','Militari'],['H','Elicotteri'],['A','Affari'],['G','Leggeri']],NJ=['Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato','Domenica'],JR=NJ.map(function(j){return j[0]});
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
function dit(n){var q=[];if(n.neuf)q.push('un velivolo mai visto');if(n.rare)q.push(['','','','un velivolo raro o migliore','un velivolo epico o migliore','un leggendario o un mitico'][n.rare]);if(n.prox)q.push('tutto ciò che passa a meno di '+n.prox+' km da te');if(n.esp)q.push(['','un oggetto spaziale mai visto','un oggetto spaziale mai visto o la ISS','un oggetto spaziale sopra di te'][n.esp]);
 return q.length?'Ricevi un avviso per '+(q.length>1?q.slice(0,-1).join(', ')+' e '+q[q.length-1]:q[0])+'.':'Niente è selezionato: non riceverai avvisi.'}
var DP=['Un velivolo o un oggetto spaziale mai visto','Anche i rari già visti, e la ISS','In più, tutto ciò che passa a meno di 7 km da te'];
function hr(h){return h===24||h===0?'mezzanotte':h===12?'mezzogiorno':PHR('{0}:00',h)}
/* l'état en une ligne, pour l'accueil des réglages */
function resume(){var n=get(ZENITH.cfg),i=pre(),mu=N.muet?N.muet():0;return!n.on?'Disattivate':mu>Date.now()?'In pausa fino a mezzanotte':(i<0?'Su misura':PRE[i][0])+(n.de===0&&n.a===24?', a qualsiasi ora':', dalle '+hr(n.de)+' alle '+hr(n.a))}
function page(){var n=get(ZENITH.cfg),mu=N.muet?N.muet():0,o='<div class="bx grl">'+sw('on','Avvisami','Anche ad app chiusa')+'</div>';if(!n.on)return o;
 var i=pre(),r=rejoue(n);
 if(mu>Date.now())o+='<div class="bx grl"><button class="ln" id="nrep"><span><b>In pausa fino a mezzanotte</b></span><em>Riprendi</em></button></div>';
 o+='<h3>Quando avvisarmi</h3><div class="bx grl" id="npre" role="radiogroup">'+PRE.map(function(p,j){return'<button class="ln" role="radio" data-np="'+j+'" aria-checked="'+(i===j)+'"><i class="rd"></i><span><b>'+p[0]+'</b><small>'+DP[j]+'</small></span></button>'}).join('')
 +'<button class="ln" data-pg="perso"><i class="rd'+(i<0?' on':'')+'"></i><span><b>Personalizza</b><small>'+(i<0?dit(n):'Rarità, distanza, orari, suono')+'</small></span><svg class="ch" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>';
 return o+'<p class="txt0"><b>'+(r.sur?r.k?'Circa '+r.k+' notifica'+(r.k>1?'s':'')+' nelle ultime 24 h':'Nessuna notifica nelle ultime 24 h':'Ancora nessun passaggio da simulare')+'</b>'+(r.sur?' con queste impostazioni, su '+ZENITH.fr(r.sur)+' velivoli passati.':'.')+'</p><button class="btn" id="ntest">Invia un esempio</button>'}
/* une ligne, une question, une réponse à droite */
function liste(k,t,d,A){return'<label class="ln"><span><b>'+t+'</b>'+(d?'<small>'+d+'</small>':'')+'</span><select data-ns="'+k+'">'+A.map(function(v){return'<option value="'+v[0]+'"'+(ZENITH.cfg.n[k]===v[0]?' selected':'')+'>'+v[1]+'</option>'}).join('')+'</select></label>'}
function heures(a,b){var o=[];for(var h=a;h<=b;h++)o.push([h,hr(h)]);return o}
function perso(){get(ZENITH.cfg);return'<h3>Cosa</h3><div class="bx grl">'+sw('neuf','Novità','Un velivolo mai visto')
 +liste('rare','Rarità','Anche se già visti',[[0,'No'],[3,'Rari e più'],[4,'Epici e più'],[5,'Leggendari']])
 +liste('prox','Vicino a me','Tutto ciò che passa a meno di',[[0,'No'],[2,'2 km'],[4,'4 km'],[7,'7 km']])
 +liste('esp','Spazio','5 minuti prima del passaggio',[[0,'No'],[1,'Nuovi'],[2,'Nuovi e ISS'],[3,'Tutti']])+'</div>'
 +'<h3>Quali velivoli</h3>'+multi('cat',CAT)
 +'<h3>Quando</h3><div class="bx grl">'+liste('de','A partire dalle','',heures(0,23))+liste('a','Fino a','',heures(1,24))+sw('fort','Leggendari a qualsiasi ora','Anche fuori da questi orari')+'</div>'+multi('jours',JR.map(function(l,j){return[String(j+1),l,NJ[j]]}))
 +'<h3>Quante</h3><div class="bx grl">'+liste('gap','Tempo tra due avvisi','Tranne le novità',[[0,'Nessuno'],[15,'15 min'],[60,'1 h'],[180,'3 h']])+liste('max','Massimo al giorno','',[[0,'Senza limite'],[3,'3'],[10,'10'],[20,'20']])+'</div>'
 +'<h3>Come</h3><div class="bx grl">'+liste('style','Avviso','',[[0,'Sonoro'],[1,'Discreto']])+liste('bilan','Riepilogo del giorno','',[[0,'Mai']].concat(heures(1,23)))+'</div>'}
/* renvoie vrai si le clic était pour nous */
function clic(e){var n=ZENITH.cfg.n,b=e.target.closest('[data-nb],[data-nk],[data-nm],[data-np],#ntest,#nrep');if(!b)return 0;var d=b.dataset;
 if(b.id==='ntest'){N.testNotif();return 1}if(b.id==='nrep'){N.demute();return 2}
 if(d.nb)n[d.nb]=!n[d.nb];else if(d.nk)n[d.nk]=+d.nv;else if(d.np)Object.assign(n,PRE[+d.np][1],{cat:'LMHAG'});
 else{var s=n[d.nm];s=s.indexOf(d.nv)>=0?s.replace(d.nv,''):s+d.nv;if(!s)return 3;n[d.nm]=d.nm==='jours'?s.split('').sort().join(''):s}sync(ZENITH.cfg);return 4}
function choix(e){var k=e.target.dataset.ns;if(!k)return false;ZENITH.cfg.n[k]=+e.target.value;sync(ZENITH.cfg);return true}
window.Notif={get:get,sync:sync,veut:veut,ouvert:ouvert,espace:espace,rejoue:rejoue,resume:resume,page:page,perso:perso,clic:clic,choix:choix};
})();
