/* 장비 계산 엔진: 생성, 능력치, 강화, 재련, 저장 검증. 화면이나 게임 상태를 건드리지 않는다. */
const TEMPLATE={};
for(const slot in SLOTS)ITEMS[slot].forEach(([art,n,en,el,fx,hue],i)=>{const r=Math.floor(i/5),q=SLOTS[slot];
 const id=`${q.code}_${RARITY[RARITIES[r]].code}_${String(i%5+1).padStart(3,'0')}`;
 TEMPLATE[id]={id,slot,r,rarity:RARITIES[r],n,en,el,art:ICONS.start[q.art]+art,artNo:art,hue:hue??q.hue??0,
  fx:fx&&{id:fx[0],name:fx[1],on:fx[2],chance:fx[3],cd:fx[4],...fx[5]}}});
const BY={};for(const t of Object.values(TEMPLATE))((BY[t.slot]??={})[t.r]??=[]).push(t);
const T=i=>TEMPLATE[i.templateId], rar=i=>RARITY[T(i).rarity];
const OPT=k=>{const [n,group,weight,range,flat]=OPTION[k];return{n,group,weight,range,flat}};

const pick=(list,w,rnd=Math.random)=>{let q=rnd()*list.reduce((a,x)=>a+w(x),0);for(const x of list)if((q-=w(x))<0)return x;return list.findLast(x=>w(x)>0)};
/* luck: 유니크 이상 등급의 가중치 증가(%). 드롭 확률과는 별개다 */
const rollRarity=(grade,luck=0,rnd)=>pick([0,1,2,3,4,5],r=>GRADES[grade][r]*(r>2?1+luck/100:1),rnd);
const growth=l=>GEAR.levelGrowth**(l-1);
/* 옵션의 [최소, 최대]. 고정 수치 옵션은 아이템 레벨에 따라 커진다 */
function range(stat,r,level){const o=OPT(stat),q=r&&o.range[r-1];if(!q)return null;
 if(!o.flat)return q;const m=o.flat/100*growth(level);return[Math.ceil(q[0]*m),Math.ceil(q[1]*m)]}
function rollValue(stat,r,level,rnd=Math.random){const [a,b]=range(stat,r,level);if(rnd()<GEAR.perfect)return b;
 return Math.max(a,Math.floor((a+rnd()*(b-a))*100)/100)}
function rollOptions(slot,r,level,n,keep=[],rnd=Math.random){const out=[...keep];
 while(out.length<n){const list=POOL[slot].filter(k=>range(k,r,level)&&!out.some(o=>o.stat===k));if(!list.length)break;
  const stat=pick(list,k=>OPT(k).weight,rnd);out.push({stat,value:rollValue(stat,r,level,rnd)})}
 return out}
let seq=0;
const newId=()=>Date.now().toString(36)+(seq++).toString(36)+Math.random().toString(36).slice(2,8);
/* 모든 장비는 이 함수로만 만든다. src: {acquisitionSource, sourceMonsterId, sourceStage, summonBatchId} */
function makeItem({grade,level,luck=0,slot,rarity,src={}}){
 slot??=pick(Object.keys(SLOTS),()=>1);const r=rarity??rollRarity(grade,luck);level=Math.max(1,Math.floor(level));
 return{instanceId:newId(),templateId:pick(BY[slot][r],()=>1).id,itemLevel:level,enhancement:0,randomOptions:rollOptions(slot,r,level,RARITY[RARITIES[r]].opts),
  isLocked:false,isFavorite:false,isNew:true,acquiredAt:Date.now(),...src}}

function quality(o,i){const q=range(o.stat,T(i).r,i.itemLevel);if(!q)return{p:1,n:'',c:'#8b8b8b'};
 const p=q[1]>q[0]?Math.max(0,Math.min(1,(o.value-q[0])/(q[1]-q[0]))):1,g=GEAR.quality.find(x=>o.value>=q[1]?x[0]===1/0:p<x[0])??GEAR.quality[3];return{p,n:g[1],c:g[2],lo:q[0],hi:q[1]}}
