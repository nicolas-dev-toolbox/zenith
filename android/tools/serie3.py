#!/usr/bin/env python3
"""Troisième série, dessinée d'après photos : avions de ligne à réacteurs arrière ou sous l'aile, quadri et biturbopropulseurs, bimoteurs légers, hélicoptères.
   python3 tools/serie3.py <dossier x3d> [CODES...]      sur la base de avion.py, legers.py, legers2.py et helicos.py
Dimensions : SKYbrary (kiseloMlyako/SKYbrary_txt) et type_specs.json (LauYeeYu/Touchdown) ; formes : photos citées dans sources.json, section references."""
import sys,math
import numpy as np
import avion as V
from avion import A,vitre,hublots,porte,rr,NO,BL
from legers import aile2,VT,cessna,cabine
from legers2 import carree,bi,J as J2,haut,bas
from avion import verriere
import helicos as H
t_=lambda d:math.tan(math.radians(d))
J={}
# ── gros porteurs ──
def corps(g,L,D,za,zr,vit,hub,por,haut=1.05,qu=.70,nez=-.17,nzr=1.,fin=.62,relev=.10,ex=2.05,extra=None):
    """fuselage : L sans la dérive qui dépasse ; nez : hauteur de la pointe (en D) ; nzr : finesse du nez (1 = rond, .6 = pointu) ; fin, relev : hauteurs de la queue"""
    R=D/2;H_=R*haut;y=nez*D;k=nzr
    top=[(0,y),(.003*L,y+.12*R*k),(.012*L,y+.36*R*k),(za*.6,y+(.30*R-y)*.80),(za,.30*R),((za+zr)/2,.72*R),(zr,H_*.96),(zr*1.35,H_),(L*.76,H_),(L*.90,H_*.90),(L,H_*fin)]
    bot=[(0,y),(.003*L,y-.12*R*k),(.012*L,y-.30*R*k),(za*.75,-H_*.78),(zr,-H_*.95),(zr*1.6,-H_),(L*qu,-H_),(L*(qu+.12),-H_*.62),(L*.93,H_*relev),(L,H_*(fin-.22))]
    lar=[(0,.004),(.003*L,.13*R*k),(.012*L,.40*R*k),(za*.6,.71*R),(za,.82*R),(zr,.95*R),(zr*1.5,R),(L*.72,R),(L*.86,R*.68),(L*.95,R*.32),(L,R*.10)]
    def p(z,yy,x,po):
        vitre(z,yy,x,po,*vit);[hublots(z,yy,po,*h) for h in hub];[porte(z,yy,po,*q) for q in por]
        if extra: extra(z,yy,x,po)
    g.coque(L,top,bot,lar,p,ex)
def voilure(g,R,zl,cr,cm,ct,xm,b,fl,di,y,wl=0,ailette=0,bf=0):
    """zl : bord d'attaque à l'emplanture ; xm, cm : cassure ; wl : bout relevé en lame ; bf : flèche du bord d'attaque au-delà de la cassure, si elle change"""
    f=t_(fl);k=t_(di);hb=b/2-(wl*.35 if wl else .2);f2=t_(bf) if bf else f;zm=zl+f*(xm-R*.4)
    st=[(R*.4,zl,y,cr*1.06,.14),(R*1.02,zl+f*R*.62,y+k*R*.62,cr,.135),(xm,zm,y+k*(xm-R*.4),cm,.118),(hb,zm+f2*(hb-xm),y+k*(hb-R*.4),ct,.10)]
    if wl: x,z,h=st[-1][:3];st+=[(x+wl*.35*q,z+wl*.95*q,h+wl*.35*q**2 if not ailette else h+wl*q**1.5,ct*(1-.66*q),.09) for q in np.linspace(.15,1,7)]
    else: x,z,h,c=st[-1][:4];st+=[(x+.12,z+c*.06,h+.012,c*.90,.08),(x+.20,z+c*.22,h+.02,c*.62,.05)]
    g.aile(st,nb=60)
    return lambda x:(zm+f2*(x-xm) if x>xm else zl+f*(x-R*.4),y+k*(x-R*.4),float(np.interp(x,[R,xm,hb],[cr,cm,ct])))
def derive(g,z,c,ct,h,fl,y,arete=.42,ep=.10):
    f=t_(fl);g.aile([(0,z-c*arete,y-.12,c*(1+arete),.05),(0,z+f*h*.10,y+h*.10,c-(c-ct)*.1,ep),(0,z+f*h,y+h,ct,ep*.9),(0,z+f*h+ct*.12,y+h+.09,ct*.78,.05)],sym=False,camb=0)
def plan(g,z,c,ct,b,fl,di,y,bulbe=0):
    f=t_(fl);h=b/2;k=t_(di);g.aile([(0,z,y,c,.09),(h-.10,z+f*h,y+k*h,ct,.09),(h,z+f*h+ct*.2,y+k*h,ct*.7,.05)],camb=0)
    if bulbe: g.ellip('peint',(0,y,-(z+c*.45)),(bulbe,bulbe*1.1,c*1.5))
def carenage(g,D,z,L,y,h=.42,w=1.03): g.ellip('peint',(0,y,-(z+L/2)),(D*w,D*h,L))
def volets(g,W,xs,y=-.16,h=.34):
    for x in xs:
        z,yy,c=W(x)
        for s in(-1,1): g.ellip('peint',(s*x,yy+y,-(z+c*.86)),(.26,h,c*.62))
def sousaile(g,W,x,ym,zm,Lm,Rm):
    z,yl,c=W(x)
    for s in(-1,1):
        g.reacteur((s*x,ym,zm),Lm,Rm)
        with g.at((s*x,0,0)): g.aile([(0,zm+Lm*.20,ym+Rm*.82,Lm*.86+(z-zm)*.35,.055),(0,z+.02*c,yl-.02,c*.62,.07)],'peint',12,False,0,5)
