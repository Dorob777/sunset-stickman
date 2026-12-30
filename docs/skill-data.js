/* 스킬 밸런스 데이터. 아이콘은 docs/skills/skill_001.webp ~ skill_030.webp(192px)이고, 같은 이름으로 바꿔 넣으면 교체된다.
   r: 등급 번호(0 노멀 ~ 5 유물), type: 유형, cd: 재사용(초), dmg: 1회 피해(공격력 배율), hits: 타격 수, n: 최대 대상(99 = 전부), range: 주인공 앞 사거리(없으면 화면 전체)
   el: 속성, st: [상태이상, 초], heal/barrier: 최대 체력 %, leech: 피해 흡수 %, buff: 능력치 %, t: 지속(초), ally: 소환수, pose: 동작, fx: [효과, 색] */
const SKILL={
 S01:{n:'강타',en:'Heavy Strike',r:0,type:'attack',cd:4,dmg:1.8,n1:1,range:80,pose:'slash',fx:['impact','#ffc83c']},
 S02:{n:'회전 베기',en:'Whirl Slash',r:0,type:'area',cd:6,dmg:1.5,range:90,pose:'spin',fx:['spin','#fff1dc']},
 S03:{n:'방패 강타',en:'Shield Bash',r:0,type:'attack',cd:7,dmg:1.2,n1:1,range:80,st:['stun',1],pose:'heal',fx:['impact','#cfd8de']},
 S04:{n:'응급 회복',en:'First Aid',r:0,type:'heal',cd:15,heal:8,pose:'heal',fx:['cross','#b6f7a0']},
 S05:{n:'신속',en:'Swiftness',r:0,type:'buff',cd:12,buff:{attackSpeed:15},t:5,pose:'heal',fx:['aura','#a8f0dc']},
 S06:{n:'화염검',en:'Flame Blade',r:1,type:'attack',cd:6,dmg:2.5,n1:1,range:90,el:'fire',st:['burn',3],pose:'slash',fx:['slash','#ff7a2a']},
 S07:{n:'냉기 참격',en:'Frost Slash',r:1,type:'attack',cd:7,dmg:2.2,n1:1,range:90,el:'cold',st:['slow',3],pose:'slash',fx:['slash','#7fd8ff']},
 S08:{n:'낙뢰',en:'Thunderbolt',r:1,type:'area',cd:8,dmg:2,n1:3,el:'lightning',pose:'bolt',fx:['bolt','#ffe95a']},
 S09:{n:'철벽 방어',en:'Iron Wall',r:1,type:'guard',cd:15,buff:{damageReduction:20},t:5,pose:'heal',fx:['dome','#8fd0ff']},
 S10:{n:'연속 베기',en:'Flurry',r:1,type:'attack',cd:8,dmg:1,hits:4,n1:1,range:90,pose:'spin',fx:['flurry','#e6f0ff']},
 S11:{n:'칼날 폭풍',en:'Blade Storm',r:2,type:'area',cd:10,dmg:4.5,range:170,el:'wind',pose:'spin',fx:['storm','#d9b0ff']},
 S12:{n:'화염 폭발',en:'Fire Burst',r:2,type:'area',cd:10,dmg:4,range:220,el:'fire',st:['burn',3],pose:'bolt',fx:['nova','#ff6a1e']},
 S13:{n:'빙결 폭발',en:'Frost Burst',r:2,type:'area',cd:12,dmg:3.5,range:220,el:'cold',st:['freeze',2],pose:'bolt',fx:['ice','#aeeaff']},
 S14:{n:'흡혈 참격',en:'Blood Slash',r:2,type:'attack',cd:10,dmg:4,n1:1,range:90,el:'dark',leech:8,pose:'slash',fx:['blood','#ff3b50']},
 S15:{n:'전투의 함성',en:'War Cry',r:2,type:'buff',cd:20,buff:{attackPercent:25},t:8,pose:'heal',fx:['shout','#ffc83c']},
 S16:{n:'연쇄 번개',en:'Chain Lightning',r:3,type:'area',cd:12,dmg:5,n1:6,el:'lightning',pose:'bolt',fx:['chain','#ffe95a']},
 S17:{n:'검의 비',en:'Rain of Swords',r:3,type:'area',cd:15,dmg:1,hits:8,pose:'bolt',fx:['rain','#ffe9a0']},
 S18:{n:'신성한 보호막',en:'Holy Barrier',r:3,type:'guard',cd:20,barrier:30,pose:'heal',fx:['dome','#ffe88a']},
 S19:{n:'그림자 분신',en:'Shadow Clones',r:3,type:'summon',cd:25,t:8,ally:{k:'clone',n:2,dmg:.4,every:.8},pose:'heal',fx:['smoke','#8a5ad8']},
 S20:{n:'광전사',en:'Berserker',r:3,type:'buff',cd:25,buff:{attackPercent:40,attackSpeed:30},t:8,pose:'heal',fx:['aura','#ff4a2a']},
 S21:{n:'화룡의 숨결',en:'Dragon Breath',r:4,type:'area',cd:18,dmg:12,range:260,el:'fire',st:['burn',4],pose:'slash',fx:['breath','#ff7a2a']},
 S22:{n:'절대영도',en:'Absolute Zero',r:4,type:'area',cd:20,dmg:10,el:'cold',st:['freeze',3],pose:'bolt',fx:['ice','#e4fbff']},
 S23:{n:'천둥의 심판',en:'Thunder Judgment',r:4,type:'area',cd:20,dmg:14,el:'lightning',pose:'bolt',fx:['storms','#fff1a0']},
 S24:{n:'신성한 심판',en:'Holy Judgment',r:4,type:'area',cd:25,dmg:10,el:'holy',heal:20,pose:'bolt',fx:['pillar','#fff3a0']},
 S25:{n:'기사단 소환',en:'Knights of Dusk',r:4,type:'summon',cd:30,t:12,ally:{k:'knight',n:3,dmg:.8,every:.8},pose:'heal',fx:['shout','#ff9a5a']},
 S26:{n:'차원 붕괴',en:'Dimension Collapse',r:5,type:'area',cd:30,dmg:25,el:'chaos',pose:'bolt',fx:['void','#c04aff']},
 S27:{n:'고대 용의 강림',en:'Ancient Dragon',r:5,type:'summon',cd:35,t:10,ally:{k:'dragon',n:1,dmg:3,every:1,all:true,el:'fire'},pose:'heal',fx:['nova','#ffb03c']},
 S28:{n:'시간 지배',en:'Time Dominion',r:5,type:'buff',cd:40,st:['stun',5],buff:{attackSpeed:50},t:5,pose:'heal',fx:['clock','#ffc83c']},
 S29:{n:'신의 각성',en:'Divine Awakening',r:5,type:'buff',cd:40,buff:{attackPercent:100,defensePercent:50},t:10,pose:'heal',fx:['divine','#fff6b0']},
 S30:{n:'종말의 검',en:'Sword of the End',r:5,type:'area',cd:45,dmg:35,el:'dark',pose:'bolt',fx:['giant','#ff2a3a']}};
