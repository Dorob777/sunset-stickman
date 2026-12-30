/* 펫의 움직임. 그림은 한 장(384px)이고, 부위마다 뼈를 심어 puppet.js의 셰이더가 휜다. 상태, 자리, 추적은 여기서만 정하고 전투 수치는 건드리지 않는다
   PET_VIS: [이동 유형, 걸음새, 본체 높이(그림 칸 = 1. 날개, 꼬리, 뿔, 더듬이 제외), 공격 방식, 늘 흘리는 입자, 뼈 [종류, 관절 x, y, 끝 x, y, 두께]...]
   유형: ground 땅, fly 비행, hover 부유, swim 유영. 걸음새: walk run hop waddle slide. 공격: dash 달려들기, cast 제자리 시전
   뼈: W 날개, T 꼬리, H 머리, E 귀, L 다리(번갈아), A 팔, F 지느러미, X 더듬이·촉수·깃 */
const PETVIS={size:.15,attack:.55,help:.7,helpGap:2.5}; // size: 펫 30종 본체 높이의 평균 / 인간 남성 영웅의 키. 어떤 영웅을 쓰든 같다. SPAN이 바뀌어도 화면에 보이는 크기는 그대로다(기준 360)
const PET_VIS=Object.fromEntries(Object.entries({
P01:['ground','run',.78,'cast','bolt',['L',.17,.7,.18,.87,.06],['L',.42,.74,.46,.87,.07],['L',.57,.78,.63,.96,.08],['H',.55,.55,.85,.55,.2],['E',.57,.54,.56,.42,.05],['X',.3,.5,.05,.45,.2]],
P02:['fly','',.38,'cast','flame',['W',.57,.55,.28,.2,.3],['T',.55,.62,.85,.95,.13],['H',.6,.55,.72,.56,.07],['X',.53,.72,.55,.88,.04]],
P03:['hover','',.8,'cast','orb',['X',.35,.36,.12,.9,.16],['X',.5,.36,.45,.85,.14],['X',.68,.36,.88,.68,.16]],
P04:['hover','',.95,'cast','flame',['X',.5,.12,.5,.02,.12]],
P05:['swim','',.34,'cast','bubble',['T',.36,.66,.05,.6,.15],['F',.6,.74,.5,.87,.06],['X',.3,.75,.3,.96,.1]],
P06:['swim','',.62,'cast','bubble',['T',.26,.6,.06,.6,.25],['F',.62,.82,.62,.96,.14],['X',.45,.35,.1,.18,.06],['H',.7,.6,.95,.65,.16]],
P07:['ground','run',.74,'dash','flame',['T',.32,.4,.06,.3,.2],['H',.7,.38,.9,.34,.13],['L',.37,.48,.31,.7,.07],['L',.5,.58,.5,.77,.07],['L',.64,.62,.72,.94,.08]],
P08:['ground','walk',.96,'dash','',['A',.64,.36,.95,.44,.09],['A',.2,.36,.44,.46,.09],['H',.5,.24,.6,.1,.15],['T',.3,.87,.05,.92,.06],['L',.32,.82,.36,.96,.08],['L',.56,.82,.68,.95,.09]],
P09:['fly','',.55,'cast','bolt',['W',.74,.42,.25,.12,.15],['T',.7,.54,.1,.9,.16],['X',.76,.58,.6,.85,.1],['H',.82,.48,.92,.48,.06]],
P10:['fly','',.55,'dash','flame',['W',.54,.49,.14,.33,.17],['H',.76,.55,.88,.64,.07],['X',.84,.55,.95,.38,.05],['L',.72,.66,.78,.92,.06],['L',.3,.78,.26,.95,.06]],
P11:['ground','walk',.74,'dash','',['H',.62,.42,.88,.5,.16],['A',.78,.6,.87,.8,.07],['T',.2,.86,.05,.82,.05],['L',.32,.82,.36,.95,.08],['L',.62,.82,.74,.94,.09]],
P12:['ground','walk',.96,'dash','',['H',.6,.26,.74,.13,.17],['A',.32,.32,.34,.62,.09],['A',.72,.4,.76,.62,.05],['L',.4,.78,.42,.96,.07],['L',.6,.76,.68,.93,.08],['X',.3,.72,.24,.85,.05]],
P13:['ground','walk',.7,'dash','',['H',.76,.62,.95,.52,.1],['L',.2,.72,.08,.88,.08],['L',.3,.7,.3,.9,.07],['L',.6,.72,.62,.93,.07],['L',.72,.75,.76,.92,.06]],
P14:['ground','waddle',.92,'cast','shard',['A',.6,.32,.44,.78,.09],['H',.66,.22,.9,.2,.12],['T',.3,.82,.1,.88,.06]],
P15:['ground','walk',.9,'dash','',['H',.6,.24,.9,.28,.15],['A',.66,.5,.82,.6,.1],['A',.3,.42,.54,.66,.06],['L',.12,.82,.12,.95,.08],['L',.5,.88,.6,.95,.07]],
P16:['ground','walk',.8,'dash','',['H',.7,.4,.9,.52,.2],['T',.05,.42,.04,.72,.04],['L',.1,.7,.13,.9,.06],['L',.24,.68,.28,.9,.05],['L',.52,.77,.55,.97,.06],['L',.62,.78,.68,.95,.05]],
P17:['ground','slide',.6,'dash','',['X',.72,.6,.93,.28,.09],['L',.66,.75,.8,.9,.07],['L',.46,.77,.34,.94,.07],['L',.76,.75,.9,.88,.04],['T',.12,.74,.06,.86,.07]],
P18:['fly','',.65,'cast','shard',['W',.53,.45,.2,.2,.27],['H',.74,.47,.86,.33,.09],['T',.46,.7,.29,.77,.07],['X',.49,.82,.56,.92,.05]],
P19:['ground','slide',.62,'cast','',['H',.58,.66,.72,.3,.13],['X',.65,.32,.6,.15,.06],['X',.72,.3,.92,.08,.07],['T',.3,.8,.05,.86,.09]],
P20:['ground','run',.84,'dash','',['T',.38,.6,.12,.78,.14],['H',.72,.42,.8,.2,.18],['E',.67,.24,.64,.05,.07],['E',.84,.16,.89,.07,.05],['L',.4,.68,.42,.93,.05],['L',.52,.64,.52,.9,.05],['L',.62,.64,.7,.95,.05],['L',.72,.66,.74,.94,.03]],
P21:['ground','walk',.8,'cast','cross',['H',.64,.36,.9,.36,.17],['T',.14,.72,.05,.88,.08],['L',.6,.56,.5,.9,.08],['L',.64,.62,.74,.92,.05],['L',.3,.72,.26,.94,.09]],
P22:['hover','',.83,'cast','orb',['H',.7,.32,.92,.36,.15],['L',.1,.75,.12,.94,.06],['L',.3,.75,.38,.93,.08],['L',.61,.75,.66,.95,.08],['T',.07,.52,.03,.58,.04]],
P23:['ground','hop',.89,'cast','',['H',.78,.32,.9,.2,.14],['T',.38,.66,.06,.88,.1],['F',.76,.36,.4,.64,.09]],
P24:['ground','waddle',.95,'cast','',['H',.5,.28,.5,.08,.18],['X',.4,.42,.25,.36,.17],['A',.7,.4,.66,.62,.09],['E',.42,.1,.41,.03,.05],['E',.64,.1,.66,.04,.05],['L',.42,.82,.4,.95,.08],['L',.7,.82,.7,.95,.08]],
P25:['ground','walk',.95,'cast','',['H',.55,.27,.65,.18,.16],['A',.68,.42,.79,.68,.1],['T',.4,.72,.16,.85,.1],['E',.5,.1,.49,.03,.05],['E',.64,.1,.67,.04,.04],['L',.44,.84,.48,.96,.06],['L',.62,.82,.68,.94,.07]],
P26:['ground','hop',.9,'cast','curl',['E',.68,.14,.48,.05,.07],['H',.72,.27,.9,.2,.13],['L',.3,.74,.45,.95,.1],['L',.62,.62,.76,.94,.08],['X',.78,.32,.8,.5,.06],['T',.15,.75,.08,.9,.08]],
P27:['ground','walk',.95,'cast','flame',['T',.42,.5,.25,.35,.19],['H',.64,.27,.7,.12,.17],['E',.54,.1,.5,.04,.05],['E',.8,.1,.83,.04,.05],['A',.7,.42,.84,.6,.07],['A',.55,.52,.7,.64,.06],['L',.57,.82,.66,.95,.1]],
P28:['ground','slide',.95,'cast','bubble',['T',.58,.92,.88,.87,.06],['H',.35,.22,.48,.1,.14],['A',.2,.46,.2,.6,.05],['A',.44,.48,.4,.62,.06]],
P29:['fly','',.65,'cast','cross',['W',.6,.26,.12,.18,.22],['H',.76,.52,.79,.36,.13],['T',.52,.62,.28,.7,.1],['X',.64,.76,.7,.92,.07],['X',.8,.74,.9,.83,.06]],
P30:['ground','hop',.93,'cast','cross',['H',.5,.48,.5,.15,.26],['E',.4,.2,.32,.06,.09],['E',.72,.2,.79,.07,.09],['T',.24,.88,.04,.9,.07],['A',.36,.68,.46,.8,.07],['A',.72,.68,.6,.8,.07]]
}).map(([id,[mv,gait,body,atk,emit,...bones]],i)=>[id,{mv,gait,body,atk,emit,bones,phase:i*1.7,rate:.9+i*37%20/100}]));
/* 종마다의 몸집(P01부터). 평균이 1이 되게 나눠 쓴다 */
const PET_BULK=[.8,1.1,1,.8,1.3,1,1.1,1.1,.7,.8,1.1,1.35,1.1,1,1.15,1.3,.75,1.1,.7,.95,.85,1.1,.7,1.25,1,.85,.95,.95,.9,.65],PET_MEAN=PET_BULK.reduce((a,x)=>a+x,0)/PET_BULK.length;
const petBody=sp=>heroH('human_M')*PETVIS.size*SPAN/360*PET_BULK[PETS[sp].no-1]/PET_MEAN,petCellSize=sp=>petBody(sp)/PET_VIS[sp].body; // 본체 높이, 그림 칸 한 변

