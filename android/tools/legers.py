#!/usr/bin/env python3
"""Avions légers dessinés d'après leurs dimensions réelles (Van's RV, Cessna à aile haute, Bonanza à dérive classique, Grumman), sur la base de avion.py.
   python3 tools/legers.py <dossier x3d> [CODES...]"""
import sys,math
import avion as V
from avion import A,verriere,vitre,rr,NO,BL
import numpy as np
J={}
def mono(g,**a):
    """longueur hors tout, casserole comprise ; la dérive finit exactement à la queue, l'empennage est placé par rapport à elle"""
    L=a['L']-a['hel'][3];z,c,t,h,f=a['der'];n=L-t-math.tan(math.radians(f))*h;e=list(a['emp']);e[0]+=n-z;V.mono(g,**dict(a,L=L,der=(n,c,t,h,f),emp=tuple(e)));g.dz=n-z
GL=(.55,.57,.6)
def carreau(z,y,po,z0,z1,yl,yu,a=0,b=0,r=.05):
    """vitre latérale : bords avant et arrière inclinés de a et b"""
    d0=(z0+a*(y-yl)-z)/math.hypot(1,a);d1=(z-z1-b*(y-yl))/math.hypot(1,b);h=(yl+yu)/2;dy=np.abs(y-h)-(yu-yl)/2+r;dx=np.maximum(d0,d1)+r
    d=np.hypot(np.maximum(dx,0),np.maximum(dy,0))+np.minimum(np.maximum(dx,dy),0)-r;po(d-.018,GL);po(d,NO)
def cabine(za,yl,yu,zp,k,cotes,yh=None):
    """pare-brise de za au montant (zp en bas, incliné de k) et vitres latérales [(z0,z1,yl,yu,a,b)]"""
    def f(z,y,x,po):
        d=np.maximum.reduce([yl-y,y-(yh or yu),za-z,z-zp-k*(y-yl)]);po(d-.02,GL);po(d,NO);po(np.maximum(np.abs(x)-.016,d-.01),BL)
        for c in cotes: carreau(z,y,po,*c)
    return f
def rect(b,z,y,c,di,t=.135,saumon=1.):
    """aile rectangulaire à saumon court, comme les RV"""
    k=math.tan(math.radians(di));h=b/2;return [(.2,z,y,c,t),(h-.12,z,y+k*(h-.3),c,t),(h-.04,z+.03,y+k*(h-.2),c*.95*saumon,t*.8),(h,z+.12,y+k*(h-.2)+.015,c*.80,t*.45)]
def cessna(b,z,y,c0,xk,c1,di=1.7,t=.12):
    """aile haute : partie centrale droite, puis effilée par le bord de fuite et un peu l'avant"""
    k=math.tan(math.radians(di));h=b/2;return [(0,z,y,c0,t),(.5,z,y,c0,t),(xk,z,y+k*xk,c0,t),(h-.18,z+.13,y+k*(h-.18),c1,t*.92),(h-.05,z+.17,y+k*h,c1*.9,t*.75),(h,z+.27,y+k*h-.01,c1*.66,t*.45)]
def haubans(g,xb,zb,yb,xh,zh,yh,c=.13):
    for s in(-1,1): g.aile([(s*xb,zb,yb,c,.32),(s*xh,zh,yh,c,.32)],'peint',12,False,0,6)
def lames(g,R,z,x,ys,r,tq=None,yb=-.7,sabots=False):
    """train à lames ; tq=(z,y,rayon) roulette de queue, ou (z,y,rayon,1) roue avant"""
    for s in(-1,1):
        g.aile([(s*R*.45,z,yb*R,.16,.22),(s*x*.92,z+.02,ys+r*.55,.11,.24)],'peint',10,False,0,8);g.roue((s*x,ys,-z-.06),r)
        if sabots: g.ellip('peint',(s*x,ys+r*.30,-z-.12),(r*.95,r*1.6,r*4.2))
    if tq and len(tq)==3: g.tube('metal',(0,tq[1]+.30,-tq[0]+.28),(0,tq[1]+.03,-tq[0]),.02);g.roue((0,tq[1],-tq[0]),tq[2])
    elif tq:
        g.tube('chrome',(0,tq[1]+.55,-tq[0]-.05),(0,tq[1],-tq[0]),.032);g.roue((0,tq[1],-tq[0]),tq[2])
        if sabots: g.ellip('peint',(0,tq[1]+tq[2]*.3,-tq[0]-.05),(tq[2]*.95,tq[2]*1.6,tq[2]*4))
