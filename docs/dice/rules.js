/* 노을 다이스의 규칙. 화면과 무관한 계산만 있다(ui.js가 보여 주고, dice-test.js가 화면 없이 돌려 본다).
   영웅, 몬스터, 펫, 장비의 이름과 그림은 위 폴더의 *-data.js를 함께 쓴다 */
const rnd=()=>Math.random(),pickW=(l,w)=>{let x=rnd()*l.reduce((a,q)=>a+w(q),0);for(const q of l)if((x-=w(q))<=0)return q;return l.at(-1)},pick1=l=>l[Math.floor(rnd()*l.length)]; // newId는 ../gear.js에 있다

/* ---------- 족보 ----------
   [이름, 기본 배율, 전술 묶음]. 배율과 순서는 사용자가 준 소스의 표 그대로다. 공격 피해 = 공격력 x (10 + 다섯 눈의 합) / 20 x 배율 */
const HANDS={high:['하이 다이스',1,''],pair:['원 페어',1.2,'pair'],two:['투 페어',1.5,'pair'],three:['트리플',1.8,'three'],large:['스트레이트',2.2,'str'],full:['풀하우스',2.6,'full'],four:['포카드',3.2,'four'],five:['파이브 다이스',4.5,'four']},BIG=2.2;
const pipOf=(v,m)=>v+(v<3?m.low:0);
/* 주사위 눈 다섯 개로 만들 수 있는 족보 중 가장 센 것. on: 족보에 든 주사위 번호 */
function bestHand(d,m){
 const at=[[],[],[],[],[],[],[]];d.forEach((v,i)=>at[v].push(i));
 const by=[6,5,4,3,2,1].filter(v=>at[v].length).sort((a,b)=>at[b].length-at[a].length||b-a),n=at[by[0]].length,n2=by[1]?at[by[1]].length:0,l=[];
 const add=(k,on)=>{const mult=HANDS[k][1]+(m.hand[HANDS[k][2]]??0)+m.all,sum=d.reduce((a,v)=>a+pipOf(v,m),0);l.push({k,on,mult,sum,pow:(10+sum)/20*mult*(1+m.six*on.filter(i=>d[i]===6).length)})};
 const top=d.indexOf(Math.max(...d));add('high',[top]);
 if(n>=5)add('five',[0,1,2,3,4]);if(n>=4)add('four',at[by[0]].slice(0,4));if(n>=3)add('three',at[by[0]].slice(0,3));if(n===3&&n2===2)add('full',[0,1,2,3,4]);
 if(n>=2)add('pair',at[by[0]].slice(0,2));if(n>=2&&n2>=2)add('two',[...at[by[0]].slice(0,2),...at[by[1]].slice(0,2)]);
 if(by.length===5&&!(at[1].length&&at[6].length))add('large',[0,1,2,3,4]);
 return l.reduce((a,b)=>b.pow>a.pow?b:a)}

/* ---------- 주사위 스킬 30종 ----------
   주사위 하나에 하나씩 붙고, 그 주사위가 족보에 들 때마다 발동한다. 그림은 ../skills/skill_번호.webp
   d 공격력 배율, all 모든 적, hits 고른 적을 여러 번(쓰러지면 남은 적), heal·shield 최대 체력 %, burn 3턴 동안 턴마다 공격력 배율, stun 기절 확률 %, atk 이번 전투 공격력 %, rr 다음 턴 다시 굴리기, echo 기본 공격의 % 만큼 한 번 더 */
const SK_=(n,r,e,fx,c)=>({n,r,e,fx,c});
const DSK=Object.fromEntries([
SK_('강타',0,{d:.5},'impact','#ffc83c'),SK_('회전 베기',0,{d:.3,all:1},'slash','#fff1dc'),SK_('방패 강타',0,{d:.25,shield:3},'impact','#9fc8ff'),SK_('응급 회복',0,{heal:3},'aura','#8af08a'),SK_('신속',0,{d:.15,rr:1},'tornado','#a8f0ff'),
SK_('화염검',1,{d:.45,burn:.15},'flame','#ff8a2a'),SK_('냉기 참격',1,{d:.5,stun:12},'ice','#8adcff'),SK_('낙뢰',1,{d:.9},'bolt','#ffe95a'),SK_('철벽 방어',1,{shield:6},'dome','#a8c8ff'),SK_('연속 베기',1,{d:.26,hits:3},'slash','#c8e0ff'),
SK_('칼날 폭풍',2,{d:.55,all:1},'tornado','#c89aff'),SK_('화염 폭발',2,{d:.4,all:1,burn:.18},'blast','#ff7a2a'),SK_('빙결 폭발',2,{d:.4,all:1,stun:12},'ice','#a8eaff'),SK_('흡혈 참격',2,{d:.9,heal:3},'slash','#ff3a5a'),SK_('전투의 함성',2,{d:.2,atk:5},'rays','#ffb03c'),
SK_('연쇄 번개',3,{d:.45,hits:4},'bolt','#b8c8ff'),SK_('검의 비',3,{d:.32,hits:6},'pillar','#ffe07a'),SK_('신성한 보호막',3,{shield:8,heal:3},'dome','#fff0a0'),SK_('그림자 분신',3,{echo:28},'void','#a06aff'),SK_('광전사',3,{d:.5,atk:8},'aura','#ff4a3c'),
SK_('화룡의 숨결',4,{d:.9,all:1,burn:.35},'flame','#ff6a1c'),SK_('절대영도',4,{d:.9,all:1,stun:22},'ice','#c8f4ff'),SK_('천둥의 심판',4,{d:3},'bolt','#fff07a'),SK_('신성한 심판',4,{d:1.1,all:1,heal:4},'pillar','#fff0a0'),SK_('기사단 소환',4,{d:.6,hits:5},'slash','#ffd98a'),
SK_('차원 붕괴',5,{d:2,all:1},'void','#c04aff'),SK_('고대 용의 강림',5,{d:1.5,all:1,burn:.5},'flame','#ff4a2a'),SK_('시간 지배',5,{d:.6,rr:1,atk:8,shield:6},'clock','#8affe0'),SK_('신의 각성',5,{d:.8,atk:12,heal:6},'rays','#fff6c8'),SK_('종말의 검',5,{d:5},'pillar','#ff5a7a')
].map((s,i)=>[i+1,s]));
/* 발동 시점: 모든 스킬은 족보에 들어 공격하는 효과 말고도 셋 중 하나를 갖는다. 주사위에 붙었을 때와 가방에 있을 때의 효과가 다르다
   re 리롤할 때, bo 연속 타격 때(한 공격의 두 번째 타격부터 한 번마다), ki 적을 쓰러뜨렸을 때 */
