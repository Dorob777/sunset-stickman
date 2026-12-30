/* 그림 불러오기. ui.js도 함께 쓴다 */
const IMG={},img=u=>IMG[u]??=(()=>{const i=new Image;i.decoding='async';i.src=u;return i})(),ok=i=>i.complete&&i.width;
const FXN=['slash','impact','ring','bolt','ice','flame','pillar','tornado','dome','aura','smoke','void','clock','rays','blast','motes','rune'];
/* 움직이는 영웅: 전신 그림 한 장(body/영웅.webp)을 촘촘한 그물에 붙이고 관절(머리, 두 팔과 무기, 발)과 옷자락을 움직인다.
   RIG 좌표는 그림의 픽셀(가로 480, 파일은 두 배 크기). h 머리, a·b 팔 [어깨 x,y, 손 x,y, 무기 양 끝 x,y,x,y], m 주로 쓰는 팔, f 발 [왼발 x, 오른발 x, 바닥 y], w 날개 */
const PX=386; // 관절 계산의 길이 1이 그림 몇 픽셀인지
const RIG={
human_M:{h:[266,44],a:[192,132,129,298,128,282,210,628],b:[349,153,370,322],f:[178,342,623],m:'a'},
human_F:{h:[285,46],a:[251,106,189,285,196,283,72,622],b:[338,146,371,296],f:[254,302,641],m:'a'},
elf_M:{h:[252,41],a:[174,116,199,293],b:[307,126,358,292,432,114,340,356],f:[163,319,610],m:'b'},
elf_F:{h:[259,75],a:[214,135,162,307],b:[319,156,370,193,383,37,346,417],f:[252,283,646],m:'b'},
dwarf_M:{h:[254,47],a:[156,123,189,261],b:[354,120,379,168,379,46,384,538],f:[185,325,540],m:'b'},
dwarf_F:{h:[255,52],a:[186,122,183,283],b:[330,131,357,141,116,88,415,151],f:[179,350,615],m:'b'},
vampire_M:{h:[276,52],a:[192,128,212,199],b:[346,141,406,289,416,279,400,598],f:[209,340,610],m:'a'},
vampire_F:{h:[274,46],a:[228,107,127,232],b:[330,131,418,245],f:[291,320,662],m:'a'},
ogre_M:{h:[240,63],a:[129,138,133,335],b:[345,131,396,151,365,40,438,165],f:[154,355,614],m:'b'},
ogre_F:{h:[272,54],a:[187,136,131,288,129,283,99,630],b:[347,157,406,306],f:[181,367,652],m:'a'},
orc_M:{h:[262,49],a:[151,122,144,325,154,325,233,461],b:[352,131,411,321],f:[169,382,606],m:'a',r:1.6},
orc_F:{h:[284,44],a:[189,110,149,305,152,295,153,485],b:[358,140,391,303],f:[170,385,655],m:'a',r:1.3},
darkelf_M:{h:[266,41],a:[190,120,116,227],b:[324,135,375,301,372,282,454,550],f:[174,347,592],m:'b'},
darkelf_F:{h:[271,58],a:[219,129,123,222],b:[335,142,396,196,418,20,336,601],f:[283,304,667],m:'b'},
dragon_M:{h:[294,53],a:[202,126,197,300,211,310,117,601],b:[349,144,391,309],f:[189,370,594],m:'a',w:1},
dragon_F:{h:[278,53],a:[225,122,149,297],b:[355,135,410,322],f:[291,322,650],m:'a',w:1},
beast_M:{h:[290,49],a:[175,121,136,294,136,288,150,503],b:[347,138,400,314],f:[198,385,596],m:'a',r:1.4},
beast_F:{h:[271,64],a:[200,130,183,311],b:[330,139,383,292,418,112,363,324],f:[166,382,655],m:'b'},
angel_M:{h:[240,65],a:[175,127,132,288,132,288,210,572],b:[310,133,405,183],f:[250,299,602],m:'a',w:1},
angel_F:{h:[263,82],a:[227,139,132,270],b:[314,155,364,171,372,62,348,452],f:[264,290,674],m:'b',w:1},
demon_M:{h:[273,72],a:[184,131,179,310],b:[335,145,417,215],f:[180,346,612],m:'b',w:1},
demon_F:{h:[275,66],a:[232,116,174,301],b:[320,148,408,151],f:[251,287,645],m:'b',w:1},
undead_M:{h:[233,68],a:[147,146,152,304],b:[306,141,365,175,372,40,328,570],f:[173,323,606],m:'b'},
undead_F:{h:[242,72],a:[190,123,104,158],b:[291,143,370,272,392,275,408,400],f:[265,309,657],m:'a'}};
/* 셰이더로 보낼 관절 값 */
for(const k in RIG){const r=RIG[k],n=x=>x/PX,arm=a=>[...a.slice(0,4),...(a.length>4?a.slice(4):[a[2],a[3],a[2],a[3]])].map(n);r.fx=(r.f[0]+r.f[1])/2;r.top=r.h[1]-38;
 r.J=new Float32Array([n(r.h[0]),n(r.h[1]),n(r.fx),n(r.f[2]),...arm(r.a),...arm(r.b),n(r.f[0]),n(r.f[1]),r.w??0,r.r??1]);
 // l: 팔과 무기가 몸과 겹친 곳이 찢어져 보이지 않는 가장 큰 각도
 // 팔을 앞(오른쪽)으로 휘두르는 방향: 무기 끝이 어깨보다 아래면 반시계, 위면 시계
 for(const c of'ab'){const a=r[c],t=a.length>4&&Math.hypot(a[4]-a[0],a[5]-a[1])>Math.hypot(a[6]-a[0],a[7]-a[1])?5:a.length>4?7:3;r['s'+c]=a[t]>a[1]?-1:1;r['l'+c]=.085*PX/Math.max(...[2,4,6].filter(i=>i<a.length).map(i=>Math.hypot(a[i]-a[0],a[i+1]-a[1])))}}
