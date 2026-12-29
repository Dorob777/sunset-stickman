/* 스킬: 계산, 발동, 소환, 합성, 화면. S.skill = {own:{id:{lv,mat}}, slots:[id|null], lock:[자동 장착이 건드리지 않는 스킬], mode, pulls, essence, auto(재료 자동 합성)} */
const skImg=id=>`skills/skill_${id.slice(1).padStart(3,'0')}.png`;
const freshSkill=()=>({own:{},slots:Array(SKILLCFG.slots).fill(null),lock:[],mode:'all',pulls:0,essence:0,auto:false});
const needMat=lv=>lv>=SKILLCFG.max?1/0:SKILLCFG.need.find(x=>lv<=x[0])[1];
const awake=lv=>lv>=100?3:lv>=80?2:lv>=50?1:0;
/* 레벨을 반영한 실제 수치. 전투와 설명이 같은 값을 쓴다 */
function skillInfo(id,lv){
 const q=SKILL[id],C=SKILLCFG,m={dmg:0,effect:0,dur:0,n:0,range:0,status:0,every:0,ally:0,heal:0,barrier:0,echo:0,inv:0,cut:0,clean:false},M=MILESTONE[q.type];
 for(const l in M)if(lv>=l)for(const [k,v] of Object.entries(M[l][1]))m[k]=v===true?true:m[k]+v;
 const dm=(1+(lv-1)*C.damage)*(1+m.dmg),ef=(1+(lv-1)*C.effect)*(1+m.effect),cd=q.cd*(1-(C.cd.findLast(x=>lv>=x[0])?.[1]??0)/100);
 return{q,m,cd,n:(q.n1??99)+(q.n1?m.n:0),range:q.range?q.range*(1+m.range):0,dmg:(q.dmg??0)*dm,hits:q.hits??1,
  st:q.st&&[q.st[0],Math.min(C.cap.stun,q.st[1]*(1+m.status)*(1+(lv-1)*C.duration))],leech:(q.leech??0)*(1+m.status),
  heal:Math.min(C.cap.heal,(q.heal??0)*ef+m.heal),barrier:Math.min(C.cap.barrier,(q.barrier??0)*ef+m.barrier),
  buff:q.buff&&Object.fromEntries(Object.entries(q.buff).map(([k,v])=>[k,Math.min(C.cap[k],v*ef)])),t:q.t?Math.min(q.cd*C.cap.duration,q.t*(1+(lv-1)*C.duration)*(1+m.dur)):0,
  ally:q.ally&&{...q.ally,n:q.ally.n+m.ally,dmg:q.ally.dmg*dm,every:q.ally.every*(1-m.every)}}}
const slotIds=()=>S.skill.slots.filter(Boolean);
const lvOf=id=>S.skill.own[id]?.lv??0;
/* 장착 스킬의 초당 위력(공격력 배율). 광역은 평균 2명에게 맞는다고 본다. 전투력 표시에 쓴다 */
const infoRate=q=>(q.dmg*q.hits*Math.min(2,q.n)*(1+q.m.echo)+(q.ally?q.ally.n*q.ally.dmg*(q.ally.all?2:1)*q.t/q.ally.every:0))/q.cd;
function skillRate(){return slotIds().reduce((a,id)=>a+infoRate(skillInfo(id,lvOf(id))),0)}

