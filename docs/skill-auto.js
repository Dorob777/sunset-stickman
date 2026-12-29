/* 최적 스킬 자동 장착. 버튼을 누를 때만 실행한다. 수치는 skill-data.js의 SKILL_AUTO.
   스킬 묶음을 통째로 평가한다: 게임 시간 1초당 피해, 광역, 강화, 생존, 시너지, 상태이상. 배속(S.speed)은 쓰지 않는다 */
/* 싸울 상대. 스테이지 g의 일반 무리(평균) 또는 다음에 만날 보스 */
function foeCtx(boss,g=S.stage){
 const q=stageInfo(g),w=q.world,mix=(q.plan.mix??PLAN[q.sub-2].mix),l=[];
 if(boss){const k=q.sub<6?'mid':q.mid===10?'world':'boss';l.push([1,mob(w[k==='world'?'final':k][0],k,0,'',g)])}
 else for(const k in mix)for(const m of w.mobs)l.push([mix[k]/w.mobs.length,mob(m[0],k,0,'',g)]);
 const avg=f=>l.reduce((a,[p,e])=>a+p*f(e),0);
 return{boss,g,n:boss?1:PACK*SKILL_AUTO.alive,hp:avg(e=>e.hp),atk:avg(e=>e.atk),def:avg(e=>e.def),elite:avg(e=>+(e.kind==='elite')),undead:avg(e=>+FOE.undead.includes(e.k)),el:avg(e=>+!!e.el)}}
