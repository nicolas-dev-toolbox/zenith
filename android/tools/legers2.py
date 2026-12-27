#!/usr/bin/env python3
"""Avions légers, d'école, de voltige et bimoteurs, deuxième série, dessinés d'après leurs dimensions réelles, sur la base de avion.py et legers.py.
   python3 tools/legers2.py <dossier x3d> [CODES...]"""
import sys,math
import numpy as np
import avion as V
from avion import A,verriere,vitre,rr,NO,BL
from legers import cabine,carreau,rect,cessna,haubans,lames,aile2,VT,ej,VJ
t_=lambda d:math.tan(math.radians(d))
J={}
def M(g,L,hel=None,der=None,emp=None,**a):
    """L hors tout, casserole comprise ; der (corde, sommet, hauteur, flèche) finit à la queue ; emp (recul du bord d'attaque depuis la queue, corde, bout, envergure, flèche, dièdre, y)"""
    lo=hel[3] if hel else 0;L=L-lo;c,t,h,f=der;n=L-t-t_(f)*h;V.mono(g,L=L,hel=hel or(0,0,.02,0,0),prop=bool(hel),der=(n,c,t,h,f),emp=(L-emp[0],)+tuple(emp[1:]),**a);g.LL=L;g.nd=n
def plan_rond(z,c,ct,l,fl,r,av=.55,ar=.40,n=9,ep=(.09,.05)):
    """contour à sommet arrondi : [(distance, bord d'attaque, corde, épaisseur)] ; r : part arrondie, av et ar : ce que perdent les deux bords"""
    o=[];f=t_(fl)
    for u in np.r_[0,.12,np.linspace(.3,1-r,3),1-r+r*np.sin(np.linspace(.18,1.5,n))]:
        q=max(0,(u-1+r)/r);k=1-math.sqrt(max(0,1-q*q));w=np.interp(u,[0,1],[c,ct]);a=z+f*l*u+av*ct*k;o.append((l*u,a,max(w-(av+ar)*ct*k,.05),ep[0]+(ep[1]-ep[0])*q))
    return o
def MR(g,L,hel,der,emp,rond=.5,**a):
    """comme M, avec dérive et plan horizontal arrondis"""
    c,t,h,f=der;L1=L-hel[3];M(g,L,hel,(.12,.12,.01,0),(.6,.1,.1,.02,0,0,emp[6]),**a);n=L1-t-t_(f)*h;y=float(g.f[0](min(n+c*.3,L1*.97)))-.05
    g.aile([(0,n-.32*c,y-.02,c*1.32,.05)]+[(0,z,y+d+.03,k,e) for d,z,k,e in plan_rond(n,c,t,h,f,rond)],sym=False,camb=0)
    e=emp;b=e[3]/2;k=t_(e[5]);g.aile([(d,z,e[6]+k*d,q,ep) for d,z,q,ep in plan_rond(L1-e[0],e[1],e[2],b,e[4],min(rond,.42))],camb=0)
def roues(g,R,z,x,ys,r,tq=None,yb=-.7,sabots=False):
    """lames, avec une roulette de queue vraiment fixée sous le fuselage"""
    if tq and len(tq)==3:
        lames(g,R,z,x,ys,r,None,yb,sabots);a,y,q=tq;a0=a-.42;y0=float(g.f[1](a0))+.03;g.tube('metal',(0,y0,-a0),(0,y+q*1.2,-a+.04),.022);g.tube('metal',(0,y+q*1.2,-a+.04),(0,y,-a),.016);g.roue((0,y,-a),q)
    else: lames(g,R,z,x,ys,r,tq,yb,sabots)
def toile(b,z,y,c,di=1.,t=.12,r=.55,sw=0.):
    """aile rectangulaire entoilée à bouts arrondis"""
    k=t_(di);h=b/2;S=[(0,z,y,c,t),(h-r,z,y+k*(h-r),c,t)]
    return S+[(h-r+r*math.sin(q),z+c*.42*(1-math.cos(q))*.9,y+k*h,max(c*(math.cos(q)*.80+.20)*(1 if q<1.4 else .8),.1),t*(.5+.5*math.cos(q))) for q in np.linspace(.35,1.5,7)]
def carree(b,z,y,c,di=1.,t=.13,c1=None,fl=0):
    """aile droite à bouts presque carrés"""
    k=t_(di);h=b/2;c1=c1 or c;f=t_(fl);return [(0,z,y,c,t),(h-.10,z+f*h,y+k*h,c1,t*.95),(h-.02,z+f*h+.02,y+k*h,c1*.97,t*.7),(h,z+f*h+.07,y+k*h,c1*.86,t*.4)]
