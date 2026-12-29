/* 장비 밸런스 데이터. 수치는 전부 여기서 고친다. 계산은 gear.js, 화면은 gear-ui.js. */
const RARITY={ // mult: 기본 성능 배율, opts: 랜덤 옵션 수, innate: 속성 고유 수치 배율, salvage: 분해 강화석
 normal:   {n:'노멀',  code:'NOR',color:'#969696',mult:1,  opts:0,innate:1,  salvage:1},
 magic:    {n:'매직',  code:'MAG',color:'#3984EF',mult:1.5,opts:1,innate:1.4,salvage:2},
 rare:     {n:'레어',  code:'RAR',color:'#A24DE0',mult:2.3,opts:2,innate:2,  salvage:5},
 unique:   {n:'유니크',code:'UNI',color:'#E8B520',mult:3.5,opts:3,innate:2.8,salvage:15},
 legendary:{n:'전설',  code:'LEG',color:'#ED7823',mult:5.5,opts:4,innate:4,  salvage:50},
 relic:    {n:'유물',  code:'REL',color:'#E33B49',mult:8.5,opts:5,innate:6,  salvage:200}};
const RARITIES=Object.keys(RARITY);

/* base: 아이템 레벨 1, +0 기준 등급별 기본 능력치. grow: 아이템 레벨에 따라 커지는지(스킬 피해는 %라 커지지 않는다) */
const SLOTS={
 weapon:  {n:'무기',  code:'WPN',art:'weapon',  stat:'attack', base:[100,150,230,350,550,850],grow:true},
 helmet:  {n:'투구',  code:'HLM',art:'helmet',  stat:'defense',base:[20,30,46,70,110,170],grow:true},
 shield:  {n:'방패',  code:'SHD',art:'shield',  stat:'defense',base:[40,60,92,140,220,340],grow:true},
 armor:   {n:'갑옷',  code:'ARM',art:'armor',   stat:'maxHp',  base:[500,750,1150,1750,2750,4250],grow:true},
 ring1:   {n:'반지 1',code:'RG1',art:'ring',    stat:'attack', base:[15,23,35,53,83,128],grow:true},
 ring2:   {n:'반지 2',code:'RG2',art:'ring',    stat:'maxHp',  base:[100,150,230,350,550,850],grow:true,hue:165}, // hue: 같은 반지 그림의 색을 돌려 쓴다
 necklace:{n:'목걸이',code:'NCK',art:'necklace',stat:'skillDamage',base:[5,7.5,11.5,17.5,27.5,42.5],grow:false}};
const BASE_NAME={attack:'공격력',defense:'방어력',maxHp:'최대 체력',skillDamage:'스킬 피해 증가'};

const GEAR={
 levelGrowth:1.008,           // 아이템 레벨 1당 기본 능력치 배율
 oldGrowth:1.17,              // 2,000 스테이지 이전 저장 데이터의 배율. 능력치가 그대로이도록 레벨을 환산할 때만 쓴다
 enhance:[[0,1],[5,1.25],[10,1.6],[15,2.1],[20,2.8],[25,3.8],[30,5]], // 사이 단계는 직선 보간
 enhanceGold:{base:30,level:1.008,step:1.2,rarity:.5}, enhanceStone:{base:1,step:1.13},
 refineStone:4, refineGold:60, refineLock:2, refineMode:{all:1,one:.6,value:.5}, // 잠금 하나마다 비용 x2
 sell:12, sellLevel:1.008,
 bag:200, box:200,           // 가방(착용 장비는 세지 않는다)과 임시 보관함 칸 수
 refund:.7,                   // 분해할 때 강화에 쓴 강화석을 돌려주는 비율
 perfect:.01,                 // 옵션이 정확히 최대 수치로 나올 확률
 quality:[[.3,'하급','#8b8b8b'],[.6,'중급','#3f9a4c'],[.85,'상급','#2f7fd6'],[1,'최상급','#a24de0'],[1/0,'완벽','#e07a00']],
 cap:{criticalChance:100,dodgeChance:85,blockChance:75,reduction:90,cooldownReduction:50,lifeSteal:20,attackSpeed:5},
 heroScale:10, baseDefense:20, waveBarrier:5, // waveBarrier: 방패를 들면 몬스터 무리가 나올 때마다 생기는 보호막(최대 체력 %)
                // 장비 표의 단위(무기 100)에 맞춘 캐릭터와 몬스터 능력치 배율
 defenseK:260, defenseLevel:1.008, // 방어 피해 감소 = 방어력 / (방어력 + K x 배율^(스테이지-1))
 shieldBlock:8, blockReduction:50, // 방패를 들면 생기는 기본 방어 확률과 방어 시 피해 감소(%)
 offElement:.5,               // 무기 속성과 다른 속성 피해 옵션의 반영 비율
 levelBonus:.02, exp:{base:270,growth:1.007}, // 캐릭터 레벨 1당 공격력과 체력 +2%
 power:{unique:.05,legendary:.1,relic:.18,growth:.15}}; // 전투력 표시에서 고유 효과와 성장 옵션의 비중

/* 가방 확장: 한 번에 늘어나는 칸, 최대 횟수, 첫 가격, 살 때마다 곱하는 배율 */
const BAG_UP={size:20,max:15,gold:5000,raise:1.5};

/* 장비 등급 합성: 필요한 재료 수, 골드 비용, 성공률(0~1). 등급만 같으면 부위와 종류는 달라도 되고, 결과의 부위와 종류는 무작위다 */
const FUSION={autoFusionTrigger:'manualOnly',fusionRequiredCount:5,fusionGoldCost:0,fusionSuccessRate:1,equipmentFusionSameSlotRequired:false,equipmentFusionSameTemplateRequired:false,equipmentFusionSameRarityRequired:true};

