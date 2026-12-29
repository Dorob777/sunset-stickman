/* 던전: 하루 횟수, 도전, 소탕, 보상, 보스, 화면. 수치는 dungeon-data.js.
   S.dun={day: 한국 날짜 번호, loose: 확인 못 한 초기화 횟수, active: 진행 중인 도전, gold/equipment/hero/pet:{best: 최고 클리어 통합 스테이지, left, clears, sweeps, claims}}
   난이도별 최고 기록과 해금은 best 하나에서 계산한다(dunState). 스테이지는 저장하지 않는다 */
const dDiff=G=>Math.floor((G-1)/DUN.stagesPerDifficulty),dStage=G=>(G-1)%DUN.stagesPerDifficulty+1;
const dLevel=G=>Math.max(1,Math.min(DUN.equipmentMaxLevel,1+Math.round((G-1)*(DUN.equipmentMaxLevel-1)/(DUN.maxStagePerDungeon-1))));
const dName=G=>`${DUN_DIFF[dDiff(G)].n} Stage ${dStage(G).toLocaleString()}`;
const dScale=(k,G)=>{const d=dDiff(G),b=DUNGEONS[k].base;const [tH,tA,tD]=dungeonTune(G);return{hp:tH*b[0]*(1+DUN.dungeonHPGrowth)**(G-1)*DUN.difficultyHPMultipliers[d],atk:tA*b[1]*(1+DUN.dungeonATKGrowth)**(G-1)*DUN.difficultyATKMultipliers[d],def:tD*b[2]*(1+DUN.dungeonDEFGrowth)**(G-1)*DUN.difficultyDEFMultipliers[d]}};
const dGold=G=>Math.floor(DUN.goldDungeonBaseReward*(1+DUN.goldDungeonRewardGrowth)**(G-1)*DUN.goldDifficultyRewardMultipliers[dDiff(G)]);
const dShard=G=>DUN.heroDungeonBaseShardReward+Math.floor((G-1)/DUN.heroShardIncreaseInterval)*DUN.heroShardIncreaseAmount;
const dRates=G=>DUN.equipmentRates[dDiff(G)][Math.floor((dStage(G)-1)/(DUN.stagesPerDifficulty/4))];
const dTier=G=>{const l=DUN.heroPassiveSteps[dDiff(G)];return l[Math.floor((dStage(G)-1)*l.length/DUN.stagesPerDifficulty)]};
const dunState=k=>{const b=S.dun[k].best,N=DUN.stagesPerDifficulty;return{per:DUN_DIFF.map((_,d)=>Math.max(0,Math.min(N,b-d*N))),open:Math.min(DUN_DIFF.length-1,Math.floor(b/N)),next:b<DUN.maxStagePerDungeon?b+1:0}};

/* ---------- 한국 시간과 하루 횟수 ----------
   인터넷이 되면 게임을 내려받는 서버의 시간으로 맞춘다. 안 되면 기기 시간을 쓰되, 날짜를 앞으로 돌려 미리 받은 만큼은 진짜 날짜가 따라올 때까지 새로 받지 못한다 */
let clkOff=0,clkOk=false,clkGap=0;
const dNow=()=>Date.now()+clkOff,kstDay=t=>Math.floor((t+(DUN.resetUtcOffset-DUN.resetHour)*36e5)/864e5);
const freshDun=()=>({day:kstDay(Date.now()),loose:0,active:null,...Object.fromEntries(DUN_KEYS.map(k=>[k,{best:0,left:DUN.dailyAttemptsPerDungeon,clears:0,sweeps:0,claims:[]}]))});
async function syncClock(){clkOk=false;clkGap=Date.now()-performance.now();try{const a=Date.now(),r=await fetch('sw.js?t='+a,{method:'HEAD',cache:'no-store'}),t=Date.parse(r.headers.get('date'));if(r.ok&&t){const o=t-(a+Date.now())/2;clkOff=Math.abs(o)>12e4?o:0;clkOk=true}}catch{}dunDay()}
function dunDay(){
 if(Math.abs(Date.now()-performance.now()-clkGap)>6e4)return void syncClock(); // 켜 둔 사이 기기 시계가 바뀌었다(또는 잠들었다 깼다)
 const day=kstDay(dNow()),d=S.dun;if(clkOk){if(day<d.day-DUN.offlineResets)d.day=day+DUN.offlineResets;if(day>=d.day)d.loose=0}
 if(day<=d.day||!clkOk&&d.loose>=DUN.offlineResets)return;
 if(!clkOk)d.loose++;d.day=day;for(const k of DUN_KEYS)d[k].left=DUN.dailyAttemptsPerDungeon;save();if($('dun').open)dunUI()}
