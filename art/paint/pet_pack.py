"""펫 그림 한 장(생성본)을 배경에서 떼어 384px 한 장으로 만든다."""
import sys,os,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
from mat import matte
os.chdir('work')
FLIP=set(json.load(open('flip.json'))) if os.path.exists('flip.json') else set() # 왼쪽을 보고 나온 펫
O=os.path.dirname(os.path.abspath(__file__))+'/../../docs/pets/';C=384
def cutout(src,flip):
    im=Image.open(src).convert('RGB');a=matte(im)
    if 'pet19' in src:p=np.asarray(im).astype(float);q=nd.gaussian_filter((p.max(2)-p.min(2))/(p.max(2)+30),1.5);a=np.maximum(a,np.clip((q-.1)/.1,0,1)) # 달팽이는 몸통이 빠져서 색이 있는 곳을 더한다
    l,n=nd.label(a>.2);s=np.bincount(l.ravel());s[0]=0;a=a*np.isin(l,np.where(s>s.max()*.02)[0]) # 떨어진 부스러기는 버린다
    c=np.asarray(im).astype(float);ix=nd.distance_transform_edt(a<.95,return_distances=False,return_indices=True);m=a<.95;c[m]=.25*c[m]+.75*c[ix[0],ix[1]][m] # 가장자리에 밴 배경색을 안쪽 색으로
    ys,xs=np.where(a>.1);o=Image.fromarray(np.dstack([c,a*255]).astype('uint8')[ys.min():ys.max()+1,xs.min():xs.max()+1]);return o.transpose(Image.FLIP_LEFT_RIGHT) if flip else o
def full(o): # 발밑이 376에 닿게 384px 칸에 놓는다. 움직임은 게임이 뼈대로 만든다(docs/pet-anim.js)
    k=min(368/o.width,368/o.height);o=o.convert('RGBa').resize((round(o.width*k),round(o.height*k)),Image.LANCZOS);b=Image.new('RGBa',(C,C));b.paste(o,((C-o.width)//2,376-o.height));return b.convert('RGBA')
if __name__=='__main__':
    for i in(map(int,sys.argv[1:]) if len(sys.argv)>1 else range(30)):
        s=f'out/pet{i+1:02d}.png'
        if os.path.exists(s):full(cutout(s,i in FLIP)).save(O+f'pet_{i+1:03d}.webp',quality=86,method=6);print(i+1,flush=True)
