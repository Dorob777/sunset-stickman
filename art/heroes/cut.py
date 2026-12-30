# 배경을 지운 전신 시안 4장(한 장에 3종족, 윗줄 남성, 아랫줄 여성)을 한 명씩 떼어 docs/dice/body/영웅.webp로, 얼굴은 배경과 합쳐 docs/dice/faces/영웅.webp로.
# 실행: sr/ 가중치가 있는 폴더에서 python3 cut.py 시안1 시안2 시안3 시안4 [영웅...]. 그림은 가로 480(두 배로 저장), 시안에서 잘라 낸 위치를 cut.json에 남긴다
import os,sys,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D);O=D+'/../../docs/dice/';W=480
from up import up
R=['human elf dwarf','vampire ogre orc','darkelf dragon beast','angel demon undead'];only=sys.argv[5:];pos={}
for n in range(4):
    im=np.asarray(Image.open(sys.argv[1+n]).convert('RGBA'));A=im[...,3];core,c=nd.label(nd.binary_erosion(A>235,iterations=2));s=np.bincount(core.ravel());s[0]=0;keep=[j for j in np.argsort(-s) if s[j]>400]
    # 겹쳐 닿은 사람들은 가장 큰 여섯 덩어리를 씨앗으로 가까운 쪽에 나눠 준다
    cen=[nd.center_of_mass(core==j) for j in keep];big=keep[:6];cell=lambda q:(int(q[1]//400),int(q[0]//632));seeds=np.zeros_like(core)
    for j,q in zip(keep,cen):
        o=nd.find_objects((core==j).astype(int))[0]
        if j in big:seeds[core==j]=1+cell(q)[0]+3*cell(q)[1]
    assert len(set(seeds.ravel()))==7,(n,set(seeds.ravel()))
    ix=nd.distance_transform_edt(seeds==0,return_distances=False,return_indices=True);lab=seeds[ix[0],ix[1]]
    for i in range(6):
        k=R[n].split()[i%3]+'_'+'MF'[i//3];m=(lab==i+1)&(A>0);l,_=nd.label(A*m>40);z=np.bincount(l.ravel());z[0]=0;ok=nd.binary_dilation(np.isin(l,np.flatnonzero(z>900)),iterations=3);a=np.where(m&ok,A,0)
        ys,xs=np.nonzero(a>30);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;ox=(W-(x1-x0))//2;h=y1-y0+16;assert ox>=4,(k,x1-x0);pos[k]=[int(x0-ox),int(y0-8),int(h)]
        if only and k not in only:continue
        rgb=np.zeros((h,W,3),'u1');al=np.zeros((h,W),'u1');rgb[8:-8,ox:ox+x1-x0]=im[y0:y1,x0:x1,:3];al[8:-8,ox:ox+x1-x0]=a[y0:y1,x0:x1]
        q=nd.distance_transform_edt(al<215,return_distances=False,return_indices=True);f=rgb[q[0],q[1]];u=up(f);u=Image.blend(Image.fromarray(f).resize(u.size,Image.LANCZOS),u,.7);u.putalpha(Image.fromarray(al).resize(u.size,Image.BICUBIC));u.save(O+f'body/{k}.webp',quality=82,alpha_quality=82,method=6);print(k,u.size,flush=True)
json.dump(pos,open('cut.json','w'))
