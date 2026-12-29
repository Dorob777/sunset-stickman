/* 영웅: 보유, 성장, 초월, 소환, 전투 패시브, 화면. S.hero={on:출전 영웅, own:{HeroID:{lv,g(초월 등급 0~5),p(조각),open}}, pulls}. 수치는 hero-data.js */
const freshHero=()=>({on:HERO_CFG.first,own:{[HERO_CFG.first]:{lv:1,g:0,p:0,open:true}},pulls:0});
const NOHERO={lv:1,g:0,p:0,open:false},heroOf=(id,h=S.hero)=>h.own[id]??NOHERO;
const heroNeed=lv=>lv>=HERO_CFG.max?1/0:HERO_CFG.need.find(x=>lv<=x[0])[1];
const transNeed=o=>o.lv<HERO_CFG.max?1/0:HERO_CFG.trans[o.g]??1/0;
const heroName=id=>`${HERO[id].n} (${HERO_RACE[HERO[id].race].n} ${HERO[id].sexN})`;
/* 종족 배율 x 레벨 성장 x 초월(체력, 공격력, 방어력만), 그리고 지금까지 연 패시브를 모은 것. calc()가 받는다.
   발동 효과의 대기시간 이름표는 종족마다 하나(부활은 모든 종족이 함께)라서, 영웅을 바꿔도 다시 쓸 수 없다 */
function heroTrait(id,o=heroOf(id)){
 const q=HERO_RACE[HERO[id].race],P={extra:{},stunDamage:0,rage:0,nextHit:0,quickCast:[0,0],mana:{cap:0,take:0,regen:0},overheal:0,fireResist:0},stat=[],fx=[];
 const sum=(a,b)=>{for(const k in b)if(typeof b[k]==='object')sum(a[k]??={},b[k]);else a[k]=(a[k]??0)+b[k]};
 [q.base,...q.up.slice(0,o.g)].forEach(([n,e],i)=>{if(e.stat)stat.push(e.stat);if(e.perk)sum(P,e.perk);if(e.fx)fx.push({hero:true,id:e.fx.on==='fatal'?'H_fatal':`H_${HERO[id].race}_${i}`,name:n,...structuredClone(e.fx)});if(e.mod)sum(fx[0],e.mod)});
 if(q.tier)for(let i=0;i<o.g;i++)sum(P,q.tier);
 return{mult:q.mult.map((m,i)=>m*(1+q.grow[i]/100*(o.lv-1))*(i<3?HERO_CFG.tiers[o.g]:1)),dodge:q.dodge,stat,perk:P,fx}}
const heroStats=(id,o)=>calc(heroBase(heroTrait(id,o)),worn());

/* ---------- 해금, 레벨업, 초월, 출전: 복사본을 고친 뒤 저장까지 되어야 끝난다. 저장이 안 되면 전부 되돌린다 ---------- */
function heroDo(id,f){
 const old=S.hero,hunt=S.hunt,h=structuredClone(old),live=()=>old.on===id||h.on!==old.on;if(!f(h,h.own[id]))return{error:'조건이 아직 맞지 않아요'};
 const put=x=>live()?regear(()=>S.hero=x,huntDps):S.hero=x;put(h);
 if(save())return{ok:true};put(old);S.hunt=hunt;return{error:'저장 공간에 문제가 있어 취소했어요. 조각은 그대로예요'}}
const canOpen=o=>!o.open&&o.p>=HERO_CFG.unlock,canLevel=o=>o.open&&o.p>=heroNeed(o.lv),canTrans=o=>o.open&&o.p>=transNeed(o);
const openHero=id=>heroDo(id,(h,o)=>{if(!o||!canOpen(o))return false;o.p-=HERO_CFG.unlock;return o.open=true});
const levelHero=(id,all)=>heroDo(id,(h,o)=>{let n=0;while(o&&canLevel(o)&&(all||!n)){o.p-=heroNeed(o.lv);o.lv++;n++}return n});
const transHero=id=>heroDo(id,(h,o)=>{if(!o||!canTrans(o))return false;o.p-=transNeed(o);return++o.g});
/* 출전. 체력 비율은 recalc가 지키고, 스킬과 부활의 대기시간은 그대로 둔다. 앞 영웅이 남긴 효과는 지우고, 새 영웅의 발동 효과와 마나 실드는 처음부터 채운다 */
function setHero(id){
 if(id===S.hero.on)return{error:'이미 출전 중이에요'};if(ult)return{error:'궁극기를 쓰는 동안에는 영웅을 바꿀 수 없어요'};const keep=buffs;
 const r=heroDo(id,(h,o)=>{if(!o?.open)return false;h.on=id;buffs=buffs.filter(b=>!b.id.startsWith('H_'));return true});
 if(r.error){buffs=keep;recalc();return r}
 barrier=mana=0;nextHit=false;for(const f of D.fx)if(f.hero&&f.on!=='fatal')fxcd[f.id]=Math.max(fxcd[f.id]||0,f.cd);voice('skill');return r}