const untilReset=()=>{const s=Math.max(0,Math.ceil(((kstDay(dNow())+1)*864e5-(DUN.resetUtcOffset-DUN.resetHour)*36e5-dNow())/1e3));return[s/3600,s/60%60,s%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':')};

/* ---------- 보상: 지급, 횟수 차감, 기록 갱신을 한 번에 저장한다. 저장이 안 되면 전부 되돌린다 ---------- */
function dunPay(k,G,n,id,{day=S.dun.day,hero}={}){
 if(S.dun[k].claims.some(c=>c.id===id))return{error:'이미 받은 보상이에요'};
 const keys=['gold','stone','items','box','stats','income','hero','pet','dun'],old=Object.fromEntries(keys.map(x=>[x,S[x]])),see=unseen;
 S.items=[...S.items];S.box=[...S.box];for(const x of['stats','income','hero','dun'])S[x]=structuredClone(S[x]);
 const o=S.dun[k],out={k,G,n,gold:0,items:[],heroes:[],pets:[],boxed:0,trashed:0},clear=hero!==undefined;
 for(let i=0;i<n;i++){
  if(k==='gold'){const x=dGold(G);out.gold+=x;earn('dungeon',x)}
  else if(k==='equipment')for(let j=0;j<DUN.equipmentRewardCounts[dDiff(G)];j++){const q=dRates(G),it=makeItem({rarity:pick([0,1,2,3,4,5],r=>q[r]),level:dLevel(G),src:{acquisitionSource:'equipmentDungeon',sourceStage:G,summonBatchId:id}}),w=grant(it);out.items.push(it);if(w==='box')out.boxed++;if(w==='trash')out.trashed++}
  else if(k==='pet'){const q=dRates(G),l=Array.from({length:DUN.petDungeonRewardCounts[dDiff(G)]},()=>makePet(pick([0,1,2,3,4,5],r=>q[r]),'petDungeon'));S.pet={...S.pet,items:[...S.pet.items,...l]};out.pets.push(...l)}
  else{const h=hero||HERO_IDS[Math.floor(Math.random()*HERO_IDS.length)],p=dShard(G);(S.hero.own[h]??=structuredClone(NOHERO)).p+=p;out.heroes.push([h,p])}}
 if(day===S.dun.day&&(clear?DUN.consumeAttemptOnSuccess:DUN.consumeAttemptOnSweep))o.left=Math.max(0,o.left-n); // 자정 전에 시작한 도전은 어제 횟수를 쓴 것으로 친다
 if(clear){o.best=Math.max(o.best,G);o.clears++;S.dun.active=null}else o.sweeps+=n;
 o.claims=[...o.claims,{id,g:G,n,how:clear?'clear':'sweep',t:Math.floor(dNow())}].slice(-DUN.claimHistory);
 if(save())return out;Object.assign(S,old);unseen=see;return{error:'저장 공간에 문제가 있어 보상을 받지 못했어요. 도전 횟수는 그대로예요'}}
const canSweep=(k,n)=>!dungeon&&n>0&&S.dun[k].best>0&&S.dun[k].left>=n;
function sweep(k,n){dunDay();if(dungeon)return{error:'전투 중에는 소탕할 수 없어요'};if(!canSweep(k,n))return{error:'도전 횟수가 부족해요'};return dunPay(k,S.dun[k].best,n,newId())}

/* ---------- 도전 ---------- */
let dg=null; // 진행 중인 던전
function enterDun(k){
 dunDay();const G=dunState(k).next,q=DUNGEONS[k],o=S.dun[k];if(!G)return{error:'모든 스테이지를 클리어했어요'};if(dungeon||down>0)return{error:'지금은 들어갈 수 없어요'};
 if(o.left<1)return{error:'오늘 도전 횟수를 다 썼어요'};if(S.gold<DUN.dungeonEntryGoldCost)return{error:'골드가 부족해요'};
 const d=dDiff(G),id=newId(),old=S.dun.active;S.gold-=DUN.dungeonEntryGoldCost;S.dun.active={id,k,g:G,day:S.dun.day};
 if(!save()){S.gold+=DUN.dungeonEntryGoldCost;S.dun.active=old;return{error:'저장 공간에 문제가 있어 들어가지 못했어요'}}
 const back=killed;ultEnter();moveTo(S.stage);dungeon=true;run=.6;hp=D.maxHp;hst={};
 dg={k,G,d,id,day:S.dun.day,back,world:q.world[d],eq:dLevel(G),time:DUN[q.time],killed:0,total:q.waves?.[d][0]??0,scale:dScale(k,G),boss:null};
 if(k==='hero')dg.hero=HERO_IDS[Math.floor(Math.random()*HERO_IDS.length)];
 else if(k==='pet'){dg.pet=PET_IDS[Math.floor(Math.random()*PET_IDS.length)];petImg(dg.pet);dg.pick=petBoss(dg.pet)}else dg.pick=k==='gold'?q.boss[0]:pick(q.boss.filter(b=>b.d.includes(d)),()=>1);
 const h=dg.hero??dg.pick.hero;if(h)dg.look=dunLook(h,dg.pick); // 그림 만들기는 버튼을 누른 순간에 끝내 전투가 끊기지 않게 한다
 dunArt(k,d);note=q.n;noteT=1.6;return{ok:true}}
