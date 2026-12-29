// node test.js [화면 저장 폴더] : 전체 점검(약 70초, 60초 누르기 시험 포함)
// node test.js version : 게임 파일이 바뀐 뒤 docs/sw.js의 버전을 새로 적는다
const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs'),D=__dirname+'/docs/',KEY='sunset-stickman-1';
const swFile=fs.readFileSync(D+'sw.js','utf8'),files=new Function('return '+swFile.match(/FILES=(\[.*\]);/)[1])();
const h=require('crypto').createHash('sha1');for(const f of files)h.update(fs.readFileSync(D+(f==='./'?'index.html':f)));const V=h.digest('hex').slice(0,10);
if(process.argv[2]==='version'){fs.writeFileSync(D+'sw.js',swFile.replace(/V='\w+'/,`V='${V}'`));console.log(V);process.exit()}
const shots=process.argv[2],near=(a,b,t,m)=>assert(Math.abs(a-b)<=t,`${m}: ${a} (기대 ${b}±${t})`);

/* 브라우저 없이 확인하는 계산 엔진 */
function engine(){
 const src=['items.js','gear-data.js','gear.js','skill-data.js'].map(f=>fs.readFileSync(D+f,'utf8')).join('\n');
 const G=new Function('fmt','MOB',src+';return{SLOTS,RARITIES,RARITY,TEMPLATE,BY,GRADES,KIND,SUMMON,SUMMON_COST,ITEMS,OPTION,POOL,GEAR,GOLD_TAP,SKILL,SKILLCFG,T,range,rollRarity,makeItem,refine,quality,enhanceMult,baseValue,calc,totalCut,okItem,fromOld}')(String,{});
 assert.equal(Object.keys(G.TEMPLATE).length,210);
 for(const s in G.SLOTS)for(let r=0;r<6;r++)assert.equal(G.BY[s][r].length,5);
 assert.equal(new Set(Object.values(G.TEMPLATE).map(t=>t.n)).size,210);for(const k of['id','name'])assert.equal(new Set(Object.values(G.TEMPLATE).flatMap(t=>t.fx?[t.fx[k]]:[])).size,105);assert(Object.values(G.TEMPLATE).every(t=>!t.fx||isNaN(t.fx.name)));
 for(const s in G.SLOTS)assert.equal(new Set(Object.values(G.TEMPLATE).filter(t=>t.slot===s).map(t=>t.art+'/'+t.hue)).size,30,s+' 그림');
 for(const g in G.GRADES)near(G.GRADES[g].reduce((a,b)=>a+b),100,1e-9,g+' 합계');
 // 소환 100만 회: 등급별 획득률이 설정값에 모이는지 (4.5 표준편차 이내)
 const N=1e6;for(const g in G.GRADES){const n=[0,0,0,0,0,0];for(let i=0;i<N;i++)n[G.rollRarity(g)]++;n.forEach((c,r)=>{const p=G.GRADES[g][r]/100;near(c/N,p,4.5*Math.sqrt(p*(1-p)/N),g+' '+G.RARITIES[r])});if(g==='summon')console.log('소환 100만 회 실제 확률(%)',n.map(c=>+(c/N*100).toFixed(3)))}
 // 생성: 옵션 수, 중복, 부위, 범위, 옵션 다양성, 완벽 옵션 비율
 const ids=new Set;let opts=0,perfect=0;
 for(let i=0;i<60000;i++){const level=1+i%80,x=G.makeItem({grade:'boss',level}),t=G.T(x),o=x.randomOptions;ids.add(x.instanceId);
  assert.equal(o.length,G.RARITY[t.rarity].opts);assert.equal(new Set(o.map(q=>q.stat)).size,o.length);
  for(const q of o){assert(G.POOL[t.slot].includes(q.stat));const [a,b]=G.range(q.stat,t.r,level);assert(q.value>=a&&q.value<=b,JSON.stringify(q)+a+'~'+b);opts++;if(G.quality(q,x).n==='완벽')perfect++}}
 assert.equal(ids.size,60000);near(perfect/opts,.01,.003,'완벽 옵션 비율');
 assert(new Set(Array.from({length:50},()=>JSON.stringify(G.makeItem({slot:'weapon',rarity:4,level:5}).randomOptions))).size>45);
 // 강화 곡선, 기본 능력치 표
 for(const [e,m] of[[0,1],[5,1.25],[10,1.6],[15,2.1],[20,2.8],[25,3.8],[30,5]])near(G.enhanceMult(e),m,1e-9,'강화 '+e);
 assert.equal(G.baseValue(G.makeItem({slot:'weapon',rarity:4,level:1})),550);assert.equal(G.baseValue(G.makeItem({slot:'necklace',rarity:5,level:9})),42.5);
 // 재련: 잠금, 하나만, 수치만
 for(let i=0;i<400;i++){const x=G.makeItem({slot:'armor',rarity:5,level:3}),o=x.randomOptions,k=o[1].stat,copy=JSON.stringify(x);
  const a=G.refine(x,'all',{locks:[k]}),b=G.refine(x,'one',{stat:k}),c=G.refine(x,'value',{locks:[k]});
  assert.deepEqual(a[1],o[1]);assert.deepEqual(b.filter((_,j)=>j!==1),o.filter((_,j)=>j!==1));assert.deepEqual(c.map(q=>q.stat),o.map(q=>q.stat));assert.deepEqual(c[1],o[1]);
  for(const l of[a,b,c])assert.equal(new Set(l.map(q=>q.stat)).size,5);assert.equal(JSON.stringify(x),copy)}
 // 상한
 const hero={attack:100,maxHp:1000,regen:1,speed:1.2,crit:90,critDamage:150,level:1},mad=Object.fromEntries(Object.keys(G.OPTION).map(k=>[k,999])),d=G.calc(hero,[G.makeItem({slot:'shield',rarity:5,level:1})],[mad]);
 assert.deepEqual([d.criticalChance,d.dodgeChance,d.blockChance,d.cooldownReduction,d.lifeSteal,d.attackSpeed],[100,60,75,60,20,6]);assert.equal(G.totalCut([.9,.9]),.8);
 const w=G.makeItem({slot:'weapon',rarity:0,level:1});near(G.calc(hero,[{...w}],[{attackPercent:50}]).attack,(100+100)*1.5,1e-9,'최종 공격력 공식');
 // 가격: 10회가 정확히 20% 싸다
 assert.deepEqual([0,9,10,20,100].map(c=>G.SUMMON_COST(1,c)),[100,100,105,110,163]);for(let c=0;c<5000;c+=7){near(G.SUMMON_COST(10,c)/(G.SUMMON_COST(1,c)*8),1,1e-9,'10회 할인');assert(G.SUMMON_COST(1,c+10)>G.SUMMON_COST(1,c))}
 assert.deepEqual(Object.values(G.KIND).map(k=>k.drop),[2,5,15,50,100]);
 // 스킬 30종
 const S=Object.values(G.SKILL);assert.equal(S.length,30);for(let r=0;r<6;r++)assert.equal(S.filter(q=>q.r===r).length,5);assert.equal(new Set(S.map(q=>q.n)).size,30);
}