def haut(k,L,b,D,za,zq,cotes,zp,zw,plan,der,emp,hel,train,cap=.36,H=1.08,lw=.80,pente=.62,yl=.16,arete=None,exp=2.7,rond=0,strut=None,sab=False,extra=None,dos=0,di=1.,por=True,ech=True,toit=False):
    """aile haute ; plan = stations de l'aile (y à partir du toit), strut (x, corde, double)"""
    def f(g):
        Q=D/2;yt=Q*H;yw=yt+.02
        (MR if rond else M)(g,L,hel,der,emp,b=b,D=D,za=za,zr=za+.62,zq=zq,ail=(zw,1.5,1.1,0,di,yw),vit=cabine(za-.1,yl,yt-.10,zp,pente,cotes,yt-.055),hub=[],por=[((cotes[0][0]+cotes[0][1])/2+.03,-.06,.92,Q*1.62)] if por else [],cap=cap,H=H,lw=lw,exp=exp,car=False,dos=dos,**({'rond':rond} if rond else {}),plan=plan(yw))
        if arete: z,c,y,h=arete;g.aile([(0,z,y,c,.035),(0,z+c*.62,y+h,c*.45,.06)],'peint',12,False,0,8)
        if strut:
            x,c,dbl=strut;t=t_(di);haubans(g,Q*lw*.90,zw+.42,-Q*.62,x,zw+.42,yw+t*x-.06,c)
            if dbl:haubans(g,Q*lw*.90,zw+.50,-Q*.62,x,zw+1.12,yw+t*x-.06,c*.8)
        if train: roues(g,Q*lw,*train,sabots=sab)
        if ech: g.tube('echap',(.12,-Q*.80,-za*.72),(.12,-Q*1.06,-za*.72-.25),.035,12)
        if extra: extra(g)
    J[k]=f
def cylindres(z,x,y,r=.10):
    """têtes de cylindres à l'air, de part et d'autre du capot"""
    def f(g):
        for s in(-1,1):
            for q in(0,.24): g.ellip('gris2',(s*x,y,-(z+q)),(r*2.2,r*1.5,r*2.0));g.tube('echap',(s*x*.9,y-.08,-(z+q)),(s*x*.75,y-.26,-(z+q)-.08),.018,8)
    return f
# Aeronca Champion : deux places en tandem, fuselage haut et étroit, capot rond, dérive ronde
haut('CH7A',6.55,10.67,1.28,1.38,3.55,[(1.98,2.72,.06,.56,.30,0),(2.80,3.62,.08,.55,0,-.42)],1.86,1.62,lambda y:toile(10.67,1.62,y,1.52,1.4,.12,.62),(1.02,.62,1.06,18),(1.02,.92,.62,3.05,10,0,.10),(.92,2,.11,.22,.12,90),(1.42,.92,-1.12,.21,(6.12,-.52,.08)),cap=.40,lw=.60,pente=.50,yl=.10,rond=.62,strut=(2.75,.12,True),exp=2.5,di=1.4)
# Piper PA-11 : le Cub à capot fermé ; aile à bouts ronds, long vitrage, dérive ronde
haut('PA11',6.83,10.74,1.20,1.30,3.70,[(1.86,2.62,.02,.54,.26,0),(2.68,3.28,.02,.54,0,0),(3.34,3.85,.10,.52,0,-.55)],1.76,1.55,lambda y:toile(10.74,1.55,y,1.60,1.2,.12,.80),(1.05,.62,1.02,20),(1.08,1.02,.66,2.90,12,0,.06),(.92,2,.10,.20,.12,90),(1.36,.90,-1.08,.21,(6.42,-.48,.08)),cap=.34,lw=.62,pente=.45,yl=.06,rond=.68,strut=(2.85,.12,True),exp=2.9,extra=cylindres(.62,.40,.02),di=1.2)
# Aviat Husky : capot long, vitrage jusque derrière l'aile, bouts d'aile carrés, grandes roues
haut('HUSK',6.88,10.82,1.24,1.58,3.95,[(2.14,2.98,.0,.56,.34,0),(3.05,3.62,.02,.56,0,0),(3.69,4.25,.10,.54,0,-.62)],2.02,1.80,lambda y:carree(10.82,1.80,y,1.60,1.0,.13),(1.15,.62,1.16,26),(1.10,1.02,.66,3.20,12,0,.10),(.97,2,.14,.28,.14,90),(1.60,1.00,-1.20,.27,(6.45,-.52,.09)),cap=.42,lw=.62,pente=.50,yl=.04,rond=.34,strut=(2.95,.12,True),exp=2.7)
# Maule M-4 : quatre places, trois vitres, dérive haute arrondie, aile courte à bouts relevés
haut('M4',6.71,9.40,1.28,1.52,3.85,[(2.10,2.86,.10,.56,.40,0),(2.94,3.56,.10,.56,0,0),(3.63,4.18,.14,.54,0,-.70)],2.00,1.86,lambda y:carree(9.40,1.86,y,1.60,1.0,.135),(1.25,.66,1.24,24),(1.12,1.05,.66,3.20,10,0,.12),(.97,2,.13,.26,.14,90),(1.60,1.08,-1.16,.24,(6.28,-.55,.09)),cap=.40,lw=.78,yl=.12,rond=.42,strut=(2.55,.13,True),exp=2.7,arete=(4.75,1.35,.26,.26))
# Cessna 162 : petit biplace à train tricycle, une grande porte, lunette arrière, dérive en flèche
haut('C162',6.95,9.14,1.28,1.42,3.05,[(2.02,2.86,.06,.56,.52,0),(2.95,3.52,.14,.54,0,-.80)],1.86,1.86,lambda y:cessna(9.14,1.86,y,1.38,2.5,1.02,1.5),(1.15,.60,1.28,36),(1.02,.92,.62,2.92,4,0,.12),(.84,2,.13,.30,.12,90),(2.82,1.05,-1.16,.19,(.78,-1.16,.16,1),-.7),cap=.38,lw=.86,yl=.12,strut=(2.35,.13,False),exp=2.6,sab=True,arete=(4.85,1.5,.18,.26),di=1.5)
# Cessna 170 : quatre places, train classique, dérive ronde à arête
haut('C170',7.61,10.97,1.28,1.50,3.75,[(2.10,2.92,.12,.555,.42,0),(3.00,3.72,.14,.545,0,-.55)],1.98,1.86,lambda y:cessna(10.97,1.86,y,1.63,2.55,1.12),(1.28,.66,1.20,20),(1.12,1.02,.66,3.25,8,0,.14),(.97,2,.12,.26,.13,90),(1.52,1.16,-1.12,.20,(6.95,-.62,.09)),cap=.36,rond=.55,strut=(2.50,.14,False),arete=(5.25,1.5,.24,.30),di=1.7)
# ── aile basse ──
def bas(k,L,b,D,za,zr,zq,plan,der,emp,hel,vit,train=None,sab=True,yw=None,extra=None,**a):
    def f(g):
        Q=D/2;y=-Q*.68 if yw is None else yw;P=plan(y);M(g,L,hel,der,emp,b=b,D=D,za=za,zr=zr,zq=zq,ail=(P[0][1],P[0][3],1,0,5,y),vit=vit,hub=[],plan=P,**dict(dict(por=[]),**a))
        if train: roues(g,Q*a.get('lw',1.),*train,yb=-.8,sabots=sab)
        g.tube('echap',(.16,-Q*.80,-za*.74),(.16,-Q*1.05,-za*.74-.25),.035,12)
        if extra: extra(g)
    J[k]=f