/* 등급 확률표(%). 노멀, 매직, 레어, 유니크, 전설, 유물 순서이고 합계는 100이어야 한다 */
const GRADES={mob:[60,25,10,4,.9,.1],elite:[45,30,15,7,2.7,.3],mid:[30,30,23,12,4.5,.5],boss:[15,25,30,20,9,1],summon:[45,30,15,7,2.7,.3]};
/* 몬스터 종류. drop: 장비가 나올 확률(%), grade: 등급 확률표, hp/atk/gold/size: 일반 몬스터 대비 배율, level: 장비 레벨 가산 */
const KIND={normal:{n:'일반',drop:2,grade:'mob',hp:1,atk:1,gold:1,size:1,level:0,stones:0},
 strong:{n:'강화',drop:5,grade:'mob',hp:2,atk:1.3,gold:2,size:1.1,level:0,stones:.1,color:'#7fd8ff'},
 elite:{n:'정예',drop:15,grade:'elite',hp:4,atk:1.8,gold:4,size:1.22,level:1,stones:.3,color:'#d58bff'},
 mid:{n:'중간 보스',drop:50,grade:'mid',hp:10,atk:2.5,gold:10,size:.85,level:1,stones:3,color:'#ffc861'},
 boss:{n:'스테이지 보스',drop:100,grade:'boss',hp:20,atk:3.5,gold:20,size:1,level:2,stones:8,color:'#e8433f'},
 world:{n:'월드 최종 보스',drop:100,grade:'boss',hp:40,atk:5,gold:40,size:1.12,level:3,stones:40,color:'#e8433f'}};
const CHEST={chance:10,grade:'summon',stones:5};   // 스테이지를 깬 뒤 보물상자가 나올 확률(%)
const DUNGEON={keys:3,minutes:30,at:3,hp:1,atk:1,count:3,grade:'mid',stones:40}; // 열쇠 최대 수, 충전 시간(분), 해금 스테이지, 몬스터 배율, 보상
/* 골드 터치. 한 번에 baseTapGold x (1 + tapGoldGrowthPerStage)^최고 클리어 스테이지. maxTapsPerSecond는 일반 터치와 자동 클릭을 합친 횟수 상한이다.
   실제 시간으로만 세고(배속 무관), 장비 골드 옵션과 오프라인 보상에는 넣지 않는다 */
const GOLD_TAP={baseTapGold:1,tapGoldGrowthPerStage:.01,tapGoldGrowthMode:'compound',tapGoldStageReference:'highestClearedStage',autoTapPerSecond:10,autoTapIntervalMs:100,maxTapsPerSecond:10,holdToAutoTap:true,onlineOnly:true,includeInOfflineReward:false,affectedByGameSpeed:false};
/* 오프라인 골드 = 온라인에서 실제로 측정한 몬스터 사냥 골드 속도 x efficiency. startRate: 측정 전 기본값(게임 시간 1초에 일반 몬스터 몇 마리 몫). 배속은 받을 때 한 번만 곱한다 */
const OFFLINE={efficiency:.9,stageProgression:false,ultimateEnabled:false,ultimateChargeEnabled:false,startRate:.5,grade:'summon',minutes:30,max:16};  // 이 시간마다 장비 1개
/* 장비와 스킬 소환이 함께 쓰는 가격. step번 소환할 때마다 1회 가격이 raise만큼 오르고(장비와 스킬은 따로 센다),
   여러 번 뽑기 가격 = 지금 1회 가격 x many x (1-discount) */
const SUMMON={cost:100,many:10,discount:.2,step:10,raise:.03,grade:'summon'};
const SUMMON_COST=(n,count)=>{const one=Math.round(SUMMON.cost*(1+SUMMON.raise)**Math.floor(count/SUMMON.step));return n===1?one:Math.round(one*n*(1-SUMMON.discount))};

/* 속성. innate: 장비에 붙는 고정 수치 / weapon: 무기일 때 전투 효과 */
const ELEMENT={
 physical: {n:'물리',color:'#fff1dc',innate:['basicDamage',2]},
 fire:     {n:'화염',color:'#ff7a2a',innate:['fireDamage',2],status:['burn',18]},
 cold:     {n:'냉기',color:'#7fd8ff',innate:['coldDamage',2],status:['freeze',7],also:['slow',30]},
 lightning:{n:'번개',color:'#ffe95a',innate:['lightningDamage',2],status:['stun',6],chain:{chance:18,mult:.6,n:2}},
 poison:   {n:'독',  color:'#8be04a',innate:['poisonDamage',2],status:['poison',35]},
 holy:     {n:'신성',color:'#fff3a0',innate:['holyDamage',2],healOnHit:.5,undead:25},
 dark:     {n:'암흑',color:'#b070ff',innate:['darkDamage',2],stats:{lifeSteal:1.5},status:['curse',15]},
 wind:     {n:'바람',color:'#a8f0dc',innate:['attackSpeed',.8],stats:{attackSpeed:8,dodgeChance:4}},
 earth:    {n:'대지',color:'#d39a5a',innate:['defensePercent',2],stats:{defensePercent:12},chain:{chance:14,mult:.8,n:4}},
 chaos:    {n:'혼돈',color:'#ff5ab8',innate:['skillDamage',2],random:true}};