/* ---------- 소환 ---------- */
function rollHero(rnd=Math.random){const i=HERO_CFG.summon.indexOf(pick(HERO_CFG.summon,x=>x[0],rnd));return{hero:HERO_IDS[Math.floor(rnd()*HERO_IDS.length)],p:HERO_CFG.summon[i][1],r:i===4?5:i}}
function addHero(h,x){const o=h.own[x.hero]??=structuredClone(NOHERO);if(x.p){o.p+=x.p;x.how='조각 +'+x.p}else if(o.open){o.p+=HERO_CFG.unlock;x.how='조각 +'+HERO_CFG.unlock}else{o.open=true;x.how='영웅 해금'}return x}
function summonHero(n){
 const cost=SUMMON_COST(n,S.paid.hero);if(summonBusy)return{error:'소환이 진행 중이에요'};
 if(S.gold<cost)return{error:`골드가 부족해요. ${fmt(Math.ceil(cost-S.gold))} 골드가 더 필요해요`};
 const old={gold:S.gold,hero:S.hero,stats:S.stats,paid:S.paid};S.hero=structuredClone(S.hero);
 const items=Array.from({length:n},()=>addHero(S.hero,rollHero()));
 S.gold-=cost;S.paid={...S.paid,hero:S.paid.hero+n};S.hero.pulls+=n;S.stats={...S.stats,goldSpent:S.stats.goldSpent+cost};
 if(!save()){Object.assign(S,old);return{error:'저장 공간에 문제가 있어 소환을 취소했어요. 골드는 그대로예요'}}
 summonBusy=true;return{items,cost}}
/* 영웅이 없던 저장 데이터는 인간 남성으로 시작한다 */
function loadHero(s,d,ok){const h=d.hero;if(!h||typeof h!=='object')return;
 for(const id of HERO_IDS){const o=h.own?.[id];if(!o)continue;const lv=ok(o.lv)?Math.max(1,Math.min(HERO_CFG.max,Math.floor(o.lv))):1;
  s.hero.own[id]={lv,g:lv===HERO_CFG.max&&ok(o.g)?Math.min(HERO_CFG.trans.length,Math.floor(o.g)):0,p:ok(o.p)?Math.floor(o.p):0,open:o.open===true||id===HERO_CFG.first}}
 if(s.hero.own[h.on]?.open)s.hero.on=h.on;if(ok(h.pulls))s.hero.pulls=Math.floor(h.pulls)}

/* ---------- 전투 ---------- */
let mana=0,nextHit=false,heroHit=0; // 마나 실드, 회피 뒤 강화 공격 대기, 맞은 동작
const manaMax=()=>D.maxHp*D.perk.mana.cap/100;
/* 짧은 기합. 종족과 성별은 높이만 바꾼다 */
const VOICE={human:150,elf:190,dwarf:115,vampire:140,ogre:80,orc:95,darkelf:165,dragon:88,beast:175,angel:185,demon:105,undead:98};let vcT=0;
function voice(k){if(!S.sound||!ac||ac.state!=='running'||ac.currentTime<vcT)return;const h=HERO[S.hero.on],t=ac.currentTime,d={attack:.09,hit:.13,skill:.22,die:.6}[k],f=VOICE[h.race]*(h.sex==='F'?1.75:1)*(k==='hit'?1.25:1),o=ac.createOscillator(),a=ac.createGain(),b=ac.createBiquadFilter();vcT=t+(k==='attack'?1.6:.5);
 o.type=h.race==='undead'||h.race==='demon'?'square':'sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(k==='skill'?1.5:k==='die'?.4:.75),t+d);b.type='bandpass';b.Q.value=2.2;b.frequency.value=h.sex==='F'?1150:760;
 a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(k==='attack'?.05:.09,t+.02);a.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(b).connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}

