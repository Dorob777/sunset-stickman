/* 노을 다이스의 규칙. 화면과 무관한 계산만 있다(ui.js가 보여 주고, dice-test.js가 화면 없이 돌려 본다).
   영웅, 몬스터, 펫, 장비의 이름과 그림은 위 폴더의 *-data.js를 함께 쓴다 */
const rnd=()=>Math.random(),pickW=(l,w)=>{let x=rnd()*l.reduce((a,q)=>a+w(q),0);for(const q of l)if((x-=w(q))<=0)return q;return l.at(-1)},pick1=l=>l[Math.floor(rnd()*l.length)]; // newId는 ../gear.js에 있다

/* ---------- 족보 ----------
   [이름, 기본 배율]. 배율과 순서는 사용자가 준 소스의 표 그대로다. 공격 피해 = 공격력 x (10 + 다섯 눈의 합) / 20 x 배율 */
const HANDS={high:['하이 다이스',1],pair:['원 페어',1.2],two:['투 페어',1.5],three:['트리플',1.8],large:['스트레이트',2.2],full:['풀하우스',2.6],four:['포카드',3.2],five:['파이브 다이스',4.5]},BIG=2.2,isBig=k=>HANDS[k][1]>=BIG; // 스트레이트부터는 모든 적을 때린다
/* 주사위 눈 다섯 개로 만들 수 있는 족보 중 가장 센 것. 모든 적을 때리는 족보가 먼저다. on: 족보에 든 주사위 번호 */
function bestHand(d,m){
 const at=[[],[],[],[],[],[],[]];d.forEach((v,i)=>at[v].push(i));
 const by=[6,5,4,3,2,1].filter(v=>at[v].length).sort((a,b)=>at[b].length-at[a].length||b-a),A=at[by[0]],B=at[by[1]]??[],sum=d.reduce((a,v)=>a+v,0),l=[],add=(k,on)=>{const mult=HANDS[k][1]+m.all;l.push({k,on,mult,sum,pow:(10+sum)/20*mult*(1+m.sum)})};
 add('high',[d.indexOf(Math.max(...d))]);if(A.length>1)add('pair',A.slice(0,2));if(A.length>1&&B.length>1)add('two',[...A.slice(0,2),...B.slice(0,2)]);if(A.length>2)add('three',A.slice(0,3));if(A.length>2&&B.length>1)add('full',[...A.slice(0,3),...B.slice(0,2)]);if(A.length>3)add('four',A.slice(0,4));if(A.length>4)add('five',A.slice(0,5));
 for(const a of[1,2]){const run=[0,1,2,3,4].map(i=>at[a+i][0]);if(!run.includes(undefined))add('large',run)}
 return l.reduce((a,b)=>(isBig(b.k)-isBig(a.k)||b.pow-a.pow)>0?b:a)}

/* ---------- 스킬 카드 27장 ----------
   사용자가 준 목록 그대로다. to: dice 주사위 칸, bag 가방, all 전역. r 등급. tr 발동 시점. e 효과, p 늘 바꾸는 값(mods). pop: 리롤하면 줄어드는 버블(SK_JUMP부터 유지)
   k는 강화 배수(skK), w 대표 위력, t 설명. art가 숫자면 ../skills 그림, 글자면 skills/ 그림 */