/* ---------- 발동 ---------- */
let allies=[],castT=0,vfx=[];
const inRange=(e,r)=>e.x<view()+10&&(!r||e.x<HX+24+e.w*.36+r);
function castSkill(id,k=1,proc=false){
 const s=skillInfo(id,Math.max(1,lvOf(id))),q=s.q,el=q.el??'physical',hit=foes.filter(e=>inRange(e,s.range*(1+D.areaRange/100))).sort((a,b)=>a.x-b.x).slice(0,s.n);
 fx={t:SKILLCFG.lock,T:SKILLCFG.lock,k:q.pose};addVfx(q.fx,hit,1+q.r*.12+awake(lvOf(id))*.15);skillSound(id);voice('skill');
 let dealt=0;const go=(w)=>{for(let i=0;i<s.hits;i++)for(const e of hit)dealt+=strike(e,s.dmg*w*k,{skill:true,proc:proc||i>0,el})||0};
 if(s.dmg){go(1);if(s.m.echo)go(s.m.echo)}
 if(s.st)for(const e of hit)inflict(e,s.st[0],s.st[1]);
 if(s.leech)heal(0,Math.min(dealt*s.leech/100,D.maxHp*SKILLCFG.cap.heal/100));
 if(s.heal)heal(s.heal*k);if(s.barrier)barrier=Math.max(barrier,Math.min(D.maxHp,D.maxHp*s.barrier/100*D.barrier));
 if(s.m.inv)inv=Math.max(inv,s.m.inv);if(s.m.clean)hst={};
 if(s.m.cut)for(const x in cds)if(x!==id)cds[x]=Math.max(0,cds[x]-s.m.cut);
 if(s.buff){buffs=buffs.filter(b=>b.id!==id);buffs.push({id,s:s.buff,t:s.t});recalc()} // 같은 스킬은 겹치지 않고 새로 고친다
 if(s.ally){allies=allies.filter(a=>a.id!==id);for(let i=0;i<s.ally.n;i++)allies.push({id,...s.ally,i,t:s.t,a:.2+i*.2,sw:0});if(s.m.echo)for(const e of foes.slice())strike(e,s.m.echo,{skill:true,proc:true})}
}
/* 소환수의 공격은 proc이라 다른 효과를 다시 부르지 않는다 */
function stepAllies(dt){if(!allies.length)return;for(const a of allies){a.t-=dt;a.sw-=dt;if((a.a-=dt)<=0&&foes.length){const l=foes.filter(e=>inRange(e,a.all?0:230));if(!l.length)continue;a.a+=a.every;a.sw=.2;
  if(a.k==='dragon')addVfx(['breath','#ff7a2a'],l,1.2);for(const e of a.all?l:l.slice(0,1))strike(e,a.dmg,a.ult?{ult:true,proc:true,flat:true,el:a.el}:{skill:true,proc:true,el:a.el??'physical'})}}
 allies=allies.filter(a=>a.t>0)}
const ready_=id=>id&&lvOf(id)&&!(cds[id]>0)&&down<=0&&foes.length>0;
function cast(i){
 const id=S.skill.slots[i];if(!ready_(id)||castT>0)return false;
 cds[id]=skillInfo(id,lvOf(id)).cd*(1-D.cooldownReduction/100);castT=SKILLCFG.lock;lastSkill=id;const [p,c]=D.perk.quickCast;if(Math.random()*100<p)cds[id]=Math.max(cds[id]*(1-c/100),skillInfo(id,lvOf(id)).cd*(1-GEAR.cap.cooldownReduction/100));castSkill(id);fire('skill',foes[0]);return true;
}
function wantCast(id){const s=skillInfo(id,lvOf(id)),t=s.q.type,near=foes.some(e=>inRange(e,40)),p=hp/D.maxHp*100;
 if(t==='heal')return p<SKILLCFG.auto.heal;
 if(t==='guard')return near&&(p<SKILLCFG.auto.guard||foes.some(e=>e.boss))&&!(s.barrier&&barrier>D.maxHp*.2);
 if(t==='buff')return near&&!buffs.some(b=>b.id===id);if(t==='summon')return near&&!allies.some(a=>a.id===id);
 return foes.some(e=>inRange(e,s.range?Math.min(s.range,60):0))&&(s.n===1||near)}
function autoCast(){for(let i=0;i<SKILLCFG.slots;i++){const id=S.skill.slots[i];if(ready_(id)&&castT<=0&&wantCast(id)&&cast(i))return}}

/* ---------- 획득, 합성 ---------- */
function addSkill(o,id){const s=o.own[id];if(!s){o.own[id]={lv:1,mat:0};return'new'}if(s.lv>=SKILLCFG.max){o.essence++;return'essence'}s.mat++;return'mat'}
function giveGifts(){for(const st in SKILLCFG.gift){const id=SKILLCFG.gift[st];if(frontier()>=st&&!S.skill.own[id]){addSkill(S.skill,id);const f=S.skill.slots.indexOf(null);if(f>=0)S.skill.slots[f]=id}}}
const canMerge=(id,o=S.skill.own[id])=>!!o&&o.mat>=needMat(o.lv);
function merge(id,all){const o=S.skill.own[id];let n=0;while(canMerge(id,o)&&(all||!n)){o.mat-=needMat(o.lv);o.lv++;n++}
 if(o&&o.lv>=SKILLCFG.max){S.skill.essence+=o.mat;o.mat=0}if(n&&S.skill.slots.includes(id))recalc();return n}