/* 자세 Q: 0 기울기, 1 위로, 2 눌림, 3 숨, 4 머리, 5 팔a, 6 팔b, 7 옷자락, 8 날개, 9 걸음, 10 시간, 11 옆으로, 12 몸 비틀기(+ 오른쪽이 앞으로), 13 다가오기 */
const WARP=`uniform vec4 J[6];uniform float Q[14];uniform int N;uniform vec2 As;
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sg(vec2 p,vec2 a,vec2 b,out float u){vec2 d=b-a;u=clamp(dot(p-a,d)/max(dot(d,d),1e-5),0.,1.);return length(p-a-d*u);}
float arm(vec2 p,vec4 s,vec4 t,float r){float u,w,d=sg(p,s.xy,s.zw,u);w=smoothstep(.24,.04,d)*smoothstep(.0,.8,u);d=sg(p,t.xy,t.zw,u);return max(w,smoothstep(.13+.1*r,.03*r,d));}
vec2 warp(vec2 v){if(N==0)return v;vec2 o=vec2(v.x,1.-v.y)*As,p=o,F=J[0].zw;float t=Q[10],up=(F.y-o.y)/(F.y-J[0].y),u1=clamp(up,0.,1.),ax=mix(F.x,J[0].x,u1),dx=o.x-ax,r=J[5].w;
 float wa=arm(o,J[1],J[2],r),wb=arm(o,J[3],J[4],r),fr=(1.-wa)*(1.-wb),ou=smoothstep(.1,.42,abs(dx))*fr;
 p+=ou*Q[7]*vec2(.022*sin(t*2.3+o.y*5.+dx*4.)+.01*sin(t*3.9+o.y*9.),.013*cos(t*1.9+o.x*7.));
 float hem=smoothstep(.45,.0,up)*fr*smoothstep(.05,.16,min(abs(o.x-J[5].x),abs(o.x-J[5].y)));p.x+=hem*Q[7]*.014*sin(t*2.6+o.x*9.);
 float wg=J[5].z*smoothstep(.15,.42,abs(dx))*smoothstep(.2,.6,up)*fr;p+=wg*Q[8]*vec2(-dx*.55,-.1-.12*abs(dx));
 p+=wa*((rt(Q[5])*(o-J[1].xy))-(o-J[1].xy))+wb*(1.-wa)*((rt(Q[6])*(o-J[3].xy))-(o-J[3].xy));
 vec2 nk=J[0].xy+vec2(-.01,.12);float hd=length((o-J[0].xy)*vec2(1.,.85)),wh=smoothstep(.2,.07,hd)*fr;p+=wh*((rt(Q[4])*(o-nk))-(o-nk));
 p.y-=Q[3]*.011*smoothstep(.3,.8,up);
 float lg=smoothstep(.42,.04,up),sd=o.x<F.x?1.:-1.,ph=sin(Q[9]);if(Q[9]!=0.){p.y-=lg*.07*max(0.,sd*ph);p.x+=lg*.05*sd*cos(Q[9]);}
 p=F+rt(Q[0]*smoothstep(-.1,1.,up))*(p-F);p.y=F.y+(p.y-F.y)*(1.-Q[2]);p.x=F.x+(p.x-F.x)*(1.+Q[2]*.6);p.x+=Q[11]*mix(.35,1.,u1);float ex=p.x-F.x,zz=1.+Q[13]+sin(Q[12])*ex*.55;p=vec2(F.x+ex*cos(Q[12])*zz,mix(F.y,J[0].y,.4)+(p.y-mix(F.y,J[0].y,.4))*zz);p.y-=Q[1];return vec2(p.x/As.x,1.-p.y/As.y);}`;
