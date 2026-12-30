"""배경 원본(생성한 그림)을 게임용 한 장으로 묶는다. 위: 먼 풍경, 아래: 위쪽이 흐려지는 땅. 치수는 docs/scene.js의 SCENE과 같다."""
import sys,os,glob,numpy as np
sys.path.insert(0,'work');os.chdir('work')
from PIL import Image
import up as UP
O=os.path.dirname(os.path.abspath(__file__))+'/../../docs/backgrounds/';os.makedirs(O,exist_ok=True)
FAR,NEAR,MIX=780,280,60
names=sys.argv[1:] or [f'ch{i:02d}' for i in range(1,21)]+[f'{k}_{d}' for k in('gold','equipment','hero','pet') for d in('normal','nightmare','hell')]
for n in names:
    s=f'sd/out/{n}.png';o=O+n+'.webp'
    if not os.path.exists(s) or os.path.exists(o):continue
    a=Image.open(s).convert('RGB');u=UP.up(np.asarray(a));u=Image.blend(a.resize(u.size,Image.LANCZOS),u,.7).resize((1800,1000),Image.LANCZOS)
    c=Image.new('RGBA',(1800,FAR+NEAR));c.paste(u.crop((0,0,1800,FAR)),(0,0))
    g=np.asarray(u.crop((0,1000-NEAR,1800,1000)).convert('RGBA')).copy();m=np.ones(NEAR);t=np.linspace(0,1,MIX);m[:MIX]=t*t*(3-2*t);g[...,3]=(m[:,None]*255).astype('uint8')
    c.paste(Image.fromarray(g),(0,FAR));c.save(o,quality=86,method=6,alpha_quality=80);print(n,os.path.getsize(o)//1024,flush=True)