/* 묶음 하나의 평가. d: 버프를 뺀 능력치. 돌려주는 값: 여섯 항목과 표시용 초당 피해(total), 버틸 여유(safe: 1이면 겨우 버팀) */
function evalSkills(ids,d,c){
 const L=ids.map(id=>skillInfo(id,Math.max(1,lvOf(id)))),cr=critAvg(d),sl=slashAvg(d),g={attackPercent:0,defensePercent:0,damageReduction:0};
 let cds=L.map(s=>s.cd*(1-d.cooldownReduction/100)),spd=d.attackSpeed/d.baseSpeed,P=d.perk,stun=Math.min(1,d.attackSpeed*d.stunChance/100*STATUS.stun.t*(c.boss?STATUS.stun.boss:1)),haste=0,healed=0,shield=0,inv=0,proc=0,recast=0,cut=0,reset=0;
 const buff=(b,u)=>{for(const k in b)if(k==='attackSpeed')haste+=u*Math.max(0,Math.min(b[k]/100,d.speedCap-spd));else if(k in g)g[k]+=u*b[k]};
 // 장비 고유 효과: 조건이 1초에 몇 번 맞는지로 평균을 낸다
 const casts=cds.reduce((a,x)=>a+1/x,0),rate={attack:d.attackSpeed,crit:(d.attackSpeed*sl+casts)*d.criticalChance/100,skill:casts,tick:10,fatal:0,low:.05,dodge:c.n/1.3*d.dodgeChance/100,hurt:c.n/1.3*(1-d.dodgeChance/100)};
 for(const f of d.fx){const r=(rate[f.on]??.3)*f.chance/100;if(!r)continue;const t=f.cd+1/r;
  if(f.dmg)proc+=f.dmg*(f.hits??1)*Math.min(f.n,c.n)/t;if(f.buff)buff(f.buff,Math.min(1,f.t/t));healed+=(f.heal??0)/t;shield+=(f.barrier??0)/t;inv+=(f.inv??0)/t;cut+=(f.cut??0)/t;reset+=f.reset?.5/t:0;recast+=(f.recast??0)/t}
 const fast=L.map((s,i)=>1+cut+L.reduce((a,x,j)=>a+(j===i?0:x.m.cut/cds[j]),0)+reset*cds[i]);
 cds=cds.map((x,i)=>x/fast[i]*(1-P.quickCast[0]*P.quickCast[1]/1e4));const busy=Math.max(1,cds.reduce((a,x)=>a+SKILLCFG.lock/x,0));cds=cds.map(x=>x*busy); // 동작이 겹치면 서로 기다린다
 L.forEach((s,i)=>s.buff&&buff(s.buff,Math.min(1,s.t/cds[i])));
 const A=(1+g.attackPercent/(100+d.attackPercent))*boost(P.rage*.3)*boost(P.stunDamage*stun),atk=d.attack*A,def=c.def*(1-d.armorPenetration/100);
 const hit=(el,skill)=>atk*elementMult(d,el)*cr*boost(skill?d.skillDamage:d.basicDamage)*(1+d.executeDamage*.003)*(c.boss?boost(d.bossDamage):mix(boost(d.normalDamage),boost(d.eliteDamage),c.elite))*(1-def/(def+atk))*(el==='holy'?1+ELEMENT.holy.undead/100*c.undead:1);
 let dps=0,area=0,skill=0,syn=0,total=0,free=1,leech=0;const dot={},hp=c.hp;
 // x: 한 명에게 주는 1회 피해, n: 맞는 수, every: 간격. 남은 체력을 넘는 피해는 쓸모가 없다
 const add=(x,n,every,parts=1)=>{const u=Math.min(x,hp)/every;dps+=u;area+=u*(n-1)+(parts>1?u*(1-1/parts)*.5:0);total+=x*n/every;return u*n};
 const as=d.baseSpeed*(spd+haste)*(1+Math.min(.9,d.comboChance/100));
 add(hit(d.weapon)*(1+d.extraHitChance*.006+P.nextHit/100*Math.min(1,rate.dodge/as))+Object.keys(P.extra).reduce((a,k)=>a+hit(k)*P.extra[k],0),1+(d.areaRange?.35*(c.n-1):0),1/as);if(sl>1)add(hit(d.weapon)+Object.keys(P.extra).reduce((a,k)=>a+hit(k)*P.extra[k],0),1,1/(as*(sl-1)));if(proc)add(hit('physical',1)*proc,1,1);
 for(const h of d.hits)add((hit(h.el)*h.dmg*h.hits*(c.boss?boost(h.boss):1)+d.attack*h.dot*h.cd)/boost(d.basicDamage),Math.min(h.n,c.n),h.cd,h.hits); // 펫 공격
 L.forEach((s,i)=>{const cd=cds[i],n=Math.min(s.n,c.n),el=s.q.el??'physical',up=Math.min(1,s.t/cd);let u=0;
  if(s.dmg){const one=hit(el,1)*s.dmg*s.hits*(1+s.m.echo);u+=add(one,n,cd,s.hits*(1+s.m.echo));leech+=Math.min(Math.min(one,hp)*n*s.leech/100,d.maxHp*SKILLCFG.cap.heal/100)/cd}
  if(s.ally){const h=hit(s.ally.el??'physical',1);u+=add(h*s.ally.dmg,s.ally.all?c.n:1,s.ally.every/s.ally.n/up);if(s.m.echo)u+=add(h*s.m.echo,c.n,cd)}
  skill+=u;syn+=u*(1-1/fast[i]);
  if(s.st){const [k,t]=s.st,q=STATUS[k],w=Math.min(1,t*(c.boss?q.boss??1:1)/cd)*n/c.n;if(q.dps){dot[k]=(dot[k]??0)+w}else free*=1-w*(q.v??1)}
  healed+=s.heal/cd;shield+=s.barrier/cd;inv+=s.m.inv/cd});
 let burn=0;for(const k in dot){const w=Math.min(1,dot[k]),q=STATUS[k];burn+=w;const x=q.dps*atk*boost(d[q.el+'Damage']??0);dps+=Math.min(x,hp)*w;area+=Math.min(x,hp)*w*(c.n-1);total+=x*w*c.n} // 같은 지속 피해는 겹치지 않는다
 if(recast&&casts){const u=recast*skill/casts;dps+=u/c.n;area+=u*(1-1/c.n);total+=u}
 syn+=skill*(1-1/A);
 const cutOf=r=>1-totalCut([defenseCut(d.defense*(1+g.defensePercent/(100+d.defensePercent)),c.g),r/100,c.boss?d.bossDamageReduction/100:0,(1-c.el)*d.physCut/100,c.el*Math.min(.8,d.elementResistance/100)]);
 const take=c.atk*c.n/1.3*cutOf(Math.min(GEAR.cap.reduction,d.damageReduction+g.damageReduction))*(1-d.dodgeChance/100)*(1-d.blockChance*d.blockReduction/1e4)*free*(1-stun/c.n)*(1-Math.min(.9,inv)),T=c.boss?Math.min(BOSS_RULE.time,c.hp/dps):SKILL_AUTO.fight;
 const back=d.regen+(dps*d.lifeSteal/100+leech+d.maxHp*(healed+d.healRate)/100)*d.heal+d.maxHp*(shield+d.barrierRate)/100*d.barrier+Math.min(take*P.mana.take/100,d.maxHp*P.mana.cap/100*(P.mana.regen/100+1/Math.max(1,T)))+d.fx.reduce((a,f)=>a+(f.revive?d.maxHp*f.revive/100/Math.max(T,f.cd):0),0),safe=(back+d.maxHp/Math.max(1,T))/Math.max(1e-9,take);
 return{dps,area,buff:A*(spd+haste)/spd-1,survive:Math.log1p(safe),synergy:syn,status:1-free+.3*burn,total,safe}}