const CAT={dice:['주사위','🎲','#f5b041'],poison:['중독','☠️','#8ad84a'],ball:['매직볼','🔮','#a78bfa'],attack:['공격','⚔️','#ff7a5a'],support:['보조','💚','#4fd1b0']};
const CR=[['일반','#8593ad'],['레어','#38bdf8'],['에픽','#a78bfa'],['전설','#fbbf24']],TO={dice:'🎲 주사위 장착',bag:'🎒 가방 슬롯',all:'✨ 전역 효과'};
const TRG={ts:'턴을 시작할 때',re:'리롤할 때',ro:'굴릴 때마다',at:'공격할 때',fo:'적이 공격할 때'};
const pct=x=>+(x*100).toFixed(1)+'%',dec=x=>+x.toFixed(1),upTo=(x,m)=>Math.min(m,Math.round(x));
const pipN=lv=>Math.max(1,lv-2),POP=5,FURY=8,keepPoison=lv=>[0,.2,.35,.6,.7][lv-1],bounceUp=lv=>[1,1,2,4,5][lv-1]; // POP: 독 폭발에 필요한 중첩, FURY: 투지가 쌓이는 최대 턴
const DSK={
 battle:{n:'배틀 주사위',cat:'dice',r:3,to:'all',art:'d2',p:(m,k)=>{m.dice=1;m.sum+=.06*k},w:k=>pct(.06*k),t:k=>`주사위를 6개 굴린다. 기본 공격 피해 +${pct(.06*k)}`},
 slot:{n:'주사위 슬롯 강화',cat:'dice',r:0,to:'dice',tr:'at',art:'d3',e:{boost:.4},w:k=>pct(.4*k),t:k=>`기본 공격 피해 +${pct(.4*k)}`},
 bubble:{n:'주사위 버블',cat:'dice',r:1,to:'dice',tr:'at',pop:1,fx:'rays',art:'d5',e:{chain:.45},w:k=>pct(.45*k),t:(k,lv)=>`버블 하나마다 다른 주사위의 공격 스킬이 ${pct(.45*k)} 위력으로 연쇄 발동. 버블은 턴마다 리롤 횟수만큼 생기고 ${lv<4?'리롤하면 하나씩 터진다':'리롤해도 터지지 않는다'}`},
 pip:{n:'눈금 조작',cat:'dice',r:2,to:'dice',tr:'ro',art:'d7',e:{pip:45},w:(k,lv)=>`${upTo(45*k,100)}% x ${pipN(lv)}개`,t:(k,lv)=>`${upTo(45*k,100)}% 확률로 이 주사위${['가','와 다음 주사위가',', 다음 주사위 2개가'][pipN(lv)-1]} 6이 된다(고정한 주사위 제외)`},
 repoison:{n:'리롤 독',cat:'poison',r:0,to:'bag',tr:'re',art:'p1',e:{poison:1.5},w:k=>dec(1.5*k),t:k=>`독 +${dec(1.5*k)}`},
 counter:{n:'독할 반격',cat:'poison',r:0,to:'bag',tr:'fo',art:'p2',e:{poison:3.5},w:k=>dec(3.5*k),t:k=>`독 +${dec(3.5*k)}`},
 burst:{n:'독 폭발 & 유지',cat:'poison',r:2,to:'dice',tr:'at',fx:'blast',art:'p6',e:{burst:.35},w:k=>pct(.35*k),t:(k,lv)=>`독이 ${POP} 이상이면 터뜨려 모든 적에게 독 하나마다 공격력 ${pct(.35*k)} 피해. 터진 뒤 독이 ${keepPoison(lv)?pct(keepPoison(lv))+' 남는다':'사라진다'}`},
 beads:{n:'독거품 연주사위',cat:'poison',r:1,to:'dice',tr:'at',fx:'smoke',art:'p5',e:{d:.3,all:1,poison:1.5,foam:1},w:k=>pct(.3*k),t:k=>`독 +${dec(1.5*k)}, 모든 적에게 공격력 ${pct(.3*k)} 피해. 독이 ${POP} 이상이면 피해 2배`},
 whisper:{n:'독의 속삭임',cat:'poison',r:0,to:'all',art:'p3',p:(m,k)=>m.start+=5*k,w:k=>dec(5*k),t:k=>`전투를 독 ${dec(5*k)}(으)로 시작한다`},
 supply:{n:'매직볼 보급',cat:'ball',r:0,to:'bag',tr:'ts',art:'m1',e:{ball:1.3},w:k=>pct(BALL*1.3*k),t:k=>`매직볼 1개. 공격할 때 날아가 튕기며 한 번에 공격력 ${pct(BALL*1.3*k)} 피해`},
 ballbub:{n:'매직볼 버블',cat:'ball',r:1,to:'bag',tr:'re',art:'m2',e:{ball:1},w:k=>pct(BALL*k),t:k=>`매직볼 1개. 공격할 때 날아가 튕기며 한 번에 공격력 ${pct(BALL*k)} 피해`},
 bounce:{n:'바운스 증폭',cat:'ball',r:2,to:'all',art:'m6',p:(m,k,lv)=>{m.ball+=bounceUp(lv);m.fifth+=.5*k},w:k=>pct(.5*k),t:(k,lv)=>`매직볼이 ${bounceUp(lv)}번 더 튕긴다. 5번 맞힐 때마다 모든 적에게 원소 추가타 ${pct(.5*k)}`},
 ice:{n:'속성 융합: 얼음',cat:'ball',r:1,to:'all',art:'m3',p:(m,k)=>{m.ballD+=.25*k;m.ice+=3*k},w:k=>pct(.25*k),t:k=>`매직볼 피해 +${pct(.25*k)}, 맞은 적을 ${dec(3*k)}% 확률로 얼린다`},
 fire:{n:'속성 융합: 화염',cat:'ball',r:1,to:'all',art:12,p:(m,k)=>{m.ballD+=.25*k;m.ballC+=8*k;m.fire+=.05*k},w:k=>pct(.25*k),t:k=>`매직볼 피해 +${pct(.25*k)}, 치명타 +${dec(8*k)}%, 화상`},
 drain:{n:'명중 회복',cat:'ball',r:0,to:'all',art:'m4',p:(m,k)=>m.ballH+=1.6*k,w:k=>dec(1.6*k)+'%',t:k=>`매직볼이 맞을 때 30% 확률로 체력 ${dec(1.6*k)}% 회복`},
 hammer:{n:'해머',cat:'attack',r:0,to:'dice',tr:'at',fx:'blast',art:'h3',e:{d:.6,all:1,kill:.04},w:k=>pct(.6*k),t:k=>`모든 적에게 공격력 ${pct(.6*k)} 피해. 이번 모험에서 쓰러뜨린 적마다 +4%(최대 +100%)`},
 great:{n:'대검',cat:'attack',r:1,to:'dice',tr:'at',fx:'pillar',art:24,e:{d:1.5},w:k=>pct(1.5*k),t:k=>`고른 적에게 공격력 ${pct(1.5*k)} 피해`},
 wave:{n:'검기',cat:'attack',r:0,to:'dice',tr:'at',fx:'slash',art:10,e:{d:.36,hits:2,wave:1},w:k=>pct(.36*k),t:k=>`검기 2발, 한 발에 공격력 ${pct(.36*k)} 피해. 이번 턴에 리롤한 횟수만큼 더 쏜다`},
 twin:{n:'이중 검기',cat:'attack',r:2,to:'dice',tr:'at',fx:'slash',art:14,e:{d:.7,hits:2},w:k=>pct(.7*k),t:k=>`연달아 2번, 한 번에 공격력 ${pct(.7*k)} 피해. '검기'를 2발 더 쏜다`},
 maxhp:{n:'최대 HP % 증가',cat:'support',r:0,to:'all',art:29,p:(m,k)=>m.hp+=.22*k,w:k=>pct(.22*k),t:k=>`최대 체력 +${pct(.22*k)}`},
 regrow:{n:'리롤 강화',cat:'support',r:1,to:'bag',tr:'re',art:'d4',e:{hp:1.5,ch:50},w:k=>dec(1.5*k)+'%',t:k=>`50% 확률로 이번 모험 최대 체력 +${dec(1.5*k)}%`},
 guard:{n:'턴 보호막',cat:'support',r:0,to:'bag',tr:'ts',art:18,e:{shield:6},w:k=>dec(6*k)+'%',t:k=>`최대 체력의 ${dec(6*k)}% 보호막`},
 again:{n:'연속 치료',cat:'support',r:1,to:'all',art:4,p:(m,k)=>m.again+=25*k,w:k=>upTo(25*k,100)+'%',t:k=>`체력을 회복할 때 ${upTo(25*k,100)}% 확률로 한 번 더 회복`},
 last:{n:'최후의 반격',cat:'support',r:1,to:'all',art:17,p:(m,k)=>m.last+=.25*k,w:k=>pct(.25*k),t:k=>`전투가 끝났을 때 체력이 40%보다 낮으면 ${pct(.25*k)} 회복`},
 fury:{n:'투지 상승',cat:'support',r:2,to:'all',art:15,p:(m,k)=>m.fury+=.2*k,w:k=>'+'+dec(.2*k*10)/10,t:(k,lv)=>`턴이 지날 때마다 족보 배율 +${+(.2*k).toFixed(2)}(최대 ${FURY}번). 전투가 끝나면 ${lv<4?'사라진다':'그대로 이어진다'}`},
 master:{n:'주사위 마스터',cat:'support',r:3,to:'all',art:'d8',p:(m,k)=>m.all+=.5*k,w:k=>'+'+dec(.5*k),t:k=>`모든 족보 배율 +${dec(.5*k)}`},
 slayer:{n:'보스 슬레이어',cat:'support',r:1,to:'all',art:20,p:(m,k)=>m.boss+=.3*k,w:k=>pct(.3*k),t:k=>`중간 보스와 보스에게 주는 피해 +${pct(.3*k)}`}};
