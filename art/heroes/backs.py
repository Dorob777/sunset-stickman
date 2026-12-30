# 배경이 있는 전신 시안에서 이름표와 인물을 지워 영웅 뒤에 깔 배경 docs/dice/back/영웅.webp를 만든다(LaMa).
# 실행 폴더에 있어야 하는 것: 영웅.png(칸만 자른 시안), 영웅.bl.png(BiRefNet 마스크), big-lama.pt.  python3 backs.py 영웅... orc_M의 가운데 얼룩은 뒤에 손으로 메웠다
import os,sys,time,numpy as np,torch
from PIL import Image,ImageFilter
from scipy import ndimage as nd
D=os.path.dirname(os.path.abspath(__file__));O=D+'/../../docs/dice/'
torch.set_num_threads(2);_m=torch._C.import_ir_module(torch._C.CompilationUnit(),'big-lama.pt',torch.device('cpu'),{},False);lama=lambda *a:_m._get_method('forward')(*a)
def inpaint(rgb,m):
    h,w=rgb.shape[:2];H,W=-h%8,-w%8;f=np.pad(rgb,((0,H),(0,W),(0,0)),'symmetric');k=np.pad(m,((0,H),(0,W)),'symmetric')
    with torch.inference_mode():r=lama(torch.from_numpy(f.copy()).permute(2,0,1)[None].float()/255,torch.from_numpy(k.astype('f4'))[None,None])[0].permute(1,2,0).numpy()
    return (np.clip(r[:h,:w],0,1)*255).astype('u1')
step=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
for k in sys.argv[1:]:
    t=time.time();rgb=np.asarray(Image.open(k+'.png').convert('RGB'));a=np.asarray(Image.open(k+'.bl.png'))/255.;h,w=a.shape;yy,xx=np.mgrid[:h,:w]
    corner=(np.minimum(xx,w-1-xx)+np.minimum(yy,h-1-yy)<30)&((np.minimum(xx,w-1-xx)<26)&(np.minimum(yy,h-1-yy)<26));lab=(xx<214)&(yy<64)&(nd.maximum_filter(a,5)<.3)|corner;clean=inpaint(rgb,lab)
    a=step(.06,.94,a);hole=nd.binary_dilation(a>.04,iterations=7);back=inpaint(clean,hole|lab)
    Image.fromarray(back).filter(ImageFilter.GaussianBlur(1.1)).resize((480,round(480*h/w)),Image.LANCZOS).save(O+f'back/{k}.webp',quality=72,method=6)
    Image.fromarray(clean).save(k+'.clean.png');print(k,round(time.time()-t,1),flush=True)