/* 한 칸씩 바꿔 가며 더 좋아지지 않을 때까지 찾는다. fixed는 그대로 둔다 */
function bestSet(f,pool,fixed,starts,max=SKILLCFG.slots){
 let best=null,bv=-1;const N=Math.min(max,fixed.length+pool.length);
 for(const st of starts){let l=[...fixed,...st.filter(id=>!fixed.includes(id))].slice(0,N),v;
  while(l.length<N){let b=null;v=-1;for(const id of pool)if(!l.includes(id)){const x=f([...l,id]);if(x>v){v=x;b=id}}l.push(b)}
  v=f(l);for(let ch=true;ch;){ch=false;for(let i=fixed.length;i<N;i++)for(const id of pool){if(l.includes(id))continue;const m=l.map((x,j)=>j===i?id:x),x=f(m);if(x>v*(1+1e-9)){v=x;l=m;ch=true}}}
  if(v>bv*(1+1e-9)){bv=v;best=l}}
 return best??fixed}
/* 채점기. 항목마다 보유 스킬로 낼 수 있는 가장 큰 값을 1로 맞춘 뒤 비중을 곱해 더한다(만점 1,000) */
function skillJudge(mode=S.skill.mode){
 const M=SKILL_AUTO.modes[mode],d=petStats(),own=Object.keys(S.skill.own),K=Object.keys(SKILL_AUTO.weights);
 const cs=[[1-M.boss,false],[M.boss,true]].filter(x=>x[0]).map(([p,boss])=>{const c=foeCtx(boss),safe=evalSkills([],d,c).safe,w={},ref={};
  // 맨몸으로 버틸 여유가 없으면 생존 비중을 올리고, 넉넉하면 내린다
  for(const k of K)w[k]=SKILL_AUTO.weights[k]*(M.w[k]??1)*(k==='survive'?Math.max(M.least??.25,Math.min(3,SKILL_AUTO.safe/safe)):1);
  const sum=K.reduce((a,k)=>a+w[k],0);
  const hard=own.map(id=>[evalSkills([id],d,c).dps,id]).sort((a,b)=>b[0]-a[0]).slice(0,SKILLCFG.slots).map(x=>x[1]);
  for(const k of K){const f=l=>evalSkills(l,d,c)[k];ref[k]=f(bestSet(f,own,[],[hard]))||1;w[k]/=sum}
  return{p,c,w,ref}});
 const all=l=>cs.reduce((a,{p,c,w,ref})=>{const e=evalSkills(l,d,c);a.dps+=p*e.total;for(const k of K)a.score+=p*w[k]*e[k]/ref[k]*1000;return a},{dps:0,score:0});
 return{own,all,score:l=>all(l).score}}
/* 가장 좋은 묶음. 아무것도 바꾸지 않는다 */
function bestSkills(mode){const J=skillJudge(mode),cur=slotIds(),fixed=cur.filter(id=>S.skill.lock.includes(id)),pool=J.own.filter(id=>!fixed.includes(id)),solo=pool.map(id=>[J.score([...fixed,id]),id]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
 const set=bestSet(J.score,pool,fixed,[[],cur,solo.slice(0,SKILLCFG.slots)]),old=S.skill.slots,next=old.map(id=>set.includes(id)?id:null); // 남는 스킬은 제자리에
 // 새 스킬은 강화형을 앞 칸에 둔다. 자동 발동이 앞 칸부터라 강화가 먼저 걸린다
 const add=set.filter(id=>!old.includes(id)).sort((a,b)=>(SKILL[b].type==='buff')-(SKILL[a].type==='buff')||SKILL[b].r-SKILL[a].r);
 return{next:next.map(id=>id??add.shift()??null),before:J.all(cur),after:J.all(set)}}

/* 장착 칸을 바꾸는 유일한 입구. 새로 끼운 스킬은 대기시간부터 시작하고, 뺀 스킬의 강화와 소환수는 사라진다.
   오프라인 사냥 속도도 새 스킬의 초당 피해에 맞춘다 */
function applySlots(next){const old=S.skill.slots,gone=id=>Object.hasOwn(SKILL,id)&&!next.includes(id);
 regear(()=>{S.skill.slots=next;for(const id of next)if(id&&!old.includes(id))cds[id]=Math.max(cds[id]||0,skillInfo(id,lvOf(id)).cd*(1-D.cooldownReduction/100));
  allies=allies.filter(a=>!gone(a.id));buffs=buffs.filter(b=>!gone(b.id));S.skill.lock=S.skill.lock.filter(id=>next.includes(id))},huntDps)}
const huntDps=()=>evalSkills(slotIds(),petStats(),foeCtx(false,S.safe)).total;
function autoEquipSkills(){const p=bestSkills(),old=S.skill.slots;p.out=old.filter(id=>id&&!p.next.includes(id));p.in=p.next.filter(id=>id&&!old.includes(id));
 if(p.in.length)applySlots(p.next);return p}
