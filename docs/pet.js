/* 펫: 능력치, 전투, 소환, 합성, 자동 장착, 그림, 화면. 수치는 pet-data.js. 바꾸는 처리는 모두 복사본을 고쳐 한 번에 저장하고, 저장이 안 되면 전부 되돌린다.
   S.pet={items:[{id, sp 종류, r 등급 0~5, lock, fav, isNew, t, src}], slots:[id|null x5], mode, top, pulls, fusions, sums 소환 기록, fuses 합성 기록} */
const freshPet=()=>({items:[],slots:Array(PETCFG.maxEquippedPets).fill(null),mode:'all',top:4,pulls:0,fusions:0,sums:[],fuses:[]});
const petById=id=>S.pet.items.find(p=>p.id===id);
const deck=()=>S.pet.slots.map(petById).filter(Boolean),deckOn=p=>S.pet.slots.includes(p.id);
const makePet=(r,src,sp=PET_IDS[Math.floor(Math.random()*PET_IDS.length)])=>({id:newId(),sp,r,lock:false,fav:false,isNew:true,t:Date.now(),src});
const petName=p=>PETS[p.sp].n,petSrc=sp=>`pets/pet_${String(PETS[sp].no).padStart(3,'0')}.png`;

/* 종류와 등급이 같으면 능력도 같다. 처음 물을 때 한 번 계산해 둔다 */
const petMemo={};
function petInfo({sp,r}){return petMemo[sp+r]??=(()=>{
 const q=PETS[sp],e=q.e,C=PETCFG,A=q.type==='atk',up=(A?C.petAttackRarityMultipliers:C.petSupportRarityMultipliers)[r],os=C.optionScale[r],ss=C.specialScale[r],o={},amp={},lines=[];
 const num=x=>+x.toFixed(2),add=(k,v)=>amp[k]=num((amp[k]??0)+v);
 const opt=k=>{const v=num(PET_OPT[k][1]*os);A?o[k]=(o[k]??0)+v:add(k,v);lines.push(`${PET_OPT[k][0]} +${v}%`)};
 for(const k in e.amp)add(k,e.amp[k]*up);
 if(r>0)opt(q.opt[0]);if(r>1)opt(q.opt[1]);
 const sp_=r>2?q.sp[1]:{},x={};
 if(r>2){for(const k in sp_)if(k==='st')x.st=[sp_.st[0],num(sp_.st[1]*Math.sqrt(ss)),num(Math.min(100,sp_.st[2]*ss))];else if(k==='dot')x.dot=[sp_.dot[0],sp_.dot[1]*ss,sp_.dot[2]];else if(k==='boss')x.boss=num(sp_.boss*ss);else add(k,sp_[k]*ss);
  lines.push(`${q.sp[0]}: ${x.st?`${pc(x.st[2])} 확률로 ${STATUS[x.st[0]].n} ${x.st[1]}초`:x.dot?`${STATUS[x.dot[0]].n} 피해 추가(초당 공격력 ${Math.round(x.dot[1]*up*100)}%)`:x.boss?`보스에게 피해 +${x.boss}%`:Object.keys(sp_).map(k=>`${petStat(k)} +${pc(sp_[k]*ss)}`).join(', ')}`)}
 if(r>3)opt(q.opt[2]);
 if(r>4){for(const k in q.aura)add(k,q.aura[k]);lines.push(`유물 오라: ${Object.keys(q.aura).map(k=>`${petStat(k)} +${pc(q.aura[k])}`).join(', ')}`)}
 const i={q,r,up,amp,lines,cd:(e.cd??0)*(1-(o.cd??0)/100),hit:null,act:null};
 if(A){const w=1+(o.dot??0)/100,dots=[e.dot,x.dot].filter(Boolean).map(d=>[d[0],d[1]*up*w,d[2]]),same=dots.length>1&&dots[0][0]===dots[1][0];
  i.hit={dmg:e.dmg*up*(1+(o.dmg??0)/100),hits:e.hits??1,n:(e.n??99)+(e.n>1?Math.floor((o.range??0)/20):0),range:(e.range??0)*(1+(o.range??0)/100),pen:o.pen??0,boss:x.boss??0,st:x.st,dots:same?[[dots[0][0],dots[0][1]+dots[1][1],Math.max(dots[0][2],dots[1][2])]]:dots,el:q.el}}
 else if(e.act)i.act={k:e.act,t:e.t??0,heal:(e.heal??0)*up,barrier:(e.barrier??0)*up,hot:(e.hot??0)*up,buff:e.buff&&Object.fromEntries(Object.entries(e.buff).map(([k,v])=>[k,num(v*up)]))};
 return i})()}
