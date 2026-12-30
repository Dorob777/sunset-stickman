# 초상화 24장 한 장짜리 시안(6칸 x 4줄)을 틀 안쪽만 잘라 docs/dice/faces/영웅.webp로. 실행: SRC=시안.png, sr/ 가중치가 있는 폴더에서
import os,sys,numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
from up import up
s=Image.open(os.environ['SRC']).convert('RGB');R='human elf dwarf vampire ogre orc darkelf dragon beast angel demon undead'.split();os.makedirs(D+'/../../docs/dice/faces',exist_ok=True)
for i in range(24):
    x,y=i%6*256+21,i//6*256+11;f=s.crop((x,y,x+214,y+214));u=up(np.array(f));Image.blend(f.resize(u.size,Image.LANCZOS),u,.7).resize((384,384),Image.LANCZOS).save(f'{D}/../../docs/dice/faces/{R[i//2]}_{"MF"[i%2]}.webp',quality=86,method=6)