for(const [k,l] of[['re',[4,5,6,9,12,14,18,21,22,28]],['bo',[2,8,10,11,16,17,19,25,26,27]],['ki',[1,3,7,13,15,20,23,24,29,30]]])for(const i of l)DSK[i].tr=k;
const TRG={re:['리롤할 때',p=>`독 +${p}`,p=>`최대 체력 +${+(p*.5).toFixed(1)}%`],bo:['연속 타격마다',p=>`이번 전투 공격력 +${p}%`,p=>`보호막 +${+(p*.5).toFixed(1)}%`],ki:['적을 쓰러뜨리면',p=>`다음 공격 배율 +${+(p*.2).toFixed(1)}`,p=>`이번 모험 공격력 +${p}%`]};
const trPow=s=>+((1+DSK[s.id].r*.3)*(1+.5*(s.lv-1))).toFixed(1),BAG=3;
const SK_MAX=5,skPow=(lv,v=3.5)=>(1+.35*(lv-1))*(.65+.1*v); // 레벨과 주사위 눈이 클수록 세다(눈 3.5에서 1)
/* 전술: 모험 내내 붙는 강화. [이름, 등급, 최대 장수, 설명, 바뀌는 값] */
const PERKS={
 pair:['쌍둥이 전법',0,4,'페어와 투 페어 배율 +0.3',m=>m.hand.pair+=.3],three:['삼연격',1,4,'트리플 배율 +0.6',m=>m.hand.three+=.6],str:['행진 대열',1,4,'스트레이트 배율 +0.8',m=>m.hand.str+=.8],full:['만원 사례',1,4,'풀하우스 배율 +0.9',m=>m.hand.full+=.9],four:['운명의 정점',2,4,'포카드와 파이브 배율 +1.3',m=>m.hand.four+=1.3],
 atk:['예리한 칼날',0,6,'공격력 +12%',m=>m.atk+=.12],hp:['튼튼한 심장',0,6,'최대 체력 +15%, 늘어난 만큼 회복',m=>m.hp+=.15],crit:['급소 찌르기',1,5,'치명타 확률 +8%',m=>m.crit+=8],cd:['일격 필살',1,5,'치명타 피해 +30%',m=>m.cd+=30],
 skill:['마력 증폭',1,5,'주사위 스킬 피해 +20%',m=>m.skill+=.2],leech:['피의 계약',2,3,'가한 피해의 2%만큼 회복',m=>m.leech+=2],reroll:['다시 한 번',2,2,'리롤 +1',m=>m.rr+=1],low:['작은 눈의 반란',1,3,'1과 2를 3만큼 큰 눈으로 계산',m=>m.low+=3],six:['육의 축복',2,3,'족보에 든 6 하나마다 피해 +8%',m=>m.six+=.08],
 guard:['새벽의 갑주',1,4,'턴을 시작할 때 보호막 3%',m=>m.guard+=3],rest:['야영 솜씨',0,4,'전투를 이길 때마다 체력 6% 회복',m=>m.rest+=6],first:['선수 필승',1,3,'전투의 첫 턴 피해 +40%',m=>m.first+=.4]};

/* ---------- 영웅 ----------
   종족마다 주사위 특성 하나. 남녀는 특성이 같고 궁극기가 다르다(../pet-data.js의 ULT) */
const TRAIT={human:['모든 족보 배율 +0.2',m=>m.all+=.2],elf:['리롤 +1',m=>m.rr+=1],dwarf:['턴을 시작할 때 보호막 4%',m=>m.guard+=4],vampire:['가한 피해의 3%만큼 회복',m=>m.leech+=3],ogre:['트리플 이상이면 30% 확률로 기절',m=>m.bigStun+=30],orc:['잃은 체력만큼 공격력 증가(최대 +60%)',m=>m.rage+=.6],
 darkelf:['치명타 확률 +15%, 피해 +30%',m=>{m.crit+=15;m.cd+=30}],dragon:['족보에 든 6마다 화상을 입힌다',m=>m.sixBurn+=.25],beast:['25% 확률로 기본 공격을 한 번 더',m=>m.twice+=25],angel:['턴을 시작할 때 체력 2% 회복',m=>m.regen+=2],demon:['주사위 스킬 피해 +35%',m=>m.skill+=.35],undead:['모험마다 한 번 체력 35%로 부활',m=>m.revive+=35]};
const TIER=[1,1.25,1.6,2.1,2.8,3.8],TIER_NEED=[30,60,120,200,300];
/* 원래 게임의 궁극기 수치를 턴 전투로 옮긴다: 공격 배율은 1/5, 강화는 3턴 */
const ultOf=id=>{const u=ULT[id],a=u.amp??{};return{n:u.n,c:u.fx[0][1],d:(u.dmg??0)*(u.hits??1)/5+(u.army??0)*1.6,all:!!(u.all||u.last||u.army),heal:u.heal?25:0,shield:u.inv?45:a.damageReduction?20:0,
 atk:Math.round(((a.attackPercent??0)+(a.attackSpeed??0)*.8+(a.dodgeChance??0)*.5)*.45),stun:u.st?.[0]==='stun'||u.hold?1:0,burn:u.dot?.8:0,leech:a.lifeSteal?6:0}};
const ultText=id=>{const u=ultOf(id);return[u.d&&`${u.all?'모든 적에게':'적 하나에게'} 공격력 ${Math.round(u.d*100)}% 피해`,u.atk&&`3턴 동안 공격력 +${u.atk}%`,u.leech&&`3턴 동안 흡혈 ${u.leech}%`,u.shield&&`보호막 ${u.shield}%`,u.heal&&`체력 ${u.heal}% 회복`,u.stun&&'1턴 기절',u.burn&&'화상'].filter(Boolean).join(', ')};