const petStat=k=>PET_OPT[k]?.[0]??({physCut:'받는 물리 피해 감소',rarityLuck:'높은 등급 드롭 확률'}[k]??OPT(k).n);
function petSkillText(p){const i=petInfo(p),e=i.q.e,h=i.hit,a=i.act,f=x=>pc(+x.toFixed(2));
 if(h)return`${h.n>50?h.range?'앞쪽 범위의 적':'화면의 모든 적':h.n>1?`최대 ${h.n}명`:'적 하나'}에게 공격력의 ${Math.round(h.dmg*100)}%${h.hits>1?` x ${h.hits}회`:''} ${elText(h.el)} 피해${h.dots.map(d=>`, ${d[2]}초 동안 초당 ${Math.round(d[1]*100)}% ${STATUS[d[0]].n}`).join('')} (${i.cd.toFixed(1)}초마다)`;
 if(a)return[a.heal&&`최대 체력의 ${f(a.heal)} 회복`,a.barrier&&`최대 체력의 ${f(a.barrier)} 보호막`,a.hot&&`${a.t}초 동안 초당 최대 체력의 ${f(a.hot)} 회복`,a.buff&&`${a.t}초 동안 ${Object.entries(a.buff).map(([k,v])=>`${petStat(k)} +${f(v)}`).join(', ')}`].filter(Boolean).join(', ')+` (${i.cd}초마다)`;
 return Object.keys(e.amp).map(k=>`${petStat(k)} +${f(e.amp[k]*i.up)}`).join(', ')+' (장착하는 동안)'}

/* ---------- 주인공에게 주는 효과 ----------
   같은 효과를 모두 더하고 상한을 적용한 뒤, calc가 마지막에 한 번 곱한다. avg면 자동 발동 버프를 평균 가동률로 넣는다(자동 장착, 오프라인 사냥 속도 계산용) */
let petBuffs=[],petCd={},petHot=[],petSw={};
const petSum=list=>{const o={};for(const a of list)for(const k in a)o[k]=(o[k]??0)+a[k];for(const k in PETCFG.caps)if(o[k]>PETCFG.caps[k])o[k]=PETCFG.caps[k];return o};
function petBonus(l,avg,live=[]){const i=l.map(petInfo),b=[...i.map(x=>x.amp),...live.map(x=>x.s)];if(avg)for(const x of i)if(x.act?.buff)b.push(Object.fromEntries(Object.entries(x.act.buff).map(([k,v])=>[k,v*Math.min(1,x.act.t/x.cd)])));
 const o=petSum(b);o.hits=i.filter(x=>x.hit).map(x=>({...x.hit,cd:x.cd,dot:x.hit.dots.reduce((a,d)=>a+d[1]*Math.min(1,d[2]/x.cd),0)}));
 if(avg){o.healRate=i.reduce((a,x)=>a+(x.act?(x.act.heal+x.act.hot*x.act.t)/x.cd:0),0);o.barrierRate=i.reduce((a,x)=>a+(x.act?x.act.barrier/x.cd:0),0)}return o}
const petStats=(l=deck())=>calc({...heroBase(),amps:[petBonus(l,true)]},worn()); // 평균 전투 능력치

/* ---------- 전투 ----------
   대기시간은 저마다 따로 돌고, 주인공이 살아 있을 때만 움직인다. 펫 공격은 proc이라 슬래쉬나 다른 효과를 다시 부르지 않는다 */
function petTick(dt){for(const k in petSw)if((petSw[k]-=dt)<=0)delete petSw[k];
 for(const p of deck())petCd[p.id]=Math.max(0,(petCd[p.id]??petInfo(p).cd*.5)-dt);
 for(const h of petHot){heal(h.v*dt);h.t-=dt}petHot=petHot.filter(h=>h.t>0);
 if(petBuffs.length){petBuffs.forEach(b=>b.t-=dt);if(petBuffs.some(b=>b.t<=0)){petBuffs=petBuffs.filter(b=>b.t>0);recalc()}}}
function petAct(){for(const p of deck()){if(petCd[p.id]>0||!foes.length)continue;const i=petInfo(p),h=i.hit,a=i.act;
 if(h){const l=foes.filter(e=>inRange(e,h.range)).sort((a,b)=>a.x-b.x).slice(0,h.n);if(!l.length)continue;petGo(p,i,l);
  for(let k=0;k<h.hits;k++)for(const e of l)strike(e,h.dmg,{pet:true,proc:true,el:h.el,pen:h.pen,more:h.boss});
  for(const e of l){for(const d of h.dots)inflict(e,d[0],d[2],d[1]/STATUS[d[0]].dps);if(h.st&&roll(h.st[2]))inflict(e,h.st[0],h.st[1])}}
 else if(a){if((a.heal||a.hot)&&hp>=D.maxHp||!foes.some(e=>inRange(e,40)))continue;petGo(p,i,[]);
  if(a.heal)heal(a.heal);if(a.barrier)barrier=Math.max(barrier,Math.min(D.maxHp,D.maxHp*a.barrier/100*D.barrier));
  if(a.hot)petHot=[...petHot.filter(x=>x.id!==p.id),{id:p.id,v:a.hot,t:a.t}];
  if(a.buff){petBuffs=[...petBuffs.filter(x=>x.id!==p.id),{id:p.id,s:a.buff,t:a.t}];recalc()}}}}
