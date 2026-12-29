/* 상위 능력치: 해금, 비용, 구매, 화면. 모든 영웅이 함께 쓴다. S.lv에 레벨, S.open에 해금 상태, S.qty에 한 번에 살 수량 */
const UPGRADE={superCriticalUnlockRate:1,superCriticalRatePerLevel:.001,superCriticalRateMaxLevel:1000,superCriticalBaseMultiplier:2,superCriticalDamagePerLevel:.01,
 doubleSlashUnlockAttackLevel:1000,doubleSlashRatePerLevel:.001,doubleSlashMaxLevel:1000,doubleSlashHitCount:2,tripleSlashUnlockDoubleRate:1,tripleSlashRatePerLevel:.001,tripleSlashMaxLevel:1000,tripleSlashHitCount:3,
 powerStrikeUnlockAttackLevel:5000,powerStrikeBonusPerLevel:.005,kingsHeartUnlockHPLevel:1000,kingsHeartBonusPerLevel:.005,slashDamagePerHit:1,
 allowRecursiveSlash:false,accountSharedUpgrades:true, // 규칙 기록용. 추가 타격은 basicHit에서 한 번만 정하므로 다시 부르지 않는다
 cost:{DoubleSlashLevel:[1e4,.008],TripleSlashLevel:[1e5,.008],SuperCriticalRateLevel:[2e4,.008],SuperCriticalDamageLevel:[2e4,.003],PowerStrikeLevel:[5e5,.002],KingsHeartLevel:[1e4,.002]}, // [첫 비용, 레벨당 증가율]
 levelGuard:1e5,            // 상한 없는 능력치의 계산 한계. 비용이 10^90 골드를 넘어 실제로는 닿지 않는다
 fineFrom:90,fineSteps:50}; // 기본 공격력과 체력은 이 레벨부터 예전 한 레벨을 50칸으로 나눈다. 골드당 얻는 힘은 예전과 같다