def flanc(g,R,x,y,z,Lm,Rm,peau='peint'):
    """réacteurs de fuselage et leurs mâts"""
    for s in(-1,1): g.reacteur((s*x,y,z),Lm,Rm,peau=peau);g.aile([(s*R*.55,z+Lm*.22,y-.02,Lm*.60,.12),(s*(x-Rm*.7),z+Lm*.26,y,Lm*.50,.12)],'peint',12,False,0,4)
def turbo(g,x,y,z,Ln,R,n,Rh,c=.30,h=1.,sig=0,ogive=None,ex='bas'):
    """nacelle de turbopropulseur : z hélice, Ln longueur, R rayon, n pales, Rh rayon de l'hélice ; h : ovale en hauteur"""
    for s in(-1,1):
        with g.at((s*x,y,-z)):
            g.ellip('peint',(0,-R*.10,-Ln*.50),(R*2.0,R*2.35*h,Ln*1.06));g.tour('peint',[(0,R*.40),(-Ln*.03,R*.60),(-Ln*.10,R*.80),(-Ln*.22,R*.92),(-Ln*.42,R*.94),(-Ln*.62,R*.70),(-Ln*.80,R*.30)][::-1],36,True)
            g.box('fond',(R*.72,R*.34,.08),(0,-R*.66*h,-Ln*.055))
        g.helice((s*x,y,z),Rh,n,ogive or R*.40,R*.85,c,ph=20+s*9)
        if ex=='bas': g.tube('echap',(s*(x+R*.62),y-R*.2,-z-Ln*.30),(s*(x+R*1.02),y-R*.28,-z-Ln*.42),R*.17,14)
        elif ex=='haut': g.tube('echap',(s*x,y+R*.72,-z-Ln*.52),(s*x,y+R*.86,-z-Ln*.72),R*.24,16)
        elif ex=='long': g.tube('echap',(s*x,y-R*.30,-z-Ln*.80),(s*x,y-R*.36,-z-Ln*1.02),R*.30,18)
# Comac C919 : moyen-courrier à nez arrondi et quatre grandes glaces, ailettes fondues, plan horizontal bas
def c919(g):
    D=3.96;R=D/2;L=38.9;corps(g,L-.4,D,2.05,4.1,(2.02,3.95,.62,1.30,.45,[(3.02,-.30,.07)],.06,0),[(6.7,50,.52,.42,.26,.37,.12,(13,14,27))],[(5.3,.10,.9,1.9),(33.0,.12,.85,1.85),(17.9,.18,.5,1.05)],haut=1.06,nez=-.19,nzr=1.05,qu=.69)
    W=voilure(g,R,12.0,7.0,3.75,1.45,6.2,35.8,27.5,5,-1.40,2.0,1);carenage(g,D,10.6,11.8,-1.55,.50);volets(g,W,(4.3,8.8,12.6));sousaile(g,W,5.95,-2.25,11.0,4.3,1.20)
    derive(g,31.0,5.9,2.2,6.0,40,1.95);plan(g,32.9,3.9,1.4,12.9,31,6,.95)
J['C919']=c919
# Tupolev Tu-204 : long fuselage fin, nez pointu, grande dérive droite, ailettes hautes, plan horizontal bas
def tu204(g):
    D=3.8;R=D/2;L=46.14;corps(g,L-.3,D,2.7,4.7,(2.85,4.75,.66,1.22,.40,[(3.60,-.28,.08),(4.20,-.25,.07)],.06,0),[(7.4,23,.53,.40,.25,.36,.12),(21.2,31,.53,.40,.25,.36,.12)],[(6.0,.10,.9,1.85),(19.9,.10,.85,1.8),(39.0,.12,.85,1.8)],haut=1.09,nez=-.20,nzr=.80,qu=.72)
    W=voilure(g,R,15.6,8.6,4.7,1.8,6.9,41.8,30,4,-1.45,2.2,1);carenage(g,D,14.0,14.0,-1.60,.50);volets(g,W,(4.6,9.6,14.2));sousaile(g,W,6.45,-2.35,13.6,5.6,1.16)
    derive(g,37.4,6.6,2.5,7.4,38,1.95,.30);plan(g,39.2,4.5,1.6,15.0,32,5,.80)
J['T204']=tu204
def arriere(k,**a):
    """réacteurs à l'arrière du fuselage et plan horizontal en T ; L hors tout, finit au bout du plan horizontal"""
    def f(g):
        D=a['D'];R=D/2;L=a['L'];Lf=a['Lf'];corps(g,Lf,D,*a['vit'][:2],a['vit'][2],a['hub'],a['por'],haut=a.get('haut',1.06),nez=a.get('nez',-.17),nzr=a.get('nzr',.85),qu=a.get('qu',.70),relev=a.get('relev',.12),fin=a.get('fin',.62))
        W=voilure(g,R,*a['ail']);carenage(g,D,*a['car']);volets(g,W,a.get('vol',()));zf,c,ct,h,fl,ar=a['der'];y=R*a.get('haut',1.06)*.80;derive(g,zf,c,ct,h,fl,y,ar,a.get('ep',.11));ec,et,eb,ef,ed=a['emp'];z=L-et-t_(ef)*eb/2;plan(g,z,ec,et,eb,ef,ed,y+h+.05,a.get('bulbe',.42));flanc(g,R,*a['mot'])
        if a.get('b3'): centre(g,Lf,*a['b3'])
    J[k]=f