/* ---------- 자리 ----------
   장착 순서대로, 유형에 맞는 후보 자리 중 이미 선 펫과 가장 덜 겹치는 곳에 선다. [영웅에서 x, 높이]. 땅의 펫은 몬스터에 가리지 않게 한 걸음 앞(음수)에 선다 */
const PET_SPOT={ground:[[-42,-9],[42,-9],[-72,-13],[72,-13],[-102,-9],[102,-9]],fly:[[-50,118],[50,118],[-88,132],[88,132],[0,168],[-118,112],[118,112]],hover:[[-64,86],[64,86],[-98,100],[98,100],[0,168]],swim:[[66,100],[-66,100],[106,116],[-106,116],[0,168],[36,146]]};
function petSpots(l){const V=view()/2,k=Math.max(1,heroH(heroOn)/120)*1.15,top=Math.min(1,(H*GROUND/U-HUD/U-40)/(168*k)),got=[];
 for(const p of l){const v=PET_VIS[p.sp],Z=petCellSize(p.sp),c=PET_SPOT[v.mv].map(([x,y],i)=>{const X=Math.sign(x)*Math.min(Math.abs(x)*k,V-Z*.5),Y=v.mv==='ground'?y:Math.max(40,y*k*top);
   return{x:X,y:Y,Z,s:i*30+got.reduce((a,o)=>a+Math.max(0,(o.Z+Z)*.42-Math.abs(o.x-X))*Math.max(0,(o.Z+Z)*.42-Math.abs(o.y-Y)),0)}});got.push(c.sort((a,b)=>a.s-b.s)[0])}
 return got}

