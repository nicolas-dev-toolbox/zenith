#!/usr/bin/env python3
"""Avions légers dessinés d'après leurs dimensions réelles (Van's RV, Cessna à aile haute, Bonanza à dérive classique, Grumman, bimoteurs Piper, Cessna et Beechcraft, Learjet, Citation I), sur la base de avion.py.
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
# ── bimoteurs ──
def bi(k,mt,carter=1.,**a):
    """mt : (x, z hélice, y, longueur, rayon nacelle, pales, rayon hélice[, échappements de turbine])"""
    def f(g):
        x,zh,y,Ln,Rn,n,Rh=mt[:7];mono(g,prop=False,hel=(0,0,.02,0,0),exp=2.45,**a);c=carter
        for s in(-1,1):
            with g.at((s*x,y,-zh)): g.tour('peint',[(0,Rn*.42),(-Ln*.035,Rn*.66),(-Ln*.12,Rn*.88),(-Ln*.27,Rn),(-Ln*.52,Rn*.93),(-Ln*.8,Rn*.56),(-Ln,Rn*.05)][::-1],36,True);[g.box('fond',(Rn*.42,Rn*.26,.06),(q*Rn*.46,0,-Ln*.052)) for q in(-1,1)] if len(mt)<8 else g.box('fond',(Rn*.7,Rn*.32,.06),(0,-Rn*.62,-Ln*.045))
            g.helice((s*x,y,zh),Rh,n,Rn*.42,Rn*.85,.085*Rh+.05,ph=15+s*8)
            if len(mt)>7: [g.tube('echap',(s*x+q*Rn*.75,y-Rn*.1,-zh-Ln*.16),(s*x+q*Rn*1.25,y+Rn*.05,-zh-Ln*.27),Rn*.2,14) for q in(-1,1)]
            else: g.tube('echap',(s*x+Rn*.5,y-Rn*.72,-zh-Ln*.42),(s*x+Rn*.5,y-Rn*1.02,-zh-Ln*.52),.05,12)
    J[k]=f
def aile2(b,z,y,cr,ct,di,fl=1.,xk=None,ck=None):
    """aile effilée ; xk, ck : cassure (partie centrale entre les moteurs)"""
    k=math.tan(math.radians(di));f=math.tan(math.radians(fl));h=b/2-.06;m=[(xk,z+f*xk,y+k*xk,ck,.14)] if xk else [];return [(.25,z,y,cr,.15)]+m+[(h-.12,z+f*h,y+k*h,ct,.12),(h,z+f*h+ct*.05,y+k*h+.01,ct*.92,.09),(h+.06,z+f*h+ct*.2,y+k*h+.015,ct*.68,.05)]
VT=lambda za,zb,yl,yu,p,m:(za,zb,yl,yu,.45,[(p,-.35,.05)],.04,0)
bi('PA31',(1.92,1.78,-.18,3.1,.41,3,1.02),L=9.94,b=12.40,D=1.52,za=2.30,zr=3.40,zq=5.9,ail=(3.15,2.55,1.05,1,5,-.50),plan=aile2(12.4,3.10,-.50,2.75,1.0,5,1,2.2,2.05),emp=(8.1,1.35,.80,5.52,8,0,.12),der=(8.0,2.0,.95,1.62,36),vit=VT(2.25,3.72,.36,.74,2.78,0),hub=[(4.0,4,.74,.36,.58,.40,.10)],por=[(6.95,.06,.72,1.12)],cap=.40,H=1.08,yn=-.24,nezr=.36)
bi('C414',(2.00,1.95,-.20,3.6,.40,3,.97),L=11.09,b=13.45,D=1.56,za=2.75,zr=3.85,zq=6.5,ail=(3.7,2.2,1.05,1,5,-.52),plan=aile2(13.45,3.70,-.52,2.2,1.05,5,.6),emp=(9.2,1.45,.80,5.2,12,0,.14),der=(9.0,2.35,1.0,1.90,40),vit=VT(2.70,4.15,.36,.76,3.22,0),hub=[(4.55,4,.76,.36,.42,.42,.20)],por=[(7.5,.04,.66,1.15)],cap=.36,H=1.08,yn=-.26,nezr=.34)
bi('C402',(2.00,1.95,-.20,3.3,.40,3,.97),L=11.09,b=13.45,D=1.50,za=2.85,zr=3.90,zq=7.0,ail=(3.7,2.2,1.05,1,5,-.50),plan=aile2(13.45,3.70,-.50,2.2,1.05,5,.6),emp=(9.2,1.45,.80,5.2,12,0,.14),der=(9.0,2.2,1.0,1.85,40),vit=VT(2.80,4.2,.34,.74,3.30,0),hub=[(4.45,5,.70,.34,.55,.42,.08)],por=[(7.95,.04,.80,1.12)],cap=.36,H=1.06,yn=-.24,nezr=.34)
bi('C404',(2.18,2.05,-.18,3.8,.43,3,1.14),L=12.05,b=14.23,D=1.62,za=2.70,zr=3.80,zq=7.6,ail=(3.95,2.3,1.05,1,5,-.54),plan=aile2(14.23,3.95,-.54,2.3,1.05,5,.6),emp=(10.0,1.55,.85,5.8,12,12,.30),der=(9.7,2.5,1.05,2.15,40),vit=VT(2.65,4.1,.38,.80,3.18,0),hub=[(4.40,6,.68,.36,.50,.46,.09)],por=[(8.45,.04,1.0,1.2)],cap=.36,H=1.08,yn=-.26,nezr=.34)
bi('C441',(2.30,1.75,-.16,4.3,.40,4,1.13,1),L=11.89,b=15.04,D=1.62,za=2.65,zr=3.75,zq=7.0,ail=(3.95,2.2,.90,1,5,-.54),plan=aile2(15.04,3.95,-.54,2.25,.90,4,.8),emp=(9.8,1.5,.80,5.8,12,12,.30),der=(9.6,2.4,1.0,2.05,40),vit=VT(2.60,4.05,.38,.80,3.12,0),hub=[(4.50,5,.76,.37,.42,.42,.20)],por=[(8.05,.04,.68,1.2)],cap=.36,H=1.08,yn=-.26,nezr=.34)
bi('BE10',(2.02,2.30,-.20,4.2,.45,4,1.18,1),L=12.17,b=14.0,D=1.66,za=2.55,zr=3.70,zq=7.9,ail=(4.1,2.3,1.05,3,6,-.54),plan=aile2(14.0,4.10,-.54,2.75,1.05,6,1.5,2.05,2.05),emp=(10.6,1.75,.85,6.8,18,0,.20),der=(9.9,2.7,1.15,2.45,38),vit=VT(2.50,4.05,.40,.82,3.10,0),hub=[(4.55,6,.72,.37,.40,.40,.20)],por=[(9.0,.05,.70,1.25)],cap=.42,H=1.1,yn=-.26,nezr=.36)
# ── jets d'affaires (gabarit de avion.py) ──
def ej(k,*a,**b): V.ej(k,*a,**b);J[k]=V.J[k]
VJ=V.V
ej('LJ31',14.83,(2.5,1.55,1.95,45),(1.30,.75,4.48,25),D=1.63,za=2.25,zr=3.25,ail=(6.55,2.45,.95,13.2,13,2.5,-.74,.85),mot=(8.75,2.35,.48,1.36,.42),vit=VJ(2.23,3.8,.28,.69,.35,[(2.85,-.25,.05)]),hub=(4.85,5,.78,.29,.36,.40,.17),por=[(4.05,-.02,.62,1.2)],qu=.62)
ej('LJ55',16.80,(2.6,1.6,2.15,45),(1.35,.75,4.48,25),D=1.88,haut=1.08,za=2.35,zr=3.55,ail=(7.35,2.75,1.0,13.2,13,2.5,-.86,1.15),mot=(10.4,2.6,.52,1.56,.46),vit=VJ(2.33,4.05,.33,.82,.4,[(3.0,-.28,.05)]),hub=(5.3,6,.82,.33,.38,.42,.18),por=[(4.5,-.02,.68,1.35)])
def lj31(g,f=J['LJ31']):   # quilles sous la queue
    f(g)
    for q in(-1,1): g.aile([(q*.12,12.3,-.12,1.9,.05),(q*.62,13.0,-.62,1.0,.05)],'peint',12,False,0,4)
J['LJ31']=lj31
def vieux(k,L,n,ail,zm):   # Learjet 24 et 25 : réacteurs simple flux, réservoirs de bout d'aile
    def f(g):
        dr=(V.queue(L,1.95,43,1.3,.72,4.47,25),2.35,1.4,1.95,43)
        V.jet(g,L=L,D=1.60,za=2.35,zr=3.35,pw=0,ail=(ail,2.75,1.45,10.35,13,2.5,-.72,0),emp=T(None,1.3,.72,4.47,25),der=dr,mot=(zm,2.15,.37,1.24,.44),vit=VJ(2.33,3.9,.28,.68,.35,[(2.95,-.25,.05)]),hub=(4.95,n,.78,.29,.38,.36,.16),por=[(4.15,-.02,.62,1.2)],qu=.60)
        for s in(-1,1): g.ellip('peint',(s*5.15,-.47,-(ail+1.55)),(.52,.52,4.1));g.aile([(s*5.20,ail+2.75,-.47,.62,.06),(s*5.36,ail+2.95,-.40,.42,.06)],'peint',12,False,0,4)
    J[k]=f
T=V.T
vieux('LJ24',13.18,2,5.75,7.55);vieux('LJ25',14.50,4,6.55,8.75)
def c500(g):
    L=13.26;V.jet(g,L=L-.12,D=1.5,za=2.05,zr=3.1,pw=0,ail=(5.05,2.1,.95,14.35,1.5,4,-.68,0),emp=V.Cr(None,1.45,.78,5.85,6,9,.08),der=(9.75,2.4,1.15,2.35,33),mot=(7.55,2.15,.44,1.26,.36),vit=VJ(2.03,3.6,.27,.64,.35,[(2.67,-.25,.045)]),hub=(4.45,4,.78,.26,.36,.36,.17),por=[(3.75,-.02,.6,1.15)],qu=.60)
J['C500']=c500
ej('GA7C',33.48,(4.3,2.8,3.75,41),(2.6,1.3,11.4,35),D=2.55,za=2.2,zr=3.65,ail=(13.0,6.1,1.45,31.0,36,3,-1.15,1.7),mot=(22.7,5.0,.98,2.42,.62),vit=VJ(2.18,4.25,.42,1.06,.4,[(2.95,-.3,.06),(3.6,-.3,.055)]),hub=(6.35,10,1.55,.45,.68,.5,.24),por=[(5.35,-.1,.9,1.8)],qu=.68)
if __name__=='__main__':
    for k in sys.argv[2:] or J: g=A();J[k](g);g.ecrit(sys.argv[1]+'/'+k.lower()+'.glb');print(k)
