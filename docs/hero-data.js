/* 영웅 밸런스 데이터. 12종족 x 남녀 = 24명. 같은 종족의 남녀는 이 표 한 줄을 함께 쓰므로 능력치, 패시브, 확률이 완전히 같다.
   mult: 체력, 공격력, 방어력, 공격속도 배율 / dodge: 기본 회피율 / grow: 레벨마다 오르는 %(같은 순서)
   base: 기본 패시브, up: 매직~유물에서 하나씩 더해지는 초월 패시브 [이름, 효과]
   효과: stat 능력치 옵션(gear-data.js의 OPTION) / perk 전투 규칙(더해진다)
     extra: 기본 공격에 얹는 속성 피해(공격력 배율), stunDamage: 기절한 적에게 주는 피해 %, rage: 잃은 체력에 비례한 공격력 최대 %, nextHit: 회피 뒤 다음 공격 피해 %,
     quickCast: [스킬을 쓸 때 확률 %, 그 스킬의 대기시간 감소 %], mana: 마나 실드 {cap 최대 체력 %, take 흡수 %, regen 초당 회복 %}, overheal: 넘친 회복이 보호막이 되는 한도(최대 체력 %), fireResist: 화염 속성 적에게 받는 피해 감소 %
   fx: 발동 효과. 장비 고유 효과와 같은 엔진이 처리한다. on 조건, chance 확률 %, cd 재사용(초), t 지속(초), dmg 공격력 배율, hits 타격 수, n 대상 / mod: 앞선 발동 효과의 수치를 고친다 */
