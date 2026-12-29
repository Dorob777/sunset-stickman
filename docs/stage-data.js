/* 스테이지 설계 데이터. 2,000개 스테이지는 아래 표와 성장 공식으로 만들어진다.
   GlobalStageId = (대 - 1) x 100 + (중 - 1) x 10 + 소 */
const GROW={hp:1.012,atk:1.009,def:1.006,gold:1.008,exp:1.007}; // 스테이지마다 곱하는 배율
const BASE={gold:2,exp:4,def:25};                              // 1스테이지 일반 몬스터 한 마리 기준. 체력과 공격력은 index.html의 MOB
/* 월드별 기본 체력, 기본 공격력 배율(20개). 성장률은 그대로 두고 월드마다 난이도를 맞춘다 */
const HARD={hp:[1.2,8,30,80,140,180,200,200,200,200,180,160,140,120,100,85,70,60,50,40],atk:[1,14,50,120,190,230,250,250,250,220,200,180,150,120,100,85,70,60,50,40]};
const STAGES=2000, SPEEDS=[1,2,4];
const BOSS_RULE={time:60,retryAfter:3};                        // 제한시간(게임 시간 초), 실패한 스테이지에 다시 도전하기 전 반복 사냥 횟수
const PACK=5;                                                  // 한 번에 나타나는 몬스터 수
/* 소스테이지 1~10. count: 처치 수, mix: 몬스터 종류 비율, boss: 보스 종류 */
const PLAN=[{count:20,mix:{normal:1}},{count:25,mix:{normal:1}},{count:30,mix:{normal:1}},{count:35,mix:{normal:.6,strong:.4}},{boss:'mid'},
 {count:40,mix:{normal:.5,strong:.5}},{count:45,mix:{strong:1}},{count:50,mix:{strong:.6,elite:.4}},{count:60,mix:{elite:1}},{boss:'boss'}];
/* 최초 클리어 보상. gold: 일반 몬스터 몇 마리 몫, items: 장비 수와 등급 확률표 */
const FIRST={normal:{gold:15,stones:1},mid:{gold:60,stones:8,items:1,grade:'mid'},boss:{gold:150,stones:20,items:1,grade:'boss'},world:{gold:1500,stones:200,items:3,grade:'boss',keys:3}};
/* 월드. sky: 하늘 위, 지평선, 먼 산, 가까운 산, 땅 / tint: 몬스터 색 / el: 몬스터 속성(맞으면 그 상태이상에 걸릴 수 있다)
   prop: 배경 물체 / air: 날리는 것 [모양, 색] / tune: 음악 [으뜸음 Hz, 음계, 분당 박자, 음색]
   mobs: [그림, 이름], mid: 중간 보스, boss: 스테이지 보스, final: 월드 최종 보스 */
