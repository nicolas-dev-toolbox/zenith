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
# ── deuxième série ──
def eclair(a,c0,c1,c2,**k):
    """ligne brisée des années 60, dérive à deux traits"""
    p=Peinture(a,c0);p.poly([(-.05,.42),(.34,.40),(.31,.60),(.66,.46),(.63,.62),(1.05,.30),(1.05,.52),(.60,.86),(.63,.68),(.27,.86),(.30,.66),(-.05,.68)],c1);p.poly([(-.05,.72),(.285,.71),(.255,.93),(.60,.75),(.57,.90),(1.05,.56),(1.05,.62),(.55,.98),(.58,.82),(.235,1.0),(.265,.77),(-.05,.77)],c2)
    p.derive(c1,.10,.46).derive(c2,.52,.60).derive(c1,.80,1);p.bout(.84,c1,.05).aile([(-.2,.76),(1.2,.81),(1.2,.84),(-.2,.79)],c2);return queue(p,c0)
def degrade(a,c0,c1,c2,**k):
    """arrière et dérive en dégradé, filet clair"""
    p=Peinture(a,c0);g=p.degrade((0,c0),(.34,c0),(.72,c1),(1,c1));p.g.append(f'<rect width="1024" height="512" fill="{g}"/>');p.filet([(.18,.70),(.45,.60),(.75,.38),(1,.02)],.05,c2,.3);p.derive(c2,.30,.36);p.bord(c1,.13).bout(.86,c1);return queue(p,c1)
def fleche(a,c0,c1,c2,**k):
    """grande pointe qui part du nez et s'ouvre vers la dérive"""
    p=Peinture(a,c0);p.entre([(.02,.56),(.35,.44),(.70,.10),(1,-1.1)],[(.02,.58),(.35,.72),(.70,.74),(1,.66)],c1);p.entre([(.10,.60),(.40,.64),(.72,.50),(1,.10)],[(.10,.62),(.40,.78),(.72,.70),(1,.42)],c2)
    p.derive(c1,.22,1).derive(c2,.12,.20);p.aile([(-.3,.55),(.45,.50),(1.2,.98),(1.2,1.1),(-.3,1.1)],c1).aile([(.45,.44),(.52,.44),(1.2,.90),(1.2,.96)],c2).bout(.985,c1);return queue(p,c1)
def nez(a,c0,c1,c2,**k):
    """nez et ventre colorés, trois barres sur la dérive"""
    p=Peinture(a,c0);p.entre([(-.05,-1),(.10,-.6),(.22,.30),(.45,.74),(.80,.86),(1.05,.90)],[(-.05,2),(.10,2),(.22,2),(.45,2),(.80,2),(1.05,2)],c1);p.filet([(.10,-.42),(.225,.22),(.45,.66),(.80,.78),(1,.82)],.07,c2)
    for i in range(3):p.derive(c1 if i!=1 else c2,.28+i*.22,.42+i*.22)
    p.bout(.80,c1,-.06).aile([(-.2,.75),(1.2,.69),(1.2,.72),(-.2,.78)],c2);return queue(p,c0)
def double(a,c0,c1,c2,**k):
    """trois filets parallèles qui montent dans la dérive"""
    p=Peinture(a,c0)
    for d,e,c in((0,.13,c1),(.16,.05,c2),(.26,.05,c1)):p.filet([(.02,.52+d),(.30,.54+d),(.62,.48+d),(.84,.22+d*.8),(1,-.55+d*.8)],e*a.L/8,c,.55)
    p.derive(c1,.56,1).derive(c2,.46,.51);p.aile([(-.2,.80),(1.2,.80),(1.2,.92),(-.2,.92)],c1).aile([(-.2,.74),(1.2,.74),(1.2,.77),(-.2,.77)],c2).bout(.965,c1);return queue(p,c0)