const mergeAll=()=>Object.keys(S.skill.own).reduce((a,id)=>a+merge(id,true),0);
function summonSkill(n){
 const cost=SUMMON_COST(n,S.paid.skill);if(summonBusy)return{error:'소환이 진행 중이에요'};
 if(S.gold<cost)return{error:`골드가 부족해요. ${fmt(Math.ceil(cost-S.gold))} 골드가 더 필요해요`};
 const old={gold:S.gold,skill:S.skill,stats:S.stats,paid:S.paid};S.skill=structuredClone(S.skill);S.stats=structuredClone(S.stats);
 const items=Array.from({length:n},()=>{const r=rollRarity(SUMMON.grade),id=pick(SKILL_IDS.filter(k=>SKILL[k].r===r),()=>1);return{skill:id,how:addSkill(S.skill,id)}});
 S.gold-=cost;S.paid={...S.paid,skill:S.paid.skill+n};S.skill.pulls+=n;S.stats.goldSpent+=cost;
 if(S.skill.auto)mergeAll();
 if(!save()){Object.assign(S,old);return{error:'저장 공간에 문제가 있어 소환을 취소했어요. 골드는 그대로예요'}}
 summonBusy=true;return{items,cost}}
/* 슬롯 i에 넣는다. 이미 다른 칸에 있으면 자리를 맞바꾼다 */
function setSlot(id,i){const l=[...S.skill.slots],j=l.indexOf(id);if(!S.skill.own[id])return;if(j>=0)l[j]=l[i];l[i]=id;applySlots(l)}
const dropSlot=id=>applySlots(S.skill.slots.map(x=>x===id?null:x));
function loadSkill(s,d,ok){const k=d.skill;if(!k||typeof k!=='object')return;
 for(const id of SKILL_IDS){const o=k.own?.[id];if(o&&ok(o.lv)&&o.lv>=1)s.skill.own[id]={lv:Math.min(SKILLCFG.max,Math.floor(o.lv)),mat:ok(o.mat)?Math.floor(o.mat):0}}
 if(Array.isArray(k.slots))k.slots.slice(0,SKILLCFG.slots).forEach((id,i,a)=>{if(Object.hasOwn(s.skill.own,id??'')&&a.indexOf(id)===i)s.skill.slots[i]=id});
 for(const x of['pulls','essence'])if(ok(k[x]))s.skill[x]=Math.floor(k[x]);s.skill.auto=k.auto===true;
 if(Array.isArray(k.lock))s.skill.lock=s.skill.slots.filter(id=>id&&k.lock.includes(id));if(Object.hasOwn(SKILL_AUTO.modes,k.mode??''))s.skill.mode=k.mode}

