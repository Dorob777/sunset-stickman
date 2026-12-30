import os
import numpy as np,sys,json
from PIL import Image
from scipy import ndimage as nd
from skimage.segmentation import watershed
T=os.environ.get('HERO_WORK','./work/')+''
def load(i):
    im=np.array(Image.open(T+f'sh/{i:02d}.png').convert('RGBA')).astype(np.float32)
    rgb,a=im[...,:3],im[...,3]
    if i in(13,14): # 흰 배경: 색 있는 빛은 흰색을 빼 투명하게
        mn=rgb.min(2);solid=mn<150;solid=nd.binary_opening(solid,iterations=1)|(mn<95)
        lab,n=nd.label(mn>232);edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
        sz=nd.sum(np.ones_like(lab),lab,np.arange(n+1));bg=np.isin(lab,list(edge|{k for k in range(1,n+1) if sz[k]>250}))
        sat=rgb.max(2)-mn;green=(rgb[...,1]>rgb[...,0]+8)&(rgb[...,1]>rgb[...,2]+40)&(rgb[...,1]>150)
        gray=(sat<14)&(mn>120) # 바닥 그림자
        al=np.full(a.shape,255.);al[bg]=0
        ca=np.clip((255-mn)/200,0,1);E=nd.binary_dilation(green,iterations=5)&(mn>140);k=(green|E)&~bg;al[k]=255*np.clip(ca[k]*1.25,0,1)
        near=nd.binary_dilation(bg,iterations=2)&~bg&~green;al[near]=np.minimum(al[near],255*np.clip((255-mn[near])/110,0,1))
        q=np.maximum(al/255,.04)[...,None];un=(rgb-255*(1-q))/q;m=(al<255)&(al>0);rgb=np.where(m[...,None],np.clip(un,0,255),rgb)
        g2=gray&nd.binary_dilation(bg,iterations=25);lab2,_=nd.label(gray|bg);touch=np.unique(lab2[bg]);al[(np.isin(lab2,touch))&gray&g2]=0
        a=al.astype(np.float32)
    return rgb,a
def clean(i):
    rgb,a=load(i)
    if i in(13,14):return rgb,a
    v=rgb.max(2);l=rgb.mean(2);m=nd.gaussian_filter(v,2.5);sd=np.sqrt(np.maximum(0,nd.gaussian_filter(l*l,2)-nd.gaussian_filter(l,2)**2))
    d=((m<62)&(sd<7))|((m<175)&(sd<4.2))|((a<236)&(sd<9)&(m<150))|(a<60);lab,n=nd.label(d);o=np.unique(lab[a<12]);sz=np.bincount(lab.ravel())
    out=np.isin(lab,np.r_[o[o>0],[q for q in np.where(sz>2500)[0] if q and i in(20,22,23)]])
    hot=(v>205)&(v-rgb.min(2)>70);L,n=nd.label(hot);z=nd.sum(hot,L,np.arange(n+1));hot=np.isin(L,np.where(z>260)[0])&hot
    grow=nd.binary_dilation(out,iterations=9,mask=out|((v<115)&nd.binary_dilation(hot,iterations=13)))
    f=nd.gaussian_filter(grow.astype(np.float32),.8);al=a*np.clip(v/255*1.15-.16,0,1);al=np.where(out&~nd.binary_dilation(hot,iterations=16),al*.0,al)
    na=a*(1-f)+f*al;q=np.clip(v/255,.3,1)[...,None];rgb=np.where(grow[...,None],np.clip(rgb/q*.95,0,255),rgb)
    return rgb,na
N=['idle','run','attack','critical','double','triple','heavy','hit','dodge','block','cast','ultimate','death']
def labels(i,tp={}):
    import cv2
    def white(k):
        x=np.array(Image.open(T+f'sh/{k:02d}.png').convert('RGB')).min(2);y=(x>175).astype(np.float32)
        return cv2.GaussianBlur(y,(3,3),0)
    if not tp:
        w=white(10);B=[(232,12,325,36),(816,12,912,36),(232,206,389,230),(893,206,1034,230),(37,390,277,415),(852,390,1100,415),(37,564,314,589),(34,726,115,750),(246,726,356,750),(488,726,583,750),(716,726,884,750),(1034,726,1174,750),(1446,726,1550,750)]
        for n,b in zip(N,B):tp[n]=w[b[1]:b[3],b[0]:b[2]]
    w=white(i);R={}
    for n,t in tp.items():
        best=(-1,)
        for s in(.86,.9,.94,.98,1,1.03):
            u=cv2.resize(t,None,fx=s,fy=s);r=cv2.matchTemplate(w,u,cv2.TM_CCOEFF_NORMED);_,m,_,p=cv2.minMaxLoc(r)
            if m>best[0]:best=(m,p[0],p[1],p[0]+u.shape[1],p[1]+u.shape[0])
        R[n]=best
    return R
