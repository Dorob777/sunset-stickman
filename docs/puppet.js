/* 그림 한 장을 뼈대로 움직인다. 매 화면 한 번, 나와 있는 인물을 모두 WebGL 캔버스(PC)의 칸에 그려 두고 2D 그림(색, 재질, 차폐)이 그 칸을 가져다 쓴다.
   영웅 그림은 왼쪽 절반이 몸, 오른쪽 절반이 무기를 든 팔이다. 뼈대: [몸 너비, 높이, 어깨x, 어깨y, 골반y, 다리 사이x], 단위는 그림 픽셀
   그림을 바꾸려면 heroes/종족_성별.webp를 같은 배치로 넣고 HERO_RIG에 한 줄을 더하면 된다. 줄이 없는 영웅은 hero-art.js의 그림으로 나온다 */
const HERO_RIG={human_M:[301,866,75,178,443,185],elf_M:[275,864,82,191,441,132],dwarf_M:[330,795,50,183,433,150],vampire_M:[290,870,25,279,459,145],ogre_M:[337,869,58,213,463,178],orc_M:[349,873,60,227,457,170],darkelf_M:[288,869,50,208,408,140],dragon_M:[390,881,75,208,448,195],beast_M:[310,872,46,199,539,176],angel_M:[338,888,40,225,425,130],demon_M:[385,893,115,220,450,205],undead_M:[315,854,37,191,481,157]};
const HERO_TALL={human:100,elf:105,dwarf:78,vampire:105,ogre:145,orc:120,darkelf:105,dragon:115,beast:110,angel:112,demon:118,undead:105}; // 인간 남성 = 100
const PUP={},PC=document.createElement('canvas'),PB=document.createElement('canvas'),pbx=PB.getContext('2d'); // PB: PC를 한 번만 옮겨 둔 사본. 2D 그림은 여기서 가져간다
let pg=null,puni;
const PVS=`attribute vec2 q;varying vec2 uv;uniform vec2 S,O,C,F;uniform vec4 J,L,B;uniform vec3 M;uniform float K,D,A,W,N;
vec2 rot(vec2 p,vec2 c,float a){p-=c;float s=sin(a),k=cos(a);return c+vec2(p.x*k-p.y*s,p.x*s+p.y*k);}
void main(){vec2 p=q*S;uv=vec2((q.x+O.x)*O.y,q.y);float hip=J.z,sx=J.w,t=M.x,h=S.y,tw,s=clamp((h-p.y)/h,0.,1.);
 if(A>.5){p=rot(p,J.xy,L.w);tw=1.;}else{
  float lw=smoothstep(hip-.04*h,hip+.12*h,p.y),r=smoothstep(sx-.04*h,sx+.04*h,p.x),px=sx+mix(-.05,.05,r)*h,ky=hip+(h-hip)*.5;
  p=rot(p,vec2(px,ky),mix(L.y,L.z,r)*smoothstep(ky-.05*h,ky+.05*h,p.y));p=rot(p,vec2(px,hip),mix(B.x,B.y,r)*lw);
  tw=smoothstep(hip+.05*h,hip-.25*h,p.y);
  p=rot(p,vec2(sx,.17*h),B.w*smoothstep(.2*h,.13*h,p.y));}
 p=rot(p,vec2(sx,hip),L.x*tw);
 float d=(p.x-sx)/h;
 if(N<.5)p.x+=M.y*h*sin(t*2.2+s*7.)*smoothstep(.1,.24,abs(d))*(A>.5?0.:1.);               // 망토와 옷자락
 else if(N<1.5){p.x=sx+(p.x-sx)*(1.+.07*sin(t*5.)*(1.-s));p.x+=M.y*h*2.*sin(t*3.+s*4.)*s;}   // 젤리
 else if(N<2.5)p.y-=M.y*h*3.*sin(t*6.)*smoothstep(.16,.6,abs(d))*s*1.6;                      // 날갯짓
 else if(N<3.5)p.y-=max(0.,sin(t*9.+d*26.))*.05*h*smoothstep(.15,.4,abs(d))*(1.-s)*M.z;      // 여러 다리
 else p.x+=M.y*h*2.5*sin(t*2.+s*5.+d*4.)*s;                                                 // 나무와 여러 머리
 p.y=h-(h-p.y)*(1.+B.z);p.x=sx+(p.x-sx)*W;
 vec2 o=C+vec2((p.x-sx)*D,p.y-h)*K;gl_Position=vec4(o.x/F.x*2.-1.,1.-o.y/F.y*2.,0.,1.);}`;
