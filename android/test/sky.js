// Compare sky.js à PyEphem (/tmp/ref.json) + repères connus de la projection
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;vm.runInThisContext(fs.readFileSync(__dirname+'/../app/satellite.min.js','utf8'));vm.runInThisContext(fs.readFileSync(__dirname+'/../app/sky.js','utf8'));
const R=JSON.parse(fs.readFileSync('/tmp/ref.json')),o={lat:43.3,lon:5.4,alt:50},s=Sky.parse('ISS (ZARYA)\n'+R.l1+'\n'+R.l2)[0];
let ma=0,me=0,mr=0,ms=0,le=0;for(const [t,az,el,r,ec,su] of R.r){const q=Sky.sat(s,o,t);if(el<80)ma=Math.max(ma,Math.abs(((q.az-az+540)%360)-180));me=Math.max(me,Math.abs(q.el-el));mr=Math.max(mr,Math.abs(q.range-r));ms=Math.max(ms,Math.abs(Sky.sunAlt(o,t)-su));if(q.lit===ec)le++}
console.log({name:s.name,azErr:ma,elErr:me,rangeErrKm:mr,sunErr:ms,litMismatch:le,n:R.r.length});
console.log('passages',Sky.passes(s,o,R.r[0][0],72).map(p=>new Date(p.t).toISOString()+' max '+p.max.toFixed(0)+' '+Sky.dir(p.az)));
const a=(n,c)=>{if(!c){console.log('ECHEC',n);process.exitCode=1}else console.log('ok',n)};
const N=[1,0,0, 0,0,-1, 0,1,0]; // téléphone vertical, dos vers le nord
let p=Sky.project(N,0,0,500,400,800);a('nord au centre',p.front&&Math.abs(p.x-200)<.01&&Math.abs(p.y-400)<.01);
p=Sky.project(N,10,0,500,400,800);a('est à droite',p.x>200);p=Sky.project(N,0,10,500,400,800);a('haut en haut',p.y<400);
p=Sky.project(N,180,0,500,400,800);a('sud derrière',!p.front&&p.off>179);let m=Sky.aim(N);a('cap',m.az<.01&&Math.abs(m.el)<.01);
let l=Sky.look(o,43.3,5.4+10/(111.32*Math.cos(43.3*Math.PI/180)),10050);a('10 km est, 10 km haut = 45°',Math.abs(l.az-90)<.1&&Math.abs(l.el-45)<.1);
a('erreurs < 0,3°',ma<.6&&me<.3&&ms<.3&&le<=6);

{const L=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0),C=(a,b)=>{a=L(a);b=L(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};let m=99,at;for(let h=-30;h<=70;h+=.25){const t=Sky.tint(h),i=t.day?'#061b33':'#ffffff';for(const c of [t.a,t.b])if(C(c,i)<m){m=C(c,i);at=h}}console.log('contraste minimal',m.toFixed(2),'à',at);a('texte lisible à toute heure (4,5:1)',m>=4.5);vm.runInThisContext(fs.readFileSync(__dirname+'/../app/livery.js','utf8'));const bad=Object.entries(LIVERY).filter(([k,v])=>v.length!==5||C(v[0],v[1])<4.5).map(([k,v])=>k+' '+C(v[0],v[1]).toFixed(1));a('texte lisible sur chaque livrée '+bad,!bad.length)}
