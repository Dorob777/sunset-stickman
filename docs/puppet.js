/* 인물 그리기. 매 화면 한 번, 나와 있는 인물을 모두 WebGL 캔버스(PC)의 칸에 그려 두고 2D 그림(색, 재질, 차폐)이 그 칸을 가져다 쓴다.
   영웅은 heroes/종족_성별.webp 안의 한 장(hero-anim.js가 고른다)을 그대로 쓰고, 몬스터는 그림 한 장의 다리, 몸, 날개를 휘어 움직인다 */
const PUP={},PC=document.createElement('canvas'),PB=document.createElement('canvas'),pbx=PB.getContext('2d'); // PB: PC를 한 번만 옮겨 둔 사본. 2D 그림은 여기서 가져간다
let pg=null,puni;
const PVS=`attribute vec2 q;varying vec2 uv;uniform vec2 S,C,F;uniform vec4 O,J,L,B;uniform vec3 M;uniform float K,D,W,N;uniform vec4 BA[8];uniform vec3 BB[8];
vec2 rot(vec2 p,vec2 c,float a){p-=c;float s=sin(a),k=cos(a);return c+vec2(p.x*k-p.y*s,p.x*s+p.y*k);}
void main(){vec2 p=q*S;uv=O.xy+q*O.zw;float hip=J.z,sx=J.w,t=M.x,h=S.y,s=clamp((h-p.y)/h,0.,1.);
 if(N>4.5){vec2 o=p/S,m=vec2(0.);for(int i=0;i<8;i++){vec4 b=BA[i];vec3 r=BB[i];if(r.z<=0.)continue;vec2 a=b.zw-b.xy,e=o-b.xy;float l=dot(a,a),u=dot(e,a)/l,v=length(e-a*clamp(u,0.,1.)),w=smoothstep(-.12,.4,u)*(1.-smoothstep(r.z,r.z*1.7,v));vec2 q=e*mix(1.,r.y,w);m+=rot(q,vec2(0.),r.x*w)-e;}p+=m*S;} // 펫: 관절에서 멀수록 많이 도는 뼈
 else if(N>=0.){float lw=smoothstep(hip-.04*h,hip+.12*h,p.y),r=smoothstep(sx-.04*h,sx+.04*h,p.x),px=sx+mix(-.05,.05,r)*h,ky=hip+(h-hip)*.5;
  p=rot(p,vec2(px,ky),mix(L.y,L.z,r)*smoothstep(ky-.05*h,ky+.05*h,p.y));p=rot(p,vec2(px,hip),mix(B.x,B.y,r)*lw);
  p=rot(p,vec2(sx,hip),L.x*smoothstep(hip+.05*h,hip-.25*h,p.y));}
 float d=(p.x-sx)/h;
 if(N<0.){}else if(N<.5)p.x+=M.y*h*sin(t*2.2+s*7.)*smoothstep(.1,.24,abs(d));               // 옷자락
 else if(N<1.5){p.x=sx+(p.x-sx)*(1.+.07*sin(t*5.)*(1.-s));p.x+=M.y*h*2.*sin(t*3.+s*4.)*s;}   // 젤리
 else if(N<2.5)p.y-=M.y*h*3.*sin(t*6.)*smoothstep(.16,.6,abs(d))*s*1.6;                      // 날갯짓
 else if(N<3.5)p.y-=max(0.,sin(t*9.+d*26.))*.05*h*smoothstep(.15,.4,abs(d))*(1.-s)*M.z;      // 여러 다리
 else if(N>4.5)p.y+=M.y*h*sin(t-(p.x/S.x)*5.)*(1.3-p.x/S.x);                                 // 유영하는 몸
 else p.x+=M.y*h*2.5*sin(t*2.+s*5.+d*4.)*s;                                                 // 나무와 여러 머리
 p.y=h-(h-p.y)*(1.+B.z);p.x=sx+(p.x-sx)*W;
 vec2 o=C+vec2((p.x-sx)*D,p.y-h)*K;gl_Position=vec4(o.x/F.x*2.-1.,1.-o.y/F.y*2.,0.,1.);}`;
