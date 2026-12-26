#!/usr/bin/env python3
"""Fusées et satellites reconstitués d'après leurs dimensions et leur architecture publiques, sans modèle existant.
   python3 tools/orbite.py <dossier x3d> [noms...]   -> <dossier>/<nom>.glb ; mètres, axe long = z, moteur vers -z (fusées).
   Matières : textures calculées ici (couverture dorée froissée, cellules solaires, peinture à panneaux...), noms en « e: » : plane.js garde alors leur métal et leur relief."""
import sys,json,struct,io,math
import numpy as np
from PIL import Image
TX={}
N=256
def rng(s): return np.random.default_rng(s)
def bruit(s,k=4):
    r=rng(s);o=np.zeros((N,N))
    for i in range(k):
        f=2**(i+2);g=r.random((f,f));im=Image.fromarray((np.tile(g,(3,3))*255).astype('uint8')).resize((N*3,N*3),3);o+=np.asarray(im)[N:2*N,N:2*N]/255/2**i
    return (o-o.min())/(o.max()-o.min())
def froisse(s,n=70):
    r=rng(s);p=r.random((n,2))*N;g=r.normal(0,1,(n,2));Y,X=np.mgrid[:N,:N];D=[];H=[]
    for (x,y),(a,b) in zip(p,g):
        dx=(X-x+N/2)%N-N/2;dy=(Y-y+N/2)%N-N/2;D.append(dx*dx+dy*dy);H.append(dx*a+dy*b)
    i=np.argmin(D,0);return np.take_along_axis(np.array(H),i[None],0)[0]*.05,g[i]