const BALL=.22; // 매직볼이 한 번 맞을 때의 공격력 배율
const BAG=3,SK_MAX=5,SK_JUMP=4,skK=lv=>lv<SK_JUMP?1+.35*(lv-1):3.5+.5*(lv-SK_JUMP),skPow=(lv,v=3.5)=>skK(lv)*(.65+.1*v); // lv 1은 강화 전. 같은 카드를 고를 때마다 +1, 세 번째 강화(SK_JUMP)에서 크게 뛰고 리롤해도 유지된다. 공격할 때 발동하는 스킬은 주사위 눈이 클수록 세다(눈 3.5에서 1)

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
const freshDice=()=>({v:2,gold:300,best:0,ch:1,far:{},lv:{atk:0,hp:0,luck:0},hero:{on:'human_M',own:{human_M:{lv:1,g:0,s:0,open:true}}},gear:{items:[],on:{},lv:{}},pet:{own:{},on:[]},paid:{gear:0,hero:0,pet:0},dun:{day:'',gold:{best:0,left:3},equipment:{best:0,left:3},hero:{best:0,left:3},pet:{best:0,left:3}},patrol:Date.now(),run:null,mute:false,speed:1,auto:false,seen:{}});
const gearR=i=>TEMPLATE[i.t].r,gearPct=(S,slot)=>{const i=S.gear.items.find(x=>x.id===S.gear.on[slot]);return i?GEAR_PCT[gearR(i)]*GSLOT[slot][1]*(1+.08*(S.gear.lv[slot]??0))/100:0};
const petStat=g=>4*[1,1.6,2.4,3.6,5.4,8][g]; // 장착한 펫 하나가 주는 공격력과 체력 %
/* 모험에 들고 가는 능력치 */
function statsOf(S,id=S.hero.on){const h=S.hero.own[id],q=HERO_RACE[HERO[id].race],up=(1+.05*(h.lv-1))*TIER[h.g],o={atk:0,hp:0,skill:0};for(const k in GSLOT)o[GSLOT[k][0]]+=gearPct(S,k);
 const on=S.pet.on.filter(p=>S.pet.own[p]),pet=on.reduce((a,p)=>a+petStat(S.pet.own[p].g),0)/100,gold=on.reduce((a,p)=>a+(PETS[p].e.amp?.petGold??0),0);
 return{atk:Math.round(100*1.05**S.lv.atk*q.mult[1]*up*(1+o.atk)*(1+pet)),hp:Math.round(1000*1.05**S.lv.hp*q.mult[0]*up*(1+o.hp)*(1+pet)),skill:o.skill,gold:1+(S.lv.luck*2+gold)/100}}
const powerOf=(S,id)=>{const s=statsOf(S,id);return Math.round((s.atk*10+s.hp)/20*(1+s.skill*.4))};

/* ---------- 모험 ----------
   챕터 30개 x 스테이지 100개(1-1 ~ 10-10). 저장과 계산에는 1부터 3000까지의 번호를 쓴다. 10개마다 배경이 바뀐다. 보통은 6칸, x-10은 12칸이고 마지막이 보스다 */
const MAX_ST=3000,PATH=['b','b','box','mid','rest','boss'],PATH_10=['b','b','b','box','b','mid','rest','b','b','fate','b','boss'],DUN_PATH={gold:['b','b','boss'],equipment:['b','mid','boss'],hero:['b','b','boss'],pet:['b','mid','boss']};
const NODE_N={b:'전투',box:'보물 상자',mid:'중간 보스',rest:'쉼터',fate:'운명의 주사위',boss:'보스'};
const worldOf=c=>Math.floor((c-1)/10)%20,chapOf=c=>Math.ceil(c/100),stNo=c=>`${Math.floor((c-1)%100/10)+1}-${(c-1)%10+1}`,chName=c=>WORLDS[worldOf(c)].n;
const chGold=c=>Math.round(100*GOLD_G**(c-1));
const FOE_HP=6.8,FOE_ATK=.125; // 1챕터 첫 칸 일반 몬스터: 영웅 공격력 100의 배수, 영웅 체력 1000의 비율
const newRun=(S,{ch=S.ch,dun=null}={})=>{const s=statsOf(S);return{ch,dun,node:-1,base:s,hero:S.hero.on,ult:0,pets:S.pet.on.filter(p=>S.pet.own[p]).map(p=>({sp:p,g:S.pet.own[p].g})),sk:[null,null,null,null,null],bag:Array(BAG).fill(null),poison:0,balls:[],ballN:0,fury:0,used:0,hpB:0,allB:0,kills:0,glob:[],hp:s.hp,shield:0,revived:false,dmg:0,t:0,path:dun?DUN_PATH[dun]:ch%10?PATH:PATH_10,foes:[],phase:'path',buff:{atk:0,ult:0,ultT:0,leech:0},cards:null}};
/* 특성과 전역 카드를 더한 이번 모험의 값 */
function mods(R){const m={all:R.allB??0,sum:0,dice:0,atk:0,hp:0,crit:5,cd:150,skill:R.base.skill,leech:0,rr:3,guard:0,start:0,ball:0,ballD:0,ballC:0,ballH:0,ice:0,fire:0,fifth:0,boss:0,again:0,last:0,fury:0,regen:0,rage:0,bigStun:0,sixBurn:0,twice:0,revive:0};
 TRAIT[HERO[R.hero].race][1](m);for(const s of R.glob)DSK[s.id].p(m,skK(s.lv),s.lv);m.all+=m.fury*Math.min(FURY,R.fury??0);return m}
const maxHp=(R,m=mods(R))=>Math.round(R.base.hp*(1+m.hp+R.hpB));
const atkNow=(R,m=mods(R))=>R.base.atk*(1+m.atk+R.buff.atk+(R.buff.ultT>0?R.buff.ult:0)+m.rage*(1-R.hp/maxHp(R,m)));
/* 던전 한 단계는 스테이지 10개만큼 어려워진다 */
/* 적의 세기: [스테이지, 세기의 자연로그] 사이를 잇는다. 하루 20스테이지씩 150일 동안 키운 영웅의 능력을 재서 맞췄다(node dice-sim.js).
   골드는 스테이지마다 GOLD_G배라서, 앞서가면 막히고 뒤처지면 순찰로 따라잡는다 */
const GOLD_G=1.0233,STEP_S=1.8,FOE_LN=[[1,-0.74],[3,0.58],[6,1.3],[10,1.85],[20,2.4],[40,3.85],[60,4.7],[100,6.15],[150,7.6],[200,8.8],[300,11.35],[400,13.4],[500,15.45],[700,18.95],[1000,24.25],[1500,32.0],[2000,39.4],[2500,46.9],[3000,54.4]];
const chScale=L=>{const i=Math.max(1,FOE_LN.findIndex(p=>p[0]>=L)),[a,x]=FOE_LN[i-1],[b,y]=FOE_LN[i];return Math.exp(x+(y-x)*(L-a)/(b-a))};
const DUN_MAX=MAX_ST/10,dunLevel=g=>1+(g-1)*10,runLevel=R=>R.dun?dunLevel(R.ch):R.ch;
function makeFoes(R){const kind=R.path[R.node],w=worldOf(runLevel(R)),W=WORLDS[w],p=MON_PLACE[w],c=chScale(runLevel(R)),step=R.dun?R.node*1.6+1:R.node*(R.path.length<9?STEP_S:1),hp=100*FOE_HP*c*(1+.24*step),atk=1000*FOE_ATK*c*(1+.095*step),dun=R.dun?DUNGEONS[R.dun]:null;
 const one=(a,n,H,A,every,boss)=>({a,n,hp:Math.round(hp*H),max:Math.round(hp*H),atk:atk*A*every**.9,every,cd:every,boss:!!boss,burn:[],stun:0,turn:0,id:newId()});
 if(kind==='b'){const n=R.node<1?1:pick1(R.node<4?[1,2,2]:[2,2,3]);/* 한 스테이지의 네 종류는 공격 빈도가 모두 다르다: 작을수록 자주(1턴마다), 클수록 드물고 아프게(4턴마다). 한 전투에 같은 종류는 나오지 않는다 */
  const slow=[0,1,2,3].sort((x,y)=>MON[p[x]][1]-MON[p[y]][1]),l=[0,1,2,3].sort(()=>rnd()-.5).slice(0,n);return l.map(j=>one(p[j],W.mobs[j][1],[1.25,.72,.55][n-1],[1.15,.68,.5][n-1],slow.indexOf(j)+1))}
 if(kind==='mid')return[one(p[4],W.mid[1],2.5,1.2,2,true)];
 if(dun){const look=R.dun==='hero'?{look:pick1(HERO_IDS)}:R.dun==='pet'?{pet:pick1(PET_IDS)}:{};return[{...one(R.dun==='gold'?27:p[5],look.look?HERO[look.look].n:look.pet?'거대 '+PETS[look.pet].n:R.dun==='gold'?'황금 골렘':'강철 골렘',4.2,1.35,2,true),...look}]}
 const fin=runLevel(R)%10===0;return[one(p[fin?6:5],fin?W.final[1]:W.boss[1],4.4,1.45,fin?2:3,true)]}