function enhanceMult(e){const c=GEAR.enhance,i=Math.max(1,c.findIndex(x=>x[0]>=e)),[a,b]=[c[i-1],c[i]];return a[1]+(b[1]-a[1])*(e-a[0])/(b[0]-a[0])}
const baseValue=(i,e=i.enhancement)=>{const t=T(i),q=SLOTS[t.slot];return q.base[t.r]*(q.grow?growth(i.itemLevel):1)*enhanceMult(e)};
const MAXENH=GEAR.enhance.at(-1)[0];
const enhanceCost=i=>{const r=1+T(i).r*GEAR.enhanceGold.rarity,g=GEAR.enhanceGold,q=GEAR.enhanceStone,e=i.enhancement;
 return{gold:Math.ceil(g.base*g.level**(i.itemLevel-1)*g.step**e*r),stone:Math.ceil(q.base*q.step**e*r)}};
const refineCost=(i,mode,locks=0)=>{const m=GEAR.refineMode[mode]*GEAR.refineLock**locks*(1+T(i).r);
 return{gold:Math.ceil(GEAR.refineGold*GEAR.enhanceGold.level**(i.itemLevel-1)*m),stone:Math.ceil(GEAR.refineStone*m)}};
/* mode: all(잠그지 않은 옵션 전부), one(고른 옵션 하나), value(종류는 두고 수치만). 원래 장비는 바꾸지 않고 새 옵션 목록을 준다 */
function refine(i,mode,{locks=[],stat}={}){const t=T(i),o=i.randomOptions,held=x=>mode==='one'?x.stat!==stat:locks.includes(x.stat);
 if(mode==='value')return o.map(x=>held(x)||!range(x.stat,t.r,i.itemLevel)?x:{stat:x.stat,value:rollValue(x.stat,t.r,i.itemLevel)});
 const fresh=rollOptions(t.slot,t.r,i.itemLevel,o.length,o.filter(held)).slice(o.filter(held).length);
 return o.map(x=>held(x)?x:fresh.shift()??x)}
const sellPrice=i=>Math.floor(GEAR.sell*GEAR.sellLevel**(i.itemLevel-1)*(T(i).r+1));
function salvageStones(i){let n=0;for(let e=0;e<i.enhancement;e++)n+=enhanceCost({...i,enhancement:e}).stone;return rar(i).salvage+Math.floor(n*GEAR.refund)}

/* 공격 속성의 피해 증가: 같은 속성 옵션은 전부, 다른 속성 옵션은 일부만 반영한다 */
const ELEMS=['fire','cold','lightning','poison','holy','dark'];
function elementMult(s,el){const all=ELEMS.reduce((a,k)=>a+s[k+'Damage'],0),own=s[el+'Damage']??0;return 1+(el==='chaos'?all*.75:own+(all-own)*GEAR.offElement)/100}
/* 펫과 궁극기의 효과를 다 계산한 능력치에 마지막으로 한 번 얹는다. 공격력, 체력, 방어력, 공격속도는 곱하고 확률은 더한 뒤 상한을 지킨다 */
function amplify(d,z){const c=GEAR.cap,p=k=>1+(z[k]??0)/100,cap=(x,m)=>Math.max(0,Math.min(m,x));
 for(const [k,a] of[['attack','attackPercent'],['defense','defensePercent'],['maxHp','maxHpPercent'],['heal','healingPower'],['barrier','barrierPower']])d[k]*=p(a);
 d.attackSpeed=Math.min(d.baseSpeed*d.speedCap,d.attackSpeed*p('attackSpeed'));d.damageReduction=cap(100-(100-d.damageReduction)*(1-(z.damageReduction??0)/100),c.reduction);d.regen=d.regen*p('maxHpPercent')*p('healingPower')+d.maxHp*(z.hpRegen??0)/100*d.heal;
 for(const [k,m] of[['dodgeChance',c.dodgeChance],['blockChance',c.blockChance],['criticalChance',c.criticalChance],['cooldownReduction',c.cooldownReduction],['blockReduction',100],['armorPenetration',100]])if(z[k])d[k]=cap(d[k]+z[k],m);
 for(const k of['physCut','petGold','taken','healRate','barrierRate'])d[k]+=z[k]??0;if(z.hits)d.hits=z.hits;
 for(const k of['criticalDamage','skillDamage','lifeSteal','stunChance','statusResistance','elementResistance','damageReflect','bossDamageReduction','areaRange','killHeal','moveSpeed','dropRate','rarityLuck','expGain','bossDamage','fireDamage','darkDamage','lightningDamage'])if(z[k])d[k]+=z[k];
 if(z.fireDamage||z.darkDamage||z.lightningDamage)d.elementMult=elementMult(d,d.weapon);return d}