/* ---------- 화면 ---------- */
const heroPics={};
/* 초상화: 맨몸 대기 그림의 머리 부분 */
function heroPic(id){return heroPics[id]??=(()=>{const c=document.createElement('canvas');c.width=c.height=132;const x=c.getContext('2d'),P=makePose(HERO[id],'idle',{},['c'])?.c,[ax,ay]=ATLAS.idle;x.scale(.55,.55);P?x.drawImage(P,-(192-122+PAD),-(86-150+PAD)):x.drawImage(SHEET.c,ax,ay,429,310,-70,64,429,310);return c.toDataURL()})()}
const hcol=o=>o.open?rcol(o.g):'#a89a8c',tierName=g=>RARITY[RARITIES[g]].n;
const heroPower=(id,o)=>power(heroStats(id,o),S.stage);
function heroCard(id){const o=heroOf(id),h=HERO[id];return`<button class="hc ${o.open?'':'no'}" style="--c:${hcol(o)}" data-h="${id}" aria-label="${heroName(id)}">${S.hero.on===id?'<span class="tag">출전 중</span>':''}${canOpen(o)||canLevel(o)||canTrans(o)?'<u>▲</u>':''}<img src="${heroPic(id)}" alt=""><b>${h.n}</b><small>${HERO_RACE[h.race].n} ${h.sexN}</small><small>${o.open?`${tierName(o.g)} · Lv.${o.lv}`:'미해금'}</small><small>조각 ${fmt(o.p)}${o.open?'':'/'+HERO_CFG.unlock}</small><small>전투력 ${fmt(Math.floor(heroPower(id)))}</small></button>`}
/* 소환 결과 칸 */
const heroCell=x=>`<button class="cell hs r${x.r}" style="--c:${rcol(x.r)}" data-h="${x.hero}" aria-label="${heroName(x.hero)} ${x.how}"><img src="${heroPic(x.hero)}" alt=""><span>${HERO_RACE[HERO[x.hero].race].n}<br>${HERO[x.hero].sexN}</span><q>${x.how}</q></button>`;
const heroRates=()=>`<table>${HERO_CFG.summon.map(([w,p])=>`<tr><th>${p?`영웅 조각 ${p}개`:'완성 영웅'}</th><td>${w}%</td></tr>`).join('')}</table><p>24명이 모두 같은 확률로 나와요. 10회 소환도 하나하나 따로 뽑아요. 같은 영웅의 조각 ${HERO_CFG.unlock}개로 해금하고, 이미 있는 완성 영웅은 조각 ${HERO_CFG.unlock}개가 돼요.</p>`;
const hv={own:'',race:'',g:''};let curHero=null,heroCmp=false;
function heroUI(){
 const l=HERO_IDS.filter(id=>{const o=heroOf(id);return(!hv.own||(hv.own==='1')===o.open)&&(!hv.race||HERO[id].race===hv.race)&&(hv.g===''||o.open&&o.g===+hv.g)});
 put($('herot'),`영웅 ${HERO_IDS.filter(id=>heroOf(id).open).length}/${HERO_IDS.length}`);$('herol').innerHTML=l.map(heroCard).join('')||'<p>여기에 해당하는 영웅이 없어요.</p>'}
const EFF={extra:v=>Object.entries(v).map(([k,x])=>`기본 공격에 공격력 ${Math.round(x*100)}%의 ${elText(k)} 추가 피해`).join(', '),stunDamage:v=>`기절한 적에게 피해 +${v}%`,rage:v=>`잃은 체력에 비례해 공격력 최대 +${v}%`,nextHit:v=>`회피한 뒤 다음 공격 피해 +${v}%`,quickCast:v=>`스킬을 쓸 때 ${v[0]}% 확률로 그 스킬 쿨타임 ${v[1]}% 감소`,
 mana:v=>`마나 실드: 최대 체력의 ${pc(v.cap)}${v.take?`, 받는 피해의 ${v.take}% 흡수`:''}, 초당 ${pc(v.regen)} 회복`,overheal:v=>`넘친 회복을 보호막으로 바꿈(최대 체력의 ${v}%까지)`,fireResist:v=>`화염 피해 -${v}%`};