def nor(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;n=np.stack([-dx,dy,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return ((n*.5+.5)*255).astype('uint8')
def col(c,v): return np.clip(np.array(c)[None,None]*v[...,None]*255,0,255).astype('uint8')
def mli(c,s,k=1.):
    h,g=froisse(s);v=np.clip(.86+.22*k*g[...,0]*.6+.16*k*g[...,1]*.6,.35,1.5)*(.9+.2*bruit(s+1));return col(c,v),np.stack([np.clip(128+g[...,0]*26,0,255),np.clip(128+g[...,1]*26,0,255),np.full((N,N),235)],-1).astype('uint8')
def peint(c,s,lignes=2,sale=.12):
    v=1-sale*bruit(s);h=np.zeros((N,N));e=N//lignes
    for i in range(lignes):
        v[i*e:i*e+2]*=.72;h[i*e:i*e+2]=-1
        v[:,i*e:i*e+2]*=.82;h[:,i*e:i*e+2]=-1
        for x in range(6,N,16): v[i*e+6:i*e+8,x:x+2]*=.8
    return col(c,v),nor(h,.8)
def cell(c,s,n=8):
    v=.9+.2*rng(s).random((n,n)).repeat(N//n,0).repeat(N//n,1);a=col(c,v).astype(float);e=N//n
    for i in range(n):
        a[i*e:i*e+1]=a[:,i*e:i*e+1]=[150,155,165];a[i*e+e//3,:]=a[i*e+e//3,:]*.6+60;a[i*e+2*e//3,:]=a[i*e+2*e//3,:]*.6+60
    return a.astype('uint8'),None
def iso(c,s):
    Y,X=np.mgrid[:N,:N]/N;q=8;l=np.zeros((N,N))
    for a,b in((1,0),(1,1),(1,-1),(0,1)): t=((X*a+Y*b)*q)%1;l=np.maximum(l,np.clip(1-np.minimum(t,1-t)*9,0,1))
    return col(c,.82+.3*l-.1*bruit(s)),nor(l,1.2)
def acier(c,s):
    v=.9+.12*rng(s).random((N,1)).repeat(N,1);v[::64]*=.6;v[1::64]*=.8;v=v*(.93+.1*bruit(s));h=np.zeros((N,N));h[::64]=-1;return col(c,v),nor(h,.7)
def mousse(c,s): b=bruit(s,6);return col(c,.8+.3*b),nor(b,5.)
def sar(c,s,n=16):
    v=np.ones((N,N));e=N//n
    for i in range(n):
        v[i*e:i*e+1]*=.7
        for j in range(n): v[i*e+e//2-1:i*e+e//2+1,j*e+3:j*e+e-3]*=.55
    v[:2]*=.5;v[:,:2]*=.5;return col(c,v),None
# nom : (image, relief), métal, rugosité, taille en m d'une image
MAT={'or':(mli((.86,.6,.2),1),.75,.32,1.2),'cuivre':(mli((.62,.36,.16),5),.7,.38,1.2),'argent':(mli((.8,.81,.84),2),.8,.3,1.2),'noir':(mli((.1,.1,.115),3,.7),.2,.5,1.2),
 'blanc':(peint((.93,.93,.91),4),.02,.5,2.),'gris':(peint((.66,.69,.66),6,2,.2),.08,.55,1.6),'vert':(peint((.45,.52,.42),7,2,.22),.08,.6,1.4),'creme':(peint((.88,.83,.7),8,2,.16),.02,.65,1.6),
 'orange':(mousse((.82,.47,.17),9),0,.9,1.4),'acier':(acier((.78,.79,.8),10),.85,.28,1.6),'iso':(iso((.5,.66,.6),11),.45,.42,1.4),'alu':(iso((.76,.77,.76),12),.6,.4,1.6),
 'cell':(cell((.07,.11,.3),13),.35,.25,.8),'vio':(cell((.13,.1,.27),14,6),.35,.28,.6),'sar':(sar((.86,.85,.8),15),.05,.6,1.6),'puce':(sar((.42,.43,.45),16,8),.3,.45,1.5),
 'metal':((None,None),.75,.38,1,(.42,.42,.44)),'tuy':((None,None),.8,.42,1,(.23,.22,.23)),'sombre':((None,None),.2,.6,1,(.03,.03,.035)),'lentille':((None,None),.6,.08,1,(.05,.07,.16)),'rouge':((None,None),.05,.5,1,(.6,.08,.05)),'brique':((None,None),.1,.6,1,(.55,.3,.18))}
class G:
    def __init__(s): s.P={};s.T=[np.eye(4)]
    def put(s,m,V,Nn,U,F):
        T=s.T[-1];V=np.asarray(V,float)@T[:3,:3].T+T[:3,3];Nn=np.asarray(Nn,float)@T[:3,:3].T;F=np.asarray(F,int)
        c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);k=(c*Nn[F].mean(1)).sum(1)<0;F[k]=F[k][:,[0,2,1]];F=F[np.linalg.norm(c,axis=1)>1e-10]
        s.P.setdefault(m,[]).append((V,Nn,np.asarray(U,float)/MAT[m][3],F))
    def at(s,p=(0,0,0),r=(0,0,0)):
        g=s
        class C:
            def __enter__(c):
                x,y,z=[math.radians(a) for a in r];X=np.array([[1,0,0],[0,math.cos(x),-math.sin(x)],[0,math.sin(x),math.cos(x)]]);Y=np.array([[math.cos(y),0,math.sin(y)],[0,1,0],[-math.sin(y),0,math.cos(y)]]);Z=np.array([[math.cos(z),-math.sin(z),0],[math.sin(z),math.cos(z),0],[0,0,1]])
                M=np.eye(4);M[:3,:3]=Z@Y@X;M[:3,3]=p;g.T.append(g.T[-1]@M)
            def __exit__(c,*a): g.T.pop()
        return C()
    def tour(s,m,prof,n=56,lisse=False,ang=(0,360)):
        """solide de révolution autour de z ; prof = [(z, rayon)...]"""
        p=np.array(prof,float);a=np.radians(np.linspace(*ang,n+1));c,q=np.cos(a),np.sin(a);R=max(p[:,1].max(),.05);arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
        d=np.diff(p,axis=0);sn=np.stack([-d[:,1],d[:,0]],1);sn/=np.linalg.norm(sn,axis=1,keepdims=True)+1e-12   # (nz, nr)
        def bague(z,r,nz,nr,v): return np.stack([r*c,r*q,np.full(n+1,z)],1),np.stack([nr*c,nr*q,np.full(n+1,nz)],1),np.stack([a*R,np.full(n+1,v)],1)
        for i in range(len(d)):
            n0=n1=sn[i]
            if lisse:
                if i: n0=sn[i-1]+sn[i]
                if i<len(d)-1: n1=sn[i+1]+sn[i]
                n0=n0/np.linalg.norm(n0);n1=n1/np.linalg.norm(n1)
            A=bague(*p[i],*n0,arc[i]);B=bague(*p[i+1],*n1,arc[i+1]);k=np.arange(n);F=np.r_[np.c_[k,k+1,k+n+1],np.c_[k+1,k+n+2,k+n+1]]
            s.put(m,np.r_[A[0],B[0]],np.r_[A[1],B[1]],np.r_[A[2],B[2]],F)
    def cyl(s,m,r,z0,z1,n=56,bouts=True):
        s.tour(m,([(z0,0)] if bouts else [])+[(z0,r),(z1,r)]+([(z1,0)] if bouts else []),n)
    def dome(s,m,r,z,h,n=56): s.tour(m,[(z+h*math.sin(t),r*math.cos(t)) for t in np.linspace(0,math.pi/2,9)][::1 if h>0 else -1],n,True)
    def sph(s,m,r,p=(0,0,0),n=32):
        with s.at(p): s.tour(m,[(-r*math.cos(t),r*math.sin(t)) for t in np.linspace(0,math.pi,17)],n,True)
    def tore(s,m,R,r,z,n=64):
        for d in (0,1): s.tour(m,[(z-r*math.cos(t),R+r*math.sin(t)) for t in np.linspace(d*math.pi,(d+1)*math.pi,11)],n,True)
    def box(s,m,d,p=(0,0,0)):
        d=np.array(d,float)/2
        for ax in range(3):
            u,v=[i for i in range(3) if i!=ax]
            for sg in(-1,1):
                V=np.zeros((4,3));V[:,ax]=sg*d[ax];V[:,u]=[-d[u],d[u],d[u],-d[u]];V[:,v]=[-d[v],-d[v],d[v],d[v]];q=np.zeros((4,3));q[:,ax]=sg;s.put(m,V+p,q,np.stack([V[:,u]+d[u],V[:,v]+d[v]],1),[[0,1,2],[0,2,3]])
    def tube(s,m,a,b,r,n=10):
        a,b=np.array(a,float),np.array(b,float);w=b-a;L=np.linalg.norm(w);w/=L;u=np.cross(w,[0,0,1] if abs(w[2])<.9 else [1,0,0]);u/=np.linalg.norm(u);v=np.cross(w,u);M=np.eye(4);M[:3,:3]=np.c_[u,v,w];M[:3,3]=a;s.T.append(s.T[-1]@M);s.cyl(m,r,0,L,n);s.T.pop()
    def tuyere(s,p,rc,re,L,m='tuy',r=(0,0,0)):
        """chambre, col et cloche, ouverte vers -z ; intérieur sombre"""
        with s.at(p,r):
            s.tour('metal',[(rc*2.2,0),(rc*2.2,rc*.8),(rc*1.9,rc),(rc*.7,rc),(0,rc*.45)],28);b=[(-L*t,rc*.45+(re-rc*.45)*(t**.6)) for t in np.linspace(0,1,14)]
            s.tour(m,b,36,True);s.tour('sombre',[(z,x*.965) for z,x in b][::-1],36,True);s.tour('metal',[(-L*.985,re*1.02),(-L*1.005,re*1.02)],36);
            for t in(.35,.6,.8): z=-L*t;x=rc*.45+(re-rc*.45)*t**.6;s.tour('metal',[(z-.02*re,x*1.02),(z+.02*re,x*1.02)],36)
    def treillis(s,m,r0,z0,r1,z1,n,t):
        for i in range(n):
            a,b,c=[2*math.pi*(i+k)/n for k in(0,.5,1)];s.tube(m,(r0*math.cos(a),r0*math.sin(a),z0),(r1*math.cos(b),r1*math.sin(b),z1),t);s.tube(m,(r1*math.cos(b),r1*math.sin(b),z1),(r0*math.cos(c),r0*math.sin(c),z0),t)
    def pann(s,p,w,h,m='cell',n=1,dos='blanc',e=.04,axe='x'):
        """panneau solaire dans le plan xy, face vers +z, n volets le long de x (ou y)"""
        with s.at(p):
            for i in range(n):
                W,H=(w/n,h) if axe=='x' else (w,h/n);c=((i-(n-1)/2)*W,0) if axe=='x' else (0,(i-(n-1)/2)*H)
                s.box(dos,(W*.97,H*.97,e),(c[0],c[1],0));s.box(m,(W*.94,H*.95,.012),(c[0],c[1],e/2+.004));s.box('metal',(W*.97,.03,e+.01),(c[0],c[1],0)) if axe=='x' else s.box('metal',(.03,H*.97,e+.01),(c[0],c[1],0))
    def para(s,m,R,f,p=(0,0,0),r=(0,0,0),pied=True):
        with s.at(p,r):
            q=[(x*x/(4*f),x) for x in np.linspace(0,R,12)];s.tour(m,q,40,True);s.tour(m,[(z-.03,x) for z,x in q][::-1],40,True);h=f*.95
            if pied:
                for i in range(3): a=i*2.094;s.tube('metal',(R*.8*math.cos(a),R*.8*math.sin(a),(R*.8)**2/4/f),(0,0,h),.012)
                s.cyl('blanc',R*.09,h-.06,h+.08,16)
    def ecrit(s,f):
        pr=[];mats=[];tex=[];img=[];acc=[];bv=[];b=bytearray()
        def ad(x,t=None):
            while len(b)%4: b.append(0)
            bv.append(dict(buffer=0,byteOffset=len(b),byteLength=len(x),**({'target':t} if t else {})));b.extend(x);return len(bv)-1
        def image(a,q):
            o=io.BytesIO();Image.fromarray(a).save(o,'JPEG',quality=q,subsampling=0);img.append(dict(bufferView=ad(o.getvalue()),mimeType='image/jpeg'));tex.append(dict(source=len(img)-1,sampler=0));return len(tex)-1
        tot=np.concatenate([p[0] for L in s.P.values() for p in L]);c=(tot.min(0)+tot.max(0))/2
        for m,L in s.P.items():
            D=MAT[m];V=np.concatenate([p[0] for p in L])-c;Q=np.concatenate([p[1] for p in L]);Q/=np.linalg.norm(Q,axis=1,keepdims=True)+1e-12;U=np.concatenate([p[2] for p in L]);o=np.cumsum([0]+[len(p[0]) for p in L]);F=np.concatenate([p[3]+k for p,k in zip(L,o)])
            pb=dict(metallicFactor=D[1],roughnessFactor=D[2]);mt=dict(name='e:'+m,pbrMetallicRoughness=pb,doubleSided=True)
            if D[0][0] is not None: pb['baseColorTexture']=dict(index=image(D[0][0],82))
            else: pb['baseColorFactor']=[*D[4],1]
            if D[0][1] is not None: mt['normalTexture']=dict(index=image(D[0][1],78),scale=1)
            mats.append(mt);at={}
            for k,x,t in(('POSITION',V,'VEC3'),('NORMAL',Q,'VEC3'),('TEXCOORD_0',U,'VEC2')):
                x=x.astype('<f4');a=dict(bufferView=ad(x.tobytes(),34962),componentType=5126,count=len(x),type=t)
                if k=='POSITION': a.update(min=x.min(0).tolist(),max=x.max(0).tolist())
                acc.append(a);at[k]=len(acc)-1
            big=len(V)>65535;acc.append(dict(bufferView=ad(F.astype('<u4' if big else '<u2').tobytes(),34963),componentType=5125 if big else 5123,count=F.size,type='SCALAR'));pr.append((m,dict(attributes=at,indices=len(acc)-1,material=len(mats)-1)))
        while len(b)%4: b.append(0)
        J=dict(asset=dict(version='2.0',generator='Zenith orbite.py'),scene=0,scenes=[dict(nodes=list(range(len(pr))))],nodes=[dict(mesh=i,name=m) for i,(m,_) in enumerate(pr)],meshes=[dict(name=m,primitives=[p]) for m,p in pr],materials=mats,textures=tex,images=img,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9987)],accessors=acc,bufferViews=bv,buffers=[dict(byteLength=len(b))])
        for k in('textures','images'):
            if not J[k]: del J[k]
        j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(f,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(b),len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+b);d=tot.max(0)-tot.min(0);print(f.split('/')[-1],[round(float(x),1) for x in d],len(b)//1024,'ko')
# ── aides ──
def rond(n,r,d=0): return [(r*math.cos(2*math.pi*(i+d)/n),r*math.sin(2*math.pi*(i+d)/n)) for i in range(n)]
def anneau(g,m,r,z,h=.12,e=.04): g.tour(m,[(z-h/2,r),(z-h/2,r+e),(z+h/2,r+e),(z+h/2,r)])
def goulotte(g,m,r,z0,z1,a,w=.18,e=.1):
    with g.at((0,0,0),(0,0,a)): g.box(m,(e,w,z1-z0),(r+e/2-.01,0,(z0+z1)/2))
def baie(g,r,z,n=8,d=0,s=.45,m=('or','noir','blanc','metal')):
    for i,(x,y) in enumerate(rond(n,r,d)):
        with g.at((x,y,z),(0,0,360*(i+d)/n)): g.box(m[i%len(m)],(s*.5,s*(.7+.3*(i%3==0)),s*(.6+.4*(i%2))))
def lm(g,r,L,creux,re,LT,rv=.0,peau='blanc',jupe=.9):
    """deuxième étage chinois : réservoirs, jupe, tuyère fixe et quatre verniers"""
    g.cyl(peau,r,0,L,64,False);g.dome('alu',r*.97,L-.45,.4);g.tour('metal',[(L-.1,r*.9),(L,r*.9),(L,r)]);baie(g,r*.62,L-.02,7);g.tour('metal',[(0,r),(0,r*.93),(jupe,r*.93)]);g.dome('alu',r*.93,jupe,-.5)
    for z in(jupe,L*.45,L*.52,L-.5): anneau(g,'metal',r,z,.08,.025)
    goulotte(g,peau,r,.3,L-.4,20);goulotte(g,peau,r,.3,L-.4,200);g.tuyere((0,0,-.05),.28,re,LT)
    for x,y in rond(4,r*.72,.5): g.tuyere((x,y,.05),.1,.2,.55);
# ── étages de fusée ──
def zenit(g):
    r=1.95;g.cyl('gris',r,0,8.6,72,False);g.tour('gris',[(8.6,r),(9.1,r*.98)]);g.dome('alu',r*.93,8.45,.55);g.tour('metal',[(9.1,r*.98),(9.1,r*.86),(8.5,r*.86)]);baie(g,r*.74,8.95,10,0,.5,('blanc','metal','noir','vert'))
    for z in(.12,1.7,2.2,5.1,5.6,8.5): anneau(g,'metal',r,z,.1,.03)
    for i in range(36):
        with g.at((0,0,0),(0,0,i*10)): g.box('gris',(.05,.05,1.35),(r+.015,0,.9))
    for a in(35,215): goulotte(g,'gris',r,.3,8.3,a,.32,.16)
    g.tour('metal',[(0,r),(0,r*.9),(1.6,r*.9)]);g.dome('alu',r*.9,1.6,-.9);g.tore('metal',1.25,.16,.55);g.tuyere((0,0,.35),.34,.98,2.25)
    for x,y in rond(4,1.62,.5): g.tuyere((x,y,.2),.12,.24,.62);g.tube('metal',(x,y,.45),(x*.5,y*.5,.9),.05)
def cosmos3m(g):
    r=1.2;g.cyl('gris',r,0,4.7,64,False);g.tour('gris',[(4.7,r),(5.1,r*.9)]);g.tour('metal',[(5.1,r*.9),(5.1,r*.7),(4.9,r*.6)]);g.dome('alu',r*.8,4.75,.4);baie(g,.72,5.05,6,0,.36)
    for z in(.1,1.1,2.9,4.65): anneau(g,'metal',r,z,.08,.025)
    # deux longs réservoirs latéraux du système de poussée faible : sa signature
    for sg in(-1,1):
        with g.at((sg*(r+.2),0,0)): g.cyl('blanc',.24,.7,4.0,28,False);g.dome('blanc',.24,4.0,.24,28);g.dome('blanc',.24,.7,-.24,28);[g.box('metal',(.3,.5,.06),(-sg*.12,0,z)) for z in(1.3,3.4)];g.tuyere((0,0,.4),.07,.13,.3)
    goulotte(g,'gris',r,.3,4.5,90,.2,.1);g.tour('metal',[(0,r),(0,r*.9),(.9,r*.9)]);g.dome('alu',r*.9,.95,-.5);g.tuyere((0,0,.25),.22,.72,1.45)
    for x,y in rond(4,.95,.5): g.tuyere((x,y,.1),.06,.12,.3)
def tsyklon3(g):
    r=1.1;g.tore('alu',.72,.42,.75);g.tour('vert',[(.2,r),(1.25,r*1.04),(1.3,r*1.04)]);g.tour('metal',[(1.3,r*1.04),(1.3,.55),(1.5,.5)]);g.tour('gris',[(1.3,.98),(1.75,.8),(1.75,.68),(1.35,.68)]);baie(g,.86,1.45,9,0,.34,('vert','metal','or','blanc'))
    for z in(.22,.7,1.25): anneau(g,'metal',r*1.02,z,.07,.03)
    for i,(x,y) in enumerate(rond(4,1.16)): g.sph('or' if i%2 else 'metal',.2,(x,y,.35),20)
    g.tuyere((0,0,.45),.2,.52,1.15)
    for x,y in rond(4,.85,.5): g.tuyere((x,y,.2),.06,.11,.3)
def vostok(g):
    r=1.28;g.cyl('vert',r,.55,2.1,64,False);g.tour('vert',[(2.1,r),(2.35,r*.93)]);g.treillis('metal',r*.95,2.1,r*.72,2.85,12,.028);g.tour('metal',[(2.8,r*.7),(2.8,r*.76),(2.88,r*.76),(2.88,r*.7)]);g.dome('alu',r*.92,2.1,.42);g.tore('alu',.78,.42,.62);g.sph('metal',.24,(.8,.3,2.6));g.sph('metal',.24,(-.8,-.3,2.6))
    for z in(.6,1.3,2.08): anneau(g,'metal',r,z,.08,.03)
    for a in(0,90,180,270): goulotte(g,'vert',r,.7,2.0,a+20,.2,.09)
    g.tuyere((0,0,.35),.2,.5,1.0)
    for x,y in rond(4,1.02): g.tuyere((x,y,.35),.06,.12,.3)
def soyouz(g):
    r=1.33;g.cyl('gris',r,.0,5.4,64,False);g.tour('orange',[(1.35,r+.004),(2.9,r+.004)]);g.tour('metal',[(5.4,r),(5.4,r*.88),(4.9,r*.86)]);g.dome('alu',r*.88,4.7,.6);baie(g,r*.68,5.2,8)
    for z in(.06,1.3,2.95,4.4,5.3): anneau(g,'metal',r,z,.09,.03)
    for i in range(24):
        with g.at((0,0,0),(0,0,i*15)): g.box('gris',(.04,.05,1.1),(r+.01,0,.7))
    goulotte(g,'blanc',r,.3,5.2,40,.26,.12);goulotte(g,'blanc',r,.3,5.2,220,.26,.12);g.tour('metal',[(0,r),(0,r*.92),(1,r*.92)]);g.dome('alu',r*.92,1.0,-.45)
    for x,y in rond(4,.55,.5): g.tuyere((x,y,.35),.17,.42,1.15)
    for x,y in rond(4,1.12): g.tuyere((x,y,.15),.07,.14,.36)
def molnia(g):
    g.sph('blanc',.82,(0,0,2.1),44);g.tore('alu',.62,.4,.85);g.tour('metal',[(1.25,1.0),(1.35,1.06),(1.45,1.0)]);g.treillis('metal',1.05,1.35,.98,2.95,8,.03);g.tour('metal',[(2.9,.92),(2.9,1.02),(3.02,1.02),(3.02,.92)]);g.treillis('metal',1.05,1.3,1.15,.35,8,.03);anneau(g,'metal',1.1,.35,.1,.06)
    baie(g,1.12,1.4,6,0,.36,('vert','blanc','or'));[g.sph('metal',.2,(x,y,.55),20) for x,y in rond(4,1.02,.5)];g.tuyere((0,0,.55),.18,.5,1.15);[g.tuyere((x,y,.35),.05,.1,.25) for x,y in rond(2,.98)]
def blocdm(g):
    g.sph('blanc',1.25,(0,0,3.65),52);g.tore('blanc',.98,.5,1.5);g.tour('gris',[(2.2,1.85),(3.0,1.85)]);g.tour('metal',[(2.2,1.85),(2.2,1.3)]);g.tour('metal',[(3.0,1.85),(3.0,1.3)]);g.treillis('metal',1.6,3.0,1.35,4.85,12,.04);g.tour('gris',[(4.8,1.3),(4.8,1.42),(5.2,1.42),(5.2,1.3)]);g.tore('metal',1.12,.24,4.9);g.treillis('metal',1.6,2.2,1.25,.9,10,.035);anneau(g,'metal',1.2,.85,.1,.1)
    for i,(x,y) in enumerate(rond(8,1.62,.5)): g.sph('or' if i%2 else 'metal',.24,(x,y,1.95),20)
    g.tuyere((0,0,.75),.28,.75,1.75);
    for sg in(-1,1): g.box('or',(.5,.7,.6),(sg*1.5,0,1.1));g.tuyere((sg*1.5,0,.75),.07,.15,.35)
def ariane4(g):
    r=1.3;g.cyl('creme',r,0,8.3,64,False);g.dome('alu',r,8.3,.55);g.tour('blanc',[(8.3,r),(9.0,r)]);g.tour('metal',[(9.0,r),(9.0,r*.9),(8.5,r*.9)]);baie(g,r*.72,8.95,9,0,.4)
    for z in(.1,2.0,2.35,8.28): anneau(g,'metal',r,z,.1,.03)
    goulotte(g,'blanc',r,.2,8.6,60,.22,.12);goulotte(g,'blanc',r,.2,8.6,150,.14,.1);g.dome('alu',r*.94,.55,-.75);g.tour('metal',[(0,r),(0,r*.94),(.5,r*.94)]);g.tour('metal',[(-.05,.5),(-.75,.22)]);g.treillis('metal',.75,.05,.2,-.6,6,.025);[g.sph('noir',.2,(x,y,-.05),20) for x,y in rond(4,.95,.3)];g.tuyere((0,0,-.65),.2,.5,1.45)
def ariane5(g):
    R=2.7;g.tour('blanc',[(1.9,R),(3.2,R)]);g.tour('metal',[(1.9,R),(1.9,R*.95),(3.2,R*.95),(3.2,R)]);g.tour('noir',[(3.0,R*.95),(1.75,1.25)]);[anneau(g,'metal',R,z,.09,.04) for z in(1.95,2.55,3.15)]
    for i,(x,y) in enumerate(rond(4,.95,.5)): g.sph('alu',.71,(x,y,2.05),36);g.cyl  # quatre réservoirs
    g.sph('noir',.42,(1.55,.0,2.0),24);g.sph('noir',.42,(-1.55,0,2.0),24)
    for i,(x,y) in enumerate(rond(14,R*.86)):
        with g.at((x,y,2.75),(0,0,360*i/14)): g.box(('or','blanc','noir','metal','argent')[i%5],(.4,.62,.55))
    g.treillis('metal',1.3,1.9,1.32,3.35,8,.05);g.tour('blanc',[(3.3,1.25),(3.3,1.36),(3.55,1.36),(3.55,1.25)]);g.tuyere((0,0,1.55),.2,.66,1.55)
def h2a(g):
    r=2.0;g.cyl('orange',r,3.4,7.6,72,False);g.dome('orange',r,7.6,.8);g.dome('orange',r,3.4,-.7);g.tour('blanc',[(7.6,r+.01),(8.3,r+.01)]);g.tour('metal',[(8.3,r+.01),(8.3,r*.9),(7.8,r*.9)]);g.tour('metal',[(3.2,r+.03),(3.5,r+.03)])
    g.treillis('blanc',r*.97,3.35,1.5,2.15,14,.05);g.sph('creme',1.0,(0,0,1.75),1) if 0 else None
    with g.at((0,0,1.45)): g.tour('creme',[(-.75*math.cos(t),1.55*math.sin(t)) for t in np.linspace(0,math.pi,19)],56,True)
    anneau(g,'metal',1.5,1.95,.14,.08);baie(g,1.45,2.65,8,.5,.42);[g.sph('noir',.3,(x,y,.75),24) for x,y in rond(4,1.25,.5)];g.treillis('metal',.95,.85,.3,.25,6,.03);g.tuyere((0,0,.1),.26,.86,1.6);goulotte(g,'blanc',r,3.5,8.0,70,.2,.12)
def deltak(g):
    r=.86;g.cyl('iso',r,1.1,3.6,56,False);g.dome('iso',r,3.6,.6);g.dome('iso',r,1.1,-.5);anneau(g,'metal',r,2.35,.1,.03);R=1.22;g.tour('blanc',[(3.3,R),(3.75,R)]);g.tour('metal',[(3.3,R),(3.3,R*.93),(3.75,R*.93),(3.75,R)]);g.treillis('metal',R*.95,3.3,r,2.4,12,.028);g.tour('metal',[(3.75,R),(4.3,.62),(4.55,.62),(4.55,.55),(4.3,.55)]);baie(g,1.02,3.95,7,0,.34,('or','noir','blanc','argent'))
    [g.sph('metal',.27,(x,y,.85),24) for x,y in rond(4,.72,.25)];[g.box('blanc',(.18,.18,.5),(x,y,1.1)) for x,y in rond(4,.98)];g.tuyere((0,0,.45),.2,.72,1.5)
def centaure(g,n=2,L=7.0):
    r=1.525;g.cyl('acier',r,.6,L,72,False);g.dome('acier',r,L,.75);g.dome('acier',r,.6,-.95);g.tour('blanc',[(L-.05,r+.01),(L+.75,r+.01)]);g.tour('metal',[(L+.75,r+.01),(L+.75,r*.86),(L+.2,r*.86)]);baie(g,r*.7,L+.72,10,0,.48);goulotte(g,'blanc',r,.8,L,45,.3,.14);goulotte(g,'metal',r,.8,L,225,.16,.1);g.tour('metal',[(.45,r),(.6,r+.03),(.75,r)])
    [g.sph('or',.32,(x,y,-.05),24) for x,y in rond(4 if n==2 else 3,1.1,.5)];P=[(.62,0),(-.62,0)] if n==2 else [(0,0)]
    for x,y in P: g.tuyere((x,y,-.75),.2,.55 if n==2 else .72,1.15 if n==2 else 1.7);g.tour
    g.box('metal',(1.7 if n==2 else .7,.25,.2),(0,0,-.45))
def centaure3(g): centaure(g,1,10.1)
def titan4(g):
    r=1.525;g.cyl('alu',r,0,6.9,72,False);g.tour('blanc',[(6.9,r),(7.5,r)]);g.dome('alu',r*.95,6.8,.55);g.tour('metal',[(7.5,r),(7.5,r*.9),(7.0,r*.9)]);baie(g,r*.7,7.4,8);[anneau(g,'metal',r,z,.1,.03) for z in(.08,1.2,3.4,3.9,6.85)]
    for a in(30,210): goulotte(g,'blanc',r,.2,6.8,a,.28,.15)
    g.tour('metal',[(0,r),(0,r*.93),(1.0,r*.93)]);g.dome('alu',r*.93,1.1,-.6);g.tuyere((0,0,.1),.3,.85,2.1);g.tuyere((1.15,0,.1),.08,.17,.5)
def cz2c(g): lm(g,1.675,5.9,.9,.8,1.75)
def cz2d(g): lm(g,1.675,8.9,.9,.85,1.9)
def cz4b(g):
    r=1.45;g.cyl('blanc',r,.4,3.3,64,False);g.dome('alu',r*.97,3.0,.5);g.dome('alu',r,.4,-.55);g.tour('metal',[(3.3,r),(3.3,r*.9),(3.0,r*.9)]);baie(g,r*.68,3.3,8);[anneau(g,'metal',r,z,.09,.03) for z in(.45,1.6,3.2)];goulotte(g,'blanc',r,.6,3.1,30);[g.sph('metal',.25,(x,y,.05),22) for x,y in rond(6,1.12,.25)];[g.tuyere((x,0,-.1),.16,.45,1.15) for x in(-.55,.55)];g.box('metal',(1.5,.2,.15),(0,0,.0))
def gslv(g):
    r=1.4;g.cyl('creme',r,3.2,6.0,64,False);g.dome('creme',r,6.0,.6);g.dome('creme',r,3.2,-.6);g.treillis('metal',r*.98,3.15,r*.9,2.1,12,.04);g.cyl('blanc',r*.9,1.0,2.1,60,False);g.dome('blanc',r*.9,2.1,.5);g.dome('blanc',r*.9,1.0,-.5);g.tour('blanc',[(6.0,r+.02),(6.7,r+.02)]);g.tour('metal',[(6.7,r+.02),(6.7,r*.88),(6.2,r*.88)]);baie(g,r*.7,6.65,8);[g.sph('noir',.24,(x,y,.4),20) for x,y in rond(5,.95)];g.treillis('metal',.7,.6,.25,.05,6,.025);g.tuyere((0,0,-.05),.2,.62,1.4);goulotte(g,'blanc',r,3.3,6.2,50)
def falcon9(g):
    r=1.83;g.cyl('blanc',r,0,9.0,72,False);g.tour('noir',[(0,r+.005),(.35,r+.005)]);g.tour('metal',[(9,r),(9,r*.92),(8.7,r*.9)]);g.dome('alu',r*.93,8.3,.55);g.cyl('noir',.8,8.8,9.7,40);g.tour('metal',[(9.7,.8),(9.7,.47)]);goulotte(g,'noir',r,.3,8.9,30,.35,.14);g.tour('metal',[(0,r),(0,r*.95),(.8,r*.95)]);g.dome('noir',r*.95,.9,-.7);g.tuyere((0,0,.0),.3,1.6,3.1,'brique')
# ── satellites ──
def bluebird(g,c,n):
    e=c/n
    for i in range(n):
        for j in range(n):
            x,y=(i-(n-1)/2)*e,(j-(n-1)/2)*e;g.box('metal',(e*.985,e*.985,.05),(x,y,0));g.box('cell',(e*.95,e*.95,.012),(x,y,.03));g.box('puce',(e*.95,e*.95,.012),(x,y,-.03))
    g.box('blanc',(e*1.0,e*1.0,.55),(0,0,.3));g.box('or',(e*.7,e*.7,.35),(0,0,.72));[g.cyl for _ in()];[g.para('blanc',.28,.18,(x,y,-.12),(180,0,0)) for x,y in((e*.3,e*.3),(-e*.3,-e*.3))]
def bluebird1(g): bluebird(g,8.0,8)
def bluebird2(g): bluebird(g,14.9,12)
def ers1(g):
    g.box('or',(2,2,2.6),(0,0,-1.2));g.box('argent',(1.6,2.02,1.2),(0,0,-.5));g.box('noir',(2.3,2.3,1.6),(0,0,.95));g.box('blanc',(2.2,1.2,.05),(0,1.18,.95))
    with g.at((0,-1.75,.7)): g.box('sar',(10,.1,1.0));g.box('metal',(10.05,.14,.06),(0,0,.5));g.box('metal',(10.05,.14,.06),(0,0,-.5));g.treillis
    [g.tube('metal',(x,-1.1,.6),(x*2.6,-1.7,.7),.04) for x in(-1,1)]
    for sg in(-1,1):
        with g.at((sg*1.6,-1.0,1.9),(0,0,sg*45)): g.box('sar',(3.6,.08,.3))
    g.para('blanc',.6,.42,(.3,-1.3,1.95),(90,0,0));g.tube('metal',(0,0,-2.5),(0,.4,-3.2),.08);g.pann((0,.4,-9.2),2.4,11.7,'cell',2,'or',axe='y') if 0 else None
    with g.at((0,.4,-3.2),(90,0,0)): g.pann((0,-5.9,0),2.4,11.7,'cell',2,'or',axe='y')
def envisat(g):
    g.box('or',(2.75,2.75,4.2),(0,0,-2.6));g.box('noir',(2.75,2.4,5.6),(0,0,2.3));g.box('argent',(2.8,1.9,2.2),(0,.3,1.0))
    with g.at((-.1,-2.0,1.4)): g.box('sar',(1.3,.12,10.0));[g.box('metal',(1.35,.16,.05),(0,0,z)) for z in(-5,-3,-1,1,3,5)]
    [g.tube('metal',(0,-1.2,z),(0,-1.95,z+.4),.05) for z in(-.8,1.4,3.2)]
    g.para('blanc',.6,.42,(1.7,-.9,4.0),(90,0,0));g.cyl
    for i,(x,z,m) in enumerate(((.7,4.6,'or'),(-.7,4.7,'argent'),(.5,3.0,'blanc'),(-.8,2.2,'or'))): g.box(m,(.9,.9,.9),(x,1.45,z))
    [g.tour for _ in()];
    with g.at((.5,1.9,4.7),(-90,0,0)): g.tour('noir',[(0,.3),(.5,.38),(.5,.33),(0,.26)],24)
    g.box('argent',(1.0,1.0,1.4),(0,-.6,5.6));g.tube('metal',(0,1.2,-4.2),(0,3.4,-5.6),.12)
    with g.at((0,3.4,-5.6),(0,90,0)): g.pann((0,8.0,0),5.0,14.6,'cell',14,'blanc',axe='y')
def meteor(g,L=4.2,r=.72,pw=2.5,ph=3.4,peau='gris'):
    """bus Meteor : deux cylindres et deux grandes ailes solaires fixes sur l'étage du haut"""
    g.cyl(peau,r,0,L*.55,48);g.tour('metal',[(L*.55,r),(L*.6,r*.8)]);g.cyl('vert',r*.8,L*.6,L*.92,48);g.dome('vert',r*.8,L*.92,.28);[anneau(g,'metal',r,z,.07,.03) for z in(.1,L*.28,L*.52)]
    for sg in(-1,1):
        g.tube('metal',(sg*r*.7,0,L*.76),(sg*(r+.55),0,L*.76),.06)
        with g.at((sg*(r+.55+pw/2),0,L*.76),(90,0,0)): g.pann((0,0,0),pw,ph,'vio',3,'blanc');g.tube('metal',(-pw/2,ph*.25,.05),(pw/2,ph*.25,.05),.03);g.tube('metal',(-pw/2,-ph*.25,.05),(pw/2,-ph*.25,.05),.03)
def tselinad(g):
    meteor(g,4.3,.75,2.6,3.6);
    for i,(x,y) in enumerate(rond(6,.95)):
        with g.at((x,y,-.15),(180,0,0)): g.tour('blanc',[(0,.05),(.5,.16),(.5,.13),(0,.03)],16)
    for a in(45,135,225,315): c,q=math.cos(math.radians(a)),math.sin(math.radians(a));g.tube('metal',(c*.7,q*.7,.2),(c*2.4,q*2.4,-.9),.025);[g.tube('metal',(c*k-q*.3,q*k+c*.3,.2-(k-.7)*.65),(c*k+q*.3,q*k-c*.3,.2-(k-.7)*.65),.014) for k in(1.2,1.6,2.0,2.4)]
    g.tube('metal',(0,0,4.2),(0,0,7.6),.03);g.sph('metal',.12,(0,0,7.6),16)
def priroda(g):
    meteor(g,4.8,.75,2.6,3.6,'blanc');[g.cyl('noir',.16,-.5,0,20) for _ in(0,)]
    for x,y in rond(4,.42,.5):
        with g.at((x,y,-.35)): g.cyl('noir',.17,0,.4,20);g.cyl('lentille',.13,-.01,.02,20)
    g.para('blanc',.42,.3,(.95,0,.2),(180,20,0));g.box('or',(.5,.6,.5),(-.9,0,.4))
def foton(g):
    g.cyl('blanc',.75,0,2.2,48);g.box('argent',(1.6,1.6,.5),(0,0,2.45));baie(g,.55,2.95,6,0,.62,('blanc','or','noir','argent'));g.cyl('noir',.28,2.7,3.9,28);g.cyl('blanc',.2,2.7,3.6,24)
    for sg in(-1,1):
        g.tube('metal',(sg*.7,0,1.4),(sg*1.3,0,1.4),.06)
        with g.at((sg*3.6,0,1.4)): g.pann((0,0,0),4.6,2.2,'cell',4,'blanc')
    g.tuyere((0,0,-.05),.08,.2,.4)
def okean3(g):
    g.cyl('gris',.72,0,2.6,48);g.tour('metal',[(2.6,.72),(2.75,.5)]);g.cyl('vert',.52,2.75,3.6,40);g.dome('vert',.52,3.6,.2);[anneau(g,'metal',.72,z,.07,.03) for z in(.1,1.3,2.5)]
    for sg in(-1,1):
        with g.at((sg*1.85,0,2.95),(90,0,0)): g.pann((0,0,0),1.9,2.6,'vio',2,'blanc');g.tube('metal',(-1.3,0,0),(-.9,0,0),.05)
    with g.at((0,-1.15,.2),(35,0,0)): g.box('sar',(11.1,.12,.35));g.box('metal',(11.15,.16,.05),(0,0,.17))
    [g.tube('metal',(x*.4,-.6,.5),(x*2.6,-1.1,.25),.035) for x in(-1,1)];g.para('blanc',.38,.26,(.6,.4,-.15),(180,0,0));g.tube('metal',(0,0,3.8),(0,0,6.6),.025);g.sph('metal',.1,(0,0,6.6),16)
def okeano(g):
    g.cyl('blanc',1.05,0,4.2,56);g.dome('blanc',1.05,4.2,.45);g.tour('metal',[(0,1.05),(-.3,.8),(-.3,0)]);[anneau(g,'metal',1.05,z,.08,.03) for z in(.15,1.5,2.9,4.1)];baie(g,1.2,1.0,8,0,.55,('or','noir','blanc','argent'))
    for sg in(-1,1):
        with g.at((sg*1.2,0,.4),(0,sg*32,0)): g.box('sar',(.35,11.0,.1)) if 0 else g.box('sar',(.1,11.0,.5))
        g.tube('metal',(sg*1.0,0,3.3),(sg*1.9,0,3.3),.08)
        with g.at((sg*4.4,0,3.3),(90,0,0)): g.pann((0,0,0),5.0,2.6,'vio',4,'blanc')
    g.para('blanc',.55,.4,(0,0,-.4),(180,0,0));g.tube('metal',(0,0,4.6),(0,0,7.4),.03)
def auos(g):
    g.cyl('gris',.5,0,1.7,40);g.dome('gris',.5,1.7,.3);g.dome('gris',.5,0,-.3);g.cyl('blanc',.62,.5,.62,40);g.cyl('noir',.35,1.9,2.3,32);baie(g,.4,2.4,6,0,.28)
    for i in range(8):
        with g.at((0,0,.0),(0,0,i*45)):
            with g.at((.55,0,.1),(0,58,0)): g.pann((1.0,0,0),1.7,.48,'vio',2,'blanc')
    for i in range(4):
        with g.at((0,0,0),(0,0,22.5+i*90)): g.tube('metal',(.4,0,1.6),(2.6,0,2.4),.02);g.box('or',(.18,.18,.18),(2.6,0,2.4))
    g.tube('metal',(0,0,2.4),(0,0,5.4),.025);g.sph('metal',.12,(0,0,5.4),16)
def isis1(g):
    p=[(-.53*math.cos(t),.635*math.sin(t)**.8) for t in np.linspace(0,math.pi,9)]
    for i in range(8): g.tour(('vio','vio','vio','vio')[i%4],p[i:i+2],16)
    [g.tour('metal',[(p[i][0]-.012,p[i][1]+.006),(p[i][0]+.012,p[i][1]+.006)],16) for i in range(1,8)];g.cyl('argent',.2,.5,.6,24);g.cyl('argent',.2,-.6,-.5,24)
    for i,(x,y) in enumerate(rond(4,1)): g.tube('metal',(x*.6,y*.6,0),(x*2.3,y*2.3,0),.012);g.sph('metal',.03,(x*.66,y*.66,0),12)
    [g.tube('blanc',(x*.18,y*.18,-.55),(x*.35,y*.35,-.85),.01) for x,y in rond(4,1,.5)];g.tube('metal',(0,0,.6),(0,0,1.2),.012);g.box('or',(.08,.08,.1),(0,0,1.2))
def oao(g,R=1.05):
    g.tour('alu',[(0,0),(0,R),(3.0,R),(3.0,R*.62)],8);[g.box('blanc',(.6,.03,1.1),(0,0,0)) for _ in()]
    for i in range(8):
        with g.at((0,0,0),(0,0,22.5+i*45)): g.box('argent' if i%2 else 'noir',(.03,.62,1.2),(R*.93,0,.8));g.box('or' if i%3 else 'blanc',(.03,.62,1.1),(R*.93,0,2.15))
    g.tour('noir',[(3.0,R*.62),(2.2,R*.58)],32)
    with g.at((0,0,3.0),(0,0,0)): g.tour('alu',[(0,R*.66),(1.0,R*.66)],32,ang=(-90,90));g.tour('noir',[(1.0,R*.65),(0,R*.65)],32,ang=(-90,90))
    for sg in(-1,1):
        with g.at((0,sg*R*.92,1.5),(sg*-34,0,0)):
            for x in(-.68,.68): g.pann((x,sg*1.25,0),1.25,2.3,'vio',2,'blanc',axe='y')
            g.tube('metal',(-1.3,sg*.1,0),(1.3,sg*.1,0),.05)
    g.tube('metal',(.9,0,.2),(1.9,0,-.5),.03);g.sph('metal',.06,(1.9,0,-.5),12);g.cyl('metal',.5,-.15,0,32)
def oao3(g): oao(g);g.cyl('argent',.55,3.0,4.3,36,False);g.tour('noir',[(4.3,.53),(3.0,.53)],36)
def agena(g,z=0):
    r=.76
    with g.at((0,0,z)): g.cyl('alu',r,.8,4.6,48,False);g.dome('alu',r,4.6,.4);g.tour('blanc',[(4.6,r+.01),(5.6,r+.01)]);g.cyl('noir',r*.9,5.4,5.6,40);g.tour('metal',[(.8,r),(.0,r*.95)]);g.dome('metal',r*.93,.7,-.4);[anneau(g,'metal',r,q,.07,.02) for q in(.82,2.7,4.58,5.55)];goulotte(g,'blanc',r,.9,4.6,50,.16,.08);[g.sph('metal',.2,(x,y,.2),20) for x,y in rond(4,.5,.5)];g.tuyere((0,0,.15),.16,.42,1.1)
def sert2(g):
    agena(g);g.cyl('argent',.74,5.6,6.3,40);g.cyl('blanc',.5,6.3,6.7,36)
    for x in(-.32,.32):
        with g.at((x,0,6.72)): g.cyl('metal',.16,0,.12,24);g.cyl('lentille',.13,.1,.13,24)
    for sg in(-1,1):
        with g.at((0,sg*.8,.6),(0,90,0)): g.pann((0,sg*3.0,0),1.5,5.8,'vio',5,'blanc',axe='y')
def seasat(g):
    agena(g);g.box('argent',(1.4,1.4,1.0),(0,0,6.1));g.box('or',(1.2,1.2,2.2),(0,0,7.7));baie(g,.72,7.2,5,0,.5)
    with g.at((1.9,0,6.3),(0,-24,0)): g.box('sar',(.1,10.7,2.16));[g.box('metal',(.16,.05,2.2),(.0,y,0)) for y in np.linspace(-5.35,5.35,9)];g.tube('metal',(-.2,-3,0),(-.2,3,0),.05)
    [g.tube('metal',(.6,y,6.2),(1.75,y*3.5,6.3),.04) for y in(-.5,.5)];g.para('blanc',.5,.36,(0,0,9.0),(180,0,0));g.para('blanc',.4,.3,(-.95,0,8.6),(0,-150,0))
    for i in range(4):
        with g.at((0,0,7.3),(0,0,45+i*90)): g.tube('metal',(.6,0,0),(2.7,0,1.7),.03);g.tube('blanc',(2.7,0,1.7),(2.7,0,-1.0),.035)
    for sg in(-1,1):
        g.tube('metal',(0,sg*.7,1.0),(0,sg*1.5,1.0),.05)
        with g.at((0,sg*3.4,1.0),(0,60,0)): g.pann((0,0,0),1.35,3.7,'vio',3,'blanc',axe='y')
def adeos2(g):
    g.box('or',(4,3.2,3.4),(0,0,1.6));g.box('noir',(3.6,3.0,2.4),(0,0,4.5));g.box('blanc',(2.6,.06,2.0),(0,1.63,1.6));baie(g,1.3,6.0,6,0,.95,('argent','or','blanc'))
    with g.at((0,-.4,6.6),(0,0,0)): g.para('argent',1.05,.8,(0,-.6,1.0),(65,0,0),False);g.cyl('blanc',.35,-.3,.35,32);g.tube('metal',(0,0,.3),(0,-.75,.9),.05)
    for sg in(-1,1): g.tube('metal',(sg*1.9,-1.4,4),(sg*2.6,-3.6,4.3),.04);g.box('sar',(.12,2.6,.25),(sg*2.6,-3.6,4.3))
    g.para('blanc',.55,.4,(-1.4,1.7,5.4),(-90,0,0));g.tube('metal',(2,0,.8),(3.4,0,.8),.08);g.pann((15.2,0,.8),23.6,3.0,'cell',12,'or')
def resursdk(g):
    g.cyl('blanc',1.35,0,2.6,60);g.tour('blanc',[(2.6,1.35),(3.1,1.1),(5.2,1.1)]);g.tour('gris',[(5.2,1.1),(6.0,1.32),(7.3,1.32)]);g.tour('noir',[(7.3,1.26),(6.0,1.05)]);g.cyl('lentille',1.0,6.0,6.06,48);[anneau(g,'metal',r,z,.09,.03) for r,z in((1.35,.1),(1.35,2.5),(1.1,3.2),(1.1,5.1),(1.32,7.2))];g.tuyere((0,0,-.05),.16,.4,.7);[g.sph('or',.25,(x,y,-.1),20) for x,y in rond(6,1.0)];baie(g,1.4,1.4,6,0,.4)
    for sg in(-1,1):
        g.tube('metal',(sg*1.3,0,1.6),(sg*2.1,0,1.6),.07)
        with g.at((sg*4.5,0,1.6),(90,0,0)): g.pann((0,0,0),4.8,2.8,'cell',4,'blanc')
    g.cyl;[g.tube('blanc',(x,y,5.2),(x*1.9,y*1.9,5.2),.05) for x,y in rond(2,1.0,.25)]
def helios(g):
    g.box('or',(2,2,2.2),(0,0,0));g.box('noir',(2,2,2.4),(0,0,2.4));g.box('argent',(2.05,1.6,1.4),(0,.1,2.2))
    with g.at((0,-1.0,2.6),(90,0,0)): g.tour('noir',[(0,.62),(.7,.7),(.7,.64),(0,.55)],36);g.cyl('lentille',.55,.0,.05,36)
    g.box('blanc',(1.6,.05,1.6),(0,1.03,0));g.tube('metal',(0,0,-1.1),(0,.2,-1.9),.07)
    with g.at((0,.2,-1.9),(90,0,0)): g.pann((0,-4.0,0),2.2,8.0,'cell',5,'or',axe='y')
    g.para('blanc',.3,.22,(.8,-1.1,-.6),(90,0,0));g.cyl('metal',.45,-1.25,-1.1,32)
def radar(g,La,la,corps,pan,n=5,peau='or',np_=3):
    """satellite radar : longue antenne plate sous un corps en caisson, deux ailes solaires"""
    x,y,z=corps;g.box(peau,(x,y,z));g.box('noir',(x*.8,y*1.02,z*.35),(0,0,z*.2));g.box('blanc',(x*.7,.05,z*.4),(0,y/2+.03,-z*.15));baie(g,min(x,y)*.36,z/2,5,0,.42)
    with g.at((0,-y/2-.35,0)):
        for i in range(n): g.box('sar',(la,.1,La/n*.985),(0,0,(i-(n-1)/2)*La/n));g.box('metal',(la*.9,.12,.06),(0,.05,(i-(n-1)/2)*La/n))
    for s1 in(-1,1): [g.tube('metal',(sx*x*.4,-y/2,s1*z*.4),(sx*la*.3,-y/2-.3,s1*La*.38),.035) for sx in(-1,1)]
    w,h=pan
    for sg in(-1,1):
        g.tube('metal',(sg*x/2,y*.2,0),(sg*(x/2+.7),y*.2,0),.06)
        with g.at((sg*(x/2+.7+w/2),y*.2,0),(-60,0,0)): g.pann((0,0,0),w,h,'cell',np_,'or')
def alos2(g): radar(g,9.9,2.9,(2.0,1.9,3.4),(6.2,2.4),5,'or',3)
def saocom(g): radar(g,10.0,3.5,(1.7,1.6,4.2),(2.9,3.0),7,'noir',2)
def skymed(g): radar(g,5.7,1.4,(1.3,1.3,3.3),(3.6,2.0),5,'or',4)
def plazma(g):
    g.cyl('gris',.65,0,5.2,48);g.dome('gris',.65,0,-.3);[anneau(g,'metal',.65,z,.08,.03) for z in(.1,1.8,3.5,5.1)];g.tour('noir',[(5.2,.65),(8.2,.36)],48)
    for i in range(24): a=2*math.pi*i/24;c,q=math.cos(a),math.sin(a);g.tube('metal',(c*.67,q*.67,5.2),(c*.375,q*.375,8.2),.014,6)
    g.cyl('metal',.4,8.2,8.5,40);g.cyl('acier',.3,8.5,9.6,36);g.dome('acier',.3,9.6,.14);[g.tuyere((x,y,.6),.07,.13,.25,r=(0,0,0)) for x,y in rond(4,.8)];goulotte(g,'blanc',.65,.4,5,30);baie(g,.75,2.6,6,0,.35,('or','blanc','noir'));[g.tube('blanc',(x*.6,y*.6,1),(x*1.9,y*1.9,.2),.02) for x,y in rond(4,1,.5)]
def usk(g):
    g.cyl('gris',.85,0,2.0,48);g.dome('gris',.85,0,-.3);g.tour('noir',[(2.0,.55),(5.8,1.0)],40);g.tour('blanc',[(2.0,.58),(5.8,1.03)],40);g.tour('metal',[(5.8,1.03),(5.8,1.0)],40);g.cyl('lentille',.5,2.0,2.05,36);[anneau(g,'metal',.85,z,.08,.03) for z in(.1,1.0,1.9)];baie(g,.75,2.1,6,0,.36);g.tuyere((0,0,-.25),.1,.24,.4)
    for sg in(-1,1):
        g.tube('metal',(sg*.8,0,1.0),(sg*1.4,0,1.0),.05)
        with g.at((sg*3.0,0,1.0)): g.pann((0,0,0),3.2,1.7,'vio',3,'blanc')
L=dict(fuszenit=zenit,fusc3m=cosmos3m,fustsy3=tsyklon3,fusvostok=vostok,fussoyouz=soyouz,fusmolnia=molnia,fusdm=blocdm,fusar4=ariane4,fusar5=ariane5,fush2a=h2a,fusdelta=deltak,fuscent=centaure,fuscent3=centaure3,fustitan=titan4,fuscz2c=cz2c,fuscz2d=cz2d,fuscz4b=cz4b,fusgslv=gslv,fusf9=falcon9,
 bluebird1=bluebird1,bluebird2=bluebird2,ers=ers1,envisat=envisat,tselinad=tselinad,priroda=priroda,foton=foton,okean3=okean3,okeano=okeano,auos=auos,isis=isis1,oao=oao,oao3=oao3,sert2=sert2,seasat=seasat,adeos2=adeos2,resursdk=resursdk,helios=helios,alos2=alos2,saocom=saocom,skymed=skymed,plazma=plazma,usk=usk)
if __name__=='__main__':
    for k in sys.argv[2:] or L: g=G();L[k](g);g.ecrit(sys.argv[1]+'/'+k+'.glb')