const NOTRAIT={mult:[1,1,1,1],dodge:0,stat:[],fx:[],perk:{extra:{},stunDamage:0,rage:0,nextHit:0,quickCast:[0,0],mana:{cap:0,take:0,regen:0},overheal:0,fireResist:0}};
/* 최종 능력치. hero: {attack,maxHp,regen,speed,crit,critDamage,level,skill: 장착 스킬의 초당 위력, trait: 출전 영웅(hero.js의 heroTrait). 배율은 캐릭터와 장비의 고정 수치를 합친 값에 곱한다}, items: 착용 장비, extra: 일시 효과 [{능력치:값}] */
function calc(hero,items,extra=[]){
 const s=Object.fromEntries([...Object.keys(OPTION),'rarityLuck'].map(k=>[k,0])),flat={attack:0,defense:0,maxHp:0},els={},fx=[];
 const add=o=>{for(const k in o)s[k]+=o[k]};
 let weapon='physical',shield=false;
 for(const i of items){const t=T(i),e=ELEMENT[t.el],b=baseValue(i),k=SLOTS[t.slot].stat;
  if(k==='skillDamage')s.skillDamage+=b;else flat[k]+=b;
  s[e.innate[0]]+=e.innate[1]*rar(i).innate;els[t.el]=(els[t.el]||0)+1;
  for(const o of i.randomOptions)s[o.stat]+=o.value;
  if(t.fx)fx.push(t.fx);if(t.slot==='weapon'){weapon=t.el;add(e.stats)}if(t.slot==='shield')shield=true}
 const sets=[];for(const el in els)for(const [n,o] of SETS)if(els[el]>=n){add(o);sets.push([el,n])}
 extra.forEach(add);const H=hero.trait??NOTRAIT,[mHp,mAtk,mDef,mSpd]=H.mult;H.stat.forEach(add);fx.push(...H.fx);
 const c=GEAR.cap,lv=1+(hero.level-1)*GEAR.levelBonus,pct=x=>1+x/100,cap=(x,m)=>Math.max(0,Math.min(m,x));
 const maxHp=(hero.maxHp*lv+flat.maxHp+s.maxHpFlat)*mHp*pct(s.maxHpPercent)*(hero.hpMult??1); // 왕의 심장은 마지막에 한 번
 const heal=pct(s.healingPower);
 const baseSpeed=hero.speed*mSpd;
 const d={...s,physCut:0,petGold:0,taken:0,healRate:0,barrierRate:0,hits:[],perk:H.perk,skillRate:hero.skill??0,superRate:hero.superRate??0,superMult:hero.superMult??1,double:hero.double??0,triple:hero.triple??0,attack:(hero.attack*lv+flat.attack+s.attackFlat)*mAtk*pct(s.attackPercent),defense:(GEAR.baseDefense*lv+flat.defense+s.defenseFlat)*mDef*pct(s.defensePercent),maxHp,
  regen:(hero.regen*lv*mHp+maxHp*s.hpRegen/100)*heal,heal,barrier:pct(s.barrierPower),
  baseSpeed,speedCap:hero.speed*c.attackSpeed/baseSpeed,attackSpeed:Math.min(hero.speed*c.attackSpeed,baseSpeed*pct(s.attackSpeed)),criticalChance:cap(hero.crit+s.criticalChance,c.criticalChance),criticalDamage:hero.critDamage+s.criticalDamage,
  dodgeChance:cap(H.dodge+s.dodgeChance,c.dodgeChance),blockChance:shield?cap(GEAR.shieldBlock+s.blockChance,c.blockChance):0,blockReduction:cap(GEAR.blockReduction+s.blockReduction,100),
  cooldownReduction:cap(s.cooldownReduction,c.cooldownReduction),lifeSteal:cap(s.lifeSteal,c.lifeSteal),armorPenetration:cap(s.armorPenetration,100),damageReduction:cap(s.damageReduction,c.reduction),
  elementMult:elementMult(s,weapon),weapon,shield,fx,sets,bonuses:items.map(i=>T(i).r)};
 for(const z of hero.amps??[])if(z)amplify(d,z);return d}