/* ---------- 상태(PetAnimationController) ----------
   PA[펫 id]={x,y 영웅에서 떨어진 자리, face, st, t 상태가 시작된 뒤, ph 자기 박자, e 노리는 몬스터}. 상태: IDLE WALK RUN FLY HOVER SWIM ATTACK DEFEND BUFF HEAL RETURN
   전투 시간(dt)을 배속의 제곱근으로 줄여 쓴다. 4배속에서는 2배 빠르게 움직이고, 피해 계산은 petAct가 원래대로 한다 */
let PA={},petKey='',petHome=[],helpAt=0;
const BASE_ST={fly:'FLY',hover:'HOVER',swim:'SWIM',ground:'IDLE'},busy=a=>a.st==='ATTACK'||a.st==='DEFEND'||a.st==='BUFF'||a.st==='HEAL';
const petLead=()=>PETVIS.attack*.4*Math.sqrt(S.speed); // 피해가 들어가기 전에 몸을 움직이기 시작하는 시간(전투 시간)
function petDo(p,st,e){const a=PA[p.id];if(a){a.st=st;a.t=0;a.e=e}}
function petStep(dt){const l=deck(),d=dt/Math.sqrt(S.speed),key=[heroOn,W,H,...l.map(p=>p.id)].join();
 if(key!==petKey){petKey=key;petHome=petSpots(l);PA=Object.fromEntries(l.map((p,i)=>[p.id,PA[p.id]??{x:petHome[i].x,y:petHome[i].y,face:1,st:'IDLE',t:0,ph:PET_VIS[p.sp].phase,ft:0,go:0}]))}
 const run=!foes.length&&down<=0;
 l.forEach((p,i)=>{const a=PA[p.id],v=PET_VIS[p.sp],h=petHome[i],air=v.mv!=='ground',hit=petInfo(p).hit;a.ph+=d*v.rate;a.t+=d;a.ft+=d;
  if(hit&&!busy(a)&&down<=0&&petCd[p.id]<=petLead()&&foes.length){const e=petAim(hit)[0];if(e)petDo(p,'ATTACK',e)}
  const T=a.st==='ATTACK'?PETVIS.attack:PETVIS.help;if(busy(a)&&a.t>=T){a.st='RETURN';a.t=0}
  let x=run&&h.x<0?h.x-14:h.x,y=h.y,k=run?3.2:5;
  if(a.st==='ATTACK'&&v.atk==='dash'&&a.e&&a.t<T*.5){const s=side(a.e);x=a.e.x-HX-s*(a.e.w*.3+h.Z*.3);y=air?a.e.h*.4:2;k=17}
  const dx=x-a.x,dy=y-a.y,D_=Math.hypot(dx,dy),q=Math.min(1-Math.exp(-k*d*(1+D_/160)),900*d/(D_+.01));a.x+=dx*q;a.y+=dy*q; // 멀어질수록 빨리 따라오되 순간이동처럼 튀지 않게 최고 속도를 둔다
  const far_=Math.abs(dx)>7;a.go+=((run||far_||a.st==='RETURN'?1:0)-a.go)*(1-Math.exp(-9*d));
  if(!busy(a)){if(a.st!=='RETURN'||D_<6)a.st=air?BASE_ST[v.mv]:run?v.gait==='run'?'RUN':'WALK':far_?'WALK':'IDLE'}
  const want=a.st==='ATTACK'&&a.e?Math.sign(a.e.x-HX-a.x)||1:run?1:far_&&a.st!=='RETURN'?Math.sign(dx):foes.some(e=>side(e)===Math.sign(h.x))?Math.sign(h.x):face;
  if(want!==a.face&&(a.ft>.3||a.st==='ATTACK')){a.face=want;a.ft=0}
  if(v.emit&&!calm&&parts.length<60&&Math.random()<d*1.6)parts.push({x:HX+a.x+(Math.random()-.5)*h.Z*.6,y:-a.y-h.Z*(.2+Math.random()*.6),vx:0,vy:-12,g:-14,t:0,l:.7,c:petColor(p.sp),s:v.emit,z:1.3,a:0})})}
