// node test.js [화면 저장 폴더] : 전체 점검(약 70초, 60초 누르기 시험 포함)
// node test.js version : 게임 파일이 바뀐 뒤 docs/sw.js의 버전을 새로 적는다
const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs'),D=__dirname+'/docs/',KEY='sunset-stickman-1';
const swFile=fs.readFileSync(D+'sw.js','utf8'),files=new Function('return '+swFile.match(/FILES=(\[.*\]);/)[1])();
const h=require('crypto').createHash('sha1');for(const f of files)h.update(fs.readFileSync(D+(f==='./'?'index.html':f)));const V=h.digest('hex').slice(0,10);
if(process.argv[2]==='version'){fs.writeFileSync(D+'sw.js',swFile.replace(/V='\w+'/,`V='${V}'`));console.log(V);process.exit()}
const shots=process.argv[2],near=(a,b,t,m)=>assert(Math.abs(a-b)<=t,`${m}: ${a} (기대 ${b}±${t})`);

/* 브라우저 없이 확인하는 계산 엔진 */
function engine(){
 const src=['stage-data.js','stage.js','items.js','gear-data.js','gear.js','skill-data.js'].map(f=>fs.readFileSync(D+f,'utf8')).join('\n');
 const G=new Function('fmt','MOB',src+';return{WORLDS,PLAN,GROW,BASE,HARD,SPEEDS,stageId,stageInfo,stageName,SLOTS,RARITIES,RARITY,TEMPLATE,BY,GRADES,KIND,SUMMON,SUMMON_COST,ITEMS,OPTION,POOL,GEAR,GOLD_TAP,SKILL,SKILLCFG,T,range,rollRarity,makeItem,refine,quality,enhanceMult,baseValue,calc,totalCut,okItem,fromOld}')(String,{});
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
 assert.deepEqual([d.criticalChance,d.dodgeChance,d.blockChance,d.cooldownReduction,d.lifeSteal,d.attackSpeed],[100,85,75,50,20,6]);assert.equal(G.totalCut([.9,.9]),.9);
 const w=G.makeItem({slot:'weapon',rarity:0,level:1});near(G.calc(hero,[{...w}],[{attackPercent:50}]).attack,(100+100)*1.5,1e-9,'최종 공격력 공식');
 // 가격: 10회가 정확히 20% 싸다
 assert.deepEqual([0,9,10,20,100].map(c=>G.SUMMON_COST(1,c)),[100,100,103,106,134]);for(let c=0;c<5000;c+=7){near(G.SUMMON_COST(10,c)/(G.SUMMON_COST(1,c)*8),1,1e-9,'10회 할인');assert(G.SUMMON_COST(1,c+10)>G.SUMMON_COST(1,c))}
 assert.deepEqual(Object.values(G.KIND).map(k=>k.drop),[2,5,15,50,100,100]);
 // 스테이지 2,000개: 번호, 이름, 보스 수, 데이터
 const c={},name=new Set;let id=0;for(let a=1;a<21;a++)for(let m=1;m<11;m++)for(let q=1;q<11;q++){const x=G.stageInfo(++id);assert.equal(G.stageId(a,m,q),id);assert.deepEqual([x.ch,x.mid,x.sub],[a,m,q]);name.add(G.stageName(id));const k=x.boss??'normal';c[k]=(c[k]||0)+1}
 assert.deepEqual([id,name.size,c.mid,c.boss,c.world],[2000,2000,200,180,20]);assert.deepEqual([1,10,11,100,101,2000].map(G.stageName),['Chapter 01 / Stage 1-1','Chapter 01 / Stage 1-10','Chapter 01 / Stage 2-1','Chapter 01 / Stage 10-10','Chapter 02 / Stage 1-1','Chapter 20 / Stage 10-10']);
 assert.deepEqual(G.PLAN.map(x=>x.count),[20,25,30,35,undefined,40,45,50,60,undefined]);for(const x of G.PLAN)if(x.mix)near(Object.values(x.mix).reduce((a,b)=>a+b),1,1e-9,'비율');
 assert.deepEqual([G.GROW,G.SPEEDS],[{hp:1.012,atk:1.009,def:1.006,gold:1.008,exp:1.007},[1,2,4]]);assert.deepEqual(Object.values(G.KIND).map(k=>[k.hp,k.atk]),[[1,1],[2,1.3],[4,1.8],[10,2.5],[20,3.5],[40,5]]);
 for(const k of['n','final'])assert.equal(new Set(G.WORLDS.map(w=>k==='n'?w.n:w.final[1])).size,20);assert.equal(new Set(G.WORLDS.map(w=>w.sky.join())).size,20);assert.equal(new Set(G.WORLDS.map(w=>w.tune.slice(0,1)+w.tune.slice(2))).size,20);for(const k of['hp','atk'])assert.equal(G.HARD[k].length,20);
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

 async function dungeons(){ // 던전 4종 x 3,000 스테이지: 수치, 하루 횟수, 도전, 소탕, 해금, 한국 시간 초기화, 저장
  const p=await open(PHONE);await p.waitForTimeout(300);
  const r=await p.evaluate(async()=>{
   window.requestAnimationFrame=()=>0;const A=(c,m)=>{if(!c)throw new Error('실패: '+m)},eq=(a,b,m)=>A(JSON.stringify(a)===JSON.stringify(b),`${m}: ${JSON.stringify(a)} (기대 ${JSON.stringify(b)})`),K=DUN_KEYS;
   const realNow=Date.now,realSave=save;let shift=0;const setNow=t=>{Date.now=()=>t;clkGap=t-performance.now();clkOff=0},D0=Date.UTC(2026,5,10,3);
   const strong=()=>{S.level=2000;for(const u of['atk','hp','reg'])S.lv[u]=40000;recalc();hp=D.maxHp};
   const reset=()=>{setNow(D0);clkOk=true;S=fresh();buffs=[];allies=[];cds={};fxcd={};hst={};dg=null;dungeon=false;down=0;inv=nul=barrier=mana=0;D=null;recalc();giveGifts();recalc();hp=D.maxHp;moveTo(1);for(const i of['dun','dund','dunres'])$(i).close()};
   const fight=()=>{let t=0;while(dg&&t<200){step(.05);t+=.05}return t};
   // 설정과 공식
   eq([DUN.dungeonTypes,DUN.difficultyTypes,DUN.stagesPerDifficulty,DUN.maxStagePerDungeon,DUN.totalDungeonStages,DUN.dailyAttemptsPerDungeon],[4,3,1000,3000,12000,5],'규모');eq(K.length*DUN_DIFF.length*DUN.stagesPerDifficulty+STAGES,14000,'전체 스테이지');
   eq([1,1000,1001,2000,2001,3000].map(dShard),[5,104,105,204,205,304],'조각');eq([1,1001,2001].map(dGold),[1000,Math.floor(1000*1.005**1000*2),Math.floor(1000*1.005**2000*4)],'골드');
   for(const l of DUN.equipmentRates.flat())A(Math.abs(l.reduce((a,b)=>a+b)-100)<1e-9,'확률 합계');for(const b of DUNGEONS.equipment.boss)for(const k of['weapon','armor'])A(!b[k]||TEMPLATE[b[k]]?.slot===k,b.n);
   for(const k of K)for(let G=2;G<=3000;G++){const a=dScale(k,G-1),b=dScale(k,G);for(const x in a)A(b[x]>a[x]&&b[x]<1e30,'능력치 상승 '+G);A(dGold(G)>=dGold(G-1)&&dShard(G)>=dShard(G-1)&&dLevel(G)>=dLevel(G-1)&&dLevel(G)<=2000,'보상 상승 '+G)}
   A(Math.abs(dScale('gold',1001).hp/dScale('gold',1000).hp-1.008*1.5*dungeonTune(1001)[0]/dungeonTune(1000)[0])<1e-9,'난이도 배율은 겹치지 않는다');eq([999,1000,1001,2000,2001].map(G=>[dDiff(G),dStage(G)]),[[0,999],[0,1000],[1,1],[1,1000],[2,1]],'번호');
   eq([1,1000,1001,1335,1668,2000,2001,2500,2501,3000].map(dTier),[0,0,1,2,3,3,4,4,5,5],'보스 초월 패시브');
   // 장비 등급: 12개 구간을 실제 보상으로 굴려 본다
   for(let d=0;d<3;d++)for(let q=0;q<4;q++){const n=[0,0,0,0,0,0],G=d*1000+q*250+7;for(let i=0;i<12000;i++)n[pick([0,1,2,3,4,5],r=>dRates(G)[r])]++;n.forEach((c,r)=>{const w=DUN.equipmentRates[d][q][r]/100;A(Math.abs(c/12000-w)<=4.6*Math.sqrt(w*(1-w)/12000),`확률 ${G} ${r}`)})}
   // 실제 전투: 세 던전 1스테이지. 잡는 동안에는 아무것도 얻지 못하고, 깨면 보상과 횟수와 기록이 함께 바뀐다
   for(const k of K){reset();strong();S.best=30;moveTo(7);killed=9;const g0=S.gold,i0=S.items.length,e0=S.exp,st=S.stone;A(enterDun(k).ok&&dungeon&&S.dun.active.g===1,'입장');eq(S.dun[k].left,5,'입장으로는 줄지 않는다');A(enterDun('gold').error&&sweep(k,1).error&&!pickStage(3),'동시에 들어갈 수 없다');
    let seen=0;while(dg){step(.05);if(dg){seen=Math.max(seen,dg.killed);eq([S.gold,S.items.length,S.exp,S.stone],[g0,i0,e0,st],'처치 보상 없음')}}
    A(seen>=(k==='gold'?30:0),'처치 수');eq([S.dun[k].left,S.dun[k].best,S.dun[k].clears,S.dun.active,S.stage,killed,dungeon],[4,1,1,null,7,9,false],'클리어 '+k);A($('dunres').open&&/DUNGEON CLEAR/.test($('dunrb').textContent),'결과 창');
    if(k==='gold')eq([S.gold-g0,S.income.dungeon],[1000,1000],'골드 보상');if(k==='equipment'){eq(S.items.length-i0,3,'장비 3개');A(S.items.slice(-3).every(i=>i.acquisitionSource==='equipmentDungeon'&&okItem(i)),'장비 출처')}if(k==='hero')eq(Object.values(S.hero.own).reduce((a,o)=>a+o.p,0),5,'조각 5개');if(k==='pet')A(S.pet.items.length===3&&S.pet.items.every(x=>x.src==='petDungeon'),'펫 3마리');
    for(const x of K)if(x!==k)eq([S.dun[x].best,S.dun[x].left],[0,5],'다른 던전은 그대로');eq(JSON.parse(localStorage.getItem(KEY)).dun[k].best,1,'저장')}
   // 난이도가 바뀌는 곳: 해금, 소탕 대상, 마지막 스테이지
   reset();strong();S.dun.gold.best=999;eq(dunState('gold'),{per:[999,0,0],open:0,next:1000},'Normal 999');enterDun('gold');fight();eq(dunState('gold'),{per:[1000,0,0],open:1,next:1001},'Nightmare 해금');A(/Nightmare 해금/.test($('dunrb').textContent),'해금 연출');$('dunres').close();
   let q=sweep('gold',1);eq([q.G,q.gold,S.dun.gold.best],[1000,dGold(1000),1000],'새 난이도 전에는 이전 난이도를 소탕');enterDun('gold');A(dg.d===1&&dg.total===40,'Nightmare 입장');fight();eq(sweep('gold',1).G,1001,'새 난이도 소탕');
   for(const [b,open,next] of[[1999,1,2000],[2000,2,2001],[2999,2,3000],[3000,2,0]]){S.dun.hero.best=b;const s=dunState('hero');eq([s.open,s.next],[open,next],'해금 '+b)}A(enterDun('hero').error,'3,000 뒤에는 도전이 없다');eq(dunState('equipment').open,0,'던전마다 따로 해금');
   S.dun.hero.best=2999;S.dun.hero.left=1;A(enterDun('hero').ok,'Hell 1000');fight();A(S.dun.hero.best===3000&&/던전 완전 정복/.test($('dunrb').textContent),'완전 정복');
   // 실패: 죽음, 시간 초과, 포기. 횟수, 보상, 기록 모두 그대로
   for(const how of['die','time','exit']){reset();S.dun.equipment.best=1500;const g0=S.gold;enterDun('equipment');if(how==='die'){fight()}else if(how==='time'){strong();foes=[];dg.time=.2;run=9;fight()}else $('dunexit').onclick();
    eq([dungeon,S.dun.equipment.left,S.dun.equipment.best,S.gold,S.items.length,S.dun.active,S.dun.equipment.claims.length],[false,5,1500,g0,0,null,0],'실패 '+how);A(/DUNGEON FAILED.*횟수는 줄지 않았어요/s.test($('dunrb').textContent)&&!$('dunrb').querySelector('[data-go]').disabled,'실패 창')}
   // 제한 시간은 게임 시간
   reset();strong();enterDun('gold');eq(dg.time,90,'90초');step(.05);A(Math.abs(dg.time-89.95)<1e-9,'게임 시간');leaveDun();enterDun('hero');eq(dg.time,60,'60초');
   // 소탕: 여러 번, 횟수, 비활성 조건, 가방이 찬 경우
   reset();A(!canSweep('gold',1)&&sweep('gold',1).error,'클리어 전에는 소탕 불가');S.dun.gold.best=S.dun.equipment.best=S.dun.hero.best=2100;q=sweep('gold',5);eq([q.gold,S.dun.gold.left,S.dun.gold.best,S.dun.gold.sweeps],[5*dGold(2100),0,2100,5],'5회 소탕');A(sweep('gold',1).error&&enterDun('gold').error,'횟수 없음');
   q=sweep('equipment',2);eq([q.items.length,S.dun.equipment.left],[14,3],'장비 소탕');A(new Set(q.items.map(i=>i.instanceId)).size===14&&q.items.every(i=>i.itemLevel===dLevel(2100)&&T(i).r>1),'장비 등급');A(sweep('equipment',5).error,'남은 횟수보다 많이는 불가');while(room()>0)S.items.push(makeItem({slot:'armor',rarity:0,level:1}));q=sweep('equipment',3);A(q.boxed===21&&S.box.length===21,'임시 보관함');
   q=sweep('hero',5);eq([q.heroes.length,Object.values(S.hero.own).reduce((a,o)=>a+o.p,0),Object.entries(S.hero.own).filter(([id,o])=>id!=='human_M'&&o.open).length],[5,5*dShard(2100),0],'조각 소탕');
   // 저장이 안 되면 전부 되돌리고, 같은 도전 번호로는 두 번 받지 못한다
   reset();S.dun.gold.best=S.dun.equipment.best=S.dun.hero.best=S.dun.pet.best=50;const b0=JSON.stringify({...S,t:0});save=()=>false;for(const k of K)A(sweep(k,1).error,'저장 실패');A(enterDun('gold').error&&!dungeon,'입장 저장 실패');eq(JSON.stringify({...S,t:0}),b0,'되돌리기');save=realSave;
   A(!dunPay('gold',51,1,'same',{hero:''}).error&&dunPay('gold',51,1,'same',{hero:''}).error,'중복 지급');eq([S.gold,S.dun.gold.left],[dGold(51),4],'한 번만');
   // 영웅 보스: 24명이 같은 확률, 같은 종족의 남녀는 능력치가 같고, 플레이어의 성장과 관계없다
   reset();save=()=>true;S.dun.hero.best=2999;const cnt={};for(let i=0;i<4800;i++){enterDun('hero');cnt[dg.hero]=(cnt[dg.hero]??0)+1;leaveDun()}A(Object.keys(cnt).length===24&&Object.values(cnt).every(n=>n>130&&n<275),'영웅 확률');
   const mk=(h,G)=>{S.dun.hero.best=G-1;enterDun('hero');dg.hero=h;spawnDun();const e=dg.boss,o=[e.max,e.atk,e.def,e.b.dodge,e.b.s.fx.length,e.b.s.criticalChance];leaveDun();return o};for(const c of Object.keys(HERO_RACE)){eq(mk(c+'_M',2700),mk(c+'_F',2700),'남녀 '+c)}const h0=mk('ogre_M',500);S.hero.own.ogre_M={lv:100,g:5,p:0,open:true};S.hero.on='ogre_M';recalc();eq(mk('ogre_M',500),h0,'내 성장과 무관');A(mk('ogre_M',2700)[0]>h0[0]*1e3,'지옥 보스');
   // 모든 보스가 수치 오류 없이 싸운다
   for(const id of HERO_IDS)for(const G of[900,1900,2900]){reset();save=()=>true;strong();S.level=1;S.lv.atk=1;recalc();S.dun.hero.best=G-1;enterDun('hero');dg.hero=id;for(let i=0;i<400&&dg;i++){step(.05);if(dg&&dg.boss){hp=D.maxHp;dg.boss.hp=Math.max(dg.boss.hp,dg.boss.max*(i%80<40?.9:.2));A([dg.boss.hp,dg.boss.b.barrier,dg.boss.b.mana,hp].every(Number.isFinite),'보스 수치 '+id)}}A(dg,'전투 유지 '+id+down);leaveDun()}save=realSave;
   // 한국 시간 0시 초기화
   reset();A(kstDay(Date.UTC(2026,0,1,14,59,59))+1===kstDay(Date.UTC(2026,0,1,15)),'한국 0시');const mid=Date.UTC(2026,5,10,15);setNow(mid-1000);eq(untilReset(),'00:00:01','남은 시간');S.dun.gold.best=9;sweep('gold',5);dunDay();eq(S.dun.gold.left,0,'자정 전');
   S.dun.hero.left=2;strong();enterDun('hero');setNow(mid+1000);dunDay();eq([S.dun.gold.left,S.dun.hero.left],[5,5],'자정이 지나면 바로 5회, 이월 없음');fight();eq([S.dun.hero.best,S.dun.hero.left],[1,5],'자정 전에 시작한 도전은 어제 횟수');
   // 기기 시계를 앞으로 돌려도 서버 시간이 기준이다
   reset();Date.now=realNow;await syncClock();S.dun=freshDun();S.dun.gold.best=9;sweep('gold',5);Date.now=()=>realNow()+3*864e5;await syncClock();A(clkOk&&Math.abs(clkOff+3*864e5)<12e4&&S.dun.gold.left===0,'기기 시계 조작');Date.now=realNow;await syncClock();
   // 인터넷이 없으면 기기 날짜로 7번까지만
   reset();clkOk=false;let got=0;for(let i=1;i<20;i++){S.dun.gold.left=0;Date.now=()=>D0+i*864e5;clkGap=Date.now()-performance.now();clkOk=false;dunDay();got+=S.dun.gold.left===5}eq(got,7,'확인 못 한 초기화');clkOk=true;setNow(D0+864e5);dunDay();S.dun.gold.left=2;setNow(D0+5*864e5);dunDay();eq(S.dun.gold.left,2,'미리 받은 날은 다시 받지 못한다');setNow(D0+8*864e5);dunDay();eq(S.dun.gold.left,5,'진짜 날짜가 따라오면 정상');
   // 저장 데이터: 진행 중이던 도전은 실패로, 나머지는 그대로. 던전이 없던 저장도 열린다
   reset();S.dun.gold.best=1234;S.dun.gold.left=3;S.dun.hero.best=77;S.dun.equipment.sweeps=8;enterDun('gold');save();let z=load();eq([z.dun.gold.best,z.dun.gold.left,z.dun.hero.best,z.dun.equipment.sweeps,z.dun.active],[1234,3,77,8,null],'다시 열기');
   const old=JSON.parse(localStorage.getItem(KEY));delete old.dun;delete old.income.dungeon;old.gold=55;localStorage.setItem(KEY,JSON.stringify(old));z=load();eq([z.dun.gold.best,z.dun.gold.left,z.gold,z.income.dungeon],[0,5,55,0],'예전 저장');old.dun={day:'x',gold:{best:1e9,left:99,claims:5},hero:null};localStorage.setItem(KEY,JSON.stringify(old));z=load();eq([z.dun.gold.best,z.dun.gold.left,z.dun.hero.left],[3000,5,5],'깨진 저장');
   reset();Date.now=realNow;await syncClock();localStorage.removeItem(KEY);S=fresh();save();return'던전 통과'});console.log(r);
  assert(await p.evaluate(async()=>(await Promise.all(DUN_KEYS.flatMap(k=>[0,1,2].map(async d=>{const i=new Image;i.src=sceneURL(k,d);await i.decode();return i.height===SCENE.far+SCENE.near})))).every(Boolean)));await p.close();
 }

 async function twoway(){ // 양쪽 출현, 대상 선정, 방향, 펫 크기와 자리와 움직임
  const p=await open(PHONE);await p.waitForTimeout(300);
  console.log(await p.evaluate(async()=>{
   window.requestAnimationFrame=()=>0;const A=(c,m)=>{if(!c)throw new Error('실패: '+m)},rnd=Math.random;
   const reset=(g=1)=>{S=fresh();S.auto=false;S.best=g;S.stage=g;D=null;recalc();D.fx=[];D.dodgeChance=D.blockChance=0;D.maxHp=hp=1e30;hst={};foes=[];dead=[];shots=[];vfx=[];dg=null;dungeon=false;killed=0;down=0;bossT=0;act=next=tgt=null;face=1;inv=nul=barrier=mana=0;Math.random=rnd};
   const foe=(x,o={})=>{const e={...mob('goblin','normal',0),hp:1e18,max:1e18,def:0,x:HX+x,...o};foes.push(e);return e};
   // 출현: 절반씩, 화면 밖에서, 마릿수는 그대로
   reset(13);let L=0,n=0,both=0;for(let i=0;i<600;i++){killed=0;spawn();A(foes.length===Math.min(PACK,stageInfo(S.stage).plan?.count??1),'마릿수');const l=foes.filter(e=>side(e)<0).length;L+=l;n+=foes.length;both+=l>0&&l<foes.length;for(const e of foes)A(far(e)-e.w*.5>view()/2-1,'화면 밖 '+e.a)}A(Math.abs(L/n-.5)<.04&&both>400,'절반씩 '+L/n+' '+both);
   for(const q of[5,10,100,500]){S.best=S.stage=q;spawn();A(foes.length===1&&far(foes[0])-foes[0].w*.5>view()/2-1,'보스 하나 '+q)}
   // 접근: 멀어지지도, 영웅을 넘지도 않는다. 같은 쪽끼리는 간격을 둔다
   for(const sp of[1,2,4]){reset(13);S.speed=sp;spawn();for(const e of foes)e.hp=e.max=1e30;const s0=foes.map(side);let was=foes.map(far);for(let i=0;i<900;i++){hp=1e30;step(.05);const now=foes.map(far);now.forEach((d,j)=>A(d<=was[j]+1e-6,'되돌아감 '+[sp,i,j,d,was[j],foes[j].a,foes.length]));was=now}
    A(foes.length===PACK&&foes.every((e,j)=>side(e)===s0[j]&&far(e)>=reach(e)-.01),'선 자리');for(const d of[1,-1]){const l=foes.filter(e=>side(e)===d).map(e=>far(e)-reach(e)).sort((a,b)=>a-b);l.forEach((x,i)=>i&&A(x-l[i-1]>20,'간격 '+l))}}
   // 대상: 치던 적을 끝까지, 다음은 닿는 가장 가까운 적, 없으면 먼저 닿을 적. 영웅은 그쪽을 본다
   reset();const a=foe(-60),b=foe(55);aim();A(tgt===b&&face===1,'가장 가까운 적');b.x=HX+66;aim();A(tgt===b,'치던 적 유지');b.hp=0;foes=[a];aim();A(tgt===a&&face===-1,'다음 적');foes=[];tgt=null;const s1=foe(-200,{v:20}),f1=foe(230,{v:200});aim();A(tgt===f1,'먼저 닿을 적');
   // 방향: 왼쪽 적을 치면 영웅 그림이 뒤집히고, 효과도 왼쪽에 있다
   reset();pupImg('human_M');await PUP.human_M.p;const l1=foe(-60);aim();basicHit(l1);castSkill('S01');render();A(cells.get('hero').flip===true&&vfx.every(v=>v.d===-1&&v.lx===l1.x),'왼쪽 공격');foes=[];foe(60);tgt=null;vfx=[];runT+=1;aim();castSkill('S01');render();A(!cells.get('hero').flip&&vfx.every(v=>v.d===1),'오른쪽 공격');
   {reset();const l=foe(-80),r=foe(80);addVfx(['breath','#ff0000'],[l,r],1);A(vfx.length===2&&vfx[0].d!==vfx[1].d&&vfx.every(v=>v.xs.every(q=>q[0]>HX)),'양쪽 숨결');const h=[l.hp,r.hp];castSkill('S21');A(l.hp<h[0]&&r.hp<h[1],'광역은 양쪽')}
   // 거리는 양쪽이 같다
   for(const d of[1,-1]){reset();const e=foe(d*100);A(inRange(e,200)&&!inRange(e,20),'사거리 '+d)}
   {reset();const e=foe(-150,{k:'mage'});for(let i=0;i<400;i++){hp=1e30;step(.05)}A(Math.abs(far(e)-24-e.w*.36-SHOOT_GAP)<.1,'쏘는 적의 거리');let hit=0;const th=takeHit;takeHit=()=>hit++;for(let i=0;i<200;i++)step(.05);takeHit=th;A(hit>2,'왼쪽에서 쏜 것도 맞는다')}
   // 펫 30종: 설정, 크기, 뼈대, 유형별 높이
   A(PET_IDS.every(i=>{const v=PET_VIS[i];return v&&['ground','fly','hover','swim'].includes(v.mv)&&v.bones.length<=8&&v.bones.every(b=>b.length===6&&b.slice(1).every(x=>x>=0&&x<=1))}),'펫 설정');
   const sig=new Set(PET_IDS.map(i=>JSON.stringify([.3,.9,1.7].map(t=>petBones(i,t,{go:1}).map(x=>x[0].toFixed(3))))));A(sig.size===30,'서로 다른 움직임');A(PET_IDS.filter(i=>PET_VIS[i].mv==='fly').every(i=>PET_VIS[i].bones.some(b=>b[0]==='W')),'비행 펫의 날개');
   {const l=PET_IDS.map(petBody),h=heroH('human_M');A(Math.abs(l.reduce((a,b)=>a+b)/30/h-.15*SPAN/360)<1e-9,'평균 크기');A(Math.min(...l)>h*.15&&Math.max(...l)<h*.38,'크기 폭');for(const o of['ogre_M','dwarf_F']){heroOn=o;A(PET_IDS.every((i,j)=>petBody(i)===l[j]),'영웅이 바뀌어도 같은 크기')}heroOn='human_M'}
   const wear=l=>{S.pet.items=l.map((n,i)=>({id:'q'+i,sp:PET_IDS[n-1],r:i,t:0}));S.pet.slots=[0,1,2,3,4].map(i=>S.pet.items[i]?.id??null);PA={};petKey='';recalc();D.fx=[];D.maxHp=hp=1e30};
   for(const hero of['human_M','ogre_M'])for(const l of[[1,7,8,11,12],[2,9,2,9,2],[3,4,22,3,4],[5,6,5,6,5],[1,2,3,5,20],[13,17,16,23,30]]){reset();heroOn=hero;wear(l);step(.01);const q=petHome;A(q.length===5&&new Set(q.map(o=>o.x+','+o.y)).size===5,'자리 '+l);q.forEach((o,i)=>{A(Math.abs(o.x)+o.Z*.5<=view()/2+1,'화면 안 '+l);A(PET_VIS[PET_IDS[l[i]-1]].mv==='ground'?o.y<0&&Math.abs(o.x)>=38:o.y>=40,'높이 '+l)})}heroOn='human_M';
   // 상태: 달리기 > 대기 > 공격 > 복귀, 공격 한 번에 피해 한 번, 왼쪽 적은 왼쪽을 본다
   for(const sp of[1,2,4]){reset();S.speed=sp;wear([7,2]);foes=[];run=9;for(let i=0;i<20*sp;i++)step(.03);A(PA.q0.st==='RUN'&&PA.q1.st==='FLY'&&PA.q0.go>.8,'달리기 '+PA.q0.st);const e=foe(-70,{v:0});run=0;for(const k in petCd)petCd[k]=9;for(let i=0;i<60*sp;i++){hp=1e30;step(.02)}A(PA.q0.st==='IDLE'&&PA.q1.st==='FLY','대기 '+PA.q0.st+sp);
    let n=0;const st=strike;strike=(e_,m,o)=>{if(o?.pet)n++;return st(e_,m,o)};petCd.q0=.25*sp;let seenA=0,min=0;const y0=PA.q0.x;for(let i=0;i<80*sp;i++){hp=1e30;petCd.q1=9;step(.02);if(PA.q0.st==='ATTACK'){seenA++;A(PA.q0.face===Math.sign(e.x-HX-PA.q0.x),'펫 방향')}}strike=st;A(seenA>3&&n===1,'공격 '+seenA+' 피해 '+n);A(!['ATTACK','RETURN'].includes(PA.q0.st)&&Math.abs(PA.q0.x-petHome[0].x)<8,'복귀 '+PA.q0.st+PA.q0.x)}
   // 튀지 않는다: 한 화면(1/60초 x 4배속)에 움직이는 거리
   reset();S.speed=4;wear([1,2,3,5,7]);for(const k in petCd)petCd[k]=0;let jump=0;for(let i=0;i<1500;i++){const w=Object.values(PA).map(a=>[a.x,a.y]);hp=1e30;for(let j=0;j<4;j++)step(1/60);Object.values(PA).forEach((a,j)=>w[j]&&(jump=Math.max(jump,Math.hypot(a.x-w[j][0],a.y-w[j][1]))))}A(jump<35,'튐 '+jump);
   // 지원 몸짓은 수치를 바꾸지 않는다
   reset();wear([12]);step(.01);const k=JSON.stringify(D);runT+=9;petHelp('def');A(PA.q0.st==='DEFEND'&&JSON.stringify(D)===k,'방어 몸짓');render();
   S=fresh();save();return'양방향 전투와 펫 움직임 통과'}));await p.close();
 }

 async function monsters(){ // 몬스터 50종의 배치, 그림, 고유 특성과 영웅 동작
  const p=await open(PHONE);await p.waitForTimeout(300);
  console.log(await p.evaluate(async()=>{
   window.requestAnimationFrame=()=>0;const A=(c,m)=>{if(!c)throw new Error('실패: '+m)},rnd=Math.random,ids=Object.keys(MON).map(Number);
   A(ids.length===50&&new Set(ids.map(i=>MON[i][0])).size===50,'50종');const used=new Set(MON_PLACE.flat());A(ids.every(i=>used.has(i)),'안 나오는 몬스터: '+ids.filter(i=>!used.has(i)));
   for(const i of ids){pupImg(i);await PUP[i].p;A(PUP[i].ok,'그림 '+i)}for(const id of HERO_IDS){pupImg(id+'_p');await PUP[id+'_p'].p;A(PUP[id+'_p'].ok,'초상화 '+id);pupImg(id);await PUP[id].p;const o=PUP[id],F=HERO_FRAMES[id];A(o.ok,'시트 '+id);for(const k in F.f)for(const [x,y,w,h,ax,ay] of F.f[k])A(x>=0&&y>=0&&x+w<=o.i.width&&y+h<=o.i.height&&ax>0&&ax<w&&ay>0&&F.k[k]>=1,'장 좌표 '+id+' '+k);for(const k in HERO_ANIM)A(F.f[k]||HERO_ALT[id]?.[k],'없는 동작 '+id+' '+k)}
   WORLDS.forEach((w,c)=>[...w.mobs,w.mid,w.boss,w.final].forEach((m,j)=>A(mob(m[0],'normal',0,m[1]).a===MON_PLACE[c][j],'배치 '+c+' '+m[1])));
   const base=()=>{S=fresh();D=null;recalc();D.dodgeChance=D.blockChance=0;D.maxHp=hp=1e30;hst={};foes=[];dead=[];dg=null;inv=nul=barrier=mana=0},foe=a=>{const e={...mob('goblin','boss',0,MON[a][0]),x:HX+60,hp:100,max:100};foes=[e];return e};
   // 평균 피해는 기본 공격과 5% 안에서 같다(기습의 첫 공격 제외)
   base();const avg=a=>{const e=foe(a);e.first=true;let t=0;const th=takeHit;takeHit=r=>{t+=r};try{for(let i=0;i<4000;i++)foeHit(e)}finally{takeHit=th}return t/4000/e.atk};
   for(const a of ids){const v=avg(a),r=MON[a][4]==='rage';A(Math.abs(v-(r ? .9:1))<.05,'평균 피해 '+a+' '+v)}
   let e=foe(20);e.hp=59;foeTick(e,.1);foeTick(e,.1);A(foes.length===3&&foes.slice(1).every(f=>f.a===16&&f.kind==='normal'),'소환은 한 번');
   e=foe(17);e.hp=50;foeTick(e,1);A(Math.abs(e.hp-50.4)<1e-9,'재생');e=foe(8);foes.push({...e,hp:50});foeTick(e,3.1);A(foes[1].hp===52&&e.hp===100,'동료 회복');e=foe(18);e.hp=50;foeHit(e);A(e.hp===54,'흡혈');
   const dmg=(i,on)=>{e=foe(i);if(!on)e.a=0;e.hp=e.max=1e9;e.def=D.attack;return strike(e,1,{proc:true,flat:true,nocrit:true})};D.armorPenetration=0;
   for(const i of[7,26,27])A(Math.abs(dmg(i,1)/dmg(i,0)-2/(1+MON[i][5]))<1e-9,'갑옷 '+i);
   Math.random=()=>0;for(const a of[2,19,35]){hst={};foeHit(foe(a));A(hst[MON[a][5]],'상태이상 '+a)}Math.random=rnd;
   // 영웅: 24명 모두 어떤 동작에서도 몸은 한 칸뿐이고 비어 있지 않다
   for(const id of HERO_IDS){base();S.hero.on=id;S.hero.own[id]={lv:1,g:5,p:0,open:true};pupImg(id);await PUP[id].p;foe(50);for(const k of Object.keys(HERO_ANIM)){act=null;down=k==='death'?.5:0;if(k==='run'){dead=[];foes=[]}else foe(50);if(!['idle','run','death'].includes(k)){A(play(k),'시작 '+k);act.t=act.T*.6}render();if(!pg)continue;
    const c=cells.get('hero');A(c&&c.c.length===3&&c.k===k&&cells.size===(k==='run'?1:2),'칸 '+id+' '+k);if(k!=='idle'&&k!=='ultimate')continue;const [x,y,w,h]=c.c[2],t=document.createElement('canvas');t.width=w;t.height=h;const q=t.getContext('2d');q.drawImage(PB,x,y,w,h,0,0,w,h);const d=q.getImageData(0,0,w,h).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>128;A(n>w*h*.12,'빈 칸 '+id+' '+k+' '+n/w/h)}}
   // 우선순위: 궁극기 중에는 공격과 피격이 끼어들지 못하고, 스킬은 공격을 덮는다
   base();down=0;act=null;foe(50);play('attack');A(play('cast')&&act.k==='cast'&&!play('attack')&&!play('hit')&&play('ultimate')&&!play('cast')&&act.k==='ultimate','우선순위');act=null;
   // 공격 속도와 피해량은 동작 전과 같다: 닿는 장에서 숫자가 뜨고, 더블은 2번, 트리플은 3번
   for(const [n,k] of[[1,'attack'],[2,'double'],[3,'triple']])for(const sp of[1,2,4]){base();S.speed=sp;S.auto=false;e=foe(50);e.hp=e.max=1e30;e.v=0;e.x=HX+reach(e);D.fx=[];D.criticalChance=D.comboChance=D.extraHitChance=D.areaRange=0;D.weapon='physical';D.perk.extra={};D.triple=n===3?1:0;D.double=n===2?1:0;next=act=null;nums=[];atkT=1/D.attackSpeed;let hits=0,seen=0;const st=strike;strike=(...a)=>{hits++;A(act?.k===k&&Math.floor(act.t/act.T*act.n)===HERO_FRAMES[S.hero.on].hit[k][0],'닿는 장 '+k+' '+sp+'배 '+act?.k);return st(...a)};
    try{for(let i=0;i<Math.round(10/D.attackSpeed/.01)-1;i++){step(.01);for(const m of nums)if(!(m.d>0)&&!m.z0&&/^\D*\d/.test(m.s)&&m.c==='#fff'){m.z0=1;seen++}}}finally{strike=st}A(hits===9*n||hits===10*n,'타격 수 '+k+' '+hits);A(seen>=hits-n&&seen<=hits,'숫자 수 '+seen+'/'+hits)}
   // 출전을 바꾸면 새 그림이 올 때까지 앞 영웅 하나만 보이고, 온 뒤에는 새 영웅 하나만 보인다
   base();down=0;act=next=null;S.hero.own.elf_M={lv:1,g:0,p:0,open:true};pupImg('human_M');await PUP.human_M.p;foe(50);render();delete PUP.elf_M;S.ult.gauge=33;const keep=[S.stage,S.gold,S.level,JSON.stringify(S.gear)];A(setHero('elf_M').ok,'교체');render();A(cells.get('hero').id==='human_M','기다리는 동안');await PUP.elf_M.p;render();A(cells.get('hero').id==='elf_M'&&cells.size===2&&S.ult.gauge===33&&JSON.stringify(keep)===JSON.stringify([S.stage,S.gold,S.level,JSON.stringify(S.gear)]),'교체 뒤');
   for(const k in PUP)PUP[k].at-=9e3;dropHeroes();A(Object.keys(PUP).filter(k=>HERO_FRAMES[k]).join()==='elf_M','안 쓰는 그림 내리기');
   S=fresh();save();return'몬스터 50종과 영웅 24명 동작 통과'}));await p.close();
 }

 async function pets(){ // 펫: 30종 x 6등급, 효과, 상한, 전투, 소환, 합성, 자동 장착, 던전 보상, 난이도 보정, 저장
  const p=await open(PHONE);await p.waitForTimeout(300);
  console.log(await p.evaluate(()=>{
   window.requestAnimationFrame=()=>0;const A=(c,m)=>{if(!c)throw new Error('실패: '+m)},eq=(a,b,m)=>A(JSON.stringify(a)===JSON.stringify(b),`${m}: ${JSON.stringify(a)} (기대 ${JSON.stringify(b)})`),near=(a,b,m,t=1e-6)=>A(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${m}: ${a} (기대 ${b})`),rnd=Math.random;
   const reset=()=>{S=fresh();buffs=[];allies=[];cds={};fxcd={};hst={};petCd={};petRest();ult=null;ultIn=null;D=null;recalc();hp=D.maxHp;moveTo(1);dungeon=false;dg=null;down=0;inv=nul=barrier=mana=0;summonBusy=false};
   const add=(no,r=0,o={})=>{const q={...makePet(r,'t',PET_IDS[no-1]),...o};S.pet.items.push(q);return q},wear=(...l)=>{const x=l.map(([n,r=0])=>add(n,r));eq(setDeck([...x.map(q=>q.id),null,null,null,null,null].slice(0,5)),{ok:true},'장착');return x};
   const foe=(o={})=>{const e={...mob('slime','normal',0),hp:1e15,max:1e15,def:0,x:HX+60,...o};foes=[e];return e},full=()=>{Storage.prototype.setItem=()=>{throw new Error('full')}},set=Storage.prototype.setItem,okay=()=>Storage.prototype.setItem=set;
   // 데이터: 기획 수치
   eq([PET_IDS.length,Object.values(PETS).filter(q=>q.type==='atk').length,Object.values(PETS).filter(q=>q.type==='def').length,new Set(Object.values(PETS).map(q=>q.n)).size],[30,10,10,30],'30종');eq([PETCFG.petSummonSingleCost,PETCFG.petSummonTenCost,PETCFG.petSummonRates],[100,800,[45,30,15,7,2.7,.3]],'소환 설정');
   eq(PET_LIST.slice(0,10).map(x=>[Math.round(x[5].dmg*100),x[5].hits??1,x[5].cd]),[[120,1,5],[180,1,7],[350,1,9],[180,1,7],[240,1,8],[320,1,10],[250,1,7],[70,5,8],[180,1,10],[300,1,10]],'공격 펫');
   for(const id of PET_IDS)for(let r=0;r<6;r++){const i=petInfo({sp:id,r}),txt=petSkillText({sp:id,r});eq(i.lines.length,r,'옵션 수 '+id+r);A(!/undefined|NaN/.test(txt+i.lines.join())&&txt.length>8,'설명 '+id+r+txt+i.lines);for(const k in i.amp)A(Number.isFinite(i.amp[k])&&(k in OPTION||['physCut','petGold','rarityLuck'].includes(k)),'능력치 '+k);A(i.cd>=0&&(!i.hit||i.cd>2),'대기시간')}
   near(petInfo({sp:'P01',r:5}).hit.dmg,1.2*8.5*1.32,'공격 등급 배율');near(petInfo({sp:'P13',r:4}).amp.blockChance,3*2.2,'방어 등급 배율');eq(JSON.stringify(petInfo({sp:'P07',r:4})),JSON.stringify(petInfo({sp:'P07',r:4})),'같은 종류와 등급은 같은 능력');
   // 상시 효과: 장착하면 붙고 빼면 사라진다. 다섯 마리까지, 종류 중복 금지
   for(const [n,k,f] of[[11,'defense',x=>x*1.08],[12,'maxHp',x=>x*1.1],[13,'blockChance',x=>x+3],[16,'defense',x=>x*1.06],[17,'damageReduction',x=>100-(100-x)*.97],[20,'dodgeChance',x=>x+3],[29,'cooldownReduction',x=>x+5],[30,'criticalDamage',x=>x+5]]){reset();S.gear={};const i=makeItem({slot:'armor',rarity:2,level:9});S.items=[i];S.gear.armor=i.instanceId;recalc();const a=D[k],q=wear([n]);near(D[k],f(a),'효과 '+n);setDeck([null,null,null,null,null]);near(D[k],a,'해제 '+n)}
   reset();wear([1],[2],[3],[4],[5]);A(wearPet(add(6)).error,'여섯 번째');const b0=S.pet.slots.join(),dup=add(1,3);eq(wearPet(dup),{ok:true},'같은 종류는 교체');A(S.pet.slots.filter(Boolean).length===5&&S.pet.slots.includes(dup.id),'교체');A(setDeck([dup.id,b0.split(',')[0],null,null,null]).error,'중복 종류');
   full();const s1=JSON.stringify(S.pet);A(setDeck([null,null,null,null,null]).error&&JSON.stringify(S.pet)===s1,'장착 저장 실패');okay();
   // 상한
   reset();const cap=petSum([Object.fromEntries(Object.keys(PETCFG.caps).map(k=>[k,999]))]);eq(cap,PETCFG.caps,'펫 상한');recalc();const z=amplify({...D,fx:[],hits:[]},{dodgeChance:999,damageReduction:999,blockChance:999,cooldownReduction:999});eq([z.dodgeChance,z.damageReduction,z.blockChance,z.cooldownReduction],[85,90,75,50],'최종 상한');
   const mix={공격:[1,3,5,6,10],방어:[12,14,16,17,18],버프:[21,22,26,27,29],혼합:[6,10,16,18,27]};for(const k in mix){reset();wear(...mix[k].map(n=>[n,5]));for(const q of S.pet.slots)petCd[q]=0;foe();hp=D.maxHp/2;petAct();const b=petBonus(deck(),false,petBuffs);for(const c in PETCFG.caps)A((b[c]??0)<=PETCFG.caps[c],'상한 '+k+c);A(D.damageReduction<=90&&D.dodgeChance<=85&&Number.isFinite(D.attack),'최종 '+k)}
   // 공격 펫 피해 = 최종 공격력 x 기술 배율 x 등급 배율. 슬래쉬나 다른 타격을 부르지 않는다. 적이 없으면 쏘지 않는다
   Math.random=()=>.999;for(const r of[0,3]){reset();const [q]=wear([3,r]);petCd[q.id]=0;foes=[];petAct();eq(petCd[q.id],0,'적이 없으면 대기');const e=foe();petAct();near(1e15-e.hp,D.attack*3.5*[1,,,3.5][r]*(r?1.16:1),'단일 공격 '+r);A(petCd[q.id]>8,'대기시간');const h=e.hp;petAct();eq(e.hp,h,'대기 중')}
   reset();S.lv.TripleSlashLevel=1000;recalc();{const [q]=wear([8]);petCd[q.id]=0;const e=foe();let n=0;const o=hurt;hurt=(...a)=>{n++;return o(...a)};petAct();hurt=o;eq(n,5,'다섯 번만, 트리플 슬래쉬 없음');near(1e15-e.hp,D.attack*3.5,'연타')}
   {reset();const [q]=wear([1]);petCd[q.id]=0;foes=[1,2,3,4,5].map(i=>({...mob('slime','normal',0),hp:1e9,max:1e9,x:HX+i*30}));petAct();eq(foes.filter(e=>e.hp<1e9).length,3,'최대 3명')}
   {reset();const [q]=wear([10]);petCd[q.id]=0;const e=foe();petAct();A(e.st.burn?.t>3,'화상');near(e.st.burn.d,D.attack*.4,'화상 피해')}
   // 방어, 버프 펫
   {reset();const [q]=wear([14]);petCd[q.id]=0;foe();petAct();near(barrier,D.maxHp*.08,'보호막 8%');petCd[q.id]=0;petAct();near(barrier,D.maxHp*.08,'겹치지 않는다')}
   {reset();const [q]=wear([24]);petCd[q.id]=0;foe();hp=D.maxHp;petAct();eq(petCd[q.id],0,'체력이 가득이면 아낀다');hp=D.maxHp*.5;petAct();near(hp,D.maxHp*.6,'회복 10%')}
   {reset();const [q]=wear([27]);const a=D.attack;petCd[q.id]=0;foe();petAct();near(D.attack,a*1.15,'공격력 15%');petTick(5.9);near(D.attack,a*1.15,'유지');petTick(.2);near(D.attack,a,'6초 뒤 끝');near(petCd[q.id],15-6.1,'대기시간은 따로')}
   {reset();const [q]=wear([28]);petCd[q.id]=0;foe();hp=D.maxHp*.2;petAct();for(let i=0;i<120;i++)petTick(.05);near(hp,D.maxHp*.32,'6초 동안 12%',.02)}
   {reset();wear([15]);const e=foe({el:null,boss:false});D.defense=D.dodgeChance=D.blockChance=D.damageReduction=0;hp=D.maxHp=1e6;takeHit(100,e);near(1e6-hp,95,'물리 피해 -5%');e.el='cold';hp=1e6;takeHit(100,e);near(1e6-hp,100,'속성 피해는 그대로')}
   // 사냥 골드: 몬스터와 오프라인에만
   reset();S.best=20;const gk=()=>{const e=foe({kind:'normal'}),g=S.gold;hurt(e,1e99);return S.gold-g},g0=gk(),t0=tapGold(),f0=reward(20),o0=offlineGold(3600);wear([25],[30]);near(gk(),g0*1.2,'사냥 골드 20%');eq([tapGold(),reward(20)],[t0,f0],'터치, 최초 클리어는 그대로');A(Math.abs(offlineGold(3600)/o0-1.2)<.01,'오프라인 골드 '+offlineGold(3600)/o0);
   // 오프라인: 마지막 펫 조합의 힘을 반영한다. 스테이지, 기록, 게이지, 펫은 그대로
   reset();S.best=S.safe=50;S.stage=50;S.hunt=.3;S.lv.atk=60;recalc();const w0=offlineGold(3600),h0=S.hunt;wear([6,5],[10,5]);A(S.hunt>h0&&offlineGold(3600)>w0,'공격 펫이 사냥 속도에 반영');S.ult.gauge=33;S.t=Date.now()-3600e3;killed=7;const keep=()=>JSON.stringify([S.stage,S.best,S.safe,S.ult.gauge,S.pet.items.length]),k0=keep();welcome();eq(keep(),k0,'오프라인 뒤 상태');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
   // 소환
   Math.random=rnd;reset();S.gold=99;A(summonPet(1).error&&S.gold===99,'골드 부족');S.gold=1000;const r10=summonPet(10);A(r10.items.length===10&&S.gold===200&&S.pet.items.length===10&&S.paid.pet===10&&S.pet.sums.length===1&&S.pet.slots.every(x=>!x),'10회, 자동 장착 없음');A(summonPet(1).error,'중복 클릭');summonBusy=false;eq(summonPet(1).cost,103,'오르는 가격');summonBusy=false;eq(load().pet.items.length,11,'저장');
   S.gold=1e4;full();const s0=JSON.stringify([S.pet,S.paid,S.stats]);A(summonPet(10).error&&S.gold===1e4&&JSON.stringify([S.pet,S.paid,S.stats])===s0,'소환 되돌리기');okay();S.pet.items=Array.from({length:995},()=>makePet(0));A(summonPet(10).error&&S.gold===1e4,'보관함 가득');
   {const n=300000,c=[0,0,0,0,0,0],w={};for(let i=0;i<n;i++)c[rollRarity('summon')]++;for(let i=0;i<60000;i++){const q=makePet(0);w[q.sp]=(w[q.sp]??0)+1}PETCFG.petSummonRates.forEach((x,r)=>A(Math.abs(c[r]/n-x/100)<4.6*Math.sqrt(x/100/n),'확률 '+r));A(Object.values(w).length===30&&Object.values(w).every(x=>Math.abs(x/2000-1)<.12),'30종 같은 확률')}
   // 합성: 등급만 같으면 된다. 보호 대상, 되돌리기
   reset();for(let r=0;r<5;r++){S.pet.items=[];const l=[1,12,25,1,7].map(n=>add(n,r)),q=fusePets(l);A(q.fused===1&&S.pet.items.length===1&&S.pet.items[0].r===r+1&&S.gold===0,'합성 '+r)}const bad=(l,m)=>{const b=JSON.stringify(S.pet);A(fusePets(l).error&&JSON.stringify(S.pet)===b,m)};
   const five=r=>[1,2,3,4,5].map(n=>add(n,r)),l5=five(0);bad(l5.slice(0,4),'재료 부족');bad([...l5.slice(0,4),l5[0]],'같은 펫 두 번');bad([...l5.slice(0,4),add(6,1)],'다른 등급');bad(five(5),'유물');l5[0].lock=true;bad(l5,'잠금');l5[0].lock=false;l5[0].fav=true;bad(l5,'즐겨찾기');l5[0].fav=false;wearPet(l5[0]);bad(l5,'장착 중');dropPet(l5[0]);bad([...l5.slice(0,4),makeItem({slot:'weapon',rarity:0,level:1})],'장비는 섞을 수 없다');petFuseBusy=true;bad(l5,'중복 클릭');petFuseBusy=false;full();bad(l5,'합성 저장 실패');okay();
   reset();const safe=[add(1,0,{lock:true}),add(2,0,{fav:true}),add(3,0)];wearPet(safe[2]);for(let i=0;i<127;i++)add(1+i%30,0);const pl=petPlan(4),n0=S.pet.items.length,late=add(9,0),had=new Set(S.pet.items.filter(x=>x!==late).map(x=>x.id)),fz=autoFusePets(4,had);A(safe.every(x=>petById(x.id))&&petById(late.id),'보호');eq([fz.used,fz.fused],[pl.used,pl.times],'예상과 같다');eq([0,1,2,3,4,5].map(r=>S.pet.items.filter(x=>x.r===r&&!safe.includes(x)&&x!==late).length),[2,0,0,1,0,0],'낮은 등급부터 이어서');eq(pl.made,[0,0,0,1,0,0],'예상 결과');
   reset();S.gold=1e9;for(let i=0;i<20;i++){summonPet(10);summonBusy=false}S.t-=36e5;save();for(let i=0;i<100;i++)loop(performance.now()+i*16);A(S.pet.items.length===200&&load().pet.items.length===200&&!S.pet.fusions&&S.pet.slots.every(x=>!x),'저절로 합성, 장착하지 않는다');
   // 자동 장착: 방식별, 등급만 보지 않기, 중복 없음
   reset();S.level=60;S.best=S.safe=40;S.stage=41;S.lv.atk=S.lv.hp=S.lv.reg=90;recalc();for(let n=1;n<31;n++)add(n,2);const count=(m,t)=>bestPets(m).next.filter(id=>PETS[petById(id).sp].type===t).length,got={};for(const m in PET_MODES){const q=bestPets(m);eq(q.next.filter(Boolean).length,5,'다섯 마리 '+m);eq(new Set(q.next.map(id=>petById(id).sp)).size,5,'중복 없음');A(q.gain>1,'좋아진다');got[m]=q.next.join()}
   A(count('attack','atk')>=3,'공격 방식 '+count('attack','atk'));A(count('survive','def')>=2,'생존 방식');A(bestPets('gold').next.some(id=>['P25','P30'].includes(petById(id).sp)),'골드 방식');const g5=add(13,5);A(!bestPets('attack').next.includes(g5.id),'등급만 보고 고르지 않는다');setDeck(bestPets('all').next);eq([...bestPets('all').next].sort(),[...S.pet.slots].sort(),'한 번이면 끝');
   // 펫 던전 보상과 30종 보스
   reset();S.dun.pet.best=2100;const n1=S.pet.items.length,sw=sweep('pet',2);eq([sw.pets.length,S.pet.items.length-n1,S.dun.pet.left],[14,14,3],'Hell 소탕 2회');A(sw.pets.every(x=>x.r>1&&x.src==='petDungeon'),'Hell 등급');document.querySelectorAll('dialog[open]').forEach(d=>d.close());const sv=save;save=()=>true;const seen={};S.dun.pet.best=5;for(let i=0;i<3000;i++){enterDun('pet');seen[dg.pet]=(seen[dg.pet]??0)+1;leaveDun()}A(Object.keys(seen).length===30&&Object.values(seen).every(x=>x>55&&x<150),'보스 30종 같은 확률');
   S.lv.hp=S.lv.reg=9000;S.lv.atk=1;recalc();for(const id of PET_IDS)for(const G of[500,1500,2500]){S.dun.pet.best=G-1;enterDun('pet');dg.pet=id;dg.pick=petBoss(id);for(let i=0;i<200&&dg;i++){step(.05);if(dg?.boss){hp=D.maxHp;A([dg.boss.hp,dg.boss.b.barrier,dg.boss.atk].every(Number.isFinite),'보스 '+id)}}render();if(dg)leaveDun()}save=sv;
   // 난이도 보정: 기획 배율, 매끄러움, 한 번만, 펫과 무관
   eq([50,200,500,1000].map(g=>stageTune(g)[0]),[1,20,200,400],'일반 스테이지');eq([1,5,50].map(g=>dungeonTune(g)[0]),[1,3e3,3e9],'던전');for(const f of[stageTune,dungeonTune]){const [h,a,d]=f(500);A(Math.abs(a/h**.5-1)<1e-9&&Math.abs(d/h**.3-1)<1e-9,'공격력과 방어력은 체력을 따라간다')}for(let g=2;g<=2000;g++)A(stageTune(g)[0]/stageTune(g-1)[0]<1.035,'급등 없음 '+g);
   reset();S.stage=850;const m0=mob('goblin','normal',0),T0=STAGE_TUNE.splice(0);STAGE_TUNE.push([1,1,1,1],[2000,1,1,1]);const m1=mob('goblin','normal',0);STAGE_TUNE.splice(0,9,...T0);eq([m0.max/m1.max,m0.atk/m1.atk,m0.def/m1.def].map(x=>+x.toFixed(6)),stageTune(850).map(x=>+x.toFixed(6)),'기존 공식에 한 번만');wear([6,5]);near(mob('goblin','normal',0).atk,m0.atk,'펫을 장착해도 몬스터는 그대로');
   // 저장: 다시 열기, 깨진 값, 펫이 없던 저장
   reset();const kp=wear([5,4],[12,2]);add(9,1,{lock:true});add(9,1,{fav:true});S.pet.mode='boss';save();let y=load();eq([y.pet.items,y.pet.slots,y.pet.mode],[S.pet.items,S.pet.slots,'boss'],'다시 열기');const raw=JSON.parse(localStorage.getItem(KEY));raw.pet.items.push({id:kp[0].id,sp:'P01',r:1},{id:'z',sp:'P99',r:1},{id:'q',sp:'P02',r:9},null);raw.pet.slots=[kp[0].id,kp[0].id,'nope',5];localStorage.setItem(KEY,JSON.stringify(raw));y=load();eq([y.pet.items.length,y.pet.slots],[4,[kp[0].id,null,null,null,null]],'깨진 저장');
   delete raw.pet;delete raw.ult;delete raw.bal;delete raw.paid.pet;delete raw.dun.pet;raw.gold=5;raw.stage=raw.best=raw.safe=850;raw.hunt=1;localStorage.setItem(KEY,JSON.stringify(raw));y=load();eq([y.pet,y.ult.gauge,y.paid.pet,y.dun.pet.left,y.gold,y.best,y.bal,+y.hunt.toFixed(3)],[freshPet(),0,0,5,5,850,2,+(1/Math.sqrt(stageTune(850)[0])).toFixed(3)],'예전 저장');
   localStorage.removeItem(KEY);S=fresh();save();return'펫 통과'}));
  assert(await p.evaluate(async()=>(await Promise.all(PET_IDS.map(async id=>{const i=new Image;i.src=petSrc(id);await i.decode();return i.width===384&&i.height===384}))).every(Boolean)));await p.close();
 }

 async function ults(){ // 궁극기 24종: 게이지, 수동 발동, 효과, 던전, 저장
  const p=await open(PHONE);await p.waitForTimeout(300);
  console.log(await p.evaluate(()=>{
   window.requestAnimationFrame=()=>0;const A=(c,m)=>{if(!c)throw new Error('실패: '+m)},eq=(a,b,m)=>A(JSON.stringify(a)===JSON.stringify(b),`${m}: ${JSON.stringify(a)} (기대 ${JSON.stringify(b)})`),near=(a,b,m,t=1e-6)=>A(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${m}: ${a} (기대 ${b})`),rnd=Math.random;
   const reset=(id='human_M',o={lv:1,g:0})=>{S=fresh();S.hero.own[id]={p:0,open:true,...o};S.hero.on=id;buffs=[];allies=[];cds={};fxcd={};hst={};petCd={};petRest();ult=null;ultIn=null;D=null;recalc();hp=D.maxHp;moveTo(1);dungeon=false;dg=null;down=0;inv=nul=barrier=mana=0};
   const foe=(o={})=>({...mob('slime','normal',0),hp:1e18,max:1e18,def:0,atk:0,x:HX+60,...o});
   eq([Object.keys(ULT).sort(),new Set(Object.values(ULT).map(u=>u.n)).size],[[...HERO_IDS].sort(),24],'영웅마다 하나');for(const id of HERO_IDS)for(const o of[{lv:1,g:0},{lv:100,g:5}])A(!/undefined|NaN/.test(ultText(id,o).join())&&ultText(id,o).length,'설명 '+id);
   near(ultInfo('human_M',{lv:1,g:0}).dmg,50,'기본');near(ultInfo('human_M',{lv:100,g:5}).dmg,50*1.99*2.5,'성장');A(HERO_IDS.every(id=>ultInfo(id,{lv:100,g:5}).inv<=10),'무적 10초 이하');
   // 게이지: 종류별 충전, 상한, 영웅·스킬·펫 처치 모두, 한 번만
   for(const [k,v] of Object.entries({normal:2,strong:3,elite:5,mid:15,boss:25,world:40})){reset();const e=foe({kind:k,hp:1});foes=[e];hurt(e,9);hurt(e,9);eq(S.ult.gauge,v,'충전 '+k)}
   reset();S.ult.gauge=99;const e0=foe({hp:1});foes=[e0];strike(e0,1,{pet:true,proc:true,el:'fire'});eq(S.ult.gauge,100,'펫 처치, 상한');
   // 자동으로 나가지 않는다
   reset();S.ult.gauge=100;for(let i=0;i<600;i++){if(!foes.length)foes=[foe()];hp=D.maxHp;step(.05)}eq([S.ult.gauge,S.ult.uses],[100,0],'자동 발동 없음');foes=[];A(!castUlt(),'적이 없으면 안 나간다');S.ult.gauge=99;foes=[foe()];A(!castUlt(),'100% 전');
   // 모든 궁극기: 게이지 0, 연타 방지, 피해량, 지속 효과, 끝나면 원래대로
   Math.random=()=>.999;for(const id of HERO_IDS){reset(id);const u=ULT[id],a={...D};foes=[foe(),foe({x:HX+110}),foe({x:HX+150,kind:'boss',boss:true})];const l=[...foes];S.ult.gauge=100;hp=D.maxHp*.2;A(castUlt()&&!castUlt(),'발동 '+id);eq([S.ult.gauge,JSON.parse(localStorage.getItem(KEY)).ult.gauge],[0,0],'게이지 '+id);
    if(u.heal)A(hp>D.maxHp*.65,'회복 '+id);if(u.amp?.attackPercent)near(D.attack,a.attack*(1+u.amp.attackPercent/100),'공격력 '+id);if(u.amp?.attackSpeed)A(D.attackSpeed>a.attackSpeed*1.2,'공격속도 '+id);if(u.amp?.dodgeChance)near(D.dodgeChance,Math.min(85,a.dodgeChance+u.amp.dodgeChance),'회피 '+id);if(u.amp?.damageReduction)A(D.damageReduction>=u.amp.damageReduction,'피해 감소 '+id);if(u.army)eq(allies.filter(x=>x.ult).length,5,'해골 기사');
    if(u.inv){const h=hp;hp=D.maxHp*.5;takeHit(1e12,{...foe(),atk:1});eq(hp,D.maxHp*.5,'무적 '+id)}if(u.hold)A(l[0].st.stun.t===5&&!l[2].st.stun&&l[2].drag.v===.7,'정지');
    if(u.dmg){const s=basicHit;basicHit=()=>{};const ac_=autoCast;autoCast=()=>{};S.hero.on=id;for(let i=0;i<40&&ult?.q.length;i++){ultTick(.05);ultHits()}basicHit=s;autoCast=ac_;const lost=l.map(e=>(1e18-e.hp)/D.attack),n=u.hits??1;A(lost[2]>u.dmg*n*.8,'피해 '+id+lost);if(u.all)A(lost.every(x=>x>u.dmg*.8),'광역 '+id);else if(!u.last)eq([lost[0],lost[1]],[0,0],'단일 '+id)}
    render();S.ult.gauge=0;const k=foe({hp:1});foes.push(k);if(ult){hurt(k,9);eq(S.ult.gauge,0,'도는 동안 충전 없음')}for(let i=0;i<400&&ult;i++)ultTick(.05);A(!ult&&!S.ult.on,'끝 '+id);near(D.attack,a.attack,'원래 공격력 '+id);near(D.dodgeChance,a.dodgeChance,'원래 회피 '+id);A(!allies.some(x=>x.ult),'소환 끝')}
   // 궁극기로 잡은 적은 충전하지 않는다
   reset('dwarf_M');foes=[foe({hp:5}),foe({hp:5,x:HX+90})];S.ult.gauge=100;castUlt();for(let i=0;i<40&&ult;i++){ultTick(.05);ultHits()}A(!foes.length&&S.ult.gauge===0,'궁극기 처치');
   // 슬래쉬가 붙지 않는다
   reset('human_M');S.lv.TripleSlashLevel=1000;recalc();foes=[foe()];S.ult.gauge=100;castUlt();{let n=0;const o=strike;strike=(...a)=>{n++;return o(...a)};for(let i=0;i<30&&ult;i++){ultTick(.05);ultHits()}strike=o;eq(n,1,'한 번만')}
   // 교체: 게이지는 남고, 쓰는 동안은 막힌다. 저장이 안 되면 발동하지 않는다
   reset('human_F');S.hero.own.elf_M={lv:1,g:0,p:0,open:true};foes=[foe()];S.ult.gauge=100;castUlt();A(setHero('elf_M').error&&S.hero.on==='human_F','사용 중 교체 금지');while(ult)ultTick(.5);S.ult.gauge=61;A(setHero('elf_M').ok&&S.ult.gauge===61,'게이지 유지');S.ult.gauge=100;foes=[foe()];const set=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('full')};A(!castUlt()&&S.ult.gauge===100&&!ult,'저장 실패');Storage.prototype.setItem=set;
   // 던전: 10%마다 5%, 지거나 나오면 들어갈 때 값으로, 이기면 유지
   reset();S.dun.pet.best=3;S.ult.gauge=20;enterDun('pet');spawnDun();const b=dg.boss;foes=[b];b.b.barrier=0;b.hp=b.max*.55;hurt(b,1e-9);eq(S.ult.gauge,40,'네 구간');b.hp=b.max*.9;hurt(b,1e-9);b.hp=b.max*.55;hurt(b,1e-9);eq(S.ult.gauge,40,'다시 세지 않는다');leaveDun();eq(S.ult.gauge,20,'포기하면 되돌린다');
   S.lv.atk=9000;recalc();enterDun('pet');for(let i=0;i<900&&dg;i++)step(.05);A(S.dun.pet.best===4&&S.ult.gauge>=20,'이기면 유지');document.querySelectorAll('dialog[open]').forEach(d=>d.close());S.ult.gauge=10;enterDun('gold');spawnDun();for(let i=0;i<5;i++)hurt(foes[0]??(spawnDun(),foes[0]),1e99);A(S.ult.gauge>10,'골드 던전 처치 충전');leaveDun();eq(S.ult.gauge,10,'실패하면 되돌린다');
   // 껐다 켜기: 남은 시간만 이어지고 게이지는 다시 차지 않는다. 쓰러지면 끝난다
   reset('orc_M');foes=[foe()];S.ult.gauge=100;castUlt();ultTick(4);save();ult=null;S=load();recalc();const a1=D.attack;resumeUlt();near(ult.t,8,'남은 시간');near(D.attack,a1*2.5,'효과 유지');eq(S.ult.gauge,0,'게이지');inv=0;hp=-1;foes=[foe()];step(.01);A(down>0&&!ult&&Math.abs(D.attack/a1-1)<1e-9,'쓰러지면 끝');
   const raw=JSON.parse(localStorage.getItem(KEY));raw.ult={gauge:1e9,on:'nope',left:99,log:5};localStorage.setItem(KEY,JSON.stringify(raw));eq((({gauge,on,left})=>[gauge,on,left])(load().ult),[100,null,0],'깨진 저장');
   // 배속이 달라도 같은 피해
   const run=n=>{reset('elf_M');foes=[foe()];const e=foes[0];S.ult.gauge=100;castUlt();for(let i=0;i<60/n;i++)for(let j=0;j<n;j++){ultTick(1/30);ultHits()}return e.hp};eq([run(2),run(4)],[run(1),run(1)],'배속');
   Math.random=rnd;localStorage.removeItem(KEY);S=fresh();save();return'궁극기 통과'}));
  await p.close();
 }

 async function upgrades(){ // 상위 능력치: 해금, 비용, 묶음 구매, 연속 공격, 극 치명타, 저장
  const p=await open(PHONE);await p.waitForTimeout(300);
  console.log(await p.evaluate(()=>{
   window.requestAnimationFrame=()=>0;const A=(c,m)=>{if(!c)throw new Error('실패: '+m)},eq=(a,b,m)=>A(JSON.stringify(a)===JSON.stringify(b),`${m}: ${JSON.stringify(a)} (기대 ${JSON.stringify(b)})`),near=(a,b,t,m)=>A(Math.abs(a/b-1)<=t,`${m}: ${a} (기대 ${b})`);
   const U=Object.fromEntries([...UPS,...ADV].map(u=>[u.k,u])),reset=()=>{S=fresh();S.best=200;S.safe=200;S.stage=1;buffs=[];allies=[];cds={};fxcd={};hst={};D=null;recalc();hp=D.maxHp;moveTo(1)},base=l=>{let s=0;for(let i=0;i<l;i++)s+=Math.ceil(10*1.15**i);return s};
   // 잘게 나눈 기본 레벨: 예전과 같은 골드에 같은 힘, 이어지는 값
   for(const l of[10,90,91,120,200]){reset();S.lv.atk=toFine(l);near(ups('atk'),10*1.1**l,1e-9,'힘 '+l);near(sumTo(U.atk,toFine(l)),base(l),2e-3,'누적 비용 '+l)}for(let l=1;l<6000;l++)A(U.atk.v(l)>U.atk.v(l-1)&&costAt(U.atk,l)>0,'계속 오른다');near(toFine(108.2),1000,1e-9,'Lv.1,000');
   // 해금: 직전에는 잠기고 도달하면 열린다. 장비와 버프의 치명타는 세지 않는다
   const at=(k,v,g)=>{reset();S.lv[k]=v-1;if(k==='cri')buffs=[{id:'x',s:{criticalChance:90},t:9}];recalc();ui();A(!S.open[g],'아직 잠김 '+g);S.gold=1e15;for(const u of ADV)if(u.open===g)A(!buy(u)&&$('u-'+u.k).classList.contains('lock'),'잠기면 못 산다');S.lv[k]=v;recalc();ui();A(S.open[g]&&/NEW UPGRADE UNLOCKED/.test($('toast').textContent)&&JSON.parse(localStorage.getItem(KEY)).open[g],'해금 '+g);for(const u of ADV)if(u.open===g)A(!$('u-'+u.k).classList.contains('lock')&&buy(u),'구매 '+u.k)};
   at('cri',127,'SuperCritical');at('atk',1000,'DoubleSlash');at('DoubleSlashLevel',1000,'TripleSlash');at('atk',5000,'PowerStrike');at('hp',1000,'KingsHeart');
   // 비용 공식, 묶음, MAX, 최대 레벨
   reset();for(const k in UNLOCK)S.open[k]=true;const first={SuperCriticalRateLevel:[2e4,.008],SuperCriticalDamageLevel:[2e4,.003],DoubleSlashLevel:[1e4,.008],TripleSlashLevel:[1e5,.008],PowerStrikeLevel:[5e5,.002],KingsHeartLevel:[1e4,.002]};
   for(const u of ADV){const [b,r]=first[u.k];for(const n of QTY.slice(0,4)){S.lv[u.k]=0;S.qty=n;let s=0;for(let i=0;i<n;i++)s+=Math.floor(b*(1+r)**i);eq(deal(u),{n,c:s},u.k+' +'+n);S.gold=s-1;A(!canBuy(u)&&!buy(u),'1골드 모자람');S.gold=s;A(buy(u),'딱 맞음');eq([S.gold,S.lv[u.k]],[0,n],'차감')}
    S.lv[u.k]=3;S.qty='max';S.gold=5e9;const q=deal(u);A(q.c<=S.gold&&(q.n===maxLv(u)-3||q.c+costAt(u,3+q.n)>S.gold),'MAX');buy(u);eq([S.gold,S.lv[u.k]],[5e9-q.c,3+q.n],'MAX 구매')}
   for(const k of['SuperCriticalRateLevel','DoubleSlashLevel','TripleSlashLevel']){S.gold=1e300;S.qty=1000;S.lv[k]=995;eq(deal(U[k]).n,5,'넘치게 사지 않는다');buy(U[k]);A(S.lv[k]===1000&&!buy(U[k])&&U[k].v(5000)===1,'최대 '+k)}
   const t0=performance.now();S.gold=1e60;S.lv.PowerStrikeLevel=0;S.qty='max';A(buy(U.PowerStrikeLevel)&&S.lv.PowerStrikeLevel>5e4&&[D.attack,D.maxHp,S.gold].every(Number.isFinite),'큰 수');for(const u of[U.atk,U.hp,U.cri,U.spd,...ADV])A(Number.isFinite(costAt(u,maxLv(u)-1)),'넘침 '+u.k);A(performance.now()-t0<1500,'대량 구매 시간');
   // 저장 실패는 전부 되돌린다
   const sv=save;S.gold=1e9;S.qty=10;S.lv.KingsHeartLevel=0;recalc();const m0=D.maxHp;save=()=>false;A(!buy(U.KingsHeartLevel),'저장 실패');eq([S.gold,S.lv.KingsHeartLevel,D.maxHp],[1e9,0,m0],'되돌리기');save=sv;
   // 왕의 심장, 세게치기: 한 번만 곱하고 체력은 비율을 지킨다
   reset();for(const k in UNLOCK)S.open[k]=true;for(const s of['weapon','armor']){const i=makeItem({slot:s,rarity:4,level:30});S.items.push(i);S.gear[s]=i.instanceId}recalc();const M=D.maxHp;hp=M*.4;S.gold=1e9;S.qty=100;buy(U.KingsHeartLevel);near(D.maxHp,M*1.5,1e-9,'왕의 심장');near(hp/D.maxHp,.4,1e-9,'체력 비율');
   const flat=()=>calc({...heroBase(),attack:0},worn()).attack,a0=D.attack-flat();buy(U.PowerStrikeLevel);near(D.attack-flat(),a0*1.5,1e-9,'세게치기');
   // 타격 수와 우선순위
   const count=(d,t,N=4000)=>{S.lv.DoubleSlashLevel=d;S.lv.TripleSlashLevel=t;recalc();const n={};for(let i=0;i<N;i++){let k=0;const o=strike;strike=(e,m,q)=>{if(!q.proc)k++;return 0};foes=[{...mob('slime','normal',0),hp:1e99,max:1e99,x:100}];basicHit(foes[0]);strike=o;n[k]=(n[k]??0)+1}return n};
   S.items=[];S.gear={};eq(count(0,0,50),{1:50},'일반');eq(count(1000,0,50),{2:50},'더블');eq(count(1000,1000,50),{3:50},'트리플이 먼저, 겹치지 않는다');const mx=count(500,300);near(mx[3]/4000,.3,.12,'트리플 확률');near(mx[2]/4000,.35,.12,'더블 확률');near(mx[1]/4000,.35,.12,'나머지');
   // 극 치명타: 타격마다 따로, 스킬에도, 배율은 평균 계산과 같다. 실제 피해가 예상 초당 피해와 같은 비율로 는다
   S.lv.cri=127;S.lv.cd=30;S.lv.SuperCriticalRateLevel=400;S.lv.SuperCriticalDamageLevel=150;S.lv.TripleSlashLevel=S.lv.DoubleSlashLevel=0;recalc();const dummy=()=>{foes=[{...mob('slime','normal',0),hp:1e99,max:1e99,x:100}];return foes[0]},e=dummy();
   for(const skill of[false,true]){const l={};let sum=0;for(let i=0;i<20000;i++){const d=strike(e,1,{skill,proc:true,el:'physical'});l[d.toPrecision(9)]=(l[d.toPrecision(9)]??0)+1;sum+=d}const v=Object.entries(l).sort((a,b)=>a[0]-b[0]);eq(v.length,2,'일반 치명타와 극 치명타');near(v[1][0]/v[0][0],3.5,1e-6,'극 치명타 배율');near(v[1][1]/20000,.4,.04,'극 치명타 확률');near(sum/20000,v[0][0]/3*critAvg(D),.03,'평균')}
   A(nums.some(n=>n.s==='SUPER CRITICAL'),'문구');S.lv.cri=0;recalc();dummy();nums=[];for(let i=0;i<300;i++)strike(foes[0],1,{proc:true,el:'physical'});A(nums.length>0,'숫자');
   const seen=[];S.lv.cri=60;S.lv.TripleSlashLevel=1000;recalc();const h=hurt;hurt=(x,d,o)=>seen.push(o.crit);for(let i=0;i<2000;i++){dummy();seen.length=0;basicHit(foes[0]);if(new Set(seen.slice(0,3)).size>1)break}hurt=h;A(new Set(seen.slice(0,3)).size>1,'타격마다 따로 판정');
   // 전투력, 자동 장착, 오프라인 속도에 반영
   reset();for(const k in UNLOCK)S.open[k]=true;S.lv.atk=S.lv.cri=60;S.hunt=.3;recalc();const p0=power(statsNow(),1),d0=huntDps(),h0=S.hunt,g0=offlineGold(3600);S.gold=1e12;S.qty=1000;buy(U.DoubleSlashLevel);near(offense(statsNow())/offense({...statsNow(),double:0}),2,.02,'예상 피해 2배');A(power(statsNow(),1)>p0&&huntDps()>d0&&S.hunt>h0&&offlineGold(3600)>g0,'연동');
   // 영웅 교체, 던전, 저장
   S.hero.own.elf_F={lv:1,g:0,p:0,open:true};setHero('elf_F');A(D.double===1&&S.lv.DoubleSlashLevel===1000&&S.open.TripleSlash!==undefined,'영웅 교체 뒤 유지');enterDun('gold');A(dg&&D.double===1,'던전');leaveDun();
   save();const z=load();eq([z.lv,z.open,z.qty],[S.lv,S.open,S.qty],'다시 열기');
   const old=JSON.parse(localStorage.getItem(KEY));delete old.open;delete old.qty;old.lv={atk:115,hp:70,reg:50,spd:3,cri:100,cd:9};localStorage.setItem(KEY,JSON.stringify(old));S=load();eq([S.lv.atk,S.lv.hp,S.lv.reg,S.lv.cri,S.lv.PowerStrikeLevel],[90+25*50,70,50,100,0],'예전 저장');near(ups('atk'),10*1.1**115,1e-9,'예전과 같은 힘');recalc();ui();eq(S.open,{DoubleSlash:true},'업데이트 직후 자동 해금');
   localStorage.removeItem(KEY);S=fresh();save();return'상위 능력치 통과'}));
  await p.close();
 }

 async function heroes(){ // 영웅: 기획 수치, 소환, 성장, 초월, 교체, 전투 효과
  const p=await open(PHONE);await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{
   window.requestAnimationFrame=()=>0;const A=(c,m)=>{if(!c)throw new Error('실패: '+m)},near=(a,b,m)=>A(Math.abs(a/b-1)<1e-5,m+` ${a} ${b}`);
   const reset=()=>{S=fresh();buffs=[];allies=[];cds={};fxcd={};hst={};D=null;recalc();giveGifts();recalc();hp=D.maxHp;moveTo(1);dungeon=false;down=0;inv=nul=barrier=mana=0;nextHit=false;summonBusy=false};
   const SPEC={human:[1,1,1,1,5,3,3,3,.3],elf:[.85,.95,.85,1.25,12,2.5,2.8,2.3,.6],dwarf:[1.1,1.25,1.3,.75,2,3.2,3.5,3.8,.15],vampire:[.95,1.05,.7,1.1,7,2.8,3.2,2,.4],ogre:[1.5,1.15,1.4,.6,1,4.5,3,4,.1],orc:[1.1,1.3,.8,.9,3,3.2,3.8,2.4,.25],darkelf:[.75,1.1,.75,1.15,10,2,3.5,2,.5],dragon:[1.15,1.35,1.1,.75,2,3.5,3.8,3.2,.15],beast:[.95,.9,.8,1.3,10,2.8,2.7,2.3,.65],angel:[1.1,.8,1.1,.9,5,3.5,2.3,3.5,.25],demon:[.8,1.15,.75,1,5,2.3,3.5,2,.35],undead:[1.2,1.05,1.15,.8,3,4,2.8,3.5,.2]};
   A(HERO_IDS.length===24&&Object.keys(HERO_RACE).join()===Object.keys(SPEC).join(),'24명');
   for(const k in SPEC){const q=HERO_RACE[k];A([...q.mult,q.dodge,...q.grow].join()===SPEC[k].join()&&q.up.length===5,'수치 '+k);
    for(const o of[{lv:1,g:0},{lv:100,g:0},{lv:100,g:5}])A(JSON.stringify(heroTrait(k+'_M',o))===JSON.stringify(heroTrait(k+'_F',o)),'남녀 동일 '+k);
    const a=heroTrait(k+'_M',{lv:100,g:5}).mult;q.mult.forEach((m,i)=>near(a[i],m*(1+q.grow[i]/100*99)*(i<3?8.5:1),'성장 공식 '+k));
    for(const [,e] of[q.base,...q.up]){A(e.stat||e.perk||e.fx||e.mod,'빈 패시브 '+k);for(const s of[e.stat,e.fx?.buff,e.mod?.buff])for(const x in s)A(x in OPTION,'모르는 능력치 '+x)}
    for(let g=0;g<5;g++)A(JSON.stringify({...heroTrait(k+'_M',{lv:100,g}),mult:0})!==JSON.stringify({...heroTrait(k+'_M',{lv:100,g:g+1}),mult:0}),'새 패시브 '+k+g)}
   A(Array.from({length:99},(_,i)=>heroNeed(i+1)).reduce((a,b)=>a+b)===1190&&heroNeed(100)===1/0,'레벨업 조각');
   reset();A(S.hero.on==='human_M'&&S.hero.own.human_M.open&&HERO_IDS.filter(id=>heroOf(id).open).length===1,'기본 영웅');
   // 소환 확률, 차감, 중복 클릭, 저장 실패
   const n=300000,c={},who={};for(let i=0;i<n;i++){const x=rollHero();c[x.p]=(c[x.p]||0)+1;who[x.hero]=(who[x.hero]||0)+1}
   for(const [k,w] of[[1,60],[3,25],[5,10],[10,4],[0,1]])A(Math.abs(c[k]/n*100-w)<.4,'확률 '+k);A(Object.values(who).length===24&&Object.values(who).every(x=>Math.abs(x/n*24-1)<.06),'24명 같은 확률');
   S.gold=99;A(summonHero(1).error&&S.gold===99,'골드 부족');S.gold=1000;A(summonHero(10).items.length===10&&S.gold===200&&S.paid.hero===10,'10회');A(summonHero(1).error&&S.gold===200,'중복 클릭');summonBusy=false;A(summonHero(1).cost===103,'오르는 가격');summonBusy=false;
   {const l=load().hero;A(HERO_IDS.every(id=>JSON.stringify(l.own[id])===JSON.stringify(S.hero.own[id]))&&l.pulls===11,'저장')};const set=Storage.prototype.setItem,full=()=>{Storage.prototype.setItem=()=>{throw new Error('full')}},okay=()=>Storage.prototype.setItem=set;
   S.gold=1e4;const s0=JSON.stringify([S.hero,S.paid,S.stats]);full();A(summonHero(10).error&&S.gold===1e4&&JSON.stringify([S.hero,S.paid,S.stats])===s0,'소환 되돌리기');okay();
   const h={own:{}};A(addHero(h,{hero:'elf_F',p:0}).how==='영웅 해금'&&h.own.elf_F.open&&!h.own.elf_M,'완성 영웅');addHero(h,{hero:'elf_F',p:0});A(h.own.elf_F.p===30,'중복 완성 영웅');
   // 해금, 레벨업, 초월
   reset();S.hero.own.orc_F={lv:1,g:0,p:29,open:false};A(openHero('orc_F').error&&setHero('orc_F').error&&levelHero('orc_F').error,'조각 부족');S.hero.own.orc_F.p=33;A(openHero('orc_F').ok&&heroOf('orc_F').open&&heroOf('orc_F').p===3&&openHero('orc_F').error,'해금');
   A(levelHero('orc_F').ok&&heroOf('orc_F').lv===2&&heroOf('orc_F').p===2,'레벨 +1');A(levelHero('orc_F',true).ok&&heroOf('orc_F').lv===4&&heroOf('orc_F').p===0&&levelHero('orc_F').error,'일괄');
   S.hero.own.orc_F.p=2000;A(transHero('orc_F').error,'초월은 100레벨부터');levelHero('orc_F',true);A(heroOf('orc_F').lv===100&&heroOf('orc_F').p===2000-(1190-3),'최대 레벨');
   S.hero.own.orc_F.p=3100;const gold=S.gold;for(let g=1;g<6;g++)A(transHero('orc_F').ok&&heroOf('orc_F').g===g&&heroOf('orc_F').lv===100,'초월 '+g);A(heroOf('orc_F').p===0&&S.gold===gold&&transHero('orc_F').error,'유물이 끝');
   S.hero.own.human_M.p=50;const x0=JSON.stringify(S.hero),d0=D.attack,h0=S.hunt;full();for(const r of[levelHero('human_M',true),setHero('orc_F')])A(r.error,'저장 실패 알림');A(JSON.stringify(S.hero)===x0&&D.attack===d0&&S.hunt===h0,'성장 되돌리기');okay();
   // 교체: 진행과 장비는 그대로, 체력 비율과 대기시간 유지, 앞 영웅 효과 제거
   for(const s in SLOTS){const i=makeItem({slot:s,rarity:3,level:5});S.items.push(i);equip(i)}
   for(const id of HERO_IDS)S.hero.own[id]={lv:100,g:5,p:0,open:true};recalc();setHero('vampire_F');spawn();hp=D.maxHp*.4;mana=manaMax();barrier=9;cds={S02:5};const keep=JSON.stringify([S.stage,S.gold,S.gear,S.skill,S.level]);
   for(const f of D.fx)if(f.hero)runFx(f,foes[0]);A(buffs.some(b=>b.id.startsWith('H_')),'영웅 강화');hp=D.maxHp*.4;A(setHero('undead_M').ok,'교체');
   A(Math.abs(hp/D.maxHp-.4)<1e-9&&cds.S02===5&&JSON.stringify([S.stage,S.gold,S.gear,S.skill,S.level])===keep&&!buffs.some(b=>b.id.startsWith('H_'))&&!mana&&!barrier,'교체 뒤 상태');
   D.fx=D.fx.filter(f=>f.hero||f.on!=='fatal');hp=0;A(fire('fatal',foes[0])&&Math.abs(hp/D.maxHp-.5)<1e-9&&fxcd.H_fatal===80,'언데드 부활 50%, 80초');setHero('angel_F');D.fx=D.fx.filter(f=>f.hero||f.on!=='fatal');A(!fire('fatal',foes[0]),'교체로 부활이 돌아오지 않음');setHero('undead_F');D.fx=D.fx.filter(f=>f.hero||f.on!=='fatal');A(!fire('fatal',foes[0]),'부활 대기 유지');
   // 마나 실드: 30%를 먼저 받고, 모자란 만큼 체력에서 깎인다
   reset();S.hero.own.vampire_M={lv:1,g:0,p:0,open:true};setHero('vampire_M');D.dodgeChance=D.defense=D.damageReduction=D.blockChance=0;spawn();const e=foes[0];e.el=null;hp=D.maxHp;mana=manaMax();near(mana,D.maxHp*.25,'실드 용량');let m0=mana;takeHit(100,e);near(m0-mana,30,'30% 흡수');near(D.maxHp-hp,70,'나머지');mana=5;hp=D.maxHp;takeHit(100,e);A(!mana&&Math.abs(D.maxHp-hp-95)<1e-6,'실드 부족');
   mana=0;foes=[];run=9;step(.5);near(mana,manaMax()*.03*.5,'초당 3% 회복');
   // 기본 패시브
   const on=id=>{reset();S.hero.own[id]={lv:1,g:0,p:0,open:true};setHero(id);spawn();for(const q of foes)q.hp=q.max=1e12;return foes[0]},rnd=Math.random;
   A(D.skillDamage===0,'');on('human_F');A(D.skillDamage===5&&D.dodgeChance===5,'인간');on('dwarf_M');A(D.damageReduction===5,'드워프');on('darkelf_M');A(D.criticalChance===15&&D.armorPenetration===15,'다크 엘프');on('demon_M');A(D.skillDamage===25,'마족');on('beast_M');A(D.extraHitChance===15,'수인족');
   {const e=on('elf_M');Math.random=()=>0;takeHit(1,e);Math.random=()=>.999;A(nextHit,'회피');e.hp=1e12;basicHit(e);const a=1e12-e.hp;e.hp=1e12;basicHit(e);near(a/(1e12-e.hp),1.3,'엘프 다음 공격');A(!nextHit,'한 번만')}
   {const e=on('orc_M');Math.random=()=>.999;e.hp=1e12;strike(e,1);const a=1e12-e.hp;hp=D.maxHp/2;e.hp=1e12;strike(e,1);near((1e12-e.hp)/a,1.1,'오크 잃은 체력 절반')}
   {const e=on('dragon_M');e.hp=1e12;strike(e,1);const a=1e12-e.hp;e.hp=1e12;basicHit(e);near((1e12-e.hp)/a,1.2,'드래곤 화염 20%')}
   {const e=on('ogre_M');Math.random=()=>.09;D.dodgeChance=0;basicHit(e);A(e.st.stun.t===1,'오우거 기절 1초');e.st={};e.boss=true;inflict(e,'stun');A(e.st.stun.t===.25,'보스 25%')}
   {on('demon_M');Math.random=()=>.05;cds={};castT=0;S.skill.slots[0]='S02';A(cast(0),'');near(cds.S02,skillInfo('S02',1).cd*.8,'마족 쿨타임 20%')}
   {on('angel_M');fxcd={};hp=D.maxHp/2;fire('tick',foes[0]);near(hp/D.maxHp,.55,'천족 5%');A(D.statusResistance===20&&fxcd.H_angel_0===10,'천족')}
   Math.random=rnd;
   // 24명 x 두 등급이 실제 전투를 오류 없이 하고, 상한을 넘지 않는다. 오프라인 보상은 마지막 출전 영웅을 따른다
   const off=new Set;for(const id of HERO_IDS)for(const g of[0,5]){reset();S.hero.own[id]={lv:g?100:1,g,p:0,open:true};setHero(id);if(id!=='human_M')A(S.hero.on===id,'출전 '+id);S.go=false;for(let t=0;t<1200;t++)step(.05);
    A([hp,mana,barrier,S.gold,D.attack].every(Number.isFinite)&&S.income.monster>0,'전투 '+id);A(D.dodgeChance<=85&&D.criticalChance<=100&&D.cooldownReduction<=50&&D.damageReduction<=90&&totalCut([.8,.9])<=.9,'상한');if(g)off.add(Math.round(S.hunt*1e6));A(offlineGold(3600)>0,'오프라인')}
   A(off.size>10,'영웅별 사냥 속도');const [a,b]=[skillJudge('all'),(setHero('human_M'),0)];A(a.score(['S02'])>0,'스킬 평가');
   // 영웅이 없던 저장과 잘못된 값
   const bad=fresh();loadHero(bad,{hero:{on:'dragon_F',own:{dragon_F:{lv:1e9,g:99,p:-5,open:'x'},elf_M:{lv:3,g:2,p:7,open:true},nope:{lv:1}}}},x=>Number.isFinite(x)&&x>=0);A(bad.hero.on==='human_M'&&bad.hero.own.dragon_F.lv===100&&bad.hero.own.dragon_F.g===5&&!bad.hero.own.dragon_F.open&&!bad.hero.own.dragon_F.p&&bad.hero.own.elf_M.g===0&&!bad.hero.own.nope,'저장 검증');
   return'영웅 규칙 통과'});console.log(r);await p.close()}
 async function rules(){ // 규칙, 저장, 소환, 옛 저장 데이터
  const p=await open(PHONE);await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{
   window.requestAnimationFrame=()=>0;const o={},A=(c,m)=>{if(!c)throw new Error('실패: '+m)};
   const reset=()=>{S=fresh();buffs=[];allies=[];cds={};fxcd={};hst={};D=null;recalc();giveGifts();recalc();hp=D.maxHp;moveTo(1);dungeon=false;down=0;inv=nul=barrier=0;summonBusy=false};
   reset();S.gold=9;A(!buy(UPS[0]),'골드 부족 강화');S.gold=10;A(buy(UPS[0])&&S.gold===0,'강화');S.gold=1e9;A(!buy(UPS[3]),'잠긴 강화');
   A(offlineGold(1e9)===offlineGold(8*3600)&&offlineGold(-5)===0,'오프라인 상한');
   // 장비 소환: 골드 부족, 공간 부족, 중복 클릭, 저장 실패, 복구
   reset();S.gold=99;A(summon(1).error&&S.gold===99&&!S.items.length,'소환 골드 부족');
   S.gold=1000;A(summon(10).items.length===10&&S.gold===200&&S.items.length===10,'10회 소환 차감');A(summon(1).error&&S.gold===200,'중복 클릭 차단');summonBusy=false;
   A(summon(1).items.length===1&&S.gold===97&&S.paid.gear===11&&S.paid.skill===0,'1회 소환 차감, 오른 가격');summonBusy=false;A(S.stats.summons===11&&S.stats.goldSpent===903,'소환 통계');
   A(new Set(S.items.map(i=>i.instanceId)).size===11&&S.items.every(i=>i.acquisitionSource==='goldSummon'&&i.summonBatchId&&i.acquiredAt),'획득 기록');
   S.gold=1e6;while(room()>5)S.items.push(makeItem({grade:'mob',level:1}));A(summon(10).error&&S.gold===1e6,'가방 부족이면 차감 없음');
   while(room()>0)S.items.push(makeItem({grade:'mob',level:1}));A(grant(makeItem({grade:'boss',level:1}))==='box'&&S.box.length===1,'임시 보관함');
   const set=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('full')};S.items.splice(0,30);const n=S.items.length,pd=JSON.stringify(S.paid);A(summon(10).error&&S.gold===1e6&&S.items.length===n&&JSON.stringify(S.paid)===pd,'저장 실패 되돌리기');
   const sk=JSON.stringify(S.skill);A(summonSkill(10).error&&S.gold===1e6&&JSON.stringify(S.skill)===sk&&JSON.stringify(S.paid)===pd,'스킬 저장 실패 되돌리기');Storage.prototype.setItem=set;
   // 장착, 잠금, 판매, 강화, 재련
   reset();const w=makeItem({slot:'weapon',rarity:4,level:3}),a0=D.attack;S.items.push(w);equip(w);A(D.attack>a0+500,'장착 반영');A(dump([w],'sell').n===0,'착용 장비 판매 금지');
   const g=makeItem({slot:'armor',rarity:5,level:3});S.items.push(g);g.isLocked=true;A(dump([g],'salvage').n===0,'잠금');g.isLocked=false;g.isFavorite=true;A(dump([g],'sell').n===0,'즐겨찾기');g.isFavorite=false;
   A(!enhance(w),'재료 없는 강화');S.gold=S.stone=1e9;const op=JSON.stringify(w.randomOptions),a1=D.attack;A(enhance(w)&&w.enhancement===1&&D.attack>a1&&JSON.stringify(w.randomOptions)===op,'강화');
   A(refineRoll(w,'all')&&S.pend&&JSON.stringify(w.randomOptions)===op&&!refineRoll(w,'all'),'재련 비교');save();const again=load();A(JSON.stringify(again.pend)===JSON.stringify(S.pend),'재련 결과 저장');const want=JSON.stringify(S.pend.options);refinePick(true);A(JSON.stringify(w.randomOptions)===want&&!S.pend,'재련 적용');
   A(dump([g],'sell').sum>0&&S.income.sell>0,'판매 기록');
   // 장비 합성
   reset();const mk=(slot,rarity,level,o={})=>{const i={...makeItem({slot,rarity,level}),...o};S.items.push(i);return i},ids=()=>S.items.map(i=>i.instanceId).join();
   for(let q=0;q<5;q++){S.items=[];const l=[1,2,3,4,9].map(v=>mk('armor',q,v)),g=S.gold,r=fuseOne(l),n=r.out[0];A(S.items.length===1&&S.items[0]===n&&S.gold===g&&T(n).r===q+1&&n.itemLevel===3&&n.enhancement===0&&n.randomOptions.length===q+1&&!!T(n).fx===q>1&&n.acquisitionSource==='equipmentFusion'&&n.isNew&&!l.some(i=>i.instanceId===n.instanceId),'합성 등급 '+q)}
   S.items=[];const five=(...a)=>Array.from({length:5},()=>mk(...a)),bad=(l,m)=>{const b=ids();A(fuseOne(l).error&&ids()===b,m)};
   const w5=five('weapon',0,5);bad(w5.slice(0,4),'재료 부족');bad([...w5.slice(0,4),w5[0]],'같은 장비 두 번');bad([...w5.slice(0,4),mk('weapon',1,5)],'다른 등급');bad([...w5.slice(0,4),makeItem({slot:'weapon',rarity:0,level:5})],'가방에 없는 장비');bad(five('helmet',5,5),'유물');
   {const seen=new Set;for(let i=0;i<60;i++){const x=fuseOne(['weapon','armor','ring1','ring2','helmet'].map(s=>mk(s,0,4)));A(x.fused===1,'다른 부위끼리 합성');seen.add(T(x.out[0]).slot)}A(seen.size===7,'결과 부위는 무작위')}
   w5[0].isLocked=true;bad(w5,'잠금');w5[0].isLocked=false;w5[0].isFavorite=true;bad(w5,'즐겨찾기');w5[0].isFavorite=false;equip(w5[0]);bad(w5,'착용');unequip(w5[0]);
   fuseBusy=true;bad(w5,'중복 클릭');fuseBusy=false;Storage.prototype.setItem=()=>{throw new Error('full')};bad(w5,'합성 저장 실패 되돌리기');A(S.stats.fusions===65,'통계 되돌리기');Storage.prototype.setItem=set;
   S.items=[];const full=five('shield',2,7);while(S.items.length<GEAR.bag)mk('helmet',1,3);A(room()===0&&fuseOne(full).fused===1&&room()===4,'가득 찬 가방에서 합성');A(load().items.length===GEAR.bag-4,'합성 직후 저장');
   // 가방 확장
   A(!growBag()&&S.bagUp===0,'골드 부족이면 확장 안 됨');S.gold=5000;A(growBag()&&S.gold===0&&bagSize()===220&&room()===24&&load().bagUp===1&&bagCost()===7500,'가방 확장');
   S.gold=1e9;Storage.prototype.setItem=()=>{throw new Error('full')};A(!growBag()&&S.gold===1e9&&S.bagUp===1,'확장 저장 실패 되돌리기');Storage.prototype.setItem=set;while(growBag());A(bagSize()===500&&S.bagUp===BAG_UP.max,'최대 칸');while(room()>0)S.items.push(makeItem({grade:'mob',level:9}));A(save()&&load().items.length===S.items.length,'500칸 저장');
   for(const [v,w] of[[undefined,0],[-3,0],['5',0],[99,15]]){const d=JSON.parse(localStorage.getItem(KEY));d.bagUp=v;localStorage.setItem(KEY,JSON.stringify(d));A(load().bagUp===w,'확장 값 검증 '+v)}
   // 자동: 보호, 강화 제외, 순서, 연쇄, 예상과 결과가 같은지
   reset();S.goal='power';const keep=[mk('weapon',0,50,{isLocked:true}),mk('weapon',0,50,{isFavorite:true}),mk('weapon',0,50,{enhancement:3}),mk('weapon',0,60)];equip(keep[3]);for(let i=0;i<127;i++)mk('weapon',0,1+i%30);for(let i=0;i<7;i++)mk('ring1',4,5);
   const au=autoMats(0);A(au.length===127&&au.every((x,i)=>!i||itemPower(au[i-1])<=itemPower(x)),'자동 재료 순서');const pl=fusePlan(0,4),n0=S.items.length,f0=fuseAuto(0,4);
   A(keep.every(k=>byId(k.instanceId))&&isWorn(keep[3]),'자동 합성 보호');A(pl.used===f0.used&&pl.times===f0.fused&&S.items.length===n0-4*f0.fused,'예상 '+JSON.stringify([pl,f0.used,f0.fused]));const by=()=>RARITIES.map((_,r)=>S.items.filter(i=>T(i).r===r).length).join();A(by()==='6,0,0,1,2,1','연쇄 합성 '+by());A(f0.out.every(i=>byId(i.instanceId))&&f0.out.length===2,'남은 결과만');
   // 저절로 합성되지 않는다: 드롭, 소환, 오프라인 저장과 재접속
   reset();S.gold=1e9;S.level=1;for(let i=0;i<40;i++)grant(makeItem({slot:'weapon',rarity:0,level:1}));for(let i=0;i<10;i++){summon(10);summonBusy=false}S.t-=36e5;save();const cnt=S.items.length;A(cnt===140&&load().items.length===140&&!load().stats.fusions,'획득과 재접속 때 합성 안 함');for(let i=0;i<120;i++)loop(performance.now()+i*16);A(S.items.length>=140&&!S.stats.fusions,'시간이 지나도 합성 안 함');
   const late=mk('weapon',0,1);fuseAuto(0,4,new Set([late.instanceId]));A(byId(late.instanceId),'확인 창을 띄운 사이 얻은 장비 제외');
   // 골드 터치 성장
   reset();for(const [b,g] of[[0,1],[69,1],[70,2],[100,2],[231,9],[500,144],[1000,20959]]){S.best=b;A(tapGold()===g,'터치 골드 '+b+' '+tapGold())}S.best=2000;A(Number.isSafeInteger(tapGold())&&tapGold()>4.3e8&&tapGold()<4.5e8,'2000 '+tapGold());tapInfo();A($('tapnow').textContent.includes('M')&&$('tapnext').textContent==='최고 단계','터치 표시');
   S.best=499;S.stage=500;S.go=true;tapInfo();const s0=$('tapnow').textContent;clearStage();A(S.best===500&&tapGold()===144&&$('tapnow').textContent!==s0&&$('tapbest').textContent.includes('5장')&&load().best===500,'클리어 즉시 재계산, 저장');S.stage=3;clearStage();A(S.best===500&&tapGold()===144,'낮은 스테이지 반복');D.goldGain=500;const i0=S.income.tap;tapLog=[];tapPay(1e9);A(S.income.tap-i0===144,'골드 옵션 미적용');recalc();
   S.items=[];for(let i=0;i<30;i++)mk('armor',0,3);fuseAuto(0,0);A(by()==='0,6,0,0,0,0','일괄은 한 등급만');
   // 교체: 체력 비율, 되돌림, 비교 계산과 실제가 같은지, 사냥 속도
   reset();const a4=mk('armor',4,20),wp=mk('weapon',4,20),w0=mk('weapon',0,1);equip(w0);hp=D.maxHp*.4;S.hunt=.6;const sw=statsWith(a4);equip(a4);A(Math.abs(hp/D.maxHp-.4)<1e-9&&ROWS.every(([k])=>Math.abs(sw[k]-D[k])<1e-6),'비교 = 실제');for(let i=0;i<9;i++){unequip(a4);equip(a4)}A(Math.abs(hp/D.maxHp-.4)<1e-9,'체력 비율');const h1=S.hunt;equip(wp);A(S.hunt>h1&&byId(w0.instanceId)&&!isWorn(w0),'사냥 속도, 기존 장비 반환');equip(w0);A(Math.abs(S.hunt/h1-1)<1e-9,'되돌리면 같은 사냥 속도');A(ROWS.every(([k])=>Number.isFinite(D[k])),'능력치 표');
   // 자동 장착 기준
   for(let i=0;i<60;i++)mk(pick(Object.keys(SLOTS),()=>1),Math.floor(Math.random()*6),1+i%25);const got={};for(const g in GOALS){S.gear={};recalc();const p=bestPlan(g),b=JSON.stringify(S.gear);A(b==='{}','미리보기는 바꾸지 않음');applyPlan(p);got[g]=statsNow();A(ROWS.every(([k])=>Math.abs(p.after[k]-got[g][k])<1e-6),'예상 능력치 '+g);A(bestPlan(g).slots.length===0,'한 번이면 끝 '+g)}
   for(const [g,f] of[['power',d=>power(d,S.stage)],['attack',offense],['survive',d=>toughness(d,S.stage)],['gold',d=>d.goldGain]])A(Object.values(got).every(d=>f(d)<=f(got[g])*1.12+1e-9),'기준 '+g);
   // 스킬: 획득, 합성, 장착
   reset();const o2=S.skill;addSkill(o2,'S26');addSkill(o2,'S26');A(o2.own.S26.lv===1&&o2.own.S26.mat===1,'중복은 재료');A(merge('S26')===1&&o2.own.S26.lv===2,'합성');
   const total=Array.from({length:99},(_,i)=>needMat(i+1)).reduce((a,b)=>a+b);A(total===10+20+30+50+80+120+160+200+250+270,'필요 재료 '+total);o2.own.S26={lv:1,mat:total+7};merge('S26',true);A(o2.own.S26.lv===100&&o2.own.S26.mat===0&&o2.essence===7,'100레벨과 정수');A(addSkill(o2,'S26')==='essence'&&o2.essence===8,'최대 레벨 중복');
   setSlot('S26',0);setSlot('S26',3);A(S.skill.slots.filter(x=>x==='S26').length===1&&S.skill.slots[3]==='S26','중복 장착 불가');
   A(Math.abs(skillInfo('S01',2).dmg-1.8*1.05)<1e-9&&skillInfo('S30',1).dmg===35&&Math.abs(skillInfo('S01',90).cd-3.2)<1e-9,'성장 공식');
   for(const id of SKILL_IDS)for(let l=2;l<=100;l++){const a=skillInfo(id,l-1),b=skillInfo(id,l);for(const k of['dmg','heal','barrier','n','range','t'])A(b[k]>=a[k],`${id} ${l} ${k}`);A(b.cd<=a.cd,'쿨타임')}
   S.gold=800;A(summonSkill(10).items.length===10&&S.gold===0&&S.skill.pulls===10,'스킬 10회');summonBusy=false;
   // 모든 스킬과 고유 효과를 실제로 써 본다. 보스 행동불능은 25%
   // 최적 스킬 자동 장착
   reset();const own=(id,lv)=>S.skill.own[id]={lv,mat:0},on=()=>slotIds(),sl=()=>JSON.stringify(S.skill.slots);S.skill.own={};S.skill.slots.fill(null);A(!autoEquipSkills().in.length&&!on().length,'보유 스킬 없음');
   own('S01',5);own('S04',2);own('S21',1);S.gold=7;let ap=autoEquipSkills();A(on().length===3&&S.gold===7&&ap.in.length===3&&ap.after.score>ap.before.score&&ap.after.dps>ap.before.dps,'6개 미만, 무료');A(!autoEquipSkills().in.length,'다시 눌러도 같은 조합');
   reset();for(const id of SKILL_IDS)own(id,1);const s0_=sl();setSlot('S04',5);S.skill.lock=['S04','S02'];const b0=sl();for(let i=0;i<60;i++)step(.05);addSkill(S.skill,'S30');merge('S30',true);own('S30',3);moveTo(3);equip(mk('weapon',3,9));A(sl()===b0,'버튼을 누르지 않으면 그대로');
   ap=autoEquipSkills();A(on().length===6&&new Set(on()).size===6&&S.skill.slots[5]==='S04'&&S.skill.slots[0]==='S02'&&s0_!==sl(),'잠금 유지, 6개, 중복 없음 '+sl());A(ap.in.every(id=>cds[id]>0)&&ap.out.every(id=>!on().includes(id)),'새 스킬은 쿨타임부터');A(save()&&JSON.stringify(load().skill.slots)===sl()&&load().skill.lock.sort().join()==='S02,S04','저장과 재접속');
   // 쿨타임 악용: 뺐다가 다시 끼워도, 다른 스킬과 바꿔도 줄지 않는다. 뺀 강화 효과는 사라진다
   S.skill.lock=[];S.skill.slots=['S02',null,null,null,null,null];setSlot('S15',1);cds={};foes=[mob('goblin','normal',0)];foes[0].x=150;castT=0;A(cast(1)&&buffs.some(b=>b.id==='S15')&&cds.S15>15,'발동');const cd15=cds.S15;dropSlot('S15');A(!buffs.some(b=>b.id==='S15'),'뺀 강화 제거');setSlot('S15',1);A(cds.S15>=cd15,'다시 끼워도 유지');setSlot('S20',1);A(cds.S20>0&&!cast(1),'바꿔 끼운 스킬은 대기');foes=[];S.skill.lock=['S20'];setSlot('S01',1);A(!S.skill.lock.length,'빠진 스킬의 잠금 해제');
   // 레벨, 시너지, 중복 강화, 배속, 전수 탐색과 비교
   const dd=statsNow(),cb=foeCtx(true),ev=(...l)=>evalSkills(l,dd,cb);own('S01',90);own('S06',1);own('S07',1);A(ev('S01').dps>ev('S06').dps&&skillJudge('boss').score(['S01'])>skillJudge('boss').score(['S06']),'고레벨 하위 등급');own('S14',1);A(skillJudge('boss').score(['S01'])>skillJudge('boss').score(['S14']),'레벨 90 노멀 > 레벨 1 레어');
   A(ev('S15','S21').synergy>0&&ev('S15','S21').total-ev().total>(ev('S15').total-ev().total)+(ev('S21').total-ev().total),'강화 + 공격 시너지');const g1=k=>ev(...k).buff;A(g1(['S15','S20','S29'])<(1+g1(['S15']))*(1+g1(['S20']))*(1+g1(['S29']))-1,'겹친 강화는 덜 친다');
   S.skill.mode='all';const n1=JSON.stringify(bestSkills());S.speed=1;A(JSON.stringify(bestSkills())===n1,'배속은 점수를 바꾸지 않음');S.speed=4;
   for(const m in SKILL_AUTO.modes){const J=skillJudge(m),pl=SKILL_IDS.filter((_,i)=>i%3!==1).slice(4,17),f=J.score;let bx=0;const go=(i,l)=>{if(l.length===6){bx=Math.max(bx,f(l));return}if(pl.length-i<6-l.length)return;go(i+1,[...l,pl[i]]);go(i+1,l)};go(0,[]);A(f(bestSet(f,pl,[],[[]]))>bx*.995,'전수 탐색 '+m)}
   const pick_=m=>bestSkills(m).next,val=(l,boss)=>evalSkills(l,dd,foeCtx(boss));A(val(pick_('boss'),true).dps>=val(pick_('hunt'),true).dps*.999&&val(pick_('hunt'),false).total>=val(pick_('boss'),false).total*.98,'사냥과 보스 최적화');A(val(pick_('survive'),true).safe>val(pick_('hunt'),true).safe,'생존 우선');
   // 진짜 전투로 확인: 자동 장착이 등급 높은 순 6개보다 보스를 빨리 잡는다
   {for(const id of SKILL_IDS)own(id,1+5*(5-SKILL[id].r));S.stage=25;const f0=hurt,t0=takeHit,t1=l=>{S.skill.slots=l;buffs=[];allies=[];cds={};fxcd={};recalc();foes=[mob('orc','boss',0)];foes[0].hp=foes[0].max=statsNow().attack*400;const e=foes[0];hp=D.maxHp;killed=0;let t=0;while(e.hp>0&&t<900){step(.05);hp=D.maxHp;bossT=0;t+=.05}foes=[];S.items=[];S.stage=25;return t};takeHit=()=>{};const sum=l=>[1,2,3,4].reduce(a=>a+t1(l),0),au=sum(pick_('boss')),tp=sum([...SKILL_IDS].slice(-6));takeHit=t0;o.boss=[au,tp];A(au<tp,'실전 '+au+' '+tp)}
   // 오프라인 사냥 속도
   reset();own('S23',30);S.hunt=.3;const h_=S.hunt;setSlot('S23',5);A(S.hunt>h_,'오프라인 반영');dropSlot('S23');A(Math.abs(S.hunt/h_-1)<1e-9,'빼면 원래대로');
   reset();localStorage.setItem(KEY,JSON.stringify({...S,skill:{...S.skill,lock:['S30','S02',5],mode:'x'}}));A(load().skill.lock.join()==='S02'&&load().skill.mode==='all','잠금 검증');
   for(const id of SKILL_IDS)own(id,1);S.stage=9;S.best=8;recalc();PASS='bake';for(const id of SKILL_IDS){foes=[mob('goblin','normal',0),mob('golem','boss',1)];foes.forEach(e=>{e.x=HX+40;e.hp=e.max=1e15});hp=D.maxHp*.5;S.skill.own[id]={lv:100,mat:0};castSkill(id);stepAllies(1);render();fxStep(.1);render();
    const q=skillInfo(id,100);if(q.dmg)A(foes[0].hp<1e15,'피해 '+id);if(q.st&&STATUS[q.st[0]].boss)A(Math.abs(foes[1].st[q.st[0]]?.t/foes[0].st[q.st[0]].t-.25)<1e-9,'보스 25% '+id)}
   for(const t of Object.values(TEMPLATE))if(t.fx){foes=[mob('goblin','normal',0),mob('bat','elite',1)];foes.forEach(e=>e.x=150);lastSkill='S02';runFx(t.fx,foes[0]);A(Number.isFinite(hp)&&Number.isFinite(D.attack),t.fx.id)}
   for(let i=0;i<50;i++){buffs.push({id:'S20',s:{attackPercent:0},t:1});castSkill('S20');allies.length<30||A(0,'소환수 중첩')}A(buffs.filter(x=>x.id==='S20').length===1,'강화 중첩 금지');
   // 저장과 복구
   reset();for(let i=0;i<40;i++)S.items.push(makeItem({grade:'boss',level:i+1}));equipBest();S.skill.own.S30={lv:7,mat:3};setSlot('S30',5);S.income.tap=55;S.paid={gear:37,skill:5,hero:3,pet:4};Object.assign(S,{stage:47,best:49,safe:48,wall:{at:50,n:2},speed:2,go:false,retry:false,goal:'boss',fuseTop:3});A(save(),'저장');const l=load();S.goal='boss';A(Object.keys(SLOTS).every(k=>l.gear[k]===S.gear[k])&&Object.keys(l.gear).length===7,'복구 gear');for(const k of['goal','fuseTop','bagUp','items','skill','paid','income','stats','stone','level','stage','best','safe','wall','speed','go','retry'])A(JSON.stringify(l[k])===JSON.stringify(S[k]),'복구 '+k);
   localStorage.setItem(KEY,JSON.stringify({...S,items:[null,{templateId:'x'},...S.items,S.items[0],{...S.items[1],instanceId:'z',itemLevel:-1}],gear:{weapon:'없음',helmet:5},skill:{own:{S99:{lv:3},S01:{lv:'x'},S02:{lv:500,mat:-1}},slots:['S02','S02','S30',7]},box:'?',gold:'x',stage:-3,best:9e9,safe:'a',wall:{at:3},speed:3}));
   const m=load();A(m.items.length===40&&m.gold===0&&m.stage===1&&m.best===2000&&m.safe===1&&!m.wall&&m.speed===4&&!m.gear.weapon&&m.skill.own.S02.lv===100&&m.skill.slots.filter(Boolean).length===1&&!m.box.length,'손상된 저장');
   o.fmt=[fmt(9999),fmt(1e4),fmt(1.5e8),fmt(1234567),fmt(2e12),fmt(3.4e15),fmt(56e18),fmt(1e40)].join();A(o.fmt==='9,999,10K,150M,1.23M,2T,3.4Qa,56Qi,1.00e+40',o.fmt);
   // 스테이지 진행. god: 항상 이기고, 약하게: 한 대에 쓰러진다
   const rc=recalc,god=()=>{const d0=D;recalc=()=>{};D={...D,attack:1e300,maxHp:1e300};hp=1e300;return()=>{D=d0;hp=d0.maxHp;recalc=rc}},sec=(n,f)=>{for(let i=0;i<n*20;i++){step(1/20);loot=[];if(f&&f())return i/20}return null};
   reset();S.trash=Object.fromEntries(RARITIES.map(r=>[r,true]));let back=god();const seen=[];let kills=0;const h0=hurt;hurt=(e,...a)=>{const p=e.hp>0;h0(e,...a);if(p&&e.hp<=0)kills++};
   for(let g=1;g<=10;g++){kills=0;const want=stageInfo(g).plan.count??1;A(S.stage===g,'순서 '+g);sec(400,()=>S.stage!==g);A(kills===want&&S.best===g,`${g} 처치 ${kills}/${want}`);seen.push(kills)}A(S.stage===11&&S.safe===9,'2-1로 이동');
   const clear1=S.income.clear;A(clear1>0,'최초 보상');A(pickStage(3)&&!S.go&&S.stage===3,'클리어한 스테이지 선택');A(!pickStage(12)&&!pickStage(0)&&!pickStage(NaN)&&S.stage===3,'잠긴 스테이지');let laps=0;sec(120,()=>{A(S.stage===3,'반복');if(killed===0&&!foes.length)laps++;return laps>60});A(S.income.clear===clear1&&S.best===10&&S.safe===3,'반복 보상 중복 없음');
   S.go=true;sec(120,()=>S.stage===11);A(S.stage===11,'자동 진행을 켜면 최전선으로');
   // 월드 보스와 마지막 스테이지
   S.best=99;moveTo(100);sec(1);sec(30,()=>foes.length);A(foes.length===1&&foes[0].kind==='world'&&foes[0].name===WORLDS[0].final[1]&&Math.abs(foes[0].hp/(26-2)/10/40/1.012**99/HARD.hp[0]/stageTune(100)[0]-1)<1e-9,'월드 최종 보스');const st0=S.stone;sec(60,()=>S.stage===101);A(S.stage===101&&S.best===100&&S.stone>=st0+FIRST.world.stones,'다음 월드');
   S.best=1999;moveTo(2000);sec(60,()=>S.best===2000);const c2=S.income.clear;A(S.stage===2000&&note==='모든 스테이지 클리어!','끝');sec(60);A(S.stage===2000&&S.income.clear===c2&&Number.isFinite(S.gold),'끝 뒤 반복');back();
   // 처치 보상은 배속과 무관하고 공식과 같다
   reset();S.stage=501;S.best=500;let e=mob('goblin','elite',0);foes=[e];const g0=S.gold;hurt(e,1e99);A(Math.abs((S.gold-g0)/(BASE.gold*GROW.gold**500*4)-1)<1e-9,'골드 공식');A(Math.abs(mob('goblin','normal',0).atk/(4*10*HARD.atk[5]*stageTune(501)[1]*1.009**500)-1)<1e-9&&Math.abs(mob('goblin','normal',0).def/(25*stageTune(501)[2]*1.006**500)-1)<1e-9,'몬스터 공식');
   // 보스 제한시간 60초(게임 시간), 물러남, 재도전 켬과 끔
   for(const retry of[true,false]){reset();S.trash=Object.fromEntries(RARITIES.map(r=>[r,true]));S.best=4;S.safe=4;S.retry=retry;S.auto=false;back=god();D.attack=1e-9;moveTo(5);sec(9,()=>foes.length);const t=sec(80,()=>S.stage!==5);A(Math.abs(t-60)<.2&&S.stage===4&&S.wall.at===5&&S.best===4,'60초 '+t+' '+S.stage);D.attack=1e300;let n=0,p=0;const at=sec(600,()=>{if(killed<p)n++;p=killed;return S.stage!==4});if(retry)A(S.stage===5&&n===BOSS_RULE.retryAfter-0,'재도전 '+n);else{A(at===null&&S.stage===4&&n>5,'재도전 끔');S.retry=true;sec(100,()=>S.stage===5);A(S.stage===5,'다시 켜면 도전')}back()}
   // 쓰러지면 안정 스테이지로, 거기서도 지면 더 아래로. 보스 칸은 건너뛴다
   reset();S.best=6;S.safe=6;moveTo(7);const die=()=>{hp=-1;hst={};down=0;foes=[mob('goblin','normal',0)];step(.01);A(down>0,'쓰러짐');sec(3,()=>down<=0)};die();A(S.stage===6&&S.wall.at===7&&hp===D.maxHp,'후퇴');die();A(S.stage===4&&S.safe===4,'보스 칸 건너뜀 '+S.stage);for(let i=0;i<6;i++)die();A(S.stage===1&&S.safe===1,'1 아래로는 안 감');
   // 던전은 스테이지 진행을 건드리지 않고, 실패하면 열쇠를 돌려준다
   reset();S.best=5;moveTo(6);A(enterDungeon()&&S.stage===6,'던전');die();A(!dungeon&&S.stage===6&&S.keys===DUNGEON.keys&&!S.wall,'던전 실패');
   // 배속: 같은 게임 시간이면 결과가 같다. 프레임 수는 그대로이고 한 프레임에 나눠 돌린다
   const real=Math.random,run1=sp=>{let q=7;act=next=null;Math.random=()=>(q=q*16807%2147483647)/2147483647;reset();S.speed=sp;S.lv.atk=S.lv.hp=S.lv.reg=20;recalc();hp=D.maxHp;S.trash=Object.fromEntries(RARITIES.map(r=>[r,true]));kills=0;const dt=1/60;for(let f=0;f<60*240/sp;f++){for(let i=0;i<S.speed;i++)step(dt);loot=[]}Math.random=real;return[S.best,S.income.monster,S.exp,S.level,D.attack].join()};const sp1=run1(1);const sp2=run1(2),sp4=run1(4);A(sp1===sp2&&sp1===sp4&&S.best>=4,'배속 결과 '+[sp1,sp2,sp4].join(' / '));o.speed=sp1;
   S.safe=3;S.hunt=1;const of=S.speed=1,o1=offlineGold(3600);S.speed=4;A(Math.abs(offlineGold(3600)/o1-4)<.001&&Math.abs(o1-BASE.gold*GROW.gold**2*3600*.9*(1+goldBase()/100)*(1+D.offlineReward/100))<=1,'오프라인: 배속 한 번, 90%');const b4=S.best;S.stage=9;A(offlineGold(3600)===Math.floor(offlineGold(3600))&&S.best===b4,'오프라인은 돌파하지 않음');hurt=h0;
   // 드롭률과 부위
   reset();S.stage=5;S.best=4;const c={};for(const k in KIND){let n=0;for(let i=0;i<40000;i++){if(dropFrom({k:'orc',kind:k,x:100,h:50}))n++;S.items=[];S.box=[]}c[k]=n/400;A(Math.abs(c[k]-KIND[k].drop)<1,'드롭률 '+k+c[k])}loot=[];o.drop=c;
   return o});
  console.log('드롭률 4만 회씩(%)',r.drop);
  await p.close();
 }
 async function migrate(){ // 예전 버전 저장 데이터
  const p=await open(PHONE,{gold:5000,stage:40,t:Date.now()-7200e3,lv:{atk:60,hp:60,reg:55,spd:40,cri:60,cd:40},gear:{sword:{s:'sword',r:4,p:38},cape:{s:'cape',r:1,p:30},helm:{s:'shield',r:1,p:1}},bag:[{s:'helm',r:2,p:9},null,{s:'x',r:0,p:1}]});
  assert(await p.locator('#off').isVisible());
  const r=await p.evaluate(()=>({stage:S.stage,lv:S.lv.atk,level:S.level,gear:worn().map(i=>[T(i).slot,T(i).r,i.itemLevel]),n:S.items.filter(i=>i.acquisitionSource==='legacy').length,off:S.items.length+S.box.length,gold:S.gold,exp:5000+Math.floor(4*1.25**39*(1+D.goldGain/100)*2*.9*7200),st:[S.best,S.safe,S.go,S.speed,oldRate],want:[38,30].map(newLevel),slots:slotIds(),old:!!localStorage.getItem(KEY+'-old')}));
  assert.deepEqual([r.stage,r.lv,r.level,r.n,r.old],[40,60,40,3,true]);assert.deepEqual(r.gear,[['weapon',4,r.want[0]],['ring2',1,r.want[1]]]);assert.deepEqual(r.st,[39,39,true,4,null]);assert.deepEqual(r.slots,['S02','S08','S04']);assert.equal(r.off,3+4);near(r.gold/r.exp,1,.01,'오프라인 90%');
  const ids=await p.evaluate(()=>S.items.map(i=>i.instanceId+JSON.stringify(i.randomOptions)).slice(0,3));await p.click('#offok');await p.reload();await p.evaluate(()=>ready);assert.deepEqual(await p.evaluate(()=>S.items.map(i=>i.instanceId+JSON.stringify(i.randomOptions)).slice(0,3)),ids);
  await p.close();
  // 바로 이전 버전 저장 데이터: 능력치는 그대로, 한 번만 옮긴다
  const it=(id,t,l,o)=>({instanceId:id,templateId:t,itemLevel:l,enhancement:7,randomOptions:o,isLocked:true,isFavorite:false,acquiredAt:1}),q=await open(PHONE,{gold:1e6,stone:9,stage:28,base:1,hunt:3,level:47,exp:26000,t:Date.now()-3600e3,items:[it('a','WPN_LEG_001',30,[{stat:'attackFlat',value:12345}])],box:[it('b','WPN_LEG_002',12,[])],gear:{weapon:'a'},paid:{gear:30,skill:0},skill:{own:{S02:{lv:12,mat:3}},slots:['S02']},lv:{atk:70,hp:70,reg:60,spd:30,cri:20,cd:10}});
  const see=()=>q.evaluate(()=>({s:[S.stage,S.best,S.safe,S.level,S.paid.gear,lvOf('S02'),S.v],lv:[byId('a').itemLevel,S.box[0]?.itemLevel],base:baseValue(byId('a')),old:SLOTS.weapon.base[4]*1.17**29*enhanceMult(7),opt:byId('a').randomOptions,gold:S.gold,want:1e6+4*1.25**27*3*.9*3600,ex:S.exp/expNeed(S.level),bak:JSON.parse(localStorage.getItem(KEY+'-v1')).items[0].itemLevel}));
  const v=await see();assert.deepEqual(v.s,[28,27,27,47,30,12,2]);near(v.base/v.old,1,.009,'장비 능력치 유지');assert.deepEqual(v.opt,[{stat:'attackFlat',value:12345}]);near(v.gold/v.want,1,.01,'옮기기 전 오프라인 골드');assert(v.ex<=1);assert.equal(v.bak,30);await q.click('#offok');await q.reload();await q.evaluate(()=>ready);const v2=await see();assert.deepEqual(v2.lv,v.lv);assert.deepEqual(v2.s,v.s);await q.close();
 }
 async function bot(){ // 자동 진행: 실제 15분, 그리고 오프라인 골드 = 같은 스테이지 사냥 골드의 90%
  const p=await open(PHONE);const r=await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const o={};let deaths=0,d=0;
   for(let i=0;i<20*60*60;i++){step(1/20);if(down>0&&!d)deaths++;d=down>0;if(i%100===0){loot=[];parts=[];let u;while(u=UPS.filter(canBuy).sort((a,b)=>cost(a)-cost(b))[0])buy(u)}
    if(i%800===0){equipBest();dump(bagItems(),'salvage');if(S.gold>800){summonSkill(10);summonBusy=false;mergeAll()}}if(i%12000===11999)o[(i+1)/4800+'분']=stageName(S.stage)+', 레벨 '+S.level+', 쓰러짐 '+deaths}
   const st=Math.max(1,Math.floor(S.best/10)*10-4);pickStage(st);S.trash=Object.fromEntries(RARITIES.map(r=>[r,true]));for(let i=0;i<12000;i++)step(1/20);const g=S.income.monster,T=20*60*10;let sum=0,n=0;for(let i=0;i<T;i++){step(1/20);if(i%600===0){sum+=S.hunt;n++}loot=[]}buffs=[];recalc();S.hunt=sum/n;
   o.ratio=offlineGold(T/20/S.speed)/(1+D.offlineReward/100)/(S.income.monster-g);o.at=[S.stage,S.safe].join()===[st,st].join();o.finite=[S.gold,hp,D.attack].every(Number.isFinite);return o});
  console.log('자동 진행(실제 시간)',r);assert(r.finite&&r.at);near(r.ratio,.9,.12,'오프라인 / 온라인 사냥 골드');await p.close();
 }
 async function tap(){ // 골드 터치
  const p=await open(PHONE);await p.evaluate(()=>{hurt=()=>{};clearStage=()=>moveTo(S.stage)});const n=()=>p.evaluate(()=>S.income.tap),box=await p.locator('#tap').boundingBox(),x=box.x+150,y=box.y+25;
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
  // 배속과 관계없이 초당 10회 x 터치당 골드(최고 클리어 100이면 2)
  for(const v of[1,2,4]){await p.waitForTimeout(1100);await p.evaluate(v=>{S.best=100;S.speed=v},v);await p.mouse.move(x,y);const a=await n(),t=Date.now();await p.mouse.down();await p.waitForTimeout(3000);await p.mouse.up();near((await n()-a)/2,(Date.now()-t)/100,3,v+'배속 터치')}
  await p.close();
 }
 async function screens(){ // 창, 버튼, 배치, 그래픽 복구
  const p=await open({width:360,height:640},{v:2,gold:1e6,stage:6,best:5,safe:4,items:[],stone:500,level:8,t:Date.now(),lv:{atk:25,hp:25,reg:20,spd:5,cri:2}}),pic=async n=>shots&&p.screenshot({path:`${shots}/${n}.png`});
  await p.waitForTimeout(1500);await pic('1-battle');const lv=()=>p.evaluate(()=>S.lv.atk);let a=await lv();await p.click('#u-atk');assert.equal(await lv(),a+1);await p.hover('#u-atk');await p.mouse.down();await p.waitForTimeout(800);await p.mouse.up();assert(await lv()>a+3);
  for(const x of[1,2,4]){await p.click('#x'+x);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(KEY)).speed),x);const c=()=>p.evaluate(()=>[clock,performance.now()]),a=await c();await p.waitForTimeout(700);const b=await c();if(shots)console.log(x+'배속: 실제 1초에 게임 시간',((b[0]-a[0])*2/(b[1]-a[1])*1000).toFixed(2),'초')}
  for(const k of['go','retry']){await p.click('#'+k);assert.deepEqual(await p.evaluate(k=>[S[k],JSON.parse(localStorage.getItem(KEY))[k],$(k).textContent.endsWith('OFF')],k),[false,false,true]);await p.click('#'+k)}
  await p.click('#stagebtn');await p.waitForTimeout(150);assert.deepEqual(await p.evaluate(()=>[$('worlds').children.length,$('worlds').querySelectorAll(':disabled').length,$('mids').children.length,$('subs').children.length,$('subs').querySelectorAll(':disabled').length]),[20,19,10,10,4]);await pic('1-stages');await p.click('[data-g="3"]');assert.deepEqual(await p.evaluate(()=>[S.stage,S.go,$('stages').open]),[3,false,false]);await p.click('#stagebtn');await p.click('#gotop');assert.equal(await p.evaluate(()=>S.stage),6);await p.click('#go');
  await p.click('#sumbtnopen');await p.waitForTimeout(200);assert((await p.textContent('#one')).includes('100 G')&&(await p.textContent('#ten')).includes('800 G')&&(await p.textContent('#ten')).includes('20% 할인'));
  await p.evaluate(()=>{$('ten').click();$('ten').click();$('ten').click()});assert.equal(await p.evaluate(()=>S.stats.summons),10);await p.click('#skip');await p.waitForTimeout(1000);assert.equal(await p.locator('#sumr .cell').count(),10);await pic('2-summon');
  await p.locator('#sumr .cell').first().click();assert(await p.locator('#item').isVisible());await p.click('#item [data-close]');await p.click('#sumagain');await p.click('#skip');assert.equal(await p.evaluate(()=>S.stats.summons),20);assert((await p.textContent('#one')).includes('106 G')&&(await p.textContent('#ten')).includes('848 G'));
  await p.click('#tab-pet');await p.evaluate(()=>{$('ten').click();$('ten').click()});assert.equal(await p.evaluate(()=>S.pet.pulls),10);await p.click('#skip');await p.waitForTimeout(1000);assert.equal(await p.locator('#sumr .cell.pt').count(),10);await pic('2-petsum');
  await p.click('#tab-skill');await p.click('#one');await p.waitForSelector('#sumagain:visible',{timeout:9000});assert.equal(await p.evaluate(()=>S.skill.pulls),1);await p.click('#ratesbox summary');await pic('3-rates');await p.click('#summon [data-close]');
  await p.click('#bagbtn');await p.click('#growbtn');await p.click('#growbtn');assert(await p.evaluate(()=>S.bagUp===1&&$('bagt').textContent.endsWith('/220')));await pic('4-bag');await p.click('#best');assert(await p.evaluate(()=>worn().length===0));await pic('4-plan');await p.click('#planok');assert(await p.evaluate(()=>worn().length>0&&!$('plan').open&&$('worn').textContent.includes('EQUIPPED')&&$('list').textContent.includes('NEW')));await pic('4-bag2');
  await p.evaluate(()=>{for(const [r,n] of[[3,6],[0,31]])for(let i=0;i<n;i++)S.items.push(makeItem({slot:'weapon',rarity:r,level:20+i}));bagUI();openItem(S.items.find(i=>T(i).slot==='weapon'&&T(i).r===3&&!isWorn(i)))});assert(await p.evaluate(()=>$('itemb').querySelectorAll('.card').length===2&&['전투력','방어력 관통','생명력 흡수'].every(x=>$('itemb').querySelector('.cmp').textContent.includes(x))&&['장비 장착','장비 잠금','즐겨찾기','강화','합성','판매','닫기'].every(x=>[...$('itemb').querySelectorAll('.bar button')].some(b=>b.textContent.startsWith(x)))));await pic('4-compare');
  await p.click('#item [data-a=fuse]');assert(await p.evaluate(()=>$('fuse').open&&fus.mats.length===1&&$('fugo').disabled));await p.click('#fuauto');await pic('4-fuse');const c0=await p.evaluate(()=>S.items.length);await p.evaluate(()=>{$('fugo').click();$('fugo').click()});assert.deepEqual(await p.evaluate(()=>[S.items.length,fus.state,JSON.parse(localStorage.getItem(KEY)).items.length]),[c0-4,'play',c0-4]);await p.waitForTimeout(700);await pic('4-fuse2');await p.waitForTimeout(1100);await pic('4-fuse3');await p.waitForFunction(()=>fus.state==='done');await p.waitForTimeout(500);await pic('4-fuse4');
  assert.equal(await p.evaluate(()=>T(fus.out[0]).r),4);await p.click('[data-f=back]');await p.selectOption('#furar','0');await p.click('#fubatch');assert(await p.evaluate(()=>fus.state==='ask'&&/사라지는 장비.*매직/.test($('fuout').textContent)));await pic('4-ask');await p.click('[data-f=go]');assert(await p.evaluate(()=>fus.state==='done'&&fus.out.every(i=>T(i).r===1)));await p.click('[data-f=back]');await p.selectOption('#fumax','3');if(await p.locator('#fuall').isEnabled()){assert(await p.evaluate(()=>{const k=S.items.length;$('fuall').click();return S.items.length===k}),'묻기만 하고 합성하지 않는다');await p.click('[data-f=back]');await p.click('#fuall');await p.click('[data-f=go]')}await pic('4-fuse5');await p.click('#fuse [data-close]');await p.selectOption('#frar','0');await p.selectOption('#frar','');await p.selectOption('#fmax','4');await p.click('#sellall');assert(await p.evaluate(()=>{window.old=listed.filter(i=>T(i).r<5).map(i=>i.instanceId);const i=makeItem({slot:'armor',rarity:1,level:1});window.fresh1=i.instanceId;showLoot(i,200,30,grant(i));return old.length>0&&old.every(byId)}));await p.click('#sellall');assert(await p.evaluate(()=>!old.some(byId)&&!!byId(fresh1)));
  await p.evaluate(()=>{const i=makeItem({slot:'necklace',rarity:4,level:5});S.items.push(i);bagUI();openItem(i)});await p.evaluate(()=>{S.gold=S.stone=1e8;itemUI()});await p.click('[data-a=enh]');await p.locator('[data-l]').first().check();await p.click('[data-r=all]');await p.waitForTimeout(200);await pic('5-refine');await p.click('[data-a=new]');await p.click('[data-a=on]');assert(await p.evaluate(()=>worn().some(i=>T(i).slot==='necklace'&&i.enhancement===1)));await p.click('#item [data-close]');await p.click('#bag [data-close]');
  await p.evaluate(()=>{S.skill.own.S21={lv:49,mat:20}});await p.click('#skillbtn');await p.waitForTimeout(200);await pic('6-skills');await p.click('[data-lock=S08]');await p.selectOption('#skmode','boss');await p.click('#skauto');assert(await p.evaluate(()=>S.skill.slots.includes('S08')&&S.skill.slots.includes('S21')&&/예상 DPS.*전투 효율.*새로 장착/.test($('skres').textContent)&&JSON.parse(localStorage.getItem(KEY)).skill.lock[0]==='S08'));await p.waitForTimeout(200);await pic('6-auto');await p.click('[data-sk=S21]');await p.click('[data-m="1"]');assert.equal(await p.evaluate(()=>lvOf('S21')),50);await p.locator('#sk [data-i="4"]').click();assert.equal(await p.evaluate(()=>S.skill.slots[4]),'S21');await p.waitForTimeout(200);await pic('7-skill');await p.click('#sk [data-close]');await p.click('#skill [data-close]');
  await p.evaluate(()=>{$('toast').className='';document.querySelectorAll('dialog[open]').forEach(d=>d.close());S.gold=1e8;S.hero.own.demon_F={lv:99,g:0,p:160,open:false};ui()});assert(await p.evaluate(()=>$('hrn').textContent==='▲'));await p.click('#herobtn');assert.equal(await p.locator('.hc').count(),24);await pic('7-heroes');
  await p.selectOption('#hown','1');assert.equal(await p.locator('.hc').count(),1);await p.selectOption('#hown','');await p.selectOption('#hrace','demon');assert.equal(await p.locator('.hc').count(),2);await p.click('[data-h=demon_F]');await p.click('[data-a=open]');await p.click('[data-a=lv]');await p.click('[data-a=tr]');await p.click('[data-a=cmp]');assert(await p.evaluate(()=>S.hero.own.demon_F.g===1&&S.hero.own.demon_F.p===0&&/비교/.test($('hdb').textContent)));await pic('7-hero');
  await p.click('[data-a=on]');assert(await p.evaluate(()=>S.hero.on==='demon_F'&&JSON.parse(localStorage.getItem(KEY)).hero.on==='demon_F'&&$('hdb').scrollWidth<=$('hdb').clientWidth));await p.click('#hd [data-close]');await p.click('#herosum');await p.evaluate(()=>{$('ten').click();$('ten').click()});assert.equal(await p.evaluate(()=>S.hero.pulls),10);await p.click('#skip');await p.waitForTimeout(1000);assert.equal(await p.locator('#sumr .hs').count(),10);await pic('7-herosum');await p.click('#summon [data-close]');await p.waitForTimeout(400);await pic('7-battle');
  await p.evaluate(()=>{PET_IDS.forEach((sp,i)=>S.pet.items.push(makePet(i%6,'t',sp),makePet(0,'t',sp)))});await p.click('#petbtn');await p.click('#petauto');assert(await p.evaluate(()=>S.pet.slots.every(Boolean)&&/예상 피해/.test($('petres').textContent)&&$('pet').scrollWidth<=$('pet').clientWidth));await pic('7-pets');
  await p.selectOption('#pettype','def');assert.equal(await p.evaluate(()=>[...$('petlist').querySelectorAll('[data-pet]')].every(b=>PETS[petById(b.dataset.pet).sp].type==='def')),true);await p.locator('#petlist .cell').first().click();await p.click('#petdb [data-a=lock]');await p.click('#petdb [data-a=fav]');assert(await p.evaluate(()=>petById(curPet).lock&&petById(curPet).fav&&JSON.parse(localStorage.getItem(KEY)).pet.items.some(x=>x.lock&&x.fav)));await pic('7-pet');await p.click('#petd [data-close]');
  await p.click('#petfuse');await p.click('#pfpick');const pn=await p.evaluate(()=>S.pet.items.length);await p.evaluate(()=>{$('pfgo').click();$('pfgo').click()});assert.equal(await p.evaluate(()=>S.pet.items.length),pn-4);await p.waitForTimeout(400);await pic('7-petfuse');await p.click('#pfout [data-f=back]');await p.click('#pfall');assert(await p.evaluate(()=>/사라지는 펫/.test($('pfout').textContent)));await p.click('#pfout [data-f=go]');assert(await p.evaluate(()=>S.pet.fusions>1&&S.pet.items.some(x=>x.lock)));await p.evaluate(()=>{$('toast').className='';document.querySelectorAll('dialog[open]').forEach(d=>d.close());S.ult.gauge=100;ui()});
  await p.waitForFunction(()=>foes.some(e=>e.x<view()));assert(await p.evaluate(()=>!$('ult').disabled&&$('ult').textContent.includes('ULTIMATE READY')));await pic('7-ultready');await p.evaluate(()=>{if(!foes.length)spawn();foes[0].x=200;foes[0].hp=foes[0].max=1e30;S.speed=1;$('ult').click();$('ult').click()});assert(await p.evaluate(()=>S.ult.uses===1&&$('ult').disabled));await p.waitForTimeout(450);await pic('7-ult');
  await p.evaluate(()=>{for(const id of SKILL_IDS)delete cds[id]});await p.evaluate(()=>{S.dun.gold.best=1000;S.dun.gold.left=3;S.dun.hero.best=40;S.speed=1;setDeck([null,null,null,null,null]);ui()});await p.click('#dunbtn');await p.waitForTimeout(500);assert.equal(await p.locator('.dc').count(),4);assert.equal(await p.locator('#dunl [data-sw="5"]:disabled').count(),3);await pic('8-dungeons');
  await p.click('[data-see][data-k=gold]');assert(await p.evaluate(()=>/🔒/.test($('dundb').querySelector('[data-d="2"]').textContent)&&!/🔒/.test($('dundb').querySelector('[data-d="1"]').textContent)&&$('dundb').querySelector('[data-go]').textContent==='Nightmare Stage 1 도전'));await p.click('#dundb [data-d="2"]');assert(await p.evaluate(()=>/Nightmare Stage 1,000을 클리어하면/.test($('dundb').textContent)));await pic('8-detail');
  await p.evaluate(()=>{const b=$('dundb').querySelector('[data-sw="1"]');b.click();b.click()});assert.deepEqual(await p.evaluate(()=>[S.dun.gold.left,$('dunres').open,$('dund').open]),[2,true,false]);await pic('8-sweep');await p.waitForTimeout(450);await p.click('[data-list]');await p.click('#dunl [data-go=hero]');
  assert(await p.evaluate(()=>dg.k==='hero'&&!$('dun').open&&!$('dunexit').hidden&&$('stagebtn').hidden));await p.waitForTimeout(900);await pic('8-dungeon');await p.click('#dunexit');assert(await p.evaluate(()=>!dg&&$('dunres').open&&S.dun.hero.left===5&&!$('stagebtn').hidden));await p.waitForTimeout(450);await p.click('[data-list]');
  await p.click('#keydun');assert(await p.evaluate(()=>dungeon&&!dg&&!$('dun').open));
  assert.deepEqual(await p.evaluate(()=>{dungeon=true;S.keys=3;const n=S.items.length+S.box.length;stageCheck();return[S.keys,S.items.length+S.box.length-n,S.items.at(-1).acquisitionSource]}),[2,3,'dungeon']);
  await p.evaluate(()=>{$('toast').className=''});for(const [w,h] of[[360,560],[320,568],[720,760]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&$('panel').getBoundingClientRect().bottom<=innerHeight+1&&$('menu').getBoundingClientRect().left>=0&&Math.abs($('scene').offsetHeight/innerHeight-.65)<.01&&$('ups').scrollWidth<=$('ups').clientWidth&&$('ctl').scrollWidth<=$('ctl').clientWidth&&$('ctl').getBoundingClientRect().right<=innerWidth&&$('ctl').getBoundingClientRect().bottom<$('menu').getBoundingClientRect().top),'배치 '+w)}await pic('9-wide');
  await p.evaluate(()=>{slow=3});await p.waitForTimeout(400);assert(await p.evaluate(()=>sharp===1&&cv.width===Math.round(W)));
  assert(await p.evaluate(()=>!!gl&&!U2&&gl.getError()===0));
  await p.evaluate(async()=>{const x=gl.getExtension('WEBGL_lose_context');x.loseContext();await new Promise(r=>setTimeout(r,200));x.restoreContext();await new Promise(r=>setTimeout(r,400))});
  assert(await p.evaluate(()=>{render();const b=new Uint8Array(4);gl.readPixels(cv.width>>1,cv.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);return b[0]+b[1]+b[2]>60&&gl.getError()===0}));
  // 글꼴에 없는 글자가 없는지
  const miss=await p.evaluate(async src=>{const f=[...new Set([...src].filter(c=>c>='가'&&c<='힣'))],c=document.createElement('canvas').getContext('2d'),w=(c2,font)=>{c.font=font;return c.measureText(c2).width};return f.filter(ch=>w(ch,"40px 'Black Han Sans',monospace")===w(ch,'40px monospace')&&w(ch,"40px 'Black Han Sans',serif")===w(ch,'40px serif')&&w(ch,"40px 'Black Han Sans',monospace")===40).join('')},fs.readFileSync(D+'gear-data.js','utf8')+fs.readFileSync(D+'stage-data.js','utf8')+fs.readFileSync(D+'fusion.js','utf8')+fs.readFileSync(D+'pet-data.js','utf8')+fs.readFileSync(D+'pet.js','utf8'));if(miss)console.log('글꼴 확인 필요:',miss.slice(0,40));
  await p.close();
 }
 async function offline(){ // 한 번 연 뒤에는 인터넷 없이 완전히 열려야 한다
  const c=await b.newContext({viewport:PHONE}),o=await c.newPage();await o.goto(url);await o.evaluate(()=>navigator.serviceWorker.ready);await o.waitForTimeout(300);assert(await o.evaluate(()=>note==='오프라인 준비 완료'));
  await o.evaluate(()=>{S.gold=777;save()});await o.reload();await o.evaluate(()=>ready);await o.close();
  const o2=await c.newPage();o2.on('pageerror',e=>errs.push(e.stack));await c.setOffline(true);await o2.route('**/*',r=>r.continue());await o2.goto(url);await o2.evaluate(()=>ready);const c0=await o2.evaluate(()=>clock);await o2.waitForTimeout(4000);
  assert(await o2.evaluate(c0=>PUP[S.hero.on].ok&&PUP[S.hero.on].i.width===2048&&SHEET.i.width>1000&&DRAGON.width===192&&clock>c0+1&&S.gold>=777&&document.fonts.check("20px 'Black Han Sans'"),c0));
  assert(await o2.evaluate(async()=>{for(let i=1;i<31;i++){const r=await fetch(`skills/skill_${String(i).padStart(3,'0')}.webp`),q=await fetch(`pets/pet_${String(i).padStart(3,'0')}.webp`);if(!r.ok||!q.ok)return false}return true}));await c.close();
 }
 const only=process.env.ONLY?.split(',');
 await Promise.all(Object.entries({twoway,monsters,pets,ults,upgrades,dungeons,heroes,rules,migrate,bot,tap,screens,offline}).filter(([k])=>!only||only.includes(k)).map(async([k,f])=>{await f().catch(e=>{console.error(k,e);process.exitCode=1});console.log(k,'끝')}));
 assert.deepEqual(errs,[]);console.log(process.exitCode?'실패 있음':'모두 통과');await b.close();srv.closeAllConnections();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