def centre(g,L,zi,ri,zs):
    """troisième réacteur : entrée d'air dorsale devant la dérive, longue manche carénée, tuyère au bout du fuselage"""
    y0=float(g.f[0](zi))+ri*.78
    with g.at((0,y0,-zi)): g.tour('chrome',[(-.14,ri*.99),(0,ri*.94),(.03,ri*.87),(0,ri*.80),(-.14,ri*.77)],36,True);g.cyl('fond',ri*.78,-.42,-.41,32);g.tour('gris2',[(-.14,ri*.77),(-.41,ri*.78)],32);g.tour('peint',[(-.14,ri*.99),(-(zs-zi)*.35,ri*1.02),(-(zs-zi)*.72,ri*.92),(-(zs-zi)*1.0,ri*.45)],36,True)
    g.aile([(0,zi+.10,y0-ri*1.7,(zs-zi)*1.05,.13),(0,zi+.14,y0-ri*.6,(zs-zi)*1.0,.15)],'peint',16,False,0,4)
    ye=float(g.f[0](L*.985)+g.f[1](L*.985))/2
    with g.at((0,ye,-L+.9)): g.tour('peint',[(.9,ri*.95),(0,ri*1.02),(-.75,ri*.86)],36,True);g.tour('echap',[(-.75,ri*.86),(-.70,ri*.80),(-.35,ri*.82)],32);g.cyl('fond',ri*.82,-.40,-.38,32)
# DC-9 : nez court et bombé, glaces petites, réacteurs fuselés très en arrière, T en flèche ; -10 et -30 : mêmes sections, longueur et envergure propres
def dc9(L,Lf,b,n,zw,zm,k,sl):
    arriere(k,L=L,Lf=Lf,D=3.35,vit=(1.75,3.35,(1.86,3.25,.66,1.16,.40,[(2.42,-.30,.07),(2.86,-.25,.06)],.05,0)),haut=1.07,nez=-.16,nzr=1.0,hub=[(5.05,n,.483,.36,.24,.34,.10)],por=[(4.05,.12,.85,1.85),(zw+4.4,.20,.45,.95)],
        ail=(zw,5.6,3.55,1.25,4.6,b,27.5,3,-1.28,0),car=(zw-1.0,9.0,-1.38,.46),vol=(3.6,7.0,10.2),der=(Lf-6.35,5.2,3.3,3.65,42,.42),emp=(3.35,1.35,11.2,30,-2),mot=(2.45,.42,zm,5.1,.60),relev=.16,qu=.73,ep=.10)
dc9(36.37,33.2,28.47,33,14.6,22.6,'DC93',0);dc9(31.82,28.7,27.25,24,11.6,18.3,'DC91',0)
# Fokker F28 : nez long, aile presque droite, dérive très inclinée à longue arête, aérofreins de queue
arriere('F28',L=29.61,Lf=28.6,D=3.3,vit=(2.05,3.75,(2.12,3.62,.60,1.13,.42,[(2.72,-.30,.07),(3.18,-.25,.06)],.05,0)),haut=1.05,nez=-.20,nzr=.80,hub=[(5.6,29,.50,.38,.25,.36,.12)],por=[(4.6,.10,.85,1.85)],ail=(11.6,5.0,3.6,1.75,4.4,25.07,19,2.5,-1.24,0),car=(10.6,8.2,-1.34,.46),vol=(3.6,6.6,9.6),der=(20.6,5.0,2.75,3.6,49,.80),emp=(2.95,1.45,8.68,30,0),mot=(2.38,.42,19.0,4.6,.62),relev=.20,fin=.52,qu=.68,bulbe=.36)
# Comac C909 (ARJ21) : fuselage court de DC-9, aile à ailettes, gros réacteurs, haute dérive droite et large
arriere('AJ27',L=33.46,Lf=31.6,D=3.14,vit=(1.8,3.45,(1.86,3.36,.58,1.10,.42,[(2.45,-.30,.065),(2.92,-.25,.055)],.05,0)),haut=1.07,nez=-.18,nzr=.92,hub=[(5.4,31,.52,.36,.26,.36,.12)],por=[(4.35,.10,.85,1.8),(21.9,.10,.7,1.5)],ail=(13.2,5.3,3.35,1.2,4.5,27.28,27,3,-1.18,1.5,1),car=(12.0,8.8,-1.28,.46),vol=(3.5,6.6,9.6),der=(24.6,5.6,3.7,4.3,41,.42),emp=(3.3,1.5,10.4,30,-1),mot=(2.52,.40,20.6,4.6,.78),relev=.16,qu=.72)
# Yak-42 : trois réacteurs, fuselage large, entrée d'air dorsale, dérive basse et large, tuyère au bout du fuselage
arriere('YK42',L=36.38,Lf=33.6,D=3.8,vit=(2.1,4.0,(2.05,4.2,.50,1.22,.35,[(2.95,-.30,.08),(3.60,-.25,.07)],.06,0)),haut=1.04,nez=-.18,nzr=.95,hub=[(6.2,36,.52,.36,.27,.38,.13)],por=[(5.1,.10,.85,1.85)],ail=(13.4,7.0,4.7,2.0,5.4,34.88,25,0,-1.42,0),car=(12.2,11.0,-1.50,.46),vol=(4.2,8.0,12.0),der=(27.4,5.6,3.9,3.9,38,.30),emp=(3.7,1.9,10.8,27,-2),mot=(2.95,.62,22.9,4.5,.78),b3=(24.6,.74,30.8),relev=.02,fin=.70,qu=.74,bulbe=.50,ep=.13)
# Yak-40 : petit triréacteur à aile droite sans flèche, dérive fortement inclinée
arriere('YK40',L=20.36,Lf=17.6,D=2.4,vit=(1.35,2.55,(1.32,2.70,.32,.80,.35,[(1.95,-.30,.055),(2.35,-.25,.05)],.045,0)),haut=1.05,nez=-.16,nzr=.95,hub=[(4.0,9,.78,.26,.34,.40,.15)],por=[(3.2,.05,.75,1.5)],ail=(6.3,4.0,3.45,1.55,3.2,25.0,3,5.5,-.92,0),car=(5.6,6.4,-.98,.44),vol=(3.6,7.2),der=(13.4,4.1,2.5,2.45,50,.50),emp=(2.4,1.2,7.5,9,-3),mot=(1.86,.38,11.9,2.7,.46),b3=(12.4,.44,16.0),relev=.04,fin=.66,qu=.70,bulbe=.36,ep=.12)
# Lockheed L-188 Electra : quatre turbopropulseurs aux larges pales sur une aile courte, plan horizontal relevé, dérive arrondie à arête
def l188(g):
    D=3.45;R=D/2;corps(g,31.81,D,1.95,3.7,(2.02,3.55,.66,1.16,.40,[(2.58,-.30,.07),(3.08,-.25,.065)],.06,0),[(6.6,18,1.00,.38,.36,.44,.15)],[(5.2,.12,.8,1.8),(21.4,.12,.8,1.75)],haut=1.09,nez=-.14,nzr=1.1,qu=.66,relev=.18,fin=.55)
    W=voilure(g,R,11.6,5.6,4.6,2.35,4.4,30.18,3.5,6,-1.25,0);carenage(g,D,10.9,7.8,-1.38,.40)
    for x,z in((4.15,8.9),(8.75,9.4)): a,yy,c=W(x);turbo(g,x,yy+.12,z,6.2,.66,4,2.06,.62,1.15,ex='long')
    derive(g,24.7,4.3,1.75,4.3,27,1.55,.85);plan(g,25.7,3.1,1.5,13.0,12,8,.85)