/* ---------- 효과 그림: 실제 시간으로 움직이고, 동시에 14개까지만 그린다 ---------- */
function addVfx([k,c],hit,z){if(vfx.length>13)vfx.shift();vfx.push({k,c,z,xs:hit.map(e=>[e.x,-e.h/2-(MOB[e.k].air||0)]),t:0,T:['rain','storm','ice','clock','divine','giant','void'].includes(k)?.75:.5,s:Math.floor(scroll*7)%1000})}
const VFX={
 impact(v,p){for(const [x,y] of v.xs){vstar(x-8,y,34*v.z*(.5+p*.7),v.c);vstar(x-8,y,18*v.z*(.5+p*.7),'#fff')}},
 slash(v,p){for(const [x,y] of v.xs){crescent(x-4,y,40*v.z,-.6+p*.5,v.c);crescent(x-4,y,28*v.z,-.6+p*.5,'#fff')}},
 flurry(v,p){for(const [x,y] of v.xs)for(let i=0;i<4;i++)if(p>i*.18)crescent(x-6+i*5,y-14+i*9,34*v.z,-.9+i*.6,i%2?'#9fd0ff':v.c)},
 blood(v,p){VFX.slash(v,p);g.fillStyle=v.c;for(const [x,y] of v.xs)for(let i=0;i<6;i++){const q=Math.max(0,p*1.4-i*.07);g.beginPath();g.arc(mix(x,HX,Math.min(1,q)),mix(y,-45,Math.min(1,q))-Math.sin(Math.min(1,q)*3.14)*(16+i*5),3.5,0,7);g.fill()}},
 spin(v,p){g.lineWidth=11*(1-p*.6);g.beginPath();g.ellipse(HX,-34,(40+p*75)*v.z,(12+p*16)*v.z,0,0,7);g.stroke()},
 storm(v,p){const ic=iconCanvas(BY.weapon[1][2]);for(let i=0;i<6;i++){const a=p*9+i*1.047,r=(30+p*90)*v.z;g.save();g.translate(HX+30+Math.cos(a)*r,-40+Math.sin(a)*r*.35);g.rotate(a*2.5);g.drawImage(ic,-17,-17,34,34);g.restore()}g.lineWidth=5;g.beginPath();g.ellipse(HX+30,-40,(30+p*90)*v.z,(30+p*90)*v.z*.35,0,0,7);g.stroke()},
 nova(v,p){const x=v.xs[0]?.[0]??HX+90,R=(20+p*110)*v.z;glow(x,-36,R,v.c);g.lineWidth=9*(1-p);g.beginPath();g.ellipse(x,-20,R,R*.45,0,0,7);g.stroke();vstar(x,-40,R*.55*(1-p*.5),v.c)},
 bolt(v,p){for(const [x] of v.xs)zig(x,-250,x,0,v.c,4*v.z,v.s+(p*8|0))},
 storms(v,p){g.fillStyle='#fff1a033';g.fillRect(0,-300,view(),300);for(let i=0;i<7;i++){const x=v.xs.length&&i<v.xs.length?v.xs[i][0]:HX+30+hash(i,v.s)*230;zig(x,-280,x+hash(i,3)*20-10,0,v.c,6*v.z*(i%2?.6:1),v.s+i*9+(p*8|0))}},
 chain(v,p){let a=[HX+30,-50];for(const b of v.xs){zig(a[0],a[1],b[0],b[1],v.c,4*v.z,v.s+b[0]+(p*8|0));a=b}},
 rain(v,p){const ic=iconCanvas(BY.weapon[2][0]);for(let i=0;i<14;i++){const q=Math.min(1,Math.max(0,p*1.9-hash(i,v.s)*.9));if(!q)continue;const x=HX+36+hash(i,v.s+5)*220;g.save();g.globalAlpha*=q<1?1:1-Math.max(0,p-.8)*5;g.translate(x,mix(-280,-16,q));g.rotate(2.36);g.drawImage(ic,-20,-20,40,40);g.restore()}},
 ice(v,p){const l=v.xs.length?v.xs:[[HX+90,0]];g.fillStyle=v.c;for(const [x] of l)for(let i=-2;i<3;i++){const h=(64-Math.abs(i)*16)*v.z*Math.min(1,p*5)*(p>.75?(1-p)*4:1);g.beginPath();g.moveTo(x+i*11-7,2);g.lineTo(x+i*14,-h);g.lineTo(x+i*11+7,2);g.fill();g.lineWidth=1.5;g.save();g.strokeStyle='#4aa8dd';g.stroke();g.restore()}},
 breath(v,p){const L=(60+240*Math.min(1,p*2.5))*Math.min(1.3,v.z),q=g.createLinearGradient(HX+30,0,HX+30+L,0);q.addColorStop(0,'#fff3b0');q.addColorStop(.4,v.c);q.addColorStop(1,v.c+'00');g.fillStyle=q;g.beginPath();g.moveTo(HX+28,-50);g.quadraticCurveTo(HX+L*.5,-100-Math.sin(p*20)*8,HX+30+L,-96);g.lineTo(HX+30+L,0);g.quadraticCurveTo(HX+L*.5,-6,HX+28,-42);g.fill()},
 pillar(v,p){for(const [x] of v.xs.length?v.xs:[[HX+90]]){const w=36*v.z*Math.sin(Math.min(1,p*1.3)*3.14);g.fillStyle=v.c;g.globalAlpha=.6;g.fillRect(x-w/2,-300,w,302);g.fillStyle='#fff';g.fillRect(x-w/5,-300,w/2.5,302);g.globalAlpha=1-p}VFX.cross(v,p)},
 dome(v,p){glow(HX,-46,64*v.z,v.c);g.lineWidth=5;for(const k of[1,.8]){g.beginPath();for(let i=0;i<7;i++)g.lineTo(HX+Math.cos(i*1.047+p)*62*k*v.z,-46+Math.sin(i*1.047+p)*66*k*v.z);g.stroke()}},
 aura(v,p){glow(HX,-40,58*v.z,v.c);g.fillStyle=v.c;for(let i=0;i<9;i++)g.fillRect(HX-34+i*8.5,-10-((p*130+i*37)%95),3,22)},
 divine(v,p){VFX.aura(v,p);g.save();g.translate(HX,-60);g.rotate(p*1.5);g.fillStyle=v.c;g.globalAlpha=.5*(1-p);for(let i=0;i<14;i++){g.rotate(.4488);g.beginPath();g.moveTo(0,0);g.lineTo(190,-9);g.lineTo(190,9);g.fill()}g.restore();g.lineWidth=5;g.beginPath();g.ellipse(HX,-112,24,7,0,0,7);g.stroke()},
 cross(v,p){g.fillStyle=v.c;for(let i=0;i<6;i++){const x=HX-30+i*12,y=-16-(i*17%40)-p*56;g.fillRect(x-2,y-7,4,14);g.fillRect(x-7,y-2,14,4)}},
 shout(v,p){g.lineWidth=6*(1-p*.5);for(let i=0;i<3;i++){g.beginPath();g.arc(HX+8,-56,(24+i*24+p*70)*v.z,-.8,.6);g.stroke()}},
 smoke(v,p){g.fillStyle=v.c;for(let i=0;i<10;i++){g.beginPath();g.arc(HX-46+i*10,-10-hash(i,v.s)*70-p*20,(10+hash(i,2)*10)*(1-p*.5),0,7);g.fill()}},
 void(v,p){const x=Math.min(view()-70,HX+120),R=74*v.z*Math.sin(Math.min(1,p*1.15)*3.14);glow(x,-70,R*1.7,v.c);g.fillStyle='#0a0210';g.beginPath();g.arc(x,-70,R*.6,0,7);g.fill();g.lineWidth=4;for(let i=0;i<5;i++){g.beginPath();g.arc(x,-70,R*(.65+i*.16),p*14+i,p*14+i+2.4);g.stroke()}},
 clock(v,p){g.lineWidth=5;const x=view()/2,R=80*v.z;g.beginPath();g.arc(x,-90,R,0,7);g.stroke();for(let i=0;i<12;i++){g.save();g.translate(x,-90);g.rotate(i*.5236);g.fillStyle=v.c;g.fillRect(-2,-R+5,4,10);g.restore()}for(const [l,s] of[[.8,.6],[.5,-2]]){g.beginPath();g.moveTo(x,-90);g.lineTo(x+Math.sin(p*s*5)*R*l,-90-Math.cos(p*s*5)*R*l);g.stroke()}},
 giant(v,p){const x=v.xs[0]?.[0]??HX+110,q=Math.min(1,p*2.6),z=170*v.z,ic=iconCanvas(BY.weapon[5][3]);glow(x,-60,120,v.c);g.save();g.translate(x,mix(-330,-z*.36,q*q));g.rotate(2.36);g.drawImage(ic,-z/2,-z/2,z,z);g.restore();if(q===1){g.lineWidth=10*(1-p);g.beginPath();g.ellipse(x,0,(p-.38)*300,(p-.38)*70,0,0,7);g.stroke();vstar(x,-8,60*(1.4-p),v.c)}}};
