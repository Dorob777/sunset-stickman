# 영웅 카드 시안 4장(한 장에 3종족, 윗줄 남성, 아랫줄 여성)을 틀 안쪽만 잘라 docs/dice/cards/영웅.webp(전신)와 docs/dice/faces/영웅.webp(얼굴)로.
# 실행: sr/ 가중치가 있는 폴더에서 python3 faces.py 시안1 시안2 시안3 시안4
import os,sys,numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
from up import up
O=D+'/../../docs/dice/';R=['human elf dwarf','vampire ogre orc','darkelf dragon beast','angel demon undead']
DX={'dwarf_M':-28,'undead_M':10}
for d in('cards','faces'):os.makedirs(O+d,exist_ok=True)
for n,p in enumerate(sys.argv[1:]):
    if p=='-':continue
    s=Image.open(p).convert('RGB')
    for i in range(6):
        k=R[n].split()[i%3]+'_'+'MF'[i//3];x,y=i%3*362+12,i//3*723+13;f=s.crop((x,y,x+338,y+698));u=up(np.array(f));u=Image.blend(f.resize(u.size,Image.LANCZOS),u,.7)
        u.resize((480,991),Image.LANCZOS).save(O+f'cards/{k}.webp',quality=82,method=6)
        a=38+DX.get(k,0);u.crop((a*2,0,(a+262)*2,524)).resize((384,384),Image.LANCZOS).save(O+f'faces/{k}.webp',quality=86,method=6)