/* 던전을 끝내고 일반 사냥으로 돌아온다. 사냥하던 스테이지와 처치 수는 그대로다 */
function leaveDun(won){const o=dg;ultLeave(won);dg=null;dungeon=false;moveTo(S.stage);killed=o.back;down=0;hp=D.maxHp;hst={};barrier=0;allies=[];note='';noteT=0;return o}
function failDun(why){if(!dg)return;const o=leaveDun(),x=S.dun[o.k];S.dun.active=null;if(DUN.consumeAttemptOnFailure&&o.day===S.dun.day)x.left=Math.max(0,x.left-1);save();dunResult({fail:why,k:o.k,G:o.G})}
function clearDun(){const c=dg,r=dunPay(c.k,c.G,1,c.id,{day:c.day,hero:c.hero??''});leaveDun(true);if(r.error){S.dun.active=null;return dunResult({fail:r.error,k:c.k,G:c.G})}dunResult({...r,clear:true})}
function dunCheck(){if(dg.boss)return clearDun();run=.5}

/* ---------- 몬스터와 보스 ---------- */
const scaled=(k,kind,i,n)=>{const e=mob(k,kind,i,n,1),s=dg.scale;e.hp=e.max*=s.hp;e.atk*=s.atk;e.def*=s.def;e.el=dg.world.el??FOE.el[k];return e};
function spawnDun(){
 const q=DUNGEONS[dg.k],left=dg.total-dg.killed;
 if(left>0){const mix=q.waves[dg.d][1];foes=Array.from({length:Math.min(PACK,left)},(_,i)=>{const m=pick(q.mobs,()=>1);return scaled(m[0],pick(Object.keys(mix),k=>mix[k]),i,(dg.d?DUN_DIFF[dg.d].ko:'')+m[1])})}
 else{const h=dg.hero??dg.pick.hero,p=dg.pick,name=dg.hero?heroName(h):(dg.k==='gold'?DUN_DIFF[dg.d].ko:'')+(p.n??p[1]);
  const e=scaled(h?'orc':p.mob??p[0],'boss',0,name);if(h){const [sx,sy]=sizeOf(HERO[h]);e.h=122*sy;e.w=66*sx;e.el=dg.world.el;e.look=dg.look}if(dg.pet){e.pet=dg.pet;e.h=112+dg.d*10;e.w=e.h*.8;e.el=PETS[dg.pet].el==='physical'?null:PETS[dg.pet].el??dg.world.el}
  foes=[makeBoss(e,dg.hero?heroTrait(dg.hero,{lv:1,g:dTier(dg.G)}):null,p)];dg.boss=e;note=name;noteT=1.6}
 if(D.shield)barrier=Math.max(barrier,D.maxHp*GEAR.waveBarrier/100*D.barrier)}
