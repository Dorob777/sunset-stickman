import os
import numpy as np,onnxruntime as ort
from PIL import Image
o=ort.SessionOptions();o.intra_op_num_threads=4
_s=None
def matte(im): # RGB → 알파(0~1)
    global _s
    if _s is None:_s=ort.InferenceSession('work/mat/isnet-general-use.onnx',o)
    x=np.asarray(im.resize((1024,1024),Image.LANCZOS)).astype('float32')/255;x=x-.5
    y=_s.run(None,{_s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('float32')})[0].squeeze();y=(y-y.min())/(y.max()-y.min())
    return np.asarray(Image.fromarray((y*255).astype('uint8')).resize(im.size,Image.LANCZOS)).astype(float)/255
