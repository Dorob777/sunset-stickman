"""새로 칠한 장비 그림(9칸씩)을 배경에서 떼어 docs/items.webp 한 장과 docs/items.js를 만든다. 순서는 art/cut_items.py가 자른 원본과 같다."""
import sys,os,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../../art')
from cut_items import COUNT
from PIL import Image,ImageEnhance
from scipy import ndimage as nd
from mat import matte
os.chdir('work');D=os.path.dirname(os.path.abspath(__file__))+'/../../docs/'
CELL,COLS,Q=160,15,1024//3;cells=[];start={}
for n,N in COUNT.items():
    start[n]=len(cells)
    for b in range(0,N,9):
        im=Image.open(f'out/{n}{b//9}.png').convert('RGB');m0=np.asarray(Image.open(f'it/{n}{b//9}_m.png'))>60;a=matte(im);near=nd.binary_dilation(m0,iterations=14);a=a*near
        a=np.maximum(a,nd.gaussian_filter(nd.binary_erosion(m0,iterations=5).astype(float),1.5)) # 원래 그림의 안쪽은 언제나 남긴다
        c=np.asarray(ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(1.12)).enhance(1.2)).astype(float);w=a<.9;ix=nd.distance_transform_edt(w,return_distances=False,return_indices=True);c[w]=.3*c[w]+.7*c[ix[0],ix[1]][w]
        A=Image.fromarray(np.dstack([c,a*255]).astype('uint8'))
        for i in range(min(9,N-b)):
            t=A.crop((i%3*Q,i//3*Q,(i%3+1)*Q,(i//3+1)*Q));t=t.crop(t.getchannel('A').point(lambda v:255*(v>30)).getbbox()).convert('RGBa');k=(CELL-8)/max(t.size);cells.append(t.resize((round(t.width*k),round(t.height*k)),Image.LANCZOS).convert('RGBA'))
    print(n,flush=True)
R=-(-len(cells)//COLS);assert len(cells)==sum(COUNT.values());s=Image.new('RGBA',(COLS*CELL,R*CELL))
for i,c in enumerate(cells):s.paste(c,(i%COLS*CELL+(CELL-c.width)//2,i//COLS*CELL+(CELL-c.height)//2))
s.save(D+'items.webp',quality=86,alpha_quality=92,method=6)
open(D+'items.js','w').write('// art/paint/item_pack.py가 만든 파일. start: 부위별 첫 칸\nconst ICONS='+json.dumps(dict(cell=CELL,cols=COLS,rows=R,start=start),separators=(',',':'))+';\n')
o=Image.new('RGB',s.size,(236,222,200));o.paste(s,(0,0),s);o.resize((1800,s.height*1800//s.width)).save('items_view.png');print(os.path.getsize(D+'items.webp')//1024,'KB')