const PFS=`precision mediump float;varying vec2 uv;uniform sampler2D T;uniform vec2 O2,P2;uniform vec4 G;uniform float Z,Y;
vec4 at(vec2 d){vec2 u=uv+d;if(u.x<O2.x||u.x>O2.y||u.y<0.||u.y>1.)return vec4(0.);return texture2D(T,u,-.6);}
void main(){vec4 c=at(vec2(0.));
 if(Z<.5){gl_FragColor=c;return;}
 if(Z<1.5){vec2 r=P2*2.;vec2 n=vec2(at(vec2(-r.x,0.)).a-at(vec2(r.x,0.)).a,at(vec2(0.,-r.y)).a-at(vec2(0.,r.y)).a)*.3;n.x*=Y;gl_FragColor=vec4(.5+n.x,.5+n.y,.8,1.)*c.a*.3;return;} // 그림에 이미 명암이 있으므로 지역의 빛은 30%만 받는다
 if(Z<2.5){gl_FragColor=vec4(c.a);return;}
 float g=0.;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 k=vec2(cos(a),sin(a));g+=at(k*P2).a+at(k*P2*2.).a*.6;}g=min(1.,g/8.);gl_FragColor=vec4(G.rgb,1.)*g*G.a;}`;
function initPup(){
 {const o={alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true};pg=PC.getContext('webgl2',o)??PC.getContext('webgl',o)}if(!pg)return;
 const p=pg.createProgram();for(const [t,s] of[[pg.VERTEX_SHADER,PVS],[pg.FRAGMENT_SHADER,PFS]]){const h=pg.createShader(t);pg.shaderSource(h,s);pg.compileShader(h);pg.attachShader(p,h)}pg.linkProgram(p);
 if(!pg.getProgramParameter(p,pg.LINK_STATUS)){if(!pg.isContextLost())console.error('인물 셰이더 오류',pg.getProgramInfoLog(p),...pg.getAttachedShaders(p).map(s=>pg.getShaderInfoLog(s)));pg=null;return}
 pg.useProgram(p);const v=[],n=14,m=28;for(let j=0;j<m;j++)for(let i=0;i<n;i++)for(const [a,b] of[[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]])v.push((i+a)/n,(j+b)/m);pg.N=v.length/2;
 pg.bindBuffer(pg.ARRAY_BUFFER,pg.createBuffer());pg.bufferData(pg.ARRAY_BUFFER,new Float32Array(v),pg.STATIC_DRAW);const q=pg.getAttribLocation(p,'q');pg.enableVertexAttribArray(q);pg.vertexAttribPointer(q,2,pg.FLOAT,false,0,0);
 pg.enable(pg.BLEND);pg.blendFunc(pg.ONE,pg.ONE_MINUS_SRC_ALPHA);pg.enable(pg.SCISSOR_TEST);pg.pixelStorei(pg.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 puni=new Proxy({},{get:(o,k)=>k in o?o[k]:o[k]=pg.getUniformLocation(p,k)});for(const k in PUP)PUP[k].tex=null}
PC.addEventListener('webglcontextlost',e=>e.preventDefault());PC.addEventListener('webglcontextrestored',initPup);initPup();
/* 그림을 받아 둔다. 준비되기 전에는 null이라 부르는 쪽이 예전 그림을 쓴다 */
function pupImg(id){const o=PUP[id]??=(()=>{const i=new Image(),o={i,at:0,p:null};o.p=new Promise(r=>{i.onload=()=>{o.ok=true;r()};i.onerror=r});i.src=isNaN(id)?`heroes/${id}.webp`:`monsters/${id}.webp`;return o})();o.at=performance.now();return o.ok?o:null}
function pupTex(o){if(o.tex)return pg.bindTexture(pg.TEXTURE_2D,o.tex);
 // 오래 안 쓴 그림은 그래픽 메모리에서 내린다
 const on=Object.values(PUP).filter(x=>x.tex);if(on.length>18){const x=on.sort((a,b)=>a.at-b.at)[0];pg.deleteTexture(x.tex);x.tex=null}
 pg.bindTexture(pg.TEXTURE_2D,o.tex=pg.createTexture());for(const [k,x] of[[pg.TEXTURE_MIN_FILTER,pg.LINEAR],[pg.TEXTURE_MAG_FILTER,pg.LINEAR],[pg.TEXTURE_WRAP_S,pg.CLAMP_TO_EDGE],[pg.TEXTURE_WRAP_T,pg.CLAMP_TO_EDGE]])pg.texParameteri(pg.TEXTURE_2D,k,x);
 pg.texImage2D(pg.TEXTURE_2D,0,pg.RGBA,pg.RGBA,pg.UNSIGNED_BYTE,o.i);
 if(pg.generateMipmap&&pg.getParameter(pg.VERSION).startsWith('WebGL 2')){pg.generateMipmap(pg.TEXTURE_2D);pg.texParameteri(pg.TEXTURE_2D,pg.TEXTURE_MIN_FILTER,pg.LINEAR_MIPMAP_LINEAR)}} // 작게 그려도 거칠지 않게
const MOVE={blob:1,wing:2,crawl:3,tree:4,heads:4};
/* 자세 하나를 칸 셋(색, 재질, 흰 실루엣)에 그린다. s: {id, h 화면 키(게임 단위), pose, glow:[색, 세기]} */
function pupCell(s,place,px){
 const o=PUP[s.id],rig=HERO_RIG[s.id],w=rig?rig[0]:o.i.width,h=rig?rig[1]:o.i.height,m=rig?null:MON[s.id],[,,shx,shy,hip,sx]=rig??[0,0,w/2,h*.3,h*.6,w/2],P=s.pose,D_=(m?.[3]?-1:1)*(s.flip?-1:1),bw=rig?1.75*h:w*1.5,bh=rig?1.6*h:h*1.32;
 s.W=bw*s.h/h;s.H=bh*s.h/h;s.fx=.5;s.fy=rig?.965:.93;s.c=[];pupTex(o);const u=puni;
 pg.uniform2f(u.S,w,h);pg.uniform2f(u.F,PC.width,PC.height);pg.uniform4f(u.J,shx,shy,hip,sx);pg.uniform4f(u.L,P.lean*(rig?1:D_),P.kL,P.kR,P.arm);pg.uniform4f(u.B,P.aL,P.aR,P.sq,P.nod);pg.uniform3f(u.M,P.t,P.sway,P.walk??0);pg.uniform1f(u.D,D_);pg.uniform1f(u.W,P.turn??1);pg.uniform1f(u.N,m?MOVE[m[2]]??0:0);pg.uniform1f(u.Y,D_);
 for(const z of[0,1,2]){const k=px*s.h/h*(z?.5:1),cw=Math.ceil(bw*k),ch=Math.ceil(bh*k),[x,y]=place(cw,ch);s.c.push([x,y,cw,ch]);
  pg.viewport(0,0,PC.width,PC.height);pg.scissor(x,PC.height-y-ch,cw,ch);pg.uniform2f(u.C,x+cw*s.fx,y+ch*s.fy);pg.uniform1f(u.K,k);
  const go=Z=>{pg.uniform1f(u.Z,Z);for(const a of rig?[0,1]:[0]){pg.uniform1f(u.A,a);pg.uniform2f(u.O,a,rig?.5:1);pg.uniform2f(u.O2,rig?a*.5:0,rig?a*.5+.5:1);pg.drawArrays(pg.TRIANGLES,0,pg.N)}};
  const e=(z?1:1.6)*(rig?h/130:h/75);pg.uniform2f(u.P2,e/o.i.width,e/o.i.height);
  if(!z&&s.glow?.[1]){pg.uniform4f(u.G,...rgb(s.glow[0]),s.glow[1]);go(3)}go(z)}}
let cells=new Map(),skipN=0;
/* 화면을 그리기 전에 한 번: 나와 있는 인물의 자세를 정해 모두 그려 둔다 */
function stagePups(){
 if(sharp===1&&++skipN%2&&heroPup()&&cells.has('hero')&&[...foes,...dead].every(e=>cells.has(e)))return; // 느린 기기에서는 자세를 두 화면에 한 번만 새로 그린다
 cells=new Map();if(!pg||pg.isContextLost())return;const px=U*Math.min(sharp,devicePixelRatio||1),list=[];
 const add=(key,s)=>{if(pupImg(s.id)){list.push(s);cells.set(key,s)}};
 pupImg(S.hero.on+'_p');if(heroPup())add('hero',{id:S.hero.on,h:heroH(S.hero.on),pose:heroPose(),glow:heroGlow()});
 for(const e of[...foes,...dead]){if(e.look){if(HERO_RIG[e.look.id])add(e,{id:e.look.id,h:heroH(e.look.id)*1.22,flip:true,pose:lookPose(e),glow:[KIND.boss.color,.7]})}else if(e.a&&!e.pet)add(e,{id:e.a,h:e.h,pose:foePose(e),glow:[KIND[e.kind].color??'#ffffff',{strong:.45,elite:.75,mid:.7,boss:.8,world:1}[e.kind]??0]})}
 if(!list.length)return;
 const W_=1536;let need=0;for(let k=1;;k*=.8){let x=0,y=0,r=0;const put=(w,h)=>{if(x+w>W_){x=0;y+=r;r=0}const o=[x,y];x+=w+1;r=Math.max(r,h+1);return o};
  for(const s of list){const b=HERO_RIG[s.id],i=PUP[s.id].i,a=b?[1.75,1.6]:[i.width/i.height*1.5,1.32];for(const z of[1,.5,.5])put(Math.ceil(a[0]*s.h*px*k*z)+1,Math.ceil(a[1]*s.h*px*k*z)+1)}
  if(y+r<=2048){need=y+r;const H_=Math.ceil(need/256)*256;if(PC.width!==W_||PC.height<H_||PC.height>H_+512){PC.width=PB.width=W_;PC.height=PB.height=H_}
   x=y=r=0;pg.scissor(0,0,PC.width,PC.height);pg.clearColor(0,0,0,0);pg.clear(pg.COLOR_BUFFER_BIT);for(const s of list)pupCell(s,put,px*k);pbx.clearRect(0,0,W_,PB.height);pbx.drawImage(PC,0,0);return}}}
/* 칸을 지금 화면(색, 재질, 차폐)에 찍는다. 발밑 가운데가 원점 */
function drawPup(s,flash){const put=n=>{const [x,y,w,h]=s.c[n];g.drawImage(PB,x,y,w,h,-s.W*s.fx,-s.H*s.fy,s.W,s.H)};
 if(PASS==='ao')return put(2);if(PASS==='normal'){g.save();g.globalCompositeOperation='destination-out';put(2);g.restore();return put(1)}
 put(0);if(flash){g.save();g.globalAlpha*=.38;put(2);g.restore()}}

/* ---------- 자세 ---------- */
const heroPup=()=>pg&&!S.gearLook&&HERO_RIG[S.hero.on],heroH=id=>98*HERO_TALL[HERO[id].race]/100;
const heroGlow=()=>{const o=S.hero.own[S.hero.on];return ult?[ult.u.fx[0][1],1]:[rcol(o?.g??0),[0,.35,.5,.65,.8,1][o?.g??0]]};
const POSE0={lean:0,aL:0,aR:0,kL:0,kR:0,arm:0,sq:0,nod:0,sway:.008,turn:1};let hpose={...POSE0},hposeT=0,combo=0,swingWas=0;
/* 걷기: 두 다리를 엇갈려 젓고 뒤로 가는 다리의 무릎을 굽힌다 */
const stride=(q,a)=>({aL:a*Math.sin(q),aR:-a*Math.sin(q),kL:a*1.3*Math.max(0,Math.cos(q)),kR:a*1.3*Math.max(0,-Math.cos(q))});
/* 베기 네 가지. p는 0~1 */
const arcs_=[p=>p<.3?mix(0,.9,p/.3):p<.65?mix(.9,-1.9,ease((p-.3)/.35)):mix(-1.9,-.3,(p-.65)/.35),p=>p<.35?mix(-.6,-2.9,ease(p/.35)):p<.7?mix(-2.9,-.7,ease((p-.35)/.35)):mix(-.7,-.1,(p-.7)/.3),p=>mix(.5,-1.5,ease(Math.min(1,p*1.7)))*(p<.6?1:1-(p-.6)*1.6),p=>mix(0,-6.283,ease(p))];
function heroPose(){
 const [tempo]=GAIT[HERO[S.hero.on].race],q=clock*11*tempo,b=Math.sin(clock*3*tempo),T={...POSE0};let hard=false;
 if(swing>swingWas+.05)combo++;swingWas=swing;
 if(down>0){const p=Math.min(1,(1.8-down)*2.5);Object.assign(T,{lean:-.35*p,kL:.5*p,kR:.5*p,arm:.9*p,nod:-.2*p})}
 else if(fx?.k==='spin'){const p=1-fx.t/fx.T;Object.assign(T,{turn:Math.cos(p*12.57),arm:-1.6,lean:.08});hard=true}
 else if(fx?.k==='bolt'){const p=1-fx.t/fx.T;Object.assign(T,{arm:arcs_[1](p),lean:mix(-.2,.35,p),aL:-.5*(1-p),kL:.8*(1-p),aR:.2,kR:.3*(1-p)});hard=true}
 else if(fx?.k==='slash'||swing>0){const p=fx?.k==='slash'?1-fx.t/fx.T:1-swing/.2,n=fx?.k==='slash'?1:combo%3;Object.assign(T,{arm:arcs_[n](p),lean:.22*Math.sin(Math.PI*p)-.05,aL:.14,aR:-.24*Math.sin(Math.PI*p),nod:.05});hard=true}
 else if(fx?.k==='heal'||castT>0)Object.assign(T,{arm:-2.5,lean:-.06,nod:-.12,sway:.02});
 else if(!foes.length)Object.assign(T,stride(q,.24),{lean:.1,arm:.3*Math.sin(q)-.1,sway:.022,sq:.012*Math.abs(Math.sin(q))});
 else Object.assign(T,{sq:.008*b,arm:.03*b,nod:.02*b,lean:.01*b});
 if(heroHit>0){T.lean-=.16;T.nod-=.1}
 if(HERO[S.hero.on].race==='vampire')T.arm*=-.55; // 잔을 든 손은 위를 향한다
 const now=performance.now(),k=1-Math.exp(-(now-hposeT)/(hard?14:55));hposeT=now;if(T.turn!==1)hpose.turn=T.turn;for(const i in T)hpose[i]=i==='turn'?T.turn:mix(hpose[i],T[i],Math.min(1,k));return{...hpose,t:clock}}
function foePose(e){
 const m=MON[e.a],v=MOB[e.k].v/9+3,q=clock*v+e.n*1.7,p=e.sw>0?Math.sin(Math.PI*(1-e.sw/.25)):0,P={...POSE0,t:clock+e.n*1.3,walk:e.walk?1:.25,sway:.012,lean:-.26*p,sq:.012*Math.sin(clock*3+e.n)};
 if(e.walk&&['biped','quad','tree'].includes(m[2]))Object.assign(P,stride(q,m[2]==='tree'?.1:.2));
 if(m[2]==='blob')P.sq=(e.walk?.14:.05)*Math.sin(q)-.15*p;if(m[2]==='wing')P.sway=.03;if(m[2]==='heads')P.lean*=1.4;
 if(e.hit>0)P.lean+=.1;return P}
function lookPose(e){const q=clock*8,p=1-e.sw/.25,P={...POSE0,t:clock};if(e.sw>0)Object.assign(P,{arm:arcs_[e.n%2](Math.max(0,p)),lean:.2*Math.sin(Math.PI*Math.max(0,p))});else if(e.walk)Object.assign(P,stride(q,.22),{lean:.08,arm:.25*Math.sin(q)});else Object.assign(P,{sq:.008*Math.sin(clock*3),arm:.03*Math.sin(clock*3)});return P}

/* ---------- 초월 오오라 ---------- */
const AURA={human:['ring','#ffd24a'],elf:['mote','#9af07a'],dwarf:['rock','#d8a04a'],vampire:['moon','#ff2a4a'],ogre:['wave','#ff8a3a'],orc:['flame','#ff6a2a'],darkelf:['mote','#a95aff'],dragon:['flame','#ff5a1a'],beast:['claw','#fff0c8'],angel:['ring','#fff3b0'],demon:['flame','#ff2a3a'],undead:['mote','#7ad8ff']};
/* 발밑 빛과 떠오르는 조각은 마법부터, 종족마다 다른 모양은 유니크부터 나오고 유물에서 가장 크다 */
function drawAura(){
 const n=S.hero.own[S.hero.on]?.g??0;if(!n||PASS==='ao'||PASS==='normal'||!heroPup())return;const [kind,c]=AURA[HERO[S.hero.on].race],h=heroH(S.hero.on),r=rcol(n),k=n<3?0:(n-2)/3;
 g.save();g.globalAlpha=.1+.05*n;glow(0,-h*.4,h*(.4+.05*n),r);g.fillStyle=n>2?c:r;
 for(let i=0;i<n*(calm?1:2);i++){const y=(clock*26+i*23)%h;g.globalAlpha=(1-y/h)*.8;g.fillRect(-h*.35+hash(i,3)*h*.7,-y,2,2+n*.5)}
 if(k){g.strokeStyle=g.fillStyle=c;g.globalAlpha=.35+.3*k;g.lineWidth=1.5+k*1.5;const b=Math.sin(clock*3);
  if(kind==='ring'||kind==='moon'){g.beginPath();g.ellipse(0,kind==='ring'?-h*1.02:-h*.62,h*(kind==='ring'?.16:.42)*(.8+.2*k),h*(kind==='ring'?.045:.42)*(.8+.2*k),0,0,7);kind==='ring'?g.stroke():(g.globalAlpha*=.45,g.fill())}
  if(kind==='flame')for(let i=0;i<7;i++){const x=(i-3)*h*.13,z=h*(.16+.14*k)*(1+.35*Math.sin(clock*9+i*2));g.beginPath();g.moveTo(x-6,0);g.quadraticCurveTo(x-5,-z*.5,x+2*b,-z);g.quadraticCurveTo(x+6,-z*.4,x+6,0);g.fill()}
  if(kind==='wave'||kind==='rock')for(let i=0;i<2;i++){const q=(clock*.8+i*.5)%1;g.globalAlpha=(1-q)*(.4+.4*k);g.beginPath();g.ellipse(0,0,h*.7*q,h*.12*q,0,0,7);g.stroke()}
  if(kind==='rock'||kind==='mote')for(let i=0;i<5;i++){const a=clock*1.2+i*1.257,x=Math.cos(a)*h*.4,y=-h*.45+Math.sin(a)*h*.12+Math.sin(clock*2+i)*4;g.globalAlpha=.8;g.beginPath();kind==='rock'?g.rect(x-3,y-3,6,6):g.arc(x,y,2.4+k,0,7);g.fill()}
  if(kind==='claw')for(let i=0;i<3;i++){g.beginPath();g.moveTo(-h*.42+i*9,-h*.85);g.quadraticCurveTo(-h*.55+i*9,-h*.5,-h*.36+i*9,-h*.2);g.stroke()}}
 g.restore()}