function vstar(x,y,R,c){g.fillStyle=c;g.beginPath();for(let i=0;i<18;i++){const a=i*.349,r=i%2?R*.5:R;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill()}
function crescent(x,y,R,a,c){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(-R,R*.35);g.quadraticCurveTo(0,-R*.95,R,R*.1);g.quadraticCurveTo(0,-R*.4,-R,R*.35);g.fill();g.restore()}
function glow(x,y,R,c){const q=g.createRadialGradient(x,y,1,x,y,Math.max(2,R));q.addColorStop(0,c+'aa');q.addColorStop(1,c+'00');g.save();g.fillStyle=q;g.fillRect(x-R,y-R,R*2,R*2);g.restore()}
function zig(x,y,u,w,c,z,s){for(const [k,q] of[[z,c],[z*.4,'#fff']]){g.strokeStyle=q;g.lineWidth=k;g.lineJoin='round';g.beginPath();g.moveTo(x,y);for(let i=1;i<7;i++)g.lineTo(mix(x,u,i/7)+(hash(i,s|0)-.5)*30,mix(y,w,i/7)+(hash(s|0,i)-.5)*14);g.lineTo(u,w);g.stroke()}}
function drawVfx(){for(const v of vfx){const p=v.t/v.T;g.save();g.globalAlpha=Math.min(1,(1-p)*2.5);g.strokeStyle=v.c;VFX[v.k](v,p);g.restore()}}
/* 소환수: 분신은 주인공 그림, 기사는 어두운 주인공, 용은 스킬 아이콘 그림을 쓴다 */
const DRAGON=new Image();DRAGON.src=skImg('S27');
function drawAllies(back){for(const a of allies){if((a.k==='dragon')===back)continue;const al=Math.min(1,a.t*2)*(a.k==='clone'?.5:1);
 if(a.k==='dragon'){if(PASS==='normal'){g.clearRect(HX-60,-210,84,84);continue}if(!DRAGON.width)continue;g.save();g.globalAlpha=al;g.translate(HX-18,-168+Math.sin(clock*3)*6);g.beginPath();g.arc(0,0,40,0,7);g.save();g.clip();g.drawImage(DRAGON,-44,-44,88,88);g.restore();g.lineWidth=4;g.strokeStyle='#ffb03c';g.stroke();g.restore();continue}
 if(a.k==='bone'){const x=HX+[-30,30,56,82,108][a.i],q=ATLAS.skeleton;shadow(x,14);g.save();g.globalAlpha=al;g.translate(x+(a.sw>0?12:0),0);g.scale(-1,1);sprite('skeleton',58/q[3]);g.restore();if(PASS!=='normal'&&PASS!=='ao'){g.fillStyle='#8affb0';g.globalAlpha=.35*al;g.beginPath();g.ellipse(x,0,18,4,0,0,7);g.fill();g.globalAlpha=1}continue}
 const x=HX+(a.k==='clone'?[-40,34,-62,58][a.i]:[-44,-20,38,60][a.i]),sw=a.sw>0;shadow(x,16);g.save();g.globalAlpha=al;g.translate(x+(sw?10:0),a.k==='clone'?0:-3);sprite(sw?'slash':'idle',(sw?SMALL:HEROK)*(a.k==='clone'?.9:.72));g.restore()}}

/* 속성마다 음색이, 스킬마다 높이가 다르다. 겹쳐서 시끄러워지지 않게 간격을 둔다 */
let sndT=0;const WAVE={physical:'square',fire:'sawtooth',cold:'sine',lightning:'sawtooth',holy:'triangle',dark:'square',wind:'sine',chaos:'sawtooth'};
function skillSound(id){if(!S.sound||!ac||ac.state!=='running'||ac.currentTime<sndT)return;sndT=ac.currentTime+.22;const q=SKILL[id],n=+id.slice(1),up=['heal','buff','guard','summon'].includes(q.type),o=ac.createOscillator(),a=ac.createGain(),l=ac.createBiquadFilter(),t=ac.currentTime,d=.14+q.r*.05,f=(up?300:620)*2**(n%12/12);
 o.type=up?'triangle':WAVE[q.el??'physical'];o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(up?2:.25),t+d);l.type='lowpass';l.frequency.value=900+q.r*260;a.gain.setValueAtTime(.035+q.r*.006,t);a.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(l).connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}