const fineLv=l=>l<=UPGRADE.fineFrom?l:UPGRADE.fineFrom+(l-UPGRADE.fineFrom)/UPGRADE.fineSteps;
const toFine=l=>l<=UPGRADE.fineFrom?l:UPGRADE.fineFrom+(l-UPGRADE.fineFrom)*UPGRADE.fineSteps; // 예전 저장의 레벨을 같은 힘의 새 레벨로
const pct1=v=>+(v*100).toFixed(1)+'%',svg=(c,s)=>`<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const ARC=(x,y)=>`<path d="M${x} ${y}q18-3 24-20q2 24-24 20z" fill="currentColor"/>`;
/* v: 레벨의 효과, open: 해금 묶음, c: 색 */
const ADV=[
 {k:'SuperCriticalRateLevel',n:'극 치명타 확률',open:'SuperCritical',max:UPGRADE.superCriticalRateMaxLevel,v:l=>Math.min(1,l*UPGRADE.superCriticalRatePerLevel),f:pct1,c:'#e8433f',i:'<circle cx="20" cy="20" r="11"/><path d="M20 3v10M20 27v10M3 20h10M27 20h10"/>'},
 {k:'SuperCriticalDamageLevel',n:'극 치명타 피해',open:'SuperCritical',max:UPGRADE.levelGuard,v:l=>UPGRADE.superCriticalBaseMultiplier+l*UPGRADE.superCriticalDamagePerLevel,f:pct1,c:'#e8433f',i:'<path d="M20 3l4 10 11-5-5 11 8 5-11 2 1 11-8-7-8 7 1-11-11-2 8-5-5-11 11 5z" fill="#ffb03c"/>'},
 {k:'DoubleSlashLevel',n:'더블 슬래쉬',open:'DoubleSlash',max:UPGRADE.doubleSlashMaxLevel,v:l=>Math.min(1,l*UPGRADE.doubleSlashRatePerLevel),f:pct1,c:'#2f7fe8',i:ARC(5,28)+ARC(11,36)},
 {k:'TripleSlashLevel',n:'트리플 슬래쉬',open:'TripleSlash',max:UPGRADE.tripleSlashMaxLevel,v:l=>Math.min(1,l*UPGRADE.tripleSlashRatePerLevel),f:pct1,c:'#9a45e8',i:ARC(3,24)+ARC(8,31)+ARC(13,38)},
 {k:'PowerStrikeLevel',n:'세게치기',open:'PowerStrike',max:UPGRADE.levelGuard,v:l=>1+l*UPGRADE.powerStrikeBonusPerLevel,f:v=>'기본 공격력 +'+pct1(v-1),c:'#ed7823',i:'<path d="M7 33L30 6l4 4L11 36z" fill="#ffd9a0"/><path d="M5 24l11 11M24 30l9 6M29 23l8 2"/>'},
 {k:'KingsHeartLevel',n:'왕의 심장',open:'KingsHeart',max:UPGRADE.levelGuard,v:l=>1+l*UPGRADE.kingsHeartBonusPerLevel,f:v=>'최대 체력 +'+pct1(v-1),c:'#d99a10',i:'<path d="M20 37C4 27 7 15 14 15q4 0 6 4q2-4 6-4c7 0 10 12-6 22z" fill="#e8433f" stroke="#a01c24" stroke-width="3"/><path d="M10 13L8 3l7 5 5-6 5 6 7-5-2 10z" fill="#ffc21e" stroke-width="2.5"/>'}];
/* 해금 조건: [이름, 지금 값, 필요한 값, 설명]. 치명타는 기본 업그레이드만 센다 */
const UNLOCK={SuperCritical:['극 치명타',()=>ups('cri'),UPGRADE.superCriticalUnlockRate*100,'기본 치명타 확률 100%'],DoubleSlash:['더블 슬래쉬',()=>S.lv.atk,UPGRADE.doubleSlashUnlockAttackLevel,'기본 공격력 Lv.1,000'],
 TripleSlash:['트리플 슬래쉬',()=>adv('DoubleSlashLevel')*100,UPGRADE.tripleSlashUnlockDoubleRate*100,'더블 슬래쉬 확률 100%'],PowerStrike:['세게치기',()=>S.lv.atk,UPGRADE.powerStrikeUnlockAttackLevel,'기본 공격력 Lv.5,000'],KingsHeart:['왕의 심장',()=>S.lv.hp,UPGRADE.kingsHeartUnlockHPLevel,'기본 체력 Lv.1,000']};
const advOf=k=>ADV.find(u=>u.k===k),adv=k=>advOf(k).v(S.lv[k]);
const advStats=()=>({hpMult:adv('KingsHeartLevel'),superRate:S.open.SuperCritical?adv('SuperCriticalRateLevel'):0,superMult:adv('SuperCriticalDamageLevel'),double:adv('DoubleSlashLevel'),triple:adv('TripleSlashLevel')});
/* 새로 채운 조건을 찾아 영구히 해금한다 */
function checkUnlock(){const l=Object.keys(UNLOCK).filter(k=>!S.open[k]&&UNLOCK[k][1]()>=UNLOCK[k][2]);if(!l.length)return l;
 for(const k of l){S.open[k]=true;for(const u of ADV)if(u.open===k)$('u-'+u.k).classList.add('fresh')}save();toast(`NEW UPGRADE UNLOCKED! ${l.map(k=>UNLOCK[k][0]).join(', ')}`,5);chime(5);return l}

/* ---------- 비용: 레벨별 실제 비용의 누적 합을 필요한 만큼만 만들어 두고, 여러 레벨 값은 두 합의 차이로, MAX는 이진 탐색으로 구한다 ---------- */
const QTY=[1,10,100,1000,'max'],sums={};
const costAt=(u,l)=>{const q=UPGRADE.cost[u.k];if(q)return Math.floor(q[0]*(1+q[1])**l);
 return Math.ceil(u.fine&&l>=UPGRADE.fineFrom?u.base*(1.15**fineLv(l+1)-1.15**fineLv(l))/.15:u.base*1.15**l)};
const cost=u=>costAt(u,S.lv[u.k]),maxLv=u=>u.max??1e4,isOpen=u=>u.open?!!S.open[u.open]:frontier()>=u.at;
const sumTo=(u,l)=>{const a=sums[u.k]??=[0];while(a.length<=l)a.push(a.at(-1)+costAt(u,a.length-1));return a[l]};
/* 지금 고른 수량으로 살 레벨 수와 합계 비용 */
function deal(u,qty=S.qty){const l=S.lv[u.k],left=maxLv(u)-l,b=sumTo(u,l);if(left<=0)return{n:0,c:0};let n=Math.min(left,qty);
 if(qty==='max'){let hi=1;while(hi<left&&sumTo(u,l+hi)-b<=S.gold)hi=Math.min(left,hi*2);let lo=0;if(sumTo(u,l+hi)-b<=S.gold)lo=hi;while(hi-lo>1){const m=(lo+hi)>>1;sumTo(u,l+m)-b<=S.gold?lo=m:hi=m}n=Math.max(1,lo)}
 return{n,c:n===1?costAt(u,l):sumTo(u,l+n)-b}}
const canBuy=u=>{const q=deal(u);return isOpen(u)&&q.n>0&&S.gold>=q.c};
/* 골드 차감과 레벨 상승을 함께 저장한다. 저장이 안 되면 둘 다 되돌린다. 체력은 비율을 지키고(recalc), 오프라인 사냥 속도도 새 초당 피해에 맞춘다 */
function buy(u){const q=deal(u);if(!isOpen(u)||!q.n||S.gold<q.c)return false;
 const old=[S.gold,S.lv[u.k],S.hunt],up=()=>{S.gold-=q.c;S.lv[u.k]+=q.n};
 if(!u.open){up();recalc();return true}
 rehunt(up,huntDps);if(save())return true;[S.gold,S.lv[u.k],S.hunt]=old;recalc();return false}
function loadUp(s,d,ok){for(const u of[...UPS,...ADV])if(ok(d.lv?.[u.k])){const l=Math.floor(d.lv[u.k]);s.lv[u.k]=Math.min(maxLv(u),u.fine&&!d.open?toFine(l):l)} // open이 없으면 레벨을 나누기 전의 저장
 for(const k in UNLOCK)if(d.open?.[k]===true)s.open[k]=true;if(QTY.includes(d.qty))s.qty=d.qty}

/* ---------- 타격 표현 ---------- */
const SLASH={double:['double','#4aa8ff'],triple:['triple','#b061ff']};
VFX.double=(v,p)=>slashes(v,p,2);VFX.triple=(v,p)=>slashes(v,p,3);
function slashes(v,p,n){for(const [x,y] of v.xs)for(let i=0;i<n;i++)if(p>i*.22){const a=-.95+i*.75;crescent(x-6+i*4,y-8+i*7,42,a,v.c);crescent(x-6+i*4,y-8+i*7,27,a,'#fff')}}
function slashFx(e,n){const q=n>2?SLASH.triple:SLASH.double;if(!vfx.some(v=>v.k===q[0]&&v.t<.15))addVfx(q,[e],1)}
let critAt=0;
/* 치명타는 짧고 높은 소리, 극 치명타는 낮게 깔리는 폭발음 */
function critSound(big){if(!S.sound||!ac||ac.state!=='running'||ac.currentTime<critAt)return;const t=ac.currentTime;critAt=t+(big?.3:.16);
 for(const [f,to,v,type] of big?[[190,38,.16,'sawtooth'],[1500,420,.05,'square']]:[[1150,700,.03,'triangle']]){const o=ac.createOscillator(),a=ac.createGain(),d=big?.28:.08;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}}

/* ---------- 화면 ---------- */
const advCards=()=>`<h2 class="wide">상위 능력치</h2>`+ADV.map(u=>`<button id="u-${u.k}" class="adv" style="--c:${u.c};color:${u.c}"><b>${u.n}</b><small></small><small></small><small></small><i><s></s></i>${svg(u.c,u.i)}</button>`).join('');
const qtyRow=()=>`<div id="qty" class="wide" role="group" aria-label="한 번에 올릴 레벨">${QTY.map(q=>`<button data-q="${q}">${q==='max'?'MAX':'+'+q.toLocaleString()}</button>`).join('')}</div>`;
function advUI(){checkUnlock();for(const b of $('qty').children)b.setAttribute('aria-pressed',b.dataset.q===String(S.qty));
 for(const u of ADV){const b=$('u-'+u.k),[,lv,val,c,g]=b.children,l=S.lv[u.k],lock=!isOpen(u),q=lock?{n:0}:deal(u),[,cur,need,text]=UNLOCK[u.open],x=cur();
  b.classList.toggle('lock',lock);g.firstChild.style.width=Math.min(100,(lock?x/need:u.max<UPGRADE.levelGuard?l/u.max:0)*100)+'%';b.setAttribute('aria-disabled',lock||!q.n||S.gold<q.c);
  put(lv,lock?'🔒':'Lv.'+l.toLocaleString());put(val,lock?'해금: '+text:u.f(u.v(l))+(q.n?` → ${u.f(u.v(l+q.n)).replace(/^.*\+/,'+')}`:''));
  put(c,lock?`진행 ${+x.toFixed(2)>=1000?Math.floor(x).toLocaleString():+x.toFixed(1)} / ${need.toLocaleString()}`:q.n?`+${q.n.toLocaleString()} · ${fmt(q.c)} 골드`:'최대 레벨')}}