/* ---------- 성장 ---------- */
const GSLOT={weapon:['atk',1],helmet:['hp',.5],shield:['hp',.5],armor:['hp',1],ring1:['atk',.5],ring2:['hp',.5],necklace:['skill',.4]},GEAR_PCT=[20,32,50,80,130,210],GEAR_MERGE=3,GEAR_BAG=150;
const TRAIN={atk:['공격 수련','공격력 +5%'],hp:['체력 수련','최대 체력 +5%'],luck:['황금 감각','얻는 골드 +2%']};
const trainCost=(k,l)=>Math.round((k==='luck'?120:60)*1.078**l),slotCost=l=>Math.round(80*1.13**l),heroCost=l=>Math.round(70*1.12**l);
const PET_NEED=[2,4,8,14,24],PET_ON=3;
const freshDice=()=>({v:1,gold:300,best:0,ch:1,far:{},lv:{atk:0,hp:0,luck:0},hero:{on:'human_M',own:{human_M:{lv:1,g:0,s:0,open:true}}},gear:{items:[],on:{},lv:{}},pet:{own:{},on:[]},paid:{gear:0,hero:0,pet:0},dun:{day:'',gold:{best:0,left:3},equipment:{best:0,left:3},hero:{best:0,left:3},pet:{best:0,left:3}},patrol:Date.now(),run:null,mute:false,speed:1,auto:false,seen:{}});
const gearR=i=>TEMPLATE[i.t].r,gearPct=(S,slot)=>{const i=S.gear.items.find(x=>x.id===S.gear.on[slot]);return i?GEAR_PCT[gearR(i)]*GSLOT[slot][1]*(1+.08*(S.gear.lv[slot]??0))/100:0};
const petStat=g=>4*[1,1.6,2.4,3.6,5.4,8][g]; // 장착한 펫 하나가 주는 공격력과 체력 %
/* 모험에 들고 가는 능력치 */
function statsOf(S,id=S.hero.on){const h=S.hero.own[id],q=HERO_RACE[HERO[id].race],up=(1+.05*(h.lv-1))*TIER[h.g],o={atk:0,hp:0,skill:0};for(const k in GSLOT)o[GSLOT[k][0]]+=gearPct(S,k);
 const on=S.pet.on.filter(p=>S.pet.own[p]),pet=on.reduce((a,p)=>a+petStat(S.pet.own[p].g),0)/100,gold=on.reduce((a,p)=>a+(PETS[p].e.amp?.petGold??0),0);
 return{atk:Math.round(100*1.05**S.lv.atk*q.mult[1]*up*(1+o.atk)*(1+pet)),hp:Math.round(1000*1.05**S.lv.hp*q.mult[0]*up*(1+o.hp)*(1+pet)),skill:o.skill,gold:1+(S.lv.luck*2+gold)/100}}
const powerOf=(S,id)=>{const s=statsOf(S,id);return Math.round((s.atk*10+s.hp)/20*(1+s.skill*.4))};

/* ---------- 모험 ----------
   챕터 60개 = 배경 20곳 x 난이도 3개. 한 챕터는 12칸이고 마지막이 보스다 */
const CHAPTERS=60,GROW_C=1.33,PATH=['b','b','b','box','b','mid','rest','b','b','fate','b','boss'],DUN_PATH={gold:['b','b','boss'],equipment:['b','mid','boss'],hero:['b','b','boss'],pet:['b','mid','boss']};
const NODE_N={b:'전투',box:'보물 상자',mid:'중간 보스',rest:'쉼터',fate:'운명의 주사위',boss:'보스'};
const chName=c=>`${WORLDS[(c-1)%20].n}${['',' 악몽',' 지옥'][Math.floor((c-1)/20)]}`;
const chGold=c=>Math.round(420*1.255**(c-1));
const FOE_HP=7.5,FOE_ATK=.13; // 1챕터 첫 칸 일반 몬스터: 영웅 공격력 100의 배수, 영웅 체력 1000의 비율
const newRun=(S,{ch=S.ch,dun=null}={})=>{const s=statsOf(S);return{ch,dun,node:-1,base:s,hero:S.hero.on,ult:0,pets:S.pet.on.filter(p=>S.pet.own[p]).map(p=>({sp:p,g:S.pet.own[p].g})),sk:[null,null,null,null,null],bag:Array(BAG).fill(null),poison:0,multB:0,atkB:0,hpB:0,kills:0,perks:{},hp:s.hp,shield:0,revived:false,dmg:0,t:0,path:dun?DUN_PATH[dun]:PATH,foes:[],phase:'path',buff:{atk:0,ult:0,ultT:0,leech:0},extraRR:0,cards:null}};
/* 특성과 전술을 더한 이번 모험의 값 */
function mods(R){const m={hand:{pair:0,three:0,str:0,full:0,four:0},all:0,atk:0,hp:0,crit:5,cd:150,skill:R.base.skill,leech:0,rr:3,low:0,six:0,guard:0,rest:0,first:0,regen:0,rage:0,bigStun:0,sixBurn:0,twice:0,revive:0};
 TRAIT[HERO[R.hero].race][1](m);for(const k in R.perks)for(let i=0;i<R.perks[k];i++)PERKS[k][4](m);return m}
