/* 영웅 궁극기: 게이지, 발동, 효과, 버튼. 수치는 pet-data.js의 ULTCFG, ULT.
   S.ult={gauge 0~100, on: 진행 중인 궁극기의 영웅, left: 남은 시간, uses, log}. 게이지는 모든 영웅이 함께 쓴다. 자동 발동은 없고 버튼(castUlt)으로만 나간다 */
const freshUlt=()=>({gauge:0,on:null,left:0,uses:0,log:[]});
let ult=null,ultIn=null; // ult: 진행 중 {id,t,T,amp,q:[{at,f}]}. ultIn: 던전에 들어올 때의 게이지
const ultTier=o=>ULTCFG.tiers[o.g]*(1+ULTCFG.levelGrowth*(o.lv-1)),ultSoft=o=>ULTCFG.supportTiers[o.g]*(1+ULTCFG.supportGrowth*(o.lv-1));
/* 성장을 반영한 실제 수치. D.attack에 이미 든 영웅 성장과는 별개로 궁극기 자체의 배율만 키운다 */
function ultInfo(id,o=heroOf(id)){const u=ULT[id],k=ultTier(o),s=ultSoft(o),C=ULTCFG.caps,lim=(n,v)=>Math.min(C[n]??1/0,v);
 return{...u,hits:u.hits??1,dmg:(u.dmg??0)*k,k,amp:u.amp&&Object.fromEntries(Object.entries(u.amp).map(([n,v])=>[n,n==='taken'?v:lim(n,v*s)])),heal:u.heal?lim('heal',u.heal*s):0,inv:u.inv?Math.min(ULTCFG.ultimateMaxInvincibilityDuration,u.inv*s):0,drag:u.drag?Math.min(50,u.drag*s):0,
  dot:u.dot&&[u.dot[0],u.dot[1]*k,u.dot[2]],dot2:u.dot2&&[u.dot2[0],u.dot2[1]*k,u.dot2[2]],army:u.army}}

/* ---------- 게이지 ---------- */
/* 궁극기가 도는 동안과 궁극기로 쓰러뜨린 적은 채우지 않는다 */
function chargeUlt(x,byUlt){if(ult||byUlt&&!ULTCFG.ultimateChargeFromUltimateKills)return;S.ult.gauge=Math.min(ULTCFG.ultimateGaugeMax,S.ult.gauge+x)}
/* 던전 보스: 최대 체력의 10%를 처음 깎을 때마다. 궁극기로 깎은 몫은 지나간 것으로만 친다 */
function chargeBoss(e,byUlt){const n=Math.min(Math.round(1/ULTCFG.bossStep),Math.floor((1-Math.max(0,e.hp)/e.max)/ULTCFG.bossStep+1e-9)),was=e.step??0;if(n>was){e.step=n;chargeUlt((n-was)*ULTCFG.bossStepCharge,byUlt)}}
/* 던전에서 지거나 나오면 안에서 모은 게이지는 사라진다. 들어갔다 나오기를 되풀이해 채울 수 없다 */
const ultEnter=()=>ultIn=S.ult.gauge,ultLeave=won=>{if(ultIn!=null&&!won)S.ult.gauge=Math.min(S.ult.gauge,ultIn);ultIn=null};
const ultReady=()=>S.ult.gauge>=ULTCFG.ultimateGaugeMax&&!ult&&down<=0&&foes.some(e=>e.x<view());

/* ---------- 발동 ---------- */
function castUlt(){if(!ultReady())return false;const id=S.hero.on,old=S.ult;
 S.ult={...old,gauge:0,uses:old.uses+1,on:id,left:ULT[id].t??1.4,log:[...old.log,{t:Date.now(),id,stage:S.stage}].slice(-ULTCFG.history)};
 if(!save()){S.ult=old;toast('저장 공간에 문제가 있어 궁극기를 쓰지 못했어요');return false}
 startUlt(id);return true}
function startUlt(id,left){
 const u=ultInfo(id),T=u.t??1.4,again=left!=null;ult={id,u,t:left??T,T,amp:u.amp,q:[]};
 if(!again){const F=u.fx,see=()=>foes.filter(e=>e.x<view()+10);
  if(u.clean)hst={};if(u.heal)heal(u.heal);noteT=0;shake=.6;play('ultimate');for(const f of F)addVfx(f,see(),1.6);addVfx(['ult',F[0][1]],[],1);ultSound(id);voice('skill');
  /* 타격은 짧은 간격으로 나눠 넣는다. 적 하나를 노리는 궁극기는 보스를 먼저, 쓰러지면 다음 적을 친다 */
  if(u.dmg)for(let i=0;i<u.hits;i++)ult.q.push({at:T-.3-i*.07,f:()=>{const l=see();if(!l.length)return;const a=u.all||u.last&&i===u.hits-1?l:[l.find(e=>e.boss)??l.reduce((a,b)=>b.x<a.x?b:a)];if(i&&i%3===0||a.length>1)addVfx(F[i%F.length],a,1.3);
   for(const e of a){strike(e,u.dmg,{ult:true,proc:true,el:ULT_EL[id]??D.weapon,pen:u.pen,flat:true,nocrit:!u.crit});if(u.st)inflict(e,u.st[0],u.st[1]);for(const d of[u.dot,u.dot2])if(d)inflict(e,d[0],d[2],d[1]/STATUS[d[0]].dps,true)}shake=.3}});
  if(u.army){allies=allies.filter(a=>a.id!=='ULT');for(let i=0;i<u.army;i++)allies.push({id:'ULT',k:'bone',ult:true,el:'dark',dmg:ULT_ARMY.dmg*u.k,every:ULT_ARMY.every,i,t:ULT_ARMY.t,a:.3+i*.15,sw:0})}
  if(u.hold||u.drag)for(const e of see())if(!e.boss){e.st.stun={t:u.hold,n:1,d:0,a:0}}else if(!(e.b&&Math.random()*100<e.b.q.res))e.drag={t:T,v:1-u.drag/100}}
 if(u.inv)inv=Math.max(inv,ult.t*u.inv/T);recalc()}
