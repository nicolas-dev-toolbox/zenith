// node tools/compagnies.js : une compagnie, un nom. Les noms choisis à la main (data.js, catalogue.json) remplacent ceux de la liste générale (airlines.js), lue aussi par les notifications.
const vm=require('vm'),fs=require('fs'),R=__dirname+'/../',w={window:{}};vm.createContext(w);for(const f of['airlines','data'])vm.runInContext(fs.readFileSync(R+'app/'+f+'.js','utf8'),w);
const A=vm.runInContext('AIRLINES',w),D=Object.assign({},vm.runInContext('CIE',w),JSON.parse(fs.readFileSync(R+'../catalogue.json','utf8')).cie),L=Object.keys(D).filter(k=>A[k]!==D[k][0]);
if(process.argv[2]==='--ecart'){console.log(L.length+' nom(s) différent(s) '+L.join(' '));process.exit(L.length?1:0)}
L.forEach(k=>A[k]=D[k][0]);const s=fs.readFileSync(R+'app/airlines.js','utf8'),i=s.indexOf('{'),j=s.lastIndexOf('}')+1;fs.writeFileSync(R+'app/airlines.js',s.slice(0,i)+JSON.stringify(A)+s.slice(j));console.log(L.length+' nom(s) alignés');