# Socata TB-10 : cabine large à portes papillon, dérive en flèche placée devant le plan horizontal
def toba(g):
    b,D,L=9.89,1.34,7.70;Q=D/2;P=carree(b,2.12,-Q*.68,1.22,4.5,.15);lo=.30;Lf=L-lo
    V.mono(g,L=Lf-.42,b=b,D=D,za=1.70,zr=2.72,zq=3.95,ail=(2.12,1.22,1.22,0,4.5,-Q*.68),emp=(Lf-.86,.84,.84,3.20,0,0,.24),der=(5.55,1.45,.66,1.32,43),hel=(.94,2,.15,lo,.13,90),vit=cabine(1.60,.10,.60,2.34,1.02,[(2.42,3.28,.04,.56,.80,0),(3.36,4.22,.06,.54,0,-1.05)],.56),hub=[],por=[(2.93,.0,1.12,1.06)],cap=.44,H=1.0,exp=2.5,plan=P)
    g.aile([(0,4.55,.36,2.2,.03),(0,6.15,.80,.30,.06)],'peint',12,False,0,6);g.ellip('peint',(0,.24,-(Lf-.62)),(.16,.18,1.1));lames(g,Q,3.02,1.14,-1.14,.18,(.92,-1.14,.17,1),yb=-.8,sabots=True)