/* 같은 속성 장비를 모으면 붙는 세트 효과 [개수, 능력치] */
const SETS=[[3,{attackPercent:10,maxHpPercent:10}],[5,{skillDamage:25,basicDamage:25,damageReduction:5}],[7,{attackPercent:30,criticalDamage:50,rarityLuck:30}]];
/* 상태이상. dps: 초당 피해(공격력 배율), t: 지속시간, boss: 보스와 중간 보스에게 걸리는 시간 배율(행동불능은 25%) */
const STATUS={burn:{n:'화상',dps:.5,t:3,color:'#ff7a2a',el:'fire'},poison:{n:'중독',dps:.2,t:5,stack:5,color:'#8be04a',el:'poison'},bleed:{n:'출혈',dps:.6,t:3,color:'#e8433f',el:'physical'},
 freeze:{n:'빙결',t:1.2,boss:.25,color:'#7fd8ff'},stun:{n:'기절',t:1,boss:.25,color:'#ffe95a'},slow:{n:'둔화',t:3,color:'#7fd8ff',v:.5},curse:{n:'저주',t:4,color:'#b070ff',v:.2}};
const FOE={bossDef:1.5, // 보스의 방어력 배율. 몬스터의 피해 감소 = 방어력 / (방어력 + 주인공 공격력)
 undead:['skeleton'], el:{mage:'dark',spider:'poison',demon:'fire',golem:'cold',slime:'poison'}, inflict:{dark:'curse',poison:'poison',fire:'burn',cold:'slow',chaos:'curse',lightning:'slow'},
 inflictChance:20, inflictDps:.15, inflictTime:3};

/* 옵션 정의: [이름, 계열, 가중치, 매직~유물 범위(null = 미등장), 고정 수치면 기준 능력치]
   표에 없던 옵션은 R(최소,최대)가 같은 성장 원칙으로 등급별 범위를 만든다. from: 처음 등장하는 등급(1=매직) */
const R=(lo,hi,from=1)=>[1,1.7,3.2,4.8,8].map((m,i)=>i+1<from?null:[+(lo*m).toFixed(1),+(hi*[1,1.7,2.9,4.3,7][i]).toFixed(1)]);
const ELEM_R=[[3,7],[5,12],[10,20],[15,30],[25,45]];
const OPTION={
 attackFlat:['공격력(고정)','공격',100,R(4,8),100], attackPercent:['공격력','공격',90,[[2,5],[4,9],[7,15],[12,23],[18,35]]],
 attackSpeed:['공격속도','공격',70,[[1,3],[2,5],[4,8],[6,12],[10,18]]], criticalChance:['치명타 확률','공격',70,[[1,2],[2,4],[3,6],[5,9],[7,12]]],
 criticalDamage:['치명타 피해','공격',75,[[5,10],[8,18],[15,30],[25,45],[40,70]]], armorPenetration:['방어력 관통','공격',45,R(2,5)],
 normalDamage:['일반 몬스터 추가 피해','공격',80,R(4,8)], eliteDamage:['정예 몬스터 추가 피해','공격',70,R(4,8)], bossDamage:['보스 추가 피해','공격',65,[[3,7],[5,12],[10,20],[15,30],[25,50]]],
 skillDamage:['스킬 피해','공격',70,[[3,6],[5,12],[10,20],[15,30],[25,50]]], basicDamage:['기본 공격 피해','공격',80,R(3,6)],
 extraHitChance:['추가 공격 확률','공격',18,R(1,2,2)], areaRange:['광역 공격 범위','공격',50,R(3,6)], comboChance:['연속 공격 확률','공격',18,R(1,2,2)], executeDamage:['체력 30% 이하 적 추가 피해','공격',45,R(3,7)],
 defenseFlat:['방어력(고정)','방어',100,R(4,8),20], defensePercent:['방어력','방어',90,[[2,5],[4,9],[7,15],[12,23],[18,35]]],
 maxHpFlat:['최대 체력(고정)','방어',100,R(4,8),500], maxHpPercent:['최대 체력','방어',90,[[3,7],[5,12],[10,20],[15,30],[25,45]]],
 damageReduction:['받는 피해 감소','방어',45,[[1,2],[2,4],[3,6],[5,8],[7,12]]], blockChance:['방패 방어 확률','방어',60,R(1,3)], blockReduction:['방어 시 피해 감소','방어',55,R(1.5,3)],
 dodgeChance:['회피 확률','방어',50,[[1,2],[2,3],[3,5],[4,7],[6,10]]], damageReflect:['피해 반사','방어',50,R(3,6)], bossDamageReduction:['보스에게 받는 피해 감소','방어',50,R(1.5,3)],
 statusResistance:['상태이상 저항','방어',65,R(2,5)], barrierPower:['보호막 생성량','방어',50,R(3,7)],
 hpRegen:['초당 체력 재생(최대 체력 비례)','회복',70,R(.1,.2)], lifeSteal:['생명력 흡수','회복',15,[null,[.5,1],[1,2],[2,3],[3,5]]], killHeal:['처치 시 체력 회복','회복',55,R(.3,.6)],
 healingPower:['회복 효과','회복',60,R(3,6)], blockHeal:['방어 성공 시 체력 회복','회복',40,R(.3,.6)],
 fireDamage:['화염 피해','속성',30,ELEM_R], coldDamage:['냉기 피해','속성',30,ELEM_R], lightningDamage:['번개 피해','속성',30,ELEM_R],
 poisonDamage:['독 피해','속성',30,ELEM_R], holyDamage:['신성 피해','속성',30,ELEM_R], darkDamage:['암흑 피해','속성',30,ELEM_R],
 burnChance:['화상 확률','속성',25,R(1,2)], freezeChance:['빙결 확률','속성',14,R(.6,1.2,2)], stunChance:['기절 확률','속성',14,R(.6,1.2,2)], poisonChance:['중독 확률','속성',25,R(1,2)], bleedChance:['출혈 확률','속성',30,R(1,2)],
 elementResistance:['속성 저항력','속성',65,R(2,5)],
 goldGain:['골드 획득량','성장',65,[[5,10],[8,18],[15,30],[25,45],[40,70]]], expGain:['경험치 획득량','성장',65,[[3,7],[5,12],[10,20],[15,30],[25,45]]], dropRate:['아이템 드롭률','성장',25,[null,[1,3],[2,5],[4,8],[6,12]]],
 materialGain:['강화 재료 획득량','성장',50,R(4,8)], offlineReward:['오프라인 보상','성장',50,R(4,8)], moveSpeed:['이동속도','성장',60,R(2,4)],
 cooldownReduction:['스킬 재사용 대기시간 감소','성장',40,[[1,2],[2,4],[3,6],[5,9],[7,12]]]};

