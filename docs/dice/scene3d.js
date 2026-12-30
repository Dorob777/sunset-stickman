/* 노을 다이스의 3D 무대(WebGL2). 좌표: x 오른쪽, y 위, z 앞(보는 쪽). 영웅 키가 1이다.
   인물 그림은 땅 위에 세운 판이다. 두께 층을 겹치고, 그림의 윤곽에서 볼록한 정도를 얻어 카메라가 움직이면 입체로 보이게 한다 */
const S3=(()=>{
const VS=`#version 300 es
in vec2 c;uniform mat4 M;uniform vec3 O,X,Y;out vec2 v;out vec3 w;${WARP}void main(){v=c;vec2 p=warp(c);w=O+X*p.x+Y*p.y;gl_Position=M*vec4(w,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 v;in vec3 w;out vec4 o;uniform sampler2D T;uniform vec4 R,C;uniform vec2 V,Z;uniform int K;uniform float A,H;uniform vec3 G;
float tri(float x){x=mod(x,2.);return x>1.?2.-x:x;}
vec4 at(vec2 p,float l){if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec4(0.);return textureLod(T,R.xy+R.zw*vec2(p.x,1.-p.y),l);}
void main(){
 if(K==0){o=texture(T,R.xy+R.zw*vec2(tri(v.x*V.x+V.y),1.-clamp((v.y*8.9-2.)/6.9,.005,.995)));o.rgb=mix(o.rgb,C.rgb,C.a);o.a=1.;return;}
 if(K==1){vec4 g=texture(T,R.xy+R.zw*vec2(tri(v.x*V.x+V.y),tri(v.y*3.)));float d=smoothstep(1.,.55,v.y);o=vec4(mix(g.rgb,C.rgb,C.a)*(1.4-.075*length(w.xz-vec2(0.,.3))),1.)*d;return;}
 if(K==4){float r=length(v-.5)*2.,e=fwidth(r)*1.5,a=(1.-smoothstep(1.-e,1.,r))*smoothstep(.72-e,.76,r)+(1.-smoothstep(0.,1.,r))*.35;o=vec4(C.rgb,1.)*a*A;return;}
 if(K==3){float a=at(v,H-1.).a*.55*A*(1.-v.y*.55);o=vec4(vec3(.03,.015,.06)*a,a);return;}
 if(K==2){vec4 t=at(v,0.);float a=smoothstep(.6,.85,t.a)*A;o=vec4(t.rgb*C.rgb*a,a);return;}
 vec2 p=v-V*(at(v,H).a-.45);vec4 t=at(p,0.);vec2 q=Z*exp2(H)*.8;
 vec3 n=normalize(vec3(at(p-vec2(q.x,0.),H).a-at(p+vec2(q.x,0.),H).a,at(p-vec2(0.,q.y),H).a-at(p+vec2(0.,q.y),H).a,.9));
 float l=.72+.5*max(0.,dot(n,normalize(vec3(-.55,.75,.6))))+.35*pow(max(0.,n.y*.7-n.x*.5),2.);
 t.rgb*=l*mix(vec3(1.),G,.22);t.rgb+=C.rgb*C.a*t.a;o=t*A;}`;
let g,P,U,cv,M=[],eye=[0,0,0],size=[1,1],lost=false;const TEX=new Map;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
function build(){TEX.clear();const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())throw Error(g.getShaderInfoLog(o));return o};P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,VS));g.attachShader(P,sh(g.FRAGMENT_SHADER,FS));g.bindAttribLocation(P,0,'c');g.linkProgram(P);g.useProgram(P);
 U=Object.fromEntries([...'MOXYTRCVZKAHGJQN','As'].map(n=>[n,g.getUniformLocation(P,n)]));g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,MESH,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)}
function init(c){cv=c;g=c.getContext('webgl2',{alpha:false,antialias:false,depth:false});if(!g)return false;c.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});c.addEventListener('webglcontextrestored',()=>{lost=false;build()});build();return true}
function bind(i){let t=TEX.get(i);if(!t){t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);for(const w of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,w,g.CLAMP_TO_EDGE)
  // 휴대폰 메모리를 아끼려고 오래 안 쓴 그림부터 내린다
  while(TEX.size>11){const [k,o]=TEX.entries().next().value;g.deleteTexture(o);TEX.delete(k)}}else{TEX.delete(i);g.bindTexture(g.TEXTURE_2D,t)}TEX.set(i,t)}