const maxHp=(R,m=mods(R))=>Math.round(R.base.hp*(1+m.hp+R.hpB));
const atkNow=(R,m=mods(R))=>R.base.atk*(1+m.atk+R.atkB+R.buff.atk+(R.buff.ultT>0?R.buff.ult:0)+m.rage*(1-R.hp/maxHp(R,m)));
/* 던전 단계는 챕터의 1/4칸씩 어려워진다 */
/* 적의 세기: 처음에는 챕터마다 1.5배쯤, 중간은 GROW_C배, 42챕터부터는 1.1배(영웅과 장비가 모이는 속도에 맞춘 곡선) */
const EASY=.32; // 첫 챕터를 이만큼 쉽게, 뒤로 갈수록 사라진다
const chScale=L=>GROW_C**(Math.min(L,42)-1)*1.1**Math.max(0,L-42)*Math.exp(1.43*(1-.88**(L-1)))*(1-EASY*.6**(L-1));
const runLevel=R=>R.dun?1+(R.ch-1)/4:R.ch;
function makeFoes(R){const kind=R.path[R.node],w=(Math.ceil(runLevel(R))-1)%20,W=WORLDS[w],p=MON_PLACE[w],c=chScale(runLevel(R)),step=R.dun?R.node*1.6+1:R.node,hp=100*FOE_HP*c*(1+.24*step),atk=1000*FOE_ATK*c*(1+.095*step),dun=R.dun?DUNGEONS[R.dun]:null;
 const one=(a,n,H,A,every,boss)=>({a,n,hp:Math.round(hp*H),max:Math.round(hp*H),atk:atk*A*every**.9,every,cd:every,boss:!!boss,burn:[],stun:0,turn:0,id:newId()});
 if(kind==='b'){const n=R.node<1?1:pick1(R.node<4?[1,2,2]:[2,2,3]);/* 한 스테이지의 네 종류는 공격 빈도가 모두 다르다: 작을수록 자주(1턴마다), 클수록 드물고 아프게(4턴마다). 한 전투에 같은 종류는 나오지 않는다 */
  const slow=[0,1,2,3].sort((x,y)=>MON[p[x]][1]-MON[p[y]][1]),l=[0,1,2,3].sort(()=>rnd()-.5).slice(0,n);return l.map(j=>one(p[j],W.mobs[j][1],[1.25,.72,.55][n-1],[1.15,.68,.5][n-1],slow.indexOf(j)+1))}
 if(kind==='mid')return[one(p[4],W.mid[1],2.5,1.2,2,true)];
 if(dun){const look=R.dun==='hero'?{look:pick1(HERO_IDS)}:R.dun==='pet'?{pet:pick1(PET_IDS)}:{};return[{...one(R.dun==='gold'?27:p[5],look.look?HERO[look.look].n:look.pet?'거대 '+PETS[look.pet].n:R.dun==='gold'?'황금 골렘':'강철 골렘',4.2,1.35,2,true),...look}]}
 const fin=runLevel(R)%5===0;return[one(p[fin?6:5],fin?W.final[1]:W.boss[1],4.4,1.45,fin?2:3,true)]}
/* 다음 칸으로. 칸의 종류를 돌려준다 */
function nextNode(R){R.node++;const k=R.path[R.node];R.foes=[];R.shield=0;R.buff={atk:0,ult:0,ultT:0,leech:0};R.extraRR=0;R.poison=0;R.turn=0;if(k==='b'||k==='mid'||k==='boss'){R.foes=makeFoes(R);startTurn(R);}else R.phase=k;return k}
const foeStat=(e,t)=>!e.look&&!e.pet&&MON[e.a][4]===t?MON[e.a][5]:0;
/* 적이 다음에 할 일과 남은 턴(in, 1이면 이번 턴). 적마다 every턴에 한 번 움직인다. 보스는 두 번에 한 번 강공격, 도우미는 두 번에 한 번 회복. e.turn은 움직인 횟수 */
const intent=e=>{const odd=e.turn%2===1,big=e.boss&&odd,sup=foeStat(e,'support')&&odd;return{k:sup?'heal':big?'big':'hit',n:sup?0:Math.round(e.atk*(big?1.6:1)*(foeStat(e,'rage')&&e.hp<e.max*.4?1.4:1)),in:e.cd+(e.stun>0?1:0),stun:e.stun>0}};
/* 턴이 시작되면 주사위는 이미 굴려져 있고, 그 뒤로 리롤을 rolls번 할 수 있다 */
function startTurn(R){const m=mods(R),M=maxHp(R,m),ev=[];R.turn=(R.turn??0)+1;R.t++;R.dice=Array.from({length:5},()=>1+Math.floor(rnd()*6));R.hold=[false,false,false,false,false];R.rolls=m.rr+R.extraRR;R.extraRR=0;R.phase='roll';
 const own=[0,1,2,3,4].filter(i=>R.sk[i]);R.boost=own.length&&rnd()<.5?pick1(own):-1; // 임시 강화: 이번 턴 그 주사위의 스킬이 BOOST배. 리롤하면 사라진다
 if(m.guard)R.shield=Math.min(M*.6,R.shield+M*m.guard/100);if(m.regen)healUp(R,M*m.regen/100,ev);return ev}
function healUp(R,n,ev){const M=maxHp(R),a=Math.min(M-R.hp,Math.round(n));if(a>0){R.hp+=a;ev.push({t:'heal',n:a,hp:R.hp})}}
/* 발동 시점이 k인 스킬을 모두 부른다. n: 타격이나 처치 수 */
const BOOST=1.6;
function trig(R,k,n,ev){for(const [l,bag] of[[R.sk,false],[R.bag,true]])l.forEach((s,i)=>{if(!s||DSK[s.id].tr!==k)return;const p=trPow(s)*n,M=maxHp(R);
  if(k==='re'){if(!bag)R.poison+=p;else{R.hpB=Math.min(1,R.hpB+p*.005);R.hp+=maxHp(R)-M}}else if(k==='bo'){if(!bag)R.buff.atk=Math.min(1.5,R.buff.atk+p/100);else R.shield=Math.min(M*.6,R.shield+M*p*.005)}else if(!bag)R.multB=Math.min(2,R.multB+p*.2);else R.atkB=Math.min(1,R.atkB+p/100);
  ev.push({t:'trig',k,i,bag,s:TRG[k][bag?2:1](+p.toFixed(1)),sh:Math.round(R.shield),hp:R.hp})})}
/* 리롤. '리롤할 때' 스킬이 발동한다. 못 굴리면 false, 굴리면 기록 */
function rollDice(R){if(R.phase!=='roll'||R.rolls<1||R.hold.every(Boolean))return false;const ev=[];R.rolls--;R.boost=-1;trig(R,'re',1,ev);R.dice=R.dice.map((v,i)=>R.hold[i]?v:1+Math.floor(rnd()*6));return ev}
const alive=R=>R.foes.filter(e=>e.hp>0);
function hurtFoe(R,e,n,ev,o={}){if(!e||e.hp<=0)return 0;const m=o.m??mods(R),crit=!o.noCrit&&rnd()*100<m.crit;n=Math.max(1,Math.round(n*(crit?m.cd/100:1)*(foeStat(e,'armor')?.85:1)*(R.turn===1?1+m.first:1)*(.95+rnd()*.1)));e.hp=Math.max(0,e.hp-n);R.dmg+=n;R.best=Math.max(R.best??0,n);
 ev.push({t:'hit',id:e.id,n,crit,hp:e.hp,fx:o.fx,c:o.c,big:o.big});const l=m.leech+(R.buff.ultT>0?R.buff.leech:0);if(l&&!o.dot)healUp(R,Math.min(n*l/100,maxHp(R,m)*.06),ev);if(!e.hp){R.kills++;trig(R,'ki',1,ev)}return n}