/* 펫 보스: 그 펫의 기술 이름과 속성으로 싸운다. 공격형은 특수 공격이 잦고, 방어형은 보호막이 두껍고, 버프형은 상태이상을 건다 */
const petBoss=sp=>{const q=PETS[sp];return{n:'거대 '+q.n,mob:'orc',sp:q.sk,st:{fire:'burn',dark:'curse',lightning:'stun',wind:'slow',physical:'bleed'}[q.el]??(q.type==='def'?'slow':'curse'),wall:q.type==='def'?1.6:1,fast:q.type==='atk'?.8:1}};
/* 보스 e에 싸우는 방식을 붙인다. 영웅 보스는 플레이어와 같은 계산 엔진(calc)으로 그 종족의 능력치와 패시브를 받는다. 성장 상태는 S.hero와 관계없고, 초월 배율은 빼고 패시브만 쓴다 */
function makeBoss(e,trait,p){
 const q=DUN_BOSS[dg.d];if(trait)trait={...trait,mult:HERO_RACE[HERO[dg.hero].race].mult};
 e.b={q,trait,sp:p?.sp??(dg.hero?HERO_RACE[HERO[dg.hero].race].up[0][0].replace(/ (강화|증가)$/,'')+' 강타':'황금 지진'),st:p?.st??(dg.k==='gold'?'slow':'curse'),spT:q.every,fast:p?.fast??1,base:{attack:e.atk,maxHp:e.max,def:e.def},buffs:[],cd:{},rev:0,next:false};
 bossCalc(e);e.hp=e.max=e.b.s.maxHp;e.b.barrier=e.max*q.shield/100*(p?.wall??1);e.b.mana=e.max*e.b.s.perk.mana.cap/100;return e}
function bossCalc(e){const b=e.b,o=b.base;b.s=calc({attack:o.attack,maxHp:o.maxHp,regen:0,speed:1,crit:5,critDamage:150,level:1,trait:b.trait??undefined},[],b.buffs.map(x=>x.s));e.atk=b.s.attack;
 e.def=o.def*(b.trait?.mult[2]??1)*boost(b.s.defensePercent);b.dodge=Math.min(25,b.s.dodgeChance);b.cut=1-totalCut([b.q.cut/100,b.s.damageReduction/100])}
/* 보스가 맞는다: 회피 > 피해 감소 > 보호막 > 마나 실드. 체력에서 깎일 피해를 돌려준다 */
function bossGuard(e,d,dot){const b=e.b;
 if(!dot&&Math.random()*100<b.dodge){nums.push({x:e.x,y:e.h+18,t:.8,s:'회피',c:'#a8f0dc',z:14});b.next=true;bossFire(e,'dodge');return 0}
 d*=b.cut;const a=Math.min(b.barrier,d);b.barrier-=a;d-=a;const m=Math.min(b.mana,d*b.s.perk.mana.take/100);b.mana-=m;return d-m}
/* 체력이 줄어든 뒤: 부활(한 번), 낮은 체력, 두 번째 보호막 */
function bossAfter(e,dot){const b=e.b;
 if(e.hp<=0){const f=b.s.fx.find(f=>f.revive);if(f&&!b.rev){b.rev=1;e.hp=e.max*f.revive/100;bossSay(e,f.name);if(f.buff)bossBuff(e,f);return}return}
 if(b.q.again&&!b.again&&e.hp<e.max*b.q.again){b.again=true;b.barrier=Math.max(b.barrier,e.max*b.q.shield/100);bossSay(e,'보호막')}
 if(!dot){if(e.hp<e.max*.35)bossFire(e,'low');bossFire(e,'hurt')}}
const bossSay=(e,s)=>nums.length<45&&nums.push({x:e.x-10,y:e.h+30,t:1.3,s,c:'#ffb0a0',z:15});
const bossHeal=(e,x)=>{const b=e.b,n=e.hp+x*b.s.heal*(e.st.curse?.5:1),o=b.s.perk.overheal;e.hp=Math.min(e.max,n);if(o&&n>e.max)b.barrier=Math.max(b.barrier,Math.min(e.max*o/100,b.barrier+n-e.max))};
function bossBuff(e,f){const b=e.b;b.buffs=b.buffs.filter(x=>x.id!==f.id);b.buffs.push({id:f.id,s:f.buff,t:f.t});bossCalc(e)}
/* 종족의 발동 효과. 피해는 플레이어 체력에 맞춰 줄이고, 추가 피해가 다시 효과를 부르지 않는다 */
function bossFire(e,on){const b=e.b;if(b.busy)return;b.busy=true;for(const f of b.s.fx)if(f.on===on&&!(b.cd[f.id]>0)&&Math.random()*100<f.chance){b.cd[f.id]=f.cd;bossSay(e,f.name);
 if(f.buff)bossBuff(e,f);if(f.heal)bossHeal(e,e.max*f.heal/100*.6);if(f.barrier)b.barrier=Math.min(e.max*.5,b.barrier+e.max*f.barrier/100);
 if(f.dmg)takeHit(e.atk*Math.min(1.8,f.dmg*(f.hits??1)*.3),e);if(f.st)foeInflict(f.st)}b.busy=false}
