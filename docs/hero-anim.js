/* 영웅 애니메이션. 그림과 좌표는 heroes/종족_성별.webp와 hero-frames.js(art/heroes.py가 원본 시트에서 만든다)에 있고, 여기서는 언제 어떤 장을 보여 줄지만 정한다. 전투 계산은 건드리지 않는다
   동작: [초당 장 수, 우선순위(높을수록 먼저), 한 장짜리 동작을 보여 주는 시간(초)] */
const HERO_ANIM={death:[9,9,.4],ultimate:[14,8,.95],cast:[14,7,.32],heavy:[16,7],dodge:[17,6,.24],block:[12,6,.26],hit:[12,5,.18],triple:[22,4],double:[20,4],critical:[16,4],attack:[15,3],run:[13,1],idle:[5,0]};
const IDLE=[0,1,2,1];
/* 종족: [키(인간 = 100), 달리는 빠르기] */
const HERO_SIZE={human:[100,1],elf:[105,1.15],dwarf:[75,1.1],vampire:[105,1],ogre:[145,.75],orc:[120,.9],darkelf:[105,1.15],dragon:[115,.95],beast:[110,1.2],angel:[110,1],demon:[115,1],undead:[105,.9]};
/* 원본 시트에 없는 동작은 같은 영웅의 다른 장으로 대신한다: [동작, 장] */
const HERO_ALT={human_M:{hit:['heavy',0],dodge:['run',0],block:['attack',1],cast:['critical',2],ultimate:['heavy',2],death:['idle',0]}};
const heroH=id=>120*HERO_SIZE[HERO[id].race][0]/100;
/* 동작 k의 n번째 장 -> 그림의 어느 칸을 어떤 크기로 그릴지 */
function heroFrame(id,k,n=0){const F=HERO_FRAMES[id],alt=!F.f[k]&&HERO_ALT[id][k];if(alt)[k,n]=alt;const l=F.f[k];return{f:l[Math.max(0,Math.min(l.length-1,n))],z:heroH(id)/F.h*F.k[k],alt:!!alt}}
const frameN=(id,k)=>HERO_FRAMES[id].f[k]?.length??1;
/* 몸이 있는 장만 쓴다. 세게 치기의 마지막 장은 폭발만 있어서 맞은 자리에 따로 그린다 */
const bodyN=(id,k)=>k==='heavy'?6:frameN(id,k);

let act=null,next=null,hurtAt=0,runT=0,numD=0,heroOn='human_M';
/* 동작 시작. 우선순위가 더 높은 동작이 나오는 중이면 무시한다. T: 길이(게임 시간), from: 시작할 장 */
function play(k,{T,from=0,wait=false}={}){
 if(down>0||act&&HERO_ANIM[act.k][1]>HERO_ANIM[k][1])return null;const n=bodyN(S.hero.on,k),q=HERO_ANIM[k];
 T??=(n>1?n/q[0]:q[2])*S.speed;return act={k,n,T,t:from/n*T,wait}}
const hitAt=(id,k,i=0)=>((HERO_FRAMES[id].hit[k]?.[i]??0)+.3)/bodyN(id,k);
/* 다음 기본 공격이 몇 번 베는지와 치명타 여부를 휘두르기 전에 정해 둔다. 확률은 그대로다 */
const rollSwing=()=>{const n=D.triple&&Math.random()<D.triple?UPGRADE.tripleSlashHitCount:D.double&&Math.random()<D.double?UPGRADE.doubleSlashHitCount:1;return{n,crit:n===1?rollCrit():undefined}};
const swingKind=s=>s.n>2?'triple':s.n>1?'double':s.crit?'critical':'attack';
/* 피해가 들어가는 순간에 칼이 닿는 장이 나오도록 미리 휘두르기 시작한다 */
function windUp(near,gap){
 next??=rollSwing();if(next.on||hst.stun)return;const k=swingKind(next),id=S.hero.on,n=bodyN(id,k),T=Math.min(n/HERO_ANIM[k][0]*S.speed,.92/D.attackSpeed),w=T*hitAt(id,k);
 if(atkT<=w&&far(near)-gap<=near.v*1.6*w){unhurt();next.a=play(k,{T,wait:true});next.on=!!next.a;if(next.a&&atkT>0)next.a.t=Math.max(0,w-atkT)}}