J['TOBA']=toba
# Beechcraft Skipper : biplace école, vitrage tout autour, plan horizontal au sommet de la dérive
bas('BE77',7.32,9.14,1.22,1.50,2.35,3.10,lambda y:carree(9.14,2.02,y,1.32,6,.15),(1.15,.78,1.30,30),(.9,.86,.86,3.00,0,0,0),(.91,2,.14,.30,.13,90),cabine(1.40,.10,.56,2.04,.95,[(2.12,2.98,.04,.52,.72,0),(3.06,3.95,.12,.50,0,-1.35)],.52),(3.10,1.18,-1.06,.18,(.88,-1.06,.16,1)),sab=False,cap=.40,H=1.02,exp=2.5,por=[(2.62,-.04,.98,.98)],ty='T',dos=-.10)
# Zodiac CH 601 XL : aile effilée épaisse, verrière bulle, gouverne de direction d'une pièce
bas('CH60',6.10,8.23,1.16,1.55,2.30,3.00,lambda y:[(.45,1.98,y,1.62,.15),(4.0,2.18,y+.42,1.08,.14),(4.09,2.22,y+.43,1.02,.09),(4.115,2.28,y+.43,.86,.05)],(.82,.52,1.02,18),(.96,.82,.62,2.60,4,0,.12),(.84,3,.13,.28,.11),verriere(1.42,3.72,.16,1.2,[(2.12,.25,.045)]),(3.05,.98,-1.06,.17,(.82,-1.06,.15,1)),cap=.40,H=1.0,exp=2.9)
# Grob G 120 : biplace côte à côte en composite, grande verrière, train rentré, hélice tripale
bas('G120',8.11,10.18,1.24,1.82,2.85,3.75,lambda y:[(.40,2.35,y,1.55,.15),(4.7,2.58,y+.40,1.02,.13),(4.95,2.66,y+.42,.90,.10),(5.05,2.80,y+.43,.66,.06),(5.09,2.95,y+.435,.42,.04)],(1.32,.72,1.36,32),(1.10,1.00,.68,3.30,5,0,.12),(.95,3,.16,.36,.15),verriere(1.72,4.55,.18,1.35,[(2.55,.30,.05)]),cap=.46,H=1.02,exp=2.3)
# Socata TB 30 Epsilon : biplace en tandem, verrière en gouttes, train rentré
bas('TB30',7.59,7.92,1.18,2.15,2.90,4.35,lambda y:[(.35,2.55,y,1.55,.15),(3.75,2.72,y+.34,.96,.13),(3.90,2.78,y+.35,.84,.09),(3.96,2.90,y+.355,.60,.05)],(1.30,.66,1.28,38),(1.05,.98,.62,3.20,6,0,.06),(.99,2,.16,.38,.15,90),verriere(2.05,4.95,.14,1.6,[(2.72,.22,.05),(3.55,.05,.06)]),cap=.42,H=1.18,lw=.80,exp=2.2,dos=-.04)
# Embraer Tucano : turbopropulseur long, deux sièges étagés sous une seule verrière, arête dorsale
def tucano(g):
    L=9.86;y=-.40;lo=.52
    M(g,L,(1.185,3,.20,lo,.20),(1.75,.78,1.62,34),(1.62,1.12,.62,4.66,8,0,.18),b=11.14,D=1.26,za=2.62,zr=3.35,zq=5.35,ail=(3.15,2.1,1.1,2,5.5,y),vit=verriere(2.52,5.85,.18,1.7,[(3.18,.25,.055),(4.25,.05,.06)]),hub=[],por=[],cap=.44,H=1.30,lw=.76,exp=2.1,ech=.70,dos=-.05,plan=[(.35,3.15,y,2.25,.16),(5.3,3.42,y+.47,1.12,.12),(5.48,3.48,y+.485,1.0,.09),(5.57,3.62,y+.49,.70,.05)])
    g.aile([(0,5.6,.26,2.8,.02),(0,7.72,.80,.30,.05)],'peint',12,False,0,8)
J['TUCA']=tucano
# ── voltige ──
def pitts(g):
    L=5.72;D=1.02;Q=D/2;zu,yu,cu=1.62,1.02,1.02;zl,yl=2.05,-.38
    MR(g,L,(.98,2,.15,.30,.14,90),(.86,.50,.92,28),(.92,.86,.58,2.36,14,0,.10),b=5.79,D=D,za=1.72,zr=2.30,zq=3.10,ail=(zl,.96,.96,0,3,yl),vit=verriere(1.95,3.95,.16,1.3,[(2.45,.30,.045)]),hub=[],por=[],cap=.62,H=1.18,lw=.84,exp=2.3,rond=.45,car=False,plan=toile(5.79,zl,yl,.98,3,.12,.32))
    k=t_(6.7);S=toile(6.10,0,yu,cu,0,.12,.34);g.aile([(x,zu-.10+z+k*x,y,c,t) for x,z,y,c,t in S],'voil',22)
    for s in(-1,1):
        for z0,z1 in((zl+.12,zu+.30),(zl+.70,zu+.72)): g.aile([(s*2.12,z0,yl+.12,.13,.22),(s*2.12,z1,yu-.04,.13,.22)],'peint',12,False,0,6)
        for z0,z1 in((1.55,zu+.12),(1.75,zu+.62),(1.98,zu+.16)): g.tube('peint',(s*.32,.34,-z0),(s*.36,yu-.05,-z1),.018,10)
        for a,b_ in(((.42,yl+.02,zl+.30),(2.08,yu-.06,zu+.55)),((.38,yu-.06,zu+.35),(2.08,yl+.12,zl+.40))): g.tube('gris2',(s*a[0],a[1],-a[2]),(s*b_[0],b_[1],-b_[2]),.007,6)
    roues(g,Q*.84,1.42,.72,-1.02,.17,(5.05,-.42,.075),yb=-.8,sabots=True);g.tube('echap',(.14,-.40,-1.15),(.14,-.60,-1.45),.04,12)