function petGo(p,i,l){if(!i.cd)return;petCd[p.id]=i.cd;petSw[p.id]=.4;addVfx(i.q.e.fx,l,.7+p.r*.08);petSound(i.q)}
const petRest=()=>{petBuffs=[];petHot=[];petSw={}};
let petSnd=0;function petSound(q){if(!S.sound||!ac||ac.state!=='running'||ac.currentTime<petSnd)return;const t=ac.currentTime;petSnd=t+.5;tone_(t,(q.type==='atk'?520:760)*2**(q.no%10/12),q.type==='atk'?.6:1.5,.12,.022,q.type==='atk'?'square':'sine')}
function tone_(t,f,k,d,v,type){const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*k,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}

/* ---------- 장착 ---------- */
/* 장착을 바꾸는 유일한 입구. 뺀 펫의 효과는 바로 사라지고, 새 펫은 대기시간부터 시작한다 */
function setDeck(next){const old=S.pet,hunt=S.hunt;if(new Set(next.filter(Boolean).map(id=>petById(id)?.sp)).size!==next.filter(Boolean).length)return{error:'같은 종류의 펫은 한 마리만 장착할 수 있어요'};
 const go=x=>{petBuffs=petBuffs.filter(b=>x.slots.includes(b.id));petHot=petHot.filter(b=>x.slots.includes(b.id));for(const id of x.slots)if(id&&!old.slots.includes(id))petCd[id]=petInfo(petById(id)).cd;rehunt(()=>S.pet=x,huntDps)};
 go({...old,slots:next});if(save())return{ok:true};go(old);S.hunt=hunt;return{error:'저장 공간에 문제가 있어 바꾸지 못했어요'}}
function wearPet(p,i=S.pet.slots.indexOf(null)){const l=[...S.pet.slots],same=l.findIndex(id=>id&&petById(id).sp===p.sp);if(same>=0)i=same;if(i<0)return{error:'다섯 칸이 모두 찼어요. 바꿀 펫을 먼저 해제하세요'};l[i]=p.id;return setDeck(l)}
const dropPet=p=>setDeck(S.pet.slots.map(id=>id===p.id?null:id));

/* 자동 장착: 버튼을 누를 때만. 영웅, 장비, 스킬, 상위 능력치가 모두 들어간 실제 전투 계산(evalSkills)으로 묶음을 통째로 견준다. 상한을 넘는 효과는 calc에서 잘리므로 점수가 되지 않는다 */
function petJudge(mode=S.pet.mode){const M=PET_MODES[mode],ids=slotIds(),cs=[[1-M.boss,foeCtx(false)],[M.boss,foeCtx(true)]].filter(x=>x[0]);
 const raw=l=>{const d=petStats(l);let dps=0,safe=0,kill=0;for(const [p,c] of cs){const e=evalSkills(ids,d,c);dps+=p*Math.log(e.total);safe+=p*Math.log(Math.min(e.safe,50))+p*.3*Math.log(toughness(d));kill+=p/(.35+c.hp/e.total)}return{dps,safe,gold:Math.log(kill*(1+d.petGold/100))}};
 return{raw,score:l=>{const x=raw(l),[a,b,c]=M.w;return Math.exp(x.dps*a+x.safe*b+x.gold*c)}}}
function bestPets(mode){const J=petJudge(mode),top={},on=new Set(S.pet.slots);
 for(const p of S.pet.items){const a=top[p.sp];if(!a||p.r>a.r||p.r===a.r&&on.has(p.id)&&!on.has(a.id))top[p.sp]=p} // 같은 종류는 등급이 높은 쪽만
 const pool=Object.keys(top),set=bestSet(l=>J.score(l.map(k=>top[k])),pool,[],[[],deck().map(p=>p.sp)],PETCFG.maxEquippedPets).map(k=>top[k].id),next=S.pet.slots.map(id=>set.includes(id)?id:null),add=set.filter(id=>!next.includes(id));
 return{next:next.map(id=>id??add.shift()??null),before:J.raw(deck()),after:J.raw(set.map(petById)),gain:J.score(set.map(petById))/J.score(deck())}}

/* ---------- 소환과 합성 ---------- */
const petRoom=()=>PETCFG.bag-S.pet.items.length;
const logPet=(l,x)=>[...l,{t:Date.now(),...x}].slice(-PETCFG.history),gradeCount=l=>l.reduce((a,p)=>(a[p.r]++,a),[0,0,0,0,0,0]);
function summonPet(n){
 const cost=SUMMON_COST(n,S.paid.pet);if(summonBusy)return{error:'소환이 진행 중이에요'};
 if(S.gold<cost)return{error:`골드가 부족해요. ${fmt(Math.ceil(cost-S.gold))} 골드가 더 필요해요`};if(petRoom()<n)return{error:`펫 보관함이 가득 찼어요(${PETCFG.bag}마리). 합성해서 자리를 비워 주세요`};
 const old={gold:S.gold,pet:S.pet,stats:S.stats,paid:S.paid},items=Array.from({length:n},()=>makePet(rollRarity('summon'),'summon'));
 S.gold-=cost;S.paid={...S.paid,pet:S.paid.pet+n};S.stats={...S.stats,goldSpent:S.stats.goldSpent+cost};S.pet={...S.pet,items:[...S.pet.items,...items],pulls:S.pet.pulls+n,sums:logPet(S.pet.sums,{n,cost,by:gradeCount(items)})};
 if(!save()){Object.assign(S,old);return{error:'저장 공간에 문제가 있어 소환을 취소했어요. 골드는 그대로예요'}}
 summonBusy=true;return{items:items.map(p=>({pet:p,r:p.r})),cost}}