/* 시간은 달리는 동안에도 흐른다. 타격은 적이 있을 때 step이 부른다 */
function ultTick(dt){if(!ult)return;ult.t-=dt;S.ult.left=Math.max(0,ult.t);if(ult.t<=0)stopUlt()}
function ultHits(){if(ult)while(ult?.q.length&&ult.t<=ult.q[0].at)ult.q.shift().f()}
function stopUlt(){if(!ult)return;ult=null;S.ult.on=null;S.ult.left=0;allies=allies.filter(a=>!a.ult);recalc()}
/* 앱을 껐다 켜면 남은 시간만큼 이어진다. 게이지는 이미 쓴 상태로 저장되어 있다 */
const resumeUlt=()=>{const {on,left}=S.ult;if(on&&on===S.hero.on&&left>0&&ULT[on].t)startUlt(on,left);else{S.ult.on=null;S.ult.left=0}};
const ULT_EL={human_M:'holy',elf_M:'wind',dwarf_M:'earth',vampire_F:'dark',ogre_F:'earth',orc_F:'physical',darkelf_M:'dark',dragon_M:'fire',beast_F:'cold',angel_M:'holy',demon_F:'fire'};
function loadUlt(s,d,ok){const x=d.ult;if(!x||typeof x!=='object')return;if(ok(x.gauge))s.ult.gauge=Math.min(ULTCFG.ultimateGaugeMax,x.gauge);if(ok(x.uses))s.ult.uses=Math.floor(x.uses);if(Object.hasOwn(ULT,x.on??'')&&ok(x.left)){s.ult.on=x.on;s.ult.left=Math.min(x.left,ULT[x.on].t??0)}if(Array.isArray(x.log))s.ult.log=x.log.slice(-ULTCFG.history)}

/* ---------- 연출 ---------- */
VFX.ult=(v,p)=>{const V=view();g.globalAlpha*=.5*(1-p);g.fillStyle=v.c;g.fillRect(-9,-320,V+18,340);g.globalAlpha=1-p;for(let i=0;i<14;i++){const a=i*.449+v.s,r=30+p*260;g.save();g.translate(HX,-50);g.rotate(a);g.fillStyle=i%2?v.c:'#fff';g.beginPath();g.moveTo(r*.4,0);g.lineTo(r,-5*(1-p));g.lineTo(r*1.25,0);g.lineTo(r,5*(1-p));g.fill();g.restore()}for(let i=0;i<4;i++)crescent(HX+60+i*38,-60-i%2*34,(50+p*60)*(1-i*.08),-.9+i*.55+p,i%2?'#fff':v.c)};
/* 도는 동안 주인공을 감싸는 기운 */
function drawUltAura(){if(!ult)return;const c=ult.u.fx[0][1],k=Math.min(1,ult.t),q=clock*2.4;g.save();g.globalAlpha=(.55+.15*Math.sin(q*4))*k;glow(HX,-46,72,c);g.fillStyle=c;for(let i=0;i<7;i++){const y=(q*46+i*31)%105;g.globalAlpha=k*(1-y/105)*.9;g.fillRect(HX-30+i*10,-y,3,13)}
 g.globalAlpha=k*.9;g.strokeStyle=c;g.lineWidth=3;g.setLineDash([12,7]);g.lineDashOffset=-q*20;g.beginPath();g.ellipse(HX,0,46,10,0,0,7);g.stroke();g.setLineDash([]);g.restore();
 if(ult.T>3)bar(HX-24,-heroTop()-9,48,ult.t/ult.T,'#ffc821')}