/* 플레이어에게 거는 상태이상. 기절은 짧게 */
function foeInflict(k,p=100,a=dg?.boss?.b?.base.attack??0){if(inv>0||Math.random()*100>=p*(1-Math.min(100,D.statusResistance)/100))return;hst[k]={t:k==='stun'?.8:FOE.inflictTime,d:STATUS[k].dps?a*FOE.inflictDps*(k==='burn'?1-D.perk.fireResist/100:1):0}}
function bossAttack(e,mult=1){const b=e.b,s=b.s,P=s.perk,crit=Math.random()*100<s.criticalChance;
 let m=mult*(crit?s.criticalDamage/100:1)*boost(P.rage*(1-e.hp/e.max))*boost(s.basicDamage)*(b.next?boost(P.nextHit):1)+Object.values(P.extra).reduce((a,x)=>a+x,0);if(Math.random()*100<s.extraHitChance)m+=.6;b.next=false;
 const h0=hp;takeHit(e.atk*m,e);if(hp<h0){if(s.lifeSteal)bossHeal(e,e.max*Math.min(.5,(h0-hp)/D.maxHp)*s.lifeSteal/100);if(s.stunChance&&Math.random()*100<s.stunChance)foeInflict('stun')}
 bossFire(e,'attack');if(crit)bossFire(e,'crit')}
function bossTick(e,dt){const b=e.b;for(const k in b.cd)b.cd[k]-=dt;if(b.buffs.length){b.buffs.forEach(x=>x.t-=dt);if(b.buffs.some(x=>x.t<=0)){b.buffs=b.buffs.filter(x=>x.t>0);bossCalc(e)}}
 const m=b.s.perk.mana;if(m.cap)b.mana=Math.min(e.max*m.cap/100,b.mana+e.max*m.cap*m.regen/1e4*dt);bossFire(e,'tick');
 if(!b.q.every||e.walk)return;const t=b.spT;b.spT-=dt;if(t>1&&b.spT<=1)bossSay(e,b.sp+'!'); // 1초 전에 예고한다
 if(b.spT<=0){b.spT=b.q.every*b.fast*(1-Math.min(.2,b.s.perk.quickCast[0]*b.s.perk.quickCast[1]/1e3));e.sw=.35;shake=.3;addVfx(['nova',DUN_DIFF[dg.d].c],[{x:HX,h:70,k:'orc'}],1.2);
  takeHit(e.atk*b.q.mult*boost(b.s.skillDamage),e);foeInflict(b.st,70);bossFire(e,'skill')}}

/* ---------- 그림 ---------- */
const dunImgs={},dunArtURL=(k,d)=>`dungeons/dungeon_${k}_${DUN_DIFF[d].id}.png`;
/* 배경 그림. 아직 없거나 못 받았으면 world의 색과 물체로 그린 임시 배경이 나온다 */
function dunArt(k,d){const u=dunArtURL(k,d);if(!dunImgs[u]){const i=dunImgs[u]=new Image();i.onload=()=>{i.ok=true;if($('dun').open)dunUI()};i.src=u}return dunImgs[u].ok?dunImgs[u]:null}
/* 세 겹을 서로 다른 빠르기로 민다. [그림 y, 높이, 화면 높이, 바닥 위치, 빠르기] */
function dunLayers(x,img,w,gy,u,off){for(const [y,h,zh,dy,sp] of[[0,320,gy+2,0,.08],[320,256,178*u,3*u,.3],[576,192,118*u,9*u,.6]]){const k=zh/h,tw=1024*k,t=((off*sp*u)%tw+tw)%tw;for(let X=-t;X<w;X+=tw)x.drawImage(img,0,y+1,1024,h-2,X,gy+dy-zh,tw+.5,zh);
 if(y===320){const q=x.createLinearGradient(0,gy-zh,0,gy);q.addColorStop(0,dgHaze(img)+'00');q.addColorStop(1,dgHaze(img)+'66');x.fillStyle=q;x.fillRect(0,gy-zh,w,zh)}}
 x.fillStyle='#140a1830';x.fillRect(-9,0,w+18,gy)} // 인물이 묻히지 않게 배경을 눌러 준다
