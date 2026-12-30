"""펫 그림 한 장(생성본)을 배경에서 떼어 256px 칸 6개(대기 2, 이동 2, 공격, 스킬)로 만든다."""
import sys,os,json,numpy as np
from PIL import Image,ImageEnhance
from scipy import ndimage as nd
from mat import matte
os.chdir('work')
FLIP=set(json.load(open('flip.json'))) if os.path.exists('flip.json') else set() # 왼쪽을 보고 나온 펫
AIR={2,3,4,5,8,9,17,18,21,28} # 다리로 걷지 않는 펫(0부터)
O=os.path.dirname(os.path.abspath(__file__))+'/../../docs/pets/';C=256
def cutout(src,flip):
    im=Image.open(src).convert('RGB');a=matte(im)
    if 'pet19' in src:p=np.asarray(im).astype(float);q=nd.gaussian_filter((p.max(2)-p.min(2))/(p.max(2)+30),1.5);a=np.maximum(a,np.clip((q-.1)/.1,0,1)) # 달팽이는 몸통이 빠져서 색이 있는 곳을 더한다
    l,n=nd.label(a>.2);s=np.bincount(l.ravel());s[0]=0;a=a*np.isin(l,np.where(s>s.max()*.02)[0]) # 떨어진 부스러기는 버린다
    c=np.asarray(im).astype(float);ix=nd.distance_transform_edt(a<.95,return_distances=False,return_indices=True);m=a<.95;c[m]=.25*c[m]+.75*c[ix[0],ix[1]][m] # 가장자리에 밴 배경색을 안쪽 색으로
    ys,xs=np.where(a>.1);o=Image.fromarray(np.dstack([c,a*255]).astype('uint8')[ys.min():ys.max()+1,xs.min():xs.max()+1]);return o.transpose(Image.FLIP_LEFT_RIGHT) if flip else o
def frames(o,air):
    k=min(222/o.width,212/o.height);o=o.convert('RGBa').resize((round(o.width*k),round(o.height*k)),Image.LANCZOS);b=Image.new('RGBa',(C,C));b.paste(o,((C-o.width)//2,236-o.height));B=np.asarray(b).astype(float);Y,X=np.mgrid[0:C,0:C].astype(float);H=o.height;foot=236;cx=C/2
    def warp(fx,fy):return Image.fromarray(np.clip(np.dstack([nd.map_coordinates(B[...,i],[fy,fx],order=1) for i in range(4)]),0,255).astype('uint8'),'RGBa')
    up=(foot-Y)/H # 0 발, 1 머리
    def walk(s): # 다리만 앞뒤로 벌리고 몸은 살짝 들썩인다
        leg=np.clip(1-up/.38,0,1)**1.3*np.sin((X-cx)/o.width*9.4)*s*8;return warp(X-leg,Y+2*(s>0)*np.clip(up/.4,0,1))
    def flap(s):q=1+s*.07*np.clip((up-.45)/.55,0,1);return warp(X-s*3*np.sin(up*6),foot-(foot-Y)/q)
    def lean(d,sx):r=np.radians(d);x,y=X-cx,Y-foot;return warp(cx+(x*np.cos(r)+y*np.sin(r))/sx,foot+(-x*np.sin(r)+y*np.cos(r)))
    sk=lean(-5,1).convert('RGBA');sk=ImageEnhance.Color(ImageEnhance.Brightness(sk).enhance(1.22)).enhance(1.15)
    F=[b,warp(X,foot-(foot-Y)/.975),*(map(flap,(1,-1)) if air else map(walk,(1,-1))),lean(9,1.05),sk]
    s=Image.new('RGBA',(C*6,C))
    for i,f in enumerate(F):s.paste(f.convert('RGBA'),(i*C,0))
    return s
if __name__=='__main__':
    for i in(map(int,sys.argv[1:]) if len(sys.argv)>1 else range(30)):
        s=f'out/pet{i+1:02d}.png' if i>=0 else 'out/t_pet.png'
        if os.path.exists(s):r=frames(cutout(s,i in FLIP or i<0),i in AIR);r.save(O+f'pet_{i+1:03d}.webp' if i>=0 else 't.webp',quality=86,method=6);r.save(f'f{i+1:02d}.png');print(i+1,flush=True)
