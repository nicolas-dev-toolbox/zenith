#!/usr/bin/env python3
"""Ballons-sondes : ballon de latex, parachute, fil et sonde à sa vraie forme.
   python3 tools/sondes.py <dossier x3d> [CODES...]  -> <dossier>/<code en minuscules>.glb ; haut +y, mètres.
   Pour rester lisible, la sonde est agrandie 8 fois et le fil, de plusieurs dizaines de mètres en vrai, est raccourci (dit dans la fiche).
   Dimensions des sondes en mm (fiches des fabricants) : RS41 155 x 63 x 46, perche repliée jusqu'à 282 ; M10 95 x 95 x 88,5 ; M20 98 x 63 x 42, utilisable sans parachute."""
import sys,os,math
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import avion as V
V.uni('latex',(.93,.90,.82),0,.34);V.uni('col',(.80,.75,.64),0,.5);V.uni('fil',(.93,.93,.90),0,.7);V.uni('mousse2',(.96,.96,.95),0,.62);V.uni('joint',(.62,.63,.64),0,.6);V.uni('perche',(.72,.74,.77),.55,.34);V.uni('capt',(.86,.80,.62),.8,.28);V.uni('etiq',(.10,.32,.62),0,.5);V.uni('vert',(.16,.62,.30),0,.4)
for k,c in dict(rouge=(.86,.10,.08),orange=(.96,.42,.04),bleu=(.08,.28,.68),jaune=(.97,.76,.08)).items(): V.uni('t_'+k,c,0,.55)
def ballon(g,y,r):
    """enveloppe en goutte : presque ronde en haut, resserrée vers le col ; y = centre"""
    p=[]
    for a in np.linspace(math.pi/2,-math.pi/2,64):
        s=math.sin(a);k=math.cos(a);p.append((y+r*(s*1.05 if s>0 else s*1.22),r*k*(1 if s>0 else 1-.20*s*s)))
    b=p[-1][0];p=[q for q in p if q[1]>.05*r]+[(b+.02*r,.052*r),(b-.10*r,.045*r)]
    with g.at((0,0,0),(-90,0,0)): g.tour('latex',p[::-1],96,True);g.cyl('col',.05*r,b-.16*r,b-.06*r,24);g.tore('col',.05*r,.012*r,b-.16*r,24)
    return b-.16*r
def parachute(g,y,r,c,n=8):
    """voile hexagonale bombée à fuseaux alternés, et ses suspentes ; y = sommet ; rend le point où elles se rejoignent"""
    h=r*.62;m=14
    for i in range(n):
        a0,a1=2*math.pi*i/n,2*math.pi*(i+1)/n;P=[];N=[]
        for u in np.linspace(0,1,m):
            q=math.radians(4+78*u);R=r*math.sin(q)/math.sin(math.radians(82));Y=y-h*(1-math.cos(q))/(1-math.cos(math.radians(82)))
            for v in np.linspace(0,1,7):
                a=a0+(a1-a0)*v;f=1+.05*math.sin(math.pi*v)*u;P.append((R*f*math.cos(a),Y-.05*r*u*math.cos(math.pi*(v-.5))*-1,R*f*math.sin(a)));N.append((math.cos(a)*math.sin(q),math.cos(q),math.sin(a)*math.sin(q)))
        P=np.array(P);N=np.array(N);I=np.arange(m*7).reshape(m,7);F=np.concatenate([np.stack([I[:-1,:-1],I[1:,1:],I[1:,:-1]],-1).reshape(-1,3),np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:]],-1).reshape(-1,3)]);M=c if i%2 else 'peint'
        g.put(M,P,N,np.zeros((len(P),2)),F);g.put(M,P-N*.004,-N,np.zeros((len(P),2)),F[:,::-1])
        g.tube('fil',tuple(P[-7]),(0,y-r*1.75,0),.0045,5)
    g.sph('joint',.018,(0,y-r*1.75,0),12);return y-r*1.75