J['L188']=l188
# Fokker F27 et Fairchild F-27 : aile haute à grand allongement, deux Dart sous l'aile, grands hublots ovales, longue arête dorsale
def f27(g):
    D=2.70;R=D/2;L=25.06;corps(g,L,D,1.9,3.4,(1.85,3.6,.36,.92,.35,[(2.6,-.30,.06),(3.1,-.25,.055)],.05,0),[(6.1,11,1.05,.26,.44,.62,.21)],[(4.6,.05,.75,1.6),(18.6,.02,.75,1.55)],haut=1.03,nez=-.20,nzr=.72,qu=.64,relev=.20,fin=.60)
    W=voilure(g,R,8.6,3.45,3.40,1.40,4.4,29.0,2.5,2.5,1.20,0);carenage(g,D,8.0,5.4,1.12,.34,.92);z,yy,c=W(3.6);turbo(g,3.6,yy-.42,6.55,6.0,.58,4,1.83,.34,1.2,ex='long')
    derive(g,19.5,3.7,1.55,4.4,24,1.15,1.05);plan(g,20.9,2.5,1.3,9.75,8,6,.72)
J['F27']=f27
# PZL M28 : aile haute haubanée, deux dérives en bout de plan horizontal, train fixe sur consoles, nez plongeant
def m28(g):
    L=13.1;D=1.92;R=D/2
    corps(g,L-.9,D,1.6,2.9,(1.55,3.05,.22,.78,.42,[(2.35,-.35,.06)],.05,0),[(4.1,5,.92,.28,.46,.46,.14)],[(3.45,-.02,.70,1.3)],haut=1.03,nez=-.24,nzr=.75,qu=.60,relev=.34,fin=.92,ex=3.0)
    W=voilure(g,R,4.0,2.35,2.32,1.25,3.6,22.06,1.0,2.0,1.02,0);g.ellip('peint',(0,.98,-5.1),(1.7,.42,3.6));z,yy,c=W(2.55);turbo(g,2.55,yy-.22,2.55,3.6,.44,5,1.42,.24,1.1,ex='bas')
    for s in(-1,1):
        g.aile([(s*.95,4.55,-.72,.62,.18),(s*1.62,4.70,-.86,.52,.16)],'peint',12,False,0,4);g.aile([(s*1.55,4.55,-.82,.42,.14),(s*4.9,4.75,W(4.9)[1]-.10,.40,.14)],'peint',12,False,0,8);g.roue((s*1.72,-1.32,-5.05),.33,.20);g.ellip('peint',(s*1.70,-1.10,-5.05),(.30,.62,1.25))
        g.aile([(s*2.62,10.75,.42,1.75,.10),(s*2.62,10.95,1.05,1.85,.11),(s*2.62,11.45,2.35,1.10,.09),(s*2.62,11.6,2.45,.75,.05)],'peint',14,False,0,8);g.aile([(s*2.62,10.95,.42,1.6,.10),(s*2.62,11.35,-.22,1.0,.08)],'peint',14,False,0,4)
    g.tube('chrome',(0,-.7,-1.75),(0,-1.36,-1.75),.045);g.roue((0,-1.36,-1.75),.28,.17);plan(g,11.15,1.55,1.45,5.3,0,0,.98)
J['M28']=m28
# Iliouchine Il-18 : quatre turbopropulseurs AI-20 devant une aile effilée, grande dérive droite à longue arête, hublots ronds espacés
def il18(g):
    D=3.23;R=D/2;corps(g,35.9,D,2.1,3.8,(2.10,3.62,.60,1.10,.42,[(2.65,-.30,.07),(3.12,-.25,.065)],.06,0),[(6.9,20,1.05,.30,.37,.40,.18)],[(5.6,.10,.75,1.55),(24.9,.10,.75,1.5)],haut=1.05,nez=-.17,nzr=.85,qu=.70,relev=.22,fin=.60)
    W=voilure(g,R,13.6,5.7,4.9,1.95,4.8,37.4,4.5,3.5,-1.10,0);carenage(g,D,12.6,8.2,-1.20,.42)
    for x,z in((4.75,10.2),(9.55,10.7)): a,yy,c=W(x);turbo(g,x,yy+.06,z,6.6,.62,4,2.25,.50,1.05,ex='long')
    derive(g,28.2,4.4,2.1,5.1,27,1.42,1.05);plan(g,29.6,3.3,1.6,11.8,15,0,.62)
