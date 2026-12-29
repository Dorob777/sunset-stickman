/* 던전 중앙 설정. 던전 4종 x 난이도 3종 x 1,000 = 12,000개 스테이지를 이 표와 공식으로 그때그때 계산한다.
   통합 스테이지 G = 난이도 번호 x 1000 + 스테이지(1~3000) */
const DUN={dungeonTypes:4,difficultyTypes:3,stagesPerDifficulty:1000,maxStagePerDungeon:3000,totalDungeonStages:12000,dailyAttemptsPerDungeon:5,totalDailyDungeonAttempts:20,shareAttemptsAcrossDifficulties:true,
 resetTimezone:'Asia/Seoul',resetUtcOffset:9,resetHour:0,consumeAttemptOnSuccess:true,consumeAttemptOnFailure:false,consumeAttemptOnSweep:true,sweepHighestClearedStage:true,dungeonEntryGoldCost:0,
 goldDungeonBaseReward:1000,goldDungeonRewardGrowth:.005,goldDifficultyRewardMultipliers:[1,2,4],equipmentRewardCounts:[3,5,7],heroDungeonBaseShardReward:5,heroShardIncreaseInterval:10,heroShardIncreaseAmount:1,
 dungeonHPGrowth:.008,dungeonATKGrowth:.006,dungeonDEFGrowth:.004,difficultyHPMultipliers:[1,1.5,2.5],difficultyATKMultipliers:[1,1.25,1.6],difficultyDEFMultipliers:[1,1.2,1.5],
 goldDungeonTimeLimit:90,equipmentDungeonTimeLimit:60,heroDungeonTimeLimit:60,petDungeonTimeLimit:60,petDungeonRewardCounts:[3,5,7],dungeonOfflineEnabled:false,
 // 장비와 펫의 등급 확률(%): [난이도][250 스테이지마다] 노멀~유물
 equipmentRates:[[[45,30,15,7,2.7,.3],[35,30,20,10,4,1],[25,30,25,12,6,2],[15,25,30,18,9,3]],[[10,20,30,25,11,4],[5,15,30,30,15,5],[0,10,25,35,22,8],[0,5,20,35,28,12]],[[0,0,15,30,35,20],[0,0,10,25,40,25],[0,0,5,20,40,35],[0,0,0,10,40,50]]],
 equipmentMaxLevel:2000,      // 장비 레벨: 통합 1~3000을 일반 스테이지의 장비 레벨 1~2000에 고르게 맞춘다. 방어력 계산의 기준 스테이지도 같다
 heroPassiveSteps:[[0],[1,2,3],[4,5]], // 영웅 보스의 초월 패시브: 난이도 안의 스테이지를 이 개수로 나눠 차례로 연다(0 = 기본 패시브만)
 offlineResets:7,             // 인터넷으로 시간을 확인하지 못한 채 기기 날짜만으로 초기화할 수 있는 횟수
 claimHistory:20};            // 저장해 두는 보상 기록 수
