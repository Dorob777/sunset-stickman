from fr import *
from multiprocessing import Pool
import cv2,os
D={int(k):v for k,v in json.load(open('lab.json')).items()}
D[13]['triple']=[1,890,385,1085,410];D[3]['block']=[1,496,729,591,753]
for k in N[7:]:D[1].pop(k)
EXTRA=json.load(open('extra.json')) if os.path.exists('extra.json') else {}
def seg(i):
    rgb,a=clean(i);H,W=a.shape;R=D[i];a=a.copy()
    if i not in(13,14,20,22,23): # 대기 줄은 원본의 투명도가 이미 깨끗하다
        r0,a0=load(i);y=R['attack'][2]-14;x=R['run'][1]-60;rgb[:y,:x]=r0[:y,:x];a[:y,:x]=np.where(a0[:y,:x]<40,0,a0[:y,:x])
    if i!=1:a[:R['attack'][2]+165,:212]=0
    for n,(q,x0,y0,x1,y1) in R.items():
        a[max(0,y0-9):y1+9,max(0,x0-24):x1+24]=0
    v=rgb.max(2);c=v-rgb.min(2);eff=(v>205)&(c>70)
    tops=[R[k][2] for k in('idle','attack','double','heavy')]+([R['hit'][2]] if 'hit' in R else [])+[H+8]
    mk=np.zeros((H,W),np.int32);info=[];S=(a>190)&~eff
    for row,names in enumerate([N[0:2],N[2:4],N[4:6],N[6:7],N[7:]]):
        names=[k for k in names if k in R]
        if not names:continue
        y0,y1=max(0,tops[row]-12),min(H,tops[row+1]-10)
        xs=[max(0,R[k][1]-34) for k in names]+[W]
        if row==0:xs[1]+=20
        E=EXTRA.get(str(i),{})
        for j,k in enumerate(names):
            x0,x1=xs[j],xs[j+1]
            if k in E:pts=E[k]
            else:
                sub=S[y0:y1,x0:x1];best=[]
                for r in range(2,9):
                    e=nd.binary_erosion(sub,iterations=r);L,n=nd.label(e,np.ones((3,3)));o=[]
                    for q,s in enumerate(nd.find_objects(L),1):
                        ar=(L[s]==q).sum();h=s[0].stop-s[0].start
                        if ar>420 and h>(26 if k=='death' else 52) and s[0].stop>y1-y0-52-(20 if k=='run' else 0)-(22 if row==4 else 0):o.append((s,q,L))
                    lo,hi={'idle':(3,3),'run':(5,6),'attack':(4,5),'critical':(5,5),'double':(5,5),'triple':(6,6),'heavy':(5,6),'death':(1,2)}.get(k,(1,9));sc=lambda o:0 if not o else 100-abs(len(o)-min(hi,max(lo,len(o))))*10+min(len(o),hi)
                    if sc(o)>sc(best):best=o
                if k in('hit','dodge','block','cast','ultimate') and best:best=[max(best,key=lambda b:(b[2]==b[1]).sum())]
                ar=lambda b:(b[2]==b[1]).sum()
                if k=='death' and i not in(0,6,7,13,14,15,19,21) and best:best=[max(best,key=ar)]
                if best and k!='death':med=np.median([ar(b) for b in best]);best=[b for b in best if ar(b)>med*.4]
                pts=[]
                for s,q,L in sorted(best,key=lambda b:b[0][1].start):
                    m=L==q;info.append((k,len(pts)+1));mk[y0:y1,x0:x1][m]=len(info);pts.append(0)
                pts=[]
                if k=='heavy' and not any(kk=='heavy' and False for kk,_ in info):
                    cx=[np.where((mk==t+1).any(0))[0].mean() for t,(kk,_) in enumerate(info) if kk=='heavy']
                    if not cx or max(cx)<1540:pts=[[1625,y1-40]]
            nn=sum(kk==k for kk,_ in info)
            for p in pts:
                nn+=1;info.append((k,nn));x,y=p[:2];rr=9;yy,xx=np.where(S[y-40:y+40,max(0,x-40):x+40]);
                if len(xx):t=np.argmin((yy-40)**2+(xx-min(40,x))**2);y=y-40+yy[t];x=max(0,x-40)+xx[t]
                z=mk[max(0,y-rr*2):y+rr,max(0,x-rr):x+rr];z[a[max(0,y-rr*2):y+rr,max(0,x-rr):x+rr]>60]=len(info)
    M=a>14;dt=nd.distance_transform_edt(a>120);el=-np.minimum(dt,10)*14-a*.5
    # 줄 사이는 넘지 못한다
    lab=np.zeros((H,W),np.int32);B=[0]+[min(H,t-12) for t in tops[1:]];B[-1]=H
    M2=M.copy()
    for t in B[1:-1]:M2[t]=False
    lab=watershed(el,mk,mask=M2)
    # 떨어져 있는 검기와 돌 조각은 같은 줄에서 가장 가까운 프레임에 붙인다
    U,n=nd.label((a>40)&(lab==0)&M2,np.ones((3,3)))
    for q,s in enumerate(nd.find_objects(U),1):
        m=U[s]==q
        if m.sum()<40:continue
        cy=(s[0].start+s[0].stop)/2;r=int(np.searchsorted(B[1:],cy));yy,xx=np.where(lab[B[r]:B[r+1]]>0)
        if s[0].start<R_top(R,s[1].start,cy):continue
        d=((yy[::7]+B[r]-cy)**2+(xx[::7]-(s[1].start+s[1].stop)/2)**2);t=d.argmin()
        if d[t]<130**2:lab[s][m]=lab[B[r]+yy[::7][t],xx[::7][t]]
    return rgb,a,lab,info
def R_top(R,x,y): # 이름표 조각은 버린다
    for q,x0,y0,x1,y1 in R.values():
        if x0-45<x<x1+45 and y0-22<y<y1+22:return 9999
    return 0
def run(i):
    rgb,a,lab,info=seg(i);np.savez_compressed(f'seg_{i:02d}.npz',rgb=np.clip(rgb,0,255).astype('uint8'),a=np.clip(a,0,255).astype('uint8'),lab=lab.astype('uint8'),info=json.dumps(info))
    rng=np.random.RandomState(3);C=rng.randint(60,255,(256,3));C[0]=0;x=rgb*(a/255)[...,None]+np.array([60,80,95])*(1-a/255)[...,None]
    e=np.zeros(a.shape,bool);e[:,1:]|=lab[:,1:]!=lab[:,:-1];e[1:]|=lab[1:]!=lab[:-1];x=x*.72+C[lab]*.28;x[e]=C[np.maximum(lab,0)][e]
    x=x.astype('uint8').copy()
    for t,(k,n) in enumerate(info,1):
        ys,xs=np.where(lab==t);
        if len(xs):cv2.putText(x,f'{k[:3]}{n}',(int(xs.mean())-20,int(ys.max())-4),0,.5,(255,255,255),1)
    Image.fromarray(x).save(f'sg_{i:02d}.png');cnt={}
    for k,_ in info:cnt[k]=cnt.get(k,0)+1
    return i,cnt
if __name__=='__main__':
    L=[int(x) for x in sys.argv[1:]] or range(24)
    with Pool(4) as p:
        for i,c in p.imap(run,L):print(i,' '.join(f'{k[:4]}{v}' for k,v in c.items()))
