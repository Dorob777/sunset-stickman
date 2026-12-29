/* 가방: 게임 상태 S의 장비를 다루는 모든 처리. 착용 중인 장비도 S.items에 있고 S.gear[부위]가 그 instanceId를 가리킨다. */
const byId=id=>S.items.find(i=>i.instanceId===id);
const worn=()=>Object.values(S.gear).map(byId).filter(Boolean);
const isWorn=i=>S.gear[T(i).slot]===i.instanceId;
const bagItems=()=>S.items.filter(i=>!isWorn(i));
const bagSize=()=>GEAR.bag+S.bagUp*BAG_UP.size,bagCost=()=>Math.round(BAG_UP.gold*BAG_UP.raise**S.bagUp),room=()=>bagSize()-bagItems().length;
function growBag(){const c=bagCost();if(S.bagUp>=BAG_UP.max||S.gold<c)return false;S.gold-=c;S.bagUp++;if(save())return true;S.gold+=c;S.bagUp--;return false}
const canDump=i=>!isWorn(i)&&!i.isLocked&&!i.isFavorite;
const freshStats=()=>({summons:0,goldSpent:0,fusions:0,byRarity:{},byMonster:{}});
const heroBase=(trait=heroTrait(S.hero.on))=>({trait,attack:ups('atk')*adv('PowerStrikeLevel')*GEAR.heroScale,maxHp:ups('hp')*GEAR.heroScale,regen:ups('reg')*GEAR.heroScale,speed:ups('spd'),crit:ups('cri'),critDamage:ups('cd'),level:S.level,skill:skillRate(),...advStats(),amps:[petBonus(deck())]}); // 세게치기는 기본 공격력에만 곱한다
/* 골드가 들어오는 길은 여기 하나다. 경로별 누적: monster, clear(최초 클리어), dungeon(황금 광산), tap, offline, quest(퀘스트가 생기면 사용), sell */
const freshIncome=()=>({monster:0,tap:0,offline:0,quest:0,sell:0,clear:0,dungeon:0});
function earn(k,x){S.gold+=x;S.income[k]+=x}
/* 장비, 강화, 옵션, 버프가 바뀔 때만 부른다 */
let D=null,buffs=[];
function recalc(){const r=D?hp/D.maxHp:1;D=calc({...heroBase(),amps:[petBonus(deck(),false,petBuffs),ult?.amp]},worn(),buffs.map(b=>b.s));hp=D.maxHp*r}
const statsWith=i=>calc(heroBase(),[...worn().filter(x=>T(x).slot!==T(i).slot),i]);
const statsNow=()=>calc(heroBase(),worn());
const itemPower=i=>power(statsWith(i),S.stage);

const count=(o,k)=>o[k]=(o[k]||0)+1;
/* 획득 처리. 가방이 가득 차면 임시 보관함으로, 보관함도 넘치면 등급이 가장 낮은 장비부터 분해한다 */
function grant(i){
 count(S.stats.byRarity,T(i).rarity);if(i.sourceMonsterId)count(S.stats.byMonster,i.sourceMonsterId);
 if(S.trash[T(i).rarity]){S.stone+=salvageStones(i);return'trash'}
 if(room()>0){S.items.push(i);unseen++;return'bag'}
 S.box.push(i);
 if(S.box.length>GEAR.box){const w=S.box.reduce((a,b)=>T(b).r<T(a).r?b:a);S.box=S.box.filter(x=>x!==w);S.stone+=salvageStones(w)}
 return'box';
}
function dropFrom(e){
 const q=KIND[e.kind];if(Math.random()*100>=q.drop*(1+D.dropRate/100))return null;
 const i=makeItem({grade:q.grade,level:S.stage+q.level,luck:D.rarityLuck,src:{acquisitionSource:'monsterDrop',sourceMonsterId:e.k,sourceStage:S.stage}});
 showLoot(i,e.x,e.h*.5,grant(i));return i;
}
function reward1(source,grade,x,y){const i=makeItem({grade,level:S.stage,luck:D.rarityLuck,src:{acquisitionSource:source,sourceStage:S.stage}});showLoot(i,x,y,grant(i));return i}
function claimBox(){const n=Math.max(0,Math.min(room(),S.box.length));S.items.push(...S.box.splice(0,n));return n}