/* 부위별로 붙을 수 있는 옵션. 명령서의 부위 목록에 없던 옵션(기본 공격 피해, 처형, 상태이상 확률 등)은 성격이 맞는 부위에 넣었다 */
const ELEM_DMG=['fireDamage','coldDamage','lightningDamage','poisonDamage','holyDamage','darkDamage'];
const POOL={
 weapon:['attackFlat','attackPercent','attackSpeed','criticalChance','criticalDamage','armorPenetration','bossDamage','normalDamage','eliteDamage',...ELEM_DMG,'lifeSteal','extraHitChance','bleedChance','burnChance','freezeChance','stunChance','poisonChance','areaRange','skillDamage','executeDamage'],
 helmet:['defenseFlat','defensePercent','maxHpFlat','maxHpPercent','criticalChance','statusResistance','cooldownReduction','expGain','elementResistance','hpRegen'],
 shield:['defenseFlat','defensePercent','blockChance','blockReduction','damageReflect','damageReduction','barrierPower','blockHeal','bossDamageReduction'],
 armor:['maxHpFlat','maxHpPercent','defenseFlat','defensePercent','damageReduction','hpRegen','dodgeChance','statusResistance','healingPower','elementResistance','barrierPower','killHeal'],
 ring1:['attackFlat','attackPercent','attackSpeed','criticalChance','criticalDamage',...ELEM_DMG,'lifeSteal','armorPenetration','extraHitChance','comboChance','basicDamage'],
 ring2:['maxHpFlat','maxHpPercent','defenseFlat','defensePercent','dodgeChance','hpRegen','goldGain','expGain','dropRate','moveSpeed','materialGain'],
 necklace:['attackFlat','attackPercent','skillDamage','cooldownReduction','bossDamage',...ELEM_DMG,'expGain','goldGain','offlineReward','dropRate']};

/* 고유 효과의 발동 조건 */
const TRIGGER={attack:'기본 공격 적중 시',crit:'치명타 적중 시',skill:'스킬 사용 시',kill:'적 처치 시',block:'방패 방어 시',dodge:'회피 시',hurt:'피격 시',low:'체력 35% 이하로 피격 시',tick:'전투 중 자동으로',fatal:'치명적인 피해를 받을 때'};
/* 아이템: [그림 번호, 이름, 영문 이름, 속성, 고유 효과]. 부위마다 노멀, 매직, 레어, 유니크, 전설, 유물 순서로 5종씩.
   고유 효과: [id, 이름, 조건, 확률%, 재사용(초), 내용]
   내용: dmg 공격력 배율 / n 최대 대상 / el 속성 / st 상태이상 / buff 능력치, t 지속시간 / heal, barrier 최대 체력% / inv 무적(초) / nul 피해 무효 횟수 / cut 스킬 대기시간 감소(초) / reset 초기화 / recast 스킬 재시전 배율 / revive 부활 체력% */
