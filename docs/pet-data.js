/* 펫과 영웅 궁극기의 중앙 설정. 펫 30종은 이 게임을 위해 새로 만든 캐릭터다. 전투와 화면은 pet.js, ultimate.js */
const PETCFG={totalPetSpecies:30,petRarityCount:6,maxEquippedPets:5,allowDuplicateEquippedPetSpecies:false,bag:1000, // bag: 보관함이 이만큼 차면 소환만 막는다. 던전 보상은 항상 받는다
 petSummonSingleCost:SUMMON.cost,petSummonTenCost:SUMMON.cost*SUMMON.many*(1-SUMMON.discount),petSummonRates:GRADES.summon, // 가격은 다른 소환처럼 10회마다 3% 오른다
 petAttackRarityMultipliers:[1,1.5,2.3,3.5,5.5,8.5],petSupportRarityMultipliers:[1,1.25,1.5,1.8,2.2,2.8],
 petFusionRequiredCount:5,petFusionSuccessRate:1,petFusionGoldCost:0,petFusionSameSpeciesRequired:false,petFusionSameTypeRequired:false,petFusionSameRarityRequired:true,autoFusionTrigger:'manualOnly',autoEquipTrigger:'manualOnly',
 optionScale:[0,1,1.4,2,2.8,4],     // 옵션 수치의 등급 배율(매직에서 1)
 specialScale:[0,0,0,1,1.5,2.2],    // 고유 특수 효과의 등급 배율(유니크에서 1)
 caps:{attackPercent:150,attackSpeed:100,defensePercent:200,maxHpPercent:150,dodgeChance:25,damageReduction:50,cooldownReduction:30,petGold:150}, // 펫 5마리의 같은 효과를 더한 뒤 적용하는 상한(%)
 crit:true,history:20,size:.45};    // crit: 펫 공격도 주인공의 치명타를 따른다, size: 주인공 키 대비 크기
/* 옵션 종류: [이름, 매직 수치]. 공격 펫은 자기 기술에, 나머지는 주인공에게 적용한다 */
const PET_OPT={dmg:['기술 피해',8],pen:['방어력 관통',5],range:['공격 범위',10],dot:['지속 피해',15],cd:['재사용 대기시간 감소',4],
 defensePercent:['방어력',2],maxHpPercent:['최대 체력',2],barrierPower:['보호막 강화',4],dodgeChance:['회피율',.5],statusResistance:['상태이상 저항',3],
 attackPercent:['공격력',2],attackSpeed:['공격속도',2],healingPower:['회복량',4],skillDamage:['스킬 피해',3],petGold:['사냥 골드',2]};
const PET_TYPE={atk:{n:'공격형',c:'#d8452f'},def:{n:'방어형',c:'#2f73c4'},buf:{n:'버프형',c:'#2c8a4a'}};
/* 펫 한 줄: [이름, 유형, 속성, 움직임(walk run fly float), 기술 이름, 기술, 옵션 3개, 고유 특수 효과 [이름, 내용], 유물 오라]
   기술: dmg 공격력 배율, hits 타격 수, n 최대 대상, range 앞쪽 범위(0 = 화면 전체), cd 재사용(초), dot [상태이상, 초당 공격력 배율, 초], fx 연출
         amp 장착하는 동안 늘 적용, act 자동 발동 {buff | heal | hot 초당 회복 | barrier}, t 지속(초)
   옵션은 매직 1개, 레어 2개, 유니크 3개(고유 효과 포함), 전설 4개, 유물 5개(오라 포함) */