/* 컷인: 기울어진 띠에 영웅 얼굴과 궁극기 이름이 지나간다 */
function drawCutin(){if(!ult)return;const e=ult.T-ult.t,T=1.1;if(e>T||calm&&e>.8)return;const V=view(),k=Math.min(1,e/.14,(T-e)/.2),y=-226,h=74,id=ult.id,o=pupImg(id+'_p'),c=ult.u.fx[0][1];
 g.save();g.beginPath();g.moveTo(-9,y+16);g.lineTo(V+9,y);g.lineTo(V+9,y+h*k);g.lineTo(-9,y+16+h*k);g.closePath();
 if(PASS==='normal'){g.globalCompositeOperation='destination-out';g.fill();return g.restore()}
 const q=g.createLinearGradient(0,0,V,0);q.addColorStop(0,'#12060c');q.addColorStop(.55,c);q.addColorStop(1,'#12060c');g.fillStyle=q;g.fill();g.save();g.clip();g.globalAlpha=.35;g.fillStyle='#fff';for(let i=0;i<9;i++)g.fillRect((hash(i,1)*V*1.4+clock*600*(1+hash(i,2)))%(V*1.4)-60,y+hash(i,3)*(h+16),70,1.6);g.globalAlpha=1;
 if(o)g.drawImage(o.i,mix(-140,-6,ease(Math.min(1,e/.2)))+e*10,y-24,140,140);g.restore();g.lineWidth=2.5;g.strokeStyle='#ffe9a8';g.stroke();g.restore();text(ult.u.n,V*.68,y+h*.62,25,'#fff1dc')}
/* 영웅마다 높이와 음색이 다르다: 낮은 충격음, 올라가는 울림, 마무리 화음 */
function ultSound(id){if(!S.sound||!ac||ac.state!=='running')return;const t=ac.currentTime,n=HERO_IDS.indexOf(id),f=110*2**(n%12/12),w=['sawtooth','square','triangle'][n%3];
 tone_(t,f*1.5,.3,.5,.13,'sawtooth');tone_(t+.05,f*2,4,.45,.05,w);for(const k of n%2?[4,5,6]:[4,4.76,6])tone_(t+.35,f*k,1,.8,.035,'triangle')}

/* ---------- 화면 ---------- */
const ultIcon=(id,c='#fff')=>`<svg viewBox="0 0 40 40" aria-hidden="true" fill="${ULT[id].fx[0][1]}66" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ULT[id].i}</svg>`;
function ultText(id,o){const u=ultInfo(id,o),L=[],s=v=>v.toFixed(1)+'초',f=x=>Math.round(x*100).toLocaleString()+'%';
 if(u.dmg)L.push(`${u.all?'화면의 모든 적':'보스 우선, 적 하나'}에게 공격력의 ${f(u.dmg)}${u.hits>1?` x ${u.hits}회`:''} 피해${u.last?' (마지막 타격은 모든 적)':''}${u.pen?`, 방어력 ${u.pen}% 추가 관통`:''}`);
 if(u.army)L.push(`해골 기사 ${u.army}명을 ${ULT_ARMY.t}초 동안 소환. 한 번 공격에 공격력의 ${f(ULT_ARMY.dmg*u.k)}`);
 if(u.st)L.push(`${STATUS[u.st[0]].n} ${u.st[1]}초`);for(const d of[u.dot,u.dot2])if(d)L.push(`${STATUS[d[0]].n}: ${d[2]}초 동안 초당 공격력의 ${f(d[1])}`);
 if(u.inv)L.push(`${s(u.inv)} 동안 무적`);if(u.heal)L.push(`최대 체력의 ${pc(u.heal)} 회복`);if(u.clean)L.push('나쁜 상태이상 해제');if(u.hold)L.push(`일반 몬스터를 ${u.hold}초 동안 정지, 보스 공격속도 -${pc(u.drag)}`);
 if(u.amp)L.push(`${s(u.t)} 동안 `+Object.entries(u.amp).map(([k,v])=>k==='taken'?`받는 피해 +${v}%`:`${petStat(k)} +${pc(v)}`).join(', '));return L}
const ultHTML=id=>{const o=heroOf(id);return`<h3>궁극기</h3><div class="hd" style="--c:${ULT[id].fx[0][1]}"><div class="pic up_">${ultIcon(id)}</div><div><b>${ULT[id].n}</b><br><small>${ultText(id,o).join('<br>')}</small></div></div><p><small>적을 쓰러뜨려 게이지를 100%까지 모으면 버튼으로 직접 써요. 영웅 레벨과 초월 등급이 오르면 강해져요.</small></p>`};
let ultKey='';
function ultUI(){const id=S.hero.on,b=$('ult');if(ultKey!==id){ultKey=id;b.innerHTML=`<i></i><span>${ultIcon(id)}</span><b></b><small></small>`;b.style.setProperty('--u',ULT[id].fx[0][1])}
 const x=ult?Math.max(0,ult.t/ult.T*100):Math.floor(S.ult.gauge),full=!ult&&S.ult.gauge>=ULTCFG.ultimateGaugeMax;b.style.setProperty('--p',x+'%');put(b.children[2],ult?Math.ceil(ult.t)+'초':full?'':x+'%');put(b.children[3],full?'ULTIMATE READY':ULT[id].n);
 b.className=full?'full':ult?'live':'';b.disabled=!full;b.setAttribute('aria-label',`궁극기 ${ULT[id].n}, ${ult?'사용 중':full?'준비 완료':x+'%'}`)}
const ultInit=()=>$('ult').onclick=()=>{if(!castUlt()&&S.ult.gauge>=ULTCFG.ultimateGaugeMax&&!ult)toast('적이 나타나면 쓸 수 있어요');ultUI()};