/* 그물: 앞의 네 점은 보통 판, 그 뒤는 촘촘한 그물(띠 하나로 이음) */
const MESH=(()=>{const l=[0,0,1,0,0,1,1,1],X=24,Y=40;for(let y=0;y<Y;y++){if(y)l.push(0,y/Y);for(let x=0;x<=X;x++)l.push(x/X,y/Y,x/X,(y+1)/Y);l.push(1,(y+1)/Y)}return new Float32Array(l)})(),MESHN=MESH.length/2-4;
/* ---------- 동작 ----------
   k: [이름, 길이(초), 자세를 주는 함수]. 함수는 0~길이의 t와 g(휘두르는 방향을 맞춘 팔)로 자세를 고친다 */
const kf=(t,...l)=>{if(t<=l[0])return l[1];for(let i=2;i<l.length;i+=2)if(t<l[i]){let u=(t-l[i-2])/(l[i]-l[i-2]);u=u*u*(3-2*u);return l[i-1]+(l[i+1]-l[i-1])*u}return l.at(-1)};
const MOVES={
idle:['대기',3.4,()=>{}],
look:['둘러보기',2.6,(q,t)=>{const u=kf(t,0,0,.5,-1,1.1,-1,1.7,1,2.2,1,2.6,0);q.head+=.1*u;q.yaw+=.42*u;q.x+=.02*u;q.lean+=.02*u}],
attack:['공격',.85,(q,t)=>{const u=kf(t,0,0,.24,-1,.38,1,.5,.9,.85,0);q.main+=.4*u;q.yaw-=.5*u;q.lean+=.09*u;q.x+=.06*u;q.zoom+=Math.max(0,u)*.1;q.sq+=kf(t,0,0,.22,.06,.34,-.03,.5,.02,.85,0);if(t>.27&&t<.55)q.fx.push(['slash',.16,.42,.95,(t-.27)/.28])}],
combo:['연속 공격',1.7,(q,t)=>{const u=kf(t,0,0,.18,-1,.3,1,.52,.9,.7,-1,.95,-.8,1.12,-1.2,1.27,1.3,1.4,1.2,1.7,0);q.main+=.35*u;q.off-=.25*u;q.yaw-=.5*u;q.lean+=kf(t,0,0,.3,.08,.95,.05,1.12,-.1,1.27,.13,1.7,0);q.x+=kf(t,0,0,.3,.04,.7,.07,1.12,0,1.27,.09,1.7,0);q.zoom+=kf(t,0,0,.3,.05,.7,.08,1.12,0,1.27,.15,1.7,0);q.y+=kf(t,.95,0,1.12,.06,1.27,0);for(const [a,z] of[[.22,.8],[.62,.8],[1.18,1.1]])if(t>a&&t<a+.26)q.fx.push(['slash',.16,.42,z,(t-a)/.26])}],
heavy:['강타',1.5,(q,t)=>{q.sq+=kf(t,0,0,.3,.13,.45,-.08,.7,-.02,.82,.14,1.05,.05,1.5,0);q.y+=kf(t,.3,0,.55,.1,.68,.09,.8,0);const u=kf(t,0,0,.55,-1,.8,1,1.1,.8,1.5,0);q.main+=.4*u;q.yaw-=.45*u;q.lean+=.09*u;q.zoom+=kf(t,.6,0,.8,.14,1.1,.1,1.5,0);q.flap+=kf(t,.25,0,.5,.8,.8,-.4,1.2,0);if(t>.8){q.shake=Math.max(0,1-(t-.8)*3);if(t<1.3)q.fx.push(['blast',0,.8,1.4,(t-.8)/.5],['ring',0,.95,1.5,(t-.8)/.5])}}],
cast:['주문',1.9,(q,t)=>{const u=kf(t,0,0,.5,1,1.2,1,1.9,0);q.y+=u*.05+u*Math.sin(t*5)*.008;q.off+=-.3*u+.05*Math.sin(t*9)*u;q.main-=.2*u;q.head-=.08*u;q.yaw+=.22*u-kf(t,1.1,0,1.3,.55,1.7,0);q.zoom+=kf(t,1.1,0,1.3,.1,1.7,0);q.wave+=1.3*u;q.flap+=u*.5;q.fx.push(['rune',0,.93,1.25,.5,u*.8],['aura',0,.5,1.5,.5,u*.5]);if(t>1.2)q.fx.push(['rays',.1,.4,1.5,(t-1.2)/.7])}],
guard:['방어',1.5,(q,t)=>{const u=kf(t,0,0,.18,1,1.1,1,1.5,0),h=kf(t,.5,0,.56,1,.8,0);q.sq+=.07*u+.05*h;q.lean+=-.05*u-.06*h;q.x-=.03*h;q.yaw+=.4*u;q.main+=.2*u;q.off+=.2*u;q.head+=.08*u;q.flap-=.6*u;q.fx.push(['dome',0,.5,1.55,.5,u*(.6+.4*h)]);if(t>.5&&t<.8)q.fx.push(['impact',.3,.45,.6,(t-.5)/.3])}],
cheer:['승리',2,(q,t)=>{const j=Math.max(0,Math.sin(t*2*Math.PI))*(t<1.5?1:0);q.y+=j*.06;q.sq+=-.03*j+.05*Math.max(0,-Math.sin(t*2*Math.PI))*(t<1.5);const u=kf(t,0,0,.25,1,1.6,1,2,0);q.main-=.3*u;q.off-=.2*u;q.yaw+=.3*Math.sin(t*Math.PI*2)*u;q.head-=.1*u;q.wave+=u;q.flap+=j;q.fx.push(['rays',0,.45,1.7,.5,u*.4])}],
ultimate:['궁극기',2.2,(q,t)=>{const c=kf(t,0,0,.4,1,.95,1,1.05,0),b=kf(t,.95,0,1.12,1,1.7,.8,2.2,0);q.sq+=.08*c-.03*b;q.x+=c*Math.sin(t*70)*.004+.04*b;q.lean+=-.07*c+.08*b;q.yaw+=.5*c-.42*b;q.zoom+=-.05*c+.12*b;q.main+=-.42*c+.44*b;q.off+=-.22*c+.2*b;q.head+=.08*c-.06*b;q.y+=.04*b;q.wave+=2*c+1.6*b;q.flap+=-.5*c+1.1*b;q.fx.push(['aura',0,.5,1.7,.5,Math.max(c,b*.7)*.8],['rune',0,.93,1.5,.5,c]);if(t>1)q.shake=Math.max(0,1-(t-1)*2);if(t>1&&t<1.7)q.fx.push(['blast',0,.45,2.6,(t-1)/.7]);}],
run:['달리기',1e9,(q,t)=>{q.step=t*11||1e-3;q.lean+=.11;q.yaw-=.25+.18*Math.sin(t*11);q.y+=Math.abs(Math.sin(t*11))*.035;q.main+=.1*Math.sin(t*11);q.off-=.14*Math.sin(t*11);q.wave+=1.6;q.flap+=.3*Math.sin(t*11)}],
hit:['맞음',.45,(q,t)=>{const u=kf(t,0,0,.08,1,.45,0);q.lean-=.16*u;q.yaw+=.4*u;q.x-=.05*u;q.head-=.15*u;q.sq+=.05*u}],
death:['쓰러짐',1e9,(q,t)=>{const u=kf(t,0,0,.8,1);q.lean-=.75*u;q.sq+=.3*u;q.head+=.25*u;q.y-=.02*u;q.main+=.3*u}]};
const SHOWS=['attack','look','cast','combo','cheer','heavy','guard','ultimate']; // 상세 창에서 차례로 보여 주는 동작
/* 자세 하나. clock은 숨과 옷자락, t는 동작의 시간 */
function pose(id,k,t,clock,still){const r=RIG[id],q={lean:.012*Math.sin(clock*.9),x:.006*Math.sin(clock*.9),y:0,sq:0,head:.03*Math.sin(clock*1.1+1),main:.025*Math.sin(clock*1.7),off:.03*Math.sin(clock*1.5+2),wave:1,flap:.18*Math.sin(clock*1.6),step:0,yaw:.05*Math.sin(clock*.7),zoom:0,fx:[],shake:0};if(!still)MOVES[k][2](q,t);
 const m=r.m,o=m==='a'?'b':'a',cl=(v,l)=>l*Math.tanh(v/l),A={[m]:cl(q.main,r['l'+m])*r['s'+m],[o]:cl(q.off,r['l'+o])*r['s'+o]};q.Q=still?new Float32Array(14):new Float32Array([q.lean,q.y,q.sq,Math.sin(clock*1.8),q.head,A.a,A.b,q.wave,q.flap,q.step,clock,q.x,q.yaw,q.zoom]);return q}