const PET_LIST=[
['찌릿고슴','atk','lightning','run','가시 번개',{dmg:1.2,n:3,cd:5,fx:['bolt','#ffe95a']},['dmg','cd','range'],['감전 가시',{st:['stun',.5,20]}],{attackSpeed:4}],
['화르새','atk','fire','fly','불깃 숨결',{dmg:1.8,range:130,cd:7,fx:['breath','#ff8a2a']},['range','dmg','dot'],['잔불',{dot:['burn',.25,3]}],{fireDamage:12}],
['몽글해파리','atk','dark','float','꿈결 압박',{dmg:3.5,n:1,cd:9,fx:['void','#c07aff']},['pen','dmg','cd'],['깊은 꿈',{st:['curse',4,40]}],{skillDamage:8}],
['등불혼이','atk','dark','float','등불 저주탄',{dmg:1.8,n:1,cd:7,dot:['shade',.3,4],fx:['impact','#b45aff']},['dot','dmg','pen'],['꺼지지 않는 불',{dot:['shade',.2,4]}],{darkDamage:12}],
['구름고래','atk','wind','fly','파도 울림',{dmg:2.4,range:190,cd:8,fx:['nova','#8ac0ff']},['dmg','range','cd'],['거센 물결',{st:['slow',3,60]}],{attackPercent:5}],
['초롱아귀','atk','lightning','float','심해 섬광',{dmg:3.2,cd:10,fx:['chain','#4ae0d8']},['pen','range','dmg'],['눈부심',{st:['stun',.6,25]}],{armorPenetration:5}],
['불꼬리표범','atk','fire','run','화염 질주',{dmg:2.5,range:110,cd:7,fx:['slash','#ff6a1c']},['dmg','dot','cd'],['발화 발톱',{dot:['burn',.3,3]}],{attackSpeed:4}],
['쿵두지','atk','physical','walk','연속 주먹',{dmg:.7,hits:5,n:1,cd:8,fx:['flurry','#ff7a5a']},['dmg','pen','cd'],['마무리 한 방',{boss:15}],{bossDamage:8}],
['번쩍잠자리','atk','lightning','fly','먹구름 낙뢰',{dmg:1.8,n:5,cd:10,fx:['storms','#ffe95a']},['range','dmg','cd'],['뇌운',{st:['stun',.5,25]}],{lightningDamage:12}],
['용암풍뎅이','atk','fire','fly','용암 폭격',{dmg:3,range:170,cd:10,dot:['burn',.4,4],fx:['nova','#ff5a1c']},['dot','range','dmg'],['녹아내림',{st:['curse',4,40]}],{attackPercent:5}],
['둥글아르마','def',null,'walk','둥근 등딱지',{amp:{defensePercent:8}},['defensePercent','maxHpPercent','statusResistance'],['가시 등판',{damageReflect:4}],{defensePercent:10}],
['낮잠하마','def',null,'walk','포근한 뱃살',{amp:{maxHpPercent:10}},['maxHpPercent','statusResistance','defensePercent'],['깊은 숨',{hpRegen:.15}],{maxHpPercent:8}],
['벽돌도마','def',null,'walk','벽돌 방벽',{amp:{blockChance:3}},['defensePercent','barrierPower','maxHpPercent'],['단단한 벽',{blockReduction:5}],{blockChance:3}],
['얼음펭귄','def',null,'walk','얼음 왕관',{act:'barrier',barrier:8,cd:15,fx:['dome','#a8eaff']},['barrierPower','maxHpPercent','statusResistance'],['서리 갑주',{elementResistance:5}],{barrierPower:20}],
['바위두더지','def',null,'walk','바위 등',{amp:{physCut:5}},['defensePercent','maxHpPercent','barrierPower'],['지진 버티기',{bossDamageReduction:4}],{damageReduction:3}],
['철갑황소','def',null,'walk','강철 갑옷',{amp:{defensePercent:6,maxHpPercent:4}},['defensePercent','maxHpPercent','statusResistance'],['굳건함',{statusResistance:10}],{defensePercent:8}],
['진주소라게','def',null,'walk','진주 껍데기',{amp:{damageReduction:3}},['maxHpPercent','defensePercent','dodgeChance'],['매끈한 껍데기',{elementResistance:5}],{damageReduction:3}],
['눈꽃백조','def',null,'fly','눈꽃 장막',{act:'barrier',barrier:10,cd:15,fx:['dome','#d0ecff']},['barrierPower','statusResistance','maxHpPercent'],['얼지 않는 깃',{healingPower:8}],{barrierPower:20}],
['새싹달팽','def',null,'walk','새싹 이슬',{act:'heal',heal:5,cd:10,fx:['cross','#a8f07a']},['maxHpPercent','barrierPower','statusResistance'],['싱그러움',{hpRegen:.12}],{healingPower:12}],
['모래여우','def',null,'run','모래 발놀림',{amp:{dodgeChance:3}},['dodgeChance','defensePercent','maxHpPercent'],['신기루',{moveSpeed:6}],{dodgeChance:2}],
['무지개멜레온','buf',null,'walk','무지개 응원',{act:'buff',buff:{attackPercent:8,defensePercent:8},t:6,cd:15,fx:['aura','#a0ffb8']},['attackPercent','skillDamage','healingPower'],['보호색',{criticalDamage:8}],{attackPercent:5}],
['꿈구름양','buf',null,'float','별꿈 자장가',{act:'buff',buff:{skillDamage:12},t:6,cd:15,fx:['aura','#ffa8e8']},['skillDamage','attackPercent','healingPower'],['맑은 꿈',{areaRange:5}],{skillDamage:10}],
['노래병아리','buf',null,'walk','기운 나는 노래',{act:'heal',heal:5,cd:12,fx:['cross','#ffb0c8']},['healingPower','attackPercent','petGold'],['앙코르',{killHeal:.2}],{healingPower:12}],
['하트판다','buf',null,'walk','따뜻한 포옹',{act:'heal',heal:10,cd:15,fx:['cross','#ff9ac0']},['healingPower','skillDamage','attackPercent'],['든든함',{barrierPower:10}],{healingPower:15}],
['금화너구리','buf',null,'walk','금화 냄새',{amp:{petGold:12}},['petGold','attackSpeed','attackPercent'],['보물 감각',{dropRate:3}],{petGold:10}],
['바람토끼','buf',null,'run','순풍',{act:'buff',buff:{attackSpeed:15},t:5,cd:12,fx:['aura','#a8f0ff']},['attackSpeed','attackPercent','skillDamage'],['돌풍',{moveSpeed:8}],{attackSpeed:5}],
['단풍레서','buf',null,'run','불꽃 투지',{act:'buff',buff:{attackPercent:15},t:6,cd:15,fx:['aura','#ffa04a']},['attackPercent','attackSpeed','skillDamage'],['뜨거운 심장',{criticalChance:1.5}],{attackPercent:6}],
['방울수달','buf',null,'run','맑은 물방울',{act:'buff',hot:2,t:6,cd:18,fx:['cross','#7ad8ff']},['healingPower','petGold','skillDamage'],['촉촉함',{hpRegen:.12}],{healingPower:15}],
['시계부엉','buf',null,'fly','시계태엽',{amp:{cooldownReduction:5}},['skillDamage','attackSpeed','attackPercent'],['밤의 지혜',{expGain:5}],{skillDamage:8}],
['클로버햄찌','buf',null,'walk','네잎클로버',{amp:{petGold:8,criticalDamage:5}},['petGold','attackPercent','attackSpeed'],['행운',{rarityLuck:4}],{petGold:8}]];
const PETS=Object.fromEntries(PET_LIST.map(([n,type,el,mv,sk,e,opt,sp,aura],i)=>{const id='P'+String(i+1).padStart(2,'0');return[id,{id,no:i+1,n,type,el,mv,sk,e,opt,sp,aura}]})),PET_IDS=Object.keys(PETS);
/* 자동 장착 기준. dps, safe(버티는 여유), gold의 비중과 보스전 비율 */
const PET_MODES={all:{n:'종합',boss:.4,w:[.55,.35,.1]},attack:{n:'공격',boss:.4,w:[.96,.04,0]},survive:{n:'생존',boss:.5,w:[.08,.92,0]},boss:{n:'보스',boss:1,w:[.68,.32,0]},gold:{n:'골드',boss:0,w:[0,.03,1]}};