/* 스킬, 펫, 궁극기의 효과 한 벌을 적용한다. pow 세기, 피해가 아닌 효과는 절반만 커진다 */
function useEffect(R,e,pow,ev,o){const m=o.m,M=maxHp(R,m),A=atkNow(R,m)*pow*(1+(o.skill?m.skill:0)),soft=1+(pow-1)*.5;
 if(e.d){const first=o.target&&o.target.hp>0?o.target:alive(R)[0],l=e.all?alive(R):e.hits?Array.from({length:e.hits},()=>null):[first];let hits=0;for(let q of l){q??=first?.hp>0?first:pick1(alive(R));if(!q)break;hits++;hurtFoe(R,q,A*e.d,ev,{m,fx:o.fx,c:o.c,big:o.big});if(q.hp>0){if(e.burn)q.burn.push({n:A*e.burn,t:3});if(e.stun&&rnd()*100<e.stun*soft*(q.boss?.5:1)){q.stun=1;ev.push({t:'say',id:q.id,s:'기절'})}}}if(hits>1)trig(R,'bo',hits-1,ev)}
 if(e.heal)healUp(R,M*e.heal*soft/100,ev);if(e.shield){R.shield=Math.min(M*.6,R.shield+Math.round(M*e.shield*soft/100));ev.push({t:'shield',n:Math.round(R.shield)})}
 if(e.atk){R.buff.atk=Math.min(1.5,R.buff.atk+e.atk*soft/100);ev.push({t:'buff',s:'공격력 +'+Math.round(e.atk*soft)+'%'})}if(e.rr){R.extraRR=Math.min(2,R.extraRR+e.rr);ev.push({t:'buff',s:'다음 턴 리롤 +1'})}}
/* 처치로 얻은 배율은 다음 공격 한 번에 쓰인다 */
const bestNow=(R,m=mods(R))=>{m.all+=R.multB;return bestHand(R.dice,m)};
/* 공격: 기본 공격 -> 족보에 든 주사위의 스킬 -> 펫 -> 화상 -> 적의 차례 -> 다음 턴. 화면은 돌려준 기록을 차례로 보여 준다 */
function attack(R,target=0){if(R.phase!=='roll')return[];const m=mods(R),ev=[],h=bestNow(R,m),tg=()=>R.foes[target]?.hp>0?R.foes[target]:alive(R)[0];
 R.multB=0;ev.push({t:'hand',k:h.k,mult:h.mult,on:h.on});const hit=(p,o)=>hurtFoe(R,tg(),atkNow(R,m)*h.pow*p,ev,{m,...o}),big=HANDS[h.k][1]>=BIG;
 ev.push({t:'swing',big});hit(1,{fx:big?'blast':'slash',c:'#ffe9b0',big});
 if(m.sixBurn&&tg())for(const i of h.on)if(R.dice[i]===6)tg()?.burn.push({n:atkNow(R,m)*m.sixBurn,t:3});if(m.bigStun&&HANDS[h.k][1]>=1.8&&tg()&&rnd()*100<m.bigStun){tg().stun=1;ev.push({t:'say',id:tg().id,s:'기절'})}
 if(m.twice&&rnd()*100<m.twice&&tg()){ev.push({t:'swing'});hit(.6,{fx:'slash',c:'#ffc06a'})}
 for(const i of h.on){const s=R.sk[i];if(!s||!alive(R).length)continue;const q=DSK[s.id];const bo=i===R.boost?BOOST:1;ev.push({t:'skill',i,id:s.id});if(q.e.echo){ev.push({t:'swing'});hit(q.e.echo/100*skPow(s.lv,R.dice[i])*bo*(1+m.skill),{fx:q.fx,c:q.c})}else useEffect(R,q.e,skPow(s.lv,R.dice[i])*bo,ev,{m,skill:true,fx:q.fx,c:q.c,target:tg()})}
 R.ult=Math.min(100,R.ult+8+h.on.length*3+(big?6:0));
 R.pets.forEach((p,i)=>{if((R.turn+i)%3||!alive(R).length)return;const q=PETS[p.sp],k=1+.35*p.g;ev.push({t:'pet',i});useEffect(R,q.type==='atk'?{d:.55,...(q.e.dmg&&(q.e.n??9)>2?{d:.35,all:1}:{})}:q.type==='def'?{shield:5}:q.e.act==='heal'||q.e.hot?{heal:4}:{atk:5},k,ev,{m,fx:'impact',c:q.e.fx?.[1]??'#ffe0a0',target:tg()})});
 for(const e of alive(R)){const n=e.burn.reduce((a,b)=>a+b.n,0)+atkNow(R,m)*R.poison*.02;if(n)hurtFoe(R,e,n,ev,{m,noCrit:true,dot:true,fx:e.burn.length?'flame':'smoke',c:e.burn.length?'#ff8a3c':'#9ae05a'});e.burn=e.burn.filter(b=>--b.t>0);const g=foeStat(e,'regen');if(g&&e.hp>0){e.hp=Math.min(e.max,e.hp+Math.round(e.max*.03));ev.push({t:'foeheal',id:e.id,hp:e.hp})}}
 if(!alive(R).length)return winBattle(R,m,ev);
 foesTurn(R,m,ev);if(R.phase==='dead')return ev;if(R.buff.ultT>0)R.buff.ultT--;ev.push(...startTurn(R));return ev}