const lvOf=(R,id)=>[...R.sk,...R.bag,...R.glob].find(s=>s?.id===id)?.lv??0,keeps=(id,lv)=>id==='fury'||DSK[id].pop?lv>=SK_JUMP:true;
/* 다음 칸으로. 칸의 종류를 돌려준다 */
function nextNode(R){R.node++;const k=R.path[R.node];R.foes=[];R.shield=0;R.buff={atk:0,ult:0,ultT:0,leech:0};R.balls=[];R.turn=0;if(!keeps('fury',lvOf(R,'fury')))R.fury=0;R.poison=mods(R).start;if(k==='b'||k==='mid'||k==='boss'){R.foes=makeFoes(R);startTurn(R);}else R.phase=k;return k}
const foeStat=(e,t)=>!e.look&&!e.pet&&MON[e.a][4]===t?MON[e.a][5]:0;
/* 적이 다음에 할 일과 남은 턴(in, 1이면 이번 턴). 적마다 every턴에 한 번 움직인다. 보스는 두 번에 한 번 강공격, 도우미는 두 번에 한 번 회복. e.turn은 움직인 횟수 */
const intent=e=>{const odd=e.turn%2===1,big=e.boss&&odd,sup=foeStat(e,'support')&&odd;return{k:sup?'heal':big?'big':'hit',n:sup?0:Math.round(e.atk*(big?1.6:1)*(foeStat(e,'rage')&&e.hp<e.max*.4?1.4:1)),in:e.cd+(e.stun>0?1:0),stun:e.stun>0}};
/* 고정하지 않은 주사위를 굴린다. 스트레이트 이상이 아니면 LUCK 확률로 한 번 몰래 다시 굴려, 큰 족보가 조금 더 잘 나온다 */
const LUCK=.2,cast=(dice,hold,m)=>{const go=()=>dice.map((v,i)=>hold[i]?v:1+Math.floor(rnd()*6)),d=go();return!isBig(bestHand(d,m).k)&&rnd()<LUCK?go():d};
/* 턴이 시작되면 주사위는 이미 굴려져 있고, 그 뒤로 리롤을 rolls번 할 수 있다 */
function startTurn(R){const m=mods(R),M=maxHp(R,m),ev=[];R.turn=(R.turn??0)+1;R.t++;R.hold=Array(5+m.dice).fill(false);R.dice=cast(R.hold.map(()=>0),R.hold,m);R.used=0;if(R.turn>1)R.fury=(R.fury??0)+1;R.rolls=m.rr;R.phase='roll';
 if(m.guard)R.shield=Math.min(M*.6,R.shield+M*m.guard/100);if(m.regen)healUp(R,M*m.regen/100,ev);trig(R,'ts',ev);return ev}
function healUp(R,n,ev,again=true){const M=maxHp(R),a=Math.min(M-R.hp,Math.round(n));if(a>0){R.hp+=a;ev.push({t:'heal',n:a,hp:R.hp});if(again&&rnd()*100<mods(R).again)healUp(R,n,ev,false)}}
/* 발동 시점이 k인 스킬을 모두 부른다. 공격할 때 발동하는 주사위 스킬만은 족보에 든 주사위에서만 attack()이 부른다 */
function trig(R,k,ev){for(const [l,bag] of[[R.sk,false],[R.bag,true]])l.forEach((s,i)=>{const q=s&&DSK[s.id];if(!q||!(q.tr===k||q.tr==='ro'&&(k==='ts'||k==='re'))||R.phase==='dead')return;const t=grant(R,q,s.lv,i);if(t)ev.push({t:'trig',k,i,bag,s:t,sh:Math.round(R.shield),hp:R.hp})})}
/* 피해가 아닌 효과를 주고, 화면에 띄울 말을 돌려준다 */
function grant(R,q,lv,i){const e=q.e,k=skK(lv),out=[],M=maxHp(R);if(e.ch&&rnd()*100>=e.ch)return'';
 if(e.poison){R.poison+=e.poison*k;out.push(`독 +${dec(e.poison*k)}`)}if(e.ball){R.balls.push(e.ball*k);out.push('매직볼 +1')}if(e.shield){R.shield=Math.min(M*.6,R.shield+M*e.shield*k/100);out.push(`보호막 +${dec(e.shield*k)}%`)}
 if(e.hp){R.hpB=Math.min(1,R.hpB+e.hp*k/100);R.hp+=maxHp(R)-M;out.push(`최대 체력 +${dec(e.hp*k)}%`)}
 if(e.pip&&rnd()*100<e.pip*k)for(const j of Array.from({length:pipN(lv)},(_,n)=>(i+n)%R.dice.length))if(!R.hold[j]&&R.dice[j]<6){R.dice[j]=6;if(!out.length)out.push('눈금 6!')}
 return out.join(', ')}
/* 리롤. '리롤할 때' 스킬이 발동한다. 못 굴리면 false, 굴리면 기록 */
function rollDice(R){if(R.phase!=='roll'||R.rolls<1||R.hold.every(Boolean))return false;const ev=[];R.rolls--;R.used++;R.dice=cast(R.dice,R.hold,mods(R));trig(R,'re',ev);return ev}
const alive=R=>R.foes.filter(e=>e.hp>0);
function hurtFoe(R,e,n,ev,o={}){if(!e||e.hp<=0)return 0;const m=o.m??mods(R),crit=!o.noCrit&&rnd()*100<m.crit+(o.crit??0);n=Math.max(1,Math.round(n*(crit?m.cd/100:1)*(foeStat(e,'armor')?.85:1)*(e.boss?1+m.boss:1)*(.95+rnd()*.1)));e.hp=Math.max(0,e.hp-n);R.dmg+=n;R.best=Math.max(R.best??0,n);
 ev.push({t:'hit',id:e.id,n,crit,hp:e.hp,fx:o.fx,c:o.c,big:o.big,quick:o.quick});const l=m.leech+(R.buff.ultT>0?R.buff.leech:0);if(l&&!o.dot)healUp(R,Math.min(n*l/100,maxHp(R,m)*.06),ev);if(!e.hp){R.kills++;drop(R,e,ev)}return n}