/* ---------- 영웅 궁극기 24종 ---------- */
const ULTCFG={totalUltimateSkills:24,ultimateGaugeMax:100,ultimateAutoCast:false,ultimateManualCastOnly:true,ultimateChargeWhileActive:false,ultimateChargeFromUltimateKills:false,ultimateMaxInvincibilityDuration:10,
 charge:{normal:2,strong:3,elite:5,mid:15,boss:25,world:40},bossStep:.1,bossStepCharge:5, // 던전 보스는 처치 대신 최대 체력 10%를 깎을 때마다 5%
 levelGrowth:.01,tiers:[1,1.15,1.35,1.6,2,2.5],     // 직접 피해의 성장
 supportGrowth:.002,supportTiers:[1,1.04,1.08,1.12,1.16,1.2], // 강화, 회복, 무적 시간의 완만한 성장
 caps:{dodgeChance:60,lifeSteal:35,stunChance:50,damageReduction:80,heal:80},history:10};
/* dmg 공격력 배율, hits 타격 수, all 모든 적, last 마지막 타격만 모든 적, pen 추가 관통 %, st 상태이상 [종류, 초], dot [상태이상, 초당 공격력 배율, 초], crit 치명타 적용
   t 지속(초), amp 최종 능력치에 곱하거나 더하는 %, inv 무적(초), heal 최대 체력 %, clean 상태이상 해제, army 소환 수, hold 일반 몬스터를 멈추는 시간, drag 보스 공격속도 감소 %
   fx 연출, i 아이콘 */