function foesTurn(R,m,ev){for(const e of alive(R)){if(e.stun>0){e.stun--;ev.push({t:'say',id:e.id,s:'기절'});continue}if(--e.cd>0)continue;const q=intent(e);e.cd=e.every;e.turn++;
  if(q.k==='heal'){for(const f of alive(R)){f.hp=Math.min(f.max,f.hp+Math.round(f.max*.08));ev.push({t:'foeheal',id:f.id,hp:f.hp})}continue}
  let n=Math.round(q.n*(.92+rnd()*.16)),cut=Math.min(n,Math.round(R.shield));R.shield-=cut;n-=cut;R.hp=Math.max(0,R.hp-n);ev.push({t:'foehit',id:e.id,n,cut,hp:R.hp,big:q.k==='big'});
  const s=foeStat(e,'steal');if(s&&n){e.hp=Math.min(e.max,e.hp+Math.round(e.max*.03));ev.push({t:'foeheal',id:e.id,hp:e.hp})}
  if(R.hp<=0){if(m.revive&&!R.revived){R.revived=true;R.hp=Math.round(maxHp(R,m)*m.revive/100);ev.push({t:'revive',hp:R.hp})}else{R.phase='dead';ev.push({t:'dead'});return}}}}
function winBattle(R,m,ev){if(m.rest)healUp(R,maxHp(R,m)*m.rest/100,ev);healUp(R,maxHp(R,m)*.06,ev);ev.push({t:'win'});if(R.node===R.path.length-1)R.phase='clear';else{R.phase='cards';R.cards=drawCards(R,R.path[R.node]==='mid'?1.6:1)}return ev}
function castUlt(R,target=0){if(R.phase!=='roll'||R.ult<100)return[];R.ult=0;const u=ultOf(R.hero),m=mods(R),ev=[{t:'ult',id:R.hero}];if(u.atk||u.leech){R.buff.ult=u.atk/100;R.buff.leech=u.leech;R.buff.ultT=3;ev.push({t:'buff',s:u.atk?'공격력 +'+u.atk+'%':'흡혈'})}
 useEffect(R,{d:u.d*.55,all:u.all,heal:u.heal,shield:u.shield,burn:u.burn&&u.burn/Math.max(1,u.d*.55)},1,ev,{m,fx:'blast',c:u.c,big:true,target:R.foes[target]});if(u.stun)for(const e of alive(R))e.stun=1;
 if(!alive(R).length)winBattle(R,m,ev);return ev}

/* ---------- 카드 ---------- */
const RW=[46,30,15,6.5,2.2,.5]; // 스킬 등급이 나올 가중치
/* 모험을 시작할 때의 첫 카드는 주사위 스킬만 나온다 */
function drawCards(R,luck=1,n=3){const l=[],w=(r)=>RW[r]*luck**r*(r>2?1+R.node*.05:1);let guard=0;
 while(l.length<n&&guard++<99){let c;if(rnd()<.42&&R.node>=0){const o=Object.keys(PERKS).filter(k=>(R.perks[k]??0)<PERKS[k][2]);if(!o.length)continue;c={k:'perk',id:pickW(o,k=>[3,2,1.1*luck][PERKS[k][1]])}}
  else{const own=[...R.sk,...R.bag],have=own.filter(s=>s&&s.lv<SK_MAX);c=have.length&&rnd()<.38?{k:'sk',id:pick1(have).id}:{k:'sk',id:+pickW(Object.keys(DSK),i=>w(DSK[i].r))};if(own.some(s=>s?.id===c.id&&s.lv>=SK_MAX))continue}
  if(!l.some(x=>x.k===c.k&&x.id===c.id))l.push(c)}return l}
/* 카드를 고른다. at 0~4 주사위, 5~7 가방. 주사위가 다 찼는데 자리를 안 알려 주면 'full'을 돌려준다. 주사위에서 밀려난 스킬은 가방 빈칸으로 간다 */
function takeCard(R,c,at){if(c.k==='perk'){const a=maxHp(R);R.perks[c.id]=(R.perks[c.id]??0)+1;R.hp+=maxHp(R)-a}else{const s=[...R.sk,...R.bag].find(s=>s?.id===c.id);if(s)s.lv=Math.min(SK_MAX,s.lv+1);else{at??=R.sk.indexOf(null);if(at<0)return'full';const n={id:c.id,lv:1};if(at>4)R.bag[at-5]=n;else{const o=R.sk[at],b=R.bag.indexOf(null);if(o&&b>=0)R.bag[b]=o;R.sk[at]=n}}}R.cards=null;R.phase='path';return true}
/* 운명의 주사위 여섯 면 */
const FATE=['함정! 체력 12%를 잃는다','체력 15% 회복','카드 한 장','체력 30% 회복','스킬 하나 강화','좋은 카드 한 장'];
const canUp=R=>[...R.sk,...R.bag].filter(s=>s&&s.lv<SK_MAX);
function fate(R,v=1+Math.floor(rnd()*6)){const M=maxHp(R),ev=[];R.phase='path';if(v===1)R.hp=Math.max(1,R.hp-Math.round(M*.12));else if(v===2)healUp(R,M*.15,ev);else if(v===4)healUp(R,M*.3,ev);else if(v===5&&canUp(R).length)pick1(canUp(R)).lv++;else{R.cards=drawCards(R,v===6?3:1.3);R.phase='cards'}return v}
function rest(R,k){R.phase='path';if(k==='heal')healUp(R,maxHp(R)*.4,[]);else{const l=canUp(R);if(l.length)pick1(l).lv++;else healUp(R,maxHp(R)*.4,[])}}

/* ---------- 자동 ---------- */
const handVal=(R,d,m,sk)=>{const h=bestHand(d,m);let v=h.pow;for(const i of h.on)if(sk[i])v+=sk[i]*(.65+.1*d[i]);return v};
/* 어떤 주사위를 남기고 다시 굴릴지. 남길 조합 32가지마다 다시 굴린 평균을 견줘 보고, 지금이 가장 좋으면 null */
function autoHold(R,tries=216){const m=mods(R);m.all+=R.multB;const n=alive(R).length,sk=R.sk.map(s=>{if(!s)return 0;const e=DSK[s.id].e;return(1+.35*(s.lv-1))*((e.d??0)*(1+m.skill)*(e.all?n:e.hits??1)*(1+(e.burn?1:0)*.4)+(e.heal??0)*.09*(R.hp<maxHp(R)*.75?1:.2)+(e.shield??0)*.06+(e.atk??0)*.06+(e.rr??0)*.3+(e.echo??0)*.02)}),now=handVal(R,R.dice,m,sk.map((v,i)=>i===R.boost?v*BOOST:v));
 let best=now*1.02,mask=null;for(let k=0;k<31;k++){const free=[0,1,2,3,4].filter(i=>!(k>>i&1)),N=6**free.length,S_=Math.min(N,tries);let a=0;for(let q=0;q<S_;q++){let x=S_<N?Math.floor(rnd()*N):q;const d=[...R.dice];for(const i of free){d[i]=1+x%6;x=Math.floor(x/6)}a+=handVal(R,d,m,sk)}if(a/S_>best){best=a/S_;mask=k}}
 return mask===null?null:[0,1,2,3,4].map(i=>!!(mask>>i&1))}
