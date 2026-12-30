import glob,os
from PIL import Image,ImageChops,ImageFilter
FXN='slash impact ring bolt ice flame pillar tornado dome aura smoke void clock rays blast motes rune'.split();D=os.path.dirname(os.path.abspath(__file__))+'/../../docs/';fx=Image.open(D+'fx.webp').convert('RGB');os.makedirs(D+'dice/skills',exist_ok=True)
A={'h3':('blast',(255,110,30),.75),'h4':('bolt',(255,236,120),1),'h5':('impact',(255,90,70),.8),'h6':('aura',(255,190,70),.7),'h7':('pillar',(255,244,200),.9),'h2':('ring',(120,190,255),.6),'m5':('bolt',(255,240,130),1),'m3':('ice',(150,230,255),.45),'m1':('rune',(170,130,255),.6),'m7':('void',(200,90,255),.6),'p3':('smoke',(120,255,60),.75),'p6':('blast',(140,255,60),.7),'p1':('smoke',(90,220,40),.35),'d3':('rays',(255,200,90),.5),'d8':('rays',(255,210,90),.7),'d2':('ring',(255,190,80),.5),'d4':('tornado',(255,220,150),.4),'p7':('aura',(120,255,70),.6)}
for f in sorted(glob.glob('*.png')):
    k=f[:-4];i=Image.open(f).convert('RGB')
    if k in A:
        n,c,a=A[k];q=FXN.index(n);t=fx.crop((q%5*256,q//5*256,q%5*256+256,q//5*256+256)).resize((384,384),Image.LANCZOS);i=ImageChops.screen(i,ImageChops.multiply(t,Image.new('RGB',t.size,tuple(int(x*a) for x in c))))
    i.resize((192,192),Image.LANCZOS).save(D+f'dice/skills/{k}.webp',quality=84,method=6)
