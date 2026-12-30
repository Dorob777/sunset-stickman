import sys,time,numpy as np,torch
from PIL import Image
from spandrel import ModelLoader
torch.set_num_threads(2)
m=ModelLoader().load_from_file('sr/realesr-general-x4v3.pth').eval()
def up(rgb): # HxWx3 uint8 -> 2배
    H,W=rgb.shape[:2];out=np.zeros((H*4,W*4,3),np.float32);S=320;P=12
    with torch.inference_mode():
        for y in range(0,H,S):
            for x in range(0,W,S):
                y0,x0=max(0,y-P),max(0,x-P);t=rgb[y0:y+S+P,x0:x+S+P];r=m.model(torch.from_numpy(t.copy()).permute(2,0,1)[None].float()/255)[0].permute(1,2,0).numpy()
                h,w=min(S,H-y),min(S,W-x);out[y*4:(y+h)*4,x*4:(x+w)*4]=r[(y-y0)*4:(y-y0+h)*4,(x-x0)*4:(x-x0+w)*4]
    return Image.fromarray((np.clip(out,0,1)*255).astype('uint8')).resize((W*2,H*2),Image.LANCZOS)
if __name__=='__main__':
    for i in map(int,sys.argv[1:]):
        t=time.time();z=np.load(f'seg_{i:02d}.npz');rgb,a=z['rgb'],z['a']
        # 투명한 곳은 옆 색으로 채워 가장자리에 검은 테가 생기지 않게
        from scipy import ndimage as nd
        ix=nd.distance_transform_edt(a<40,return_distances=False,return_indices=True);f=rgb[ix[0],ix[1]]
        u=up(f);l=Image.fromarray(f).resize(u.size,Image.LANCZOS);Image.blend(l,u,.75).save(f'u_{i:02d}.png',compress_level=1);print(i,round(time.time()-t,1),flush=True)