J['IL18']=il18
# Iliouchine Il-62 : quatre réacteurs accolés par paires à l'arrière, aile en flèche à décrochement, haute dérive en T à gros fuseau
def il62(g):
    D=3.75;R=D/2;L=53.12;Lf=49.0;corps(g,Lf,D,2.5,4.5,(2.55,4.35,.72,1.28,.42,[(3.20,-.30,.08),(3.78,-.25,.07)],.06,0),[(7.2,24,.55,.36,.25,.36,.12),(23.0,24,.55,.36,.25,.36,.12)],[(5.9,.10,.86,1.83),(21.6,.10,.86,1.8)],haut=1.09,nez=-.17,nzr=.90,qu=.74,relev=.10)
    W=voilure(g,R,18.2,10.6,6.6,2.6,7.4,43.2,35,2.5,-1.45,0);carenage(g,D,16.4,15.0,-1.55,.48);volets(g,W,(7.4,13.6))
    for x in(4.45,2.98): flanc(g,R if x<3.5 else 7.6,x,.62,37.0,6.4,.72)
    derive(g,39.8,6.4,4.0,5.6,40,1.85,.62,.11);et,eb,ef=1.9,12.2,33;z=L-et-t_(ef)*eb/2;plan(g,z,4.7,et,eb,ef,-2,1.85+5.65);g.ellip('peint',(0,7.50,-(z+.9)),(1.30,1.20,9.6))
J['IL62']=il62
# Antonov An-148 : aile haute à dièdre négatif, réacteurs pendus sous l'aile, empennage en T, train dans des consoles de flanc
def an148(g):
    D=3.35;R=D/2;L=29.13;Lf=27.0;corps(g,Lf,D,1.9,3.6,(1.95,3.70,.52,1.14,.42,[(2.65,-.30,.07),(3.18,-.25,.06)],.06,0),[(5.6,24,.60,.40,.27,.38,.12)],[(4.55,.10,.9,1.9),(22.0,.12,.75,1.6)],haut=1.06,nez=-.20,nzr=1.1,qu=.66,relev=.20,fin=.70)
    W=voilure(g,R,9.4,5.0,3.6,1.35,4.7,28.91,26,-4,1.55,0);carenage(g,D,8.6,7.4,1.42,.40,.86);volets(g,W,(3.6,7.4,11.0));z,yl,c=W(4.35);zm,Lm,Rm=7.7,4.0,.92
    for q in(-1,1):
        g.reacteur((q*4.35,yl-1.42,zm),Lm,Rm)
        with g.at((q*4.35,0,0)): g.aile([(0,zm+.9,yl-.60,3.4,.06),(0,z+.05,yl-.02,c*.6,.07)],'peint',12,False,0,5)
        g.ellip('peint',(q*1.38,-1.28,-13.0),(1.30,1.05,5.6))
    derive(g,21.0,4.7,3.0,4.6,36,1.40,.55);et,eb,ef=1.45,9.2,26;plan(g,L-et-t_(ef)*eb/2,3.0,et,eb,ef,-2,6.05,.5)
J['A148']=an148
# Antonov An-72 : deux énormes réacteurs posés sur l'aile contre le fuselage, aile haute à dièdre négatif, grande dérive en T, soute relevée
def an72(g):
    D=3.1;R=D/2;L=28.07;Lf=25.6;corps(g,Lf,D,1.8,3.5,(1.85,3.55,.46,1.08,.42,[(2.50,-.30,.07),(3.05,-.25,.06)],.06,0),[(6.4,3,2.2,.35,.36,.40,.18)],[(5.0,.02,.85,1.6)],haut=1.08,nez=-.22,nzr=.95,qu=.58,relev=.40,fin=.86)
    W=voilure(g,R,8.6,4.9,4.7,1.9,4.4,31.89,4,-3,1.50,0,0,17);carenage(g,D,7.6,7.4,1.36,.42,.90);volets(g,W,(6.8,10.8))
    for q in(-1,1): g.reacteur((q*2.30,2.12,5.4),5.6,.98);g.aile([(q*2.30,7.2,1.15,4.6,.16),(q*2.30,7.4,1.75,4.2,.17)],'peint',14,False,0,4);g.ellip('peint',(q*1.35,-1.18,-11.8),(1.25,1.10,6.4))
    derive(g,19.0,5.6,4.3,4.6,24,1.45,.50,.12);et,eb,ef=1.9,10.4,17;plan(g,L-et-t_(ef)*eb/2,3.4,et,eb,ef,-1,6.10,.75)
J['AN72']=an72
# ── légers ──
# CT/4 Airtrainer : biplace côte à côte sous une grande verrière bulle, aile basse courte, train tricycle fixe, dérive en flèche à arête
def ct4x(g): g.aile([(0,4.35,.30,1.9,.03),(0,5.75,.72,.35,.05)],'peint',12,False,0,6)
bas('CT4',7.06,7.92,1.20,1.62,2.55,3.35,lambda y:carree(7.92,2.02,y,1.72,6.5,.15,1.25,3),(1.25,.72,1.30,38),(1.12,1.02,.72,3.61,4,0,.14),(.95,3,.15,.34,.13),verriere(1.52,4.10,.14,1.35,[(2.32,.32,.05)]),(3.18,1.42,-1.10,.19,(1.02,-1.10,.18,1)),sab=False,cap=.44,H=1.10,exp=2.4,extra=ct4x);J['CT4']=J2['CT4']
# Cessna 210 : aile haute sans hauban, train rentré ; porte avant vitrée puis une seule longue vitre arrondie, comme sur la photo
haut('C210',8.59,11.20,1.36,2.02,4.70,[(2.58,3.42,.12,.59,.42,0),(3.54,4.92,.14,.575,0,-.62)],2.46,2.40,lambda y:cessna(11.20,2.40,y,1.75,1.4,1.10,1.7),(1.42,.80,1.36,36),(1.32,1.20,.75,3.96,6,0,.14),(1.02,2,.17,.40,.16,55),None,cap=.40,arete=(5.95,1.75,.28,.34));J['C210']=J2['C210']
# Cessna 411 : quatre hublots ovales, réservoirs de bout d'aile inclinés, dérive en flèche, nez long et pointu
def c411(g):
    for s in(-1,1): g.ellip('peint',(s*5.98,.10,-4.55),(.46,.46,3.6));g.aile([(s*6.02,5.4,.12,.75,.05),(s*6.20,5.7,.02,.45,.04)],'peint',12,False,0,4)