/* 소환: 확인, 차감, 생성, 저장을 한 번에 한다. 저장이 안 되면 전부 되돌린다. 연출은 저장이 끝난 뒤에 시작한다 */
let summonBusy=false;
function summon(n){
 const cost=SUMMON_COST(n,S.paid.gear);
 if(summonBusy)return{error:'소환이 진행 중이에요'};
 if(S.gold<cost)return{error:`골드가 부족해요. ${fmt(Math.ceil(cost-S.gold))} 골드가 더 필요해요`};
 if(room()<n)return{error:`가방 공간이 부족해요. ${n-room()}칸을 더 비워 주세요`};
 const old={gold:S.gold,items:S.items,stats:S.stats,paid:S.paid},batch=newId();
 const items=Array.from({length:n},()=>makeItem({grade:SUMMON.grade,level:S.level,src:{acquisitionSource:'goldSummon',sourceStage:S.stage,summonBatchId:batch}}));
 S.gold-=cost;S.items=[...S.items,...items];S.stats=structuredClone(S.stats);
 S.paid={...S.paid,gear:S.paid.gear+n};S.stats.summons+=n;S.stats.goldSpent+=cost;items.forEach(i=>count(S.stats.byRarity,T(i).rarity));
 if(!save()){Object.assign(S,old);return{error:'저장 공간에 문제가 있어 소환을 취소했어요. 골드는 그대로예요'}}
 summonBusy=true;return{items,cost};
}

/* 착용 장비를 바꾸는 유일한 입구(스킬은 applySlots가 부른다). 체력은 비율을 지키고(recalc), 측정해 둔 사냥 속도(S.hunt)는 새 공격력에 맞춰 고친다.
   사냥 시간 = 이동 시간 + 때리는 시간으로 보고 때리는 시간만 바꾸므로, 벗었다 입어도 원래 값으로 돌아온다 */
const regear=(change,dps)=>{rehunt(change,dps);dress()};
function rehunt(change,dps=()=>offense(statsNow())){const hit=()=>22*GEAR.heroScale*HARD.hp[stageInfo(S.safe).ch-1]*GROW.hp**(S.safe-1)*stageTune(S.safe)[0]/dps(),a=hit();
 change();recalc();const f=Math.min(1,a*S.hunt);S.hunt/=1-f+f*hit()/a}
function equip(i){regear(()=>{S.gear[T(i).slot]=i.instanceId;i.isNew=false})}
function unequip(i){if(room()<1)return false;regear(()=>delete S.gear[T(i).slot]);return true}
/* how: sell(골드) 또는 salvage(강화석). 착용, 잠금, 즐겨찾기 장비는 건너뛴다 */
function dump(list,how){const go=new Set(list.filter(canDump));let sum=0;for(const i of go)sum+=how==='sell'?sellPrice(i):salvageStones(i);
 S.items=S.items.filter(i=>!go.has(i));if(S.pend&&!byId(S.pend.id))S.pend=null;if(how==='sell')earn('sell',sum);else S.stone+=sum;return{n:go.size,sum}}
const pay=c=>{if(S.gold<c.gold||S.stone<c.stone)return false;S.gold-=c.gold;S.stone-=c.stone;return true};
function enhance(i){if(i.enhancement>=MAXENH||!pay(enhanceCost(i)))return false;const up=()=>i.enhancement++;isWorn(i)?regear(up):up();return true}
/* 재련 결과는 고르기 전까지 S.pend에 저장되어, 앱을 꺼도 사라지지 않는다 */
function refineRoll(i,mode,o={}){
 if(S.pend||!i.randomOptions.length||mode==='one'&&!i.randomOptions.some(x=>x.stat===o.stat)||mode!=='one'&&i.randomOptions.every(x=>o.locks?.includes(x.stat)))return false;
 if(!pay(refineCost(i,mode,mode==='one'?0:o.locks?.length||0)))return false;
 S.pend={id:i.instanceId,options:refine(i,mode,o)};return true}
function refinePick(take){const i=S.pend&&byId(S.pend.id);if(i&&take)i.randomOptions=S.pend.options;S.pend=null;if(i&&isWorn(i))recalc()}

const expNeed=l=>Math.ceil(GEAR.exp.base*GEAR.exp.growth**(l-1));
function gainExp(x){S.exp+=x;const l=S.level;while(S.exp>=expNeed(S.level)){S.exp-=expNeed(S.level);S.level++}if(S.level>l){recalc();return true}}
function chargeKeys(now=Date.now()){const m=DUNGEON.minutes*6e4;if(S.keyT>now)S.keyT=now;const n=Math.floor((now-S.keyT)/m);S.keys=Math.min(DUNGEON.keys,S.keys+n);S.keyT=S.keys>=DUNGEON.keys?now:S.keyT+n*m}