const dgHaze=i=>/hell/.test(i.src)?'#5a1410':/nightmare/.test(i.src)?'#2a1a4a':'#4a3420';
const dunPics={};
function dunPic(k,d){const i=dunArt(k,d);if(!i)return'';return dunPics[k+d]??=(()=>{const c=document.createElement('canvas');c.width=720;c.height=200;dunLayers(c.getContext('2d'),i,720,196,1.05,260);return c.toDataURL('image/jpeg',.85)})()}
/* 영웅 모습의 보스: 플레이어 영웅과 같은 방법으로 자세마다 한 장씩 만든다 */
function dunLook(id,p){const by={};for(const s of['weapon','armor'])if(p?.[s])by[s]={templateId:p[s],enhancement:0};return{id,pose:Object.fromEntries(['idle','run','slash'].map(n=>[n,makePose(HERO[id],n,by)]))}}
function drawLook(e){const n=e.sw>0?'slash':e.walk?'run':'idle',[sx,sy]=sizeOf(HERO[e.look.id]),q=clock*8,z=1.35;g.scale(-sx*z,sy*z);if(n==='run'){g.translate(0,-3*Math.abs(Math.sin(q)));g.rotate(.04*Math.sin(q))}else if(n==='idle')g.scale(1,1+.012*Math.sin(clock*3));sprite(n,n==='idle'?HEROK:SMALL,e.hit>0,e.look.pose[n])}

/* ---------- 화면 ---------- */
let dunK='gold',dunD=0,dunAt=0; // dunAt: 결과 창이 뜬 시각. 빠르게 두 번 눌러 다음 버튼까지 눌리지 않게 한다
const dgBoss=()=>dg&&foes.find(e=>e.b);
function dunHud(){const e=dgBoss(),t=`남은 시간 ${Math.max(0,Math.ceil(dg.time))}초`;return e?`${e.name} · ${t}`:dg.total?`몬스터 ${dg.killed} / ${dg.total} · ${t}`:t}
function rewardText(k,G,n=1){return k==='gold'?`${fmt(dGold(G)*n)} 골드`:k==='equipment'?`장비 ${DUN.equipmentRewardCounts[dDiff(G)]*n}개 (Lv.${dLevel(G)})`:k==='pet'?`펫 ${DUN.petDungeonRewardCounts[dDiff(G)]*n}마리`:`영웅 조각 ${dShard(G)*n}개`}
function dunBtns(k){const o=S.dun[k],q=dunState(k),off=n=>canSweep(k,n)?'':'disabled';return`<div class="act"><button data-go="${k}" ${q.next&&o.left&&!dungeon?'':'disabled'}>${q.next?`${dName(q.next)} 도전`:'모든 스테이지 클리어'}</button></div><div class="act"><button class="alt" data-sw="1" data-k="${k}" ${off(1)}>1회 소탕</button><button class="alt" data-sw="5" data-k="${k}" ${off(5)}>5회 소탕</button><button class="alt" data-sw="all" data-k="${k}" ${off(o.left)}>전체 ${o.left}회 소탕</button></div>`}
function dunUI(){
 $('dunl').innerHTML=DUN_KEYS.map(k=>{const q=DUNGEONS[k],o=S.dun[k],s=dunState(k),d=dDiff(s.next||o.best);return`<div class="dc" style="--c:${DUN_DIFF[d].c}"><button class="dp" data-k="${k}" data-see="1" style="background-image:url(${dunPic(k,d)})"><b>${q.n}</b><small>${q.en} · 자세히</small></button>
 <p>최고 <b>${o.best?dName(o.best):'없음'}</b><span>오늘 ${o.left}/${DUN.dailyAttemptsPerDungeon}회</span></p><div class="ga"><i style="width:${o.best/DUN.maxStagePerDungeon*100}%;background:var(--c)"></i></div><small>전체 진행 ${o.best.toLocaleString()} / ${DUN.maxStagePerDungeon.toLocaleString()} (${pc(o.best/DUN.maxStagePerDungeon*100)})</small>
 <p><small>${o.best?`소탕 보상(1회): ${rewardText(k,o.best)}`:'소탕은 Stage 1을 클리어하면 열려요'}</small></p>${s.next?`<p><small>다음 보상: ${rewardText(k,s.next)}</small></p>`:''}${dunBtns(k)}</div>`}).join('');dunTime();
 $('keydun').innerHTML=`강화석 던전 (열쇠 ${S.keys}/${DUNGEON.keys})<small>강화석 ${DUNGEON.stones}개와 장비 ${DUNGEON.count}개</small>`;if($('dund').open)dunDetail()}