const defenseCut=(d,stage)=>d/(d+GEAR.defenseK*GEAR.defenseLevel**(stage-1));
/* 여러 감소가 곱으로 겹치고, 합쳐서 상한을 넘지 못한다 */
const totalCut=list=>Math.min(GEAR.cap.reduction/100,1-list.reduce((a,x)=>a*(1-Math.max(0,x)),1));
/* 영웅 발동 효과의 평균: 초당 피해(공격력 배율), 강화의 평균 %. 장비 고유 효과는 등급별 비중(fxBonus)으로 센다 */
const FX_WEIGHT={attackPercent:1,attackSpeed:.6,skillDamage:.4,criticalDamage:.2,extraHitChance:.5,fireDamage:.5,executeDamage:.3};
function heroFx(d){const o={dmg:0,buff:0};for(const f of d.fx)if(f.hero){const r={attack:d.attackSpeed,crit:d.attackSpeed*slashAvg(d)*d.criticalChance/100,skill:.6,tick:10,fatal:0,low:.05,dodge:d.dodgeChance/100}[f.on]??.5;if(!r)continue;const t=f.cd+100/r/f.chance;
  o.dmg+=(f.dmg??0)*(f.hits??1)*Math.min(f.n??1,2)/t;for(const k in f.buff)o.buff+=(FX_WEIGHT[k]??0)*f.buff[k]*Math.min(1,f.t/t)}return o}
/* 치명타와 극 치명타의 평균 배율, 기본 공격 한 번의 평균 타격 수 */
const critAvg=d=>1+d.criticalChance/100*Math.max(0,d.criticalDamage/100*(1+d.superRate*(d.superMult-1))-1),slashAvg=d=>1+2*d.triple+(1-d.triple)*d.double;
/* 초당 피해. b, n, e: 보스, 일반, 정예 피해 옵션을 얼마나 치는지 */
function offense(d,b=.4,n=.4,e=.15){const cr=critAvg(d),g=x=>1+x/100;
 const hit=d.attack*d.elementMult*cr*g(d.bossDamage*b+d.normalDamage*n+d.eliteDamage*e+d.executeDamage*.3+d.armorPenetration*.2);
 const P=d.perk,X=heroFx(d),more=Object.values(P.extra).reduce((a,x)=>a+x,0);
 return hit*g(P.rage*.3+X.buff+P.stunDamage*Math.min(1,d.attackSpeed*d.stunChance/100)*.5)*(X.dmg*g(d.skillDamage)+d.attackSpeed*g(d.basicDamage)*(slashAvg(d)*(more+1)+(d.extraHitChance*.6+d.comboChance*slashAvg(d)+d.areaRange*.2)/100)+d.skillRate*g(d.skillDamage)/(1-d.cooldownReduction/100)+d.hits.reduce((a,h)=>a+h.dmg*h.hits*Math.min(2,h.n)/h.cd+h.dot,0))}
/* 버티는 힘 */
function toughness(d,stage=1){const g=x=>1+x/100,cut=totalCut([defenseCut(d.defense,stage),d.damageReduction/100]);return d.maxHp/(1-cut)/(1-d.dodgeChance/100)/(1-d.blockChance*d.blockReduction/1e4)*g(d.perk.mana.take*.7+d.fx.reduce((a,f)=>a+(f.hero?(f.revive??0)*.5+(f.heal??0)+(f.barrier??0):0),0)+d.lifeSteal*3+d.hpRegen*5+(d.healRate+d.barrierRate)*5+d.physCut*.5+d.killHeal*2+d.healingPower*.1+d.barrierPower*.1+d.blockHeal+d.bossDamageReduction*.4+(d.statusResistance+d.elementResistance)*.1+d.damageReflect*.1)}
const fxBonus=d=>1+(d.fx.length&&d.bonuses.reduce((a,r)=>a+(GEAR.power[RARITIES[r]]||0),0));
/* 전투력: 초당 피해와 버티는 힘의 기하평균 */
function power(d,stage=1){const p=GEAR.power;
 return Math.sqrt(offense(d)*toughness(d,stage))*.3*fxBonus(d)*(1+p.growth*(d.goldGain+d.petGold+d.expGain+d.dropRate*2+d.materialGain+d.offlineReward+d.moveSpeed+d.bleedChance+d.burnChance+d.poisonChance+2*(d.freezeChance+d.stunChance))/100)}