const canFusePet=p=>!deckOn(p)&&!p.lock&&!p.fav&&p.r<RARITIES.length-1;
/* 자동 재료: 많이 겹친 종류부터 */
const petMats=(r,only)=>{const l=S.pet.items.filter(p=>p.r===r&&canFusePet(p)&&(!only||only.has(p.id))),n={};for(const p of l)n[p.sp]=(n[p.sp]??0)+1;return l.sort((a,b)=>n[b.sp]-n[a.sp]||PETS[a.sp].no-PETS[b.sp].no)};
/* 합성의 유일한 입구. work가 묶음을 내놓으면 5마리를 빼고 다음 등급 1마리를 넣는다. 전부 끝난 뒤 한 번에 저장한다 */
let petFuseBusy=false;
function runPetFusion(work){if(petFuseBusy)return{error:'합성이 진행 중이에요'};petFuseBusy=true;
 const old={pet:S.pet,gold:S.gold},N=PETCFG.petFusionRequiredCount,out=[];let used=0,fused=0,error;S.pet={...S.pet};
 for(const l of work()){error=l.length!==N||new Set(l).size!==N?`재료 펫 ${N}마리가 필요해요`:l.some(p=>!S.pet.items.includes(p))?'보관함에 없는 펫이 있어요':l.some(p=>!canFusePet(p))?'장착, 잠금, 즐겨찾기, 유물 펫은 합성할 수 없어요':l.some(p=>p.r!==l[0].r)?'같은 등급끼리만 합성할 수 있어요':S.gold<PETCFG.petFusionGoldCost?'골드가 부족해요':undefined;if(error)break;
  S.gold-=PETCFG.petFusionGoldCost;if(Math.random()>=PETCFG.petFusionSuccessRate)continue;
  const go=new Set(l),n=makePet(l[0].r+1,'fusion');S.pet.items=[...S.pet.items.filter(p=>!go.has(p)),n];used+=N;fused++;out.push(n)}
 petFuseBusy=false;const left=out.filter(p=>S.pet.items.includes(p));S.pet.fusions+=fused;S.pet.fuses=logPet(S.pet.fuses,{used,fused,by:gradeCount(left)});
 if(error&&!fused||!save()){Object.assign(S,old);return{error:error??'저장 공간에 문제가 있어 합성을 취소했어요. 재료는 그대로예요'}}
 return{used,fused,out:left}}
const fusePets=l=>runPetFusion(()=>[l]);
/* 버튼을 눌렀을 때만 부른다. 낮은 등급부터 합성하고, 결과도 다음 등급의 재료가 된다. ids: 확인 창을 띄울 때 있던 펫. 그 뒤에 얻은 펫은 쓰지 않는다 */
function autoFusePets(to,ids){const N=PETCFG.petFusionRequiredCount,late=ids&&new Set(S.pet.items.map(p=>p.id).filter(id=>!ids.has(id)));
 return runPetFusion(function*(){for(let r=0;r<=to;r++){const l=petMats(r).filter(p=>!late?.has(p.id));for(let k=0;k+N<=l.length;k+=N)yield l.slice(k,k+N)}})}
function petPlan(to){const N=PETCFG.petFusionRequiredCount,p={used:0,times:0,made:[0,0,0,0,0,0]};let up=0;for(let r=0;r<=to;r++){const l=petMats(r).length,n=Math.floor((l+up)/N);p.made[r]-=Math.max(0,n*N-l);p.made[r+1]+=n;p.used+=n*N;p.times+=n;up=n}return p}

function loadPet(s,d,ok){const x=d.pet;if(!x||typeof x!=='object')return;const seen=new Set;
 s.pet.items=(Array.isArray(x.items)?x.items:[]).filter(p=>p&&typeof p.id==='string'&&Object.hasOwn(PETS,p.sp)&&Number.isInteger(p.r)&&p.r>=0&&p.r<RARITIES.length&&!seen.has(p.id)&&seen.add(p.id)).map(p=>({id:p.id,sp:p.sp,r:p.r,lock:p.lock===true,fav:p.fav===true,isNew:p.isNew===true,t:ok(p.t)?p.t:0,src:String(p.src??'')}));
 const used=new Set;if(Array.isArray(x.slots))x.slots.slice(0,PETCFG.maxEquippedPets).forEach((id,i)=>{const p=s.pet.items.find(p=>p.id===id);if(p&&!used.has(p.sp)){used.add(p.sp);s.pet.slots[i]=id}});
 for(const k of['pulls','fusions'])if(ok(x[k]))s.pet[k]=Math.floor(x[k]);for(const k of['sums','fuses'])if(Array.isArray(x[k]))s.pet[k]=x[k].slice(-PETCFG.history);
 if(Object.hasOwn(PET_MODES,x.mode??''))s.pet.mode=x.mode;if([0,1,2,3,4].includes(x.top))s.pet.top=x.top}

/* ---------- 그림 ----------
   pets/pet_001.png: 128px 칸 6개(대기 2, 이동 2, 공격, 스킬). 못 받았으면 색 동그라미로 대신한다 */