# ── Van's RV : aile rectangulaire, verrière bulle ──
def rv(k,L,b,c,za,zb,D=1.12,lw=1.,nez=False,pales=2,zl=1.55,fh=.92,fc=(1.0,.62),eb=2.9,mon=((.62,.28,.05),),cap=.46,H=1.0,zt=2.4,vit=None,sab=True,yl=.20,R=.93):
    def f(g):
        Q=D/2;zf=L-fc[1]-math.tan(math.radians(27))*fh
        mono(g,L=L,b=b,D=D,za=za,zr=za+.62,zq=zb-.45,ail=(zl,c,c,0,3.5,-Q*.70),emp=(zf-.32,.86,.52,eb,9,0,.10),der=(zf,fc[0],fc[1],fh,27),hel=(R,pales,.14,.30,.13,90 if pales==2 else 30),vit=vit or verriere(za-.05,zb,yl,1.35,[(za+w,i,e) for w,i,e in mon]),hub=[],por=[],cap=cap,H=H,lw=lw,exp=2.3,plan=rect(b,zl,-Q*.70,c,3.5))
        lames(g,Q,1.30 if not nez else zl+c*.68,.98,-1.06,.17,(L-.55,-.42,.075) if not nez else (.62,-1.06,.145,1),yb=-.8,sabots=sab)
        for s in(-1,1): g.tube('echap',(s*.16,-Q*.86,-1.15),(s*.16,-Q*1.08,-1.62),.03,12)
    J[k]=f
rv('RV6',6.10,7.01,1.47,1.72,3.42,fh=.84,fc=(.92,.56),eb=2.62,mon=((.60,.30,.055),),R=.91)
rv('RV7',6.22,7.62,1.47,1.76,3.62,fh=.98,fc=(1.02,.66),eb=2.96,mon=((.72,.30,.055),),D=1.14,R=.93)
rv('RV8',6.30,7.32,1.47,1.82,4.25,lw=.76,fh=.98,fc=(1.02,.66),eb=2.96,mon=((.62,.25,.045),),yl=.16,H=1.12,cap=.44,D=1.12,R=.94)
rv('RV9',6.20,8.53,1.35,1.76,3.62,nez=True,fh=.98,fc=(1.02,.66),eb=3.2,mon=((.72,.30,.055),),D=1.14,R=.93)
rv('RV14',6.55,8.23,1.42,1.80,3.80,nez=True,fh=1.02,fc=(1.05,.68),eb=3.2,lw=1.06,mon=((.74,.30,.055),),D=1.18,R=.95,pales=3)
def rv10(g):   # quatre places, toit et portes papillon
    b=9.65;L=7.32;c=1.42;zl=1.95;Q=.66;zf=L-.75-math.tan(math.radians(27))*1.08
    mono(g,L=L,b=b,D=1.32,za=1.82,zr=2.72,zq=4.05,ail=(zl,c,c,0,4.5,-Q*.70),emp=(zf-.35,1.02,.62,3.6,9,0,.10),der=(zf,1.15,.75,1.08,27),hel=(1.0,2,.15,.32,.14,90),
      vit=cabine(1.72,.22,.60,2.28,.95,[(2.38,3.28,.12,.55,.75,-.02),(3.36,4.22,.12,.52,.02,-.75)],.56),hub=[],por=[(2.98,.05,1.42,1.05)],cap=.46,H=1.02,exp=2.4,plan=rect(b,zl,-Q*.70,c,4.5))
    lames(g,Q,zl+c*.7,1.12,-1.18,.18,(.78,-1.18,.16,1),yb=-.8,sabots=True)
J['RV10']=rv10
# ── Bonanza et Debonair à dérive classique, train rentré ──
def bonanza(k,L,cotes,zq,zf,portes):
    def f(g):
        mono(g,L=L,b=10.09,D=1.36,za=2.02,zr=3.05,zq=zq,ail=(2.02,2.13,1.07,0,6,-.50),emp=(zf+.10,1.12,.66,3.71,12,0,.16),der=(zf-.02,1.36,.72,1.22,33),hel=(1.02,3,.17,.36,.15),
          vit=cabine(1.9,.30,.62,2.62,1.05,cotes,.585),hub=[],por=portes,cap=.54,H=1.0,exp=2.45,lw=.86)
        z=2.02;kk=math.tan(math.radians(6))
        for s in(-1,1): g.tube('echap',(s*.22,-.55,-1.55),(s*.22,-.66,-1.95),.04,12)
    J[k]=f
bonanza('BE33',7.85,[(2.72,3.42,.20,.56,.85,0),(3.49,4.12,.20,.55,0,-.1),(4.20,4.72,.22,.52,.1,-.95)],4.35,6.42,[(3.05,.02,.92,1.05)])
bonanza('BE36',8.38,[(2.72,3.42,.20,.56,.85,0),(3.49,4.08,.20,.56,0,0),(4.15,4.78,.20,.55,0,0),(4.85,5.35,.22,.52,0,-.85)],4.98,6.95,[(3.05,.02,.92,1.05),(4.62,.0,1.12,1.0)])
def aa5(g):   # Grumman : aile rectangulaire, verrière coulissante, empennage rectangulaire
    b=9.60;L=6.71;c=1.36;zl=1.92;Q=.61
    mono(g,L=L,b=b,D=1.22,za=1.72,zr=2.55,zq=3.75,ail=(zl,c,c,0,5,-Q*.68),emp=(5.72,.86,.80,2.95,0,0,.12),der=(5.35,1.10,.58,1.12,38),hel=(.95,2,.15,.32,.13,90),
      vit=cabine(1.62,.20,.58,2.32,.75,[(2.42,3.42,.18,.54,.70,0),(3.50,4.20,.18,.51,0,-1.0)],.55),hub=[],por=[],cap=.50,H=1.02,exp=2.35,plan=rect(b,zl,-Q*.68,c,5,saumon=.98))
    lames(g,Q,zl+c*.66,1.24,-1.08,.18,(.88,-1.08,.16,1),yb=-.8,sabots=True)
