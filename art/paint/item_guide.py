import sys,json,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../../art')
from cut_items import cut,COUNT
from PIL import Image,ImageFilter
from scipy import ndimage as nd
DESC=dict(weapon='ornate fantasy swords, polished engraved steel and enchanted blades, gold fittings, leather wrapped grips, glowing gems',helmet='ornate fantasy knight helmets, engraved plate metal, gold trim, battle worn steel',shield='ornate fantasy shields, engraved plate metal, gold relief emblems, gems, battle worn steel',armor='ornate fantasy chest plate armors with pauldrons and cloth, engraved metal, leather belts, empty armor display',ring='ornate fantasy magic rings, polished gold and silver jewelry, faceted glowing gemstones',necklace='ornate fantasy amulet pendants on chains, polished gold and silver jewelry, faceted glowing gemstones')
J=[];C=1024//3;os.makedirs('it',exist_ok=True)
for n in COUNT:
    L=cut(n)
    for b in range(0,len(L),9):
        o=np.zeros((1024,1024,4))
        for i,a in enumerate(L[b:b+9]):
            a=a.astype(float);h,w=a.shape[:2];lum=a[...,:3].max(2);al=a[...,3]>120
            edge=al&~nd.binary_erosion(al,iterations=9)&(lum<75)    # 바깥 검은 테두리만 걷어 낸다
            keep=al&~edge;keep=nd.binary_opening(keep,iterations=1)
            rgb=a[...,:3].copy();dark=al&(rgb.max(2)<45);rgb[dark]=rgb[dark]*.5+np.array([52,48,46])*.5
            im=Image.fromarray(np.dstack([rgb,keep*255]).astype('uint8')).convert('RGBa');k=300/max(im.size);im=im.resize((round(w*k),round(h*k)),Image.LANCZOS).convert('RGBA')
            x,y=i%3*C+(C-im.width)//2,i//3*C+(C-im.height)//2;o[y:y+im.height,x:x+im.width]=np.asarray(im)
        Image.fromarray(o[...,3].astype('uint8')).save(f'it/{n}{b//9}_m.png')
        r=np.random.RandomState(b);al=o[...,3:]/255;c=o[...,:3];g=c.mean(2,keepdims=True);c=(g+(c-g)*.72)*.82
        im=c*al+np.array([58,60,66])*(1-al)+r.normal(0,16,(1024,1024,1))
        Image.fromarray(np.clip(im,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6)).save(f'in/{n}{b//9}.png')
        J.append(dict(id=f'{n}{b//9}',p='grid of nine separate '+DESC[n]+', photorealistic dark fantasy AAA rpg item renders, dramatic studio light, metallic reflections, intricate detail, plain dark gray background',n='cartoon, outline, cel shading, flat color, vector, anime, toy, plastic, text, watermark, hands, person, face, blurry, lowres',img=f'in/{n}{b//9}.png',str=.68,g=7,steps=30,seed=5+b))
json.dump(J,open('item.json','w'));json.dump([dict(j,id=j['id']+f'_s{int(s*100)}',str=s) for j in(J[0],J[4]) for s in(.68,.8)],open('t2.json','w'));print(len(J))