/* ---------- 화면 ---------- */
const eff=(k,v)=>`${OPT(k).n} +${pc(v)}`;
function skillLines(id,lv){const s=skillInfo(id,lv),q=s.q,o=[];
 if(q.dmg){const f=x=>Math.round(x*100)+'%';o.push(['피해량',s.hits>1?`${f(s.dmg)} x ${s.hits}회`:f(s.dmg)],['예상 피해',fmt(Math.round(D.attack*s.dmg*s.hits*boost(D.skillDamage)*elementMult(D,q.el??'physical')))],['대상',s.n>50?'범위 안 전부':`최대 ${s.n}명`],['공격 범위',s.range?Math.round(s.range)+'':'화면 전체'])}
 if(s.ally)o.push(['소환',`${s.ally.n}${s.ally.k==='dragon'?'마리':'명'}, 공격마다 ${Math.round(s.ally.dmg*100)}%`],['공격 간격',s.ally.every.toFixed(2)+'초']);
 if(s.st)o.push([STATUS[s.st[0]].n,s.st[1].toFixed(1)+'초']);if(s.leech)o.push(['피해 흡수',pc(s.leech)]);
 if(s.heal)o.push(['회복','최대 체력 '+pc(s.heal)]);if(s.barrier)o.push(['보호막','최대 체력 '+pc(s.barrier)]);
 for(const [k,v] of Object.entries(s.buff??{}))o.push([OPT(k).n,'+'+pc(v)]);if(s.t)o.push(['지속시간',s.t.toFixed(1)+'초']);
 o.push(['쿨타임',(s.cd*(1-D.cooldownReduction/100)).toFixed(1)+'초']);return o}
function skCell(id,mark='',tag='data-sk'){const q=SKILL[id],o=S.skill.own[id],a=awake(o?.lv??0);return`<button class="cell sk r${q.r} aw${a}${o?'':' no'}" style="--c:${rcol(q.r)}" ${tag}="${id}" aria-label="${RARITY[RARITIES[q.r]].n} ${q.n} ${o?'레벨 '+o.lv:'미보유'}"><img src="${skImg(id)}" alt="">${o?`<small>Lv.${o.lv}</small>`:''}${mark}</button>`}
const skView={rar:'',type:'',sort:'id'};let curSk=null,skRes=''; // skRes: 방금 한 자동 장착의 결과
function skillUI(){
 const J=skillJudge(),none=J.score([]),pts=Object.fromEntries(J.own.map(id=>[id,Math.round(J.score([id])-none)])),now=J.all(slotIds()),em=id=>pts[id]==null?'':`<em>${pts[id]}</em>`;
 $('skslots').innerHTML=S.skill.slots.map((id,i)=>{const on=S.skill.lock.includes(id);return id?`<div>${skCell(id,em(id))}<button class="lk" data-lock="${id}" aria-pressed="${on}" aria-label="${SKILL[id].n} 잠금">${on?'잠금됨':'잠금'}</button></div>`:`<div class="cell none">${i+1}</div>`}).join('');
 $('skmode').value=S.skill.mode;put($('sknow'),`${SKILL_AUTO.modes[S.skill.mode].n} 기준: 예상 DPS ${fmt(now.dps)} · 전투 효율 ${Math.round(now.score)}`);$('skauto').disabled=!J.own.length;$('skres').innerHTML=skRes;
 const l=SKILL_IDS.filter(id=>(skView.rar===''||SKILL[id].r===+skView.rar)&&(!skView.type||SKILL[id].type===skView.type));
 if(skView.sort==='eff')l.sort((a,b)=>(pts[b]??-1)-(pts[a]??-1));if(skView.sort==='lv')l.sort((a,b)=>lvOf(b)-lvOf(a)||SKILL[b].r-SKILL[a].r);
 $('sklist').innerHTML=l.map(id=>skCell(id,em(id)+(canMerge(id)?'<u>▲</u>':''))).join('');
 const own=Object.keys(S.skill.own),n=own.filter(id=>canMerge(id)).length;put($('skt'),`스킬 ${own.length}/${SKILL_IDS.length}`);
 put($('mergeall'),n?`모두 레벨업 (${n}종)`:'레벨업할 재료가 없어요');$('mergeall').disabled=!n;$('automerge').checked=S.skill.auto;put($('essence'),`스킬 정수 ${fmt(S.skill.essence)}`)}