def soleil(a,c0,c1,c2,**k):
    """rayons qui partent de la queue"""
    p=Peinture(a,c0);p.derive(c1)
    for i in range(5):s=-.35+i*.42;p.poly([(1.06,.25+i*.05),(.30+.05*i,s-.05),(.30+.05*i,s+.17)],c1 if i%2==0 else c2)
    p.derive(c2,.36,.46).derive(c0,.60,.68)
    for i in range(4):p.aile([(1.25,.10+i*.24),(-.2,.02+i*.26),(-.2,.12+i*.26)],c1 if i%2==0 else c2)
    p.bout(.95,c1);return queue(p,c1)
# ── hélicoptères : pales, mât et patins gardent leur couleur ──
def _h(a,c0,q=None):return Peinture(a,c0,heli=True,empennage=q)
def hvirgule(a,c0,c1,c2,**k):
    """virgule qui part du ventre et couvre la poutre et la dérive"""
    p=_h(a,c0,c1);p.entre([(-.05,.80),(.18,.72),(.38,.40),(.56,-.02),(.70,-.4),(1.1,-3),(1.6,-3)],[(-.05,.95),(.18,.98),(.38,1.02),(.56,1.2),(.70,3),(1.1,5),(1.6,5)],c1);p.filet([(-.02,.72),(.18,.63),(.37,.30),(.55,-.12)],.022*a.L,c2,.4);p.derive(c1,-1,2,-1,2).derive(c2,.58,.72,-1,2);return p
def hbande(a,c0,c1,c2,**k):
    """larges bandes obliques derrière la cabine, dérive colorée"""
    p=_h(a,c0,c0);t=k.get('t',.40);p.poly([(t+.10,-1.2),(t+.24,-1.2),(t+.10,2),(t-.04,2)],c1);p.poly([(t+.26,-1.2),(t+.30,-1.2),(t+.16,2),(t+.12,2)],c2);p.poly([(t+.05,-1.2),(t+.08,-1.2),(t-.06,2),(t-.09,2)],c2)
    p.poly([(.86,-4),(1.6,-4),(1.6,5),(.80,5)],c1);p.poly([(.83,-4),(.86,-4),(.80,5),(.77,5)],c2);return p
def hbicolore(a,c0,c1,c2,**k):
    """bas coloré, filet, poutre couverte"""
    p=_h(a,c0,c1);L=[(-.05,.60),(.20,.60),(.40,.52),(.56,.10),(.66,-.3),(1.1,-4),(1.6,-4)];p.sous(L,c1).filet(L,.030*a.L,c2);p.derive(c1,-1,2,-1,2).derive(c0,.30,.44,-1,2);return p
def hnez(a,c0,c1,c2,**k):
    """avant et toit colorés, filets fins jusqu'à la queue"""
    p=_h(a,c0,c0);p.sur([(-.05,1.2),(.06,1.05),(.16,.86),(.30,.52),(.46,.22),(.62,-.2),(1.1,-3)],c1);p.filet([(.02,1.12),(.10,.99),(.19,.86),(.33,.60),(.52,.32),(.70,.35),(1,.35)],.024*a.L,c2);p.poly([(.88,-4),(1.6,-4),(1.6,5),(.84,5)],c1);return p
def hmilitaire(a,c0,c1,c2=None,**k):
    """camouflage à grandes taches ; c2 : ventre"""
    p=_h(a,c0,c1);p.camo([c1]+k.get('cs',[]),k.get('g',3),k.get('t',a.L/7),h=False)
    if c2:p.sous([(-.05,.82),(.5,.84),(.7,1.1),(1.1,1.1)],c2)
    if k.get('flancs'):p.rect_h(0,1,0,1,k['flancs'])   # carénages de train qui dépassent du fuselage
    return p
def huni(a,c0,c1,c2,**k):
    """une couleur, nez c1, bande c2 sur la poutre"""
    p=_h(a,c0,c0);p.poly([(-.05,-1),(.08,-1),(.05,2),(-.05,2)],c1);p.poly([(.72,-4),(.78,-4),(.78,5),(.72,5)],c2);p.derive(c1,.55,2,-1,2)
    if k.get('flancs'):p.rect_h(0,1,0,1,k['flancs'])
    return p