/* 몬스터를 잡을 때마다 확률로 골드나 장비가 떨어진다. R.loot에 모았다가 모험이 끝나면(져도) finish()가 준다 */
const DROP={gold:.35,gear:.04,bossGear:.2,part:.15}; // part: 스테이지 보상 골드의 몇 배
function drop(R,e,ev){const q=R.loot??={gold:0,gear:0},x=rnd(),g=e.boss?DROP.bossGear:DROP.gear;if(x<g){q.gear++;ev.push({t:'drop',id:e.id,gear:1})}else if(x<g+DROP.gold){const n=Math.max(1,Math.round(chGold(runLevel(R))*DROP.part*R.base.gold*(.8+rnd()*.4)));q.gold+=n;ev.push({t:'drop',id:e.id,gold:n})}}
/* 스킬, 펫, 궁극기의 효과 한 벌을 적용한다. pow 세기, 피해가 아닌 효과는 절반만 커진다 */
function useEffect(R,e,pow,ev,o){const m=o.m,M=maxHp(R,m),A=atkNow(R,m)*pow*(1+(o.skill?m.skill:0)),soft=1+(pow-1)*.5;
 if(e.d){const first=o.target&&o.target.hp>0?o.target:alive(R)[0],l=e.all?alive(R):e.hits?Array.from({length:e.hits},(_,i)=>i?pick1(alive(R)):first):[first];for(let q of l){if(!(q?.hp>0))q=pick1(alive(R));if(!q)break;hurtFoe(R,q,A*e.d,ev,{m,fx:o.fx,c:o.c,big:o.big,quick:o.quick,crit:o.crit});o.hit?.();if(q.hp>0){if(e.burn)q.burn.push({n:A*e.burn,t:3});if(e.stun&&rnd()*100<e.stun*soft*(q.boss?.5:1)){q.stun=1;ev.push({t:'say',id:q.id,s:'기절'})}}}}
 if(e.heal)healUp(R,M*e.heal*soft/100,ev);if(e.shield){R.shield=Math.min(M*.6,R.shield+Math.round(M*e.shield*soft/100));ev.push({t:'shield',n:Math.round(R.shield)})}
 if(e.atk){R.buff.atk=Math.min(1.5,R.buff.atk+e.atk*soft/100);ev.push({t:'buff',s:'공격력 +'+Math.round(e.atk*soft)+'%'})}}
const bestNow=(R,m=mods(R))=>bestHand(R.dice,m);
/* 족보에 든 주사위 i의 공격 스킬. mul: 버블이 연쇄로 부를 때의 위력 */
function fire(R,i,m,ev,target,mul=1){const s=R.sk[i],q=DSK[s.id],e=q.e,p=skPow(s.lv,R.dice[i])*mul,o={m,skill:true,fx:q.fx,c:CAT[q.cat][2],target};ev.push({t:'skill',i,id:s.id});
 if(e.poison){R.poison+=e.poison*skK(s.lv)*mul;ev.push({t:'buff',s:`독 +${dec(e.poison*skK(s.lv)*mul)}`})}
 if(e.burst){if(R.poison>=POP){for(const f of alive(R))hurtFoe(R,f,atkNow(R,m)*e.burst*R.poison*p*(1+m.skill),ev,o);R.poison*=keepPoison(s.lv)}return}
 useEffect(R,{...e,hits:e.hits&&e.hits+(e.wave?R.used+(lvOf(R,'twin')?2:0):0)},p*(e.kill?1+Math.min(1,e.kill*R.kills):1)*(e.foam&&R.poison>=POP?2:1),ev,o)}
/* 모아 둔 매직볼을 모두 날린다 */
function throwBalls(R,m,ev,tg){const l=R.balls;R.balls=[];if(l.length)ev.push({t:'balls',n:l.length});for(const n of l)if(alive(R).length)useEffect(R,{d:BALL*n*(1+m.ballD),hits:2+m.ball,stun:m.ice,burn:BALL*n*m.fire},1,ev,{m,skill:true,quick:true,crit:m.ballC,fx:m.ice?'ice':m.fire?'flame':'impact',c:m.ice?'#8adcff':m.fire?'#ff9a4a':CAT.ball[2],target:tg(),hit(){R.ballN++;if(m.ballH&&rnd()<.3)healUp(R,maxHp(R,m)*m.ballH/100,ev);if(m.fifth&&R.ballN%5===0)for(const f of alive(R))hurtFoe(R,f,atkNow(R,m)*m.fifth*(1+m.skill),ev,{m,fx:'bolt',c:'#c8a8ff',quick:true})}})}
/* 공격: 기본 공격 -> 족보에 든 주사위의 스킬 -> 버블 연쇄 -> 매직볼 -> 펫 -> 화상 -> 적의 차례 -> 다음 턴. 화면은 돌려준 기록을 차례로 보여 준다 */
function attack(R,target=0){if(R.phase!=='roll')return[];const m=mods(R),ev=[],h=bestNow(R,m),tg=()=>R.foes[target]?.hp>0?R.foes[target]:alive(R)[0];
 const up=1+h.on.reduce((a,i)=>a+(R.sk[i]?.id==='slot'?DSK.slot.e.boost*skPow(R.sk[i].lv,R.dice[i]):0),0);ev.push({t:'hand',k:h.k,mult:h.mult,on:h.on});const big=isBig(h.k),hit=(p,o)=>{for(const f of big?alive(R):[tg()])hurtFoe(R,f,atkNow(R,m)*h.pow*up*p,ev,{m,...o})};
 ev.push({t:'swing',big});hit(1,{fx:big?'blast':'slash',c:'#ffe9b0',big});
 if(m.sixBurn&&tg())for(const i of h.on)if(R.dice[i]===6)tg()?.burn.push({n:atkNow(R,m)*m.sixBurn,t:3});if(m.bigStun&&HANDS[h.k][1]>=1.8&&tg()&&rnd()*100<m.bigStun){tg().stun=1;ev.push({t:'say',id:tg().id,s:'기절'})}
 if(m.twice&&rnd()*100<m.twice&&tg()){ev.push({t:'swing'});hit(.6,{fx:'slash',c:'#ffc06a'})}
 const hits=h.on.filter(i=>R.sk[i]&&DSK[R.sk[i].id].tr==='at'&&!DSK[R.sk[i].id].e.boost&&!DSK[R.sk[i].id].e.chain);for(const i of hits)if(alive(R).length)fire(R,i,m,ev,tg());
 for(const i of h.on)if(R.sk[i]?.id==='bubble'){const s=R.sk[i],l=R.sk.map((q,j)=>q&&DSK[q.id].tr==='at'&&!DSK[q.id].e.boost&&!DSK[q.id].e.chain?j:-1).filter(j=>j>=0),n=keeps('bubble',s.lv)?m.rr:R.rolls;if(l.length&&n)ev.push({t:'skill',i,id:s.id});for(let k=0;k<n&&l.length&&alive(R).length;k++)fire(R,l[k%l.length],m,ev,tg(),DSK.bubble.e.chain*skK(s.lv))}
 throwBalls(R,m,ev,tg);
 R.ult=Math.min(100,R.ult+8+h.on.length*3+(big?6:0));
 R.pets.forEach((p,i)=>{if((R.turn+i)%3||!alive(R).length)return;const q=PETS[p.sp],k=1+.35*p.g;ev.push({t:'pet',i});useEffect(R,q.type==='atk'?{d:.55,...(q.e.dmg&&(q.e.n??9)>2?{d:.35,all:1}:{})}:q.type==='def'?{shield:5}:q.e.act==='heal'||q.e.hot?{heal:4}:{atk:5},k,ev,{m,fx:'impact',c:q.e.fx?.[1]??'#ffe0a0',target:tg()})});
 for(const e of alive(R)){const n=e.burn.reduce((a,b)=>a+b.n,0)+atkNow(R,m)*R.poison*.045;if(n)hurtFoe(R,e,n,ev,{m,noCrit:true,dot:true,fx:e.burn.length?'flame':'smoke',c:e.burn.length?'#ff8a3c':'#9ae05a'});e.burn=e.burn.filter(b=>--b.t>0);const g=foeStat(e,'regen');if(g&&e.hp>0){e.hp=Math.min(e.max,e.hp+Math.round(e.max*.03));ev.push({t:'foeheal',id:e.id,hp:e.hp})}}
 if(!alive(R).length)return winBattle(R,m,ev);
 foesTurn(R,m,ev);if(R.phase==='dead')return ev;if(R.buff.ultT>0)R.buff.ultT--;ev.push(...startTurn(R));return ev}