const ULT={
 human_M:{n:'왕의 심판',dmg:50,pen:30,crit:true,fx:[['giant','#ffc821'],['pillar','#fff0a0']],i:'<path d="M20 4l5 5-3 19h-4L15 9z"/><path d="M11 28h18M20 28v8M8 12l4 3M32 12l-4 3"/>'},
 human_F:{n:'전장의 여왕',t:12,amp:{attackPercent:120,attackSpeed:40},fx:[['divine','#ff8aa8'],['shout','#ffd23c']],i:'<path d="M8 28L6 12l8 7 6-11 6 11 8-7-2 16z"/><path d="M9 33h22"/>'},
 elf_M:{n:'천 개의 검',dmg:4,hits:12,crit:true,fx:[['rain','#8affc0'],['storm','#c8ffe0']],i:'<path d="M9 6v20M20 4v26M31 6v20M5 24h8M15 28h10M27 24h8"/>'},
 elf_F:{n:'달빛의 춤',t:12,amp:{attackSpeed:80,dodgeChance:25,attackPercent:40},fx:[['aura','#b8d8ff'],['spin','#e8f4ff']],i:'<path d="M26 6a15 15 0 1 0 8 20A13 13 0 0 1 26 6z"/><path d="M31 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>'},
 dwarf_M:{n:'대지 분쇄',dmg:35,all:true,crit:true,st:['stun',3],fx:[['nova','#d89a4a'],['impact','#8a5a30']],i:'<path d="M8 8h20v10H8zM18 18v16"/><path d="M4 36l8-6M32 36l-6-8M26 34h10"/>'},
 dwarf_F:{n:'불멸의 요새',t:8,inv:8,clean:true,fx:[['dome','#ffd98a'],['aura','#c8a060']],i:'<path d="M20 4l14 5v11q0 11-14 17Q6 31 6 20V9z"/><path d="M13 24V14h3v3h3v-3h3v3h3v-3h3v10z"/>'},
 vampire_M:{n:'피의 군주',t:12,amp:{attackPercent:100,lifeSteal:25},fx:[['blood','#e8203c'],['aura','#a01030']],i:'<path d="M20 4q14 17 10 25a11 11 0 0 1-20 0Q6 21 20 4z"/><path d="M14 25q2 5 6 5"/>'},
 vampire_F:{n:'붉은 달의 축제',dmg:30,all:true,crit:true,heal:50,fx:[['void','#ff3050'],['blood','#ff6a80']],i:'<circle cx="20" cy="18" r="13"/><path d="M12 30q8 8 16 0M13 14l4 5 3-5 3 5 4-5"/>'},
 ogre_M:{n:'거인의 분노',t:10,amp:{attackPercent:200,stunChance:30},fx:[['shout','#ff8a3c'],['impact','#ffb060']],i:'<path d="M9 18q0-6 5-6v-4h5v4h4V9h5v5q6 2 4 11t-12 9Q9 32 9 18z"/><path d="M14 19v5M19 19v5M24 19v5"/>'},
 ogre_F:{n:'대지의 여제',dmg:25,all:true,crit:true,t:10,amp:{damageReduction:70},fx:[['nova','#8ac05a'],['dome','#c8e08a']],i:'<path d="M4 33L15 12l6 10 4-6 11 17z"/><path d="M15 12l3 9-5 3M28 6v5M25 8h6"/>'},
 orc_M:{n:'전쟁광',t:12,amp:{attackPercent:150,attackSpeed:30},fx:[['shout','#ff4a2a'],['aura','#ff7a3c']],i:'<path d="M12 5L30 35M28 5L10 35"/><path d="M12 5q-9 3-7 13l10-4zM28 5q9 3 7 13l-10-4z"/>'},
 orc_F:{n:'부족의 심판',dmg:6,hits:8,last:true,crit:true,fx:[['flurry','#ff9a3c'],['nova','#ff6a2a']],i:'<ellipse cx="20" cy="12" rx="13" ry="6"/><path d="M7 12v14q0 6 13 6t13-6V12M12 18l5 12M28 18l-5 12"/>'},
 darkelf_M:{n:'그림자 처형',dmg:55,pen:40,crit:true,fx:[['void','#7a3ae0'],['slash','#c08aff']],i:'<path d="M31 5L12 24l4 4zM8 22l10 10M10 30l-5 5"/><path d="M34 14q2 14-12 20" stroke-dasharray="3 5"/>'},
 darkelf_F:{n:'어둠의 무도회',t:10,amp:{dodgeChance:35,attackSpeed:60,attackPercent:50},fx:[['smoke','#8a4ae0'],['spin','#c87aff']],i:'<path d="M5 14q15-8 30 0q0 14-9 14-4 0-6-5-2 5-6 5-9 0-9-14z"/><path d="M11 17q4-2 6 2M29 17q-4-2-6 2"/>'},
 dragon_M:{n:'용왕의 강림',dmg:40,all:true,crit:true,dot:['burn',3,5],fx:[['breath','#ff7a2a'],['nova','#ffb03c']],i:'<path d="M6 30q2-18 18-22l10-3-4 8 5 4-9 3q0 10-9 14z"/><circle cx="24" cy="14" r="1.6"/><path d="M6 30q5-1 7 4"/>'},
 dragon_F:{n:'용의 여왕',t:12,amp:{attackPercent:100,damageReduction:50},fx:[['divine','#ffb03c'],['aura','#ff6a4a']],i:'<path d="M20 34Q6 26 5 8q8 1 12 9l3-8 3 8q4-8 12-9-1 18-15 26z"/><path d="M20 17v11"/>'},
 beast_M:{n:'야수의 본능',t:12,amp:{attackSpeed:100,attackPercent:60},fx:[['flurry','#ffc06a'],['shout','#e89a4a']],i:'<path d="M9 5q-1 16 5 30M19 4q-1 16 3 31M29 5q1 16 1 30"/>'},
 beast_F:{n:'달의 사냥꾼',dmg:3,hits:15,crit:true,fx:[['flurry','#d8e8ff'],['slash','#a8c8ff']],i:'<path d="M12 5q20 14 0 30"/><path d="M12 5v30M5 20h28M27 15l6 5-6 5"/>'},
 angel_M:{n:'천상의 심판',dmg:40,all:true,crit:true,st:['stun',2],fx:[['pillar','#fff0a0'],['divine','#ffe07a']],i:'<path d="M20 12v24M12 20h16"/><path d="M14 6h12M6 14Q4 26 12 32M34 14q2 12-6 18"/>'},
 angel_F:{n:'신성한 가호',t:8,inv:8,heal:50,clean:true,fx:[['dome','#fff6c8'],['cross','#a8ffb8']],i:'<path d="M20 34C6 25 7 13 14 13q4 0 6 4 2-4 6-4c7 0 8 12-6 21z"/><ellipse cx="20" cy="6" rx="8" ry="2.6"/>'},
 demon_M:{n:'지옥의 군주',t:10,amp:{attackPercent:220,taken:15},fx:[['aura','#ff3a1c'],['shout','#c01a3a']],i:'<path d="M9 14Q3 9 6 3q3 6 9 7h10q6-1 9-7 3 6-3 11 2 20-11 22Q7 34 9 14z"/><path d="M13 19l5 3M27 19l-5 3M16 29h8"/>'},
 demon_F:{n:'지옥의 여왕',dmg:35,all:true,crit:true,dot:['burn',2,5],dot2:['shade',2,5],fx:[['nova','#ff4a6a'],['void','#a01a6a']],i:'<path d="M20 36q-13-3-11-15 1-6 6-9-1 6 3 8 0-9 6-16 0 7 5 12 6 13-9 20z"/><path d="M20 31q-5-3 0-9 5 6 0 9z"/>'},
 undead_M:{n:'망자의 군단',t:15,army:5,fx:[['smoke','#8affb0'],['nova','#5ac08a']],i:'<path d="M7 17a13 12 0 0 1 26 0q0 7-5 9v6H12v-6q-5-2-5-9z"/><circle cx="15" cy="18" r="3"/><circle cx="25" cy="18" r="3"/><path d="M17 32v-4M23 32v-4"/>'},
 undead_F:{n:'죽음의 지배',t:10,hold:5,drag:30,amp:{attackPercent:100},fx:[['clock','#a0ffd0'],['smoke','#6a4a8a']],i:'<path d="M9 5h22M9 35h22M12 5q0 10 8 15-8 5-8 15M28 5q0 10-8 15 8 5 8 15"/><path d="M16 32q4-6 8 0z"/>'}};
