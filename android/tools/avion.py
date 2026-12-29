#!/usr/bin/env python3
"""Avions et hélicoptères dessinés d'après leurs dimensions et leur architecture réelles, blancs et sans marque (jamais une fausse livrée).
   python3 tools/avion.py <dossier x3d> [CODES...]  -> <dossier>/<code en minuscules>.glb ; nez vers +z, haut +y, mètres. Pour les types sans modèle libre.
   Fuselage = profils (dessus, dessous, largeur) lissés ; vitres, hublots, portes peints à leur vraie place sur la texture. Train rentré s'il l'est en vol."""
import sys,os,math
import numpy as np
from scipy.interpolate import PchipInterpolator as PC
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import orbite as O
from orbite import G,MAT
BL=(.95,.955,.96);GR=(.70,.72,.74);NO=(.022,.028,.036)
def uni(m,c,me,ru): MAT[m]=((None,None),me,ru,1,c)
uni('peint',BL,.0,.32);uni('gris2',GR,.05,.45);uni('chrome',(.75,.76,.78),.85,.25);uni('verre2',NO,.1,.08);uni('pneu',(.03,.03,.032),0,.8);uni('pale',(.07,.07,.075),.1,.5);uni('bout',(.85,.85,.83),0,.5);uni('echap',(.3,.29,.28),.8,.4);uni('fond',(.012,.013,.015),0,.9)
sm=lambda d,e: np.clip(.5-d/e,0,1)                       # masque d'une distance signée, bord doux
def rr(z,y,zc,yc,w,h,r): dx=np.abs(z-zc)-w/2+r;dy=np.abs(y-yc)-h/2+r;return np.hypot(np.maximum(dx,0),np.maximum(dy,0))+np.minimum(np.maximum(dx,dy),0)-r
class A(G):
    def coque(s,L,top,bot,lar,peintre,exp=2.0,TZ=2048,TH=1024,nom='coque',yw=None,n=(150,72)):
        """top, bot, lar : [(z depuis le nez, y ou demi-largeur)]"""
        f=[PC(*np.array(p,float).T) for p in(top,bot,lar)];ex=exp if callable(exp) else (lambda z:np.full_like(z,exp))
        def surf(z,t):
            a,b,w=f[0](z),f[1](z),np.maximum(f[2](z),.004);m=(a+b)/2 if yw is None else b+(a-b)*yw;c,q=np.cos(t),np.sin(t);e=2/ex(z);S=lambda v:np.sign(v)*np.abs(v)**e
            return w*S(q),np.where(c>0,m+(a-m)*S(c),m+(m-b)*S(c))
        u=np.linspace(0,1,n[0]+1);z=L*(.62*u+.38*(1-np.cos(math.pi*u/2))*1.0);z=z/z[-1]*L;z[:9]=L*np.linspace(0,1,9)**2*z[8]/L;t=np.linspace(0,2*math.pi,n[1]+1);Z,T_=np.meshgrid(z,t,indexing='ij');X,Y=surf(Z,T_);V=np.stack([X,Y,-Z],-1)
        du=np.gradient(V,axis=0);dv=np.gradient(V,axis=1);dv[:,0]=dv[:,-1]=(V[:,1]-V[:,-2]);N=np.cross(du,dv);N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;c=np.stack([0*Z,(f[0](Z)+f[1](Z))/2,-Z],-1);k=((V-c)*N).sum(-1).mean()<0;N=-N if k else N;N[0]=[0,0,1]
        I=np.arange((n[0]+1)*(n[1]+1)).reshape(n[0]+1,-1);F=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3),np.stack([I[:-1,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,3)])
        zt=(np.arange(TZ)+.5)/TZ*L;tt=(np.arange(TH)+.5)/TH*2*math.pi;zz,th=np.meshgrid(zt,tt);x,y=surf(zz,th);img=np.ones((TH,TZ,3))*BL
        def pose(d,c,e=None): m=sm(d,e or L/TZ*2.2)[...,None];img[:]=img*(1-m)+np.array(c)*m
        peintre(zz,y,np.abs(x),pose);MAT[nom]=((( np.clip(img,0,1)*255).astype('uint8'),None),0.,.24,1.)
        s.put(nom,V.reshape(-1,3),N.reshape(-1,3),np.stack([Z/L,T_/(2*math.pi)],-1).reshape(-1,2),F);s.f=f;s.surf=surf
        q=n[0];cc=np.array([[0,(f[0](L)+f[1](L))/2,-L]]);s.put('echap',np.r_[V[-1],cc],np.tile([0,0,-1],(n[1]+2,1)),np.zeros((n[1]+2,2)),[[i,i+1,n[1]+1] for i in range(n[1])])
    def aile(s,st,mat='voil',n=22,sym=True,camb=.015,nb=40):
        """st : [(x, z du bord d'attaque depuis le nez, y, corde, épaisseur relative)], de l'emplanture au saumon"""
        P=np.array(st,float);d=np.r_[0,np.cumsum(np.hypot(np.diff(P[:,0]),np.diff(P[:,2])))];q=np.unique(np.r_[np.linspace(0,d[-1],nb),d]);S=np.stack([np.interp(q,d,P[:,i]) for i in range(5)],1);tx=np.gradient(S[:,0],q);ty=np.gradient(S[:,2],q);r=np.hypot(tx,ty);tx/=r;ty/=r
        b=(1-np.cos(np.linspace(0,math.pi,n)))/2;e=5*(.2969*np.sqrt(b)-.126*b-.3516*b**2+.2843*b**3-.1036*b**4);cl=camb*4*b*(1-b);a=np.r_[b[::-1],b[1:]];h=np.r_[1*np.ones(n),-np.ones(n-1)];E=np.r_[e[::-1],-e[1:]];C=np.r_[cl[::-1],cl[1:]]
        for sg in((1,-1) if sym else (1,)):
            V=[];U=[]
            for i,(x,z,y,c,t) in enumerate(S): w=(E*t+C)*c;V.append(np.stack([sg*(x-ty[i]*w),y+tx[i]*w,-(z+a*c)],1));U.append(np.stack([np.full(len(a),q[i]/q[-1]),.5-h*(1-a)*.5*0-h*a*.5],1))
            V=np.array(V);U=np.array(U);du=np.gradient(V,axis=0);dv=np.gradient(V,axis=1);N=np.cross(du,dv);N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;m=V.mean(1,keepdims=True);N=N*np.where(((V-m)*N).sum(-1).mean()<0,-1,1);K=len(a);I=np.arange(len(S)*K).reshape(len(S),K)
            F=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3),np.stack([I[:-1,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,3)]);s.put(mat,V.reshape(-1,3),N.reshape(-1,3),U.reshape(-1,2),F)
            bo=V[-1];nn=np.array([sg*tx[-1],ty[-1],0]);s.put('peint',bo,np.tile(nn,(K,1)),np.zeros((K,2)),[[j,j+1,K-1-j] for j in range(K//2)]+[[j+1,K-2-j,K-1-j] for j in range(K//2-1)])
    def roue(s,p,r,w=None):
        w=w or r*.42
        with s.at(p,(0,90,0)): s.tore('pneu',r-w/2,w/2,0,28);s.cyl('chrome',r-w*.7,-w*.3,w*.3,20)
    def ellip(s,m,p,d,n=28):
        """carénage en goutte : p centre, d (largeur, hauteur, longueur)"""
        z=(1-np.cos(np.linspace(0,math.pi,26)))/2;e=np.sqrt(np.maximum(0,z*(1-z)**1.25))*1.72;t=np.linspace(0,2*math.pi,n+1);V=np.array([[p[0]+d[0]/2*k*math.cos(a),p[1]+d[1]/2*k*math.sin(a),p[2]+d[2]*(.5-q)] for q,k in zip(z,e) for a in t]).reshape(len(z),n+1,3);N=np.cross(np.gradient(V,axis=0),np.gradient(V,axis=1));N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;c=V.mean(1,keepdims=True);N*=np.where(((V-c)*N).sum(-1).mean()<0,-1,1);N[0]=[0,0,1];N[-1]=[0,0,-1];I=np.arange(len(z)*(n+1)).reshape(len(z),-1)
        s.put(m,V.reshape(-1,3),N.reshape(-1,3),np.zeros((V.size//3,2)),np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3),np.stack([I[:-1,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,3)]))
    def reacteur(s,p,L,R,ang=0,mix=True,peau='peint',dent=False):
        """nacelle : p = centre de l'entrée d'air ; L longueur, R rayon"""
        with s.at((p[0],p[1],-p[2]),(ang,0,0)):
            z=lambda t:-t*L
            s.tour('chrome',[(z(.05),R*.93),(z(.012),R*.875),(0,R*.82),(z(.01),R*.78),(z(.05),R*.755)][::-1],44,True);s.tour(peau,[(z(.05),R*.93),(z(.16),R*.985),(z(.32),R),(z(.55),R*.98),(z(.78),R*.84),(z(1),R*.62)][::-1],44,True)
            s.tour('gris2',[(z(.05),R*.755),(z(.2),R*.77)],40);s.cyl('fond',R*.77,z(.215),z(.21),40)
            for i in range(20):
                with s.at((0,0,z(.19)),(0,0,i*18)):
                    with s.at((0,R*.46,0),(0,38,0)): s.box('metal',(R*.16,R*.6,.012))
            s.tour('gris2',[(z(.10),0),(z(.12),R*.1),(z(.2),R*.21)],24,True);s.tour('echap',[(z(1),R*.62),(z(.97),R*.585),(z(.8),R*.6)],36);s.cyl('fond',R*.6,z(.82),z(.81),36)
            s.tour('echap',[(z(.8),R*.34),(z(.98),R*.24),(z(1.1),R*.03)],24,True)
    def helice(s,p,R,n,ogive=.2,lo=.45,c=.11,pas=62,ph=20,mat='pale'):
        with s.at((p[0],p[1],-p[2])):
            s.tour('peint',[(lo,0),(lo*.93,ogive*.33),(lo*.7,ogive*.68),(lo*.35,ogive*.93),(0,ogive)][::-1],36,True);s.cyl('gris2',ogive*.98,-.05,0,36)
            for i in range(n):
                with s.at((0,0,lo*.3),(0,0,ph+i*360/n)):
                    with s.at((0,0,0),(pas,0,0)):   # corde presque dans le plan de rotation
                        q=[(ogive*.7,-c*.35,0,c*.7,.35),(R*.35,-c*.5,0,c*1.05,.16),(R*.65,-c*.5,0,c,.1),(R*.93,-c*.42,0,c*.8,.08)];s.aile([(x,z,y,k,t) for x,z,y,k,t in q],mat,10,False,.02,14);s.aile([(R*.93,-c*.42,0,c*.8,.08),(R,-c*.3,0,c*.5,.08)],'bout',10,False,.02,4)
def tex_voil():
    W,H=1024,512;u,v=np.meshgrid((np.arange(W)+.5)/W,(np.arange(H)+.5)/H);a=np.abs(v-.5)*2;im=np.ones((H,W,3))*BL;im*=1-.05*(v>.5)[...,None]
    def tr(m,c): im[:]=im*(1-m[...,None])+np.array(c)*m[...,None]
    tr((a<.035)*1.,(.72,.73,.75));L=(.62,.64,.66)
    for s0,s1,c0 in((.12,.60,.70),(.62,.93,.74)): tr(((np.abs(a-c0)<.005)&(u>s0)&(u<s1))*1.,L);[tr(((np.abs(u-k)<.0012)&(a>c0))*1.,L) for k in(s0,s1)]
    tr(((np.abs(u-.36)<.0012)&(a>.7))*1.,L);tr(((np.abs(a-.16)<.003)&(u>.06)&(u<.95))*1.,(.8,.81,.83));MAT['voil']=(((im*255).astype('uint8'),None),0.,.3,1.)
tex_voil()
# ── vitrages et marques ──
def vitre(z,y,x,po,za,zb,yl,yu,pente=0.,montants=(),centre=.03,rab=.0):
    """pare-brise : tout ce qui est entre les hauteurs yl et yu, de za à zb (bord arrière incliné)"""
    lo=yl+rab*(z-za);d=np.maximum.reduce([lo-y,y-yu,za-z,z-(zb-pente*(y-yl))]);po(d-.02,(.55,.57,.6));po(d,NO)
    if centre: po(np.maximum(np.abs(x)-centre/2,d-.01),(.8,.81,.82))
    for zm,k,w in montants: po(np.maximum(np.abs(z-(zm-k*(y-yl)))-w/2,d-.01),(.8,.81,.82))
def hublots(z,y,po,z0,n,pas,yc,w,h,r,saut=()):
    for i in range(n):
        if i in saut: continue
        c=z0+i*pas
        d=rr(z,y,c,yc,w,h,r);po(d-.03,(.80,.81,.82));po(d,NO)
def porte(z,y,po,zc,yc,w,h,r=.12): d=rr(z,y,zc,yc,w,h,r);po(np.abs(d)-.008,(.55,.57,.6))
# ── avions d'affaires ──
def jet(g,L,D,za,zr,pw,ail,emp,der,mot,vit,hub,por,nez=-.22,qu=.64,yh=.34,fin3=None,haut=1.05,b3=None,nw=1.02,round_=2.05):
    """za/zr : bas du pare-brise et toit atteint ; ail (zLE,cr,ct,b,fl,di,y,wl) ; emp (T|C|B,zLE,cr,ct,b,fl,di,hauteur) ; der (zLE,cr,ct,h,fl) ; mot (z,L,R,x,y)"""
    R=D/2;H=R*haut;yn=nez*D
    top=[(0,yn),(.004*L,yn+.10*R),(.018*L,yn+.26*R),(za*.55,yn+(yh*R-yn)*.80),(za,yh*R),((za+zr)/2,(yh*R+H)/2+.09*R),(zr,H*.975),(zr*1.25,H),(L*.62,H),(L*.80,H*.93),(L*.93,H*.74),(L,H*.60)]
    bot=[(0,yn),(.004*L,yn-.10*R),(.018*L,yn-.22*R),(za*.6,-H*.72),(zr*.85,-H*.96),(zr*1.3,-H),(L*qu,-H),(L*(qu+.13),-H*.70),(L*.90,H*.02),(L,H*.36)]
    lar=[(0,.004),(.004*L,.11*R),(.018*L,.26*R),(za*.55,.60*R),(za,.80*R),(zr,.965*R),(zr*1.35,R*nw),(L*.63,R*nw),(L*.80,R*.80),(L*.92,R*.40),(L,R*.13)]
    def p(z,y,x,po):
        vitre(z,y,x,po,*vit[:4],*vit[4:]);[hublots(z,y,po,*h) for h in(hub if isinstance(hub,list) else [hub])];[porte(z,y,po,*q) for q in por];po(np.abs(z-za*.52)-.006,(.72,.73,.75));po(np.abs(z-L*.70)-.006,(.72,.73,.75))
    g.coque(L,top,bot,lar,p,round_)
    zl,cr,ct,b,fl,di,yw,wl=ail;f=math.tan(math.radians(fl));k=math.tan(math.radians(di));hb=b/2-(.18*wl if wl else 0);xk=R*.55
    st=[(xk,zl-.35*cr*.35,yw,cr*1.18,.145),(R*1.5,zl+f*(R*1.5-xk),yw+k*(R*1.5-xk),cr-(cr-ct)*(R*1.5)/hb,.125),(hb,zl+f*(hb-xk),yw+k*(hb-xk),ct,.10)]
    if wl:
        x,z,y=st[-1][:3]
        for q in np.linspace(.15,1,8): a=math.radians(78)*min(1,q*1.9);st.append((x+.18*wl*(1-(1-q)**2),z+wl*.62*q**1.2+0,y+wl*(q**1.6),ct*(1-.62*q),.085))
    g.aile(st);g.ellip('peint',(0,yw-.02*D,-(zl+cr*.45)),(D*1.02,D*.34,cr*1.9))
    zf,fc,ft,fh,ff=der;yf=float(g.f[0](min(zf+fc*.4,L*.93)))-.12*R;tf=math.tan(math.radians(ff));g.aile([(0,zf-fc*.55,yf-.05,fc*1.5,.05),(0,zf+tf*fh*.10,yf+fh*.10,fc*1.02,.10),(0,zf+tf*fh,yf+fh,ft,.10)],sym=False,camb=0)
    ty,ze,ec,et,eb,ef,ed,eh=emp;yy=yf+fh*eh if ty!='B' else eh;te=math.tan(math.radians(ef));zz=ze if ze else zf+tf*fh*eh+(.02 if ty=='T' else .12)*fc
    g.aile([(0,zz,yy,ec,.09),(eb/2,zz+te*eb/2,yy+math.tan(math.radians(ed))*eb/2,et,.09)],camb=0)
    if ty=='T': g.ellip('peint',(0,yy,-(zz+ec*.42)),(ec*.15,ec*.17,ec*1.35))
    if mot:
        zm,Lm,Rm,xm,ym=mot
        for sg in(-1,1): g.reacteur((sg*xm,ym,zm),Lm,Rm)
        for sg in(-1,1): g.aile([(sg*(R*.55),zm+Lm*.22,ym-.02,Lm*.62,.12),(sg*(xm-Rm*.7),zm+Lm*.26,ym,Lm*.52,.12)],'peint',12,False,0,4)
    if b3:   # troisième réacteur : prise d'air dorsale et tuyère de queue
        zi,ri=b3;y0=float(g.f[0](zi))+ri*.60;g.ellip('peint',(0,y0-ri*.35,-(zi+.3+L*.15)),(ri*1.95,ri*2.3,L*.30));g.aile([(0,zi+.05,y0-ri*1.5,L*.20,.10),(0,zi+.10,y0-ri*.55,L*.20,.11)],'peint',16,False,0,4)
        with g.at((0,y0,-zi)): g.tour('chrome',[(-.12,ri*.98),(0,ri*.93),(.03,ri*.86),(0,ri*.8),(-.12,ri*.77)],36,True);g.cyl('fond',ri*.78,-.35,-.34,32);g.tour('gris2',[(-.12,ri*.77),(-.34,ri*.78)],32);g.tour('peint',[(-.12,ri*.98),(-L*.10,ri*1.0),(-L*.17,ri*.72)],36,True)
        ye=float(g.f[0](L*.985)+g.f[1](L*.985))/2
        with g.at((0,ye,-L*.955)): g.tour('peint',[(.5,ri*.8),(0,ri*.93),(-L*.05,ri*.72)],36,True);g.tour('echap',[(-L*.05,ri*.72),(-L*.045,ri*.66),(-L*.02,ri*.68)],32);g.cyl('fond',ri*.68,-L*.022,-L*.02,32)
def T(z,c,ct,b,f,d=0): return('T',z,c,ct,b,f,d,1.0)
def Cr(z,c,ct,b,f,d,h): return('C',z,c,ct,b,f,d,h)
def V(za,zb,yl,yu,pente,mo,rab=0): return(za,zb,yl,yu,pente,mo,.035,rab)
J={}
def e(k,**a): J[k]=lambda g:jet(g,**a)
#   L, diamètre, pare-brise, toit...
e('C56X',L=15.6,D=1.88,za=2.05,zr=3.25,pw=0,ail=(6.35,2.45,1.05,17.0,1.5,4.5,-.86,0),emp=Cr(None,1.45,.75,6.55,6,9,.30),der=(12.15,2.6,1.25,2.75,33),mot=(9.75,2.75,.53,1.52,.42),vit=V(2.03,3.75,.33,.80,.35,[(2.72,-.25,.05)]),hub=(5.05,6,.80,.33,.34,.44,.16),por=[(4.35,-.02,.66,1.35)])
e('C510',L=12.1,D=1.52,za=1.85,zr=2.95,pw=0,ail=(5.25,1.95,.85,13.0,11,4.5,-.68,0),emp=T(None,1.15,.62,4.6,16),der=(9.35,2.1,1.2,2.15,38),mot=(7.75,1.95,.42,1.24,.34),vit=V(1.83,3.35,.28,.66,.35,[(2.45,-.25,.045)]),hub=(4.45,4,.82,.24,.34,.42,.17),por=[(3.72,-.02,.6,1.15)],qu=.60)
e('C25B',L=15.35,D=1.58,za=2.3,zr=3.45,pw=0,ail=(6.35,2.05,.85,16.1,3,4.5,-.72,0),emp=T(None,1.3,.72,6.3,14),der=(12.15,2.35,1.35,2.35,40),mot=(9.85,2.05,.42,1.27,.40),vit=V(2.28,3.95,.28,.68,.35,[(2.95,-.25,.045)]),hub=(5.0,7,.72,.26,.33,.33,.165),por=[(4.25,-.02,.62,1.2)])
e('C25C',L=16.05,D=1.58,za=2.35,zr=3.5,pw=0,ail=(6.55,2.35,.95,15.35,12.5,4.5,-.72,0),emp=T(None,1.35,.75,6.3,15),der=(12.75,2.4,1.4,2.45,40),mot=(10.25,2.35,.49,1.34,.42),vit=V(2.33,4.0,.28,.68,.35,[(3.0,-.25,.045)]),hub=(5.05,8,.69,.26,.33,.33,.165),por=[(4.3,-.02,.62,1.2)])
e('C650',L=16.7,D=1.88,za=2.35,zr=3.5,pw=0,ail=(7.2,3.3,1.05,16.2,27,3,-.86,0),emp=T(None,1.55,.8,5.6,30),der=(12.7,2.75,1.9,2.35,46),mot=(10.6,3.0,.52,1.55,.44),vit=V(2.33,4.05,.33,.80,.35,[(3.0,-.25,.05)]),hub=(5.45,6,.78,.33,.34,.44,.16),por=[(4.6,-.02,.66,1.35)])
e('C680',L=19.1,D=1.88,za=2.3,zr=3.5,pw=0,ail=(8.0,3.15,1.15,19.1,16,4,-.86,0),emp=Cr(None,1.75,.85,8.1,16,3,.36),der=(14.95,3.0,1.5,3.1,38),mot=(12.3,3.1,.62,1.66,.44),vit=V(2.28,4.0,.33,.80,.35,[(2.95,-.25,.05)]),hub=(5.5,8,.80,.33,.34,.44,.16),por=[(4.65,-.02,.68,1.35)])
e('C68A',L=18.7,D=2.10,za=2.2,zr=3.5,pw=0,ail=(7.6,3.3,1.15,21.7,16.5,3.5,-.95,1.0),emp=Cr(None,1.75,.85,8.2,17,3,.34),der=(14.55,3.05,1.5,3.1,38),mot=(12.0,3.1,.63,1.76,.52),vit=V(2.18,4.0,.38,.90,.4,[(2.9,-.25,.055)]),hub=(5.4,6,.98,.38,.42,.5,.19),por=[(4.6,-.02,.72,1.5)])
e('E55P',L=15.45,D=1.78,za=1.95,zr=3.15,pw=0,ail=(6.2,2.7,.95,15.7,24,3,-.82,.75),emp=T(None,1.4,.75,5.6,24),der=(12.05,2.55,1.5,2.3,42),mot=(9.85,2.35,.52,1.46,.42),vit=V(1.93,3.7,.30,.76,.4,[(2.7,-.28,.05)]),hub=(4.75,6,.84,.30,.40,.44,.19),por=[(4.05,-.03,.68,1.32)])
e('CL35',L=20.55,D=2.22,za=2.05,zr=3.3,pw=0,ail=(8.1,3.6,1.15,20.5,27,2.5,-1.0,1.25),emp=T(None,1.9,.95,7.6,30),der=(16.05,3.15,2.2,2.75,42),mot=(13.1,3.4,.66,1.88,.55),vit=V(2.03,3.85,.40,.95,.4,[(2.75,-.3,.055)]),hub=(5.3,8,.98,.42,.33,.46,.15),por=[(4.45,-.05,.74,1.6)])
e('PC24',L=16.5,D=1.83,za=2.35,zr=3.6,pw=0,ail=(7.0,2.55,.95,16.7,11,3,-.84,.55),emp=T(None,1.55,.85,6.7,14),der=(12.75,2.85,1.65,2.6,40),mot=(10.6,2.45,.50,1.46,.50),vit=V(2.33,4.1,.32,.78,.4,[(3.05,-.28,.05)]),hub=(5.2,8,.74,.34,.32,.42,.15),por=[(4.45,-.03,.64,1.35),(9.55,.02,1.25,1.3)])
e('ASTR',L=16.6,D=1.56,za=2.7,zr=3.8,pw=0,ail=(6.9,2.9,.85,15.9,31,2,-.74,0),emp=Cr(None,1.6,.7,6.4,27,0,.32),der=(12.75,2.75,1.15,2.7,40),mot=(10.4,2.7,.50,1.38,.34),vit=V(2.68,4.3,.28,.68,.35,[(3.35,-.25,.045)]),hub=(5.4,6,.84,.27,.34,.36,.16),por=[(4.6,-.02,.6,1.25)])
e('BE40',L=14.55,D=1.72,za=1.75,zr=2.9,pw=0,ail=(5.8,2.4,.80,13.1,20,2.5,-.78,0),emp=T(None,1.35,.7,5.0,24),der=(10.65,2.75,1.5,2.35,44),mot=(8.75,2.5,.46,1.38,.44),vit=V(1.73,3.35,.32,.75,.35,[(2.4,-.25,.05)]),hub=(4.55,6,.74,.32,.36,.36,.18),por=[(3.75,-.02,.66,1.25)])
e('LJ45',L=17.4,D=1.75,za=2.5,zr=3.65,pw=0,ail=(7.6,2.5,.95,13.9,15,2.5,-.78,.95),emp=T(None,1.35,.75,5.2,25),der=(13.65,2.6,1.65,2.3,45),mot=(11.1,2.5,.50,1.44,.46),vit=V(2.48,4.2,.30,.74,.4,[(3.15,-.28,.05)]),hub=(5.4,7,.80,.31,.36,.44,.17),por=[(4.6,-.02,.68,1.3)])
e('LJ60',L=17.55,D=1.80,za=2.35,zr=3.5,pw=0,ail=(7.7,2.75,.95,12.9,13,2.5,-.80,.95),emp=T(None,1.35,.75,4.5,25),der=(13.65,2.6,1.6,2.2,45),mot=(11.2,2.6,.54,1.52,.44),vit=V(2.33,4.05,.30,.76,.4,[(3.0,-.28,.05)]),hub=(5.3,7,.80,.31,.34,.42,.16),por=[(4.5,-.02,.68,1.3)])
e('GLF6',L=30.0,D=2.65,za=2.35,zr=3.8,pw=0,ail=(11.6,5.6,1.55,29.6,34,3,-1.2,1.7),emp=T(None,2.6,1.25,11.2,34),der=(24.35,4.3,2.7,3.7,42),mot=(20.3,5.0,.95,2.42,.62),vit=V(2.33,4.4,.42,1.10,.4,[(3.1,-.3,.06),(3.75,-.3,.06)]),hub=(6.6,8,1.72,.45,.68,.50,.24),por=[(5.55,-.1,.92,1.85)],qu=.66)
e('GL7T',L=33.4,D=2.69,za=2.15,zr=3.6,pw=0,ail=(12.6,6.0,1.5,31.0,33,3,-1.22,1.6),emp=T(None,2.7,1.3,9.7,34),der=(27.6,4.4,2.8,3.4,42),mot=(23.0,4.7,.93,2.42,.66),vit=V(2.13,4.2,.45,1.13,.4,[(2.9,-.3,.06),(3.55,-.3,.06)]),hub=(6.3,14,1.13,.45,.42,.60,.18),por=[(5.35,-.1,.92,1.85)],qu=.68)
e('F2TH',L=19.9,D=2.50,za=2.25,zr=3.7,pw=0,ail=(7.2,4.1,1.15,20.9,31,3,-1.08,1.25),emp=Cr(None,2.2,1.0,7.9,32,-9,.38),der=(15.0,3.6,1.5,3.3,42),mot=(12.3,3.6,.70,2.06,.60),vit=V(2.23,4.25,.42,1.05,.45,[(3.0,-.3,.055),(3.6,-.3,.05)]),hub=(5.7,9,.80,.48,.38,.48,.17),por=[(4.8,-.05,.8,1.72)])
e('F900',L=20.0,D=2.50,za=2.25,zr=3.7,pw=0,ail=(7.3,4.1,1.15,20.9,31,1.5,-1.08,1.2),emp=Cr(None,2.2,1.0,7.9,32,-9,.36),der=(15.3,3.7,1.5,3.1,42),mot=(12.6,2.75,.56,1.94,.45),vit=V(2.23,4.25,.42,1.05,.45,[(3.0,-.3,.055),(3.6,-.3,.05)]),hub=(5.6,12,.60,.48,.34,.46,.16),por=[(4.7,-.05,.8,1.72)],b3=(13.5,.56),qu=.66)
e('FA7X',L=23.1,D=2.50,za=2.25,zr=3.7,pw=0,ail=(8.6,4.9,1.15,25.6,34,2,-1.08,1.45),emp=Cr(None,2.35,1.05,8.6,34,-9,.40),der=(18.3,3.8,1.6,3.6,42),mot=(15.2,3.1,.62,2.0,.45),vit=V(2.23,4.25,.42,1.05,.45,[(3.0,-.3,.055),(3.6,-.3,.05)]),hub=(5.6,14,.66,.48,.36,.50,.17),por=[(4.7,-.05,.8,1.72)],b3=(16.1,.62),qu=.67)
e('FA8X',L=23.62,D=2.50,za=2.25,zr=3.7,pw=0,ail=(8.95,4.95,1.15,26.25,34,2,-1.08,1.45),emp=Cr(None,2.35,1.05,8.6,34,-9,.40),der=(18.82,3.8,1.6,3.6,42),mot=(15.72,3.1,.62,2.0,.45),vit=V(2.23,4.25,.42,1.05,.45,[(3.0,-.3,.055),(3.6,-.3,.05)]),hub=(5.5,15,.66,.48,.36,.50,.17),por=[(4.7,-.05,.8,1.72)],b3=(16.62,.62),qu=.67)
e('C525',L=12.98,D=1.58,za=2.15,zr=3.25,pw=0,ail=(5.15,1.95,.85,14.26,3,4.5,-.72,0),emp=T(None,1.25,.70,5.72,14),der=(9.95,2.25,1.3,2.25,40),mot=(7.95,1.9,.40,1.24,.40),vit=V(2.13,3.75,.28,.68,.35,[(2.8,-.25,.045)]),hub=(4.72,4,.74,.26,.33,.33,.165),por=[(3.98,-.02,.62,1.2)],qu=.60)
e('C25A',L=14.53,D=1.58,za=2.25,zr=3.4,pw=0,ail=(5.95,2.0,.85,15.19,3,4.5,-.72,0),emp=T(None,1.3,.72,6.3,14),der=(11.4,2.3,1.35,2.35,40),mot=(9.2,2.0,.42,1.26,.40),vit=V(2.23,3.9,.28,.68,.35,[(2.9,-.25,.045)]),hub=(4.9,6,.73,.26,.33,.33,.165),por=[(4.15,-.02,.62,1.2)],qu=.62)
e('PRM1',L=14.02,D=1.72,za=2.05,zr=3.25,pw=0,ail=(5.95,2.55,.95,13.56,21,2.8,-.80,0),emp=T(None,1.45,.8,5.0,27),der=(9.95,2.45,1.5,2.05,48),mot=(8.4,2.0,.46,1.38,.44),vit=V(2.03,3.75,.30,.74,.4,[(2.75,-.28,.05)]),hub=(4.75,5,.78,.29,.36,.40,.17),por=[(4.0,-.02,.66,1.3)],qu=.62)
e('G280',L=20.3,D=2.12,za=2.0,zr=3.3,pw=0,ail=(8.0,4.1,1.15,19.2,32,3,-.96,1.45),emp=T(None,1.95,1.0,7.5,32),der=(14.5,3.3,2.2,2.8,43),mot=(12.2,3.4,.67,1.88,.52),vit=V(1.98,3.85,.38,.92,.4,[(2.75,-.3,.055)]),hub=(5.35,10,.78,.38,.46,.36,.17),por=[(4.45,-.05,.76,1.55)])
e('E550',L=20.74,D=2.28,za=1.95,zr=3.35,pw=0,ail=(7.9,3.9,1.2,21.5,27,2.5,-1.04,1.5),emp=T(None,2.05,1.05,7.8,30),der=(14.8,3.4,2.2,3.0,42),mot=(12.5,3.5,.70,2.0,.55),vit=V(1.93,3.95,.38,.98,.45,[(2.75,-.3,.055)]),hub=(5.5,7,1.06,.42,.42,.50,.18),por=[(4.55,-.05,.78,1.65)])
def lj35(g):
    jet(g,L=14.83,D=1.60,za=2.35,zr=3.35,pw=0,ail=(6.7,2.75,1.5,11.6,13,2.5,-.72,0),emp=T(None,1.35,.75,4.47,25),der=(11.2,2.45,1.45,2.0,43),mot=(9.05,2.35,.46,1.33,.42),vit=V(2.33,3.9,.28,.68,.35,[(2.95,-.25,.05)]),hub=(4.95,5,.78,.29,.36,.40,.17),por=[(4.15,-.02,.62,1.2)])
    for sg in(-1,1): g.ellip('peint',(sg*5.75,-.47,-8.55),(.54,.54,3.9));g.aile([(sg*5.80,9.75,-.47,.62,.06),(sg*6.02,9.95,-.38,.42,.06)],'peint',12,False,0,4)   # réservoirs de bout d'aile et leur petite ailette
J['LJ35']=lj35
def queue(L,fh,ff,ec,et,eb,ef):   # place de la dérive pour que l'empennage en T finisse exactement à L
    return L-et-math.tan(math.radians(ff))*fh-math.tan(math.radians(ef))*eb/2
def ej(k,L,der,emp,**a): fc,ft,fh,ff=der;ec,et,eb,ef=emp;e(k,L=L,pw=0,der=(queue(L,fh,ff,ec,et,eb,ef),fc,ft,fh,ff),emp=T(None,ec,et,eb,ef),**a)
ej('GLF4',26.92,(4.0,2.6,3.45,40),(2.5,1.2,9.75,33),D=2.39,za=2.25,zr=3.65,ail=(10.4,5.2,1.6,23.72,31,3,-1.08,1.45),mot=(17.3,4.7,.82,2.15,.58),vit=V(2.23,4.2,.38,1.0,.4,[(3.0,-.3,.06),(3.6,-.3,.055)]),hub=(6.3,6,1.62,.42,.66,.46,.23),por=[(5.35,-.1,.9,1.75)],qu=.66)
ej('GA5C',27.79,(4.1,2.7,3.5,41),(2.5,1.25,10.3,35),D=2.55,za=2.2,zr=3.65,ail=(10.6,5.4,1.45,26.31,36,3,-1.15,1.55),mot=(18.2,4.5,.90,2.32,.60),vit=V(2.18,4.25,.42,1.06,.4,[(2.95,-.3,.06),(3.6,-.3,.055)]),hub=(6.35,7,1.62,.45,.68,.5,.24),por=[(5.35,-.1,.9,1.8)],qu=.66)
ej('GA6C',29.29,(4.2,2.7,3.6,41),(2.55,1.25,10.9,35),D=2.55,za=2.2,zr=3.65,ail=(11.3,5.8,1.45,28.65,36,3,-1.15,1.6),mot=(19.5,4.6,.92,2.34,.60),vit=V(2.18,4.25,.42,1.06,.4,[(2.95,-.3,.06),(3.6,-.3,.055)]),hub=(6.35,8,1.62,.45,.68,.5,.24),por=[(5.35,-.1,.9,1.8)],qu=.66)
ej('E545',19.69,(3.3,2.2,3.0,42),(2.05,1.05,7.8,30),D=2.28,za=1.95,zr=3.35,ail=(7.4,3.9,1.2,21.5,27,2.5,-1.04,1.5),mot=(11.9,3.5,.70,2.0,.55),vit=V(1.93,3.95,.38,.98,.45,[(2.75,-.3,.055)]),hub=(5.5,6,1.06,.42,.42,.50,.18),por=[(4.55,-.05,.78,1.65)])
ej('CL30',20.92,(3.15,2.2,2.75,42),(1.9,.95,7.6,30),D=2.22,za=2.05,zr=3.3,ail=(8.1,3.6,1.15,19.46,27,2.5,-1.0,1.0),mot=(12.8,3.4,.66,1.88,.55),vit=V(2.03,3.85,.40,.95,.4,[(2.75,-.3,.055)]),hub=(5.3,8,.98,.42,.33,.46,.15),por=[(4.45,-.05,.74,1.6)])
ej('C700',22.30,(3.4,2.3,3.1,40),(2.0,1.05,8.2,29),D=2.13,za=2.25,zr=3.6,ail=(8.6,4.2,1.2,21.0,28,3,-.97,1.2),mot=(14.0,3.7,.72,1.98,.55),vit=V(2.23,4.15,.38,.92,.4,[(3.0,-.3,.055)]),hub=(5.6,8,1.0,.40,.40,.48,.18),por=[(4.7,-.05,.76,1.55)],qu=.66)
ej('E50P',12.82,(2.2,1.3,1.95,40),(1.15,.65,5.3,17),D=1.62,za=1.75,zr=2.85,ail=(5.1,2.05,.9,12.3,7,4,-.74,0),mot=(7.95,1.95,.42,1.32,.42),vit=V(1.73,3.35,.28,.70,.4,[(2.45,-.28,.05)]),hub=(4.25,4,.86,.27,.38,.42,.18),por=[(3.6,-.03,.64,1.22)],qu=.60)
e('C25M',L=12.98,D=1.58,za=2.15,zr=3.25,pw=0,ail=(5.15,1.95,.85,14.4,3,4.5,-.72,.6),emp=T(None,1.25,.70,5.72,14),der=(9.75,2.25,1.3,2.25,40),mot=(7.95,1.9,.40,1.24,.40),vit=V(2.13,3.75,.28,.68,.35,[(2.8,-.25,.045)]),hub=(4.72,4,.74,.26,.33,.33,.165),por=[(3.98,-.02,.62,1.2)],qu=.60)
e('C560',L=14.9,D=1.5,za=2.1,zr=3.15,pw=0,ail=(5.75,2.1,.95,15.9,1.5,4,-.68,0),emp=Cr(None,1.5,.8,6.55,8,9,.08),der=(11.3,2.5,1.2,2.5,33),mot=(8.85,2.3,.46,1.28,.36),vit=V(2.08,3.65,.27,.64,.35,[(2.72,-.25,.045)]),hub=(4.55,7,.70,.26,.33,.36,.16),por=[(3.85,-.02,.6,1.15)],qu=.62)
e('GALX',L=18.97,D=2.18,za=2.05,zr=3.35,pw=0,ail=(7.6,3.9,1.1,17.7,34,2.5,-.98,1.0),emp=Cr(None,1.9,.85,6.9,31,0,.30),der=(14.45,3.1,1.4,3.05,42),mot=(11.9,3.4,.66,1.9,.50),vit=V(2.03,3.9,.38,.94,.4,[(2.8,-.3,.055)]),hub=(5.3,8,.84,.38,.36,.46,.16),por=[(4.45,-.05,.74,1.55)])
def hdjt(g):
    L=12.99;D=1.56;jet(g,L=L,D=D,za=1.95,zr=3.05,pw=0,ail=(5.5,2.2,.8,12.12,9,5,-.70,.7),emp=T(None,1.1,.62,4.6,18),der=(queue(L,1.95,42,1.1,.62,4.6,18),2.1,1.25,1.95,42),mot=None,vit=V(1.93,3.55,.28,.68,.4,[(2.65,-.28,.05)]),hub=(4.45,4,.80,.26,.36,.42,.17),por=[(3.75,-.03,.62,1.2)],nez=-.17,qu=.62)
    for sg in(-1,1): g.reacteur((sg*1.78,.40,6.55),2.75,.42);g.aile([(sg*1.72,6.95,-.62,1.25,.12),(sg*1.74,7.1,-.2,1.2,.12),(sg*1.78,7.25,.15,1.25,.12)],'peint',16,False,0,8)   # réacteurs sur mâts, au-dessus de l'aile
J['HDJT']=hdjt
# ── avions de ligne (blancs) ──
def ligne(g,L,D,za,zr,ail,emp,der,mot,vit,hub,por,haut=1.05,qu=.70):
    R=D/2;H=R*haut;yn=-.17*D
    top=[(0,yn),(.003*L,yn+.12*R),(.012*L,yn+.36*R),(za*.6,yn+(.30*R-yn)*.80),(za,.30*R),((za+zr)/2,.72*R),(zr,H*.96),(zr*1.35,H),(L*.76,H),(L*.90,H*.90),(L,H*.62)]
    bot=[(0,yn),(.003*L,yn-.12*R),(.012*L,yn-.30*R),(za*.75,-H*.78),(zr,-H*.95),(zr*1.6,-H),(L*qu,-H),(L*(qu+.12),-H*.62),(L*.93,H*.10),(L,H*.40)]
    lar=[(0,.004),(.003*L,.13*R),(.012*L,.40*R),(za*.6,.71*R),(za,.82*R),(zr,.95*R),(zr*1.5,R),(L*.72,R),(L*.86,R*.68),(L*.95,R*.32),(L,R*.10)]
    def p(z,y,x,po): vitre(z,y,x,po,*vit);[hublots(z,y,po,*h) for h in hub];[porte(z,y,po,*q) for q in por];po(np.abs(z-za*.5)-.01,(.72,.73,.75))
    g.coque(L,top,bot,lar,p);zl,cr,cm,ct,xm,b,fl,di,yw,wl=ail;f=math.tan(math.radians(fl));k=math.tan(math.radians(di));hb=b/2-(wl*.35 if wl else 0)
    st=[(R*.4,zl,yw,cr*1.1,.14),(R*1.02,zl+f*R*.62,yw+k*R*.62,cr,.135),(xm,zl+f*(xm-R*.4),yw+k*(xm-R*.4),cm,.115),(hb,zl+f*(hb-R*.4),yw+k*(hb-R*.4),ct,.10)]
    if wl: x,z,y=st[-1][:3];st+=[(x+wl*.35*q,z+wl*.95*q,y+wl*.35*q**2,ct*(1-.72*q),.09) for q in np.linspace(.2,1,6)]
    g.aile(st,nb=60);g.ellip('peint',(0,yw-.05*D,-(zl+cr*.55)),(D*1.03,D*.42,cr*2.0));zf,fc,ft,fh,ff=der;yf=H*.9;tf=math.tan(math.radians(ff));g.aile([(0,zf-fc*.42,yf-.1,fc*1.42,.05),(0,zf+tf*fh*.10,yf+fh*.10,fc,.10),(0,zf+tf*fh,yf+fh,ft,.09)],sym=False,camb=0)
    ze,ec,et,eb,ef,ed,ey=emp;te=math.tan(math.radians(ef));g.aile([(0,ze,ey,ec,.09),(eb/2,ze+te*eb/2,ey+math.tan(math.radians(ed))*eb/2,et,.09)],camb=0)
    zm,Lm,Rm,xm2,ym=mot;yl=yw+k*(xm2-R*.4);zw=zl+f*(xm2-R*.4)
    for sg in(-1,1):
        g.reacteur((sg*xm2,ym,zm),Lm,Rm)
        with g.at((sg*xm2,0,0)): g.aile([(0,zm+Lm*.22,ym+Rm*.8,Lm*.9+(zw-zm-Lm*.2)*.6,.055),(0,zw-.1,yl-.02,(cm+cr)*.32,.07)],'peint',12,False,0,5)
        for q in(.28,.52,.76):   # carénages de volets
            x=R+(hb-R)*q;z=zl+f*(x-R*.4);c=np.interp(x,[R,xm,hb],[cr,cm,ct]);g.ellip('peint',(sg*x,yw+k*(x-R*.4)-.16*(1.2-q),-(z+c*.86)),(.24*D/3,.34*D/3,c*.62))
def l(k,**a): J[k]=lambda g:ligne(g,**a)
rg=lambda z0,z1,p:int((z1-z0)/p)
l('E290',L=35.9,D=3.05,za=1.95,zr=3.7,ail=(12.2,6.3,3.6,1.25,5.6,33.7,27,5.5,-1.15,1.5),emp=(31.3,3.2,1.35,12.1,30,8,.72),der=(28.8,5.0,1.9,5.4,38),mot=(11.6,4.3,1.18,4.75,-1.75),vit=(1.93,3.95,.42,1.02,.35,[(2.75,-.3,.07)],.05,0),hub=[(5.9,27,.80,.42,.26,.38,.12)],por=[(4.75,.12,.85,1.85),(28.3,.12,.8,1.75)],haut=1.08)
l('E295',L=41.1,D=3.05,za=1.95,zr=3.7,ail=(14.6,6.5,3.7,1.25,5.6,35.1,27,5.5,-1.15,1.55),emp=(36.4,3.2,1.35,12.1,30,8,.72),der=(33.9,5.0,1.9,5.4,38),mot=(14.0,4.3,1.18,4.75,-1.75),vit=(1.93,3.95,.42,1.02,.35,[(2.75,-.3,.07)],.05,0),hub=[(5.9,34,.80,.42,.26,.38,.12)],por=[(4.75,.12,.85,1.85),(33.6,.12,.8,1.75)],haut=1.08)
l('B762',L=47.7,D=5.03,za=2.5,zr=5.2,ail=(15.3,11.5,7.0,2.3,8.4,47.57,35,6,-1.75,0),emp=(39.9,6.2,2.1,18.6,36,7,1.15),der=(36.8,8.4,2.9,8.7,45),mot=(15.4,6.3,1.36,7.9,-2.55),vit=(2.45,5.2,.75,1.62,.35,[(3.5,-.3,.09),(4.35,-.3,.08)],.06,0),hub=[(7.6,63,.508,.42,.25,.36,.12,(29,30))],por=[(6.3,.15,1.07,1.9),(40.4,.15,1.07,1.85),(22.7,.2,.55,1.1)],haut=1.06)
# ── turbopropulseurs et monomoteurs ──
def mono(g,L,b,D,za,zr,zq,ail,emp,der,hel,vit,hub,por,cap=.62,dos=.0,H=1.0,train=None,yn=0,lw=1.,exp=2.3,ech=None,ty='B',wlt=0,prop=True,nezr=.62,toit=None,sol=.92,plan=None,car=True,rond=0):
    """hélice à l'avant. cap : hauteur du capot ; zq : fin de cabine ; plan : contour de l'aile, stations comme aile() ; car : carénage d'emplanture ; rond : sommet de dérive et bouts d'empennage arrondis (m)"""
    R=D/2;T0=(toit or 1.0)*R*H;r0=hel[2]*.98 if prop else .02
    z1=max(L*.72,zq+.16*L);z2=max(L*.88,(z1+L)/2);top=[(0,yn+r0*.98)]+([(L*.03,yn+max(r0*1.12,cap*R*.72)),(za*.6,cap*R*.94)] if prop else [(L*.006,yn+.13*R),(L*.022,yn+.28*R),(za*.55,yn+(cap*R-yn)*.80)])+[(za,cap*R),((za*.45+zr*.55),(cap*R+T0)/2+.10*R),(zr,T0*.98),((zr+zq)/2,T0),(zq,T0*.93),(z1,T0*.60+dos*R),(z2,T0*.42+dos*R*.5),(L,T0*.34)]
    bot=[(0,yn-r0*.98)]+([(L*.03,yn-max(r0*1.15,nezr*R))] if prop else [(L*.006,yn-.13*R),(L*.022,yn-.27*R)])+[(za*.7,-R*sol),(zr,-R*sol),(zq,-R*sol*.94),(z1+.03*L,-R*.42),(z2+.02*L,-R*.02),(L,T0*.10)]
    la=[(0,r0*.98)]+([(L*.03,max(r0*1.12,R*.52)*lw)] if prop else [(L*.006,.14*R),(L*.022,.33*R)])+[(za*.7,R*.80*lw),(zr,R*.98*lw),((zr+zq)/2,R*lw),(zq,R*.90*lw),(z1+.03*L,R*.46*lw),(z2+.02*L,R*.22),(L,R*.06)]
    def p(z,y,x,po):
        (vit if callable(vit) else (lambda *a:vitre(*a,*vit)))(z,y,x,po);[hublots(z,y,po,*h) for h in hub];[porte(z,y,po,*q) for q in por]
        if prop: po(np.maximum(np.abs(z-za*.96)-.006,y-cap*R*2),(.62,.64,.66));po(rr(z,y,za*.12,yn-r0*.05-R*.46,L*.018,R*.26,.03),(.05,.05,.055))
    g.coque(L,top,bot,la,p,exp);zl,cr,ct,fl,di,yw=ail[:6];f=math.tan(math.radians(fl));k=math.tan(math.radians(di));hb=b/2-(.2*wlt)
    st=[(R*.35,zl,yw,cr,.15),(hb,zl+f*(hb-R*.35),yw+k*(hb-R*.35),ct,.12)]
    if wlt: x,z,y=st[-1][:3];st+=[(x+.2*wlt*(1-(1-q)**2),z+wlt*.5*q,y+wlt*q**1.5,ct*(1-.55*q),.09) for q in np.linspace(.15,1,7)]
    else: x,z,y=st[-1][:3];st+=[(x+.03,z+ct*.03,y+.01,ct*.94,.10),(x+.06,z+ct*.10,y+.015,ct*.78,.06)]
    g.aile(plan or st,camb=.022)
    if car: g.ellip('peint',(0,yw,-(zl+cr*.5)),(D*lw*1.04,D*.24,cr*1.6))
    zf,fc,ft,fh,ff=der;yf=float(g.f[0](min(zf+fc*.3,L*.97)))-.03;tf=math.tan(math.radians(ff));ar=lambda x,z,y,c,dx,dy:[(x-dx*(1-q),z+c*u,y-dy*(1-q),c*k,.09) for q,u,k in((.45,.02,.96),(.75,.09,.84),(.92,.19,.66),(1,.33,.36))] if rond else []
    zt=zf+tf*fh;g.aile([(0,zf-fc*.5,yf-.04,fc*1.48,.05),(0,zf+tf*fh*.15,yf+fh*.15,fc*.98,.10),(0,zt-tf*rond,yf+fh-rond,ft,.09)]+ar(0,zt,yf+fh,ft,0,rond),sym=False,camb=0)
    ze,ec,et,eb,ef,ed,ey=emp;yy=yf+fh if ty=='T' else ey;zz=zf+tf*fh-.05 if ty=='T' else ze;te=math.tan(math.radians(ef));g.aile([(0,zz,yy,ec,.09),(eb/2-rond,zz+te*(eb/2-rond),yy+math.tan(math.radians(ed))*(eb/2-rond),et,.09)]+ar(eb/2,zz+te*eb/2,yy+math.tan(math.radians(ed))*eb/2,et,rond,0),camb=0)
    if prop: g.helice((0,yn,0),hel[0],hel[1],hel[2],hel[3],hel[4],ph=hel[5] if len(hel)>5 else 20)
    if ech:
        for sg in(-1,1): g.tube('echap',(sg*R*.5,yn-R*.28,-ech),(sg*R*.98,yn-R*.42,-ech-.42),.075,14)
    if train:   # train fixe : (z avant, z principal, x, y sol, rayon roue, roulette arrière)
        t1,t2,x,ys,r,tq=train
        for sg in(-1,1): g.aile([(sg*R*.55,t2-.10,-R*.8,.20,.16),(sg*x,t2-.02,ys+r*.9,.13,.2)],'peint',10,False,0,6);g.roue((sg*x,ys,-t2-.05),r);g.ellip('peint',(sg*x,ys+r*.35,-t2-.10),(r*.9,r*1.55,r*3.9))
        if tq: g.tube('metal',(0,-.02,-L*.93),(0,-R*.55,-L*.955),.02);g.roue((0,-R*.6,-L*.96),.09)
        else: g.tube('chrome',(0,-R*.75,-t1),(0,ys,-t1+.03),.03);g.roue((0,ys,-t1),r*.92);g.ellip('peint',(0,ys+r*.35,-t1-.05),(r*.9,r*1.5,r*3.7))
def mo(k,**a): J[k]=lambda g:mono(g,**a)
def verriere(za,zb,yl,ar,mon=(),tr=.0):
    """verrière bulle : tout ce qui dépasse la ligne yl entre za et zb"""
    def f(z,y,x,po):
        yy=yl+tr*(z-za);d=np.maximum.reduce([yy-y,za-z+(y-yy)*-.55,z-(zb-ar*(y-yy))]);po(d-.025,(.6,.62,.64));po(d,NO)
        for zm,k,w in mon: po(np.maximum(np.abs(z-(zm+k*(y-yy)))-w/2,d-.01),BL)
    return f
mo('P46T',L=9.0,b=13.1,D=1.42,za=2.55,zr=3.65,zq=6.0,ail=(3.45,1.75,.95,1,6,-.56),emp=(7.95,1.1,.65,5.5,6,0,.18),der=(7.35,1.55,.75,1.55,36),hel=(1.04,4,.19,.42,.17),vit=(2.5,3.95,.44,.70,.5,[(3.05,-.4,.05)],.04,0),hub=[(4.35,3,.62,.28,.36,.34,.10)],por=[(5.95,.05,.62,1.05)],cap=.62,H=1.04,ech=.75)
mo('M700',L=9.05,b=13.1,D=1.42,za=2.6,zr=3.7,zq=6.05,ail=(3.5,1.80,.80,2,6.5,-.56),emp=(8.0,1.1,.65,5.5,6,0,.18),der=(7.4,1.55,.75,1.55,36),hel=(1.32,5,.20,.46,.18),vit=(2.55,4.0,.44,.70,.5,[(3.1,-.4,.05)],.04,0),hub=[(4.4,3,.62,.28,.36,.34,.10)],por=[(6.0,.05,.62,1.05)],cap=.62,H=1.04,ech=.75,wlt=.0)
mo('TBM7',L=10.45,b=12.68,D=1.52,za=3.2,zr=4.35,zq=7.0,ail=(4.1,1.95,1.0,4,6.5,-.62),emp=(9.0,1.25,.75,4.9,8,0,.25),der=(8.2,1.9,.95,1.75,34),hel=(1.15,4,.21,.5,.2),vit=(3.15,4.75,.46,.78,.5,[(3.75,-.4,.05)],.04,0),hub=[(5.2,4,.62,.30,.38,.32,.10)],por=[(7.35,.08,1.05,1.15)],cap=.58,H=1.06,ech=.95)
mo('DA50',L=9.05,b=13.41,D=1.42,za=1.95,zr=3.15,zq=4.7,ail=(2.75,1.45,.75,2,5,-.50),emp=(0,.95,.62,4.0,3,0,0),der=(7.75,1.15,.75,1.55,28),hel=(1.0,3,.19,.42,.15),vit=verriere(1.95,5.0,.26,1.1,[(3.15,.35,.07),(4.05,.1,.08)],.03),hub=[],por=[],cap=.52,H=1.0,ty='T',wlt=.45,dos=-.12)
mo('CRUZ',L=6.62,b=8.6,D=1.24,za=1.42,zr=2.15,zq=2.95,ail=(1.62,1.56,1.28,0,5.5,-.46),emp=(5.60,.85,.70,3.0,4,0,.22),der=(5.25,1.05,.55,1.24,38),hel=(.87,3,.13,.26,.12),vit=verriere(1.36,3.55,.20,.62,[(3.02,.10,.09)],.0),hub=[],por=[],cap=.56,H=1.12,nezr=.70,train=(.98,2.62,1.05,-1.18,.20,0),exp=2.5)
mo('EVSS',L=5.85,b=8.65,D=1.10,za=1.35,zr=2.15,zq=2.85,ail=(1.55,1.35,1.20,0,5,-.40),emp=(5.0,.75,.6,2.6,2,0,.14),der=(4.85,.95,.55,1.0,28),hel=(.85,3,.12,.28,.11),vit=verriere(1.3,3.45,.18,1.0,[(1.85,.25,.045)],.0),hub=[],por=[],cap=.40,H=.98,train=(.9,2.45,.95,-1.05,.17,0),exp=2.2)
# WT-9 : aile 10,3 m2, allongement 7,82, corde moyenne aérodynamique 1,185 m (manuel de vol) : effilement 0,5 ; hauteur 2,00 m ; version à train rentrant. SportCruiser : 12,3 m2, corde presque constante, hauteur 2,315 m (certificat EASA.A.546), train fixe
mo('WT9',L=6.4,b=9.0,D=1.08,za=1.72,zr=2.75,zq=3.6,ail=(1.92,1.55,.76,3,5,-.36),emp=(5.60,.70,.42,2.4,9,0,.12),der=(5.35,1.0,.48,.98,34),hel=(.87,2,.15,.40,.12),vit=verriere(1.62,4.15,.20,1.45,[(2.72,.42,.05)],.0),hub=[],por=[],cap=.32,H=.90,nezr=.52,exp=2.0)
mo('BW60',L=6.6,b=8.4,D=1.14,za=1.7,zr=2.6,zq=3.2,ail=(2.1,1.35,.70,3,4,-.40),emp=(5.85,.75,.42,2.5,10,0,.16),der=(5.7,.95,.5,1.0,36),hel=(.85,3,.14,.33,.11),vit=verriere(1.62,3.9,.16,1.15,[(2.45,.25,.04)],.0),hub=[],por=[],cap=.36,H=.93,exp=2.1)
mo('CP10',L=6.95,b=8.06,D=1.12,za=1.65,zr=2.45,zq=3.2,ail=(1.75,1.7,1.25,-1,5,-.46),emp=(5.95,.85,.5,2.9,8,0,.12),der=(6.0,.95,.6,.95,26),hel=(.9,2,.14,.28,.14,0),vit=verriere(1.6,3.75,.2,.95,[(2.15,.25,.05)],.0),hub=[],por=[],cap=.46,H=1.0,train=(0,1.75,.95,-1.12,.19,1),exp=2.1)
mo('TBM9',L=10.74,b=12.83,D=1.52,za=3.3,zr=4.45,zq=7.1,ail=(4.2,1.95,1.0,4,6.5,-.62,),emp=(9.2,1.25,.75,4.9,8,0,.25),der=(8.4,1.9,.95,1.75,34),hel=(1.16,5,.21,.55,.19),vit=(3.25,4.85,.46,.78,.5,[(3.85,-.4,.05)],.04,0),hub=[(5.3,4,.62,.30,.38,.32,.10)],por=[(7.45,.08,1.05,1.15)],cap=.58,H=1.06,ech=.95,wlt=.55)
mo('PA46',L=8.66,b=13.11,D=1.42,za=2.3,zr=3.4,zq=5.75,ail=(3.2,1.75,.95,1,6,-.56),emp=(7.6,1.1,.65,5.5,6,0,.18),der=(7.0,1.55,.75,1.55,36),hel=(1.0,3,.18,.40,.16),vit=(2.25,3.7,.44,.70,.5,[(2.8,-.4,.05)],.04,0),hub=[(4.1,3,.62,.28,.36,.34,.10)],por=[(5.7,.05,.62,1.05)],cap=.62,H=1.04)
def sf50(g):
    mono(g,L=9.2,b=11.79,D=1.62,za=1.45,zr=2.75,zq=4.9,ail=(3.7,1.75,.85,3,4.5,-.55),emp=(0,.01,.01,.02,0,0,0),der=(8.6,.05,.03,.05,0),hel=(0,0,.02,0,0),vit=lambda z,y,x,po:(vitre(z,y,x,po,1.4,3.35,.24,.66,.45,[(2.2,-.45,.05)],.04,0),po(rr(z,y,3.95,.38,.85,.42,.16),NO),po(rr(z,y,4.9,.40,.62,.36,.15),NO)),hub=[],por=[(3.9,.0,1.02,1.15)],cap=.22,H=.98,prop=False,yn=-.22,nezr=.34,wlt=.35,exp=2.2)
    for sg in(-1,1): g.aile([(sg*.06,7.55,.22,1.25,.11),(sg*1.75,8.65,1.75,.68,.10)],'voil',20,False,0,20)
    g.reacteur((0,1.02,5.35),2.3,.40);g.aile([(0,5.75,.55,1.7,.16),(0,5.85,.85,1.5,.14)],'peint',12,False,0,4)
J['SF50']=sf50
def bimo(g,mt,**a):
    """hélices sur l'aile : mt (x, z hélice, y, longueur, rayon nacelle, pales, rayon hélice)"""
    x,zh,y,Ln,Rn,n,Rh=mt[:7];mono(g,prop=False,**a)
    for sg in(-1,1):
        with g.at((sg*x,y,-zh)): g.tour('peint',[(0,Rn*.42),(-Ln*.04,Rn*.62),(-Ln*.14,Rn*.86),(-Ln*.3,Rn),(-Ln*.55,Rn*.92),(-Ln*.8,Rn*.55),(-Ln,Rn*.05)],36,True);g.box('fond',(Rn*.7,Rn*.32,.06),(0,-Rn*.62,-Ln*.045))
        g.helice((sg*x,y,zh),Rh,n,Rn*.42,Rn*.95,.1*Rh+.05,ph=15+sg*8)
        if len(mt)>7: [g.tube('echap',(sg*x+q*Rn*.75,y-Rn*.1,-zh-Ln*.16),(sg*x+q*Rn*1.25,y+Rn*.05,-zh-Ln*.27),Rn*.2,14) for q in(-1,1)]
J['DA62']=lambda g:bimo(g,(1.85,1.05,-.32,2.55,.36,3,.97),L=9.0,b=14.55,D=1.42,za=1.35,zr=2.6,zq=4.4,ail=(2.35,1.35,.70,1.5,5,-.48),emp=(0,.95,.6,4.1,3,0,0),der=(7.7,1.15,.72,1.5,28),hel=(0,0,.02,0,0),vit=verriere(1.4,4.75,.26,1.1,[(2.6,.35,.07),(3.5,.1,.08)],.03),hub=[],por=[],cap=.34,H=1.0,ty='T',wlt=.45,yn=-.16,nezr=.36,dos=-.12)
J['BE9L']=lambda g:bimo(g,(1.98,1.75,-.22,3.7,.42,4,1.14,1),L=10.6,b=15.32,D=1.62,za=2.45,zr=3.6,zq=6.3,ail=(3.55,2.15,1.05,3,7,-.52),emp=(9.0,1.45,.8,5.25,18,7,.36),der=(7.95,2.35,.95,2.05,38),hel=(0,0,.02,0,0),vit=(2.4,3.95,.40,.80,.45,[(3.0,-.35,.05)],.04,0),hub=[(4.45,3,.78,.36,.40,.40,.2)],por=[(6.9,.05,.68,1.2)],cap=.42,H=1.1,yn=-.26,nezr=.36,exp=2.5)
def js32(g):
    bimo(g,(2.55,3.35,-.22,4.0,.46,4,1.35,1),L=14.1,b=15.85,D=1.98,za=1.55,zr=2.8,zq=9.6,ail=(5.3,2.35,.85,3,7,-.82),emp=(0,.01,.01,.02,0,0,0),der=(11.6,2.6,1.15,2.9,36),hel=(0,0,.02,0,0),vit=(1.5,3.2,.38,.92,.4,[(2.15,-.3,.05)],.045,0),hub=[(4.2,9,.76,.36,.36,.42,.17)],por=[(11.2,.0,.86,1.42)],cap=.34,H=1.0,yn=-.35,nezr=.42,exp=2.0,sol=1.0)
    g.aile([(0,12.55,1.75,1.55,.10),(3.3,13.05,1.75,.8,.09)],camb=0)
J['JS32']=js32
# ── hélicoptères ──
def helico(g,L,top,bot,la,pe,rot,feu,patins=None,capot=None,emp=None,tail='fen',exp=2.3,yw=None):
    """rot (z, y, rayon, pales, corde) ; feu (z, y, rayon, hauteur dérive)"""
    g.coque(L,top,bot,la,pe,exp,yw=yw);z,y,R,n,c=rot
    if capot: zc,yc,(w,h,lo)=capot;g.ellip('peint',(0,yc,-zc),(w,h,lo));[g.tube('echap',(sg*w*.22,yc+h*.12,-zc-lo*.22),(sg*w*.34,yc+h*.2,-zc-lo*.40),min(w,h)*.11,16) for sg in(-1,1)];[g.box('fond',(.02,h*.22,lo*.14),(sg*w*.43,yc+h*.06,-zc+lo*.10)) for sg in(-1,1)]
    yb=yc if capot else float(g.f[0](z));g.tour('gris2',[],8) if 0 else None
    with g.at((0,0,-z)):
        with g.at((0,0,0),(-90,0,0)): g.cyl('gris2',c*.34,yb,y-.1,20);g.tour('gris2',[(y-.12,c*.9),(y-.02,c*1.2),(y+.10,c*.9),(y+.16,c*.2)],28,True)
        for i in range(n):
            with g.at((0,y,0),(0,25+i*360/n,0)): g.box('metal',(R*.13,.07,c*.42),(R*.085,0,0));g.aile([(R*.13,-c*.25,0,c*.55,.12),(R*.20,-c*.3,.004*R,c,.12),(R*.94,-c*.3,.022*R,c,.10)],'pale',12,False,0,12);g.aile([(R*.94,-c*.3,.022*R,c,.10),(R,-c*.12,.024*R,c*.62,.08)],'bout',12,False,0,3)
    zf,yf,rf,hd=feu
    if tail=='fen':
        g.aile([(0,zf-rf*1.75,yf-rf*1.25,rf*3.0,.16),(0,zf-rf*1.55,yf,rf*3.1,.17),(0,zf-rf*.9,yf+rf*1.2,rf*2.4,.14),(0,zf+rf*.35,yf+rf*1.2+hd,rf*1.35,.10)],'peint',20,False,0,24)
        with g.at((0,yf,-zf),(0,90,0)):
            w=rf*.30;g.tour('peint',[(-w,rf*1.18),(-w*1.1,rf*1.05),(-w*.8,rf*.96),(w*.8,rf*.96),(w*1.1,rf*1.05),(w,rf*1.18)],44,True);[g.cyl('fond',rf*.98,q*w*.80-.004,q*w*.80+.004,40) for q in(-1,1)];
            for q in(-1,1):
                g.cyl('gris2',rf*.24,q*w*.80,q*w*1.0,24)
                for i in range(10):
                    with g.at((0,0,q*w*.86),(0,0,i*36+7)): g.box('metal',(rf*.1,rf*.72,.012),(0,rf*.58,0))
    else:
        g.aile([(0,zf-.55,yf-.62,.42,.12),(0,zf-.75,yf,.62,.14),(0,zf-.25,yf+hd,.42,.10)],'peint',16,False,0,14)
        with g.at((.22,yf+.05,-zf),(0,90,0)): g.cyl('gris2',.07,-.22,.05,16);[g.box('pale',(.13,rf*2,.018),(0,0,.03)),g.box('bout',(.132,rf*.24,.02),(0,rf*.88,.03)),g.box('bout',(.132,rf*.24,.02),(0,-rf*.88,.03))]
    if emp: ze,ye,be,ce,pl=emp;g.aile([(0,ze,ye,ce,.10),(be/2,ze+.05,ye,ce*.9,.10)],'peint',14,True,0,8);[g.aile([(sg*be/2,ze-.05,ye-pl*.4,ce*1.1,.08),(sg*be/2,ze+.15,ye+pl*.6,ce*.7,.08)],'peint',12,False,0,5) for sg in(-1,1) if pl]
    if patins:
        x,ys,z0,z1,zs=patins;[g.tube('gris2',(sg*x,ys,-z0),(sg*x,ys,-z1),.045,14) for sg in(-1,1)];[g.tube('gris2',(sg*x,ys,-z0),(sg*x,ys+.16,-z0+.22),.04,12) for sg in(-1,1)]
        for q in zs:
            for sg in(-1,1): P=[(sg*x,ys,-q),(sg*x*.93,ys+.22,-q),(sg*x*.55,float(g.f[1](q))+.03,-q)];[g.tube('gris2',P[i],P[i+1],.04,12) for i in(0,1)]
def as50(g):
    def p(z,y,x,po):
        d=np.maximum.reduce([-.28-y+.0*z,.42-z-(y+.28)*-.75*0,z-(2.05+.15*(y)),y-.88]);d=np.maximum(d,.30-z);po(d,NO);po(np.maximum(np.abs(x)-.035,d-.01),BL);po(np.maximum(np.abs(z-(1.28-.45*(y+.1)))-.045,d-.01),BL);d2=rr(z,y,2.62,.28,.78,.80,.12);po(d2,NO);po(np.abs(rr(z,y,1.72,.0,.9,1.45,.15))-.008,(.6,.62,.64));po(rr(z,y,1.0,-.62,.5,.26,.12),NO)
    helico(g,10.6,[(0,-.42),(.12,-.12),(.55,.30),(1.3,.80),(2.0,.97),(3.2,.98),(4.0,.80),(4.8,.52),(7.5,.45),(10.6,.42)],[(0,-.42),(.12,-.58),(.6,-.82),(1.4,-.95),(3.2,-.95),(4.0,-.62),(4.9,-.02),(7.5,.12),(10.6,.20)],[(0,.01),(.12,.24),(.6,.62),(1.4,.88),(3.0,.90),(3.9,.62),(4.9,.27),(7.5,.18),(10.6,.10)],p,(3.05,1.78,5.345,3,.35),(10.15,.55,.93,1.05),(1.05,-1.62,.9,4.1,(1.6,3.3)),(3.45,.84,(1.25,1.25,3.6)),(8.35,.28,2.5,.42,0),tail='rot',exp=2.4)
J['AS50']=as50
def g2ca(g):
    def p(z,y,x,po):
        d=np.maximum.reduce([-.30-y,.16-z,z-(1.95+.25*y),y-.72]);po(d,NO);po(np.maximum(np.abs(z-(1.22-.35*y))-.04,d-.01),BL);po(np.maximum(np.abs(x)-.0,d+9),BL)
    helico(g,5.75,[(0,-.35),(.08,-.12),(.4,.32),(.95,.70),(1.5,.80),(2.2,.74),(2.9,.50),(3.6,.36),(5.75,.42)],[(0,-.35),(.08,-.52),(.45,-.70),(1.2,-.78),(2.2,-.72),(2.9,-.30),(3.5,.02),(5.75,.18)],[(0,.01),(.08,.20),(.45,.52),(1.1,.64),(2.1,.60),(2.8,.36),(3.6,.16),(5.75,.09)],p,(2.05,1.42,3.6,3,.18),(5.45,.42,.30,.55),(.82,-1.28,.45,2.75,(.95,2.2)),(2.3,.60,(.80,.80,2.3)),(4.75,.36,1.35,.26,0),exp=2.3)
J['G2CA']=g2ca
def h175(g):
    def p(z,y,x,po):
        vitre(z,y,x,po,.75,2.55,-.05,1.0,.35,[(1.65,-.45,.07)],.06,0);po(rr(z,y,.95,-.55,.55,.3,.13),NO);hublots(z,y,po,3.55,5,.92,.38,.72,.66,.16);porte(z,y,po,3.7,.05,1.55,1.75,.2);porte(z,y,po,2.2,.0,.95,1.7,.2)
    helico(g,14.4,[(0,-.62),(.15,-.28),(.7,.05),(1.3,.62),(2.1,1.08),(3.2,1.18),(7.2,1.18),(8.6,1.02),(10,.92),(14.4,1.05)],[(0,-.62),(.15,-.85),(.8,-1.08),(2,-1.18),(7.0,-1.15),(8.4,-.55),(9.8,.12),(14.4,.45)],[(0,.01),(.15,.35),(.8,.86),(2,1.12),(6.8,1.14),(8.4,.70),(10,.34),(14.4,.18)],p,(5.1,2.62,7.4,5,.46),(13.75,1.05,1.22,1.55),None,(5.6,1.12,(2.0,1.85,6.2)),(12.9,.95,3.0,.6,.0),tail='rot',exp=2.8)
    [g.ellip('peint',(sg*1.12,-.78,-6.4),(.75,.75,2.7)) for sg in(-1,1)]
J['EC75']=h175
def h160(g):
    def p(z,y,x,po):
        vitre(z,y,x,po,.55,2.6,-.12,.95,.55,[(1.65,-.5,.07)],.06,0);po(rr(z,y,.8,-.52,.6,.3,.13),NO);hublots(z,y,po,3.55,3,1.02,.32,.86,.72,.2);porte(z,y,po,3.55,.02,1.5,1.65,.2);porte(z,y,po,2.15,.0,.95,1.6,.2)
    helico(g,12.7,[(0,-.60),(.15,-.30),(.7,.15),(1.3,.65),(2.1,1.02),(3.2,1.10),(5.6,1.08),(7.0,.92),(8.4,.80),(12.7,1.0)],[(0,-.60),(.15,-.82),(.8,-1.02),(2,-1.10),(5.4,-1.05),(6.8,-.45),(8.2,.18),(12.7,.50)],[(0,.01),(.15,.34),(.8,.82),(2,1.05),(5.2,1.06),(6.8,.62),(8.4,.30),(12.7,.17)],p,(4.35,2.35,6.7,5,.42),(12.35,1.05,.62,1.25),None,(4.8,1.02,(1.85,1.7,5.4)),None,exp=2.7)
    g.aile([(0,10.6,1.05,.85,.1),(1.75,10.8,1.02,.62,.1)],'peint',14,True,0,8);g.tube('peint',(0,.9,-10.9),(0,1.9,-10.9),.05);g.aile([(0,10.55,1.95,.75,.1),(1.3,10.75,1.98,.55,.1)],'peint',14,True,0,8);[g.aile([(sg*1.3,10.75,1.98,.55,.1),(sg*1.75,10.8,1.02,.62,.1)],'peint',12,False,0,5) for sg in(-1,1)];[g.ellip('peint',(sg*1.02,-.75,-5.0),(.6,.62,2.2)) for sg in(-1,1)]
J['H160']=h160
if __name__=='__main__':
    for k in sys.argv[2:] or J: g=A();J[k](g);g.ecrit(sys.argv[1]+'/'+k.lower()+'.glb')