bi('C411',(1.98,1.95,-.20,3.35,.40,3,1.14),extra=c411,L=10.20,b=12.15,D=1.52,za=2.55,zr=3.60,zq=5.9,ail=(3.4,2.2,1.1,1,5,-.52),plan=aile2(11.85,3.42,-.52,2.15,1.10,5,.6),emp=(1.42,1.38,.80,5.18,12,0,.18),der=(2.30,.95,1.86,41),vit=VT(2.50,3.90,.36,.76,3.02,0),hub=[(4.25,4,.68,.36,.44,.40,.19)],por=[(6.55,.04,.66,1.15)],cap=.36,H=1.08,yn=-.25,nezr=.34);J['C411']=J2['C411']
# Embraer 110 Bandeirante : biturbopropulseur à aile basse, hublots carrés, dérive en flèche à arête et quille ventrale
def e110(g):
    g.aile([(0,10.0,.72,3.0,.02),(0,12.2,1.35,.5,.05)],'peint',12,False,0,8);g.aile([(0,11.4,-.10,2.6,.05),(0,12.6,-.78,1.5,.05)],'peint',12,False,0,5)
bi('E110',(2.40,3.30,-.18,4.0,.42,3,1.18,1),extra=e110,L=15.10,b=15.33,D=1.74,za=2.05,zr=3.20,zq=10.6,ail=(4.9,2.6,1.35,1,7,-.62),plan=aile2(15.33,5.15,-.62,2.35,1.35,7,.8),emp=(1.95,1.75,1.0,7.54,14,0,.34),der=(2.45,1.10,2.62,40),vit=VT(2.12,3.50,.48,.86,2.72,0),hub=[(4.65,8,.80,.36,.38,.46,.12)],por=[(3.95,.0,.66,1.35),(10.95,.02,.62,1.3)],cap=.38,H=1.06,yn=-.22,nezr=.42,exp=2.35);J['E110']=J2['E110']
# Partenavia P.68 : aile haute sans hauban, nez vitré en obus, deux moteurs à plat devant l'aile, train fixe caréné
def p68(g):
    L=9.55;D=1.30;R=D/2;b=12.0
    def p(z,y,x,po):
        vitre(z,y,x,po,1.10,2.35,.02,.56,.55,[],.045,0)
        for a,b_ in((2.42,3.22),(3.32,4.12),(4.22,5.05)): po(rr(z,y,(a+b_)/2,.27,b_-a-.02,.46,.10),NO)
        porte(z,y,po,2.82,-.08,.92,1.12);porte(z,y,po,4.62,-.06,.92,1.10)
    g.coque(L-.25,[(0,-.36),(.05,-.25),(.4,-.10),(1.05,.12),(1.75,.42),(2.4,.61),(3.4,.65),(5.1,.60),(7.0,.42),(L-.25,.30)],[(0,-.36),(.05,-.46),(.4,-.58),(1.3,-.70),(3.2,-.73),(5.0,-.66),(7.0,-.20),(L-.25,.10)],[(0,.01),(.05,.11),(.4,.30),(1.1,.50),(2.0,.60),(4.4,.60),(5.6,.46),(7.4,.22),(L-.25,.05)],p,2.5)
    g.aile(carree(b,2.72,.66,1.55,1.0,.15));g.ellip('peint',(0,.64,-3.5),(1.15,.30,2.6))
    for s in(-1,1):
        with g.at((s*2.02,.62,-1.95)): g.ellip('peint',(0,-.02,-1.05),(.78,.46,2.35));[g.box('fond',(.20,.13,.06),(q*.20,-.02,-.10)) for q in(-1,1)]
        g.helice((s*2.02,.62,1.93),.92,2,.16,.32,.13,ph=20+s*14)
        g.aile([(s*.55,3.95,-.55,.26,.20),(s*1.10,4.02,-1.02,.18,.22)],'peint',10,False,0,5);g.roue((s*1.18,-1.12,-4.12),.21);g.ellip('peint',(s*1.18,-1.02,-4.18),(.21,.36,.92))
    g.tube('chrome',(0,-.55,-.95),(0,-1.12,-.92),.035);g.roue((0,-1.14,-.92),.18);g.ellip('peint',(0,-1.05,-.98),(.18,.32,.78))
    derive(g,7.05,1.55,.80,1.62,40,.34,.75);plan(g,8.35,1.02,1.02,3.90,0,0,.22)
J['P68']=p68
# ── hélicoptères ──
def a109(g):   # AW109 : nez long et plongeant, haut capot du rotor, deux turbines, train rentré, dérive et quille en flèche, rotor de queue à gauche
    L=10.95
    def p(z,y,x,po):
        vitre(z,y,x,po,1.42,2.72,.02,.86,.42,[(2.02,-.60,.055)],.05,0)
        po(rr(z,y,3.02,.34,.60,.56,.12),NO);po(rr(z,y,4.02,.32,.95,.54,.12),NO);porte(z,y,po,2.72,-.05,.92,1.46,.14);porte(z,y,po,4.02,-.05,1.30,1.46,.14)
    g.coque(L,[(0,-.46),(.10,-.32),(.7,-.10),(1.5,.20),(2.2,.70),(3.0,.92),(4.9,.94),(6.1,.82),(7.4,.64),(9.4,.48),(L,.42)],[(0,-.46),(.10,-.62),(.7,-.84),(1.8,-.96),(4.9,-.96),(6.1,-.66),(7.4,-.30),(9.2,-.04),(L,.10)],[(0,.01),(.10,.18),(.7,.46),(1.6,.68),(3,.77),(4.9,.77),(6.1,.56),(7.4,.32),(9.4,.20),(L,.11)],p,2.5)
    H.cap(g,4.75,1.04,1.30,1.06,4.9);g.aile([(0,2.45,.80,2.75,.34),(0,2.95,1.42,1.75,.42),(0,3.15,1.74,1.25,.42)],'peint',20,False,0,8);H.entree(g,.60,1.02,3.55,.30,.40);H.echaps(g,.42,1.14,5.35,.19,.34,.16,.06);H.rotor(g,3.78,2.10,5.5,4,.34,1.1,12)
    g.aile([(0,9.35,.30,1.35,.12),(0,10.35,1.42,.70,.10),(0,10.48,1.55,.50,.06)],'peint',18,False,0,14);g.aile([(0,9.45,.20,1.10,.10),(0,10.35,-.72,.55,.08),(0,10.45,-.80,.38,.05)],'peint',18,False,0,10);g.tube('gris2',(0,-.72,-10.55),(0,-1.02,-11.05),.022,8)
    g.aile([(.05,8.35,.26,.72,.10),(1.42,8.50,.26,.56,.10),(1.47,8.58,.26,.38,.06)],'peint',16,True,0,8);H.anticouple(g,10.42,.52,.28,1.0,2,.20,-1)