let net=false; // 지금 그리는 것이 관절로 움직이는 영웅인지
const quad=(k,O,X,Y,a=1)=>{g.uniform1i(U.K,k);g.uniform3f(U.O,...O);g.uniform3f(U.X,...X);g.uniform3f(U.Y,...Y);g.uniform1f(U.A,a);net?g.drawArrays(g.TRIANGLE_STRIP,4,MESHN):g.drawArrays(g.TRIANGLE_STRIP,0,4)};
const project=(x,y,z)=>{const p=[x,y,z,1],o=[0,1,3].map(r=>p.reduce((a,v,c)=>a+v*M[c*4+r],0));return[(o[0]/o[2]+1)/2*size[0],(1-o[1]/o[2])/2*size[1],M.k*size[1]/2/o[2]]};
/* cam {yaw,pitch,dist,at}. 가로로 최소 cam.half 만큼은 늘 보인다. lift는 장면을 위로 올리는 양(1이면 화면 반) */
function begin(host,cam){const r=host.getBoundingClientRect(),a=cv.parentNode.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(!w||!h)return false;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const st=`left:${r.left-a.left}px;top:${r.top-a.top}px;width:${r.width}px;height:${r.height}px`;if(cv.style.cssText!==st)cv.style.cssText=st;size=[r.width,r.height];
 const as=w/h,k=1/Math.max(cam.half/as/cam.dist,.3),cp=Math.cos(cam.pitch);eye=[cam.at[0]+Math.sin(cam.yaw)*cp*cam.dist,cam.at[1]+Math.sin(cam.pitch)*cam.dist,cam.at[2]+Math.cos(cam.yaw)*cp*cam.dist];const f=norm(sub(cam.at,eye)),s=norm(cross(f,[0,1,0])),u=cross(s,f),e=[-dot(s,eye),-dot(u,eye),dot(f,eye)];
 M=[];for(let c=0;c<4;c++){const [a,b,z]=c<3?[s[c],u[c],-f[c]]:e;M.push(a*k/as,b*k-z*(cam.lift??0),-z*1.01-(c===3?.2:0),-z)}M.k=k;M.yaw=Math.atan2(eye[0],eye[2]);if(!g||lost)return false;g.viewport(0,0,w,h);g.clearColor(.07,.05,.15,1);g.clear(g.COLOR_BUFFER_BIT);g.uniformMatrix4fv(U.M,false,M);return true}
/* 먼 풍경은 뒤에 세우고 땅 그림은 바닥에 눕힌다 */
function world(i,scroll,tint){if(!i.complete||!i.width)return;bind(i);const n=i.height;g.uniform4f(U.C,...tint);g.uniform4f(U.R,0,0,1,770/n);g.uniform2f(U.V,1.7,.15+scroll*.012);quad(0,[-13,-2.25,-7.5],[26,0,0],[0,8.9,0]);g.uniform4f(U.R,0,840/n,1,(n-845)/n);g.uniform2f(U.V,1.9,.1+scroll*.105);quad(1,[-9,0,5],[18,0,0],[0,0,-13])}
const ring=(x,z,r,c,a=1)=>{if(!g||lost)return;g.uniform4f(U.C,...c,1);quad(4,[x-r,.01,z+r],[2*r,0,0],[0,0,-2*r],a)};
/* s {i 그림, r [x,y,w,h] 픽셀, ax, ay 발 위치, z 픽셀당 길이, p [x,y,z], flip, lean, sq, a, hot 섬광, glow [r,g,b], rig·q 움직이는 영웅의 관절과 자세(puppet.js)} */
function sprite(s,shadow){if(!g||lost)return;net=!!s.q;g.uniform1i(U.N,net?1:0);if(net){g.uniform4fv(U.J,s.rig);g.uniform1fv(U.Q,s.q);g.uniform2f(U.As,s.i.width/2/PX,s.i.height/2/PX)}flat(s,shadow);net=false;g.uniform1i(U.N,0)}
function flat(s,shadow){const i=s.i;if(!i.complete||!i.width||!g||lost)return;const [x,y,w,h]=s.r??[0,0,i.width,i.height],W=w*s.z*(s.flip?-1:1)*(2-(s.sq??1)),Hh=h*s.z*(s.sq??1),ax=(s.ax??w/2)/w,by=(h-(s.ay??h))/h,c=Math.cos(s.lean??0),n=Math.sin(s.lean??0),X=[W*c,-W*n,0],Y=[Hh*n,Hh*c,0],[px,py,pz]=s.p,a=s.a??1;bind(i);g.uniform4f(U.R,x/i.width,y/i.height,w/i.width,h/i.height);
 const lod=Math.log2(Math.max(2,h/26));g.uniform1f(U.H,lod);g.uniform2f(U.Z,1/w,1/h);
 if(shadow)return quad(3,[px-W*ax-.32*Hh*-by,.004,pz+.34*Hh*by],[W,0,0],[.62*Hh,0,-.42*Hh],a);
 const o=[px-X[0]*ax-Y[0]*by,py-X[1]*ax-Y[1]*by,pz],D=.012*Math.min(1.6,Hh);g.uniform4f(U.C,.42,.38,.5,0);for(let k=7;k>0;k--)quad(2,[o[0],o[1],o[2]-D*k],X,Y,a);
 const dx=eye[0]-px,dz=eye[2]-pz;g.uniform2f(U.V,.07*dx/dz*(s.flip?-1:1)*Math.min(2,h/w),-.05*(eye[1]-Hh/2)/dz);g.uniform3f(U.G,...(s.glow??[1,1,1]));g.uniform4f(U.C,1,.9,.75,s.hot??0);quad(5,o,X,Y,a)}
return{init,begin,world,ring,sprite,project,get ok(){return !!g&&!lost}}})();