# ── avions de ligne et cargos : peintures inventées, sans compagnie ──
def _l(a,c0,k):
    p=Peinture(a,c0,aile=k.get('aile','#d9dde0'));p.empennage(k.get('emp','#e6e8ea'));return p
def _fin(p,c,k):
    """bouts d'aile, moteurs et milieu du plan horizontal"""
    if k.get('mot',1):p.nacelles(c,k.get('mn',.012));p.moteurs(c,k.get('m0',0),k.get('m1',.55)) if k.get('mot',1)==1 else None
    if k.get('bout',.955)<1:p.bout(k.get('bout',.955),c)
    else:p.rect_h(.45,.80,k['bout']-1,1,c)
    if k.get('T'):p.empennage(c)
    p.raccord(c if k.get('T') else k.get('emp','#e6e8ea'));return p
def lvague(a,c0,c1,c2,**k):
    """arrière coloré qui descend en vague vers le ventre"""
    p=_l(a,c0,k);p.entre([(.40,1.02),(.55,.86),(.72,.40),(.84,-.05),(1,-.9)],[(.40,1.04),(.55,1.3),(.72,1.6),(.84,2),(1,2.4)],c1);p.filet([(.34,1.0),(.53,.80),(.70,.32),(.82,-.14),(.96,-1.0)],.035*a.Ht,c2,.3);p.derive(c1,-.05,1);return _fin(p,c1,k)
def lbande(a,c0,c1,c2,**k):
    """large bande de hublots des années 70, reprise sur la dérive"""
    f=k.get('f',.42);p=_l(a,c0,k);p.entre([(0,f+.06),(.10,f-.09),(.80,f-.09),(1,f-.30)],[(0,f+.16),(.10,f+.12),(.80,f+.12),(1,f+.10)],c1);p.filet([(.02,f+.24),(.12,f+.19),(.80,f+.19),(1,f+.16)],.022*a.Ht,c2);p.derive(c1,.20,.62,pente=.0).derive(c2,.66,.72).derive(c1,.76,1);return _fin(p,c1,k)
def lruban(a,c0,c1,c2,**k):
    """deux rubans croisés sur l'arrière, ventre clair"""
    p=_l(a,c0,k);p.entre([(.02,.92),(.35,.90),(.62,.62),(.84,-.10),(1,-1.3)],[(.02,.94),(.35,1.02),(.62,.92),(.84,.40),(1,-.45)],c1);p.entre([(.30,1.06),(.62,.98),(.86,.46),(1,-.30)],[(.30,1.08),(.62,1.12),(.86,.72),(1,.15)],c2);p.derive(c1,.26,1,-.3,1.3).derive(c2,.12,.22);return _fin(p,c1,k)
def ldegrade(a,c0,c1,c2,**k):
    p=_l(a,c0,k);g=p.degrade((0,c0),(.50,c0),(.86,c1),(1,c1));p.g.append(f'<rect width="1024" height="512" fill="{g}"/>');p.derive(c1).poly([(.80,-6),(.86,-6),(1.02,.4),(.96,.4)],c2);return _fin(p,c1,k)
def lchevrons(a,c0,c1,c2,**k):
    """chevrons derrière le poste et sur la dérive"""
    p=_l(a,c0,k);p.derive(c1);
    for i,c in enumerate((c1,c2,c1)):x=.11+i*.045;p.poly([(x,-.6),(x+.024,-.6),(x+.055,.5),(x+.024,1.6),(x,1.6),(x+.031,.5)],c)
    p.derive(c2,.34,.46,pente=.10).derive(c0,.50,.55,pente=.10);p.sous([(.0,.90),(.5,.92),(.8,.86),(1,.80)],k.get('ventre','#cfd4d8'));return _fin(p,c1,k)
def lventre(a,c0,c1,c2,**k):
    """ventre et moteurs colorés, dérive en deux tons obliques"""
    p=_l(a,c0,k);L=[(0,.66),(.10,.72),(.60,.72),(.82,.44),(1,-.2)];p.sous(L,c1).filet(L,.028*a.Ht,c2);p.derive(c1,0,1,-.3,.62).derive(c2,0,1,.62,1.3);return _fin(p,c1,k)