const HERO_RACE={
 human:{n:'인간',type:'균형형',mult:[1,1,1,1],dodge:5,grow:[3,3,3,.3],base:['기사의 숙련',{stat:{skillDamage:5}}],up:[
  ['공격력 강화',{stat:{attackPercent:18}}],['방어력 강화',{stat:{defensePercent:30,maxHpPercent:15}}],['스킬 쿨타임 감소',{stat:{cooldownReduction:10,attackPercent:8}}],['모든 핵심 능력치 강화',{stat:{attackPercent:18,defensePercent:18,maxHpPercent:18}}],
  ['영웅의 각성',{fx:{on:'skill',chance:20,cd:20,t:10,buff:{attackPercent:40,skillDamage:30,damageReduction:15}}}]]},
 elf:{n:'엘프',type:'공격속도, 회피형',mult:[.85,.95,.85,1.25],dodge:12,grow:[2.5,2.8,2.3,.6],base:['바람 걸음',{perk:{nextHit:30}}],up:[
  ['공격속도 증가',{stat:{attackSpeed:18,attackPercent:15}}],['회피율 증가',{stat:{dodgeChance:8,attackPercent:15}}],['회피 반격',{stat:{attackPercent:12},fx:{on:'dodge',chance:100,cd:1,dmg:2.5,n:1}}],['3연속 공격',{stat:{attackPercent:12},fx:{on:'attack',chance:15,cd:1,dmg:.9,hits:3,n:1}}],
  ['질풍의 화신',{fx:{on:'attack',chance:8,cd:18,t:9,buff:{attackSpeed:45,attackPercent:60,dodgeChance:12}}}]]},
 dwarf:{n:'드워프',type:'공격력, 방어력형',mult:[1.1,1.25,1.3,.75],dodge:2,grow:[3.2,3.5,3.8,.15],base:['단단한 몸',{stat:{damageReduction:5}}],up:[
  ['방어력 강화',{stat:{defensePercent:25,maxHpPercent:10}}],['공격력 강화',{stat:{attackPercent:18}}],['피해 감소',{stat:{damageReduction:6}}],['강철 요새',{fx:{on:'hurt',chance:15,cd:20,t:8,buff:{damageReduction:25,defensePercent:40}}}],
  ['대지의 분노',{fx:{on:'attack',chance:15,cd:6,dmg:8,n:5,el:'earth',st:'slow'}}]]},
 vampire:{n:'뱀파이어',type:'흡혈, 마나 실드형',mult:[.95,1.05,.7,1.1],dodge:7,grow:[2.8,3.2,2,.4],base:['피의 갈증, 마나 실드',{stat:{lifeSteal:5},perk:{mana:{cap:25,take:30,regen:3}}}],tier:{mana:{cap:1,take:0,regen:.1}},up:[
  ['생명력 흡수 강화',{stat:{lifeSteal:1,attackPercent:6}}],['마나 실드 강화',{perk:{mana:{cap:5,take:3,regen:.3}}}],['처치 시 회복',{stat:{killHeal:1.5,attackPercent:8}}],['초과 회복 보호막',{perk:{overheal:20}}],
  ['불멸의 혈왕',{fx:{on:'attack',chance:8,cd:22,t:10,buff:{attackPercent:50,lifeSteal:1}}}]]},
 ogre:{n:'오우거',type:'체력, 기절형',mult:[1.5,1.15,1.4,.6],dodge:1,grow:[4.5,3,4,.1],base:['묵직한 주먹',{stat:{stunChance:10}}],up:[
  ['체력 강화',{stat:{maxHpPercent:20,attackPercent:8}}],['기절 확률 증가',{stat:{stunChance:8,attackPercent:8}}],['기절 대상 추가 피해',{perk:{stunDamage:40}}],['광역 기절',{fx:{on:'attack',chance:18,cd:6,dmg:2.5,n:5,st:'stun'}}],
  ['거인의 분노',{fx:{on:'attack',chance:12,cd:22,t:11,buff:{attackPercent:60,attackSpeed:30,damageReduction:15}}}]]},
 orc:{n:'오크',type:'광폭화, 치명타형',mult:[1.1,1.3,.8,.9],dodge:3,grow:[3.2,3.8,2.4,.25],base:['광폭화',{stat:{criticalDamage:30},perk:{rage:20}}],up:[
  ['치명타 피해 강화',{stat:{criticalDamage:20}}],['공격력 강화',{stat:{attackPercent:8}}],['광폭화 강화',{perk:{rage:15}}],['광전사의 혼',{fx:{on:'low',chance:100,cd:25,t:8,buff:{attackSpeed:30,lifeSteal:5}}}],
  ['전쟁의 화신',{fx:{on:'crit',chance:10,cd:20,t:8,buff:{attackPercent:25,criticalDamage:25}}}]]},
 darkelf:{n:'다크 엘프',type:'치명타, 관통형',mult:[.75,1.1,.75,1.15],dodge:10,grow:[2,3.5,2,.5],base:['암살자의 눈',{stat:{criticalChance:10,armorPenetration:15}}],up:[
  ['치명타 확률 증가',{stat:{criticalChance:8}}],['방어력 관통 증가',{stat:{armorPenetration:15,maxHpPercent:15}}],['치명타 추가 피해',{stat:{criticalDamage:35}}],['그림자 습격',{stat:{maxHpPercent:20},fx:{on:'crit',chance:20,cd:6,dmg:3,n:1,el:'dark'}}],
  ['죽음의 그림자',{fx:{on:'crit',chance:10,cd:20,t:8,buff:{criticalDamage:60,executeDamage:40,dodgeChance:20,damageReduction:15}}}]]},
 dragon:{n:'드래곤족',type:'화염, 광역형',mult:[1.15,1.35,1.1,.75],dodge:2,grow:[3.5,3.8,3.2,.15],base:['용의 피',{perk:{extra:{fire:.2}}}],up:[
  ['화염 피해 강화',{stat:{fireDamage:15}}],['화염 저항 증가',{stat:{maxHpPercent:8},perk:{fireResist:25}}],['광역 화염 폭발',{fx:{on:'attack',chance:12,cd:6,dmg:1.5,n:5,el:'fire'}}],['용의 숨결',{fx:{on:'attack',chance:12,cd:12,dmg:4,n:5,el:'fire',st:'burn'}}],
  ['고대 용의 힘',{fx:{on:'attack',chance:10,cd:22,t:9,buff:{attackPercent:35,fireDamage:30}}}]]},
 beast:{n:'수인족',type:'고속 연속 공격형',mult:[.95,.9,.8,1.3],dodge:10,grow:[2.8,2.7,2.3,.65],base:['야생의 본능',{stat:{extraHitChance:15}}],up:[
  ['공격속도 증가',{stat:{attackSpeed:15,attackPercent:15}}],['연속 공격 확률 증가',{stat:{extraHitChance:15,attackPercent:15}}],['강화 반격',{stat:{maxHpPercent:20,attackPercent:12},fx:{on:'hurt',chance:30,cd:2,dmg:3,n:3}}],['야수의 본능',{stat:{attackPercent:12},fx:{on:'attack',chance:8,cd:15,t:7,buff:{attackSpeed:35,dodgeChance:12}}}],
  ['야수왕의 각성',{fx:{on:'attack',chance:6,cd:22,t:10,buff:{attackPercent:70,extraHitChance:30,damageReduction:20}}}]]},
 angel:{n:'천족',type:'회복, 보호막형',mult:[1.1,.8,1.1,.9],dodge:5,grow:[3.5,2.3,3.5,.25],base:['천상의 은총',{stat:{statusResistance:20},fx:{on:'tick',chance:100,cd:10,heal:5}}],up:[
  ['회복량 증가',{stat:{healingPower:30,attackPercent:30}}],['보호막 생성',{stat:{attackPercent:25},fx:{on:'tick',chance:100,cd:15,barrier:12}}],['신성 추가 피해',{perk:{extra:{holy:.6}}}],['치명적 피해 방어',{stat:{attackPercent:25},fx:{on:'fatal',chance:100,cd:120,revive:20,inv:1.5}}],
  ['천상의 심판',{fx:{on:'skill',chance:35,cd:8,dmg:9,n:5,el:'holy',heal:4}}]]},
 demon:{n:'마족',type:'스킬 피해형',mult:[.8,1.15,.75,1],dodge:5,grow:[2.3,3.5,2,.35],base:['마력 폭주',{stat:{skillDamage:25},perk:{quickCast:[10,20]}}],up:[
  ['스킬 피해 증가',{stat:{skillDamage:20}}],['쿨타임 감소',{stat:{cooldownReduction:8}}],['스킬 추가 폭발',{fx:{on:'skill',chance:20,cd:4,dmg:2.5,n:5,el:'dark'}}],['지옥불',{stat:{maxHpPercent:20},fx:{on:'skill',chance:20,cd:10,dmg:4,n:5,el:'fire',st:'burn'}}],
  ['마왕의 강림',{fx:{on:'skill',chance:20,cd:22,t:10,buff:{skillDamage:50,attackPercent:20,damageReduction:25}}}]]},
 undead:{n:'언데드',type:'부활, 지속 전투형',mult:[1.2,1.05,1.15,.8],dodge:3,grow:[4,2.8,3.5,.2],base:['죽지 않는 자',{stat:{healingPower:-30},fx:{on:'fatal',chance:100,cd:120,revive:30}}],up:[
  ['체력 증가',{stat:{maxHpPercent:20,attackPercent:12}}],['상태이상 저항',{stat:{statusResistance:30,attackPercent:12}}],['부활 체력 강화',{stat:{attackPercent:12},mod:{revive:20}}],['부활 쿨타임 감소',{stat:{attackPercent:14},mod:{cd:-40}}],
  ['부활 후 전투 강화',{stat:{attackPercent:35},mod:{t:20,buff:{attackPercent:60,damageReduction:20}}}]]}};
