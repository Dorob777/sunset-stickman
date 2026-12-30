// node dice-sim.js : 노을 다이스를 화면 없이 돌려 난이도와 성장 속도를 본다
const fs=require('fs'),D=__dirname+'/docs/';
const src=['stage-data.js','monster-data.js','items.js','gear-data.js','gear.js','hero-data.js','pet-data.js','dungeon-data.js','dice/rules.js'].map(f=>fs.readFileSync(D+f,'utf8')).join('\n');
const get=new Function('MOB',src.replace(/GROW_C=[\d.]+/,m=>process.env.G?'GROW_C='+process.env.G:m).replace('*1.1**Math.max(0,L-42)',m=>process.env.E?`*${process.env.E}**Math.max(0,L-42)`:m).replace(/FOE_HP=[\d.]+,FOE_ATK=[\d.]+/,m=>process.env.F?`FOE_HP=${process.env.F.split(',')[0]},FOE_ATK=${process.env.F.split(',')[1]}`:m)+';return n=>eval(n)')({});
module.exports=new Proxy({},{get:(_,n)=>get(n)}); // 규칙 파일의 이름을 그대로 꺼내 쓴다
if(require.main===module){const G=module.exports;
 // 새 저장으로 시작해 사람처럼 키운다: 모험 -> 골드로 가장 싼 강화 -> 다시
 const S=G.freshDice(),grow=()=>{for(let g=0;g<4000;g++){const l=[[G.trainCost('atk',S.lv.atk),()=>G.train(S,'atk')],[G.trainCost('hp',S.lv.hp),()=>G.train(S,'hp')],[G.heroCost(S.hero.own[S.hero.on].lv),()=>G.upHero(S,S.hero.on)],...Object.keys(G.GSLOT).filter(s=>S.gear.on[s]).map(s=>[G.slotCost(S.gear.lv[s]??0)*1.6,()=>G.upSlot(S,s)]),...['gear','hero','pet'].map(k=>[G.summonCost(S,k,10),()=>G.summon(S,k,10)])].sort((a,b)=>a[0]-b[0]);if(!l[0][1]())break}
  G.mergeGear(S);G.bestGear(S);for(const id in S.hero.own)while(G.upTier(S,id));for(const p in S.pet.own)while(G.upPet(S,p));S.hero.on=Object.keys(S.hero.own).filter(i=>S.hero.own[i].open).sort((a,b)=>G.powerOf(S,b)-G.powerOf(S,a))[0];S.pet.on=Object.keys(S.pet.own).sort((a,b)=>S.pet.own[b].g-S.pet.own[a].g).slice(0,3)};
 let runs=0,turns=0,last=0,line=[];const t0=Date.now();while(S.best<60&&runs<1500&&Date.now()-t0<55e3){const R=G.simRun(S);runs++;turns+=R.t;const w=G.finish(S,R);if(runs%8===0)for(const k in G.DUN_PATH){const d=G.simRun(S,{dun:k,ch:S.dun[k].best+1});G.finish(S,d);S.dun[k].left=3}
  if(w.first){line.push(`${S.best}장: ${runs-last}판째, ${R.t}턴, 전투력 ${G.powerOf(S)}`);last=runs}grow()}
 console.log(line.filter((_,i)=>!process.env.Q||i<6||i%6===5).join('\n'));console.log('모두',runs,'판',turns,'턴, 턴당 5초면',(turns*5/3600).toFixed(1),'시간',(Date.now()-t0)/1e3,'초')}