/* ---------- 카드와 궁극기 화면 ----------
   작은 WebGL 화면 하나를 필요한 자리(host)로 옮겨 다니며 그린다 */
const PUP=(()=>{let c,g,P,U,F,TEX={},dead=false;
const VS=`#version 300 es
in vec2 c;uniform vec4 B;uniform vec4 R;out vec2 v,u;${WARP}void main(){v=c;u=R.xy+R.zw*vec2(c.x,1.-c.y);vec2 p=warp(c);gl_Position=vec4(B.xy+B.zw*p,0.,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 v,u;out vec4 o;uniform sampler2D T;uniform int K;uniform vec4 C;uniform vec2 E;void main(){vec4 t=texture(T,u);
 if(K==0){float d=length((v-.5)*vec2(1.,1.2));o=vec4(mix(t.rgb*(1.12-.55*d*d),C.rgb,C.a),1.);return;}
 if(K==2){float l=t.r;o=vec4((C.rgb*l+vec3(pow(l,3.))*.35)*C.a,0.);return;}
 if(K==3){float a=exp(-dot(v-.5,v-.5)*16.);o=vec4(0.,0.,0.,a*C.a);return;}
 if(K==4){vec2 d=v-vec2(.5,.52);float a=atan(d.y,d.x)*26.,r=length(d),n=fract(sin(floor(a)*91.7+floor(C.a*18.)*7.3)*4375.5),k=smoothstep(.62,1.,n)*smoothstep(.5,.0,abs(fract(a)-.5))*smoothstep(.22,.62,r);o=vec4(mix(C.rgb,vec3(1.),.5)*k*.55,0.);return;}
 float e=E.x>0.?smoothstep(0.,E.x,v.x)*smoothstep(0.,E.x,1.-v.x):1.;t*=e;t.rgb=t.rgb*1.04+C.rgb*C.a*t.a;o=t;}`;
function start(){const s=(t,x)=>{const o=g.createShader(t);g.shaderSource(o,x);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())throw Error(g.getShaderInfoLog(o));return o};TEX={};P=g.createProgram();g.attachShader(P,s(g.VERTEX_SHADER,VS));g.attachShader(P,s(g.FRAGMENT_SHADER,FS));g.bindAttribLocation(P,0,'c');g.linkProgram(P);g.useProgram(P);U={};for(const n of['B','R','J','Q','N','As','K','C','E'])U[n]=g.getUniformLocation(P,n);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,MESH,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)}
function init(){if(c)return !!g;c=document.createElement('canvas');c.className='pup';g=c.getContext('webgl2',{alpha:true,antialias:false,depth:false});if(!g)return false;c.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true});c.addEventListener('webglcontextrestored',()=>{dead=false;start()});start();return true}
function tex(i){let t=TEX[i.src];if(!t){for(const k of Object.keys(TEX).filter(k=>!k.includes('fx.webp')).slice(0,-3)){g.deleteTexture(TEX[k]);delete TEX[k]}t=TEX[i.src]=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);for(const w of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,w,g.CLAMP_TO_EDGE)}g.bindTexture(g.TEXTURE_2D,t)}
/* o {id, k, t, clock, col 효과 색 [r,g,b], full 궁극기 화면, in 0~1 등장, still}. 그림이 아직 없으면 false */
function draw(host,o){if(!init()||dead)return false;const B=img(`body/${o.id}.webp`),K=img(`back/${o.id}.webp`),fx=img('../fx.webp');if(c.parentNode!==host)host.prepend(c);if(!ok(B)||!ok(K))return false;const d=Math.min(2,devicePixelRatio||1),W=Math.round(host.clientWidth*d),H=Math.round(host.clientHeight*d);if(!W||!H)return false;if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const r=RIG[o.id],q=pose(o.id,o.k,o.t,o.clock,o.still),Wd=B.width/2/PX,As=B.height/2/PX,sh=o.still?0:q.shake*.02;g.viewport(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.uniform2f(U.As,Wd,As);g.uniform4fv(U.J,r.J);g.uniform1fv(U.Q,q.Q);g.uniform2f(U.E,0,0);
 // 화면에 온몸이 들어가게: s는 관절 길이 1이 화면 폭의 몇 배인지
 const as=H/W,s=Math.min((o.full?.98:.95)/Wd,as/As*(o.full?.82:.88))*(o.zoom??1),ox=.5+(o.dx??0)+Math.sin(o.clock*77)*sh,fy=(as+As*s)/2/as,cx0=Wd/2,X=x=>(ox+(x-cx0)*s)*2-1,Y=y=>1-(1-fy+y*s/as)*2+Math.cos(o.clock*91)*sh; // x,y는 관절과 같은 좌표
 const quad=(k,x,y,w,h,C,n=0)=>{g.uniform1i(U.K,k);g.uniform1i(U.N,n);g.uniform4f(U.B,x,y,w,h);g.uniform4f(U.C,...C);n?g.drawArrays(g.TRIANGLE_STRIP,4,MESHN):g.drawArrays(g.TRIANGLE_STRIP,0,4)},col=o.col??[1,.8,.4];
 // 배경은 화면을 덮고 영웅과 반대로 조금 움직인다
 tex(K);const bs=Math.max(1,as/(K.height/K.width))*1.18*(o.full?1.05+.12*(o.in??1):1),bh=bs*K.height/K.width/as,px=o.still?0:-q.Q[11]*.7-Math.sin(o.clock*.5)*.012;g.uniform4f(U.R,0,0,1,1);quad(0,-bs+px*2,-bh,2*bs,2*bh,o.full?[...col.map(x=>x*.25),.55]:[0,0,0,0]);if(o.full)quad(4,-1,-1,2,2,[...col,o.clock%10]);
 const fxs=(f,front)=>{if(!ok(fx)||o.still)return;tex(fx);for(const [n,x,y,z,p,a] of f){const isF=!['aura','rune','rays','blast'].includes(n);if(isF!==front)continue;const i=FXN.indexOf(n),k=a??Math.sin(Math.min(1,p)*Math.PI),zz=z*(a===undefined?.65+.5*p:1)*s,cx=(ox+(r.fx/PX-cx0+x)*s)*2-1,cy=Y((r.top+(r.f[2]-r.top)*y)/PX),w=zz*2,h=zz*2/as*(n==='rune'?.3:1);if(k<=0)continue;g.uniform4f(U.R,i%5*.2+.002,(i/5|0)*256/fx.height+.002,.196,256/fx.height-.004);quad(2,cx-w/2,cy-h/2,w,h,[...col,k*(front?.6:.75)])}g.uniform4f(U.R,0,0,1,1)};
 fxs(q.fx,false);const sw=1.05*s;quad(3,X(r.fx/PX)-sw,Y(r.f[2]/PX)-.11*s/as,2*sw,.22*s/as,[0,0,0,.6*Math.max(.4,1-q.y*5)]);
 tex(B);quad(1,X(0),Y(As),s*2*Wd,s*2*As/as,[...col,o.full?.1*Math.sin(Math.min(1,(o.t??0)/1.05)*Math.PI):0],1);fxs(q.fx,true);return true}
return{draw,hide(){c?.remove()},get el(){return c}}})();
