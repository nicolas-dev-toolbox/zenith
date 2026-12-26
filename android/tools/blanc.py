#!/usr/bin/env python3
"""Peinture blanche sans marque d'un avion de ligne, tirée de toutes ses livrées : python3 tools/blanc.py <dossier atlaspop> <sortie> [modèles...]
   En chaque point on garde la valeur la plus claire de toutes les livrées : logos et couleurs disparaissent (une autre compagnie y est blanche), hublots, portes et vitres restent (sombres partout)."""
import sys,os,glob
import numpy as np
from scipy import ndimage as ndi
from PIL import Image,ImageFilter
S,O,*K=sys.argv[1:];ici=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../modeles/modeles')
# A330-300 : pas de blanc à lui, l'appli prend l'A330-200 allongé (BLANC dans models.js)
# hublots absents des livrées de la source : dessinés (rangées x0, x1, y, nombre, largeur, hauteur, en fraction de l'image)
HUB={'e190':[(.232,.742,.430,28,.0062,.0190),(.247,.750,.826,28,.0062,.0190)],'e195':[(.229,.742,.430,31,.0056,.0190),(.247,.753,.826,31,.0056,.0190)]}
GARDE={'bcs3':[(.22,.38,.53,.58)],'bcs1':[(.19,.40,.36,.56)],'a359':[(.83,.86,1,1),(0,.96,.04,1)],'a35k':[(.83,.86,1,1),(0,.96,.04,1)]}
for m in K:
    L=sorted(glob.glob(f'{S}/{m}/liv/*.webp')+glob.glob(f'{ici}/{m}/liv/*.webp'));L=[f for f in L if '/BLC-' not in f];A=[];T=None
    for f in L[:40]:
        i=Image.open(f);T=T or (min(2048,i.size[0]),min(2048,i.size[1]));A.append(np.asarray(i.convert('RGB').resize(T,Image.LANCZOS)).astype('uint8'))
    if not A: print(m,'aucune livrée');continue
    A=np.stack(A);lum=A.astype('float32').mean(-1);n=len(A)
    if m in GARDE:   # hublots en volume à part : tout est blanchi, sauf les pièces mécaniques
        v=np.full(lum.shape[1:],1.);H,W=v.shape
        for x0,y0,x1,y1 in GARDE[m]: q=(slice(int(y0*H),int(y1*H)),slice(int(x0*W),int(x1*W)));v[q]=np.median(lum,0)[q]/245
    else:            # sombre sur la plupart des livrées = hublot, vitre ou porte ; ailleurs, la livrée la plus claire
        q=lum.max(0);r=np.percentile(q,90);v=np.clip(q/r,0,1.02);v=np.where(v>.72,.97+.03*(v-.72)/.28,v);a_,b_=.42,.5;som=(lum<a_*r).mean(0);w=np.clip((som-b_)/.12,0,1) if n>=8 and m not in HUB else 0*som;g=max(5,T[0]//150);ep=ndi.binary_dilation(ndi.uniform_filter(som,g)>.36,iterations=g) & (ndi.uniform_filter(som,g*4)>.30);w=w*(1-ep);v=v*(1-w)+w*np.minimum(.3,np.median(np.where(lum<a_*r,lum,.2*r),0)/r)
        if m in HUB: v=np.where(v<.5,1.,v)
        for x0,x1,y,nb,lw,lh in HUB.get(m,[]):
            H,W=v.shape;Y,X=np.mgrid[:H,:W]
            for x in np.linspace(x0,x1,nb): d=np.hypot(np.maximum(abs(X/W-x)-lw*.22,0)/(lw*.28),np.maximum(abs(Y/H-y)-lh*.25,0)/(lh*.25));v=np.where(d<1,.12,v)
    im=np.stack([v*238,v*240,v*243],-1).clip(0,255).astype('uint8')
    d=f'{O}/{m}/liv';os.makedirs(d,exist_ok=True);Image.fromarray(im).resize((min(T[0],1024),min(T[1],1024)),Image.LANCZOS).save(d+'/BLC-1.webp',quality=84,method=6);print(m,n,T,os.path.getsize(d+'/BLC-1.webp')//1024,'ko',round(float((v>.9).mean()),2))
