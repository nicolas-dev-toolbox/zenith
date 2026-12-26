"""Motifs de peinture pour avions légers, posés sur les vraies formes par pinceau.py. Chaque motif rend une Peinture.
  from motifs import * ; virgule(Avion(dossier,'RV7'),'#fff','#c00','#222').ecrit('peintures/RV7_rouge.svg')
c0 couleur de fond, c1 principale, c2 filet ou accent"""
from pinceau import Avion,Peinture
def queue(p,c):
    """plan horizontal d'une seule couleur, centre compris"""
    p.rect_h(p._tx()-.02,1,0,.8,c);p.raccord(c);return p
def virgule(a,c0,c1,c2,**k):
    p=Peinture(a,c0);p.entre([(0,.62),(.25,.60),(.55,.50),(.80,.18),(1,-.75)],[(0,1.2),(.25,1.12),(.55,.92),(.82,.75),(1,.35)],c1)
    p.filet([(0,.52),(.25,.51),(.55,.42),(.78,.12),(.98,-.80)],.055,c2,.5);p.derive(c1,.30,1).derive(c2,.24,.30)
    p.aile([(-.2,.72),(1.2,.60),(1.2,.65),(-.2,.77)],c2).bout(.80,c1,-.12);return queue(p,c1)
def bicolore(a,c0,c1,c2,**k):
    p=Peinture(a,c0,aile=c0);L=[(0,.42),(.2,.48),(.5,.60),(.8,.42),(1,.05)];p.sous(L,c1).filet(L,.05,c2);p.derive(c1).derive(c2,.52,.60).derive(c0,.60,.70)
    p.bord(c1,.14).bout(.90,c1);return queue(p,c1)
def retro(a,c0,c1,c2,**k):
    p=Peinture(a,c0);p.entre([(0,.30),(.18,.36),(.6,.44),(1,.40)],[(0,.78),(.18,.66),(.6,.56),(1,.46)],c1);p.filet([(.02,.92),(.2,.76),(.6,.64),(1,.55)],.045,c2)
    p.entre([(0,-.3),(.12,-.2),(.26,.02)],[(0,.32),(.12,.3),(.26,.06)],c1);p.derive(c1,.66,1).derive(c2,.56,.62).derive(c1,.46,.50)
    p.bout(.86,c1).aile([(-.2,.78),(1.2,.78),(1.2,.82),(-.2,.82)],c2);return queue(p,c1)
def plein(a,c0,c1,c2,**k):
    p=Peinture(a,c0);p.entre([(0,.40),(.3,.46),(.6,.40),(.85,.16),(1,-.02)],[(0,.52),(.3,.62),(.6,.62),(.85,.62),(1,.6)],c1).filet([(0,.60),(.3,.70),(.6,.70),(.85,.72),(1,.75)],.04,c2)
    p.derive(c1,.42,.60).derive(c2,.64,.68);p.aile([(-.2,.50),(1.2,.44),(1.2,.60),(-.2,.66)],c1).aile([(-.2,.70),(1.2,.64),(1.2,.67),(-.2,.73)],c2);return queue(p,c0)
def rayons(a,c0,c1,c2,**k):
    """ailes en rayons de soleil, comme les avions de voltige"""
    p=Peinture(a,c0)
    for i in range(6):v=.06+i*.16;p.aile([(-.1,v),(-.1,v+.055),(1.15,v+.15),(1.15,v+.05)],c1)
    p.poly([(-.05,-.5),(.17,-.5),(.30,.55),(.16,1.6),(-.05,1.6)],c1);p.poly([(.18,-.5),(.20,-.5),(.33,.55),(.19,1.6),(.17,1.6),(.31,.55)],c2)
    for i in range(3):t=.60+i*.10;p.poly([(t+.05,-.4),(t+.10,-.4),(t+.02,1.5),(t-.03,1.5)],c1)
    p.derive(c1,0,1,.0,.38).derive(c2,0,1,.38,.46);return queue(p,c1)
def metal(a,c0,c1,c2,**k):
    p=Peinture(a,c0);p.poly([(-.05,-.6),(.13,-.6),(.13,1.7),(-.05,1.7)],c1);p._an(.13,.145,c2,0);p.filet([(.14,.46),(.6,.46),(1,.42)],.11,c1).filet([(.14,.62),(.6,.60),(1,.52)],.035,c2)
    for i in range(5):p.derive(c1 if i%2==0 else c2,i*.2,(i+1)*.2,.58,1.3)
    p.bout(.88,c1).aile([(-.2,.82),(1.2,.82),(1.2,.86),(-.2,.86)],c2);return queue(p,c0)