J['A109']=a109
def a119(g):   # AW119 Koala : cellule d'AW109 à une seule turbine, sur patins, tuyère sur le côté droit du capot
    L=10.95
    def p(z,y,x,po):
        vitre(z,y,x,po,1.36,2.66,-.02,.84,.42,[(1.96,-.60,.055)],.05,0);po(np.maximum(rr(z,y,1.15,-.62,.42,.22,.09),.18-x),NO)
        po(rr(z,y,2.96,.34,.56,.56,.12),NO);po(rr(z,y,3.92,.32,.86,.54,.12),NO);porte(z,y,po,2.68,-.05,.90,1.46,.14);porte(z,y,po,3.92,-.05,1.26,1.46,.14)
    g.coque(L,[(0,-.50),(.10,-.34),(.6,-.10),(1.4,.20),(2.1,.70),(2.9,.92),(4.7,.94),(5.9,.84),(7.2,.66),(9.4,.47),(L,.40)],[(0,-.50),(.10,-.68),(.6,-.90),(1.7,-.98),(4.7,-.98),(5.9,-.66),(7.2,-.30),(9.2,-.04),(L,.10)],[(0,.01),(.10,.22),(.6,.50),(1.5,.70),(2.9,.77),(4.7,.77),(5.9,.55),(7.2,.31),(9.4,.19),(L,.10)],p,2.45)
    H.cap(g,4.75,1.00,1.18,1.0,5.1);g.aile([(0,2.40,.80,2.65,.32),(0,2.90,1.40,1.65,.40),(0,3.10,1.70,1.18,.40)],'peint',20,False,0,8);H.entree(g,.54,1.0,3.45,.24,.36);g.tube('echap',(-.30,1.12,-5.1),(-.44,1.26,-5.5),.20,20);H.rotor(g,3.68,2.06,5.415,4,.34,1.05,9)
    g.aile([(0,9.45,.28,1.25,.12),(0,10.35,1.32,.66,.10),(0,10.47,1.44,.46,.06)],'peint',18,False,0,14);g.aile([(0,9.50,.18,1.05,.10),(0,10.35,-.78,.52,.08),(0,10.45,-.86,.36,.05)],'peint',18,False,0,10)
    g.aile([(.05,8.15,.26,.70,.10),(1.36,8.28,.26,.54,.10),(1.41,8.36,.26,.36,.06)],'peint',16,True,0,8);H.anticouple(g,10.40,.46,.28,.98,2,.20,-1);H.patins(g,1.10,-1.66,1.05,4.75,(1.80,3.95),.05,.26)
J['A119']=a119
def b429(g):   # Bell 429 : cabine haute et bulbeuse, poutre très relevée, dérives de bout de plan, dérive en flèche, quatre pales de queue à gauche
    L=11.0
    def p(z,y,x,po):
        vitre(z,y,x,po,.72,2.02,-.08,.80,.42,[(1.42,-.55,.055)],.05,0);po(np.maximum(rr(z,y,.82,-.66,.52,.30,.12),.20-x),NO)
        po(rr(z,y,2.24,.26,.46,.74,.12),NO);po(rr(z,y,3.05,.26,.78,.72,.13),NO);po(rr(z,y,4.02,.26,.78,.70,.13),NO);porte(z,y,po,1.98,-.12,.86,1.62,.14);porte(z,y,po,3.42,-.12,1.72,1.62,.14)
    g.coque(L,[(0,-.62),(.10,-.46),(.6,-.18),(1.2,.34),(1.9,.84),(2.8,.98),(4.6,.96),(5.6,.92),(6.8,.86),(9.0,.80),(L,.82)],[(0,-.62),(.10,-.78),(.6,-1.0),(1.5,-1.12),(4.2,-1.12),(5.3,-.76),(6.6,-.10),(8.4,.28),(L,.54)],[(0,.01),(.10,.24),(.6,.56),(1.4,.76),(2.6,.82),(4.6,.80),(5.6,.58),(6.8,.32),(9.0,.20),(L,.10)],p,2.55)
    H.cap(g,4.25,1.12,1.30,1.02,4.3);H.entree(g,.64,1.10,3.25,.26,.40);H.echaps(g,.42,1.28,5.10,.19,.55,.26,.14);H.rotor(g,3.78,2.10,5.485,4,.33,1.15,-7)
    g.aile([(0,9.60,-.42,.62,.10),(0,9.50,.55,1.15,.13),(0,10.50,2.05,.62,.10),(0,10.62,2.20,.44,.06)],'peint',18,False,0,18)
    g.aile([(.05,8.50,.60,.62,.10),(1.28,8.60,.60,.54,.10)],'peint',16,True,0,8)
    for s in(-1,1): g.aile([(s*1.30,8.70,.22,.42,.08),(s*1.31,8.57,.60,.56,.08),(s*1.30,8.77,1.00,.40,.08)],'peint',12,False,0,8)
    with g.at((0,0,0)): H.anticouple(g,10.02,.78,.28,.84,4,.15,-1)
    H.patins(g,1.12,-1.78,.95,4.35,(1.55,3.65),.05,.28)
