import torch,time,json,sys,os
from diffusers import StableDiffusionXLPipeline as P,StableDiffusionXLImg2ImgPipeline as I,DPMSolverMultistepScheduler as S
torch.set_num_threads(4);D='work/x'
def load():
    p=P.from_pretrained(D,torch_dtype=torch.bfloat16,use_safetensors=True)
    p.scheduler=S.from_config(p.scheduler.config,use_karras_sigmas=True)
    p.unet.to(memory_format=torch.channels_last);p.vae.to(torch.float32);p.set_progress_bar_config(disable=True);return p