function foesTurn(R,m,ev){for(const e of alive(R)){if(e.stun>0){e.stun--;ev.push({t:'say',id:e.id,s:'기절'});continue}if(--e.cd>0)continue;const q=intent(e);e.cd=e.every;e.turn++;
  if(q.k==='heal'){for(const f of alive(R)){f.hp=Math.min(f.max,f.hp+Math.round(f.max*.08));ev.push({t:'foeheal',id:f.id,hp:f.hp})}continue}
  let n=Math.round(q.n*(.92+rnd()*.16)),cut=Math.min(n,Math.round(R.shield));R.shield-=cut;n-=cut;R.hp=Math.max(0,R.hp-n);ev.push({t:'foehit',id:e.id,n,cut,hp:R.hp,big:q.k==='big'});trig(R,'fo',ev);
  const s=foeStat(e,'steal');if(s&&n){e.hp=Math.min(e.max,e.hp+Math.round(e.max*.03));ev.push({t:'foeheal',id:e.id,hp:e.hp})}
  if(R.hp<=0){if(m.revive&&!R.revived){R.revived=true;R.hp=Math.round(maxHp(R,m)*m.revive/100);ev.push({t:'revive',hp:R.hp})}else{R.phase='dead';ev.push({t:'dead'});return}}}}
function winBattle(R,m,ev){healUp(R,maxHp(R,m)*.06,ev);if(m.last&&R.hp<maxHp(R,m)*.4)healUp(R,maxHp(R,m)*m.last,ev);ev.push({t:'win'});if(R.node===R.path.length-1)R.phase='clear';else{R.phase='cards';R.cards=drawCards(R,R.path[R.node]==='mid'?1.6:1)}return ev}
function castUlt(R,target=0){if(R.phase!=='roll'||R.ult<100)return[];R.ult=0;const u=ultOf(R.hero),m=mods(R),ev=[{t:'ult',id:R.hero}];if(u.atk||u.leech){R.buff.ult=u.atk/100;R.buff.leech=u.leech;R.buff.ultT=3;ev.push({t:'buff',s:u.atk?'공격력 +'+u.atk+'%':'흡혈'})}
 useEffect(R,{d:u.d*.55,all:u.all,heal:u.heal,shield:u.shield,burn:u.burn&&u.burn/Math.max(1,u.d*.55)},1,ev,{m,fx:'blast',c:u.c,big:true,target:R.foes[target]});if(u.stun)for(const e of alive(R))e.stun=1;
 if(!alive(R).length)winBattle(R,m,ev);return ev}

/* ---------- 카드 ---------- */
const RW=[48,30,15,5]; // 등급이 나올 가중치
const slotOf=(R,id)=>({dice:R.sk,bag:R.bag,all:R.glob})[DSK[id].to],owned=R=>[...R.sk,...R.bag,...R.glob].filter(Boolean).map(s=>s.id);
/* 카드 3장. 가진 스킬도 강화용으로 나오고(SAME배 더 자주), 만렙 카드가 뽑히면 보너스 카드('hp:스킬', 'mult:스킬')로 바꾼다. 모험을 시작할 때는 주사위에 다는 공격 카드만 나온다 */
const SAME=3;
function drawCards(R,luck=1,n=3){const own=new Set(owned(R)),up=new Set(canUp(R).map(s=>s.id)),all=Object.keys(DSK);let pool=all;if(R.node<0)pool=pool.filter(k=>DSK[k].e?.d);const l=[];while(l.length<n){const c=pickW(pool,k=>RW[DSK[k].r]*luck**DSK[k].r*(up.has(k)?SAME:1));pool=pool.filter(k=>k!==c);l.push(own.has(c)&&!up.has(c)?(l.length%2?'mult:':'hp:')+c:c)}return l}
/* 카드를 고른다. id가 null이면 건너뛴다. at 주사위나 가방의 칸(있던 스킬은 덮어쓴다). 안 주면 빈칸에 넣고, 빈칸이 없으면 'full' */
const BONUS={hp:{n:'최대 체력 보너스',v:.15,t:'이번 모험 최대 체력 +15%'},mult:{n:'족보 배율 보너스',v:.25,t:'이번 모험 모든 족보 배율 +0.25'}},bonusOf=id=>BONUS[id?.split(':')[0]];
function takeCard(R,id,at){if(id){const q=DSK[id],a=maxHp(R);if(bonusOf(id)){if(id.startsWith('hp:')){R.hpB=Math.min(1,R.hpB+BONUS.hp.v);R.hp+=maxHp(R)-a}else R.allB=(R.allB??0)+BONUS.mult.v}else{const l=slotOf(R,id),s=l.find(s=>s?.id===id);if(s)s.lv=Math.min(SK_MAX,s.lv+1);else if(q.to==='all')l.push({id,lv:1});else{at??=l.indexOf(null);if(!(at>=0&&at<l.length))return'full';l[at]={id,lv:1}}if(q.to==='all')R.hp+=maxHp(R)-a}}
 R.cards=null;R.phase='path';return true}
/* 운명의 주사위 여섯 면 */
const FATE=['함정! 체력 12%를 잃는다','체력 15% 회복','카드 한 장','체력 30% 회복','스킬 하나 강화','좋은 카드 한 장'];
const canUp=R=>[...R.sk,...R.bag,...R.glob].filter(s=>s&&s.lv<SK_MAX);
function fate(R,v=1+Math.floor(rnd()*6)){const M=maxHp(R),ev=[];R.phase='path';if(v===1)R.hp=Math.max(1,R.hp-Math.round(M*.12));else if(v===2)healUp(R,M*.15,ev);else if(v===4)healUp(R,M*.3,ev);else if(v===5&&canUp(R).length)pick1(canUp(R)).lv++;else{R.cards=drawCards(R,v===6?3:1.3);R.phase='cards'}return v}
function rest(R,k){R.phase='path';if(k==='heal')healUp(R,maxHp(R)*.4,[]);else{const l=canUp(R);if(l.length)pick1(l).lv++;else healUp(R,maxHp(R)*.4,[])}}