J['B429']=b429
def eh10(g):   # AW101 Merlin : trois turbines, cinq pales, cabine à flancs droits, gros carénages de train, rampe, rotor de queue à gauche
    L=18.6
    def p(z,y,x,po):
        vitre(z,y,x,po,.98,2.92,.06,1.30,.36,[(1.90,-.48,.085)],.08,0);po(np.maximum(rr(z,y,1.35,-.66,.72,.40,.14),.45-x),NO);po(rr(z,y,3.22,.62,.56,.66,.10),NO)
        for zc in(5.05,6.75,8.45): po(rr(z,y,zc,.55,.62,.62,.28),NO)
        porte(z,y,po,4.05,-.10,.92,1.90,.12);porte(z,y,po,6.75,-.05,1.85,1.90,.12);po(np.maximum(np.abs(z-10.6-.55*y)-.016,-9),(.6,.62,.64))
    g.coque(L,[(0,-.62),(.14,-.30),(.8,.12),(1.7,.78),(2.7,1.42),(3.8,1.58),(9.8,1.58),(11.2,1.42),(13.0,1.12),(16,.92),(L,.86)],[(0,-.62),(.14,-.98),(.8,-1.32),(2,-1.52),(9.6,-1.52),(11.0,-1.08),(13.0,-.12),(16,.28),(L,.46)],[(0,.02),(.14,.42),(.8,.92),(1.9,1.28),(3.4,1.38),(9.6,1.38),(11.2,1.14),(13.0,.72),(16,.40),(L,.18)],p,3.6)
    H.cap(g,7.0,1.98,2.55,2.05,8.6);H.entree(g,1.27,2.12,5.2,.52,.60);H.echaps(g,1.02,2.12,7.7,.36,1.15,.30,.02);H.rotor(g,6.55,3.42,9.295,5,.66,2.1,18,moyeu=1.15)
    for s in(-1,1): g.ellip('peint',(s*1.62,-.98,-10.0),(1.05,1.00,4.4));g.roue((s*1.72,-1.72,-10.0),.36,.24);g.roue((s*1.42,-1.72,-10.0),.36,.24);g.roue((s*.16,-1.98,-3.05),.28,.16)
    g.tube('gris2',(0,-1.4,-2.95),(0,-1.98,-3.05),.08,12)
    g.aile([(0,15.9,.42,2.7,.14),(0,17.6,2.05,1.80,.13),(0,18.5,3.10,1.25,.12),(0,18.7,3.28,.90,.07)],'peint',20,False,0,20);g.aile([(-.05,16.9,.62,1.35,.12),(-2.75,17.15,.62,1.05,.11),(-2.84,17.28,.62,.74,.06)],'peint',16,False,0,8);H.anticouple(g,18.95,2.78,.42,2.0,4,.36,-1)
def as50(g):   # AS350 Écureuil : bulle ronde très vitrée, capot turbine étroit, poutre conique, dérive haute et quille en flèche, trois pales, rotor de queue à droite
    L=10.55
    def p(z,y,x,po):
        d=np.maximum.reduce([-.12+.10*z-y,.46-z,z-(1.42+.42*(y-.1)),y-.86]);po(d-.02,(.55,.57,.6));po(d,NO);po(np.maximum(np.abs(x)-.03,d-.01),BL)
        po(np.maximum(rr(z,y,.92,-.52,.72,.36,.16),.22-x),NO);po(rr(z,y,1.72,-.44,.50,.38,.14),NO)
        po(rr(z,y,1.78,.30,.56,.78,.18),NO);po(rr(z,y,2.66,.30,.92,.74,.16),NO);porte(z,y,po,1.76,-.08,.78,1.50,.16);porte(z,y,po,2.68,-.08,1.06,1.48,.16)
    g.coque(L,[(0,-.40),(.08,-.22),(.4,.06),(.9,.52),(1.5,.86),(2.2,.95),(3.2,.90),(4.1,.70),(5.2,.55),(8,.42),(L,.34)],[(0,-.40),(.08,-.58),(.4,-.78),(1.1,-.90),(2.6,-.92),(3.4,-.78),(4.3,-.30),(5.4,-.10),(8,.06),(L,.14)],[(0,.01),(.08,.28),(.4,.62),(1.0,.86),(1.9,.93),(3.0,.90),(3.8,.62),(4.8,.34),(6,.25),(8.5,.17),(L,.09)],p,2.45)
    H.cap(g,3.45,.98,.98,.98,2.6);H.entree(g,.44,1.12,2.75,.26,.30);g.tube('echap',(.10,1.18,-4.25),(.10,1.30,-4.85),.20,20);H.rotor(g,2.98,2.05,5.345,3,.35,1.2,90,moyeu=1.05)
    g.aile([(0,9.55,.22,.90,.12),(0,10.10,1.35,.62,.11),(0,10.50,2.10,.42,.09),(0,10.56,2.18,.30,.05)],'peint',18,False,0,16);g.aile([(0,9.75,.20,.78,.10),(0,10.20,-.62,.52,.09),(0,10.28,-.72,.36,.05)],'peint',18,False,0,10)
    g.aile([(.05,8.45,.22,.62,.11),(1.26,8.50,.22,.52,.10),(1.31,8.56,.22,.36,.06)],'peint',16,True,0,8);H.anticouple(g,9.35,.52,.30,.93,2,.19,1)
    H.patins(g,1.04,-1.52,.25,3.55,(1.05,2.95),.045,.30);g.tube('gris2',(0,.05,-9.0),(0,-.62,-9.6),.02,8);g.tube('gris2',(0,-.62,-9.6),(0,-.72,-10.2),.02,8)
J['AS50']=as50
J['S92']=H.J['S92'];J['NH90']=H.J['NH90']
if __name__=='__main__':
    for k in sys.argv[2:] or J: V.BL=(.95,.955,.96);V.uni('peint',BL,.0,.32);g=A();J[k](g);g.ecrit(sys.argv[1]+'/'+k.lower()+'.glb');print(k)