const petColor=sp=>PETS[sp].e.fx?.[1]??PET_TYPE[PETS[sp].type].c;
/* 늘 켜져 있는 효과(대기시간이 없는 펫)도 도움이 되는 순간에 몸짓과 빛으로 알려 준다. 보이는 것뿐이고 수치는 그대로다 */
function petHelp(k){if(runT-helpAt<PETVIS.helpGap)return;const l=deck().filter(p=>{const q=PETS[p.sp],i=petInfo(p);return!i.cd&&PA[p.id]&&!busy(PA[p.id])&&(k==='def'?q.type==='def':k==='gold'?q.e.amp?.petGold:q.e.amp?.cooldownReduction)});
 if(l.length){helpAt=runT;petDo(l[Math.floor(Math.random()*l.length)],k==='def'?'DEFEND':'BUFF')}}

/* ---------- 자세 ----------
   뼈마다 [돌리는 각, 길이]. t 자기 박자, go 걷는 정도 0~1, hit 공격 진행 -1(젖힘)~1(내지름), up 도움 몸짓 0~1 */
function petBones(sp,t,{go=0,hit=0,up=0}={}){const v=PET_VIS[sp],m=calm?.4:1;let legs=0,n=0;
 return v.bones.map(([k,px,py,tx,ty])=>{const i=n++,s=tx<px?1:-1;let a=0,z=1; // s: 끝이 왼쪽이면 1. 양의 각은 시계 방향
  if(k==='W'){const f=sp==='P09'?26:sp==='P10'?22:7.5+hit*3+go*2.5,c=.5-.5*Math.cos(t*f);a=.14-c*(f>20?.55:.95);z=1-.18*Math.sin(t*f)}
  else if(k==='T')a=(.11+.1*go+.12*up)*Math.sin(t*(2.1+3*go+3*up)+i)+.18*hit*s;
  else if(k==='H')a=.045*Math.sin(t*1.3+i)+.05*Math.max(0,Math.sin(t*.53+v.phase))**6*2+.2*hit-.16*up+.05*go*Math.sin(t*9);
  else if(k==='E')a=.3*Math.max(0,Math.sin(t*1.1+i*2.3))**14*-s+.05*Math.sin(t*2+i)-.12*go*s;
  else if(k==='L')a=(v.mv==='hover'?.16*Math.sin(t*2.2+legs*1.6):go*(v.gait==='hop'?.34:v.gait==='waddle'?.16:.5)*Math.sin(t*(v.gait==='run'?14:v.gait==='hop'?11:9)+(v.gait==='hop'?0:legs*3.14)))-.22*hit*(legs%2?1:-1),legs++;
  else if(k==='A')a=.05*Math.sin(t*1.6+i*2)+go*.2*Math.sin(t*9+i*3.14)+(hit<0?.5*hit:-.55*hit)*-s*(i%2?.6:1)+.5*up*s*(.8+.2*Math.sin(t*12));
  else if(k==='F')a=.28*Math.sin(t*(3+4*go)+i)+.5*up*Math.sin(t*16)-.3*hit;
  else a=.12*Math.sin(t*2.6+i*1.9)+.14*hit*s+.06*go*Math.sin(t*8+i);
  return[a*m,z]})}