const ULT_ARMY={dmg:.35,every:.8,t:15};

/* ---------- 전투 난이도 보정 ----------
   [스테이지, 체력 배율]. 공격력은 그 제곱근, 방어력은 0.3제곱으로 함께 오른다. 사이는 매끄럽게 잇는다. 기존 성장 공식(HARD, GROW)과 보스 배율에 한 번만 곱하고, 내 장비나 펫은 보지 않는다.
   하루 1시간 30분을 하는 플레이어가 약 4주에 2,000스테이지에 닿도록, 자동 플레이어의 그날 힘을 재서 정했다. 던전은 하루 5스테이지씩 오르므로 앞쪽이 가파르다 */
const COMBAT_BALANCE_VERSION=2;
const row=([g,v])=>[g,v,v**.5,v**.3];
const STAGE_TUNE=[[1,1],[100,1],[200,20],[300,80],[500,200],[1000,400],[1200,360],[1300,300],[1600,190],[1700,230],[2000,600]].map(row);
const DUNGEON_TUNE=[[1,1],[5,3e3],[10,5e5],[25,1e8],[50,3e9],[100,3e11],[140,5e12],[3000,1e7]].map(row);
function tuneAt(l,g){const i=Math.max(1,l.findIndex(x=>x[0]>=g)),a=l[i-1],b=l[i],t=Math.max(0,Math.min(1,(g-a[0])/(b[0]-a[0])));return[1,2,3].map(k=>a[k]*(b[k]/a[k])**t)}
const stageTune=g=>tuneAt(STAGE_TUNE,g),dungeonTune=G=>tuneAt(DUNGEON_TUNE,G);
STATUS.shade={n:'그림자 침식',dps:.3,t:4,color:'#9a5ae0',el:'dark'};