const petImgs={},petGlow={};
function petImg(sp){if(!petImgs[sp]){const i=petImgs[sp]=new Image();i.onload=()=>i.ok=i.width>=768;i.src=petSrc(sp)}return petImgs[sp]}
const glowOf=r=>petGlow[r]??=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),q=x.createRadialGradient(48,48,6,48,48,47);q.addColorStop(0,rcol(r)+'cc');q.addColorStop(.55,rcol(r)+'55');q.addColorStop(1,rcol(r)+'00');x.fillStyle=q;x.fillRect(0,0,96,96);return c})();
/* 발밑 가운데가 원점. z: 화면 크기 */
function petDraw(sp,frame,z){const i=petImg(sp);
 if(PASS==='normal'){g.save();g.globalCompositeOperation='destination-out';if(i.ok)g.drawImage(i,frame*128,0,128,128,-z/2,-z*.92,z,z);else{g.beginPath();g.arc(0,-z*.42,z*.36,0,7);g.fill()}g.restore();return}
 if(i.ok)return g.drawImage(i,frame*128,0,128,128,-z/2,-z*.92,z,z);g.fillStyle=PET_TYPE[PETS[sp].type].c;g.beginPath();g.arc(0,-z*.42,z*.36,0,7);g.fill();text(PETS[sp].n[0],0,-z*.32,z*.4,'#fff')}
const PET_AT=[[-40,50],[-40,0],[-70,72],[-70,3],[-82,38]]; // 칸마다 주인공에서 떨어진 자리 [x, 높이]
function petFrame(mv,q,sw,walk){return sw>.2?5:sw>0?4:mv==='fly'?2+(Math.sin(q*9)>0):walk&&mv!=='float'?2+(Math.sin(q*(mv==='run'?15:10))>0):(q*.35)%1<.06?1:0}
function drawPets(){
 if(PASS==='ao')return;const z=90*sizeOf(HERO[S.hero.on])[1]*PETCFG.size*1.32; // 그림 칸의 여백만큼 키운다
 S.pet.slots.forEach((id,i)=>{const p=id&&petById(id);if(!p)return;const q=PETS[p.sp],[dx,dy]=PET_AT[i],k=clock+i*.7,sw=down>0?0:petSw[id]??0,air=q.mv==='fly'||q.mv==='float',walk=!foes.length,jump=q.type==='atk'&&sw?16*Math.sin(Math.PI*(1-sw/.4)):0;
  const y=-dy-(air?6+5*Math.sin(k*(q.mv==='fly'?4:2)):walk?2*Math.abs(Math.sin(k*10)):0);g.save();g.translate(HX+dx+jump,y);
  if(PASS!=='normal'){if(p.r){const R=z*(.5+p.r*.05)*(1+.05*Math.sin(k*4));g.globalAlpha=.35+p.r*.11;g.drawImage(glowOf(p.r),-R,-z*.42-R,R*2,R*2);g.globalAlpha=1}
   if(dy>9&&!air){g.fillStyle='#fff1dccc';for(const [x,w] of[[-z*.2,.18],[0,.25],[z*.22,.17]]){g.beginPath();g.ellipse(x,2,z*w,z*.09,0,0,7);g.fill()}}else if(dy<20){g.fillStyle='#14061850';g.beginPath();g.ellipse(0,-y-dy+1,z*.28,3,0,0,7);g.fill()}
   if(p.r===5&&!calm){g.strokeStyle='#ffd23c';g.lineWidth=1.8;g.globalAlpha=.8;g.setLineDash([5,6]);g.lineDashOffset=-k*22;g.beginPath();g.ellipse(0,-z*.4,z*.5,z*.5,0,0,7);g.stroke();g.setLineDash([]);g.globalAlpha=1}}
  petDraw(p.sp,petFrame(q.mv,k,sw,walk),z);g.restore()})}
/* 펫 던전의 보스: 같은 그림을 크게, 왼쪽을 보게 */
function drawPetBoss(e){const q=PETS[e.pet],z=e.h*1.25,air=q.mv==='fly'||q.mv==='float';if(PASS==='ao')return;if(air)g.translate(0,-10-6*Math.sin(clock*3));
 if(PASS!=='normal'){const c=DUN_DIFF[dg?.d??0].c;g.save();g.globalAlpha=.3+.1*Math.sin(clock*4);g.fillStyle=c;for(let i=0;i<(dg?.d??0)*4+4;i++){const a=i*1.57/((dg?.d??0)+1)+clock*.8;g.beginPath();g.arc(Math.cos(a)*z*.52,-z*.42+Math.sin(a)*z*.45,3.5+(dg?.d??0)*1.5,0,7);g.fill()}g.restore()}
 g.scale(-1,1);petDraw(e.pet,petFrame(q.mv,clock,e.sw>.05?.1:0,e.walk),z);if(e.hit>0&&PASS!=='normal'){g.globalAlpha=.45;g.globalCompositeOperation='lighter';petDraw(e.pet,0,z);g.globalAlpha=1;g.globalCompositeOperation='source-over'}}