/* 지금 자세: puppet.js가 그릴 칸 */
function petPose(sp,Z,t,o,flip,glow){const v=PET_VIS[sp],wave=v.mv==='swim'?.035:v.gait==='slide'?.012*(.4+(o.go??0)):sp==='P03'?.012:0;
 return{id:sp,h:Z,flip,glow,bones:v.bones,turn:petBones(sp,t,o),pose:{...POSE0,t:t*(v.mv==='swim'?4:3),sway:calm?wave*.4:wave,sq:(sp==='P03'?.06:.014)*Math.sin(t*(sp==='P03'?3:2.2))+.03*(o.up??0)*Math.sin(t*14)}}}
const strikeOf=a=>{if(a.st!=='ATTACK')return 0;const p=a.t/PETVIS.attack;return p<.28?-p/.28:p<.42?-1+(p-.28)/.07:Math.max(0,1-(p-.42)/.5)},upOf=a=>busy(a)&&a.st!=='ATTACK'?Math.sin(Math.PI*Math.min(1,a.t/PETVIS.help)):0;
function stagePets(add){deck().forEach((p,i)=>{const a=PA[p.id];if(a&&petHome[i])add('pet'+p.id,petPose(p.sp,petHome[i].Z,a.ph,{go:a.go,hit:strikeOf(a),up:upOf(a)},a.face<0))})}
/* 등급 효과: 매직 마력 입자, 레어 보랏빛 기운, 유니크 금빛 오오라, 전설 주황 마력, 유물 붉은 오오라와 문양. 몸 뒤에만 그려 얼굴을 가리지 않는다 */
function petRank(r,Z,t){if(!r)return;const c=rcol(r),b=calm?1:.85+.15*Math.sin(t*3);
 if(r===2)spr('smoke',c,0,-Z*.42,Z*1.05,undefined,t*.3,.4*b);
 if(r>2)spr('aura',c,0,-Z*.52,Z*(1+r*.04),Z*(1.02+r*.04),0,(.24+r*.05)*b);
 if(r===5)spr('rune',c,0,0,Z*1.15,Z*.3,0,.75);
 if(r!==3)spr('motes',c,0,-Z*(.3+(t*.22%1)*.35),Z*.8,undefined,t*.2,.45*Math.sin(t*.22%1*3.14))}
