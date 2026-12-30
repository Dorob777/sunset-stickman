"""모델이 모양을 못 맞추는 효과 8장을 노이즈로 계산해 work/out/fx_*.png(512px, 검은 바탕의 흰 빛)로 쓴다."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
N=512;R=np.random.default_rng(7);y,x=np.mgrid[-1:1:N*1j,-1:1:N*1j];r=np.hypot(x,y);t=np.arctan2(y,x)
def noise(fx,fy,o=5): # 겹친 노이즈 0~1
    s=0;w=0
    for i in range(o):
        g=R.random((max(2,int(fy*2**i)),max(2,int(fx*2**i))));s=s+np.asarray(Image.fromarray((g*255).astype('uint8')).resize((N,N),Image.BICUBIC))/255/2**i;w+=1/2**i
    s/=w;return np.clip((s-.25)/.5,0,1)
def at(n,u,v):return n[np.clip(((v+1)/2*(N-1)),0,N-1).astype(int),np.clip(((u+1)/2*(N-1)),0,N-1).astype(int)]
blur=lambda a,k:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(k)))/255.
def out(n,a,k=9,g=.7):a=a+blur(a,k)*g+blur(a,k*3)*g*.6;Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(f'work/out/fx_{n}.png')
def draw(f,s=2):
    im=Image.new('L',(N*s,N*s));f(ImageDraw.Draw(im),N*s);return np.asarray(im.resize((N,N),Image.LANCZOS))/255.
# 검기: 바깥날은 또렷하고 안쪽은 결을 따라 흩어진다
q=np.hypot(x,y-.4);a=np.arctan2(y-.4,x);u=(a+np.pi)/np.pi*2-1;w=np.clip(1-np.abs(u)**2.2,0,1);d=np.clip((.9-q)/(.6*w+1e-3),-1,2);st=at(noise(5,90,3),u,np.clip(d*2-1,-1,1))
s=np.where((d>0)&(d<1)&(np.abs(u)<1)&(y<.4),np.clip(1-d,0,1)**1.5*(.35+.9*st)+np.exp(-d*14)*1.1,0);out('slash',s*np.clip(w*3,0,1),5,.5)
# 번개: 가운데를 계속 꺾어 만든 줄기와 잔가지
def path(p,q,j,n=6):
    P=[np.array(p,float),np.array(q,float)]
    for _ in range(n):
        Q=[P[0]]
        for a,b in zip(P,P[1:]):m=(a+b)/2;m[0]+=R.normal(0,j);Q+=[m,b]
        P=Q;j*=.55
    return P
def bolt(d,S):
    M=path((.5,-.02),(.5,1.02),.13);d.line([tuple(p*S) for p in M],fill=255,width=13)
    for i in R.choice(np.arange(6,54),8,False):
        p=M[i];L=.12+R.random()*.2;d.line([tuple(p2*S) for p2 in path(p,p+[R.choice([-1,1])*L,L*1.1],.05,4)],fill=190,width=5)
out('bolt',draw(bolt),7,.9)
# 불길: 노이즈로 휘게 한 노이즈가 한쪽으로 흐르고, 불꽃 혀마다 길이가 다르다
def fire(u,v,L,fu,fv,sw): # u 뿌리 0~끝 1, v -1~1, L 혀 길이, sw 가로로 흐르는지
    w=noise(4,4,4)-.5;n=noise(fu,fv,5);k=at(n,np.clip(x+w*.3,-1,1),np.clip(y+w*.3,-1,1));q=np.clip(v+w*.35*u,-1,1);tip=at(noise(1,8,3) if sw else noise(8,1,3),0*q if sw else q,q if sw else 0*q)
    return np.clip((L(q)*(.45+.75*tip)-u)*2.6,0,1)*np.clip(k*1.7-.35,.12,1)*np.clip((1-np.abs(v))*6,0,1)
R=np.random.default_rng(3);u=(x+1)/2;v=y/(.16+.78*u**.8);out('flame',fire(u,v,lambda q:1.25-.35*q*q,4,12,1)*np.clip(u*14,0,1)*np.clip((1-u)*6,0,1),7,.45)
u=(1-y)/2;out('aura',fire(u,x,lambda q:.75+.35*np.abs(q),12,4,0)*(.3+.7*np.clip(np.abs(x)*1.7,0,1))*np.clip(u*5,0,1)*np.clip((1-np.abs(x))*4,0,1)*.85,7,.3) # 가운데의 영웅은 가리지 않는다
R=np.random.default_rng(9)
# 보호막: 테두리로 갈수록 밝은 구와 육각 무늬
z=np.sqrt(np.clip(1-(r/.92)**2,0,1));h=1/(.45+z);X,Y=x*h*5.5,y*h*5.5
def hexd(X,Y):
    a=np.stack([X%1-.5,Y%3**.5-3**.5/2]);b=np.stack([(X-.5)%1-.5,(Y-3**.5/2)%3**.5-3**.5/2]);c=np.where((a**2).sum(0)<(b**2).sum(0),a,b);c=np.abs(c);return .5-np.maximum(c[0],c[0]*.5+c[1]*3**.5/2)
e=np.clip(1-hexd(X,Y)/.045,0,1);out('dome',np.where(r<.92,(1-z)**2.2*1.0+e*.42*(.25+(1-z))*(.4+noise(4,4,3))+np.exp(-((x+.35)**2+(y+.42)**2)*22)*.35,0),6,.4)
# 얼음: 면마다 밝기가 다른 결정
def ice(d,S):
    for i in sorted(range(13),key=lambda i:-abs(i-6)*0+R.random()):
        k=(i-6)/6;H=(.93-.55*abs(k)**1.2)*(.75+.3*R.random());b=np.array([.5+k*.3,.99]);T=np.array([.5+k*.46+R.normal(0,.02),1-H]);W=.045+.03*R.random();s=b+[0,-.02];m=b*.35+T*.65
        P=lambda *l:[tuple(p*S) for p in l]
        d.polygon(P(b-[W,0],m-[W*.95,0],T,m+[W*.1,.02],b+[W*.1,0]),fill=int(150+60*R.random()));d.polygon(P(b+[W*.1,0],m+[W*.1,.02],T,m+[W*.95,0],b+[W,0]),fill=int(60+50*R.random()));d.line(P(b+[W*.1,0],m+[W*.1,.02],T),fill=255,width=4);d.line(P(m-[W*.95,0],T,m+[W*.95,0]),fill=230,width=3)
out('ice',draw(ice)*(.7+.4*noise(5,9,4)),6,.35)
# 시계: 어두운 판 위의 빛나는 고리, 눈금, 바늘
def clock(d,S):
    c=S/2
    for k,w in((.92,12),(.84,4),(.52,4)):d.ellipse([c-c*k,c-c*k,c+c*k,c+c*k],outline=255,width=w)
    for i in range(60):
        a=i*np.pi/30;L=(.66 if i%5==0 else .79);d.line([c+np.cos(a)*c*L,c+np.sin(a)*c*L,c+np.cos(a)*c*.84,c+np.sin(a)*c*.84],fill=255 if i%5==0 else 150,width=14 if i%5==0 else 4)
    for a,L,w in((-1.05,.74,.035),(-2.5,.46,.05)):
        v=np.array([np.cos(a),np.sin(a)]);n=np.array([-v[1],v[0]]);d.polygon([tuple((c+p*c)) for p in(-v*.12,n*w+v*.12,v*L,-n*w+v*.12)],fill=255)
    d.ellipse([c-26,c-26,c+26,c+26],fill=255)
out('clock',draw(clock)*(.75+.3*noise(5,5,3)),7,.8)
# 회오리: 위로 갈수록 넓어지는 소용돌이
u=(1-y)/2;w=.12+.8*u**1.1;v=(x-np.sin(u*7)*.06)/w;ok=np.abs(v)<1;an=np.arcsin(np.clip(v,-1,1))/np.pi*2;n=at(noise(3,34,4),an,np.clip(y+v*.16+(1-np.sqrt(np.clip(1-v*v,0,1)))*.12,-1,1))
out('tornado',np.where(ok,np.clip(n*1.9-.75,0,1)*(.45+.55*np.abs(v))*np.clip((1-np.abs(v))*7,0,1),0)*np.clip((1-u)*7,0,1),6,.5)