/* ---------- 화면 ---------- */
const petPic=sp=>`<i class="pp" style="background-image:url(${petSrc(sp)})"></i>`;
/* 펫 전투력: 이 펫 하나를 더했을 때 오르는 전투력. 등급 30종 x 6개만 계산하면 된다 */
let petPw={},petPwKey='';
function petPower(p){const o=heroOf(S.hero.on),key=[S.hero.on,o.lv,o.g,S.level,S.stage,S.lv.atk,S.lv.hp,Object.values(S.gear)].join();const b=()=>power(petStats([]),S.stage);if(key!==petPwKey){petPwKey=key;petPw={'':b()}}
 return petPw[p.sp+p.r]??=Math.max(1,Math.round(power(petStats([p]),S.stage)-petPw['']))}
const petCell=(p,mark='',n=1)=>{const q=PETS[p.sp];return`<button class="cell pt r${p.r}" style="--c:${rcol(p.r)}" data-pet="${p.id}" aria-label="${RARITY[RARITIES[p.r]].n} ${q.n} ${n}마리">${petPic(p.sp)}${deckOn(p)?'<span class="tag">출전</span>':p.isNew?'<span class="tag nw">NEW</span>':''}<em style="color:${PET_TYPE[q.type].c}">${p.lock?'잠금':''}${p.fav?'★':''}</em>${n>1?`<b>x${n}</b>`:''}${mark}</button>`};
const pv={r:'',type:'',sort:'power'};let curPet=null,petCmp=null,petNote='';
/* 종류와 등급이 같은 펫은 한 칸에 모은다. 대표는 출전 > 즐겨찾기 > 잠금 순 */
function petStacks(l){const m=new Map;for(const p of l){const k=p.sp+p.r,o=m.get(k);if(!o)m.set(k,{p,n:1});else{o.n++;const v=x=>deckOn(x)*4+x.fav*2+x.lock;if(v(p)>v(o.p))o.p=p}}return[...m.values()]}
function petUI(){const b=petBonus(deck()),l=petStacks(S.pet.items.filter(p=>(pv.r===''||p.r===+pv.r)&&(!pv.type||PETS[p.sp].type===pv.type)));
 l.sort((a,b)=>b.p.fav-a.p.fav||(pv.sort==='power'?petPower(b.p)-petPower(a.p):pv.sort==='rarity'?b.p.r-a.p.r||PETS[a.p.sp].no-PETS[b.p.sp].no:b.p.t-a.p.t));
 put($('pett'),`펫 ${S.pet.items.length}/${PETCFG.bag}`);$('petslots').innerHTML=S.pet.slots.map((id,i)=>{const p=petById(id);return p?petCell(p,`<small>${PET_TYPE[PETS[p.sp].type].n}</small>`):`<div class="cell none">${i+1}</div>`}).join('');
 const t=Object.keys(b).filter(k=>typeof b[k]==='number'&&b[k]>0).map(k=>`${petStat(k)} +${pc(b[k])}`);$('petsum').innerHTML=`<small>${deck().length?`지금 받는 효과: ${t.join(', ')||'자동 발동 기술만'}`:'펫을 장착하면 주인공 뒤에서 함께 싸워요.'}</small>`;
 $('petmode').value=S.pet.mode;$('petauto').disabled=!S.pet.items.length;$('petres').innerHTML=petNote;
 $('petlist').innerHTML=l.map(({p,n})=>petCell(p,`<small>${fmt(petPower(p))}</small>`,n)).join('')||'<p>여기에 해당하는 펫이 없어요. 소환이나 몬스터의 숲에서 얻을 수 있어요.</p>'}
function petDetail(){const p=petById(curPet);if(!p)return $('petd').close();const i=petInfo(p),q=i.q,same=S.pet.items.filter(x=>x.sp===p.sp&&x.r===p.r),on=deckOn(p),d0=petStats(),alt=deck().filter(x=>x.id!==p.id),dup=alt.find(x=>x.sp===p.sp),vs=on?null:petCmp??dup??(alt.length>=PETCFG.maxEquippedPets?alt.reduce((a,b)=>petPower(b)<petPower(a)?b:a):null),d1=on?petStats(alt):petStats([...alt.filter(x=>x!==vs),p]);
 $('petdb').innerHTML=`<div class="hd r${p.r}" style="--c:${rcol(p.r)}"><div class="pic">${petPic(p.sp)}</div><div><strong style="color:${rcol(p.r)}">${RARITY[RARITIES[p.r]].n} · ${PET_TYPE[q.type].n}</strong><h2 id="petdt">${q.n}</h2><small>펫 전투력 ${fmt(petPower(p))} · 보유 ${same.length}마리${same.some(x=>x.lock)?` · 잠금 ${same.filter(x=>x.lock).length}`:''}${same.some(x=>x.fav)?` · 즐겨찾기 ${same.filter(x=>x.fav).length}`:''}</small></div></div>
 <div class="act wrap"><button data-a="${on?'off':'on'}">${on?'장착 해제':vs?`${petName(vs)}와(과) 교체`:'장착'}</button><button class="alt" data-a="lock">${p.lock?'잠금 풀기':'잠금'}</button><button class="alt" data-a="fav">${p.fav?'★ 해제':'즐겨찾기'}</button><button class="alt" data-a="fuse" ${canFusePet(p)?'':'disabled'}>합성 재료로</button></div>
 <h3>기술: ${q.sk}</h3><p>${petSkillText(p)}</p><h3>옵션 ${p.r}개</h3>${i.lines.length?`<ul class="ms">${i.lines.map(x=>`<li class="on">${x}</li>`).join('')}</ul>`:'<p><small>노멀은 기본 기술만 있어요.</small></p>'}
 ${!on&&alt.length?`<h3>비교할 펫</h3><div class="slots">${alt.map(x=>petCell(x).replace('data-pet','data-vs').replace('class="cell',`class="${x===vs?'here ':''}cell`)).join('')}</div>`:''}
 <h3>${on?'해제하면':'장착하면'} 바뀌는 전투 평균</h3>${statTable(d0,d1,true)}<p><small>자동 발동 효과는 평균으로 넣었어요. 같은 종류와 등급이면 능력이 같아요.</small></p>`}