/* ---------- 자동 ---------- */
const handVal=(n,d,m,sk)=>{const h=bestHand(d,m);let v=h.pow*(isBig(h.k)?n:1);for(const i of h.on)if(sk[i])v+=sk[i]*(.65+.1*d[i]);return v};
/* 어떤 주사위를 남기고 다시 굴릴지. 남길 조합 마다 다시 굴린 평균을 견줘 보고, 지금이 가장 좋으면 null */
function autoHold(R,tries=216){const m=mods(R),L=R.dice.length,n=alive(R).length,all=R.dice.map((_,i)=>i),base=R.sk.map(s=>{if(!s)return 0;const e=DSK[s.id].e,k=skK(s.lv);if(DSK[s.id].tr!=='at')return 0;return k*((e.d??0)*(1+m.skill)*(e.all?n:e.hits?e.hits+(e.wave?R.used:0):1)*(e.foam&&R.poison>=POP?2:1)+(e.burst&&R.poison>=POP?e.burst*R.poison*n*(1+m.skill):0)+(e.poison??0)*.15*n+(e.boost??0)*2.5*n)}),big=Math.max(...base),sk=R.sk.map((s,i)=>s?.id==='bubble'?(keeps('bubble',s.lv)?m.rr:R.rolls)*DSK.bubble.e.chain*skK(s.lv)*big:base[i]),
  // 리롤할 때 얻는 것(독, 매직볼)만큼은 손해를 봐도 굴린다
  re=R.bag.reduce((a,s)=>{const q=s&&DSK[s.id];return a+(q?.tr==='re'?skK(s.lv)*((q.e.ball??0)*BALL*(2+m.ball)*(1+m.skill)*(1+m.ballD)+(q.e.poison??0)*.15*n):0)},0),now=handVal(n,R.dice,m,sk);
 let best=now*1.02-re,mask=null;for(let k=0;k<2**L-1;k++){const free=all.filter(i=>!(k>>i&1)),N=6**free.length,S_=Math.min(N,tries);let a=0;for(let q=0;q<S_;q++){let x=S_<N?Math.floor(rnd()*N):q;const d=[...R.dice];for(const i of free){d[i]=1+x%6;x=Math.floor(x/6)}a+=handVal(n,d,m,sk)}if(a/S_>best){best=a/S_;mask=k}}
 return mask===null?null:all.map(i=>!!(mask>>i&1))}
/* 카드의 값어치: 등급이 바탕이고, 가진 카드와 맞물리면 더한다 */
const cardVal=(R,id)=>{if(bonusOf(id))return id.startsWith('hp:')?1:1.4;const q=DSK[id],own=owned(R).filter(k=>k!==id).map(k=>DSK[k]),n=f=>own.filter(f).length;let v=1+q.r*.5;if(q.cat==='ball'&&q.to==='all')v+=n(x=>x.e?.ball)?.6:-.8;if(id==='burst'||id==='beads')v+=n(x=>x.e?.poison||x.n===DSK.whisper.n)*.4-(id==='burst'?.6:0);if(id==='bubble')v+=n(x=>x.e?.d)*.3-.5;if(q.e?.d)v+=n(x=>x.e?.d)<3?.8:0;return v};
const keepVal=(R,s)=>cardVal(R,s.id)*skK(s.lv)+.4;
/* 카드를 넣을 칸: 빈칸, 없으면 가장 값어치가 낮은 칸 */
const bestSlot=(R,id)=>{const l=slotOf(R,id),b=l.indexOf(null);return b>=0?b:l.reduce((a,s,i)=>keepVal(R,s)<keepVal(R,l[a])?i:a,0)};
const gain=(R,id)=>{if(bonusOf(id))return cardVal(R,id);if(owned(R).includes(id))return canUp(R).some(s=>s.id===id)?cardVal(R,id)*.9:0;if(DSK[id].to==='all')return cardVal(R,id);const s=slotOf(R,id)[bestSlot(R,id)];return cardVal(R,id)-(s?keepVal(R,s):0)};
function autoCard(R){const c=R.cards.reduce((a,b)=>gain(R,b)>gain(R,a)?b:a),ok=gain(R,c)>0;takeCard(R,ok?c:null,ok&&DSK[c]&&DSK[c].to!=='all'?bestSlot(R,c):undefined)}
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
 else{out.gold=Math.round(base*(won?1:.75*(R.node/R.path.length)**1.3));S.far[R.ch]=Math.max(S.far[R.ch]??0,R.node+(won?1:0));if(won){Object.assign(out,clearHero(S,R.ch));for(let i=0;i<clearGive(R.ch)[1];i++)out.gear.push(addGear(S,rollR(GRADES[R.ch%10?'elite':'boss'])));if(R.ch>S.best){S.best=R.ch;S.ch=Math.min(MAX_ST,R.ch+1);out.first=true;out.gold+=Math.round(base*2)}}else if(R.node>=R.path.length/2)out.gear.push(addGear(S,rollR(GRADES.elite)))}
 S.gold+=R.dun?0:out.gold;if(R.loot){S.gold+=R.loot.gold;out.gold+=R.loot.gold;for(let i=0;i<R.loot.gear;i++)out.gear.push(addGear(S,rollR(GRADES.mob)))}S.run=null;return out}
/* 스테이지를 깨면 받는 영웅. 첫 스테이지와 10의 배수는 한 번씩 아직 없는 영웅이 합류하고(받았으면 far를 13으로 적는다), 나머지는 조각을 받는다 */
const clearGive=ch=>ch%10?[3,1]:[10,3]; // [조각, 장비]
const newHeroAt=(S,ch)=>(ch===1||ch%10===0)&&(S.far[ch]??0)<13&&HERO_IDS.some(id=>!S.hero.own[id]?.open);
function clearHero(S,ch){const neu=newHeroAt(S,ch),id=pick1(neu?HERO_IDS.filter(id=>!S.hero.own[id]?.open):HERO_IDS),n=neu?HERO_CFG.unlock:clearGive(ch)[0];if(neu)S.far[ch]=13;else if(S.far[ch]!==13||HERO_IDS.every(id=>S.hero.own[id]?.open))delete S.far[ch]; // 깬 스테이지는 best로 충분하다
 return{shard:[id,n,addShard(S,id,n)]}}
