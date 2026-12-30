import os
# 사용: gen.py jobs.json  — [{id,p,n,w,h,seed,steps,g,img?,str?}] → out/id.png
from lib import *
from PIL import Image
from DeepCache import DeepCacheSDHelper
J=json.load(open(sys.argv[1]));p=load();i2=I(**p.components)
for q in(p,i2):q.vae.enable_slicing()
def cut(pp,i,t,k): # 뒤쪽 단계는 안내 없이 한 번만 계산해 시간을 줄인다
    if pp._guidance_scale>1 and i%2 and i+1>=int(pp.num_timesteps*.6): # 짝수 단계에서만: 재사용하는 계산과 묶음 크기가 맞아야 한다
        for n in('prompt_embeds','add_text_embeds','add_time_ids'):
            if n in k and k[n] is not None:k[n]=k[n].chunk(2)[-1]
        pp._guidance_scale=0
    return k
for j in J:
    if os.path.exists(f"out/{j['id']}.png"):continue
    t=time.time();q=i2 if j.get('img') else p;h=DeepCacheSDHelper(pipe=q);h.set_params(cache_interval=2,cache_branch_id=0);h.enable()
    a=dict(prompt=j['p'],negative_prompt=j['n'],num_inference_steps=j.get('steps',24),guidance_scale=j.get('g',6.5),generator=torch.Generator().manual_seed(j.get('seed',7)),output_type='latent',callback_on_step_end=cut,callback_on_step_end_tensor_inputs=['latents','prompt_embeds','add_text_embeds','add_time_ids'])
    if j.get('img'):a.update(image=Image.open(j['img']).convert('RGB'),strength=j['str'])
    else:a.update(width=j['w'],height=j['h'])
    try:
        with torch.no_grad():
            l=q(**a).images;u=time.time();q.vae.to(torch.float32);im=q.vae.decode(l.float()/q.vae.config.scaling_factor).sample
    finally:h.disable()
    q.image_processor.postprocess(im.detach())[0].save(f"out/{j['id']}.png");print(j['id'],round(u-t),round(time.time()-u),flush=True)