/* 짧은 피격 자세가 공격 동작을 가리지 않게 한다 */
const unhurt=()=>{if(act?.k==='hit')act=null};
/* 피해가 들어간 순간. 준비 동작이 덜 끝났으면 닿는 장으로 맞춘다. 두 번째, 세 번째 숫자는 그 장에 맞춰 늦게 뜬다 */
function landSwing(s){const k=swingKind(s),id=S.hero.on;if(!s.on){unhurt();s.a=play(k,{T:Math.min(bodyN(id,k)/HERO_ANIM[k][0]*S.speed,.92/D.attackSpeed)})}
 const a=s.a;if(a){a.wait=false;a.t=Math.max(a.t,a.T*hitAt(id,k))}s.d=i=>a&&i?a.T*(hitAt(id,k,i)-hitAt(id,k)):0;if(s.crit===2)boom(null)}
/* 방어, 회피, 피격은 너무 자주 끊기지 않게 실제 시간으로 간격을 둔다. 작은 피해는 공격 동작을 끊지 않는다 */
function react(k,big=true){const t=performance.now();if(t-hurtAt<550||!big&&act)return;if(act&&HERO_ANIM[act.k][1]<HERO_ANIM[k][1]&&act.wait)return;if(play(k))hurtAt=t}
function animStep(dt){runT+=dt/S.speed*(S.speed>2?1.4:S.speed>1?1.2:1);if(!act)return;act.t+=dt;if(act.wait){if(!foes.length){act=null;if(next)next.on=false;return}act.t=Math.min(act.t,act.T*hitAt(S.hero.on,act.k))}if(act.t>=act.T)act=null}
/* 지금 보여 줄 장 하나와 자리. 영웅의 몸은 언제나 이 한 장뿐이다 */
function heroNow(id){
 const P={x:0,y:0,r:0,sq:0};let k='idle',n=0;
 if(down>0){const q=1.8-down,m=frameN(id,'death');if(q<.2){k='hit'}else{k='death';n=Math.floor((q-.2)/1.1*m)}const o=heroFrame(id,k,n);if(k==='death'&&o.alt)P.r=-Math.min(1.35,(q-.2)*3);return{...o,...P,k}}
 if(act){k=act.k;const p=act.t/act.T,s=Math.sin(Math.PI*Math.min(1,p));n=Math.floor(p*act.n);
  if(k==='dodge')P.x=-20*s;else if(k==='hit')P.x=-7*s;else if(k==='block')P.x=-4*s;else if(k==='cast')P.sq=.03*s;else if(k==='ultimate')P.sq=.04*s;else P.x=(12+(tgt&&['attack','critical','double','triple','heavy'].includes(k)&&far(tgt)<reach(tgt)+18&&shooter(tgt)?SHOOT_GAP:0))*s}
 else if(!foes.length){k='run';n=Math.floor(runT*HERO_ANIM.run[0]*HERO_SIZE[HERO[id].race][1])%frameN(id,'run')}
 else{const q=runT*HERO_ANIM.idle[0];n=IDLE[Math.floor(q)%4]%frameN(id,'idle');P.sq=.006*Math.sin(q*1.2)}
 return{...heroFrame(id,k,n),...P,k}}
/* 영웅 던전의 적: 같은 그림을 좌우로 뒤집어 쓴다 */
function lookNow(e){const id=e.look.id,P={x:0,y:0,r:0,sq:0};
 if(e.hp<=0)return{...heroFrame(id,'hit'),...P};
 if(e.sw>0){const k=e.sw>.25||e.big?'heavy':['attack','critical','double'][e.n%3|0];e.big=e.sw>.02&&k==='heavy';const p=1-Math.min(1,e.sw/(k==='heavy'?.35:.25));return{...heroFrame(id,k,Math.floor(p*bodyN(id,k))),...P}}
 if(e.walk)return{...heroFrame(id,'run',Math.floor(runT*HERO_ANIM.run[0])%frameN(id,'run')),...P};
 return{...heroFrame(id,'idle',IDLE[Math.floor(runT*HERO_ANIM.idle[0])%4]%frameN(id,'idle')),...P,sq:.006*Math.sin(runT*6)}}
/* 세게 치기의 폭발을 맞은 자리에 한 번 그린다. 피해는 더하지 않는다 */
function boom(e){e??=tgt;if(e&&vfx.filter(v=>v.k==='boom').length<2)addVfx(['boom',HERO_FRAMES[S.hero.on].c],[e],1)}
VFX.boom=(v,p)=>{const o=PUP[heroOn];if(!o?.ok||!v.xs[0])return;const {f,z}=heroFrame(heroOn,'heavy',6),k=z*(.7+.35*Math.min(1,p*3))*.85;g.globalAlpha*=.9;g.drawImage(o.i,f[0],f[1],f[2],f[3],v.xs[0][0]-f[4]*k,-f[5]*k,f[2]*k,f[3]*k)};