(async()=>{
 assert(swFile.includes(`V='${V}'`),'게임 파일이 바뀌었어요. node test.js version을 먼저 실행하세요');
 engine();console.log('계산 엔진 통과');
 const srv=require('http').createServer((q,r)=>{const f=q.url.replace(/^\/game\//,'').split('?')[0]||'index.html';
  try{const d=fs.readFileSync(D+f);r.setHeader('content-type',{html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',webp:'image/webp'}[f.split('.').pop()]||'font/woff2');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(0);
 const url='http://localhost:'+srv.address().port+'/game/';
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errs=[];
 const open=async(size,data)=>{const c=await b.newContext({viewport:size}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.stack));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  if(data)await p.addInitScript(([k,d])=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(d))},[KEY,data]);await p.goto(url);await p.evaluate(()=>ready);return p};
 const PHONE={width:390,height:760};

 async function rules(){ // 규칙, 저장, 소환, 옛 저장 데이터
  const p=await open(PHONE);await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{
   window.requestAnimationFrame=()=>0;const o={},A=(c,m)=>{if(!c)throw new Error('실패: '+m)};
   const reset=()=>{S=fresh();buffs=[];allies=[];cds={};fxcd={};hst={};D=null;recalc();giveGifts();recalc();hp=D.maxHp;wave=1;foes=[];down=0;run=1;inv=nul=barrier=0;summonBusy=false};
   reset();S.gold=9;A(!buy(UPS[0]),'골드 부족 강화');S.gold=10;A(buy(UPS[0])&&S.gold===0,'강화');S.gold=1e9;A(!buy(UPS[3]),'잠긴 강화');
   A(offlineGold(1e9)===offlineGold(8*3600)&&offlineGold(-5)===0,'오프라인 상한');
   // 장비 소환: 골드 부족, 공간 부족, 중복 클릭, 저장 실패, 복구
   reset();S.gold=99;A(summon(1).error&&S.gold===99&&!S.items.length,'소환 골드 부족');
   S.gold=1000;A(summon(10).items.length===10&&S.gold===200&&S.items.length===10,'10회 소환 차감');A(summon(1).error&&S.gold===200,'중복 클릭 차단');summonBusy=false;
   A(summon(1).items.length===1&&S.gold===95&&S.paid.gear===11&&S.paid.skill===0,'1회 소환 차감, 오른 가격');summonBusy=false;A(S.stats.summons===11&&S.stats.goldSpent===905,'소환 통계');
   A(new Set(S.items.map(i=>i.instanceId)).size===11&&S.items.every(i=>i.acquisitionSource==='goldSummon'&&i.summonBatchId&&i.acquiredAt),'획득 기록');
   S.gold=1e6;while(room()>5)S.items.push(makeItem({grade:'mob',level:1}));A(summon(10).error&&S.gold===1e6,'가방 부족이면 차감 없음');
   while(room()>0)S.items.push(makeItem({grade:'mob',level:1}));A(grant(makeItem({grade:'boss',level:1}))==='box'&&S.box.length===1,'임시 보관함');
   const set=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('full')};S.items.splice(0,30);const n=S.items.length,pd=JSON.stringify(S.paid);A(summon(10).error&&S.gold===1e6&&S.items.length===n&&JSON.stringify(S.paid)===pd,'저장 실패 되돌리기');
   const sk=JSON.stringify(S.skill);A(summonSkill(10).error&&S.gold===1e6&&JSON.stringify(S.skill)===sk&&JSON.stringify(S.paid)===pd,'스킬 저장 실패 되돌리기');Storage.prototype.setItem=set;
   // 장착, 잠금, 판매, 강화, 재련
   reset();const w=makeItem({slot:'weapon',rarity:4,level:3}),a0=D.attack;S.items.push(w);equip(w);A(D.attack>a0+500&&POSE.idle,'장착 반영');A(dump([w],'sell').n===0,'착용 장비 판매 금지');
   const g=makeItem({slot:'armor',rarity:5,level:3});S.items.push(g);g.isLocked=true;A(dump([g],'salvage').n===0,'잠금');g.isLocked=false;g.isFavorite=true;A(dump([g],'sell').n===0,'즐겨찾기');g.isFavorite=false;
   A(!enhance(w),'재료 없는 강화');S.gold=S.stone=1e9;const op=JSON.stringify(w.randomOptions),a1=D.attack;A(enhance(w)&&w.enhancement===1&&D.attack>a1&&JSON.stringify(w.randomOptions)===op,'강화');
   A(refineRoll(w,'all')&&S.pend&&JSON.stringify(w.randomOptions)===op&&!refineRoll(w,'all'),'재련 비교');save();const again=load();A(JSON.stringify(again.pend)===JSON.stringify(S.pend),'재련 결과 저장');const want=JSON.stringify(S.pend.options);refinePick(true);A(JSON.stringify(w.randomOptions)===want&&!S.pend,'재련 적용');
   A(dump([g],'sell').sum>0&&S.income.sell>0,'판매 기록');
   // 스킬: 획득, 합성, 장착
   reset();const o2=S.skill;addSkill(o2,'S26');addSkill(o2,'S26');A(o2.own.S26.lv===1&&o2.own.S26.mat===1,'중복은 재료');A(merge('S26')===1&&o2.own.S26.lv===2,'합성');
   const total=Array.from({length:99},(_,i)=>needMat(i+1)).reduce((a,b)=>a+b);A(total===10+20+30+50+80+120+160+200+250+270,'필요 재료 '+total);o2.own.S26={lv:1,mat:total+7};merge('S26',true);A(o2.own.S26.lv===100&&o2.own.S26.mat===0&&o2.essence===7,'100레벨과 정수');A(addSkill(o2,'S26')==='essence'&&o2.essence===8,'최대 레벨 중복');
   setSlot('S26',0);setSlot('S26',3);A(S.skill.slots.filter(x=>x==='S26').length===1&&S.skill.slots[3]==='S26','중복 장착 불가');
   A(Math.abs(skillInfo('S01',2).dmg-1.8*1.05)<1e-9&&skillInfo('S30',1).dmg===35&&Math.abs(skillInfo('S01',90).cd-3.2)<1e-9,'성장 공식');
   for(const id of SKILL_IDS)for(let l=2;l<=100;l++){const a=skillInfo(id,l-1),b=skillInfo(id,l);for(const k of['dmg','heal','barrier','n','range','t'])A(b[k]>=a[k],`${id} ${l} ${k}`);A(b.cd<=a.cd,'쿨타임')}
   S.gold=800;A(summonSkill(10).items.length===10&&S.gold===0&&S.skill.pulls===10,'스킬 10회');summonBusy=false;
   // 모든 스킬과 고유 효과를 실제로 써 본다. 보스 행동불능은 25%
   S.stage=9;recalc();PASS='bake';for(const id of SKILL_IDS){foes=[mob('goblin','normal',0),mob('golem','boss',1)];foes.forEach(e=>{e.x=150;e.hp=e.max=1e15});hp=D.maxHp*.5;S.skill.own[id]={lv:100,mat:0};castSkill(id);stepAllies(1);render();fxStep(.1);render();
    const q=skillInfo(id,100);if(q.dmg)A(foes[0].hp<1e15,'피해 '+id);if(q.st&&STATUS[q.st[0]].boss)A(Math.abs(foes[1].st[q.st[0]]?.t/foes[0].st[q.st[0]].t-.25)<1e-9,'보스 25% '+id)}
   for(const t of Object.values(TEMPLATE))if(t.fx){foes=[mob('goblin','normal',0),mob('bat','elite',1)];foes.forEach(e=>e.x=150);lastSkill='S02';runFx(t.fx,foes[0]);A(Number.isFinite(hp)&&Number.isFinite(D.attack),t.fx.id)}
   for(let i=0;i<50;i++){buffs.push({id:'S20',s:{attackPercent:0},t:1});castSkill('S20');allies.length<30||A(0,'소환수 중첩')}A(buffs.filter(x=>x.id==='S20').length===1,'강화 중첩 금지');
   // 저장과 복구
   reset();for(let i=0;i<40;i++)S.items.push(makeItem({grade:'boss',level:i+1}));equipBest();S.skill.own.S30={lv:7,mat:3};setSlot('S30',5);S.income.tap=55;S.paid={gear:37,skill:5};A(save(),'저장');const l=load();for(const k of['items','gear','skill','paid','income','stats','stone','level'])A(JSON.stringify(l[k])===JSON.stringify(S[k]),'복구 '+k);
   localStorage.setItem(KEY,JSON.stringify({...S,items:[null,{templateId:'x'},...S.items,S.items[0],{...S.items[1],instanceId:'z',itemLevel:-1}],gear:{weapon:'없음',helmet:5},skill:{own:{S99:{lv:3},S01:{lv:'x'},S02:{lv:500,mat:-1}},slots:['S02','S02','S30',7]},box:'?',gold:'x',stage:-3}));
   const m=load();A(m.items.length===40&&m.gold===0&&m.stage===1&&!m.gear.weapon&&m.skill.own.S02.lv===100&&m.skill.slots.filter(Boolean).length===1&&!m.box.length,'손상된 저장');
   o.fmt=[fmt(9999),fmt(1e4),fmt(1.5e8),fmt(1e30)].join();A(o.fmt==='9,999,1.00만,1.50억,1.00e+30',o.fmt);
   // 드롭률과 부위
   reset();S.stage=5;const c={};for(const k in KIND){let n=0;for(let i=0;i<40000;i++){if(dropFrom({k:'orc',kind:k,x:100,h:50}))n++;S.items=[];S.box=[]}c[k]=n/400;A(Math.abs(c[k]-KIND[k].drop)<1,'드롭률 '+k+c[k])}loot=[];o.drop=c;
   return o});
  console.log('드롭률 4만 회씩(%)',r.drop);
  await p.close();
 }
 async function migrate(){ // 예전 버전 저장 데이터
  const p=await open(PHONE,{gold:5000,stage:40,t:Date.now()-7200e3,lv:{atk:60,hp:60,reg:55,spd:40,cri:60,cd:40},gear:{sword:{s:'sword',r:4,p:38},cape:{s:'cape',r:1,p:30},helm:{s:'shield',r:1,p:1}},bag:[{s:'helm',r:2,p:9},null,{s:'x',r:0,p:1}]});
  assert(await p.locator('#off').isVisible());
  const r=await p.evaluate(()=>({stage:S.stage,lv:S.lv.atk,level:S.level,gear:worn().map(i=>[T(i).slot,T(i).r,i.itemLevel]),n:S.items.filter(i=>i.acquisitionSource==='legacy').length,off:S.items.length+S.box.length,gold:S.gold,exp:5000+Math.floor(4*1.25**39*(1+D.goldGain/100)*OFFLINE.startRate*.9*7200),slots:slotIds(),old:!!localStorage.getItem(KEY+'-old')}));
  assert.deepEqual([r.stage,r.lv,r.level,r.n,r.old],[40,60,40,3,true]);assert.deepEqual(r.gear,[['weapon',4,38],['ring2',1,30]]);assert.deepEqual(r.slots,['S02','S08','S04']);assert.equal(r.off,3+4);near(r.gold/r.exp,1,.01,'오프라인 90%');
  const ids=await p.evaluate(()=>S.items.map(i=>i.instanceId+JSON.stringify(i.randomOptions)).slice(0,3));await p.click('#offok');await p.reload();await p.evaluate(()=>ready);assert.deepEqual(await p.evaluate(()=>S.items.map(i=>i.instanceId+JSON.stringify(i.randomOptions)).slice(0,3)),ids);
  await p.close();
 }
 async function bot(){ // 자동 진행: 실제 15분, 그리고 오프라인 골드 = 같은 스테이지 사냥 골드의 90%
  const p=await open(PHONE);const r=await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const o={};let deaths=0,d=0;
   for(let i=0;i<20*60*60;i++){step(1/20);if(down>0&&!d)deaths++;d=down>0;if(i%100===0){loot=[];parts=[];let u;while(u=UPS.filter(canBuy).sort((a,b)=>cost(a)-cost(b))[0])buy(u)}
    if(i%800===0){equipBest();dump(bagItems(),'salvage');if(S.gold>800){summonSkill(10);summonBusy=false;mergeAll()}}if(i%12000===11999)o[(i+1)/4800+'분']='스테이지 '+S.stage+', 레벨 '+S.level+', 쓰러짐 '+deaths}
   const st=S.stage=Math.max(1,S.stage-8);S.trash=Object.fromEntries(RARITIES.map(r=>[r,true]));for(let i=0;i<12000;i++){step(1/20);S.stage=st}const g=S.income.monster,T=20*60*10;let sum=0,n=0;for(let i=0;i<T;i++){step(1/20);S.stage=st;if(i%600===0){sum+=S.hunt;n++}loot=[]}buffs=[];recalc();S.hunt=sum/n;
   o.ratio=offlineGold(T/20/SPEED)/(1+D.offlineReward/100)/(S.income.monster-g);o.finite=[S.gold,hp,D.attack].every(Number.isFinite);return o});
  console.log('자동 진행(실제 시간)',r);assert(r.finite);near(r.ratio,.9,.12,'오프라인 / 온라인 사냥 골드');await p.close();
 }
 async function tap(){ // 골드 터치
  const p=await open(PHONE);await p.evaluate(()=>{hurt=()=>{}});const n=()=>p.evaluate(()=>S.income.tap),box=await p.locator('#tap').boundingBox(),x=box.x+150,y=box.y+25;
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.up();assert.equal(await n(),1);
  await p.mouse.click(200,100);await p.mouse.click(200,box.y-6);assert.equal(await n(),1);
  await p.mouse.move(x,y);await p.waitForTimeout(1100);const dirt=await p.evaluate(()=>scroll+clock);
  const t0=Date.now();await p.mouse.down();await p.waitForTimeout(10000);const a=await n()-1,s1=(Date.now()-t0)/1000;near(a,s1*10,4,'10초 누르기');
  await p.waitForTimeout(60000-(Date.now()-t0));const c=await n()-1,s2=(Date.now()-t0)/1000;near(c,s2*10,8,'60초 누르기');await p.mouse.up();
  const e=await n();await p.waitForTimeout(500);assert.equal(await n(),e,'손을 떼면 중단');assert(await p.evaluate(()=>scroll+clock)>dirt+5,'전투 계속');console.log(`골드 터치: ${s1.toFixed(1)}초 ${a}골드, ${s2.toFixed(1)}초 ${c}골드`);
  await p.mouse.down();await p.waitForTimeout(300);await p.mouse.move(x,box.y-40);const l=await n();await p.waitForTimeout(400);assert.equal(await n(),l,'영역 이탈');await p.mouse.up();
  await p.waitForTimeout(1100);const m=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),b=$('tap'),r=b.getBoundingClientRect(),ev=(t,id)=>b.dispatchEvent(new PointerEvent(t,{pointerId:id,bubbles:true,clientX:r.x+50,clientY:r.y+20}));const s=S.income.tap,o={};
   for(const id of[11,12,13])ev('pointerdown',id);await w(1000);o.multi=S.income.tap-s;ev('pointerup',12);o.still=tapId===11;ev('pointercancel',11);o.stop=tapId===null;
   await w(1100);const q=S.income.tap;for(let i=0;i<40;i++){ev('pointerdown',1);ev('pointerup',1)}o.fast=S.income.tap-q;
   await w(1100);ev('pointerdown',5);Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));o.hidden=tapId===null;delete document.hidden;
   ev('pointerdown',6);$('bag').showModal();await w(150);o.menu=tapId===null;$('bag').close();o.saved=JSON.parse(localStorage.getItem(KEY)).income.tap===S.income.tap;return o});
  assert(m.multi>=9&&m.multi<=11,'멀티터치 '+m.multi);assert.deepEqual([m.still,m.stop,m.fast,m.hidden,m.menu,m.saved],[true,true,10,true,true,true]);
  await p.close();
 }
 async function screens(){ // 창, 버튼, 배치, 그래픽 복구
  const p=await open({width:360,height:640},{gold:1e6,stage:6,items:[],stone:500,level:8,t:Date.now(),lv:{atk:25,hp:25,reg:20,spd:5,cri:2}}),pic=async n=>shots&&p.screenshot({path:`${shots}/${n}.png`});
  await p.waitForTimeout(1500);await pic('1-battle');const lv=()=>p.evaluate(()=>S.lv.atk);let a=await lv();await p.click('#u-atk');assert.equal(await lv(),a+1);await p.hover('#u-atk');await p.mouse.down();await p.waitForTimeout(800);await p.mouse.up();assert(await lv()>a+3);
  await p.click('#sumbtnopen');await p.waitForTimeout(200);assert((await p.textContent('#one')).includes('100 G')&&(await p.textContent('#ten')).includes('800 G')&&(await p.textContent('#ten')).includes('20% 할인'));
  await p.evaluate(()=>{$('ten').click();$('ten').click();$('ten').click()});assert.equal(await p.evaluate(()=>S.stats.summons),10);await p.click('#skip');await p.waitForTimeout(1000);assert.equal(await p.locator('#sumr .cell').count(),10);await pic('2-summon');
  await p.locator('#sumr .cell').first().click();assert(await p.locator('#item').isVisible());await p.click('#item [data-close]');await p.click('#sumagain');await p.click('#skip');assert.equal(await p.evaluate(()=>S.stats.summons),20);assert((await p.textContent('#one')).includes('110 G')&&(await p.textContent('#ten')).includes('880 G'));
  await p.click('#tab-skill');await p.click('#one');await p.waitForSelector('#sumagain:visible',{timeout:9000});assert.equal(await p.evaluate(()=>S.skill.pulls),1);await p.click('#ratesbox summary');await pic('3-rates');await p.click('#summon [data-close]');
  await p.click('#bagbtn');await p.click('#best');assert(await p.evaluate(()=>worn().length>0));await pic('4-bag');await p.selectOption('#frar','0');await p.selectOption('#frar','');await p.selectOption('#fmax','4');await p.click('#sellall');assert(await p.evaluate(()=>{window.old=listed.filter(i=>T(i).r<5).map(i=>i.instanceId);const i=makeItem({slot:'armor',rarity:1,level:1});window.fresh1=i.instanceId;showLoot(i,200,30,grant(i));return old.length>0&&old.every(byId)}));await p.click('#sellall');assert(await p.evaluate(()=>!old.some(byId)&&!!byId(fresh1)));
  await p.evaluate(()=>{const i=makeItem({slot:'necklace',rarity:4,level:5});S.items.push(i);bagUI();openItem(i)});await p.evaluate(()=>{S.gold=S.stone=1e8;itemUI()});await p.click('[data-a=enh]');await p.locator('[data-l]').first().check();await p.click('[data-r=all]');await p.waitForTimeout(200);await pic('5-refine');await p.click('[data-a=new]');await p.click('[data-a=on]');assert(await p.evaluate(()=>worn().some(i=>T(i).slot==='necklace'&&i.enhancement===1)));await p.click('#item [data-close]');await p.click('#bag [data-close]');
  await p.evaluate(()=>{S.skill.own.S21={lv:49,mat:20}});await p.click('#skillbtn');await p.waitForTimeout(200);await pic('6-skills');await p.click('[data-sk=S21]');await p.click('[data-m="1"]');assert.equal(await p.evaluate(()=>lvOf('S21')),50);await p.locator('#sk [data-i="4"]').click();assert.equal(await p.evaluate(()=>S.skill.slots[4]),'S21');await p.waitForTimeout(200);await pic('7-skill');await p.click('#sk [data-close]');await p.click('#skill [data-close]');
  await p.evaluate(()=>{for(const id of SKILL_IDS)delete cds[id]});await p.click('#dunbtn');assert(await p.evaluate(()=>dungeon));await p.waitForTimeout(700);await pic('8-dungeon');
  assert.deepEqual(await p.evaluate(()=>{dungeon=true;S.keys=3;const n=S.items.length+S.box.length;stageCheck();return[S.keys,S.items.length+S.box.length-n,S.items.at(-1).acquisitionSource]}),[2,3,'dungeon']);
  await p.evaluate(()=>{$('toast').className=''});for(const [w,h] of[[360,560],[320,568],[720,760]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&$('panel').getBoundingClientRect().bottom<=innerHeight+1&&$('menu').getBoundingClientRect().left>=0),'배치 '+w)}await pic('9-wide');
  await p.evaluate(()=>{slow=3});await p.waitForTimeout(400);assert(await p.evaluate(()=>sharp===1&&cv.width===Math.round(W)));
  assert(await p.evaluate(()=>!!gl&&!U2&&gl.getError()===0));
  await p.evaluate(async()=>{const x=gl.getExtension('WEBGL_lose_context');x.loseContext();await new Promise(r=>setTimeout(r,200));x.restoreContext();await new Promise(r=>setTimeout(r,400))});
  assert(await p.evaluate(()=>{render();const b=new Uint8Array(4);gl.readPixels(cv.width>>1,cv.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);return b[0]+b[1]+b[2]>60&&gl.getError()===0}));
  // 글꼴에 없는 글자가 없는지
  const miss=await p.evaluate(async src=>{const f=[...new Set([...src].filter(c=>c>='가'&&c<='힣'))],c=document.createElement('canvas').getContext('2d'),w=(c2,font)=>{c.font=font;return c.measureText(c2).width};return f.filter(ch=>w(ch,"40px 'Black Han Sans',monospace")===w(ch,'40px monospace')&&w(ch,"40px 'Black Han Sans',serif")===w(ch,'40px serif')&&w(ch,"40px 'Black Han Sans',monospace")===40).join('')},fs.readFileSync(D+'gear-data.js','utf8'));if(miss)console.log('글꼴 확인 필요:',miss.slice(0,40));
  await p.close();
 }
 async function offline(){ // 한 번 연 뒤에는 인터넷 없이 완전히 열려야 한다
  const c=await b.newContext({viewport:PHONE}),o=await c.newPage();await o.goto(url);await o.evaluate(()=>navigator.serviceWorker.ready);await o.waitForTimeout(300);assert(await o.evaluate(()=>note==='오프라인 준비 완료'));
  await o.evaluate(()=>{S.gold=777;save()});await o.reload();await o.evaluate(()=>ready);await o.close();
  const o2=await c.newPage();o2.on('pageerror',e=>errs.push(e.stack));await c.setOffline(true);await o2.route('**/*',r=>r.continue());await o2.goto(url);await o2.evaluate(()=>ready);const c0=await o2.evaluate(()=>clock);await o2.waitForTimeout(4000);
  assert(await o2.evaluate(c0=>['c','n','o'].every(k=>SHEET[k].width>1000)&&SHEET.i.width>1000&&DRAGON.width===128&&clock>c0+1&&S.gold>=777&&document.fonts.check("20px 'Black Han Sans'"),c0));
  assert(await o2.evaluate(async()=>{for(let i=1;i<31;i++){const r=await fetch(`skills/skill_${String(i).padStart(3,'0')}.png`);if(!r.ok)return false}return true}));await c.close();
 }
 const only=process.env.ONLY?.split(',');
 await Promise.all(Object.entries({rules,migrate,bot,tap,screens,offline}).filter(([k])=>!only||only.includes(k)).map(async([k,f])=>{await f().catch(e=>{console.error(k,e);process.exitCode=1});console.log(k,'끝')}));
 assert.deepEqual(errs,[]);console.log(process.exitCode?'실패 있음':'모두 통과');await b.close();srv.closeAllConnections();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