const DUN_DIFF=[{id:'normal',n:'Normal',c:'#3984ef',ko:''},{id:'nightmare',n:'Nightmare',c:'#a24de0',ko:'저주받은 '},{id:'hell',n:'Hell',c:'#e33b49',ko:'지옥의 '}];
/* 보스의 싸우는 방식. every 초마다 특수 공격(공격력 x mult), cut 받는 피해 감소 %, shield 시작할 때 보호막(최대 체력 %), again 체력이 이 아래로 내려가면 보호막을 한 번 더, res 상태이상 저항 %, inflict 상태이상 확률 배율 */
const DUN_BOSS=[{every:0,mult:0,cut:0,shield:0,again:0,res:0,inflict:1},{every:10,mult:1.5,cut:8,shield:8,again:0,res:20,inflict:2},{every:8,mult:2,cut:15,shield:15,again:.5,res:50,inflict:2.5}];
/* base: 이 던전 몬스터의 체력, 공격력, 방어력 배율(1스테이지 몬스터 기준). world: 하늘과 땅 색, 몬스터 색, 속성, 날리는 것, 음악(stage-data.js의 W_와 같은 뜻) */
const DUNGEONS={
 gold:{n:'황금 광산',en:'Gold Dungeon',time:'goldDungeonTimeLimit',base:[.5,.75,1],waves:[[30,{normal:1}],[40,{normal:.5,strong:.5}],[50,{strong:.6,elite:.4}]],
  mobs:[['slime','황금 슬라임'],['goblin','광산 고블린'],['bat','광산 박쥐']],boss:[['golem','황금 골렘']],
  world:[W_('황금 광산','7a4a24 e8b45a 6a4630 4a3224 5a3e2a','#ffc21e',null,'beam',['dust','#ffe89a'],[196,DOR,104,'square']),W_('저주받은 광산','1e1236 6a3a9a 3c2858 2a1c44 2c1e40','#a24de0','dark','beam',['wisp','#c88aff'],[185,MIN,96,'square']),W_('지옥의 광산','260a0c a8321c 4a1e1c 34100f 3a1512','#ff6a1c','fire','spike',['ember','#ffb03c'],[165,DARK,124,'sawtooth'])]},
 equipment:{n:'장비의 거리',en:'Equipment Dungeon',time:'equipmentDungeonTimeLimit',base:[.62,.6,1],
  // hero: 이 영웅의 몸에 weapon, armor 장비 그림을 입힌 모습. st: 특수 공격이 거는 상태이상
  boss:[{n:'무장 기사',hero:'human_M',weapon:'WPN_RAR_001',armor:'ARM_RAR_001',sp:'방패 돌격',st:'stun',d:[0]},{n:'강철 골렘',mob:'golem',sp:'강철 내려찍기',st:'slow',d:[0]},{n:'마법 장비 수호자',hero:'angel_F',weapon:'WPN_UNI_003',armor:'ARM_UNI_002',sp:'마력 폭발',st:'curse',d:[0,1]},
   {n:'타락한 기사',hero:'undead_M',weapon:'WPN_LEG_002',armor:'ARM_LEG_001',sp:'망자의 일격',st:'curse',d:[1,2]},{n:'저주받은 무기 수호자',hero:'darkelf_M',weapon:'WPN_LEG_004',armor:'ARM_UNI_004',sp:'저주받은 칼날',st:'bleed',d:[1,2]},{n:'지옥의 대장장이',hero:'demon_M',weapon:'WPN_REL_001',armor:'ARM_LEG_003',sp:'용암 망치',st:'burn',d:[2]}],
  world:[W_('장비의 거리','5aa8d8 ffe6b4 b09a80 7a6a5c 8a7660',null,null,'pillar',['leaf','#ffe0a0'],[262,MAJ,100,'triangle']),W_('저주받은 상점가','1c1440 7a4aa8 4e4468 382e50 3a3052','#a24de0','dark','pillar',['wisp','#c890ff'],[208,MIN,92,'triangle']),W_('불타는 상점가','28080c c83c1c 5a2c2a 3c1a1a 40201e','#e8431c','fire','pillar',['ember','#ff9a3c'],[156,DARK,120,'sawtooth'])]},
 hero:{n:'영웅의 선술집',en:'Hero Dungeon',time:'heroDungeonTimeLimit',base:[.62,.6,1],boss:[],
  world:[W_('영웅의 선술집','6a4226 a8703c 8a5a34 5e3a22 6e4628',null,null,'pillar',['dust','#ffe0a0'],[294,DOR,116,'triangle']),W_('악몽의 선술집','241a40 54387a 44305c 30223f 33254a','#a24de0','dark','pillar',['wisp','#c088ff'],[220,MIN,84,'sine']),W_('지옥의 영웅 길드','2e0c0e 7a241a 5a2420 3c1615 441a17','#e8431c','fire','pillar',['ember','#ff8a3c'],[147,DARK,126,'sawtooth'])]},
 pet:{n:'몬스터의 숲',en:'Pet Dungeon',time:'petDungeonTimeLimit',base:[.62,.6,1],boss:[], // 보스는 펫 30종 중 하나
  world:[W_('몬스터의 숲','6ac0e8 d8f4c0 8ac890 5aa85a 6a9a4a',null,null,'tree',['leaf','#ffb8d8'],[262,MAJ,104,'triangle']),W_('악몽의 동굴 숲','141034 4a3a8a 34305a 241e44 28284a','#5a4aa8','dark','crystal',['firefly','#a8b8ff'],[196,MIN,84,'sine']),W_('지옥의 화산 숲','2a0a08 b83a18 4a201c 301414 3a1814','#e8431c','fire','spike',['ember','#ff9a3c'],[151,DARK,124,'sawtooth'])]}};
const DUN_KEYS=Object.keys(DUNGEONS);