/* ---------- 저장 데이터의 장비 부분 ---------- */
let oldRate=null;
function loadGear(s,d,ok){
 for(const k of['stone','exp'])if(ok(d[k]))s[k]=d[k];
 if(ok(d.level))s.level=Math.max(1,Math.min(1e4,Math.floor(d.level)));
 if(ok(d.keys))s.keys=Math.min(DUNGEON.keys,Math.floor(d.keys));if(ok(d.keyT))s.keyT=d.keyT;
 s.sound=d.sound!==false;s.music=d.music!==false;s.gearLook=d.gearLook===true;s.go=d.go!==false;s.retry=d.retry!==false;if(SPEEDS.includes(d.speed))s.speed=d.speed;if(Object.hasOwn(GOALS,d.goal??''))s.goal=d.goal;if([0,1,2,3,4].includes(d.fuseTop))s.fuseTop=d.fuseTop;if(Number.isInteger(d.bagUp))s.bagUp=Math.max(0,Math.min(BAG_UP.max,d.bagUp));for(const r of RARITIES)if(d.trash?.[r]===true)s.trash[r]=true;
 for(const k in s.income)if(ok(d.income?.[k]))s.income[k]=d.income[k];if(ok(d.hunt))s.hunt=d.hunt;
 for(const k in s.paid)if(ok(d.paid?.[k]))s.paid[k]=Math.floor(d.paid[k]);
 for(const k of['summons','goldSpent','fusions'])if(ok(d.stats?.[k]))s.stats[k]=d.stats[k];
 for(const k of['byRarity','byMonster'])for(const [a,n] of Object.entries(d.stats?.[k]??{}))if(ok(n)&&(k==='byRarity'?a in RARITY:a in MOB))s.stats[k][a]=n;
 loadSkill(s,d,ok);loadHero(s,d,ok);loadDun(s,d,ok);loadPet(s,d,ok);loadUlt(s,d,ok);
 const ids=new Set,clean=l=>(Array.isArray(l)?l:[]).map(okItem).filter(i=>i&&!ids.has(i.instanceId)&&ids.add(i.instanceId));
 s.items=clean(d.items);s.box=clean(d.box);
 for(const k in SLOTS){const i=s.items.find(i=>i.instanceId===d.gear?.[k]);if(i&&T(i).slot===k)s.gear[k]=i.instanceId}
 const p=s.items.find(i=>i.instanceId===d.pend?.id),o=p&&okItem({...p,randomOptions:Array.isArray(d.pend.options)?d.pend.options:[]});
 if(o&&o.randomOptions.length===p.randomOptions.length)s.pend={id:p.instanceId,options:o.randomOptions};
 if(d.v===s.v){const at=x=>Number.isInteger(x)&&x>=1;s.best=ok(d.best)?Math.min(STAGES,Math.floor(d.best)):0;s.stage=Math.min(s.stage,s.best+1,STAGES);s.safe=at(d.safe)?Math.min(d.safe,Math.max(1,s.best)):1;
  if(at(d.wall?.at)&&d.wall.at===s.best+1&&ok(d.wall.n)&&d.wall.at<=STAGES)s.wall={at:d.wall.at,n:Math.floor(d.wall.n)};if(d.bal!==s.bal)s.hunt/=Math.sqrt(stageTune(s.safe)[0]);return} // 난이도가 바뀌기 전에 잰 사냥 속도는 어림으로 늦춘다. 접속하면 30초마다 다시 잰다
 if(!(d.gear||d.bag||d.lv||d.items))return; // 아래는 2,000 스테이지 이전 저장 데이터만
 s.stage=Math.min(STAGES,s.stage);s.best=s.stage-1;s.safe=Math.max(1,s.best);while(s.safe>1&&stageInfo(s.safe).boss)s.safe--;
 oldRate=4*1.25**(s.stage-1)*(ok(d.hunt)?d.hunt:2);s.hunt/=ok(d.hunt)?4:1; // 자리를 비운 마지막 보상은 예전 기준으로 준다. 예전 측정값은 4배속 실제 시간 기준
 if(Array.isArray(d.items)){try{localStorage.setItem(KEY+'-v1',JSON.stringify(d))}catch{}
  for(const i of[...s.items,...s.box])i.itemLevel=newLevel(i.itemLevel);s.exp=Math.min(1,s.exp/(110*s.level**1.6))*expNeed(s.level);return}
 try{localStorage.setItem(KEY+'-old',JSON.stringify(d))}catch{}
 s.level=s.stage;
 for(const k in OLD_SLOT){const i=d.gear?.[k]?.s===k&&fromOld(d.gear[k]);if(i){s.items.push(i);s.gear[T(i).slot]=i.instanceId}}
 for(const x of Array.isArray(d.bag)?d.bag:[]){const i=fromOld(x);if(i)s.items.push(i)}
}