const S_gold=S=>statsOf(S).gold;
function dunGive(S,k,g){const out={gold:0,gear:[],shard:null,pet:[]},l=dunLevel(g);if(k==='gold'){out.gold=Math.round(chGold(l)*8*S_gold(S));S.gold+=out.gold}else if(k==='equipment')for(let i=0;i<3;i++)out.gear.push(addGear(S,rollR(GRADES[g>10?'boss':g>4?'mid':'elite'])));else if(k==='hero'){const id=pick1(HERO_IDS),n=8+Math.floor(g/10);out.shard=[id,n,addShard(S,id,n)]}else for(let i=0;i<2;i++){const id=pick1(PET_IDS);out.pet.push([id,addPet(S,id)])}return out}
const kstDay=t=>new Date(t+9*36e5).toISOString().slice(0,10);
function dunDay(S,now=Date.now()){const d=kstDay(now);if(d>S.dun.day){S.dun.day=d;for(const k in DUN_PATH)S.dun[k].left=3}}
function sweep(S,k){const o=S.dun[k];if(o.best<1||o.left<1)return null;o.left--;return dunGive(S,k,o.best)}
/* 순찰: 접속하지 않아도 쌓이는 골드. 최고 스테이지 보상의 4배를 한 시간에, 최대 10시간 */
const patrolGold=(S,now=Date.now())=>Math.floor(chGold(Math.max(1,S.best))*4*S_gold(S)*Math.min(10,Math.max(0,now-S.patrol)/36e5));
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
/* 올릴 수 있는 영웅(hero)이나 펫(pet)을 재료가 닿는 데까지 모두 올린다. 오른 것만 돌려준다 */
const upAll=(S,k)=>Object.keys(S[k].own).filter(id=>{let n=0;while((k==='hero'?upTier:upPet)(S,id))n++;return n});
/* 최적 펫 3마리: 등급이 먼저고, 같은 등급이면 더 오래 버티게 하는 보호막과 회복 펫, 다음은 골드 펫, 그래도 같으면 지금 펫을 둔다. 바뀐 수를 돌려준다 */
function bestPets(S){const v=p=>{const q=PETS[p];return[S.pet.own[p].g,q.type==='def'||q.e.act==='heal'||!!q.e.hot,q.e.amp?.petGold??0,S.pet.on.includes(p)].map(Number)},l=Object.keys(S.pet.own).sort((a,b)=>{const x=v(a),y=v(b),i=x.findIndex((n,i)=>n!==y[i]);return i<0?0:y[i]-x[i]}).slice(0,PET_ON),n=l.filter(p=>!S.pet.on.includes(p)).length;if(n)S.pet.on=l;return n}
const upPet=(S,id)=>{const p=S.pet.own[id];if(!p||p.g>4||p.n<PET_NEED[p.g])return false;p.n-=PET_NEED[p.g];p.g++;return true};
/* 60챕터 시절의 저장(v 1): 챕터와 던전 단계를 적의 세기가 같은 스테이지로 옮긴다 */
function from60(o){const old=L=>1.33**(Math.min(L,42)-1)*1.1**Math.max(0,L-42)*Math.exp(1.43*(1-.88**(L-1)))*(1-.32*.6**(L-1)),to=L=>{let s=1;while(s<MAX_ST&&chScale(s)<old(L))s++;return s},fl=g=>g>0?Math.max(1,Math.round((to(1+(g-1)/4)+9)/10)):0,n=v=>Math.min(300,Math.max(0,+v||0));
 const b=n(o.best),c=n(o.ch);o.best=b?to(b):0;o.ch=c>b?o.best+1:to(c);o.far={};for(const k in o.dun??{})if(o.dun[k]?.best)o.dun[k].best=fl(n(o.dun[k].best));if(o.run)o.run.ch=o.run.dun?fl(n(o.run.ch)):n(o.run.ch)>b?o.best+1:to(n(o.run.ch))}
/* 저장본을 읽는다. 모르는 값은 버리고 빠진 값은 새 저장에서 채운다 */
function loadDice(s){const f=freshDice();let o;try{o=JSON.parse(s)}catch{return f}if(!o||typeof o!=='object')return f;const num=(v,d,a=0,b=1e300)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
 if(o.v===1)from60(o);f.gold=Math.floor(num(o.gold,f.gold));f.best=Math.floor(num(o.best,0,0,MAX_ST));f.ch=Math.floor(num(o.ch,1,1,Math.min(MAX_ST,f.best+1)));for(const k in o.far)if(+k>0&&+k<=MAX_ST)f.far[k]=num(o.far[k],0,0,13);for(const k in f.lv)f.lv[k]=Math.floor(num(o.lv?.[k],0,0,3000));for(const k in f.paid)f.paid[k]=Math.floor(num(o.paid?.[k],0));
 for(const id of HERO_IDS){const h=o.hero?.own?.[id];if(h)f.hero.own[id]={lv:Math.floor(num(h.lv,1,1,HERO_CFG.max)),g:Math.floor(num(h.g,0,0,5)),s:Math.floor(num(h.s,0)),open:!!h.open||id==='human_M'}}if(f.hero.own[o.hero?.on]?.open)f.hero.on=o.hero.on;
 const ids=new Set;for(const i of Array.isArray(o.gear?.items)?o.gear.items:[])if(TEMPLATE[i?.t]&&i.id&&!ids.has(i.id)){ids.add(i.id);f.gear.items.push({id:String(i.id),t:i.t})}for(const s in GSLOT){const i=f.gear.items.find(x=>x.id===o.gear?.on?.[s]);if(i&&TEMPLATE[i.t].slot===s)f.gear.on[s]=i.id;const l=Math.floor(num(o.gear?.lv?.[s],0,0,200));if(l)f.gear.lv[s]=l}
 for(const id of PET_IDS){const p=o.pet?.own?.[id];if(p)f.pet.own[id]={g:Math.floor(num(p.g,0,0,5)),n:Math.floor(num(p.n,0))}}f.pet.on=[...new Set(Array.isArray(o.pet?.on)?o.pet.on:[])].filter(p=>f.pet.own[p]).slice(0,PET_ON);
 if(typeof o.dun?.day==='string')f.dun.day=o.dun.day;for(const k in DUN_PATH){f.dun[k].best=Math.floor(num(o.dun?.[k]?.best,0,0,DUN_MAX));f.dun[k].left=Math.floor(num(o.dun?.[k]?.left,3,0,3))}
 f.patrol=num(o.patrol,Date.now(),0,Date.now());f.mute=!!o.mute;f.speed=o.speed===2?2:1;f.auto=!!o.auto;if(o.seen&&typeof o.seen==='object')f.seen=o.seen;
 if(o.run&&HERO[o.run.hero]&&Array.isArray(o.run.path)&&Array.isArray(o.run.sk)&&Array.isArray(o.run.bag)&&Number.isFinite(o.run.hp)&&o.run.base)f.run=newSkills(o.run);return f}
/* 지금 목록에 없는 스킬이 하나라도 있는 모험: 스킬과 스킬에서 나온 버프를 모두 지우고 이어 간다(옮기지 않는다) */
function newSkills(R){const ok=l=>Array.isArray(l)&&l.every(s=>!s||DSK[s.id]&&s.lv>0);if(ok(R.sk)&&ok(R.bag)&&ok(R.glob)&&Array.isArray(R.balls)&&(R.cards??[]).every(k=>DSK[k]||bonusOf(k)&&DSK[k.split(':')[1]]))return R;
 for(const k of['tmp','perks','multB','atkB','again'])delete R[k];Object.assign(R,{sk:Array(5).fill(null),bag:Array(BAG).fill(null),glob:[],balls:[],ballN:0,fury:0,used:0,poison:0,hpB:0,allB:0});if(R.buff)R.buff.atk=0;R.hp=Math.min(R.hp,maxHp(R));if(R.phase==='cards')R.cards=drawCards(R);return R}