J['AA5']=aa5
# ── Cessna à aile haute ──
def haut(k,L,b,D,za,zq,cotes,zp,plan,der,emp,hel,train,cap=.36,H=1.08,strut=True,lw=.80,pente=.62,dos=.0,yl=.16,arete=None,exp=2.7,rond=0):
    def f(g):
        Q=D/2;yt=Q*H;yw=yt+.02;zw=plan[0]
        mono(g,L=L,b=b,D=D,za=za,zr=za+.62,zq=zq,ail=(zw,1.6,1.1,0,1.7,yw),emp=emp,der=der,hel=hel,vit=cabine(za-.1,yl,yt-.10,zp,pente,cotes,yt-.055),hub=[],por=[((cotes[0][0]+cotes[0][1])/2+.03,-.06,.92,Q*1.62)],cap=cap,H=H,lw=lw,exp=exp,car=False,rond=rond,dos=dos,plan=cessna(b,zw,yw,plan[1],plan[2],plan[3]))
        if arete: g.aile([(0,arete[0]+g.dz,arete[2],arete[1],.035),(0,arete[0]+g.dz+arete[1]*.62,arete[2]+arete[3],arete[1]*.45,.06)],'peint',12,False,0,8)
        if strut:
            t=math.tan(math.radians(1.7));haubans(g,Q*lw*.92,zw+.50,-Q*.62,plan[2]*.98,zw+.55,yw+t*plan[2]-.07)
        if train: lames(g,Q*lw,*train)
        g.tube('echap',(.14,-Q*.80,-za*.72),(.14,-Q*1.06,-za*.72-.25),.035,12)
    J[k]=f
haut('C170',7.61,10.92,1.28,1.50,3.75,[(2.10,2.92,.12,.555,.42,0),(3.00,3.72,.14,.545,0,-.55)],1.98,(1.86,1.63,2.55,1.12),(6.28,1.10,.62,1.14,16),(6.10,.98,.62,3.25,8,0,.18),(.97,2,.12,.26,.13,90),(1.52,1.16,-1.12,.20,(6.95,-.62,.09)),arete=(5.55,1.5,.22,.32),rond=.34)
haut('C180',7.85,10.92,1.34,1.68,3.95,[(2.26,3.08,.12,.585,.42,0),(3.16,3.90,.14,.575,0,-.45)],2.14,(2.02,1.63,2.60,1.12),(6.38,1.22,.72,1.22,20),(6.33,1.05,.66,3.30,8,0,.18),(1.04,2,.15,.32,.15,90),(1.62,1.18,-1.20,.23,(7.12,-.62,.10)),cap=.42,arete=(5.55,1.6,.24,.30),rond=.22)
haut('C185',7.85,10.92,1.34,1.68,4.25,[(2.26,3.08,.12,.585,.42,0),(3.16,3.86,.14,.58,0,0),(3.93,4.50,.18,.56,0,-.60)],2.14,(2.02,1.63,2.60,1.12),(6.38,1.22,.72,1.24,20),(6.33,1.05,.66,3.30,8,0,.18),(1.03,3,.16,.34,.15),(1.62,1.18,-1.20,.24,(7.12,-.62,.11)),cap=.44,arete=(4.75,2.5,.27,.44),rond=.22)
haut('T206',8.61,10.97,1.46,1.95,4.75,[(2.55,3.36,.12,.64,.42,0),(3.44,4.18,.14,.635,0,0),(4.26,5.05,.16,.62,0,-.60)],2.43,(2.30,1.63,2.60,1.12),(6.95,1.42,.80,1.42,36),(7.10,1.20,.75,3.96,6,0,.14),(1.0,3,.17,.38,.16),(3.32,1.24,-1.30,.22,(1.12,-1.30,.19,1),-.7,True),cap=.42,arete=(5.95,1.75,.32,.36))
haut('T210',8.59,11.20,1.36,2.05,4.75,[(2.60,3.38,.12,.59,.42,0),(3.46,4.14,.14,.585,0,0),(4.22,4.98,.16,.57,0,-.70)],2.48,(2.42,1.75,1.4,1.10),(6.95,1.42,.80,1.30,36),(7.10,1.20,.75,3.96,6,0,.14),(1.02,3,.17,.40,.15),None,cap=.40,strut=False,arete=(5.95,1.75,.28,.34))
if __name__=='__main__':
    for k in sys.argv[2:] or J: g=A();J[k](g);g.ecrit(sys.argv[1]+'/'+k.lower()+'.glb');print(k)