const cardVal=(R,c)=>{if(c.k==='perk')return{pair:.9,three:1,str:.9,full:.9,four:1.1,atk:1.3,hp:1.2,crit:1,cd:.7,skill:R.sk.filter(Boolean).length*.35,leech:1.3,reroll:2,low:.7,six:.8,guard:1.2,rest:1,first:.7}[c.id];const own=R.sk.find(s=>s?.id===c.id);return own?1.1+DSK[c.id].r*.35:R.sk.includes(null)?1.6+DSK[c.id].r*.45:R.bag.some(s=>!s||s.id===c.id)?.9+DSK[c.id].r*.3:DSK[c.id].r*.4-.3};
const weakest=R=>R.sk.reduce((a,s,i)=>DSK[s.id].r+s.lv<DSK[R.sk[a].id].r+R.sk[a].lv?i:a,0);
function autoCard(R){const c=R.cards.reduce((a,b)=>cardVal(R,b)>cardVal(R,a)?b:a);if(takeCard(R,c)==='full'){const w=weakest(R),b=R.bag.indexOf(null);takeCard(R,c,b>=0&&DSK[c.id].r<=DSK[R.sk[w].id].r?5+b:w)}}
const autoTarget=R=>{let b=-1;R.foes.forEach((e,i)=>{if(e.hp>0&&(b<0||e.hp<R.foes[b].hp))b=i});return b};
/* 화면 없이 모험 한 번을 끝까지 한다(시험, 소탕 판단) */
function simRun(S,o){const R=newRun(S,o);R.cards=drawCards(R);for(let g=0;g<2000;g++){if(R.cards)autoCard(R);else if(R.phase==='path')nextNode(R);else if(R.phase==='box'){R.cards=drawCards(R,2.2)}else if(R.phase==='rest')rest(R,R.hp<maxHp(R)*.6?'heal':'up');else if(R.phase==='fate')fate(R);
  else if(R.phase==='roll'){if(R.ult>=100)castUlt(R,autoTarget(R));if(R.phase!=='roll')continue;while(R.rolls>0){const h=autoHold(R,24);if(!h)break;R.hold=h;rollDice(R)}attack(R,autoTarget(R))}else break}return R}

/* ---------- 보상과 뽑기 ---------- */
const addGear=(S,r)=>{const slot=pick1(Object.keys(GSLOT)),i={id:newId(),t:pick1(BY[slot][r]).id};S.gear.items.push(i);while(S.gear.items.length>GEAR_BAG){const used=Object.values(S.gear.on),k=S.gear.items.reduce((a,x,j)=>used.includes(x.id)||a>=0&&gearR(x)>=gearR(S.gear.items[a])?a:j,-1);if(k<0)break;S.gear.items.splice(k,1)}return i};
const rollR=w=>pickW([0,1,2,3,4,5],r=>w[r]);
const addShard=(S,id,n)=>{const h=S.hero.own[id]??={lv:1,g:0,s:0,open:false};h.s+=n;if(!h.open&&h.s>=HERO_CFG.unlock){h.s-=HERO_CFG.unlock;h.open=true;return true}return false};
const addPet=(S,id)=>{const p=S.pet.own[id];if(p){p.n++;return false}S.pet.own[id]={g:0,n:0};if(S.pet.on.length<PET_ON)S.pet.on.push(id);return true};
/* 모험이 끝났을 때. 져도 지나온 칸만큼 받는다 */
function finish(S,R){const won=R.phase==='clear',out={won,gold:0,gear:[],shard:null,pet:[],first:false},L=runLevel(R),base=chGold(L)*S_gold(S);
 if(R.dun){const o=S.dun[R.dun];if(won){o.best=Math.max(o.best,R.ch);o.left--;Object.assign(out,dunGive(S,R.dun,R.ch))}}
 else{out.gold=Math.round(base*(won?1:.75*(R.node/12)**1.3));S.far[R.ch]=Math.max(S.far[R.ch]??0,R.node+(won?1:0));if(won){out.gear.push(addGear(S,rollR(GRADES.boss)));if(R.ch>S.best){S.best=R.ch;S.ch=Math.min(CHAPTERS,R.ch+1);out.first=true;out.gold+=Math.round(base*2);for(let i=0;i<2;i++)out.gear.push(addGear(S,rollR(GRADES.boss)))}}else if(R.node>5)out.gear.push(addGear(S,rollR(GRADES.elite)))}
 S.gold+=R.dun?0:out.gold;S.run=null;return out}
