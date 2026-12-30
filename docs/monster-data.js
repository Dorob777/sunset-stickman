/* 몬스터 50종. 번호: [이름, 인간 남성 대비 키(%), 움직임, 오른쪽을 보는 그림이면 1, 고유 특성, 값]. 그림은 monsters/번호.webp
   체력·공격력·속도는 지금까지처럼 스테이지 표의 기본 종류(index.html의 MOB)가 정한다. 특성은 평균 피해가 크게 달라지지 않게 맞췄다 */
const MON={1:['슬라임',45,'blob',0],2:['포이즌 슬라임',50,'blob',0,'st','poison'],3:['고블린 전사',78,'biped',0],4:['고블린 궁수',74,'biped',1,'shoot','arrow'],5:['고블린 샤먼',80,'biped',0,'shoot','curse'],
6:['오크 전사',122,'biped',0,'crit',1.6],7:['오크 투사',128,'biped',0,'armor',1.3],8:['오크 주술사',126,'biped',0,'support',2],9:['늑대인간',108,'biped',1,'multi',2],10:['어둠의 늑대',84,'quad',1,'ambush',2],
11:['산적 전사',104,'biped',0,'multi',2],12:['산적 궁수',96,'biped',1,'shoot','arrow'],13:['산적 마법사',102,'float',0,'shoot','burn'],14:['스켈레톤 병사',100,'biped',0],15:['스켈레톤 궁수',104,'biped',0,'shoot','poison'],
16:['스켈레톤 마법사',110,'float',0,'shoot','curse'],17:['좀비',100,'biped',1,'regen',.4],18:['구울',104,'biped',0,'steal',4],19:['미이라',104,'biped',1,'st','slow'],20:['리치',138,'float',0,'summon',16],
21:['코볼트',80,'biped',1,'multi',2],22:['코볼트 궁수',78,'biped',1,'shoot','arrow'],23:['코볼트 암살자',80,'biped',0,'crit',2],24:['아이스 골렘',145,'biped',0,'st','slow'],25:['파이어 골렘',145,'biped',0,'st','burn'],
26:['스톤 골렘',150,'biped',1,'armor',1.4],27:['아이언 골렘',150,'biped',0,'armor',1.5],28:['엔트',150,'tree',0,'regen',.6],29:['트렌트',145,'tree',0,'st','slow'],30:['고대 수호목',175,'tree',0,'summon',29],
31:['사막 전갈',78,'crawl',1,'st','poison'],32:['거대 거미',80,'crawl',0,'st','slow'],33:['독거미 여왕',130,'crawl',0,'summon',32],34:['히드라',180,'heads',1,'multi',3],35:['바실리스크',110,'quad',1,'st','stun'],
36:['만티코어',120,'wing',1,'ambush',2],37:['케르베로스',115,'quad',1,'multi',3],38:['미노타우로스',155,'biped',0,'rage',1.5],39:['사이클롭스',165,'biped',0,'crit',2],40:['타이탄',185,'biped',0,'crit',2],
41:['하피',100,'wing',0,'ambush',2],42:['서큐버스',104,'wing',0,'steal',4],43:['인큐버스',118,'wing',0,'st','slow'],44:['임프',76,'wing',0,'shoot','burn'],45:['악마 병사',116,'wing',0,'st','curse'],
46:['악마 사제',112,'float',0,'support',2],47:['이프리트',150,'float',0,'st','burn'],48:['발키리 유령',125,'wing',0,'st','slow'],49:['블랙 드래곤',185,'wing',1,'st','curse'],50:['고대 드래곤',185,'wing',1,'rage',1.5]};
/* 월드마다: 일반 4종, 중간 보스, 스테이지 보스, 월드 최종 보스 */
const MON_PLACE=[[1,3,10,4,6,28,38],[23,10,5,22,32,29,33],[23,21,1,14,26,7,27],[14,17,16,18,19,48,20],[2,32,22,5,35,34,33],[31,11,19,9,36,39,40],[9,1,22,3,24,48,40],[44,21,41,13,25,37,47],[14,16,12,11,7,27,45],[22,21,9,13,35,49,50],
[1,31,15,5,35,24,34],[41,9,11,4,39,26,40],[1,23,14,16,32,24,27],[13,44,45,10,42,43,47],[41,8,12,10,36,27,48],[21,14,1,16,31,26,20],[2,44,46,10,43,33,49],[14,11,9,3,38,39,40],[2,46,41,9,36,37,30],[45,46,18,17,47,49,50]];
/* 던전과 열쇠 던전처럼 이름으로 찾지 못하는 몬스터는 기본 종류의 그림을 쓴다 */
const MON_BASE={goblin:21,slime:1,bat:23,skeleton:14,wolf:10,mage:16,boar:9,golem:27,orc:7,spider:32,demon:45}, MON_ART={};
WORLDS.forEach((w,i)=>{const p=MON_PLACE[i];w.mobs.forEach((m,j)=>m[1]=MON[p[j]][0]);w.mid[1]=MON[p[4]][0];w.boss[1]=MON[p[5]][0];MON_ART[w.final[1]=`${w.final[1]} ${MON[p[6]][0]}`]=p[6]});
for(const id in MON)MON_ART[MON[id][0]]=+id;
const monOf=(name,k)=>MON_ART[name]??MON_BASE[k];
/* 화면 키. 판정에 쓰는 너비(w)는 기본 종류의 것을 그대로 둔다 */
const monH=(a,kind)=>Math.min(185,Math.max({mid:118,boss:138,world:165}[kind]??0,MON[a][1]*.98*({strong:1.08,elite:1.18}[kind]??1)));

/* ---------- 고유 특성 ---------- */
const trait=(e,t)=>e.a&&!e.b&&!e.look&&!e.pet&&MON[e.a][4]===t?MON[e.a][5]:0;
const shooter=e=>e.k==='mage'||!!trait(e,'shoot');
/* 몬스터의 공격 한 번이 닿았을 때 */
function foeHit(e){
 const n=trait(e,'multi')||1,c=trait(e,'crit'),r=trait(e,'rage'),st=trait(e,'st')||trait(e,'shoot');let m=1/n;
 if(c)m*=Math.random()<.2?c:(1-.2*c)/.8;
 if(r)m*=e.hp<e.max*.4?r:.9;
 if(trait(e,'ambush')&&!e.first){e.first=true;m*=trait(e,'ambush')}
 for(let i=0;i<n;i++)takeHit(e.atk*m,e);
 if(st&&STATUS[st]&&!e.el)foeInflict(st,FOE.inflictChance*(st==='stun'?.4:1),e.atk);
 const s=trait(e,'steal');if(s&&e.hp>0)e.hp=Math.min(e.max,e.hp+e.max*s/100)}
/* 시간에 따라: 재생, 동료 회복, 체력 60%에서 부하 소환(한 번) */
function foeTick(e,dt){
 const g=trait(e,'regen'),p=trait(e,'support'),s=trait(e,'summon');
 if(g)e.hp=Math.min(e.max,e.hp+e.max*g/100*dt);
 if(p&&(e.aid=(e.aid??3)-dt)<=0){e.aid=3;for(const f of foes)if(f!==e&&f.hp>0)f.hp=Math.min(f.max,f.hp+f.max*p/100)}
 if(s&&e.boss&&!e.first&&e.hp<e.max*.6){e.first=true;for(let i=1;i<3;i++)foes.push({...mob(e.k,'normal',i,MON[s][0]),x:e.x+side(e)*(30+i*34)})}}