/* 저장 데이터 검증. 못 읽는 장비만 버리고 나머지는 그대로 둔다 */
function okItem(i){
 if(!i||typeof i!=='object'||typeof i.instanceId!=='string'||!Object.hasOwn(TEMPLATE,i.templateId)||!Number.isInteger(i.itemLevel)||i.itemLevel<1||!Array.isArray(i.randomOptions))return null;
 const seen=new Set,t=T(i);
 return{...i,enhancement:Number.isInteger(i.enhancement)?Math.max(0,Math.min(MAXENH,i.enhancement)):0,isLocked:!!i.isLocked,isFavorite:!!i.isFavorite,isNew:!!i.isNew,
  randomOptions:i.randomOptions.filter(o=>o&&POOL[t.slot].includes(o.stat)&&Number.isFinite(o.value)&&o.value>=0&&!seen.has(o.stat)&&seen.add(o.stat)).slice(0,rar(i).opts).map(o=>({stat:o.stat,value:o.value}))}}
/* 예전 장비 {s:부위, r:0~4, p:스테이지}를 같은 등급 순서와 레벨의 새 장비로 바꾼다 */
const OLD_SLOT={sword:'weapon',helm:'helmet',shield:'shield',cape:'ring2'};
const newLevel=l=>1+Math.floor((l-1)*Math.log(GEAR.oldGrowth)/Math.log(GEAR.levelGrowth));
const fromOld=i=>i&&Object.hasOwn(OLD_SLOT,i.s)&&Number.isInteger(i.r)&&i.r>=0&&i.r<5&&Number.isInteger(i.p)&&i.p>0?makeItem({slot:OLD_SLOT[i.s],rarity:i.r,level:newLevel(i.p),src:{acquisitionSource:'legacy',sourceStage:i.p}}):null;

/* ---------- 설명 글 ---------- */
const pc=x=>+x.toFixed(2)+'%';
const statText=(k,v)=>OPT(k).flat?`${OPT(k).n} +${fmt(Math.round(v))}`:`${OPT(k).n} +${pc(v)}`;
const elText=k=>k==='physical'?'물리':ELEMENT[k].n;
function fxText(f){const o=[];
 if(f.dmg)o.push(`${f.n>1?`최대 ${f.n}명`:'적'}에게 ${f.hits?f.hits+'번 연속 ':''}공격력의 ${Math.round(f.dmg*100)}% ${elText(f.el??'physical')} 피해`);
 if(f.st)o.push(`${STATUS[f.st].n} 부여`);
 if(f.buff)o.push(`${f.t}초 동안 `+Object.entries(f.buff).map(([k,v])=>k==='rarityLuck'?`높은 등급 확률 +${v}%`:statText(k,v)).join(', '));
 if(f.heal)o.push(`최대 체력의 ${f.heal}% 회복`);if(f.barrier)o.push(`최대 체력의 ${f.barrier}% 보호막`);
 if(f.inv)o.push(`${f.inv}초 무적`);if(f.nul)o.push(`다음 피해 ${f.nul}번 무효`);
 if(f.cut)o.push(`스킬 대기시간 ${f.cut}초 감소`);if(f.reset)o.push('모든 스킬 대기시간 초기화');if(f.recast)o.push(`스킬이 ${Math.round(f.recast*100)}% 위력으로 한 번 더 발동`);
 if(f.revive)o.push(`죽지 않고 체력 ${f.revive}%로 되살아남`);
 return`${TRIGGER[f.on]} ${f.chance<100?f.chance+'% 확률로 ':''}${o.join(', ')} (재사용 ${f.cd}초)`}