const W_=(n,sky,tint,el,prop,air,tune,mobs,mid,boss,final)=>({n,sky:sky.split(' ').map(c=>'#'+c),tint,el,prop,air,tune,mobs,mid,boss,final});
const MAJ=[0,2,4,7,9],MIN=[0,3,5,7,10],DARK=[0,1,5,7,8],DOR=[0,2,3,7,9],WHOLE=[0,2,4,6,8];
const WORLDS=[
W_('초록 평원','4aa3d8 ffe9b8 7fae78 4c7f4e 3b5a32',null,null,'tree',['leaf','#cdea8a'],[262,MAJ,96,'triangle'],[['slime','풀잎 슬라임'],['goblin','들판 고블린'],['wolf','초원 늑대'],['boar','들멧돼지']],['orc','약탈자 오크'],['golem','이끼 골렘'],['demon','평원의 지배자']),
W_('어둠의 숲','1f3a4a 7fae96 2c5a50 173a36 14281f','#2f7a55','dark','pine',['firefly','#d8ff8a'],[220,MIN,84,'triangle'],[['bat','숲 박쥐'],['wolf','그림자 늑대'],['goblin','숲 고블린'],['mage','숲의 주술사']],['spider','덤불 거미'],['orc','고목 수호자'],['spider','어둠의 여왕거미']),
W_('버려진 광산','3a2c28 d8a05a 5a4238 3a2a26 2a1d18','#a5793f',null,'beam',['dust','#e8c98a'],[196,DOR,92,'square'],[['bat','갱도 박쥐'],['goblin','광부 고블린'],['slime','석탄 슬라임'],['skeleton','광부의 해골']],['golem','광석 골렘'],['orc','광산 감독관'],['golem','황금 거신']),
W_('망자의 묘지','2a2f4a 9aa0c8 454a6e 2b2f4c 20222f','#7d8fd0','dark','tomb',['wisp','#a8c4ff'],[185,MIN,72,'sine'],[['skeleton','무덤 해골'],['bat','묘지 박쥐'],['mage','강령술사'],['wolf','망령 늑대']],['spider','묘지기 거미'],['demon','묘지의 망령왕'],['demon','죽음의 군주']),
W_('독의 늪지대','3f5a2e c8d67a 5a7a3a 3a5228 28381c','#79c02f','poison','reed',['bubble','#a8f04a'],[207,DARK,80,'sawtooth'],[['slime','독 슬라임'],['spider','늪 거미'],['bat','역병 박쥐'],['goblin','늪 고블린']],['spider','맹독 거미'],['slime','거대 독덩이'],['spider','역병의 어머니']),
W_('붉은 사막','e0693a ffd890 c8783f 96502a 6e3a20','#e08a3c','fire','cactus',['dust','#ffe0a0'],[233,DARK,100,'triangle'],[['boar','사막 멧돼지'],['goblin','모래 도적'],['skeleton','사막의 미라'],['wolf','모래 늑대']],['orc','사막 전사'],['spider','모래 여왕'],['golem','태양의 거신']),
W_('얼어붙은 산맥','5a9ad0 eafaff a0c8e0 6a9ac0 c8dcea','#6ac8ff','cold','pine',['snow','#ffffff'],[294,MAJ,76,'sine'],[['wolf','서리 늑대'],['slime','얼음 슬라임'],['bat','눈보라 박쥐'],['boar','설원 멧돼지']],['golem','빙하 골렘'],['orc','서리 거인'],['golem','얼음 산의 왕']),
W_('화염의 협곡','6a1a14 ff9a3c 8a2a1a 541812 3a0f0c','#ff5a24','fire','spike',['ember','#ffb03c'],[165,DARK,120,'sawtooth'],[['slime','용암 슬라임'],['boar','화염 멧돼지'],['bat','불꽃 박쥐'],['mage','화염술사']],['demon','협곡 악마'],['golem','용암 골렘'],['demon','불의 군주']),
W_('잊혀진 왕국','a5446f ffb59a 8f4a72 5c2a58 43233f','#b08ad8',null,'pillar',['leaf','#ffc8d8'],[247,MIN,88,'triangle'],[['skeleton','왕국 병사'],['mage','궁정 마법사'],['goblin','보물 사냥꾼'],['wolf','왕의 사냥개']],['orc','몰락한 기사단장'],['golem','성문 수호석'],['demon','잊혀진 왕']),
W_('용의 둥지','8a3a1a ffd06a a05030 6a3020 4a2218','#d8402c','fire','spike',['ember','#ffe27a'],[175,MIN,112,'sawtooth'],[['bat','새끼 비룡'],['boar','용비늘 멧돼지'],['wolf','둥지 늑대'],['mage','용 숭배자']],['spider','알지기 거미'],['demon','용인 전사'],['demon','고룡 바르칸']),
W_('심해의 신전','0a3a5a 4ac8c8 146a80 0c4860 0a3044','#2fb8c8','cold','coral',['bubble','#b8fff4'],[220,WHOLE,68,'sine'],[['slime','해파리 슬라임'],['spider','심해 게'],['skeleton','익사한 병사'],['mage','인어 주술사']],['spider','가시 갑각류'],['golem','산호 거신'],['spider','심해의 크라켄']),
W_('천둥의 고원','3a3f7a d8d0ff 5a5f9a 3c4078 2c2f54','#f0d84a','lightning','spike',['spark','#fff6a0'],[262,DOR,124,'square'],[['bat','번개 박쥐'],['wolf','폭풍 늑대'],['boar','전기 멧돼지'],['goblin','고원 고블린']],['orc','천둥 전사'],['golem','피뢰석 골렘'],['orc','폭풍의 왕']),
W_('수정 동굴','4a2f8a e0b0ff 7a4fc0 503490 34205e','#c07aff','cold','crystal',['spark','#f4d0ff'],[330,WHOLE,84,'sine'],[['slime','수정 슬라임'],['bat','프리즘 박쥐'],['skeleton','수정 해골'],['mage','보석술사']],['spider','수정 거미'],['golem','수정 골렘'],['golem','만화경의 핵']),
W_('악마의 성채','2a0a1c d8344a 5a1230 380a20 240814','#c81e3c','dark','tower',['ember','#ff5a6a'],[147,DARK,116,'sawtooth'],[['mage','흑마법사'],['bat','지옥 박쥐'],['skeleton','저주받은 기사'],['wolf','지옥 사냥개']],['orc','성채 문지기'],['demon','악마 장군'],['demon','성채의 마왕']),
W_('천공의 도시','6ac0ff fff6d8 c8e0f4 90b8e0 e0d8c0','#ffe08a','holy','pillar',['feather','#ffffff'],[349,MAJ,92,'triangle'],[['bat','천공 비행체'],['mage','하늘 사제'],['skeleton','빛의 병사'],['wolf','구름 늑대']],['golem','하늘 골렘'],['orc','천공 수호장'],['demon','타락한 대천사']),
W_('시간의 미궁','2f4a4a f0d890 5a7a6a 3a5450 283a38','#d8b04a','lightning','gear',['spark','#ffe0a0'],[277,DOR,60,'square'],[['goblin','태엽 고블린'],['skeleton','멈춘 병사'],['slime','모래시계 슬라임'],['mage','시간술사']],['spider','태엽 거미'],['golem','시계탑 거신'],['demon','시간의 감시자']),
W_('공허의 심연','0a0618 7a3ad8 24124a 170b32 0e0720','#7a2af0','dark','crystal',['wisp','#c89aff'],[139,WHOLE,56,'sine'],[['slime','공허 덩어리'],['bat','심연의 눈'],['mage','공허 추종자'],['wolf','형체 없는 짐승']],['demon','공허 사도'],['spider','심연 포식자'],['demon','공허의 눈']),
W_('고대 신들의 전장','7a5a2a fff0b0 a8843c 74562a 54401f','#ffd24a','holy','pillar',['ember','#fff0a0'],[196,MAJ,108,'sawtooth'],[['skeleton','고대 병사'],['boar','전쟁 멧돼지'],['wolf','신들의 늑대'],['goblin','전장 약탈자']],['orc','신의 투사'],['golem','신상 거인'],['orc','전쟁의 신']),
W_('혼돈의 차원','3a0a5a ff5ab8 6a1a8a 3c1060 220a3a','#ff4ad0','chaos','crystal',['spark','#ff9ae0'],[156,DARK,132,'square'],[['slime','뒤틀린 슬라임'],['mage','혼돈술사'],['bat','차원 박쥐'],['boar','뒤틀린 야수']],['spider','차원 거미'],['demon','혼돈의 기사'],['demon','혼돈의 화신']),
W_('종말의 왕좌','14060a ff3a2a 3a0c10 240609 160406','#8a1018','dark','tower',['ember','#ff8a4a'],[131,DARK,100,'sawtooth'],[['skeleton','종말의 기사'],['mage','종말의 사제'],['wolf','멸망의 사냥개'],['boar','재앙의 야수']],['golem','왕좌의 거신'],['demon','종말의 집행자'],['demon','종말의 왕'])];