const manaUp=v=>`마나 실드 용량 +${pc(v.cap)}p${v.take?`, 흡수 +${pc(v.take)}p`:''}, 초당 회복 +${pc(v.regen)}p`;
function passText(e,up){return[...Object.entries(e.stat??{}).map(([k,v])=>v<0?`받는 회복량 ${v}%`:statText(k,v)),...Object.entries(e.perk??{}).map(([k,v])=>up&&k==='mana'?manaUp(v):up&&k==='rage'?`광폭화 최대치 +${v}%p`:EFF[k](v)),...(e.fx?[fxText(e.fx)]:[]),
 ...(e.mod?[[e.mod.revive&&`부활 체력 +${e.mod.revive}%p`,e.mod.cd&&`부활 재사용 ${e.mod.cd}초`,e.mod.buff&&`부활 뒤 ${e.mod.t}초 동안 ${Object.entries(e.mod.buff).map(([k,v])=>statText(k,v)).join(', ')}`].filter(Boolean).join(', ')]:[])].join(' · ')}
function heroBody(){const c=$('hbody'),x=c.getContext('2d'),h=HERO[curHero],by=curHero===S.hero.on?Object.fromEntries(worn().map(i=>[T(i).slot,i])):{},P=makePose(h,'idle',by,['c'])?.c,[ax,ay,w,ht]=ATLAS.idle,[sx,sy]=sizeOf(h);
 c.width=560;c.height=430;x.translate(230,414);x.scale(sx*.95,sy*.95);P?x.drawImage(P,-w*.45-PAD,-ht-PAD):x.drawImage(SHEET.c,ax,ay,w,ht,-w*.45,-ht,w,ht)}
function heroDetail(){
 const id=curHero,h=HERO[id],q=HERO_RACE[h.race],o=heroOf(id),on=S.hero.on===id,st=heroStats(id),nx=o.lv<HERO_CFG.max,next=nx&&heroStats(id,{...o,lv:o.lv+1}),need=heroNeed(o.lv),tn=HERO_CFG.trans[o.g];
 const vals=(d,n)=>n===2?d.toFixed(2):n?pc(d):fmt(Math.round(d)),tbl=(a,b,A,B)=>`<table class="cmp"><tr><th></th><td>${A}</td>${b?`<td>${B}</td>`:''}</tr>${[['p','전투력',''],...ROWS].map(([k,n,u,must])=>{const x=k==='p'?power(a,S.stage):a[k],y=b&&(k==='p'?power(b,S.stage):b[k]);if(!must&&k!=='p'&&Math.abs(x)<.005&&!(Math.abs(y)>.005))return'';const s=vals(x,u),t=b&&vals(y,u);return`<tr><th>${n}</th><td>${s}</td>${b?`<td class="${s===t?'same':y>x?'up':'dn'}">${t}</td>`:''}</tr>`}).join('')}</table>`;
 let max=0;{let p=o.p,l=o.lv;while(o.open&&p>=heroNeed(l)){p-=heroNeed(l++);max++}}
 $('hdb').innerHTML=`<div class="hh" style="--c:${hcol(o)}"><canvas id="hbody" role="img" aria-label="${heroName(id)} 전신"></canvas><strong>${o.open?tierName(o.g)+' · Lv.'+o.lv:'미해금'}</strong><h2 id="hdt">${h.n}</h2><small>${q.n} ${h.sexN} · ${q.type} · 조각 ${fmt(o.p)}개</small></div>
 <div class="act wrap">${o.open?`<button data-a="on" ${on?'disabled':''}>${on?'출전 중':'영웅 출전'}</button><button data-a="cmp" class="alt" ${on?'disabled':''}>${heroCmp&&!on?'비교 닫기':'현재 영웅과 비교'}</button>${nx?`<button data-a="lv" ${canLevel(o)?'':'disabled'}>레벨업<small>조각 ${need}개</small></button><button data-a="max" ${max?'':'disabled'}>일괄 레벨업<small>${max?`+${max} 레벨`:'조각 부족'}</small></button>`:tn?`<button data-a="tr" ${canTrans(o)?'':'disabled'}>${tierName(o.g+1)} 초월<small>조각 ${fmt(tn)}개</small></button>`:'<button disabled>최종 초월 완료</button>'}`:`<button data-a="open" ${canOpen(o)?'':'disabled'}>영웅 해금<small>조각 ${fmt(o.p)}/${HERO_CFG.unlock}</small></button><button data-a="cmp" class="alt">${heroCmp?'비교 닫기':'현재 영웅과 비교'}</button>`}</div>
 <p><small>${o.g>=HERO_CFG.trans.length?'유물은 마지막 등급이에요.':nx?`초월은 Lv.${HERO_CFG.max}부터 할 수 있어요. ${tierName(o.g+1)} 초월에는 조각 ${fmt(tn)}개가 필요해요.`:`${o.p<tn?`${tierName(o.g+1)} 초월까지 조각 ${fmt(tn-o.p)}개 남았어요.`:`${tierName(o.g+1)} 초월을 할 수 있어요.`} 체력, 공격력, 방어력이 ${HERO_CFG.tiers[o.g]}배에서 ${HERO_CFG.tiers[o.g+1]}배가 돼요.`}</small></p>
 ${heroCmp&&!on?`<h3>${HERO[S.hero.on].n}와(과) 비교</h3>${tbl(heroStats(S.hero.on),st,HERO[S.hero.on].n,h.n)}`:''}
 ${ultHTML(id)}
 <h3>기본 패시브</h3><p>${q.base[0]}: ${passText(q.base[1])}</p>
 <h3>초월 효과</h3><ul class="ms">${q.up.map(([n,e],i)=>`<li class="${o.open&&o.g>i?'on':''}"><b>${tierName(i+1)}</b> ${n}: ${passText(e,true)}</li>`).join('')}</ul>${q.tier?`<p><small>초월할 때마다 ${manaUp(q.tier.mana)}</small></p>`:''}
 <h3>전체 능력치${nx?`와 다음 레벨`:''}</h3>${tbl(st,next,'Lv.'+o.lv,'Lv.'+(o.lv+1))}<p><small>지금 착용한 장비를 끼운 값이에요. 레벨마다 체력 ${q.grow[0]}%, 공격력 ${q.grow[1]}%, 방어력 ${q.grow[2]}%, 공격속도 ${q.grow[3]}% 올라요. 같은 종족의 남녀는 능력이 같아요.</small></p>`;heroBody()}