def lcargo(a,c0,c1,c2,**k):
    """cargo : tout l'avant blanc, arrière uni coupé droit, larges filets"""
    p=_l(a,c0,k);p.poly([(.66,-9),(1.3,-9),(1.3,9),(.58,9)],c1);p.poly([(.63,-9),(.645,-9),(.565,9),(.55,9)],c2);p.poly([(.605,-9),(.612,-9),(.532,9),(.525,9)],c1);p.derive(c1).derive(c2,.72,.80);return _fin(p,c1,k)
def llivree(a,c0,c1,c2,**k):
    """toit coloré, bas blanc, à l'ancienne"""
    f=k.get('f',.50);p=_l(a,c0,k);L=[(0,f+.12),(.10,f-.02),(.80,f-.02),(1,f-.18)];p.sur(L,c1).filet(L,.026*a.Ht,c2);p.derive(c1).derive(c2,.40,.46).derive(c0,.52,.80);return _fin(p,c1,k)
# ── militaires et anciens : ruban, dérives jumelles, radôme, hublots en rang, roues ──
def ruban(a,c0,c1,c2,**k):
    p=Peinture(a,c0,aile=k.get('aile','#d3d8db'));L=[(0,.62),(.2,.60),(.6,.58),(.85,.36),(1,-.2)];p.sous(L,c1).filet(L,.022*a.Ht,c2);p.derive(c1,.0,1).derive(c2,.70,.76).derive(c0,.76,.88);p.bout(.94,c1);p.empennage(k.get('emp',c0));p.raccord(k.get('emp',c0))
    if k.get('nac'):p.nacelles(k['nac'],0)
    if k.get('fins'):p.rect_h(*k['fins'],c1)
    return p
def bimet(a,c0,c1,c2,f=None,n=1,**k):
    """metal, derives jumelles colorees"""
    p=Peinture(a,c0)
    if n:p.poly([(-.05,-.8),(.07,-.8),(.09,1.8),(-.05,1.8)],c1)
    p.empennage(c1).raccord(c1)
    if k.get('dv',1):p.derive(c1,-.2,1)
    if f:p.rect_h(f[0],1,f[1],f[2],c1)
    p.bout(.88,c1).aile([(-.2,.82),(1.2,.82),(1.2,.86),(-.2,.86)],c2);return p

def rang(*R,c='#14181d'):
    """hublots en rang : (x0,x1,y,pas m,largeur m,hauteur m)"""
    def f(p):
        a=p.a
        for x0,x1,y,pas,w,h in R:
            n=int((x1-x0)*a.L/pas)
            for i in range(n):
                X=(x0+(x1-x0)*i/n)*1024;Y=y*512;ww=w/a.L*1024;hh=h/a.Ht*512;p.g.append(f'<rect x="{X:.1f}" y="{Y:.1f}" width="{ww:.1f}" height="{hh:.1f}" rx="{ww*.3:.1f}" fill="{c}"/>')
    return f

def gris4(a,c0,c1,c2,**k):
    """deux gris sans toucher aux derives (radome au-dessus du fuselage)"""
    p=Peinture(a,c0);p.sous([(0,.45),(.3,.55),(.7,.55),(1,.45)],c1);p.poly([(-.05,-.8),(.05,-.8),(.065,1.8),(-.05,1.8)],c2);p.rect_h(.86,1,0,1,c1);return p

def pneus(*R,c=None):
    """roues : (x,y,rx,ry) en fractions ; pneu sombre, moyeu c"""
    def f(p):
        for x,y,a,b in R:
            p.g.append(f'<ellipse cx="{x*1024:.1f}" cy="{y*512:.1f}" rx="{a*1024+2:.1f}" ry="{b*512+2:.1f}" fill="#1c1f22"/><ellipse cx="{x*1024:.1f}" cy="{y*512:.1f}" rx="{a*640:.1f}" ry="{b*320:.1f}" fill="{c}"/>')
    return f