function skillDetail(){
 const id=curSk,q=SKILL[id],o=S.skill.own[id],lv=o?.lv??1,nx=lv<SKILLCFG.max?skillLines(id,lv+1):null,M=MILESTONE[q.type],marks={...M,...Object.fromEntries(SKILLCFG.cd.map(([l,p])=>[l,['기본 쿨타임 총 '+p+'% 감소']]))};
 $('skb').innerHTML=`<div class="hd r${q.r}" style="--c:${rcol(q.r)}"><img class="skbig aw${awake(lv)}" src="${skImg(id)}" alt=""><div><strong style="color:${rcol(q.r)}">${RARITY[RARITIES[q.r]].n} · ${SKILL_TYPE[q.type]}</strong><h2 id="skbt">${q.n}</h2><small>${q.en} · ${o?'Lv.'+lv:'미보유'}${q.el?' · '+ELEMENT[q.el].n+' 속성':''}</small></div></div>
 <table class="cmp"><tr><th></th><th>Lv.${lv}</th><th>${nx?'Lv.'+(lv+1):''}</th></tr>${skillLines(id,lv).map(([n,v],i)=>`<tr><th>${n}</th><td>${v}</td><td>${nx?(nx[i][1]===v?'<span>같음</span>':`<span class="up">${nx[i][1]}</span>`):'최고 레벨'}</td></tr>`).join('')}</table>
 ${o?`<h3>합성</h3><p>보유 재료 ${o.mat}개${nx?` · 다음 레벨에 ${needMat(lv)}개 필요`:' · 더 얻으면 스킬 정수가 돼요'}</p><div class="act"><button data-m="1" ${canMerge(id)?'':'disabled'}>합성 (레벨 +1)</button><button data-m="all" ${canMerge(id)?'':'disabled'}>가능한 만큼 합성</button></div>
 <h3>장착할 칸</h3><div class="slots">${S.skill.slots.map((x,i)=>`<button class="cell ${x?'':'none'} ${x===id?'here':''}" style="--c:${x?rcol(SKILL[x].r):'#cbb39a'}" data-i="${i}" aria-label="${i+1}번 칸 ${x?SKILL[x].n:'비어 있음'}">${x?`<img src="${skImg(x)}" alt="">`:i+1}</button>`).join('')}</div>${S.skill.slots.includes(id)?'<div class="act"><button class="alt" data-off="1">장착 해제</button></div>':''}`:'<p>아직 없는 스킬이에요. 스킬 소환에서 얻을 수 있어요.</p>'}
 <h3>특수 성장</h3><ul class="ms">${Object.keys(marks).map(Number).sort((a,b)=>a-b).map(l=>`<li class="${o&&lv>=l?'on':''}"><b>Lv.${l}</b> ${marks[l][0]}</li>`).join('')}</ul>`}