J['PTS2']=pitts
def extra(g):
    L=6.94;b=7.39;D=1.06;Q=D/2;y=-.02
    M(g,L,(.99,3,.17,.36,.15),(1.12,.62,1.30,16),(1.02,.92,.56,3.20,9,0,.08),b=b,D=D,za=1.95,zr=2.65,zq=3.75,ail=(1.78,1.7,.9,0,0,y),vit=verriere(2.20,4.55,.14,1.4,[(2.86,.25,.045)]),hub=[],por=[],cap=.60,H=1.16,lw=.80,exp=2.3,car=False,dos=-.02,plan=[(.2,1.78,y,1.78,.15),(b/2-.12,2.42,y,.86,.13),(b/2-.03,2.46,y,.80,.09),(b/2,2.52,y,.64,.05)])
    roues(g,Q*.8,1.62,.92,-1.10,.17,(6.05,-.42,.07),yb=-.8,sabots=True);[g.tube('echap',(s*.16,-.42,-1.2),(s*.16,-.58,-1.55),.035,12) for s in(-1,1)]
J['E300']=extra
# ── bimoteurs légers ──
def bi(k,mt,carter=1.,extra=None,**a):
    """comme legers.bi, avec la queue de M ; mt (x, z hélice, y, longueur, rayon nacelle, pales, rayon hélice[, turbine])"""
    def f(g):
        x,zh,y,Ln,Rn,n,Rh=mt[:7];M(g,**dict(dict(exp=2.45),**a))
        for s in(-1,1):
            with g.at((s*x,y,-zh)): g.tour('peint',[(0,Rn*.42),(-Ln*.035,Rn*.66),(-Ln*.12,Rn*.88),(-Ln*.27,Rn),(-Ln*.52,Rn*.93),(-Ln*.8,Rn*.56),(-Ln,Rn*.05)][::-1],36,True);[g.box('fond',(Rn*.42,Rn*.26,.06),(q*Rn*.46,0,-Ln*.052)) for q in(-1,1)] if len(mt)<8 else g.box('fond',(Rn*.7,Rn*.32,.06),(0,-Rn*.62,-Ln*.045))
            g.helice((s*x,y,zh),Rh,n,Rn*.42,Rn*.85,.085*Rh+.05,ph=15+s*8)
            if len(mt)>7: [g.tube('echap',(s*x+q*Rn*.75,y-Rn*.1,-zh-Ln*.16),(s*x+q*Rn*1.25,y+Rn*.05,-zh-Ln*.27),Rn*.2,14) for q in(-1,1)]
            else: g.tube('echap',(s*x+Rn*.5,y-Rn*.72,-zh-Ln*.42),(s*x+Rn*.5,y-Rn*1.02,-zh-Ln*.52),.05,12)
        if extra: extra(g)
    J[k]=f
