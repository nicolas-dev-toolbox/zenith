"""python3 tools/credits.py : contrôle les fichiers publiés (empreintes, licences) et refait CREDITS.md à partir de catalogue.json. À lancer après node test/catalogue.js --sha."""
import json,os,re,hashlib,sys
D=os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));C=json.load(open(D+'/catalogue.json',encoding='utf8'))
CLES={'v','date','types','liv','fleet','spec','cie','esp','files','credits','styles'};assert set(C)<=CLES,set(C)-CLES
LIBRE=re.compile(r'GPL|NASA|CC0|CC BY(-SA)? |MIT|domaine public',re.I);mal=[x['name'] for x in C['credits'] if not LIBRE.search(x['license'])];assert not mal,('licence',mal)
for f,o in C['files'].items():assert hashlib.sha256(open(D+'/'+f,'rb').read()).hexdigest()==o['sha'],f
seuls=[os.path.relpath(a+'/'+f,D) for k in('x3d','modeles','vignettes','espace') for a,_,L in os.walk(D+'/'+k) for f in L if not f.endswith('.md')]
seuls=[f for f in seuls if f not in C['files']]
if seuls:print('absents du catalogue, à ajouter ou à retirer :',*seuls[:20]);sys.exit(1)
o=['# Credits','','Each model or livery keeps the licence of its source. Thumbnails, shadows and renders are made from these models, under the same licence.','','| Model or livery | Author | Licence | Source |','|---|---|---|---|']
p=lambda s:str(s).replace('|','/')
for x in sorted(C['credits'],key=lambda x:x['name'].lower()):o.append('| %s | %s | %s | %s |'%(p(x['name']),p(x['author']),p(x['license']),x['url']))
o+=['','## By file','','| File | Licence | Author |','|---|---|---|']
F={}
for x in C['credits']:
    for f in x.get('files',[]):F[f]=x
for f in sorted(F):o.append('| `%s` | %s | %s |'%(f,p(F[f]['license']),p(F[f]['author'])))
open(D+'/CREDITS.md','w',encoding='utf8').write('\n'.join(o)+'\n');print(len(C['files']),'fichiers,',len(C['credits']),'crédits')
