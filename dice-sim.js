// node dice-sim.js : 노을 다이스를 화면 없이 하루씩 돌려 3000스테이지까지 며칠 걸리는지 본다
// TURNS=하루 턴수(기본 400, 2배속 자동으로 30분쯤), SET="GROW_S=1.01,GOLD_P=1.4"로 규칙 값을 바꿔 볼 수 있다. MAX=초
const fs=require('fs'),D=__dirname+'/docs/';
let src=['stage-data.js','monster-data.js','items.js','gear-data.js','gear.js','hero-data.js','pet-data.js','dungeon-data.js','dice/rules.js'].map(f=>fs.readFileSync(D+f,'utf8')).join('\n');
for(const kv of (process.env.SET??'').split(',').filter(Boolean)){const [k,v]=kv.split('='),n=src.replace(new RegExp(`\\b${k}=[\\d.]+`),`${k}=${v}`);if(n===src&&!src.includes(kv))throw Error('없는 값 '+k);src=n}
const get=new Function('MOB',src+';return n=>eval(n)')({});
module.exports=new Proxy({},{get:(_,n)=>get(n)}); // 규칙 파일의 이름을 그대로 꺼내 쓴다
if(require.main===module){const G=module.exports,{TURNS=400,MAX=50}=process.env,S=G.freshDice();
 // 사람처럼 키운다: 가장 싼 강화부터 사고, 합성하고, 가장 센 영웅을 고른다
 const grow=()=>{for(let g=0;g<4000;g++){const l=[[G.trainCost('atk',S.lv.atk),()=>G.train(S,'atk')],[G.trainCost('hp',S.lv.hp),()=>G.train(S,'hp')],[G.heroCost(S.hero.own[S.hero.on].lv),()=>G.upHero(S,S.hero.on)],...Object.keys(G.GSLOT).filter(s=>S.gear.on[s]).map(s=>[G.slotCost(S.gear.lv[s]??0)*1.6,()=>G.upSlot(S,s)]),...['gear','hero','pet'].map(k=>[G.summonCost(S,k,10),()=>G.summon(S,k,10)])].sort((a,b)=>a[0]-b[0]);let ok=false;for(const [c,f] of l)if(c<=S.gold&&f()){ok=true;break}if(!ok)break}
  G.mergeGear(S);G.bestGear(S);for(const id in S.hero.own)while(G.upTier(S,id));for(const p in S.pet.own)while(G.upPet(S,p));S.hero.on=Object.keys(S.hero.own).filter(i=>S.hero.own[i].open).sort((a,b)=>G.powerOf(S,b)-G.powerOf(S,a))[0];S.pet.on=Object.keys(S.pet.own).sort((a,b)=>S.pet.own[b].g-S.pet.own[a].g).slice(0,3)};
 const t0=Date.now();let day=0,runs=0,wins=0,left=0;
 while(S.best<G.MAX_ST&&day<400&&Date.now()-t0<MAX*1e3){day++;left+=+TURNS;const b=S.best,r0=runs,w0=wins;
  S.gold+=G.patrolGold({...S,patrol:0},10*36e5)+G.patrolGold({...S,patrol:0},6*36e5);for(const k in G.DUN_PATH){S.dun[k].left=3;while(S.dun[k].left){const d=G.simRun(S,{dun:k,ch:S.dun[k].best+1});left-=d.t;G.finish(S,d);if(d.phase!=='clear')while(G.sweep(S,k));if(d.phase!=='clear'&&!S.dun[k].best)break}}grow();
  while(left>0&&S.best<G.MAX_ST){const R=G.simRun(S);runs++;left-=R.t;if(G.finish(S,R).won)wins++;grow()}
  if(day<8||day%10===0||S.best===G.MAX_ST){const h=S.hero.own[S.hero.on];console.log(`${day}일: ${S.best}스테이지 (+${S.best-b}), 승률 ${Math.round((wins-w0)/(runs-r0)*100)}%, 수련 ${S.lv.atk}/${S.lv.hp}, 영웅 ${Object.values(S.hero.own).filter(h=>h.open).length}명 ${h.g}초월 ${h.lv}레벨, 장비 ${Object.keys(G.GSLOT).map(s=>G.gearR(S.gear.items.find(i=>i.id===S.gear.on[s])??{t:S.gear.items[0].t})).join('')} +${Object.values(S.gear.lv)[0]??0}, 펫 ${S.pet.on.map(p=>S.pet.own[p].g).join('')}, 골드 ${S.gold.toExponential(1)}, 세기 ${G.chScale(S.best+1).toExponential(1)}`)}}
 console.log(S.best===G.MAX_ST?'끝':'아직',day,'일',runs,'판',(Date.now()-t0)/1e3,'초')}
