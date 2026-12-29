// No duplicate between runs, even simultaneous ones. Keys: type "A388", livery "a20n/VLG", space object "esp/sl16".
//   Without write access to the repository: "libre" then a GitHub issue to tell the others.
//   node test/duplicates.js libre KEY...           says what is already done or reserved
//   node test/duplicates.js reserver RUN KEY...    reserves and pushes at once; taken keys are refused (code 2 if none is free)
//   node test/duplicates.js verifier RUN           before each push: nothing twice with main, the app or another run
//   node test/duplicates.js liberer RUN            at the end, successful or not
// A forgotten reservation expires after 12 h.
const fs=require('fs'),path=require('path'),vm=require('vm'),{execFileSync}=require('child_process');
const D=path.join(__dirname,'..'),R=path.join(D,'reservations.json'),[cmd,...arg]=process.argv.slice(2);
const git=(...a)=>execFileSync('git',['-C',D,...a],{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:1<<26}).trim();
const lire=(ref,f)=>{try{return JSON.parse(ref?git('show',ref+':'+(/^modeles\//.test(f)?f.slice(8):'android/'+f)):fs.readFileSync(path.join(D,f),'utf8'))}catch(e){if(ref&&!/exist|exists on disk/.test(String(e.stderr||e)))throw e;return null}};
const cles=c=>new Set(!c?[]:[...Object.keys(c.types||{}).filter(t=>!c.types[t].near),...Object.keys(c.liv||{}).flatMap(m=>Object.keys(c.liv[m]).map(a=>m+'/'+a)),...(c.esp||[]).map(e=>'esp/'+e.k)]);
const app=(()=>{const x={window:{},Date};vm.createContext(x);vm.runInContext(fs.readFileSync(D+'/app/models.js','utf8')+';this.m=MODELS;this.l=LIV',x);return cles({types:x.m,liv:x.l})})();
const vives=r=>(r||[]).filter(e=>Date.now()-Date.parse(e.date)<12*36e5);
const ok=k=>/^([A-Z0-9]{2,4}|[a-z0-9]{3,5}\/[A-Z]{3}|esp\/[a-z0-9]+)$/.test(k);
const etat=(k,moi,cat,res)=>cat.has(k)?'déjà dans le catalogue':app.has(k)?'déjà dans l\'appli':(res.find(e=>e.passage!==moi&&e.cles.includes(k))||{}).passage?'réservé par un autre passage':'';
const pousser=(msg,faire)=>{for(let i=0;i<6;i++){git('fetch','-q','origin','main');const w=fs.mkdtempSync(require('os').tmpdir()+'/resa-');git('worktree','add','-q','--detach',w,'origin/main');
  try{const f=w+'/android/reservations.json';const r=faire(vives(lire('origin/main','reservations.json')));if(!r)return false;fs.writeFileSync(f,JSON.stringify(r,null,1)+'\n');const g=(...a)=>execFileSync('git',['-C',w,...a],{encoding:'utf8',stdio:['ignore','pipe','pipe']});g('add','android/reservations.json');if(!g('status','--porcelain').trim())return true;g('commit','-qm',msg);try{g('push','-q','origin','HEAD:main');git('fetch','-q','origin','main');return true}catch(e){if(!/rejected|non-fast-forward|fetch first|cannot lock ref/.test(String(e.stderr)))throw e}}finally{git('worktree','remove','--force',w)}}
  throw Error('push refusé six fois')};
if(cmd==='libre'){git('fetch','-q','origin','main');const cat=cles(lire('origin/main','modeles/catalogue.json')),res=vives(lire('origin/main','reservations.json'));arg.forEach(k=>console.log(k,!ok(k)?'clé invalide':etat(k,'',cat,res)||'libre'))}
else if(cmd==='reserver'){const [moi,...k]=arg;if(!moi||!k.length||!k.every(ok)){console.error('usage : reserver PASSAGE CLE... ; clés invalides :',k.filter(x=>!ok(x)).join(' '));process.exit(1)}let pris=[];
 pousser('Zénith : réservation '+moi,res=>{const cat=cles(lire('origin/main','modeles/catalogue.json'));pris=k.filter((x,i)=>{const e=etat(x,moi,cat,res);if(e)console.log('REFUSÉ',x,e);return !e&&k.indexOf(x)===i});if(!pris.length)return null;const m=res.find(e=>e.passage===moi);if(m){m.cles=[...new Set([...m.cles,...pris])];m.date=new Date().toISOString()}else res.push({passage:moi,date:new Date().toISOString(),cles:pris});return res});console.log('réservé :',pris.join(' ')||'rien');process.exit(pris.length?0:2)}
else if(cmd==='verifier'){const moi=arg[0]||'';git('fetch','-q','origin','main');const base=git('merge-base','HEAD','origin/main'),b=cles(lire(base,'modeles/catalogue.json')),o=cles(lire('origin/main','modeles/catalogue.json')),C=lire('','modeles/catalogue.json'),res=vives(lire('origin/main','reservations.json')),mien=res.find(e=>e.passage===moi);let bad=0;const dit=(k,m)=>{console.log('DOUBLON',k,m);bad++};
 const neuf=[...cles(C)].filter(k=>!b.has(k));neuf.forEach(k=>{if(o.has(k))dit(k,'publié entre-temps par un autre passage');else{const e=etat(k,moi,o,res);if(e)dit(k,e);else if(!mien||!mien.cles.includes(k))dit(k,'pas réservé par ce passage')}});
 [...o].filter(k=>!cles(C).has(k)&&b.has(k)).forEach(k=>dit(k,'retiré du catalogue'));const vu={};Object.keys(C.files||{}).filter(f=>/^x3d\/|\/liv\//.test(f)).forEach(f=>{const s=C.files[f].sha;if(vu[s])dit(f,'même fichier que '+vu[s]);vu[s]=f});
 console.log(bad?bad+' problème(s)':'ok, '+neuf.length+' ajout(s), aucun doublon');process.exit(bad?1:0)}
else if(cmd==='liberer'){pousser('Zénith : fin de réservation '+arg[0],res=>res.filter(e=>e.passage!==arg[0]));console.log('libéré')}
else{console.error('libre | reserver | verifier | liberer');process.exit(1)}
