"""효과 그림 17장(work/out/fx_*.png, 검은 바탕의 흰 빛)을 256px 칸으로 묶어 docs/fx.webp를, 궁극기 그림 24장으로 docs/ults를 만든다. 순서는 docs/skill.js의 FXN과 같다."""
import os,glob,numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__))+'/../../docs/'
N='slash impact ring bolt ice flame pillar tornado dome aura smoke void clock rays blast motes rune'.split()
S=Image.new('L',(1280,1024))
for i,n in enumerate(N):
    a=np.asarray(Image.open(f'work/out/fx_{n}.png').convert('L')).astype(float);b=np.percentile(np.r_[a[0],a[-1],a[:,0],a[:,-1]],60)+8;a=np.clip((a-b)*255/max(1,np.percentile(a,99.7)-b),0,255) # 바탕을 완전한 검정으로
    im=Image.fromarray(a.astype('uint8')).resize((256,256),Image.LANCZOS);a=np.asarray(im).astype(float)
    y,x=np.mgrid[-1:1:256j,-1:1:256j];e=np.clip((1-np.hypot(x,y))/.15,0,1) # 둥글게, 칸 가장자리는 부드럽게 사라진다
    if n in('slash','flame','tornado','clock','dome'):e=np.clip((1-np.maximum(abs(x),abs(y)))/.05,0,1)
    if n in('ice','aura'):e=np.clip((1-np.maximum(abs(x),-y))/.05,0,1)
    if n in('bolt','pillar'):e=np.clip((1-abs(x))/.2,0,1)
    if n=='ring':e=e*np.clip((np.hypot(x,y)-.35)/.08,0,1)
    S.paste(Image.fromarray((a*e).astype('uint8')),(i%5*256,i//5*256))
S.convert('RGB').save(H+'fx.webp',quality=88,method=6);os.makedirs(H+'ults',exist_ok=True)
for f in glob.glob('work/out/ult_*.png'):Image.open(f).convert('RGB').resize((192,192),Image.LANCZOS).save(H+'ults/'+os.path.basename(f)[4:-4]+'.webp',quality=86,method=6)