const dunTime=()=>{for(const id of['duntime','dundt'])if($(id))put($(id),`다음 초기화까지 ${untilReset()} (한국 시간 0시)`)};
function dunDetail(){const k=dunK,d=dunD,q=DUNGEONS[k],o=S.dun[k],s=dunState(k),N=DUN.stagesPerDifficulty,lock=d>s.open,G=lock||s.per[d]>=N?d*N+(lock?1:N):o.best+1,x=dScale(k,G),b=DUN_BOSS[d];
 put($('dundn'),q.n);$('dundb').innerHTML=`<div class="act">${DUN_DIFF.map((t,i)=>`<button data-d="${i}" class="dt" aria-pressed="${i===d}" style="--c:${t.c}">${i>s.open?'🔒 ':''}${t.n}</button>`).join('')}</div>
 <div class="dp big" style="--c:${DUN_DIFF[d].c};background-image:url(${dunPic(k,d)})"><b>${DUN_DIFF[d].n}</b><small>${s.per[d].toLocaleString()} / ${N.toLocaleString()} 클리어</small></div><div class="ga"><i style="width:${s.per[d]/N*100}%;background:${DUN_DIFF[d].c}"></i></div>
 ${lock?`<p>🔒 ${DUN_DIFF[d-1].n} Stage ${N.toLocaleString()}을 클리어하면 열려요.</p>`:''}
 <h3>몬스터 (Stage ${dStage(G).toLocaleString()})</h3><p><small>${k==='gold'?`${q.mobs.map(m=>m[1]).join(', ')} ${q.waves[d][0]}마리(${Object.keys(q.waves[d][1]).map(m=>KIND[m].n).join('·')})와 보스 ${DUN_DIFF[d].ko}황금 골렘`:k==='equipment'?`보스 1명: ${q.boss.filter(b=>b.d.includes(d)).map(b=>b.n).join(', ')}`:k==='pet'?`보스 1마리: 펫 30종 중 하나가 거대해져서 같은 확률로 나와요. 공격형은 특수 공격이 잦고, 방어형은 보호막이 두꺼워요`:`영웅 24명 중 한 명이 같은 확률로 나와요. 종족 기본 패시브${dTier(G)?`와 초월 패시브 ${Array.from({length:dTier(G)},(_,i)=>tierName(i+1)).join('·')}`:''}`}. 제한 시간 ${DUN[q.time]}초(게임 시간).<br>몬스터 배율: 체력 x${fmt(x.hp/q.base[0])}, 공격력 x${fmt(x.atk/q.base[1])}, 방어력 x${fmt(x.def/q.base[2])}${b.every?`<br>보스: ${b.every}초마다 특수 공격, 받는 피해 -${b.cut}%, 보호막 ${b.shield}%${b.again?'(체력 절반에서 한 번 더)':''}, 상태이상 저항 ${b.res}%`:''}</small></p>
 <h3>보상 (Stage ${dStage(G).toLocaleString()})</h3><p>${rewardText(k,G)}</p>${k==='equipment'||k==='pet'?`<table class="cmp dr"><tr><th>Stage</th>${RARITIES.map(r=>`<td style="color:${RARITY[r].color}">${RARITY[r].n}</td>`).join('')}</tr>${DUN.equipmentRates[d].map((l,i)=>`<tr class="${i===Math.floor((dStage(G)-1)/250)?'here':''}"><th>${i*250+1}~</th>${l.map(v=>`<td>${v}%</td>`).join('')}</tr>`).join('')}</table>`:k==='hero'?'<p><small>직접 이기면 그 보스의 조각을, 소탕하면 무작위 영웅의 조각을 받아요.</small></p>':''}
 <h3>도전과 소탕</h3><p><small>오늘 남은 횟수 ${o.left}/${DUN.dailyAttemptsPerDungeon} (세 난이도가 함께 써요) · 소탕 대상: ${o.best?dName(o.best)+' (최고 클리어)':'없음'}</small></p>${dunBtns(k)}<p><small id="dundt"></small></p>`;dunTime()}