# Piper Twin Comanche : fuselage de Comanche, nez pointu, capots plats et fins
bi('PA30',(1.80,1.42,-.26,2.35,.30,2,.91),L=7.67,b=10.97,D=1.26,za=1.92,zr=2.72,zq=4.15,ail=(2.55,1.7,1.0,1,5,-.44),plan=aile2(10.97,2.35,-.44,1.72,1.12,5,1.2),emp=(.92,.86,.62,3.80,5,0,.10),der=(1.15,.60,1.25,32),vit=cabine(1.80,.20,.62,2.42,1.0,[(2.50,3.22,.14,.56,.80,0),(3.30,4.02,.14,.55,0,-.10),(4.10,4.62,.16,.50,.1,-1.0)],.575),hub=[],por=[(2.92,.0,.90,1.02)],cap=.36,H=1.04,yn=-.18,nezr=.40)
# Beechcraft Duchess : plan horizontal au sommet de la dérive, capots ronds
bi('BE76',(1.84,1.52,-.24,2.45,.33,2,.965),L=8.86,b=11.58,D=1.34,za=1.98,zr=2.85,zq=4.35,ail=(2.75,1.5,1.4,0,6,-.46),plan=carree(11.58,2.52,-.46,1.48,6.5,.15),emp=(1.0,1.02,1.02,3.80,0,0,0),der=(1.55,.96,1.52,33),vit=cabine(1.86,.18,.64,2.52,1.0,[(2.60,3.38,.12,.58,.80,0),(3.46,4.22,.12,.57,0,-.05),(4.30,4.92,.16,.52,.05,-1.05)],.595),hub=[],por=[(3.02,.0,.95,1.08)],cap=.36,H=1.04,yn=-.18,nezr=.40,ty='T',dos=-.08)
# Beechcraft Duke : nez très long, grande dérive en flèche à arête, hublots
def duke(g): g.aile([(0,5.55,.44,3.4,.02),(0,8.25,1.02,.35,.05)],'peint',12,False,0,8)
bi('BE60',(1.92,2.02,-.22,3.35,.40,3,.94),extra=duke,L=10.31,b=11.96,D=1.50,za=2.92,zr=3.85,zq=5.75,ail=(3.7,2.3,1.0,1,6,-.52),plan=aile2(11.96,3.62,-.52,2.35,.95,6,4.,1.95,2.0),emp=(1.42,1.28,.72,5.18,14,8,.16),der=(2.05,.86,1.72,43),vit=VT(2.88,4.15,.34,.74,3.32,0),hub=[(4.62,3,.62,.36,.46,.38,.12)],por=[(5.85,.05,.70,1.12)],cap=.38,H=1.06,yn=-.24,nezr=.34)
# Beechcraft Twin Bonanza : fuselage haut et large, aile longue, dérive droite, capots proéminents
bi('BE50',(2.28,1.62,-.20,2.95,.42,3,1.16),L=9.60,b=13.78,D=1.72,za=1.95,zr=2.95,zq=4.95,ail=(2.9,2.4,1.05,1,7,-.60),plan=aile2(13.78,2.72,-.60,2.45,1.05,7,1.5,2.28,2.05),emp=(1.32,1.28,.72,5.50,10,8,.20),der=(1.75,.80,1.62,30),vit=cabine(1.84,.26,.84,2.62,.90,[(2.72,3.58,.22,.76,.70,0),(3.68,4.52,.22,.75,0,0),(4.62,5.35,.24,.70,0,-.80)],.77),hub=[],por=[(4.10,.06,.95,1.30)],cap=.40,H=1.06,yn=-.24,nezr=.44)
# Cessna Crusader : plan horizontal à mi-dérive, quatre vitres carrées, nez pointu
bi('C303',(1.88,1.62,-.18,2.70,.35,3,.94),L=9.27,b=11.90,D=1.50,za=2.22,zr=3.20,zq=5.0,ail=(3.0,1.8,1.0,1,7,-.50),plan=aile2(11.90,2.95,-.50,1.95,1.02,7,1.,1.88,1.72),emp=(1.42,1.15,.72,4.88,12,0,.66),der=(1.95,.90,1.90,38),vit=VT(2.16,3.55,.34,.76,2.62,0),hub=[(3.72,4,.60,.36,.46,.42,.12)],por=[(5.25,.03,.72,1.15)],cap=.36,H=1.06,yn=-.24,nezr=.34)
# Cessna Conquest I : cellule du 421 à turbines, plan horizontal en V ouvert, hublots ronds
bi('C425',(2.05,1.80,-.18,4.0,.37,3,1.19,1),L=10.93,b=13.45,D=1.56,za=2.62,zr=3.70,zq=6.4,ail=(3.7,2.2,1.05,1,5,-.52),plan=aile2(13.45,3.62,-.52,2.2,1.05,5,.6),emp=(1.62,1.45,.80,5.25,12,12,.24),der=(2.35,1.0,1.90,40),vit=VT(2.57,4.02,.36,.76,3.09,0),hub=[(4.45,4,.76,.36,.40,.40,.19)],por=[(7.35,.04,.66,1.15)],cap=.36,H=1.08,yn=-.26,nezr=.34)
# Mitsubishi MU-2 : aile haute courte, réservoirs de bout d'aile, train dans des carénages de flanc
def mu2(g):
    L=12.02;y=.92
    M(g,L,None,(2.45,1.05,2.05,36),(1.75,1.50,.85,4.80,14,0,.20),b=11.3,D=1.74,za=1.55,zr=2.65,zq=8.2,ail=(4.35,1.9,.95,0,0,y),vit=VT(1.50,2.95,.38,.86,2.10,0),hub=[(3.45,7,.72,.34,.40,.42,.15)],por=[(7.75,.0,.80,1.35)],cap=.36,H=1.06,yn=-.30,nezr=.40,exp=2.25,car=False,plan=[(0,4.35,y,1.95,.16),(1.7,4.40,y,1.80,.15),(5.45,4.72,y,.98,.12)])
    for s in(-1,1):
        g.ellip('peint',(s*5.62,y-.05,-5.25),(.56,.56,4.1));g.ellip('peint',(s*.80,-.56,-6.15),(.72,.78,3.6))
        with g.at((s*1.80,y-.12,-2.92)): g.tour('peint',[(0,.17),(-.14,.26),(-.5,.34),(-1.2,.38),(-2.2,.34),(-3.3,.18),(-3.6,.03)][::-1],36,True);g.box('fond',(.30,.14,.06),(0,-.24,-.14))
        g.helice((s*1.80,y-.12,2.92),1.19,4,.17,.34,.16,ph=15+s*8);g.tube('echap',(s*1.80,y-.20,-5.7),(s*1.80,y-.24,-6.4),.15,16)
J['MU2']=mu2
# ── jets ──
def ea50(g):   # Eclipse 500 : très petits réacteurs, petits réservoirs de bout d'aile
    fc,ft,fh,ff=1.95,1.10,1.62,42;ec,et,eb,ef=1.0,.60,4.35,14;L=10.21
    V.jet(g,L=L,D=1.46,za=1.50,zr=2.50,pw=0,ail=(4.15,1.75,.82,11.1,2,4.5,-.66,0),emp=V.T(None,ec,et,eb,ef),der=(V.queue(L,fh,ff,ec,et,eb,ef),fc,ft,fh,ff),mot=(6.45,1.75,.35,1.17,.36),vit=VJ(1.48,3.05,.25,.63,.4,[(2.16,-.28,.045)]),hub=(3.98,3,.82,.24,.46,.36,.16),por=[(3.36,-.03,.62,1.12)],qu=.58)
    for s in(-1,1): g.ellip('peint',(s*5.60,-.29,-5.15),(.28,.28,1.75))