function openHeroInfo(id){curHero=id;heroCmp=false;heroDetail();if(!$('hd').open)$('hd').showModal();$('hd').scrollTop=0}
function heroInit(){
 const o=(l,f)=>`<option value="">${f}</option>`+l.map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
 $('hown').innerHTML=o([['1','보유'],['0','미해금']],'전체');$('hrace').innerHTML=o(Object.entries(HERO_RACE).map(([k,q])=>[k,q.n]),'모든 종족');$('hgrade').innerHTML=o(RARITIES.map((r,i)=>[i,RARITY[r].n]),'모든 등급');
 for(const [id,k] of[['hown','own'],['hrace','race'],['hgrade','g']])$(id).onchange=e=>{hv[k]=e.target.value;heroUI()};
 $('herobtn').onclick=()=>{heroUI();$('hero').showModal()};$('herosum').onclick=()=>{$('hero').close();openSummon('hero')};
 $('herol').onclick=e=>{const b=e.target.closest('[data-h]');if(b)openHeroInfo(b.dataset.h)};
 $('hdb').onclick=e=>{const b=e.target.closest('[data-a]'),id=curHero;if(!b||b.disabled)return;const a=b.dataset.a;
  if(a==='cmp')heroCmp=!heroCmp;else{const r={open:openHero,on:setHero,lv:levelHero,max:x=>levelHero(x,true),tr:transHero}[a](id);
   if(r.error)toast(r.error);else if(a==='tr'){chime(heroOf(id).g);toast(`${HERO[id].n}, ${tierName(heroOf(id).g)} 초월!`,heroOf(id).g)}else{chime(a==='open'?4:1);if(a!=='lv')toast({open:`${HERO[id].n} 해금!`,on:`${HERO[id].n} 출전!`,max:`Lv.${heroOf(id).lv}이 됐어요`}[a])}}
  heroDetail();heroUI();ui()}}
