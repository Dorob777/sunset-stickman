from fr import *
from multiprocessing import Pool
import os
IDS={0:'vampire_M',1:'human_M',2:'beast_F',3:'darkelf_M',4:'darkelf_F',5:'dragon_M',6:'dwarf_F',7:'dwarf_M',8:'demon_F',9:'beast_M',10:'demon_M',11:'undead_M',12:'undead_F',13:'elf_M',14:'elf_F',15:'vampire_F',16:'ogre_F',17:'ogre_M',18:'orc_F',19:'orc_M',20:'dragon_F',21:'human_F',22:'angel_M',23:'angel_F'}
r2=lambda v:int(v*1.5)
DOC=os.path.dirname(os.path.abspath(__file__))+'/../../docs/heroes/'
SG=json.load(open('lab.json'));SG=SG if isinstance(SG,list) else {int(k):v for k,v in SG.items()}
def one(i):
    z=np.load(f'seg_{i:02d}.npz');a=z['a'];lab=z['lab'];rgb=z['rgb'].astype(int);info=json.loads(str(z['info']));H,W=a.shape
    U=Image.open(f'u_{i:02d}.png').convert('RGB').resize((2661,1330),Image.LANCZOS);A2=None
    v=rgb.max(2);c=v-rgb.min(2);eff=(v>205)&(c>70);body=(a>150)&~eff
    # 남은 검은 배경: 바깥에서 이어지고, 어둡고, 결이 없는 곳을 바깥부터 걷어 낸다
    if i not in(0,1,6,7,13,14,15,21):
        vf=v.astype(np.float32);m1=nd.uniform_filter(vf,5);sd=np.sqrt(np.maximum(0,nd.uniform_filter(vf*vf,5)-m1*m1))
        lim=75 if i in(22,23) else 46;flat=(m1<lim)&(sd<(11 if i in(22,23) else 7))&(c<34)
        # 몸과 섬광 사이에 갇힌 검은 조각
        hole=((m1<(82 if i in(22,23) else 20))&(sd<(13 if i in(22,23) else 5))&(c<(40 if i in(22,23) else 14))&(a>40));hl,hq=nd.label(hole);hs=np.bincount(hl.ravel());hs[0]=0;hole=np.isin(hl,np.where(hs>(25 if i in(22,23) else 45))[0])
        hole[:SG[i]['attack'][2]-14,:SG[i]['run'][1]-60]=0
        hole=nd.binary_dilation(hole,iterations=3)&(v<(100 if i in(22,23) else 34));a=np.where(hole,0,a).astype('uint8')
        # 궁극기 뒤의 어둑한 빛은 밝기만큼만 남긴다
        um=np.zeros(a.shape,bool)
        for t,(k,n) in enumerate(info,1):
            if k not in('ultimate','cast'):continue
            m=(lab==t)&(a>60);xs_=np.where(m.any(0))[0];x0_,x1_=xs_.min(),xs_.max();X=np.arange(W)[None]
            um|=m&((X>x0_+(x1_-x0_)*.5) if k=='cast' else (abs(X-(x0_+x1_)/2)>30))
        um&=(sd<9)&(m1<115);a=np.where(um,np.minimum(a,np.clip((m1-24)*2.1,0,255)),a).astype('uint8')
        um2=np.isin(lab,[t for t,(k,n) in enumerate(info,1) if k=='ultimate']);ft=np.clip(nd.distance_transform_edt((a>30)&um2)/16,0,1);a=np.where(um2&(sd<16)&(abs(np.arange(W)[None]-W/2)>0),a*ft,a).astype('uint8')
        out=a<40;reach=nd.binary_propagation(nd.binary_dilation(out,iterations=2),mask=flat|out|nd.binary_dilation(out,iterations=2))
        gone=reach&~out;edge=nd.binary_dilation(gone|out,iterations=3)&(v<lim+20)&(c<70)
        a=np.where(gone|edge,0,a).astype('uint8');lum=np.clip((v-28)*4,0,255);near=nd.binary_dilation(a==0,iterations=3);a=np.where(near,np.minimum(a,lum),a).astype('uint8')
        body=(a>150)&~eff
    A2=Image.fromarray(a).resize(U.size,Image.LANCZOS)
    F={}
    for t,(k,n) in enumerate(info,1):
        m=lab==t
        # 떨어진 작은 부스러기와 바닥 선은 버린다
        L,q=nd.label(m&(a>30),np.ones((3,3)));sz=np.bincount(L.ravel());sz[0]=0
        if not q:continue
        big=sz.max();keep=np.isin(L,np.where(sz>(18 if k in('heavy','ultimate') else max(60,big*.012)))[0])
        for l,sl in enumerate(nd.find_objects(L),1): # 이름표 테두리에서 남은 가로줄
            if sl and sl[0].stop-sl[0].start<=7 and sl[1].stop-sl[1].start>14:keep[L==l]=0
        if keep.sum()<200:continue
        op=nd.binary_opening(keep,np.ones((5,1)));keep&=nd.binary_dilation(op,iterations=2)
        ys,xs=np.where(keep)
        if i==8 and k=='run' and len(F.get('run',[]))>4:continue # 다리가 잘린 장
        if k=='run' and xs.max()>=W-3 and n>4:continue # 시트 끝에서 잘린 프레임
        b=body&keep;yb,xb=np.where(b)
        if len(xb)<50:yb,xb=ys,xs
        d=nd.distance_transform_edt(np.pad(b,1))[1:-1,1:-1]**2;w=d[b] if b.any() else np.ones(len(xb))
        if k=='ultimate' or(k=='heavy' and n>=6):w=w*np.exp(-((xb-(xs.min()+xs.max())/2)/28)**2)
        cx=float((xb*w).sum()/w.sum());rows=np.where((b.sum(1) if b.any() else keep.sum(1))>5)[0]
        F.setdefault(k,[]).append(dict(box=(int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1),cx=cx,bot=int(rows.max())+1,area=int(b.sum()),eff=int((eff&keep).sum()),keep=keep))
    # 줄마다 바닥 높이, 동작마다 크기 보정
    row=[['idle','run'],['attack','critical'],['double','triple'],['heavy'],['hit','dodge','block','cast','ultimate','death']];K={}
    idle=np.mean([f['area'] for f in F['idle']]);K0=1
    for r in row:
        fs=[f for k in r if k in F for f in F[k]]
        if not fs:continue
        g=float(np.median([f['bot'] for f in fs]))
        for f in fs:f['g']=min(max(f['bot'],g-60),g+3) if f['bot']<g-3 else f['bot']
        for k in r:
            if k in('dodge','run'):
                for f in F.get(k,[]):f['g']=g
        s=np.median([F[k][0]['area'] for k in r[:2] if k in F]) if r[0]!='idle' else idle
        for k in r:K[k]=1. if r[0]=='idle' else float(np.clip((idle/s)**.5,1,1.42))
    xs=[f for f in F['idle']];h0=[]
    for f in xs:
        x=int(f['cx']);col=body[:,x-14:x+15]&f['keep'][:,x-14:x+15];h0.append(f['g']-np.where(col.any(1))[0].min())
    h0=float(np.median(h0))
    if i==10:F['idle']=F['idle'][1:] # 첫 장에는 허공에 뜬 손이 있다
    # 묶기(원본의 2배)
    P=5;items=[]
    for k in F:
        for n,f in enumerate(F[k]):
            x0,y0,x1,y1=f['box'];items.append((k,n,f,r2(x1)-r2(x0)+P*2,r2(y1)-r2(y0)+P*2))
    items.sort(key=lambda t:-t[4]);WW=2048;x=y=h=0;pos=[]
    for it in items:
        if x+it[3]>WW:x=0;y+=h;h=0
        pos.append((x,y));x+=it[3];h=max(h,it[4])
    AT=Image.new('RGBA',(WW,y+h));out={k:[None]*len(F[k]) for k in F}
    for it,(x,y) in zip(items,pos):
        k,n,f,w,hh=it;b=[r2(v) for v in f['box']];kp=Image.fromarray((nd.gaussian_filter(nd.binary_dilation(f['keep']).astype(np.float32),.6)*255).clip(0,255).astype('uint8')).resize(U.size,Image.BILINEAR).crop(b)
        al=Image.fromarray((np.array(A2.crop(b),float)*np.array(kp,float)/255).astype('uint8'));t=U.crop(b);t.putalpha(al);AT.paste(t,(x+P,y+P))
        out[k][n]=[x+P,y+P,b[2]-b[0],b[3]-b[1],round(f['cx']*1.5)-b[0],round(f['g']*1.5)-b[1]]
    AT.save(DOC+IDS[i]+'.webp',quality=80,method=6,alpha_quality=85)
    if i!=1:
        c=Image.fromarray(np.array(Image.open(T+f'sh/{i:02d}.png').convert('RGB')).copy())
        U.crop((40,36,396,392)).resize((256,256),Image.LANCZOS).save(DOC+IDS[i]+'_p.webp',quality=86) if False else c.crop((20,18,200,198)).resize((256,256),Image.LANCZOS).save(DOC+IDS[i]+'_p.webp',quality=88)
    # 타격 프레임: 섬광이 처음 크게 나타나는 장. 두 번, 세 번 베기는 섬광이 가장 큰 두 장, 세 장
    hit={}
    for k,n in(('attack',1),('critical',1),('double',2),('triple',3),('heavy',1)):
        e=[f['eff'] for f in F[k]][:6 if k=='heavy' else None]
        hit[k]=[len(e)-1-(i==1)] if k=='attack' else [next(j for j,v in enumerate(e) if v>=.45*max(e))] if n==1 else sorted(sorted(range(len(e)),key=lambda j:-e[j]-j)[:n])
    m=np.zeros(a.shape,bool)
    for k in('attack','critical','double','triple','heavy'):
        for f in F[k]:m|=f['keep']&eff
    col='#%02x%02x%02x'%tuple(int(v) for v in np.median(rgb[m],0))
    return IDS[i],dict(size=[WW,AT.height],h=round(h0*1.5),hit=hit,c=col,k={k:round(v,3) for k,v in K.items() if k in F},f=out)
if __name__=='__main__':
    L=[int(x) for x in sys.argv[1:]] or range(24);R=json.load(open('frames.json')) if os.path.exists('frames.json') else {}
    with Pool(4) as p:
        for n,o in p.imap(one,L):
            R[n]=o;print(n,o['size'],'키',o['h'],o['c'],o['hit'],os.path.getsize(DOC+n+'.webp')//1024,'KB',o['k'].get('attack'),o['k'].get('double'),o['k'].get('heavy'),o['k'].get('hit'),sum(map(len,o['f'].values())),flush=True)
    json.dump(R,open('frames.json','w'))