const ITEMS={
weapon:[
[0,'낡은 철검','Worn Iron Sword','physical'],[6,'벌목꾼의 넓은검','Broad Cleaver','earth'],[4,'사막 곡도','Desert Scimitar','wind'],[5,'수련생의 도','Trainee Katana','lightning'],[7,'구멍 난 대검','Hollow Greatblade','dark'],
[1,'홍옥 장검','Ruby Longsword','fire'],[2,'서리 물결검','Frostwave Blade','cold'],[3,'까마귀 발톱','Raven Talon','dark'],[8,'가시 파쇄검','Thorn Breaker','earth'],[18,'톱날 야도','Sawtooth Nightblade','physical'],
[9,'왕실 청옥검','Royal Sapphire','holy'],[13,'독사의 송곳니','Viper Fang','poison'],[17,'해골 장군검','Skull General','dark'],[21,'세계수 가지','World Tree Branch','earth'],[20,'룬 석검','Rune Stoneblade','lightning'],
[10,'빙정 수호검','Ice Crystal Guardian','cold',['frostBurst','빙결 폭발','attack',12,4,{dmg:1.8,n:3,el:'cold',st:'freeze'}]],
[11,'화염 군주검','Flame Lord','fire',['flameSlash','화염 참격','attack',18,3,{dmg:2.2,n:3,el:'fire',st:'burn'}]],
[12,'보랏빛 망령검','Violet Wraith','dark',['wraithCurse','망령의 저주','attack',15,5,{dmg:1.5,n:5,el:'dark',st:'curse'}]],
[16,'피의 맹세','Blood Oath','physical',['bloodFrenzy','피의 광란','kill',30,8,{buff:{attackSpeed:25},t:6}]],
[25,'해일의 검','Tidal Edge','wind',['tidalWave','밀려오는 해일','skill',40,8,{dmg:3,n:6,el:'cold',st:'slow'}]],
[14,'태양왕의 성검','Sun King Excalibur','holy',['sunJudgment','태양의 심판','crit',25,5,{dmg:4,n:4,el:'holy',heal:4}]],
[22,'영겁의 빙하','Eternal Glacier','cold',['absoluteZero','절대 영도','skill',35,12,{dmg:3.5,n:8,el:'cold',st:'freeze'}]],
[19,'폭풍의 심판검','Storm Judgment','lightning',['chainLightning','연쇄 번개','attack',15,3,{dmg:2.5,n:5,el:'lightning'}]],
[23,'용암 심장검','Magma Heart','fire',['lavaBurst','용암 분출','attack',12,4,{dmg:3.5,n:3,el:'fire',st:'burn'}]],
[26,'질풍의 노래','Song of the Gale','wind',['galeRush','질풍 연격','attack',14,9,{dmg:1.5,n:2,el:'wind',buff:{attackSpeed:35,dodgeChance:10},t:5}]],
[15,'천상의 날개검','Celestial Wing','holy',['heavenDance','천상의 검무','attack',12,6,{dmg:6,n:8,el:'holy',heal:6}]],
[24,'심연 포식자','Abyss Devourer','dark',['abyssFeast','심연의 포식','kill',35,8,{dmg:5,n:8,el:'dark',st:'curse',heal:8}]],
[27,'월식의 낫검','Eclipse Reaper','cold',['eclipse','월식','crit',20,10,{dmg:7,n:8,el:'dark',buff:{criticalDamage:50},t:6}]],
[28,'은하 절단자','Galaxy Cleaver','chaos',['dimensionSlash','차원 검기 폭발','attack',10,6,{dmg:9,n:8,el:'chaos'}]],
[28,'차원의 종언','Dimension End','lightning',['finalStrike','종언의 일격','skill',40,12,{dmg:12,n:3,el:'lightning',st:'stun'}],200]],
helmet:[
[0,'붉은 깃 투구','Red Plume Helm','physical'],[1,'십자 철투구','Cross Barrel Helm','holy'],[12,'가시 창살 투구','Spiked Grate Helm','earth'],[6,'바이킹 뿔투구','Viking Horns','cold'],[8,'순례자의 두건','Pilgrim Hood','wind'],
[7,'십자군 투구','Crusader Helm','holy'],[13,'붉은 볏 투구','Spartan Crest','fire'],[16,'월계 투구','Laurel Helm','wind'],[22,'그림자 두건','Shadow Hood','dark'],[5,'붉은 눈 가시투구','Crimson Spike Helm','physical'],
[3,'황금 뿔관 투구','Golden Antler Crown','holy'],[14,'비룡 투구','Wyvern Helm','fire'],[15,'숲지기 사슴투구','Forest Stag Helm','earth'],[23,'주술사의 해골','Shaman Skull','poison'],[4,'흰 날개 투구','White Wing Helm','lightning'],
[2,'청옥 날개투구','Sapphire Wing Helm','lightning',['battleFocus','전투 집중','crit',20,8,{buff:{criticalChance:12},t:5}]],
[9,'제왕의 관','Emperor Crown','holy',['kingCommand','왕의 호령','kill',25,10,{buff:{attackPercent:15},t:6}]],
[10,'사자왕 투구','Lion King Helm','physical',['lionRoar','사자의 포효','hurt',15,9,{dmg:1.8,n:6,st:'stun'}]],
[11,'서리 기사 투구','Frost Knight Helm','cold',['frostVisor','서리 시선','tick',100,7,{dmg:1.5,n:3,el:'cold',st:'slow'}]],
[18,'무사의 투구','Samurai Kabuto','fire',['bushido','무사도','skill',40,9,{buff:{basicDamage:35},t:6}]],
[19,'광전사의 뿔','Berserker Horns','dark',['berserk','광전사 각성','low',100,20,{buff:{attackPercent:50,attackSpeed:30},t:8}]],
[17,'빙하 왕관','Glacier Crown','cold',['frozenMind','얼어붙은 정신','skill',35,10,{cut:2,barrier:8}]],
[27,'해신의 관','Sea God Crown','lightning',['tideCall','파도 부름','tick',100,8,{dmg:3.2,n:6,el:'cold',st:'slow'}]],
[28,'고목의 왕관','Elderwood Crown','earth',['ancientBlessing','고목의 축복','hurt',18,12,{heal:12,buff:{defensePercent:30},t:6}]],
[20,'자수정 날개투구','Amethyst Wing Helm','chaos',['mindStorm','정신 폭풍','crit',18,8,{dmg:4,n:5,el:'chaos'}]],
[21,'천사의 후광','Angel Halo','holy',['timeAccel','시간 가속','skill',35,15,{buff:{attackSpeed:60,cooldownReduction:25},t:6}]],
[24,'고룡의 투구','Elder Dragon Helm','cold',['dragonBreath','고룡의 숨결','tick',100,9,{dmg:8,n:8,el:'cold',st:'freeze'}]],
[26,'불사조의 볏','Phoenix Crest','fire',['phoenixGaze','불사조의 불길','crit',15,8,{dmg:7,n:6,el:'fire',st:'burn',heal:5}]],
[29,'달의 예언자','Moon Oracle','dark',['foresight','예지','dodge',50,8,{nul:2,buff:{criticalChance:30},t:5}]],
[30,'마왕의 뿔관','Demon King Crown','chaos',['demonKing','마왕 강림','low',100,30,{inv:2,buff:{attackPercent:100},t:8}]]],
shield:[
[5,'나무 원형방패','Wooden Buckler','earth'],[0,'별무늬 방패','Star Shield','physical'],[7,'징 박힌 방패','Studded Shield','lightning'],[17,'숲의 방패','Grove Shield','wind'],[33,'청동 십자방패','Bronze Cross Shield','holy'],
[1,'사자 문장방패','Lion Crest Shield','physical'],[2,'붉은 십자방패','Crimson Cross Shield','fire'],[31,'은빛 날방패','Silver Edge Shield','wind'],[32,'황금 창방패','Golden Lance Shield','holy'],[35,'청강 방패','Blue Steel Shield','cold'],
[30,'자수정 방패','Amethyst Shield','dark'],[14,'황소뿔 방패','Bullhorn Shield','earth'],[23,'은사 방패','Silver Serpent Shield','poison'],[11,'덩굴 방패','Vine Shield','wind'],[18,'눈꽃 방패','Snowflake Shield','cold'],
[6,'태양석 방패','Sunstone Shield','fire',['sunFlare','태양 섬광','block',40,5,{dmg:2,n:5,el:'fire',st:'burn'}]],
[13,'성기사의 방패','Paladin Shield','holy',['holyGuard','성스러운 수호','block',35,6,{heal:5}]],
[12,'초승달 방패','Crescent Shield','dark',['moonMirror','달의 거울','hurt',20,7,{buff:{damageReflect:40},t:5}]],
[24,'은룡 방패','Silver Dragon Shield','cold',['dragonScale','용비늘','block',30,9,{buff:{defensePercent:35},t:6}]],
[25,'창공의 방패','Sky Shield','wind',['skyStep','창공의 걸음','block',30,8,{buff:{dodgeChance:15},t:5}]],
[8,'빙벽 방패','Ice Wall Shield','cold',['iceBarrier','자동 빙벽','tick',100,12,{barrier:18}]],
[9,'용암석 방패','Lavastone Shield','fire',['moltenCounter','용암 반격','block',45,4,{dmg:4,n:4,el:'fire',st:'burn'}]],
[20,'박쥐날개 방패','Batwing Shield','dark',['nightVeil','밤의 장막','low',100,18,{barrier:25,buff:{lifeSteal:8},t:6}]],
[16,'고대 기계방패','Ancient Machine Shield','lightning',['overload','과부하 방전','hurt',25,6,{dmg:3.5,n:6,el:'lightning',st:'stun'}]],
[28,'수정 군집방패','Crystal Cluster Shield','chaos',['crystalSkin','수정 피부','block',30,10,{nul:1,barrier:8}]],
[3,'천익 방패','Seraph Wing Shield','holy',['divineShield','신의 방패','low',100,25,{inv:3,heal:15}]],
[4,'사신의 방패','Reaper Shield','dark',['deathMirror','죽음의 거울','block',50,6,{dmg:8,n:6,el:'dark',st:'curse'}]],
[10,'성운 날개방패','Nebula Wing Shield','lightning',['nebulaField','성운 역장','tick',100,14,{barrier:35,cut:2}]],
[27,'지옥불 방패','Hellfire Shield','poison',['plagueWall','역병의 벽','hurt',30,7,{dmg:6,n:8,el:'poison',st:'poison'}]],
[19,'불사조 방패','Phoenix Shield','fire',['phoenixGuard','불사조 수호','block',40,12,{inv:1.5,dmg:6,n:8,el:'fire',st:'burn'}]]],
armor:[
[7,'가죽 갑옷','Leather Armor','physical'],[0,'철판 갑옷','Iron Plate','earth'],[17,'가시 철갑','Spiked Iron Mail','lightning'],[4,'털가죽 갑옷','Fur Armor','cold'],[25,'톱니 가죽갑옷','Gear Leather Armor','fire'],
[1,'푸른 별 갑옷','Blue Star Armor','lightning'],[6,'숲지기 갑옷','Ranger Armor','wind'],[12,'송곳니 갑옷','Fang Armor','physical'],[13,'은빛 기사갑옷','Silver Knight Armor','cold'],[28,'새잎 갑옷','Verdant Armor','poison'],
[2,'흑적 망토갑옷','Black Crimson Armor','dark'],[8,'사자 문장갑옷','Lion Crest Armor','holy'],[16,'홍기사 갑옷','Red Knight Armor','fire'],[24,'왕립 근위갑옷','Royal Guard Armor','lightning'],[22,'흑금 갑옷','Black Gold Armor','earth'],
[5,'성기사 갑옷','Paladin Armor','holy',['selfRepair','자동 회복','tick',100,8,{heal:6}]],
[10,'백금 십자갑옷','Platinum Cross Armor','lightning',['platinumOath','백금의 서약','hurt',15,10,{buff:{damageReduction:12},t:5}]],
[19,'자수정 암흑갑옷','Amethyst Dark Armor','dark',['darkPact','어둠의 계약','kill',30,6,{heal:5,buff:{lifeSteal:4},t:5}]],
[21,'설원 군주갑옷','Snowfield Lord Armor','cold',['snowstorm','눈보라 갑옷','hurt',18,8,{dmg:1.8,n:6,el:'cold',st:'slow'}]],
[9,'흑룡 갑옷','Black Dragon Armor','fire',['dragonBlood','용의 피','low',100,15,{heal:15}]],
[11,'빙정 갑옷','Ice Crystal Armor','cold',['lastStand','치명적 피해 방어','fatal',100,45,{revive:1,barrier:30}]],
[27,'용암 핵 갑옷','Magma Core Armor','fire',['coreEruption','핵 폭발','hurt',20,7,{dmg:4.5,n:6,el:'fire',st:'burn'}]],
[15,'녹각 수호갑옷','Green Antler Armor','earth',['natureShell','자연의 껍질','tick',100,12,{barrier:20,heal:5}]],
[14,'달의 갑옷','Lunar Armor','dark',['moonPhase','달의 위상','hurt',15,12,{nul:2}]],
[20,'주작 갑옷','Vermilion Bird Armor','wind',['vermilionWing','주작의 날개','low',100,20,{heal:20,buff:{dodgeChance:20,attackSpeed:20},t:6}]],
[3,'천상의 갑옷','Celestial Armor','holy',['resurrection','전투 중 부활','fatal',100,60,{revive:60,inv:2}]],
[18,'대천사의 갑옷','Archangel Armor','lightning',['archangel','대천사의 강림','tick',100,15,{heal:20,dmg:6,n:8,el:'holy'}]],
[23,'마신의 갑옷','Demon God Armor','chaos',['demonRage','마신의 분노','hurt',20,14,{buff:{attackPercent:60,damageReduction:20},t:7}]],
[26,'불멸의 황금갑옷','Immortal Gold Armor','earth',['immortalGold','황금 불괴','low',100,28,{inv:3.5,barrier:30}]],
[29,'사신의 수의','Reaper Shroud','dark',['soulHarvest','영혼 수확','kill',40,8,{dmg:5,n:8,el:'dark',heal:10,barrier:10}]]],
ring1:[
[17,'가시 반지','Spike Ring','physical'],[0,'붉은 보석반지','Red Gem Ring','fire'],[25,'물결 반지','Twist Ring','cold'],[1,'푸른 보석반지','Blue Gem Ring','lightning'],[12,'사자 반지','Lion Ring','holy'],
[3,'어둠 자수정반지','Dark Amethyst Ring','dark'],[7,'별빛 금반지','Starlight Gold Ring','holy'],[13,'늑대 반지','Wolf Ring','physical'],[15,'뱀 반지','Snake Ring','poison'],[10,'덩굴 반지','Vine Ring','wind'],
[11,'자수정 가시반지','Amethyst Thorn Ring','dark'],[9,'불꽃 반지','Flame Ring','fire'],[23,'번개 반지','Lightning Ring','lightning'],[8,'눈꽃 반지','Snowflake Ring','cold'],[16,'해골 반지','Skull Ring','poison'],
[5,'태양 반지','Sun Ring','fire',['vampiricSun','흡혈 강화','crit',25,8,{buff:{lifeSteal:6},t:5}]],
[20,'왕관 반지','Crown Ring','holy',['royalStrike','왕의 일격','attack',12,4,{dmg:2.5,n:1,el:'holy'}]],
[21,'흑왕관 반지','Black Crown Ring','dark',['darkEdge','암흑 칼날','crit',20,5,{dmg:2,n:3,el:'dark'}]],
[22,'파도 반지','Wave Ring','cold',['rapidTide','빠른 물살','attack',12,8,{buff:{attackSpeed:20},t:5}]],
[18,'성십자 반지','Holy Cross Ring','lightning',['crossSpark','십자 섬광','skill',35,6,{dmg:2.2,n:4,el:'lightning'}]],
[14,'황금룡 반지','Golden Dragon Ring','physical',['critCombo','연속 치명타','crit',25,9,{buff:{criticalChance:30},t:4}]],
[28,'빙관 반지','Ice Crown Ring','cold',['iceShard','얼음 파편','attack',15,4,{dmg:3,n:4,el:'cold',st:'slow'}]],
[29,'용암 반지','Lava Ring','fire',['emberRain','불씨 비','kill',35,5,{dmg:3.5,n:6,el:'fire',st:'burn'}]],
[6,'초승달 반지','Crescent Ring','dark',['nightHunt','밤 사냥','crit',22,9,{buff:{criticalDamage:60},t:6}]],
[27,'월광 반지','Moonlight Ring','wind',['moonDance','월광 난무','attack',12,6,{dmg:1.2,n:8,el:'wind',buff:{attackSpeed:20},t:5}]],
[19,'천익 반지','Angel Wing Ring','holy',['swordAura','추가 검기','attack',20,3,{dmg:5,n:4,el:'holy'}]],
[4,'푸른 날개반지','Azure Wing Ring','wind',['stormBlade','폭풍 칼날','crit',25,5,{dmg:6,n:6,el:'wind'}]],
[24,'세계수 반지','World Tree Ring','earth',['worldRoot','세계수의 뿌리','skill',45,8,{dmg:7,n:8,el:'earth',st:'stun'}]],
[26,'심장 반지','Heart Ring','fire',['heartBeat','폭주하는 심장','low',100,18,{buff:{attackSpeed:80,lifeSteal:10},t:7}]],
[2,'승리의 반지','Victory Ring','chaos',['victory','승리의 함성','kill',30,12,{buff:{attackPercent:50,criticalDamage:50},t:7}]]],
ring2:[
[25,'서약의 반지','Oath Ring','holy'],[0,'초록 보석반지','Jade Gem Ring','poison'],[17,'강철 반지','Steel Ring','earth'],[7,'여행자의 반지','Traveler Ring','wind'],[1,'노을 보석반지','Sunset Gem Ring','fire'],
[10,'생명 덩굴반지','Living Vine Ring','earth'],[15,'비늘 반지','Scale Ring','cold'],[12,'용맹의 반지','Valor Ring','physical'],[3,'안개 반지','Mist Ring','wind'],[13,'들개 반지','Hound Ring','dark'],
[8,'서리꽃 반지','Frost Bloom Ring','cold'],[16,'망자의 반지','Deadman Ring','dark'],[11,'수호 가시반지','Guardian Thorn Ring','earth'],[23,'질주의 반지','Dash Ring','lightning'],[9,'온기의 반지','Warmth Ring','fire'],
[21,'그림자왕의 반지','Shadow King Ring','dark',['evasion','회피 강화','hurt',18,8,{buff:{dodgeChance:18},t:5}]],
[5,'여명의 반지','Dawn Ring','holy',['dawnHeal','여명의 치유','kill',25,5,{heal:4}]],
[22,'심해의 반지','Deep Sea Ring','cold',['deepPressure','심해의 압력','dodge',40,6,{dmg:2,n:5,el:'cold',st:'slow'}]],
[20,'재물의 왕관반지','Wealth Crown Ring','physical',['goldRush','황금 열풍','kill',20,12,{buff:{goldGain:60},t:8}]],
[18,'수호자의 반지','Guardian Ring','earth',['stoneSkin','바위 피부','hurt',18,9,{buff:{defensePercent:40},t:5}]],
[28,'빙궁의 반지','Ice Palace Ring','cold',['autoShield','자동 보호막','tick',100,11,{barrier:16}]],
[14,'수룡 반지','Water Dragon Ring','wind',['dragonVeil','용의 장막','dodge',50,9,{barrier:12,buff:{attackPercent:20},t:5}]],
[6,'별밤 반지','Starry Night Ring','dark',['starWish','별의 소원','kill',25,12,{heal:8,buff:{goldGain:80,expGain:80},t:8}]],
[29,'대지핵 반지','Earth Core Ring','earth',['coreQuake','대지핵 진동','hurt',22,6,{dmg:3.5,n:6,el:'earth',st:'stun'}]],
[27,'환영의 반지','Phantom Ring','chaos',['phantomStep','환영 걸음','low',100,16,{nul:3}]],
[19,'영원의 날개반지','Eternal Wing Ring','holy',['damageVoid','피해 무효화','hurt',20,10,{nul:3,heal:6}]],
[4,'천공의 반지','Heavenly Ring','lightning',['heavenGrace','천공의 은총','tick',100,16,{barrier:30,heal:15}]],
[24,'생명나무 반지','Tree of Life Ring','earth',['lifeBloom','생명의 개화','low',100,24,{heal:50}]],
[26,'불멸의 심장','Immortal Heart','fire',['undyingHeart','꺼지지 않는 심장','fatal',100,75,{revive:35,buff:{attackPercent:60},t:8}]],
[2,'요정왕의 반지','Fairy King Ring','wind',['fairyLuck','요정의 행운','kill',30,14,{buff:{goldGain:150,dropRate:50,rarityLuck:30},t:10}]]],
necklace:[
[1,'별 방패 목걸이','Star Shield Necklace','physical'],[6,'새잎 목걸이','Young Leaf Necklace','poison'],[20,'뱃사람의 닻','Sailor Anchor','wind'],[29,'톱니 목걸이','Cog Necklace','lightning'],[23,'물방울 목걸이','Droplet Necklace','cold'],
[21,'네잎클로버','Four-leaf Clover','earth'],[5,'세잎 부적','Three-leaf Charm','wind'],[3,'홍옥 가시목걸이','Ruby Thorn Necklace','fire'],[19,'붉은 십자목걸이','Red Cross Necklace','holy'],[26,'길잡이 나침반','Guiding Compass','lightning'],
[22,'장미 목걸이','Rose Necklace','fire'],[24,'비취 결정목걸이','Emerald Crystal Necklace','poison'],[14,'뿔 해골목걸이','Horned Skull Necklace','dark'],[31,'설산 목걸이','Snow Peak Necklace','cold'],[28,'마도서 목걸이','Spellbook Necklace','chaos'],
[2,'황금사자 목걸이','Golden Lion Necklace','holy',['skillBoost','스킬 강화','kill',30,9,{buff:{skillDamage:35},t:6}]],
[9,'눈꽃 목걸이','Snowflake Necklace','cold',['frostNova','서리 고리','skill',35,7,{dmg:2.2,n:6,el:'cold',st:'slow'}]],
[8,'불꽃 목걸이','Flame Necklace','fire',['fireNova','불꽃 고리','skill',35,7,{dmg:2.5,n:6,el:'fire',st:'burn'}]],
[10,'천둥 목걸이','Thunder Necklace','lightning',['quickCast','빠른 시전','crit',20,8,{cut:1.5}]],
[27,'심판의 저울','Scales of Judgment','dark',['balance','균형','hurt',18,9,{buff:{skillDamage:20,damageReduction:8},t:6}]],
[4,'바다왕의 목걸이','Sea King Necklace','cold',['doubleCast','스킬 연속 발동','skill',30,8,{recast:.8}]],
[12,'태양의 목걸이','Solar Necklace','fire',['solarBeam','태양 광선','tick',100,8,{dmg:4.5,n:5,el:'fire',st:'burn'}]],
[11,'달과 별 목걸이','Moon and Star Necklace','dark',['starfall','별똥별','crit',18,6,{dmg:4,n:6,el:'dark'}]],
[16,'흡혈귀의 목걸이','Vampire Necklace','physical',['bloodMagic','피의 마법','skill',50,8,{heal:10,buff:{lifeSteal:6},t:5}]],
[33,'달늑대 목걸이','Moon Wolf Necklace','wind',['wolfPack','늑대 무리','kill',30,9,{dmg:3,n:5,el:'physical',st:'bleed',buff:{attackSpeed:25},t:5}]],
[0,'천상의 별','Celestial Star','holy',['cooldownReset','쿨타임 초기화','skill',18,15,{reset:1}]],
[25,'시간의 모래시계','Hourglass of Time','lightning',['timeStop','시간 정지','skill',30,16,{dmg:3,n:8,st:'freeze',cut:3}]],
[30,'행성의 목걸이','Planet Necklace','dark',['gravityWell','중력 붕괴','skill',40,9,{dmg:8,n:8,el:'dark',st:'curse'}]],
[34,'불사조 목걸이','Phoenix Necklace','fire',['phoenixFlare','불사조의 화염','skill',40,9,{dmg:7,n:8,el:'fire',st:'burn',heal:8}]],
[13,'우로보로스','Ouroboros','chaos',['endlessCycle','끝없는 순환','skill',35,12,{recast:1.5,buff:{skillDamage:50},t:6}]]]};
/* 얼굴이 가려지는 투구: 눈을 덧그리지 않는다 */
const CLOSED_HELMET=[1,7,12];