const SKILL_IDS=Object.keys(SKILL);
const SKILL_TYPE={attack:'공격',area:'광역 공격',guard:'방어',heal:'회복',buff:'강화',summon:'소환'};
const SKILLCFG={slots:6,max:100,
 gift:{1:'S02',2:'S08',4:'S04'},     // 스테이지에 처음 닿으면 주는 기본 스킬
 need:[[10,1],[20,2],[30,3],[40,5],[50,8],[60,12],[70,16],[80,20],[90,25],[99,30]], // [이 레벨까지, 다음 레벨에 필요한 재료]
 damage:.05,                          // 레벨마다 피해 +5%(기본값 기준)
 effect:.006, duration:.002,          // 레벨마다 회복·보호막·강화 수치 +0.6%, 지속시간 +0.2%
 cd:[[30,5],[60,10],[90,20]],         // [레벨, 기본 쿨타임 감소 합계 %]
 cap:{heal:50,barrier:80,damageReduction:50,attackSpeed:120,attackPercent:250,defensePercent:150,duration:.8,stun:6}, // 스킬 하나의 상한. duration: 쿨타임 대비
 lock:.3,                             // 스킬 동작 하나가 끝날 때까지(초) 다음 스킬을 쓰지 않는다
 auto:{heal:60,guard:85}};            // 자동 발동 체력 %