J['EA50']=ea50
# Falcon 20 et 10 : plan horizontal à mi-dérive, aile en flèche
V.e('FA20',L=17.15,D=2.05,za=2.10,zr=3.35,pw=0,ail=(6.35,3.75,1.25,16.3,30,2,-.90,0),emp=V.Cr(None,1.95,.85,6.74,30,0,.36),der=(13.05,3.05,1.25,3.05,40),mot=(10.6,3.15,.58,1.80,.42),vit=VJ(2.08,3.90,.36,.88,.4,[(2.75,-.3,.055),(3.30,-.3,.05)]),hub=(5.30,5,.94,.36,.46,.50,.19),por=[(4.50,-.05,.78,1.50)],qu=.62);J['FA20']=V.J['FA20']
V.e('FA10',L=13.86,D=1.62,za=1.85,zr=2.95,pw=0,ail=(5.25,3.0,.95,13.08,29,2,-.72,0),emp=V.Cr(None,1.55,.70,5.82,30,0,.36),der=(10.45,2.5,1.0,2.45,40),mot=(8.55,2.45,.45,1.44,.36),vit=VJ(1.83,3.42,.28,.70,.4,[(2.42,-.28,.05),(2.92,-.28,.045)]),hub=(4.72,3,.96,.27,.46,.42,.18),por=[(3.98,-.03,.70,1.22)],qu=.61);J['FA10']=V.J['FA10']
# Learjet 40 : le 45 raccourci, un hublot de moins
V.e('LJ40',L=16.92,D=1.75,za=2.5,zr=3.65,pw=0,ail=(6.95,2.5,.95,14.56,15,2.5,-.78,.95),emp=V.T(None,1.35,.75,5.2,25),der=(12.58,2.6,1.65,2.3,45),mot=(10.25,2.5,.50,1.44,.46),vit=VJ(2.48,4.2,.30,.74,.4,[(3.15,-.28,.05)]),hub=(5.4,6,.80,.31,.36,.44,.17),por=[(4.6,-.02,.68,1.3)]);J['LJ40']=V.J['LJ40']
def t38(g):   # Talon : taille de guêpe, prises d'air de flanc, deux tuyères, plan horizontal bas
    L=13.35
    top=[(0,-.24),(.05,-.20),(.7,-.06),(1.9,.14),(2.75,.26),(3.3,.62),(4.2,.86),(5.3,.98),(6.3,.92),(7.4,.66),(8.6,.55),(11,.52),(12.6,.44),(L,.34)]
    bot=[(0,-.24),(.05,-.28),(.7,-.40),(1.9,-.56),(3.5,-.66),(7,-.70),(10,-.70),(12,-.58),(L,-.46)]
    lar=[(0,.01),(.05,.04),(.7,.18),(1.9,.34),(3.3,.42),(5.2,.44),(6.6,.52),(7.8,.60),(9.2,.56),(11,.64),(12.4,.66),(L,.60)]
    def p(z,y,x,po):
        verriere(2.62,7.05,.27,1.5,[(3.30,.45,.05),(4.72,.05,.06)])(z,y,x,po)
        for q in(1.55,8.3,10.6): po(np.abs(z-q)-.007,(.62,.64,.66))
    g.coque(L,top,bot,lar,p,2.3)
    g.aile([(.35,6.95,-.34,3.75,.05),(3.62,9.30,-.34,.92,.045),(3.78,9.44,-.34,.76,.04),(3.85,9.62,-.34,.52,.03)],camb=.005);g.aile([(.35,5.75,-.34,2.4,.03),(.75,7.15,-.34,1.6,.03)],camb=0)
    g.aile([(0,9.2,.42,3.6,.04),(0,10.75,.95,2.35,.05),(0,12.30,2.42,1.02,.045),(0,12.42,2.50,.84,.03)],sym=False,camb=0)
    g.aile([(.50,11.55,-.38,1.95,.05),(1.98,12.62,-.50,.80,.045),(2.10,12.74,-.51,.62,.03)],camb=0)
    for s in(-1,1):
        with g.at((s*.60,-.10,-5.95)):
            g.tour('peint',[(0,.285),(-.35,.315),(-1.6,.335),(-3.6,.26),(-4.6,.06)][::-1],32,True);g.tour('chrome',[(0,.285),(.02,.27),(0,.255)],32,True);g.tour('gris2',[(0,.255),(-.4,.24)],32);g.cyl('fond',.25,-.36,-.35,28)
        with g.at((s*.31,-.06,-13.1)): g.tour('metal',[(0,.33),(-.35,.32),(-.78,.27)],32,True);g.tour('echap',[(-.78,.27),(-.76,.245),(-.40,.24)],32);g.cyl('fond',.24,-.44,-.43,28)
    g.tube('gris2',(0,-.24,-.05),(0,-.24,.55),.016,10)