/* 결과 창: 클리어, 실패, 소탕 */
function dunResult(r){const o=S.dun[r.k],s=dunState(r.k),unlock=r.clear&&dStage(r.G)===DUN.stagesPerDifficulty,E=$('dunres'),sumH={};for(const [h,p] of r.heroes??[])sumH[h]=(sumH[h]??0)+p;E.className='sheet'+(r.fail?' bad':unlock?' unlock':'');E.style.setProperty('--c',DUN_DIFF[Math.min(2,dDiff(r.G)+(unlock?1:0))].c);
 $('dunrb').innerHTML=`<h2 id="dunrt">${r.fail?'DUNGEON FAILED':r.clear?'DUNGEON CLEAR':'소탕 완료'}</h2><p>${DUNGEONS[r.k].n} · ${dName(r.G)}${r.clear||r.fail?'':` · ${r.n}회`}</p>${unlock?`<div class="ub"><i></i><b>${r.G<DUN.maxStagePerDungeon?DUN_DIFF[dDiff(r.G)+1].n+' 해금!':'던전 완전 정복!'}</b></div>`:''}
 ${r.fail?`<p><b>${r.fail}</b></p><p>도전 횟수는 줄지 않았어요.</p>`:`${r.gold?`<p class="big">+${fmt(r.gold)} 골드</p>`:''}${r.items.length?`<div class="rg">${r.items.map(i=>byId(i.instanceId)||S.box.includes(i)?cell(i):`<div class="cell none">분해</div>`).join('')}</div>`:''}${Object.keys(sumH).length?`<div class="rg">${Object.entries(sumH).map(([h,p])=>heroCell({hero:h,r:2,how:'조각 +'+p})).join('')}</div>`:''}${r.pets?.length?`<div class="rg">${petStacks(r.pets).sort((a,b)=>b.p.r-a.p.r).map(({p,n})=>petCell(p,'',n)).join('')}</div>`:''}${r.boxed?`<p><small>가방이 가득 차 ${r.boxed}개는 임시 보관함에 넣었어요.</small></p>`:''}`}
 <p><small>최고 클리어: ${o.best?dName(o.best):'없음'} · 오늘 남은 횟수 ${o.left}/${DUN.dailyAttemptsPerDungeon}</small></p><div class="act">${r.fail||r.clear?`<button data-go="${r.k}" ${s.next&&o.left?'':'disabled'}>${r.fail?'재도전':s.next?'다음 스테이지 도전':'최종 스테이지 완료'}</button>`:''}<button class="alt" data-list="1">던전 목록</button></div>`;
 dunAt=performance.now();$('dun').close();$('dund').close();if(!E.open)E.showModal();if(!r.fail)chime(unlock?5:r.items.some(i=>T(i).r>3)||r.pets.some(p=>p.r>3)?4:2);ui()}
function openDun(){dunDay();dunUI();if(!$('dun').open)$('dun').showModal()}
function dunInit(){
 const act=e=>{const b=e.target.closest('button');if(!b||b.disabled||performance.now()-dunAt<400)return;const x=b.dataset;
  if(x.go){const r=enterDun(x.go);if(r.error)return toast(r.error);for(const i of['dun','dund','dunres'])$(i).close();ui()}
  else if(x.sw){const r=sweep(x.k,x.sw==='all'?S.dun[x.k].left:+x.sw);if(r.error)return toast(r.error);dunResult(r)}
  else if(x.see){dunK=x.k;dunD=dDiff(dunState(x.k).next||DUN.maxStagePerDungeon);dunDetail();$('dund').showModal();$('dund').scrollTop=0}
  else if(x.d){dunD=+x.d;dunDetail()}else if(x.list){$('dunres').close();openDun()}else if(x.id)openItem(byId(x.id)??S.box.find(i=>i.instanceId===x.id));else if(x.h)openHeroInfo(x.h);else if(x.pet)openPet(petById(x.pet))};
 for(const i of['dun','dund','dunres'])$(i).addEventListener('click',act);
 $('dunbtn').onclick=openDun;$('dunexit').onclick=()=>dg?failDun('도전을 그만뒀어요'):0;
 $('keydun').onclick=()=>{if(!enterDungeon())return toast(frontier()<DUNGEON.at?`강화석 던전은 ${stageName(DUNGEON.at)}부터 열려요`:S.keys<1?`열쇠가 없어요. ${DUNGEON.minutes}분마다 하나씩 생겨요`:'지금은 들어갈 수 없어요');$('dun').close();ui()};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncClock()});syncClock()}
/* 저장 검증. 앱이 꺼져 끝내지 못한 도전은 실패로 치고 횟수는 그대로 둔다 */
function loadDun(s,d,ok){const x=d.dun;if(!x||typeof x!=='object')return;if(Number.isInteger(x.day)&&x.day>0)s.dun.day=x.day;if(ok(x.loose))s.dun.loose=Math.floor(x.loose);
 for(const k of DUN_KEYS){const a=x[k],o=s.dun[k];if(!a)continue;if(ok(a.best))o.best=Math.min(DUN.maxStagePerDungeon,Math.floor(a.best));if(ok(a.left))o.left=Math.min(DUN.dailyAttemptsPerDungeon,Math.floor(a.left));
  for(const n of['clears','sweeps'])if(ok(a[n]))o[n]=Math.floor(a[n]);if(Array.isArray(a.claims))o.claims=a.claims.filter(c=>typeof c?.id==='string').slice(-DUN.claimHistory)}}