/* 땅의 펫은 발밑에 진하게, 나는 펫은 높을수록 작고 옅게 */
function petShade(x,y,Z,air){if(MAP())return;const k=air?Math.max(.25,1-y/330):1;g.save();g.globalAlpha=air?.42*k:.85;g.fillStyle='#14061880';g.beginPath();g.ellipse(x-3,air?2:2-y,Z*(air?.26:.33)*k,Z*(air?.03:.04)*k+1,0,0,7);g.fill();g.restore()}
/* front: 땅의 펫과 달려드는 펫은 몬스터 앞에, 나머지는 뒤에 그린다. 영웅은 언제나 펫보다 앞이다 */
function drawPets(front){const l=deck().map((p,i)=>({p,a:PA[p.id],h:petHome[i]})).filter(o=>o.a&&o.h&&(PET_VIS[o.p.sp].mv==='ground'||o.a.st==='ATTACK'&&PET_VIS[o.p.sp].atk==='dash')===front).sort((a,b)=>b.a.y-a.a.y);
 for(const {p,a,h} of l){const c=cells.get('pet'+p.id),v=PET_VIS[p.sp],air=v.mv!=='ground',t=a.ph,Z=h.Z,go=a.go,hit=strikeOf(a);if(!c)continue;const m=Math.max(.35,Z/100);let x=a.x,y=a.y,r=0;
  petShade(HX+x,y,Z,air);
  if(v.mv==='fly'){y+=5*Math.sin(t*2.1)-4*m*Math.cos(t*7.5);x+=3*Math.sin(t*.9)}else if(v.mv==='hover'){y+=6*Math.sin(t*1.7);r=.05*Math.sin(t*1.1);if(p.sp==='P04')r*=2}else if(v.mv==='swim'){y+=7*Math.sin(t*1.4);x+=4*Math.sin(t*.8);r=.05*Math.cos(t*1.4)}
  else{if(v.gait==='hop')y+=go>.1?13*m*go*Math.abs(Math.sin(t*5.5)):9*m*Math.max(0,Math.sin(t*1.2))**10;else if(go>.1)y+=2.5*m*Math.abs(Math.sin(t*(v.gait==='run'?14:9)));if(v.gait==='waddle')r=.08*go*Math.sin(t*9);if(a.st==='ATTACK'&&v.atk==='dash')y+=14*Math.sin(Math.PI*Math.min(1,a.t/PETVIS.attack/.7))}
  r+=.14*hit;
  g.save();g.translate(HX+x,-y+Z*.02);
  if(PASS!=='normal'&&PASS!=='ao'){petRank(p.r,Z,t);if(a.st==='ATTACK'&&v.atk==='cast'||upOf(a)){g.save();g.globalAlpha=.75*Math.max(upOf(a),Math.abs(hit));glow(0,-Z*.5,Z*1.1,petColor(p.sp));g.restore()}}
  g.rotate(r*a.face);drawPup(c);g.restore();
  if(!MAP()&&(a.st==='DEFEND'||a.st==='BUFF'&&!petInfo(p).cd)){const u=upOf(a);a.st==='DEFEND'?spr('dome',petColor(p.sp),HX,-heroH(heroOn)*.5,heroH(heroOn)*1.3,undefined,0,.4*u):spr('motes',petColor(p.sp),HX,-heroH(heroOn)*(.3+.4*u),heroH(heroOn),undefined,0,.6*u)}}}
/* 펫 던전의 보스: 같은 뼈대를 크게 */
const petBossPose=e=>petPose(e.pet,e.h*1.25,clock*1.6,{go:e.walk?1:0,hit:e.sw>0?Math.sin(Math.PI*Math.min(1,e.sw/.25)):0},side(e)>0,[DUN_DIFF[dg?.d??0].c,.8]);