J['T38']=t38
# ── complément : Cessna 140 et 175, Seminole, Cessna 340, Superjet ──
# Cessna 140 : biplace à train classique, une seule vitre par côté, dérive ronde, aile à bouts arrondis et deux mâts
haut('C140',6.55,10.16,1.18,1.42,3.35,[(1.98,2.78,.08,.52,.42,0),(2.85,3.35,.14,.50,0,-.62)],1.86,1.78,lambda y:toile(10.16,1.78,y,1.52,1.4,.12,.60),(1.10,.58,1.02,18),(1.02,.94,.60,3.05,8,0,.12),(.94,2,.11,.24,.12,90),(1.42,1.04,-1.06,.19,(5.98,-.55,.08)),cap=.36,lw=.80,rond=.50,strut=(2.45,.12,True),exp=2.6,di=1.4)
# Cessna 175 : cellule du 172 des débuts, capot bossu du moteur à réducteur, dérive droite, sans lunette arrière
haut('C175',8.08,11.02,1.32,1.66,4.05,[(2.24,3.06,.12,.575,.42,0),(3.14,3.92,.14,.565,0,-.50)],2.12,2.00,lambda y:cessna(11.02,2.00,y,1.63,2.60,1.12),(1.40,.72,1.30,20),(1.22,1.06,.68,3.40,6,0,.14),(1.06,2,.15,.32,.14,90),(3.10,1.20,-1.18,.20,(.98,-1.18,.17,1),-.7),cap=.50,arete=(5.65,1.55,.25,.24),strut=(2.55,.14,False),di=1.7,sab=True)
# Piper Seminole : cabine du Cherokee, aile à bouts effilés, plan horizontal au sommet de la dérive
bi('PA44',(1.86,1.46,-.26,2.35,.32,2,.94),L=8.41,b=11.77,D=1.28,za=1.95,zr=2.80,zq=4.25,ail=(2.65,1.8,1.15,0,6,-.46),plan=[(.25,2.50,-.46,1.95,.15),(1.35,2.72,-.35,1.62,.15),(3.55,2.76,-.12,1.58,.14),(5.72,3.12,.11,1.02,.12),(5.84,3.18,.12,.92,.09),(5.885,3.30,.125,.68,.05)],emp=(.88,.88,.88,3.55,0,0,0),der=(1.42,.90,1.42,36),vit=cabine(1.82,.16,.62,2.46,1.0,[(2.54,3.30,.10,.555,.80,0),(3.38,4.10,.10,.55,0,0),(4.18,4.70,.14,.50,.05,-.90)],.575),hub=[],por=[(2.95,.0,.92,1.04)],cap=.36,H=1.02,yn=-.18,nezr=.40,ty='T',dos=-.06)
# Cessna 340 : bimoteur pressurisé court, hublots ronds, réservoirs de bout d'aile
def c340(g):
    for s in(-1,1): g.ellip('peint',(s*5.55,.04,-3.95),(.44,.44,3.10))
bi('C340',(1.92,1.72,-.18,3.15,.39,3,.97),extra=c340,L=10.46,b=11.30,D=1.50,za=2.42,zr=3.45,zq=5.6,ail=(3.2,2.1,1.1,1,5,-.50),plan=aile2(11.10,3.12,-.50,2.10,1.12,5.2,.6),emp=(1.48,1.35,.78,5.18,10,0,.18),der=(2.15,.95,1.78,40),vit=VT(2.37,3.75,.35,.74,2.88,0),hub=[(4.10,4,.62,.36,.36,.38,.18)],por=[(6.45,.04,.64,1.12)],cap=.36,H=1.06,yn=-.25,nezr=.34)
# Superjet 100 : court et ventru, gros réacteurs proches du sol, aile en flèche de 25 degrés
J['SU95']=lambda g:V.ligne(g,L=29.94,D=3.35,za=1.85,zr=3.55,ail=(9.6,5.9,3.3,1.25,4.6,27.80,25,5.5,-1.22,0),emp=(25.55,3.1,1.35,10.0,30,6,.78),der=(22.7,4.9,1.9,5.2,40),mot=(8.9,4.2,1.02,4.35,-1.95),vit=(1.83,3.80,.44,1.10,.35,[(2.62,-.3,.07),(3.20,-.3,.06)],.05,0),hub=[(5.75,28,.53,.46,.25,.36,.12)],por=[(4.70,.14,.85,1.85),(21.2,.14,.8,1.75)],haut=1.06)
if __name__=='__main__':
    for k in sys.argv[2:] or J: g=A();J[k](g);g.ecrit(sys.argv[1]+'/'+k.lower()+'.glb');print(k)