const PFS=`precision mediump float;varying vec2 uv;uniform sampler2D T;uniform vec2 P2;uniform vec4 G,O2;uniform float Z,Y;
vec4 at(vec2 d){vec2 u=uv+d;if(u.x<O2.x||u.x>O2.z||u.y<O2.y||u.y>O2.w)return vec4(0.);return texture2D(T,u,-.6);}
void main(){vec4 c=at(vec2(0.));
 if(Z<.5){gl_FragColor=c;return;}
 if(Z<1.5){vec2 r=P2*2.;vec2 n=vec2(at(vec2(-r.x,0.)).a-at(vec2(r.x,0.)).a,at(vec2(0.,-r.y)).a-at(vec2(0.,r.y)).a)*.3;n.x*=Y;gl_FragColor=vec4(.5+n.x,.5+n.y,.8,1.)*c.a*.3;return;} // 그림에 이미 명암이 있으므로 지역의 빛은 30%만 받는다
 if(Z<2.5){gl_FragColor=vec4(c.a);return;}
 float g=0.;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 k=vec2(cos(a),sin(a));g+=at(k*P2).a+at(k*P2*2.).a*.6;}g=min(1.,g/8.);gl_FragColor=vec4(G.rgb,1.)*g*G.a;}`;
function initPup(){
 {const o={alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true};pg=PC.getContext('webgl2',o)??PC.getContext('webgl',o)}if(!pg)return;
 const p=pg.createProgram();for(const [t,s] of[[pg.VERTEX_SHADER,PVS],[pg.FRAGMENT_SHADER,PFS]]){const h=pg.createShader(t);pg.shaderSource(h,s);pg.compileShader(h);pg.attachShader(p,h)}pg.linkProgram(p);
 if(!pg.getProgramParameter(p,pg.LINK_STATUS)){if(!pg.isContextLost())console.error('인물 셰이더 오류',pg.getProgramInfoLog(p),...pg.getAttachedShaders(p).map(s=>pg.getShaderInfoLog(s)));pg=null;return}
 pg.useProgram(p);const v=[],n=20,m=28;for(let j=0;j<m;j++)for(let i=0;i<n;i++)for(const [a,b] of[[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]])v.push((i+a)/n,(j+b)/m);pg.N=v.length/2;
 pg.bindBuffer(pg.ARRAY_BUFFER,pg.createBuffer());pg.bufferData(pg.ARRAY_BUFFER,new Float32Array(v),pg.STATIC_DRAW);const q=pg.getAttribLocation(p,'q');pg.enableVertexAttribArray(q);pg.vertexAttribPointer(q,2,pg.FLOAT,false,0,0);
 pg.enable(pg.BLEND);pg.blendFunc(pg.ONE,pg.ONE_MINUS_SRC_ALPHA);pg.enable(pg.SCISSOR_TEST);pg.pixelStorei(pg.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 puni=new Proxy({},{get:(o,k)=>k in o?o[k]:o[k]=pg.getUniformLocation(p,k)});for(const k in PUP)PUP[k].tex=null}
PC.addEventListener('webglcontextlost',e=>e.preventDefault());PC.addEventListener('webglcontextrestored',initPup);initPup();
/* 그림을 받아 둔다. 준비되기 전에는 null이고, 영웅은 새 그림이 올 때까지 앞 영웅을 보여 준다 */
function pupImg(id){const o=PUP[id]??=(()=>{const i=new Image(),o={i,at:0,p:null};o.p=new Promise(r=>{const ok=()=>{o.ok=true;r()};i.onload=()=>i.decode().then(ok,ok);i.onerror=r});i.src=PETS[id]?petSrc(id):isNaN(id)?`heroes/${id}.webp`:`monsters/${id}.webp`;return o})();o.at=performance.now();return o.ok?o:null}
function pupTex(o){if(o.tex)return pg.bindTexture(pg.TEXTURE_2D,o.tex);
 // 오래 안 쓴 그림은 그래픽 메모리에서 내린다
 const on=Object.values(PUP).filter(x=>x.tex);if(on.length>18){const x=on.sort((a,b)=>a.at-b.at)[0];pg.deleteTexture(x.tex);x.tex=null}
 pg.bindTexture(pg.TEXTURE_2D,o.tex=pg.createTexture());for(const [k,x] of[[pg.TEXTURE_MIN_FILTER,pg.LINEAR],[pg.TEXTURE_MAG_FILTER,pg.LINEAR],[pg.TEXTURE_WRAP_S,pg.CLAMP_TO_EDGE],[pg.TEXTURE_WRAP_T,pg.CLAMP_TO_EDGE]])pg.texParameteri(pg.TEXTURE_2D,k,x);
 pg.texImage2D(pg.TEXTURE_2D,0,pg.RGBA,pg.RGBA,pg.UNSIGNED_BYTE,o.i);
 if(pg.generateMipmap&&pg.getParameter(pg.VERSION).startsWith('WebGL 2')){pg.generateMipmap(pg.TEXTURE_2D);pg.texParameteri(pg.TEXTURE_2D,pg.TEXTURE_MIN_FILTER,pg.LINEAR_MIPMAP_LINEAR)}} // 작게 그려도 거칠지 않게
const MOVE={blob:1,wing:2,crawl:3,tree:4,heads:4};
/* 칸의 크기와 발 위치. 영웅은 고른 장의 네모에 빛이 번질 자리(12픽셀)를 더하고, 몬스터는 움직일 자리를 넉넉히 둔다. z: 그림 1픽셀의 게임 단위 */
function pupBox(s){const i=PUP[s.id].i;if(s.f){const [,,w,h,ax,ay]=s.f,W=w+24,H=h+24;return{z:s.z,W,H,fx:(s.flip?w-ax+12:ax+12)/W,fy:(ay+12)/H}}if(s.bones)return{z:s.h/i.height,W:i.width*1.24,H:i.height*1.2,fx:.5,fy:.95};return{z:s.h/i.height,W:i.width*1.5,H:i.height*1.32,fx:.5,fy:.93}}
/* 자세 하나를 칸 셋(색, 재질, 흰 실루엣)에 그린다. s: {id, pose, glow:[색, 세기]} + 몬스터는 h(화면 키), 영웅은 f(그림 속 칸)와 z(배율) */
function pupCell(s,place,px){
 const {i}=PUP[s.id],f=s.f,m=f||s.bones?null:MON[s.id],[x0,y0,w,h,ax,ay]=f??[0,0,i.width,i.height,i.width/2,i.height],P=s.pose,D_=(m?.[3]?-1:1)*(s.flip?-1:1),{z:Z_,W:bw,H:bh,fx,fy}=pupBox(s),R=[x0/i.width,y0/i.height,w/i.width,h/i.height];
 s.W=bw*Z_;s.H=bh*Z_;s.fx=fx;s.fy=fy;s.c=[];pupTex(PUP[s.id]);const u=puni;
 pg.uniform2f(u.S,w,h);pg.uniform2f(u.F,PC.width,PC.height);pg.uniform4f(u.O,...R);pg.uniform4f(u.O2,R[0],R[1],R[0]+R[2],R[1]+R[3]);pg.uniform4f(u.J,ax,h*.3,h*.6,ax);pg.uniform4f(u.L,P.lean*D_,P.kL,P.kR,0);pg.uniform4f(u.B,P.aL,P.aR,P.sq,0);pg.uniform3f(u.M,P.t,P.sway,P.walk??0);pg.uniform1f(u.D,D_);pg.uniform1f(u.W,s.bones?1-P.sq*.6:1);pg.uniform1f(u.N,s.bones?5:m?MOVE[m[2]]??0:-1);if(s.bones){const a=new Float32Array(32),b=new Float32Array(24);s.bones.forEach((q,i)=>{a.set(q.slice(1,5),i*4);b.set([...s.turn[i],q[5]],i*3)});pg.uniform4fv(u.BA,a);pg.uniform3fv(u.BB,b)}pg.uniform1f(u.Y,D_);
 for(const z of[0,1,2]){const k=px*Z_*(z?.5:1)*(s.bones?.78:1),cw=Math.ceil(bw*k),ch=Math.ceil(bh*k),[x,y]=place(cw,ch);s.c.push([x,y,cw,ch]);
  pg.viewport(0,0,PC.width,PC.height);pg.scissor(x,PC.height-y-ch,cw,ch);pg.uniform2f(u.C,x+cw*fx,y+ch*fy+(h-ay)*k);pg.uniform1f(u.K,k);
  const go=Z=>{pg.uniform1f(u.Z,Z);pg.drawArrays(pg.TRIANGLES,0,pg.N)},e=(z?1:1.6)*(f?1.9:h/75);pg.uniform2f(u.P2,e/i.width,e/i.height);
  if(!z&&s.glow?.[1]){pg.uniform4f(u.G,...rgb(s.glow[0]),s.glow[1]);go(3)}go(z)}}
/* 지금 안 쓰는 영웅 그림은 메모리에서 내린다(한 장이 수십 MB다) */
function dropHeroes(){const t=performance.now();for(const k in PUP)if(HERO_FRAMES[k]&&k!==heroOn&&k!==S.hero.on&&t-PUP[k].at>4000){if(PUP[k].tex)pg?.deleteTexture(PUP[k].tex);delete PUP[k]}}
let cells=new Map(),skipN=0;
/* 화면을 그리기 전에 한 번: 나와 있는 인물의 자세를 정해 모두 그려 둔다 */
function stagePups(){
 if(sharp===1&&++skipN%2&&cells.has('hero')&&[...foes,...dead].every(e=>cells.has(e)))return; // 느린 기기에서는 자세를 두 화면에 한 번만 새로 그린다
 cells=new Map();const px=U*Math.min(sharp,devicePixelRatio||1),list=[];
 const add=(key,s)=>{if(pupImg(s.id)){list.push(s);cells.set(key,s)}};
 pupImg(S.hero.on+'_p');if(pupImg(S.hero.on)&&heroOn!==S.hero.on)heroOn=S.hero.on;dropHeroes();
 {const o=heroNow(heroOn);add('hero',{id:heroOn,...o,x:o.x*face,r:o.r*face,flip:face<0,pose:{...POSE0,sq:o.sq,t:clock},glow:heroGlow()})}
 for(const e of[...foes,...dead]){if(e.look)add(e,{id:e.look.id,...(o=>({f:o.f,z:o.z*1.15,pose:{...POSE0,sq:o.sq,t:clock}}))(lookNow(e)),flip:side(e)>0,glow:[KIND.boss.color,.7]});else if(e.pet)add(e,petBossPose(e));else if(e.a)add(e,{id:e.a,h:e.h,flip:side(e)<0,pose:foePose(e),glow:[KIND[e.kind].color??'#ffffff',{strong:.45,elite:.75,mid:.7,boss:.8,world:1}[e.kind]??0]})}
 for(const a of allies){const q=ALLY[a.k];if(q)add(a,{id:q[0],h:q[1],flip:!MON[q[0]][3]===allySide(a)>0,pose:foePose({a:q[0],k:'skeleton',n:a.i,sw:a.sw,walk:!foes.length,hit:0}),glow:['#8affb0',.4]})}
 stagePets(add);
 if(!list.length||!pg||pg.isContextLost())return;
 const W_=1536;let need=0;for(let k=1;;k*=.8){let x=0,y=0,r=0;const put=(w,h)=>{if(x+w>W_){x=0;y+=r;r=0}const o=[x,y];x+=w+1;r=Math.max(r,h+1);return o};
  for(const s of list){const b=pupBox(s),q=b.z*px*k*(s.bones?.78:1);for(const z of[1,.5,.5])put(Math.ceil(b.W*q*z)+1,Math.ceil(b.H*q*z)+1)}
  if(y+r<=2048){need=y+r;const H_=Math.ceil(need/256)*256;if(PC.width!==W_||PC.height<H_||PC.height>H_+512){PC.width=PB.width=W_;PC.height=PB.height=H_}
   x=y=r=0;pg.scissor(0,0,PC.width,PC.height);pg.clearColor(0,0,0,0);pg.clear(pg.COLOR_BUFFER_BIT);for(const s of list)pupCell(s,put,px*k);pbx.clearRect(0,0,W_,PB.height);pbx.drawImage(PC,0,0);return}}}
/* 칸을 지금 화면(색, 재질, 차폐)에 찍는다. 발밑 가운데가 원점 */
function drawPup(s,flash){if(!s.c)return flat(s);const put=n=>{const [x,y,w,h]=s.c[n];g.drawImage(PB,x,y,w,h,-s.W*s.fx,-s.H*s.fy,s.W,s.H)};
 if(PASS==='ao')return put(2);if(PASS==='normal'){g.save();g.globalCompositeOperation='destination-out';put(2);g.restore();return put(1)}
 put(0);if(flash){g.save();g.globalAlpha*=.38;put(2);g.restore()}}

/* WebGL을 못 쓰는 기기: 그림을 그대로 찍는다 */
function flat(s){if(PASS==='ao')return;const {i}=PUP[s.id],[x,y,w,h,ax,ay]=s.f??[0,0,i.width,i.height,i.width/2,i.height],z=s.z??s.h/i.height;g.save();if(PASS==='normal')g.globalCompositeOperation='destination-out';if(!!s.flip!==!!(!s.f&&MON[s.id]?.[3]))g.scale(-1,1);g.drawImage(i,x,y,w,h,-ax*z,-ay*z,w*z,h*z);g.restore()}

/* ---------- 자세 ---------- */
const heroGlow=()=>{const o=S.hero.own[S.hero.on];return ult?[ult.u.fx[0][1],1]:[rcol(o?.g??0),[0,.3,.4,.5,.6,.75][o?.g??0]]};
/* 스킬로 부르는 병사: [몬스터 번호, 키] */
const ALLY={bone:[14,62],knight:[48,78]};
const POSE0={lean:0,aL:0,aR:0,kL:0,kR:0,sq:0,sway:.008};
/* 걷기: 두 다리를 엇갈려 젓고 뒤로 가는 다리의 무릎을 굽힌다 */
const stride=(q,a)=>({aL:a*Math.sin(q),aR:-a*Math.sin(q),kL:a*1.3*Math.max(0,Math.cos(q)),kR:a*1.3*Math.max(0,-Math.cos(q))});
function foePose(e){
 const m=MON[e.a],v=MOB[e.k].v/9+3,q=clock*v+e.n*1.7,p=e.sw>0?Math.sin(Math.PI*(1-e.sw/.25)):0,P={...POSE0,t:clock+e.n*1.3,walk:e.walk?1:.25,sway:.012,lean:-.26*p,sq:.012*Math.sin(clock*3+e.n)};
 if(e.walk&&['biped','quad','tree'].includes(m[2]))Object.assign(P,stride(q,m[2]==='tree'?.1:.2));
 if(m[2]==='blob')P.sq=(e.walk?.14:.05)*Math.sin(q)-.15*p;if(m[2]==='wing')P.sway=.03;if(m[2]==='heads')P.lean*=1.4;
 if(e.hit>0)P.lean+=.1;return P}

/* ---------- 초월 오오라 ---------- */
const AURA={human:['ring','#ffd24a'],elf:['mote','#9af07a'],dwarf:['rock','#d8a04a'],vampire:['moon','#ff2a4a'],ogre:['wave','#ff8a3a'],orc:['flame','#ff6a2a'],darkelf:['mote','#a95aff'],dragon:['flame','#ff5a1a'],beast:['claw','#fff0c8'],angel:['ring','#fff3b0'],demon:['flame','#ff2a3a'],undead:['mote','#7ad8ff']};
/* 발밑 빛과 떠오르는 조각은 마법부터, 종족마다 다른 모양은 유니크부터 나오고 유물에서 가장 크다 */
function drawAura(){
 const n=S.hero.own[S.hero.on]?.g??0;if(!n||PASS==='ao'||PASS==='normal'||!cells.has('hero'))return;const [kind,c]=AURA[HERO[S.hero.on].race],h=heroH(S.hero.on),r=rcol(n),k=n<3?0:(n-2)/3;
 g.save();g.globalAlpha=.1+.05*n;glow(0,-h*.4,h*(.4+.05*n),r);g.fillStyle=n>2?c:r;
 for(let i=0;i<n*(calm?1:2);i++){const y=(clock*26+i*23)%h;g.globalAlpha=(1-y/h)*.8;g.fillRect(-h*.35+hash(i,3)*h*.7,-y,2,2+n*.5)}
 if(k){g.strokeStyle=g.fillStyle=c;g.globalAlpha=.35+.3*k;g.lineWidth=1.5+k*1.5;const b=Math.sin(clock*3);
  if(kind==='ring')spr('ring',c,0,-h*1.02,h*(.34+.08*k),h*(.1+.03*k));else if(kind==='moon')spr('dome',c,0,-h*.6,h*(.9+.2*k),undefined,0,.6);
  else if(kind==='flame')spr('aura',c,0,-h*(.5+.06*k),h*1.05,h*(1+.14*k)+4*b);
  else if(kind==='wave'||kind==='rock')for(let i=0;i<2;i++){const q=(clock*.8+i*.5)%1;spr('ring',c,0,0,h*1.7*q,h*.4*q,0,1-q)}
  else if(kind==='claw')for(let i=0;i<3;i++)spr('slash',c,-h*.4+i*9,-h*.52,h*.62,undefined,-1.2);
  if(kind==='mote'||kind==='rock')for(let i=0;i<2;i++){const q=(clock*.35+i*.5)%1;spr('motes',c,i*14-7,-h*(.2+q*.7),h*.8,undefined,0,Math.sin(q*3.14))}}
 g.restore()}