function autoResult(p){const row=(n,a,b,f)=>`<tr><th>${n}</th><td>${f(a)}</td><td>${f(b)}</td><td>${f(a)===f(b)?'<span class="same">변화 없음</span>':`<span class="${b>a?'up':'dn'}">${b>a?'▲ +':'▼ -'}${f(Math.abs(b-a))}${a>0?` (${Math.round(Math.abs(b/a-1)*100)}%)`:''}</span>`}</td></tr>`,l=x=>x.map(id=>`<b style="color:${rcol(SKILL[id].r)}">${SKILL[id].n}</b>`).join(', ')||'없음';
 return p.in.length?`<h3>자동 장착 결과</h3><table class="cmp"><tr><th></th><td>전</td><td>후</td><td>변화</td></tr>${row('예상 DPS',p.before.dps,p.after.dps,fmt)}${row('전투 효율',p.before.score,p.after.score,x=>String(Math.round(x)))}</table><p>새로 장착: ${l(p.in)}</p><p>해제: ${l(p.out)}</p><p><small>새로 장착한 스킬은 쿨타임부터 시작해요.</small></p>`:'<p>이미 이 기준에서 가장 좋은 조합이에요.</p>'}
function openSkill(id){curSk=id;skillDetail();if(!$('sk').open)$('sk').showModal();$('sk').scrollTop=0}
/* 전투 화면 아래 6칸. 내용이 바뀔 때만 다시 그린다 */
let hotKey='';
function hotbar(){
 const key=S.skill.slots.map(id=>id+':'+lvOf(id)).join();
 if(key!==hotKey){hotKey=key;S.skill.slots.forEach((id,i)=>{const b=$('s'+i);b.className=id?`r${SKILL[id].r} aw${awake(lvOf(id))}`:'none';b.style.setProperty('--c',id?rcol(SKILL[id].r):'#6d3a77');b.innerHTML=id?`<img src="${skImg(id)}" alt=""><i></i><small>${lvOf(id)}</small><em></em>`:'<span>+</span>';b.setAttribute('aria-label',id?SKILL[id].n+' 레벨 '+lvOf(id):'빈 스킬 칸')})}
 S.skill.slots.forEach((id,i)=>{if(!id)return;const b=$('s'+i),c=Math.max(0,cds[id]||0);b.children[1].style.transform=`scaleY(${Math.min(1,c/skillInfo(id,lvOf(id)).cd)})`;put(b.children[3],c?String(Math.ceil(c)):'');b.classList.toggle('go',!!ready_(id))})}
function skillInit(){
 $('skills').innerHTML=S.skill.slots.map((_,i)=>`<button id="s${i}"></button>`).join('')+'<button id="auto"><span>자동</span></button>';
 S.skill.slots.forEach((_,i)=>$('s'+i).onclick=()=>{const id=S.skill.slots[i];if(!id){skillUI();$('skill').showModal()}else cast(i)});
 const o=(l,f)=>`<option value="">${f}</option>`+l.map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
 $('skrar').innerHTML=o(RARITIES.map((r,i)=>[i,RARITY[r].n]),'모든 등급');$('sktype').innerHTML=o(Object.entries(SKILL_TYPE),'모든 유형');
 for(const [id,k] of[['skrar','rar'],['sktype','type'],['sksort','sort']])$(id).onchange=e=>{skView[k]=e.target.value;skillUI()};
 $('skmode').innerHTML=Object.entries(SKILL_AUTO.modes).map(([k,m])=>`<option value="${k}">${m.n}</option>`).join('');
 $('skillbtn').onclick=()=>{skRes='';skillUI();$('skill').showModal()};$('skill').onclick=e=>{const b=e.target.closest('[data-sk],[data-lock]'),id=b?.dataset.lock;if(id){const l=S.skill.lock;S.skill.lock=l.includes(id)?l.filter(x=>x!==id):[...l,id];done()}else if(b)openSkill(b.dataset.sk)};
 const done=()=>{save();skillUI();if($('sk').open)skillDetail();ui()};
 $('skmode').onchange=e=>{S.skill.mode=e.target.value;skRes='';done()};
 $('skauto').onclick=()=>{const p=autoEquipSkills();skRes=autoResult(p);done();toast(p.in.length?`스킬 ${p.in.length}개를 바꿨어요`:'이미 가장 좋은 조합이에요');if(p.in.length)chime(2)};
 $('mergeall').onclick=()=>{const n=mergeAll();toast(`모두 ${n}레벨 올랐어요`);chime(2);done()};
 $('automerge').onchange=e=>{S.skill.auto=e.target.checked;if(S.skill.auto)mergeAll();done()};
 $('gosum').onclick=()=>{$('skill').close();openSummon('skill')};
 $('skb').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.m){const a=awake(lvOf(curSk)),n=merge(curSk,d.m==='all');if(awake(lvOf(curSk))>a){chime(5);toast(`${SKILL[curSk].n} ${['','1차 각성','2차 각성','최종 초월'][awake(lvOf(curSk))]}!`,SKILL[curSk].r)}else if(n)chime(1)}
  else if(d.i)setSlot(curSk,+d.i);else if(d.off)dropSlot(curSk);done()}}
