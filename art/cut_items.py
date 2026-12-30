"""아이템 원본(art/items/*.webp)을 한 개씩 자른다. art/paint의 도구가 불러 쓴다."""
import json,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D=os.path.dirname(os.path.abspath(__file__))
COUNT=dict(weapon=29,helmet=31,shield=40,armor=30,ring=30,necklace=35)
def cut(name):
    im=np.asarray(Image.open(f'{D}/items/{name}.webp').convert('RGB')).astype(float)
    mn,mx=im.min(2),im.max(2)
    lab,_=nd.label((mn>(150 if name=='ring' else 215))&(mx-mn<30))   # 종이와 반지 그림자
    bg=np.isin(lab,list(set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}))
    if name in('ring','necklace'):                                    # 고리와 사슬 사이로 보이는 종이(다른 그림에는 구멍이 없다)
        hole,n=nd.label((mn>(228 if name=='ring' else 246))&(mx-mn<14)&~bg);big=np.bincount(hole.ravel())
        flat=np.nan_to_num(nd.standard_deviation(mn,hole,range(n+1)))
        if name=='ring':
            body,k=nd.label(~bg);ok=np.zeros(n+1,bool)               # 반지마다 가장 큰 흰 면 하나가 구멍
            for r in range(1,k+1):
                b=np.bincount(hole[body==r],minlength=n+1);b[0]=0
                if b.max()>250:ok[b.argmax()]=True
        else:ok=(big>60)&(flat<2.2);ok[0]=False
        bg|=nd.binary_dilation(ok[hole],iterations=2 if name=='ring' else 1)
    a=np.where(bg,0,1.);band=nd.binary_dilation(bg,iterations=2)&~bg
    a[band]=np.clip((255-mn[band])/190,0,1)
    rgb=np.clip((im-(1-a[...,None])*255)/np.maximum(a,.05)[...,None],0,255)
    solid=nd.binary_dilation(a>.3,iterations=1);l,n=nd.label(solid)
    size=np.bincount(l.ravel());size[0]=0
    main=np.argsort(-size)[:COUNT[name]]
    cen=np.array(nd.center_of_mass(l>0,l,main))
    box=nd.find_objects(l)
    owner={m:m for m in main}
    for k in range(1,n+1):                                            # 떨어진 조각은 가까운 그림에 붙인다
        if k in owner or size[k]<120:continue
        s=box[k-1];cy,cx=(s[0].start+s[0].stop)/2,(s[1].start+s[1].stop)/2
        def gap(m):
            b=box[m-1];return max(b[0].start-cy,0,cy-b[0].stop)+max(b[1].start-cx,0,cx-b[1].stop)
        owner[k]=min(main,key=gap)
    rows=[];
    for m,c in sorted(zip(main,cen),key=lambda t:t[1][0]):
        if rows and abs(rows[-1][0][1][0]-c[0])<70:rows[-1].append((m,c))
        else:rows.append([(m,c)])
    out=[]
    for r in rows:
        for m,c in sorted(r,key=lambda t:t[1][1]):
            mask=np.isin(l,[k for k,o in owner.items() if o==m]);ys,xs=np.where(mask&(a>.1))
            s=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1]
            out.append(np.dstack([rgb[s],(a*mask)[s]*255]).astype('uint8'))
    assert len(out)==COUNT[name],(name,len(out));return out
