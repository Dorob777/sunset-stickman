# 얼굴 24장: docs/dice/puppet.js의 머리 위치(RIG)로 body를 잘라 back 위에 얹는다. 실행: python3 art/heroes/faces.py
import os,re
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/../../docs/dice/'
for k,x,y in re.findall(r"(\w+_[MF]):\{h:\[(\d+),(\d+)\]",open(D+'puppet.js').read()):
    b=Image.open(D+f'body/{k}.webp').convert('RGBA');bk=Image.open(D+f'back/{k}.webp').convert('RGBA');w,h=b.size;z=max(w/bk.width,h/bk.height);bk=bk.resize((round(bk.width*z),round(bk.height*z)),Image.LANCZOS)
    r=k.split('_')[0];Z={'ogre':320,'orc':310,'beast':310,'dwarf':310,'demon':290,'dragon':280}.get(r,256);x0=int(int(x)*2-14-Z/2);y0=int(max(-14,int(y)*2+{'dwarf':50,'beast':20}.get(r,14)-Z/2));o=(bk.width-w)//2
    c=bk.crop((x0+o,max(0,y0),x0+o+Z,max(0,y0)+Z));t=Image.new('RGBA',(Z,Z));t.paste(b,(-x0,-y0));c.alpha_composite(t);c.convert('RGB').resize((384,384),Image.LANCZOS).save(D+f'faces/{k}.webp',quality=86,method=6)