/* 최적 스킬 자동 장착. weights: 평가 항목의 기본 비중(합 1). modes: boss는 보스전으로 치는 비율, w는 비중에 곱하는 값(곱한 뒤 합을 다시 1로 맞춘다)
   alive: 일반 무리에서 평균으로 살아 있는 비율, fight: 일반 무리와 싸우는 시간(초), safe: 이만큼 버틸 수 있으면 생존 비중을 그대로 둔다(모자라면 최대 3배, 넉넉하면 최소 1/4배. 생존 우선은 least로 줄이지 않는다) */
const SKILL_AUTO={cost:0,alive:.6,fight:20,safe:2,weights:{dps:.35,area:.2,buff:.15,survive:.15,synergy:.1,status:.05},
 modes:{all:{n:'종합 전투',boss:.5,w:{}},hunt:{n:'일반 사냥',boss:0,w:{area:1.8,survive:.5}},boss:{n:'보스 전투',boss:1,w:{dps:1.5,area:.2,survive:1.5}},survive:{n:'생존 우선',boss:.5,least:1,w:{dps:.4,area:.4,buff:.4,synergy:.4,survive:8}}}};
/* 유형별 특수 성장. dmg/effect/dur: 가산 배율, n: 대상, range: 사거리, status: 상태이상 시간, echo: 추가 타격 위력, ally: 소환수 수, every: 공격 간격 단축 */
const MILESTONE={
 attack:{10:['대상 +1명',{n:1}],20:['피해 +15%',{dmg:.15}],40:['상태이상과 흡혈 +30%, 피해 +10%',{status:.3,dmg:.1}],50:['1차 각성: 피해 +30%',{dmg:.3}],70:['상태이상과 흡혈 +30%, 피해 +10%',{status:.3,dmg:.1}],80:['2차 각성: 피해 +40%, 대상 +1명',{dmg:.4,n:1}],100:['초월: 60% 위력으로 한 번 더 타격',{echo:.6}]},
 area:{10:['범위 +25%, 대상 +1명',{range:.25,n:1}],20:['피해 +15%',{dmg:.15}],40:['상태이상 시간 +25%, 피해 +10%',{status:.25,dmg:.1}],50:['1차 각성: 피해 +30%',{dmg:.3}],70:['상태이상 시간 +25%, 피해 +10%',{status:.25,dmg:.1}],80:['2차 각성: 피해 +40%, 대상 +2명',{dmg:.4,n:2}],100:['초월: 50% 위력의 여진',{echo:.5}]},
 guard:{10:['효과 +15%',{effect:.15}],20:['효과 +10%, 지속시간 +20%',{effect:.1,dur:.2}],40:['체력 5% 회복 추가',{heal:5}],50:['1차 각성: 효과 +20%',{effect:.2}],70:['체력 5% 회복 추가',{heal:5}],80:['2차 각성: 효과 +20%, 지속시간 +20%',{effect:.2,dur:.2}],100:['초월: 1.5초 무적',{inv:1.5}]},
 heal:{10:['회복 +20%',{effect:.2}],20:['회복 +20%',{effect:.2}],40:['나쁜 상태이상 제거',{clean:true}],50:['1차 각성: 회복 +30%, 보호막 5%',{effect:.3,barrier:5}],70:['회복 +20%',{effect:.2}],80:['2차 각성: 회복 +40%, 보호막 10%',{effect:.4,barrier:10}],100:['초월: 1.5초 무적',{inv:1.5}]},
 buff:{10:['효과 +10%',{effect:.1}],20:['지속시간 +20%',{dur:.2}],40:['효과 +10%',{effect:.1}],50:['1차 각성: 효과 +20%',{effect:.2}],70:['지속시간 +15%',{dur:.15}],80:['2차 각성: 효과 +30%',{effect:.3}],100:['초월: 다른 스킬 대기시간 3초 감소',{cut:3}]},
 summon:{10:['공격 간격 10% 단축',{every:.1}],20:['지속시간 +20%',{dur:.2}],40:['피해 +15%',{dmg:.15}],50:['1차 각성: 피해 +30%',{dmg:.3}],70:['공격 간격 10% 단축',{every:.1}],80:['2차 각성: 소환수 +1, 피해 +20%',{ally:1,dmg:.2}],100:['초월: 나타날 때 전체 적에게 충격파',{echo:4}]}};