def course(a,c0,c1,c2,**k):
    p=Peinture(a,c0);p.poly([(0,.30),(.30,.38),(.27,.56),(.62,.40),(.59,.58),(1,.18),(.63,.80),(.655,.62),(.30,.82),(.33,.62),(0,.66)],c1)
    p.damier([(.80,-.55),(1.0,-.62)],.34,7,c1,c2,3) if a.fin else p;p.bout(.90,c1)
    for i in range(6):
        for j in range(2):p.aile([(i/6,.74+j*.06),((i+1)/6,.74+j*.06),((i+1)/6,.80+j*.06),(i/6,.80+j*.06)],c1 if (i+j)%2 else c2)
    return queue(p,c1)
def vagues(a,c0,c1,c2,**k):
    p=Peinture(a,c0)
    for i,(c,e) in enumerate(((c1,.16),(c2,.10),(c1,.06))):d=i*.17;p.filet([(0,.48+d),(.22,.62+d),(.5,.46+d),(.78,.30+d),(1,.02+d*1.6)],e,c,.35)
    p.derive(c1,.55,1).derive(c2,.42,.50);p.aile([(-.2,.60),(1.2,.72),(1.2,.80),(-.2,.68)],c2).bout(.80,c1,.10);return queue(p,c1)
def coupe(a,c0,c1,c2,**k):
    """avant clair, arrière coloré, séparés par une diagonale"""
    p=Peinture(a,c0);p.poly([(.50,-1.6),(1.1,-1.6),(1.1,1.8),(.30,1.8),(.40,.7)],c1);p.poly([(.47,-1.6),(.50,-1.6),(.40,.7),(.30,1.8),(.26,1.8),(.37,.7)],c2);p.derive(c1).derive(c0,.70,.80)
    p.aile([(.62,0),(1.3,0),(1.3,1),(.30,1)],c1).aile([(.58,0),(.62,0),(.30,1),(.24,1)],c2);return queue(p,c1)
def chasse(a,c0,c1,c2,**k):
    """camouflage deux tons, ventre clair (c2)"""
    p=Peinture(a,c0);p.camo([c1],k.get('g',4),1.0);p.sous([(0,.80),(.3,.86),(.7,.78),(1,.62)],c2);p.derive(k.get('n','#d9c33a'),.86,1);p._an(.70,.735,k.get('n','#d9c33a'),0);return p
def brousse(a,c0,c1,c2,**k):
    """haut coloré, bas clair, larges bandes de visibilité sur l'aile"""
    p=Peinture(a,c0,aile=c0);L=[(0,.70),(.14,.62),(.30,.52),(.60,.50),(1,.36)];p.sur(L,c1).filet(L,.07,c2);p.derive(c1).derive(c2,.72,.86);p.aile([(-.2,.62),(1.2,.62),(1.2,.80),(-.2,.80)],c1).bout(.92,c2);return queue(p,c1)
def militaire(a,c0,c1,c2,**k):
    """camouflage à grandes taches, ventre c2, sans bande ni marque"""
    p=Peinture(a,c0);p.camo([c1]+k.get('cs',[]),k.get('g',4),k.get('t',max(1.1,a.L/7)));p.sous([(0,k.get('f',.72)),(.3,k.get('f',.72)+.06),(.7,.74),(1,.62)],c2);return p
def deuxgris(a,c0,c1,c2,**k):
    """dessus c0, flancs bas et ventre c1, nez et haut de dérive c2"""
    p=Peinture(a,c0);p.sous([(0,.45),(.3,.55),(.7,.55),(1,.45)],c1);p.poly([(-.05,-.8),(.05,-.8),(.065,1.8),(-.05,1.8)],c2);p.derive(c2,.90,1);return p
def escadre(a,c0,c1,c2,**k):
    """métal ou gris uni, dérive, nez et bouts d'aile colorés"""
    p=Peinture(a,c0);p.poly([(-.05,-.8),(.07,-.8),(.09,1.8),(-.05,1.8)],c1);p.derive(c1,.30,1).derive(c2,.22,.30).derive(c2,.60,.68);p.bout(.88,c1).aile([(-.2,.82),(1.2,.82),(1.2,.86),(-.2,.86)],c2);return p
