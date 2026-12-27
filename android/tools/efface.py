"""efface.py f.glb i… : remplace des images de décalque par une teinte unie opaque"""
import json,struct,io,sys
from PIL import Image
f=sys.argv[1];ix=set(map(int,sys.argv[2:]));b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
parts=[bytes(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]) for v in J['bufferViews']]
for i in ix:
    k=J['images'][i]['bufferView'];I=Image.open(io.BytesIO(parts[k]));o=io.BytesIO();Image.new('RGBA',(4,4),(211,212,209,255)).save(o,I.format,**({'lossless':True} if I.format=='WEBP' else {}));parts[k]=o.getvalue()
out=b''
for v,p in zip(J['bufferViews'],parts):v['byteOffset']=len(out);v['byteLength']=len(p);out+=p+b'\0'*(-len(p)%4)
J['buffers'][0]['byteLength']=len(out);j=json.dumps(J,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4)
open(f,'wb').write(struct.pack('<4sII',b'glTF',2,20+len(j)+8+len(out))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(out),b'BIN\0')+out)