const S_gold=S=>statsOf(S).gold;
function dunGive(S,k,g){const out={gold:0,gear:[],shard:null,pet:[]},l=1+(g-1)/4;if(k==='gold'){out.gold=Math.round(chGold(l)*1.6*S_gold(S));S.gold+=out.gold}else if(k==='equipment')for(let i=0;i<3;i++)out.gear.push(addGear(S,rollR(GRADES[g>40?'boss':g>15?'mid':'elite'])));else if(k==='hero'){const id=pick1(HERO_IDS),n=8+Math.floor(g/3);out.shard=[id,n,addShard(S,id,n)]}else for(let i=0;i<2;i++){const id=pick1(PET_IDS);out.pet.push([id,addPet(S,id)])}return out}
const kstDay=t=>new Date(t+9*36e5).toISOString().slice(0,10);
function dunDay(S,now=Date.now()){const d=kstDay(now);if(d>S.dun.day){S.dun.day=d;for(const k in DUN_PATH)S.dun[k].left=3}}
function sweep(S,k){const o=S.dun[k];if(o.best<1||o.left<1)return null;o.left--;return dunGive(S,k,o.best)}
/* 순찰: 접속하지 않아도 쌓이는 골드. 최고 챕터 보상의 30%를 한 시간에, 최대 10시간 */
const patrolGold=(S,now=Date.now())=>Math.floor(chGold(Math.max(1,S.best))*.3*S_gold(S)*Math.min(10,Math.max(0,now-S.patrol)/36e5));
/* 소환. 가격은 10회마다 3% 오르고 10회는 20% 싸다 */
const summonCost=(S,k,n)=>SUMMON_COST(n,S.paid[k]);
function summon(S,k,n){const c=summonCost(S,k,n);if(S.gold<c)return null;S.gold-=c;S.paid[k]+=n;return Array.from({length:n},()=>{if(k==='gear')return{gear:addGear(S,rollR(GRADES.summon))};if(k==='pet'){const id=pick1(PET_IDS);return{pet:id,neu:addPet(S,id)}}const id=pick1(HERO_IDS),q=pickW(HERO_CFG.summon,x=>x[0]),m=q[1]||HERO_CFG.unlock;return{hero:id,n:m,neu:addShard(S,id,m)}})}
/* 같은 등급, 같은 부위 3개를 다음 등급 하나로. 착용한 것은 쓰지 않는다 */
function mergeGear(S){const out=[];let go=true;while(go){go=false;const used=Object.values(S.gear.on),g={};for(const i of S.gear.items)if(!used.includes(i.id)&&gearR(i)<5)(g[TEMPLATE[i.t].slot+gearR(i)]??=[]).push(i);
  for(const k in g)while(g[k].length>=GEAR_MERGE){const l=g[k].splice(0,GEAR_MERGE),t=TEMPLATE[l[0].t];S.gear.items=S.gear.items.filter(i=>!l.includes(i));const n={id:newId(),t:pick1(BY[t.slot][t.r+1]).id};S.gear.items.push(n);out.push(n);go=true}}
 return out.filter(i=>S.gear.items.includes(i))}
function bestGear(S){let n=0;for(const s in GSLOT){const l=S.gear.items.filter(i=>TEMPLATE[i.t].slot===s),b=l.reduce((a,i)=>!a||gearR(i)>gearR(a)?i:a,null),now=l.find(i=>i.id===S.gear.on[s]);if(b&&(!now||gearR(b)>gearR(now))){S.gear.on[s]=b.id;n++}}return n}
/* 돈이 드는 일은 전부 여기를 거친다 */
const pay=(S,c)=>S.gold>=c&&(S.gold-=c,true);
const train=(S,k)=>pay(S,trainCost(k,S.lv[k]))&&(S.lv[k]++,true);
const upSlot=(S,s)=>(S.gear.lv[s]??0)<200&&pay(S,slotCost(S.gear.lv[s]??0))&&(S.gear.lv[s]=(S.gear.lv[s]??0)+1,true);
const upHero=(S,id)=>{const h=S.hero.own[id];return h.open&&h.lv<HERO_CFG.max&&pay(S,heroCost(h.lv))&&(h.lv++,true)};
const upTier=(S,id)=>{const h=S.hero.own[id];if(!h.open||h.g>4||h.s<TIER_NEED[h.g])return false;h.s-=TIER_NEED[h.g];h.g++;return true};
const upPet=(S,id)=>{const p=S.pet.own[id];if(!p||p.g>4||p.n<PET_NEED[p.g])return false;p.n-=PET_NEED[p.g];p.g++;return true};
/* 저장본을 읽는다. 모르는 값은 버리고 빠진 값은 새 저장에서 채운다 */
function loadDice(s){const f=freshDice();let o;try{o=JSON.parse(s)}catch{return f}if(!o||typeof o!=='object')return f;const num=(v,d,a=0,b=1e300)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
 f.gold=Math.floor(num(o.gold,f.gold));f.best=Math.floor(num(o.best,0,0,CHAPTERS));f.ch=Math.floor(num(o.ch,1,1,Math.min(CHAPTERS,f.best+1)));for(const k in o.far)if(+k>0&&+k<=CHAPTERS)f.far[k]=num(o.far[k],0,0,12);for(const k in f.lv)f.lv[k]=Math.floor(num(o.lv?.[k],0,0,3000));for(const k in f.paid)f.paid[k]=Math.floor(num(o.paid?.[k],0));
 for(const id of HERO_IDS){const h=o.hero?.own?.[id];if(h)f.hero.own[id]={lv:Math.floor(num(h.lv,1,1,HERO_CFG.max)),g:Math.floor(num(h.g,0,0,5)),s:Math.floor(num(h.s,0)),open:!!h.open||id==='human_M'}}if(f.hero.own[o.hero?.on]?.open)f.hero.on=o.hero.on;
 const ids=new Set;for(const i of Array.isArray(o.gear?.items)?o.gear.items:[])if(TEMPLATE[i?.t]&&i.id&&!ids.has(i.id)){ids.add(i.id);f.gear.items.push({id:String(i.id),t:i.t})}for(const s in GSLOT){const i=f.gear.items.find(x=>x.id===o.gear?.on?.[s]);if(i&&TEMPLATE[i.t].slot===s)f.gear.on[s]=i.id;const l=Math.floor(num(o.gear?.lv?.[s],0,0,200));if(l)f.gear.lv[s]=l}
 for(const id of PET_IDS){const p=o.pet?.own?.[id];if(p)f.pet.own[id]={g:Math.floor(num(p.g,0,0,5)),n:Math.floor(num(p.n,0))}}f.pet.on=[...new Set(Array.isArray(o.pet?.on)?o.pet.on:[])].filter(p=>f.pet.own[p]).slice(0,PET_ON);
 if(typeof o.dun?.day==='string')f.dun.day=o.dun.day;for(const k in DUN_PATH){f.dun[k].best=Math.floor(num(o.dun?.[k]?.best,0,0,300));f.dun[k].left=Math.floor(num(o.dun?.[k]?.left,3,0,3))}
 f.patrol=num(o.patrol,Date.now(),0,Date.now());f.mute=!!o.mute;f.speed=o.speed===2?2:1;f.auto=!!o.auto;if(o.seen&&typeof o.seen==='object')f.seen=o.seen;
 if(o.run&&HERO[o.run.hero]&&Array.isArray(o.run.path)&&Array.isArray(o.run.sk)&&Array.isArray(o.run.bag)&&Number.isFinite(o.run.hp)&&o.run.base)f.run=o.run;return f}