def boite(g,d,y,k=8):
    """boîte de mousse en deux coques, d = (largeur, hauteur, épaisseur) en mm, y = dessus"""
    w,h,e=(q/1000*k for q in d);g.box('mousse2',(w,h*.62,e),(0,y-h*.31,0));g.box('mousse2',(w,h*.37,e),(0,y-h*.815,0));g.box('joint',(w*.985,h*.02,e*.985),(0,y-h*.625,0));return w,h,e
def lame(g,x,y,L,w,z=0,ang=18):
    L*=1.45;w*=1.5
    """languette de capteurs, dressée et penchée"""
    a=math.radians(ang);q=np.array([math.sin(a),math.cos(a)]);b=(x+q[0]*L,y+q[1]*L)
    with g.at((x+q[0]*L/2,y+q[1]*L/2,z),(0,0,-ang)): g.box('perche',(w,L,.008))
    g.sph('capt',w*.42,(b[0]+q[0]*.02,b[1]+q[1]*.02,z),12);return b
def rs41(g,y):
    w,h,e=boite(g,(63,155,46),y);b=lame(g,w*.30,y-.02,.62,.05,0,38);g.box('capt',(.05,.10,.02),(b[0]-.06,b[1]-.07,0));g.box('etiq',(w*.62,h*.10,.004),(0,y-h*.24,e/2+.002));g.sph('vert',.012,(w*.28,y-h*.42,e/2),10);g.tube('fil',(0,y-h,0),(0,y-h-.52,0),.006,6)
def m10(g,y):
    w,h,e=boite(g,(95,88.5,95),y);lame(g,w*.34,y-.02,.42,.07,0,32);g.box('etiq',(w*.5,h*.22,.004),(0,y-h*.30,e/2+.002));g.tube('fil',(0,y-h,0),(0,y-h-.55,0),.006,6)
def m20(g,y):
    w,h,e=boite(g,(63,98,42),y);lame(g,w*.30,y-.02,.40,.06,0,34);g.box('etiq',(w*.55,h*.16,.004),(0,y-h*.28,e/2+.002));g.tube('fil',(0,y-h,0),(0,y-h-.55,0),.006,6)
def plate(d,L):   # boîte allongée et longue languette plate (DFM, iMet)
    def f(g,y): w,h,e=boite(g,d,y);lame(g,w*.18,y-.02,L,.075,0,24);g.box('etiq',(w*.6,h*.12,.004),(0,y-h*.30,e/2+.002));g.tube('fil',(0,y-h,0),(0,y-h-.5,0),.006,6)
    return f
def amateur(g,y):
    w,h,e=boite(g,(110,100,110),y);g.box('joint',(.16,.16,.03),(0,y-h*.76,e/2+.015));g.box('perche',(.09,.09,.03),(0,y-h*.76,e/2+.04));g.box('t_orange',(w*1.01,h*.14,e*1.01),(0,y-h*.42,0));g.tube('fil',(0,y-h,0),(0,y-h-.6,0),.006,6)
def sonde(charge,para,k=1.0):
    def f(g):
        r=.92*k;b=ballon(g,2.05,r);y=b-.10;g.tube('fil',(0,b+.02,0),(0,y,0),.007,8)
        if para: y2=parachute(g,y,.62,para)
        else: y2=y-.30;g.tube('fil',(0,y,0),(0,y2,0),.007,8);g.box('joint',(.07,.11,.05),(0,y-.15,0))
        z=y2-.12;g.tube('fil',(0,y2,0),(0,z,0),.007,8);charge(g,z)
    return f
J={'RS41':sonde(rs41,'t_rouge'),'MM10':sonde(m10,'t_orange'),'MM20':sonde(m20,None),'GDFM':sonde(plate((60,150,50),.60),'t_bleu'),'IMET':sonde(plate((63,140,50),.5),'t_jaune'),'SOND':sonde(plate((70,110,60),.42),'t_rouge'),'HAMB':sonde(amateur,'t_orange',1.08)}
if __name__=='__main__':
    for k in sys.argv[2:] or J: g=V.A();J[k](g);g.ecrit(sys.argv[1]+'/'+k.lower()+'.glb')