const HERO_NAME={human:['아서','로잘린'],elf:['실바르','엘라린'],dwarf:['브롬','힐다'],vampire:['블라드','카밀라'],ogre:['그룸','우르자'],orc:['카르가','샤그라'],darkelf:['제르크','니샤라'],dragon:['이그니스','베르카나'],beast:['라칸','미야'],angel:['세라피온','아리엘라'],demon:['말고르','릴리안'],undead:['모르덴','엘레기아']};
const HERO=Object.fromEntries(Object.keys(HERO_RACE).flatMap(r=>['M','F'].map((sex,i)=>[r+'_'+sex,{id:r+'_'+sex,race:r,sex,n:HERO_NAME[r][i],sexN:['남성','여성'][i]}])));
const HERO_IDS=Object.keys(HERO);
/* first: 처음부터 주는 영웅, unlock: 해금에 필요한 조각(완성 영웅이 겹쳐도 이만큼 준다), need: [이 레벨까지, 다음 레벨에 필요한 조각]
   tiers: 초월 등급의 체력·공격력·방어력 배율, trans: 다음 등급으로 초월할 때 드는 조각, summon: [확률 %, 조각 수(0 = 완성 영웅)] */
const HERO_CFG={first:'human_M',max:100,unlock:30,need:[[10,1],[20,2],[30,3],[40,5],[50,8],[60,12],[70,16],[80,20],[90,25],[99,30]],
 tiers:[1,1.5,2.3,3.5,5.5,8.5],trans:[100,200,400,800,1600],summon:[[60,1],[25,3],[10,5],[4,10],[1,0]]};