function openPet(p){if(!p)return;curPet=p.id;petCmp=null;p.isNew=false;petDetail();if(!$('petd').open)$('petd').showModal();$('petd').scrollTop=0}
/* 합성 창 */
const pf={r:0,mats:[],ask:null,out:null};
function petFuseUI(){const N=PETCFG.petFusionRequiredCount,play=pf.ask||pf.out;$('pfform').hidden=!!play;$('pfout').hidden=!play;
 if(pf.ask){const {p}=pf.ask;$('pfout').innerHTML=`<h3>펫 자동 합성</h3><table class="cmp"><tr><th>사라지는 펫</th><td>${p.used}마리</td></tr><tr><th>합성 횟수</th><td>${p.times}번</td></tr>${p.made.map((n,r)=>n>0?`<tr><th>받는 펫</th><td style="color:${rcol(r)}"><b>${RARITY[RARITIES[r]].n} ${n}마리</b></td></tr>`:'').join('')}<tr><th>비용 · 성공률</th><td>무료 · 100%</td></tr></table><p><small>출전, 잠금, 즐겨찾기 펫은 쓰지 않아요. 결과 펫의 종류는 무작위예요.</small></p><div class="act"><button data-f="back" class="alt">취소</button><button data-f="go">합성하기</button></div>`;return}
 if(pf.out){const l=petStacks(pf.out.out).sort((a,b)=>b.p.r-a.p.r);$('pfout').innerHTML=`<h3>합성 완료</h3><p>펫 ${pf.out.used}마리를 ${pf.out.fused}번 합성해 ${pf.out.out.length}마리를 얻었어요.</p><div class="rg">${l.map(({p,n},k)=>petCell(p,`<small>${petName(p)}</small>`,n).replace('class="cell','class="flip cell').replace('style="',`style="animation-delay:${Math.min(k,12)*60}ms;`)).join('')}</div><div class="act"><button data-f="back">계속 합성하기</button></div>`;return}
 pf.mats=pf.mats.filter(id=>{const p=petById(id);return p&&canFusePet(p)&&p.r===pf.r});const m=pf.mats.map(petById),nx=RARITY[RARITIES[pf.r+1]],l=petStacks(petMats(pf.r));
 $('pfrar').value=pf.r;$('pftop').value=S.pet.top;$('pfmats').innerHTML=Array.from({length:N},(_,k)=>m[k]?petCell(m[k]):`<div class="cell none">${k+1}</div>`).join('')+`<span>→</span><div class="cell none next" style="--c:${nx.color}">${nx.n}<br>?</div>`;
 $('pflist').innerHTML=l.map(({p,n})=>{const k=m.filter(x=>x.sp===p.sp).length;return petCell(p,k?`<u>✓${k}</u>`:'',n)}).join('')||'<p>합성할 수 있는 펫이 없어요. 출전, 잠금, 즐겨찾기 펫은 나오지 않아요.</p>';
 put($('pfcount'),`재료 ${m.length}/${N} · 합성 가능한 펫 ${petMats(pf.r).length}마리`);$('pfgo').disabled=m.length<N;$('pfpick').disabled=petMats(pf.r).length<N;
 const p=petPlan(S.pet.top);put($('pfallt'),p.times?`펫 ${p.used}마리로 ${p.times}번 합성해 ${madeText(p.made).replaceAll('개','마리')}가 돼요.`:'지금은 합성할 재료가 부족해요.');$('pfall').disabled=!p.times}
function openPetFuse(p){Object.assign(pf,{ask:null,out:null,mats:[]});if(p&&canFusePet(p)){pf.r=p.r;pf.mats=[p.id]}petFuseUI();if(!$('pfuse').open)$('pfuse').showModal();$('pfuse').scrollTop=0}
function petFused(r){pf.ask=null;if(r.error)toast(r.error);else if(r.fused){pf.out=r;const b=Math.max(...r.out.map(p=>p.r));chime(b);if(b>3)toast(`${RARITY[RARITIES[b]].n} 펫 합성 성공!`,b)}pf.mats=[];petFuseUI();$('pfuse').scrollTop=0;ui()}
function petInit(){
 const o=(l,f)=>(f?`<option value="">${f}</option>`:'')+l.map(([v,n])=>`<option value="${v}">${n}</option>`).join(''),keep=()=>{save();petUI();if($('petd').open)petDetail();ui()};
 $('petrar').innerHTML=o(RARITIES.map((r,i)=>[i,RARITY[r].n]),'모든 등급');$('pettype').innerHTML=o(Object.entries(PET_TYPE).map(([k,t])=>[k,t.n]),'모든 유형');$('petmode').innerHTML=o(Object.entries(PET_MODES).map(([k,m])=>[k,m.n]));
 $('pfrar').innerHTML=o(RARITIES.slice(0,-1).map((r,i)=>[i,`${RARITY[r].n} → ${RARITY[RARITIES[i+1]].n}`]));$('pftop').innerHTML=o(RARITIES.slice(0,-1).map((r,i)=>[i,`${RARITY[r].n}${i?'까지':'만'}`]));
 for(const [id,k] of[['petrar','r'],['pettype','type'],['petsort','sort']])$(id).onchange=e=>{pv[k]=e.target.value;petUI()};
 $('petbtn').onclick=()=>{petNote='';petUI();$('pet').showModal()};$('petmode').onchange=e=>{S.pet.mode=e.target.value;petNote='';keep()};
 $('petauto').onclick=()=>{const p=bestPets(),same=p.next.join()===S.pet.slots.join(),r=same?{}:setDeck(p.next);if(r.error)return toast(r.error);const f=(a,b)=>{const x=Math.round((Math.exp(b-a)-1)*100);return x>=0?`<span class="up">+${x}%</span>`:`<span class="dn">${x}%</span>`};
  petNote=same?`<p>${PET_MODES[S.pet.mode].n} 기준으로 이미 가장 좋은 조합이에요.</p>`:`<p>${PET_MODES[S.pet.mode].n} 기준으로 바꿨어요. 예상 피해 ${f(p.before.dps,p.after.dps)}, 버티는 힘 ${f(p.before.safe,p.after.safe)}, 사냥 골드 ${f(p.before.gold,p.after.gold)}</p>`;keep();if(!same)chime(2)};
 $('petsumbtn').onclick=()=>{$('pet').close();openSummon('pet')};$('petfuse').onclick=()=>openPetFuse();
 $('pet').addEventListener('click',e=>{const b=e.target.closest('[data-pet]');if(b)openPet(petById(b.dataset.pet))});$('pet').addEventListener('close',()=>S.pet.items.forEach(p=>p.isNew=false));
 $('petdb').onclick=e=>{const b=e.target.closest('button'),p=petById(curPet);if(!b||b.disabled||!p)return;const a=b.dataset.a;if(b.dataset.vs){petCmp=petById(b.dataset.vs);return petDetail()}
  if(a==='fuse'){$('petd').close();return openPetFuse(p)}
  if(a==='lock'||a==='fav')p[a]=!p[a];else{const v=deck().some(x=>x.sp===p.sp)?undefined:petCmp??(S.pet.slots.includes(null)?null:deck().reduce((a,b)=>petPower(b)<petPower(a)?b:a)),r=a==='off'?dropPet(p):wearPet(p,v?S.pet.slots.indexOf(v.id):undefined);if(r.error)return toast(r.error);petCmp=null;chime(1)}
  petNote='';keep()};
 $('petd').addEventListener('close',()=>{if($('pet').open)petUI()});
 $('pfrar').onchange=e=>{pf.r=+e.target.value;pf.mats=[];petFuseUI()};$('pftop').onchange=e=>{S.pet.top=+e.target.value;save();petFuseUI()};
 $('pfpick').onclick=()=>{pf.mats=petMats(pf.r).slice(0,PETCFG.petFusionRequiredCount).map(p=>p.id);petFuseUI()};$('pfgo').onclick=()=>petFused(fusePets(pf.mats.map(petById)));
 $('pfall').onclick=()=>{const p=petPlan(S.pet.top);if(p.times){pf.ask={p,to:S.pet.top,ids:new Set(S.pet.items.map(x=>x.id))};petFuseUI();$('pfuse').scrollTop=0}};
 $('pfout').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.f==='go'){if(pf.ask)petFused(autoFusePets(pf.ask.to,pf.ask.ids))}else if(b?.dataset.f){pf.ask=pf.out=null;petFuseUI()}else if(b?.dataset.pet)openPet(petById(b.dataset.pet))};
 $('pflist').onclick=e=>{const b=e.target.closest('[data-pet]');if(!b)return;const p=petById(b.dataset.pet);if(pf.mats.length>=PETCFG.petFusionRequiredCount)return toast(`재료는 ${PETCFG.petFusionRequiredCount}마리까지예요`);const x=petMats(pf.r).find(q=>q.sp===p.sp&&!pf.mats.includes(q.id));if(x)pf.mats.push(x.id);petFuseUI()};
 $('pfmats').onclick=e=>{const b=e.target.closest('[data-pet]');if(b){pf.mats=pf.mats.filter(id=>id!==b.dataset.pet);petFuseUI()}};
 $('pfuse').addEventListener('close',()=>{pf.ask=pf.out=null;if($('pet').open)petUI()})}
