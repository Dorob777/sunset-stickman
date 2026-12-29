"""시안 한 장(sheet.png)을 잘라 게임용 그림(색, 재질 맵, 오클루전)을 만든다."""
import json,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D=__file__.rsplit('/',1)[0] if '/' in __file__ else '.'
im=np.asarray(Image.open(D+'/sheet.png').convert('RGB')).astype(float)
BOX=dict(idle=(5,2,445,322),run=(1000,122,1160,266),slash=(1178,95,1385,266),jump=(1378,26,1532,214),block=(1570,115,1765,266),
 goblin=(45,350,268,528),skeleton=(272,335,487,528),mage=(490,316,684,528),slime=(684,375,946,530),bat=(886,318,1222,494),wolf=(1180,340,1474,528),boar=(1480,325,1765,528),
 golem=(18,538,424,852),orc=(436,540,848,854),spider=(854,570,1258,852),demon=(1276,536,1734,856))
mn,mx=im.min(2),im.max(2)
light=(mn>112)&(mx-mn<34)                       # 흰 종이와 바닥 그림자
lab,_=nd.label(light)
edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
bg=np.isin(lab,list(edge))
white,_=nd.label((mn>236)&~bg)
for x,y in((546,740),(1505,812),(1492,125),(1506,453)): # 몸 사이로 보이는 흰 종이
    n=np.bincount(white[y-8:y+9,x-8:x+9].ravel())[1:]
    if n.size and n.max()>0: bg|=nd.binary_dilation(white==n.argmax()+1)
Y,X=np.mgrid[:im.shape[0],:im.shape[1]]
bg|=(Y>=843)&(X>1276)&((mx-mn<150)&(mn>50)|(X<1378)|(X>1636)|(X>1464)&(X<1546))        # 색이 비친 바닥 그림자
bg|=(Y>=510)&(Y<530)&(X>680)&(X<950)&(mx-mn<75)&(mn>60)
# 가장자리는 흰색이 섞인 만큼 투명하게 되돌린다
a=np.where(bg,0,1.)
band=nd.binary_dilation(bg,iterations=2)&~bg
a[band]=np.clip((255-mn[band])/200,0,1)
leg=(X>1440)&(X<1565)&(Y>765)&(Y<850)&(mn>95)&~bg   # 다리 사이의 옅은 불빛
a[leg]=np.clip((255-mn[leg])/255,0,1)
rgb=np.clip((im-(1-a[...,None])*255)/np.maximum(a,.05)[...,None],0,255)
parts,_=nd.label(nd.binary_dilation(a>.2,iterations=2))
whole=np.bincount(parts.ravel())
AX=dict(idle=.45,run=.55,slash=.38,block=.36)     # 몸 중심(가로 비율)
HERO=('idle','run','slash','jump','block')
out={}
for k,(x0,y0,x1,y1) in BOX.items():
    l=parts[y0:y1,x0:x1];al=a[y0:y1,x0:x1].copy()
    size=np.bincount(l.ravel(),minlength=len(whole))
    al[(size[l]<60)|(size[l]<whole[l]*.9)]=0   # 티끌과 옆 그림 조각
    if k=='bat': al[132:,:30]=0                       # 옆 슬라임의 방울
    ys,xs=np.where(al>.3);c=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1]
    al=np.pad(al[c],2);col=np.pad(rgb[y0:y1,x0:x1][c],((2,2),(2,2),(0,0)))
    if k not in HERO: al,col=al[:,::-1],col[:,::-1]  # 몬스터는 왼쪽(주인공 쪽)을 본다
    h,w=al.shape;lum=col.mean(2);sat=col.max(2)-col.min(2);top=col.max(2)
    # 노멀: 윤곽에서 부풀린 높이 + 그림 명암
    d=nd.distance_transform_edt(al>.5);R=min(h,w)*.2
    H=np.sqrt(np.clip(1-(1-np.clip(d/R,0,1))**2,0,1))*R*.9+nd.gaussian_filter(lum*al,1.2)*.035
    H=nd.gaussian_filter(H,1.6);gy,gx=np.gradient(H);n=np.sqrt(gx**2+gy**2+1)
    metal=(sat<28)&(lum>105)
    rough=nd.gaussian_filter(np.where(metal,.32,.82),1)
    glow=(top>205)&(sat>125)&(k not in('orc','boar','goblin','wolf'))|(top>228)&(sat>150)
    if k=='golem': glow|=(col[...,2]>150)&(col[...,2]-col[...,0]>60)
    if k=='mage': glow|=(col[...,2]>170)&(sat>50)
    if k=='slime': glow|=sat>140
    lit=al*np.where(nd.gaussian_filter(glow.astype(float),1)>.4,.12,1)
    N=np.dstack([128-gx/n*112,128-gy/n*112,rough*255,lit*255])
    # 오클루전: 그림 속 골과 발밑
    ao=np.clip(1-(nd.gaussian_filter(lum,7)-lum)/255*.9,.45,1)*(1-.4*np.clip((np.arange(h)[:,None]/h-.72)/.28,0,1))
    out[k]=dict(c=np.dstack([col,al*255]),n=N,o=np.dstack([ao*255]*3+[al*255]))
W=1300;x=y=rowh=0;pos={}
for k in sorted(out,key=lambda k:-out[k]['c'].shape[0]):
    h,w=out[k]['c'].shape[:2]
    if x+w>W:x=0;y+=rowh+2;rowh=0
    pos[k]=[x,y,w,h,AX.get(k,.5)];x+=w+2;rowh=max(rowh,h)
for m in'cno':
    A=np.zeros((y+rowh,W,4),'uint8')
    for k,(x,yy,w,h,_) in pos.items():A[yy:yy+h,x:x+w]=np.clip(out[k][m],0,255)
    Image.fromarray(A).save(f'{D}/../docs/sprites-{m}.webp',quality=90,alpha_quality=100,method=6)
open(D+'/../docs/sprites.js','w').write('// art/cut.py가 만든 파일: 이름 -> [x, y, 너비, 높이, 몸 중심]\nconst ATLAS='+json.dumps(pos)+';\n')
