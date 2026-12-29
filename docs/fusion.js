/* 장비 등급 합성과 자동 장착: 계산, 저장, 화면. 스킬 합성(skill.js)과는 따로 움직인다. 수치는 gear-data.js의 FUSION */
const canFuse=i=>canDump(i)&&T(i).r<RARITIES.length-1; // 착용, 잠금, 즐겨찾기, 유물은 재료가 될 수 없다
const avgLevel=l=>Math.floor(l.reduce((a,i)=>a+i.itemLevel,0)/l.length);
const optScore=i=>i.randomOptions.length?i.randomOptions.reduce((a,o)=>a+quality(o,i).p,0)/i.randomOptions.length:0;
/* 자동 재료: 전투력, 강화 단계, 레벨, 옵션 품질이 낮은 것부터. 강화한 장비, 재련 결과를 고르는 중인 장비, late에 든 장비는 뺀다 */
function autoMats(slot,r,late){
 const l=S.items.filter(i=>canFuse(i)&&T(i).slot===slot&&T(i).r===r&&!i.enhancement&&!late?.has(i.instanceId)&&S.pend?.id!==i.instanceId),pw=new Map(l.map(i=>[i,itemPower(i)]));
 return l.sort((a,b)=>pw.get(a)-pw.get(b)||a.enhancement-b.enhancement||a.itemLevel-b.itemLevel||optScore(a)-optScore(b))}
function fuseError(l){
 if(l.length!==FUSION.fusionRequiredCount||new Set(l).size!==l.length)return`재료 장비 ${FUSION.fusionRequiredCount}개가 필요해요`;
 if(l.some(i=>!i||!S.items.includes(i)))return'가방에 없는 장비가 있어요';
 if(l.some(i=>!canFuse(i)))return'착용, 잠금, 즐겨찾기, 유물 장비는 합성할 수 없어요';
 if(l.some(i=>T(i).slot!==T(l[0]).slot||T(i).r!==T(l[0]).r))return'같은 부위, 같은 등급끼리만 합성할 수 있어요'}
/* 합성의 유일한 입구. work가 묶음을 하나씩 내놓으면 재료를 빼고 결과를 넣는다. 전부 끝난 뒤 한 번에 저장하고, 저장이 안 되면 전부 되돌린다.
   저장은 localStorage 한 칸을 통째로 바꾸므로, 도중에 꺼져도 합성 전이나 합성 뒤 둘 중 하나로만 남는다 */
let fuseBusy=false;
function runFusion(work){
 if(fuseBusy)return{error:'합성이 진행 중이에요'};
 const old={gold:S.gold,items:S.items,stats:S.stats,pend:S.pend},out=[];let used=0,fused=0,error;S.items=[...S.items];S.stats=structuredClone(S.stats);
 for(const l of work()){error=fuseError(l)??(S.gold<FUSION.fusionGoldCost?'골드가 부족해요':undefined);if(error)break;
  S.gold-=FUSION.fusionGoldCost;if(Math.random()>=FUSION.fusionSuccessRate)continue; // 실패하면 재료는 남는다
  const go=new Set(l),n=makeItem({slot:T(l[0]).slot,rarity:T(l[0]).r+1,level:avgLevel(l),src:{acquisitionSource:'equipmentFusion',sourceStage:S.stage}});
  S.items=S.items.filter(i=>!go.has(i));S.items.push(n);used+=l.length;fused++;out.push(n);count(S.stats.byRarity,T(n).rarity)}
 S.stats.fusions+=fused;if(S.pend&&!byId(S.pend.id))S.pend=null;
 if(error&&!fused||!save()){Object.assign(S,old);return{error:error??'저장 공간에 문제가 있어 합성을 취소했어요. 재료는 그대로예요'}}
 return{used,fused,out:out.filter(i=>byId(i.instanceId))}; // 다시 재료로 쓰인 중간 장비는 빼고 남은 결과만
}
const fuseOne=l=>runFusion(()=>[l]);
/* 한 부위에서 등급 from~to 재료를 낮은 등급부터 합성한다. 새로 생긴 장비도 다음 등급의 재료가 된다.
   버튼을 눌렀을 때만 부른다(FUSION.autoFusionTrigger). 장비 획득, 타이머, 접속에는 연결하지 않는다 */
const fuseAuto=(slots,from,to,late)=>runFusion(function*(){for(const s of slots)for(let r=from;r<=to;r++){const l=autoMats(s,r,late);for(let k=0;k+FUSION.fusionRequiredCount<=l.length;k+=FUSION.fusionRequiredCount)yield l.slice(k,k+FUSION.fusionRequiredCount)}});
/* 실행 전 예상: 쓰는 장비 수, 합성 횟수, 등급별 결과 수, 지금 착용한 것보다 좋은 재료 수 */
function fusePlan(slots,from,to){const p={used:0,times:0,made:[0,0,0,0,0,0],better:0},now=power(statsNow(),S.stage);
 for(const s of slots){let up=0;for(let r=from;r<=to;r++){const l=autoMats(s,r),n=Math.floor((l.length+up)/FUSION.fusionRequiredCount);p.made[r]-=Math.max(0,n*FUSION.fusionRequiredCount-l.length);p.used+=n*FUSION.fusionRequiredCount;p.times+=n;p.better+=l.slice(0,n*FUSION.fusionRequiredCount).filter(i=>itemPower(i)>now).length;p.made[r+1]+=n;up=n}}
 return p}

/* ---------- 자동 장착 ---------- */
const GOALS={power:['종합 전투력 우선',d=>power(d,S.stage)],attack:['공격력 우선',d=>offense(d)*toughness(d,S.stage)**.1*fxBonus(d)],survive:['생존력 우선',d=>toughness(d,S.stage)*offense(d)**.1*fxBonus(d)],
 boss:['보스 전투 우선',d=>offense(d,1,0,0)**.65*(toughness(d,S.stage)*boost(d.bossDamageReduction))**.35*fxBonus(d)],gold:['골드 파밍 우선',d=>boost(d.goldGain)*boost(d.dropRate*.2)*(offense(d,.1,.7,.2)*toughness(d,S.stage))**.06]};
/* 고른 기준에서 가장 좋은 조합을 찾는다. 세트 효과 때문에 한 바퀴 더 돈다. 장비는 바꾸지 않는다 */
function bestPlan(goal='power'){const f=GOALS[goal][1],g={...S.gear},stat=x=>calc(heroBase(),Object.values(x).map(byId).filter(Boolean));let best=f(stat(g));
 for(let n=0,ch=true;ch&&n<3;n++){ch=false;for(const i of S.items){const k=T(i).slot;if(g[k]===i.instanceId)continue;const v=f(stat({...g,[k]:i.instanceId}));if(v>best*(1+1e-9)){best=v;g[k]=i.instanceId;ch=true}}}
 return{gear:g,slots:Object.keys(g).filter(k=>g[k]!==S.gear[k]),before:statsNow(),after:stat(g)}}
function applyPlan(p){const l=p.slots.map(k=>byId(p.gear[k])).filter(Boolean);if(l.length)regear(()=>l.forEach(i=>{S.gear[T(i).slot]=i.instanceId;i.isNew=false}));return l.length}
const equipBest=goal=>applyPlan(bestPlan(goal));
let plan=null;
function planUI(){plan=bestPlan(S.goal);const p=plan,c=(i,k)=>i?cell(i):`<div class="cell none">${SLOTS[k].n}</div>`;
 $('planb').innerHTML=p.slots.length?`<ul class="pl">${p.slots.map(k=>{const a=byId(S.gear[k]),b=byId(p.gear[k]);return`<li>${c(a,k)}<span>→</span>${c(b,k)}<div><small>${SLOTS[k].n}</small><br><b style="color:${rcol(T(b).r)}">${T(b).n}</b><br><small>${a?T(a).n:'비어 있음'}에서 교체</small></div></li>`}).join('')}</ul><h3>예상 능력치</h3>${statTable(p.before,p.after,true)}`:`<p>${GOALS[S.goal][0]} 기준으로 이미 가장 좋은 장비예요.</p>`;
 $('planok').disabled=!p.slots.length}

/* ---------- 합성 화면 ---------- */
const fus={slot:'weapon',r:0,mats:[],state:'idle',t:0,best:0,parts:[],out:[],icons:null,sum:'',ask:null};
const matItems=()=>fus.mats.map(byId).filter(i=>i&&canFuse(i)&&T(i).slot===fus.slot&&T(i).r===fus.r);
const madeText=m=>m.map((n,r)=>n>0?`${RARITY[RARITIES[r]].n} ${n}개`:'').filter(Boolean).join(', ');
function fuseUI(){
 const play=fus.state==='play',done=fus.state==='done',ask=fus.state==='ask',m=matItems(),nx=RARITY[RARITIES[fus.r+1]],full=m.length===FUSION.fusionRequiredCount;fus.mats=m.map(i=>i.instanceId);
 $('fucv').hidden=!play;$('fuskip').hidden=!play;$('fuout').hidden=!done&&!ask;$('fuform').hidden=play||done||ask;$('fuse').querySelector('[data-close]').disabled=play;
 if(ask){const {p,slots,from}=fus.ask;$('fuout').innerHTML=`<h3>${slots.length>1?'모든 부위 자동 합성':`${SLOTS[slots[0]].n} ${RARITY[RARITIES[from]].n} 자동 합성`}</h3><table class="cmp"><tr><th>사라지는 장비</th><td>${p.used}개</td></tr><tr><th>합성 횟수</th><td>${p.times}번</td></tr>${p.made.map((n,r)=>n>0?`<tr><th>받는 장비</th><td style="color:${rcol(r)}"><b>${RARITY[RARITIES[r]].n} ${n}개</b></td></tr>`:'').join('')}<tr><th>비용 · 성공률</th><td>${FUSION.fusionGoldCost?fmt(FUSION.fusionGoldCost*p.times)+' 골드':'무료'} · ${FUSION.fusionSuccessRate*100}%</td></tr></table>${p.better?`<p><strong class="dn">지금 착용한 것보다 좋은 장비 ${p.better}개도 재료로 쓰여요.</strong></p>`:''}<p><small>착용, 잠금, 즐겨찾기, 강화한 장비는 쓰지 않아요. 중간에 생긴 장비가 다시 재료로 쓰이면 사라지는 장비에 함께 셉니다.</small></p><div class="act"><button data-f="back" class="alt">취소</button><button data-f="go">합성하기</button></div>`;return}
 if(done){$('fuout').innerHTML=`<p>${fus.sum}</p>${fus.out.length===1&&byId(fus.out[0].instanceId)?itemCard(byId(fus.out[0].instanceId),'합성 결과'):`<div id="fugrid">${fus.out.slice(0,40).map(i=>{const q=byId(i.instanceId);return q?cell(q,`<span>${T(q).n}</span>`).replace('class="cell','class="flip cell'):'<div class="cell none">정리함</div>'}).join('')}</div>`}<div class="act"><button data-f="back">계속 합성하기</button></div>`;return}
 if(play)return;
 $('fuslot').value=fus.slot;$('furar').value=fus.r;$('fumax').value=S.fuseTop;
 $('fumats').innerHTML=Array.from({length:FUSION.fusionRequiredCount},(_,k)=>m[k]?cell(m[k]):`<div class="cell none">${k+1}</div>`).join('')+`<span>→</span><div class="cell none next" style="--c:${nx.color}">${nx.n}<br>?</div>`;
 $('fuinfo').innerHTML=`예상 결과: <b style="color:${nx.color}">${nx.n} ${SLOTS[fus.slot].n}</b>${full?` Lv.${avgLevel(m)}`:''}, 옵션 ${nx.opts}개${fus.r>1?' + 고유 효과':''}<br>성공률 ${FUSION.fusionSuccessRate*100}% · 비용 ${FUSION.fusionGoldCost?fmt(FUSION.fusionGoldCost)+' 골드':'없음'}${full?`<br>사라지는 장비: ${m.map(i=>T(i).n+(i.enhancement?' +'+i.enhancement:'')).join(', ')}`:''}${m.some(i=>i.enhancement)?'<br><strong class="dn">강화한 장비가 들어 있어요. 강화 단계는 결과 장비로 이어지지 않아요.</strong>':''}${m.some(i=>itemPower(i)>power(statsNow(),S.stage))?'<br><strong class="dn">지금 착용한 것보다 좋은 장비가 들어 있어요.</strong>':''}`;
 const l=S.items.filter(i=>canFuse(i)&&T(i).slot===fus.slot&&T(i).r===fus.r).sort((a,b)=>itemPower(a)-itemPower(b));
 $('fulist').innerHTML=l.map(i=>cell(i,m.includes(i)?'<u>✓</u>':'')).join('')||'<p>합성할 수 있는 장비가 없어요. 착용, 잠금, 즐겨찾기 장비는 나오지 않아요.</p>';
 put($('fucount'),`재료 ${m.length}/${FUSION.fusionRequiredCount} · 합성 가능한 장비 ${l.length}개`);
 $('fuauto').disabled=autoMats(fus.slot,fus.r).length<FUSION.fusionRequiredCount;$('fugo').disabled=!full;
 const text=p=>p.times?`장비 ${p.used}개로 ${p.times}번 합성해 ${madeText(p.made)}가 돼요.${p.better?` 지금 착용한 것보다 좋은 장비 ${p.better}개도 재료로 쓰여요.`:''}`:'지금은 합성할 재료가 부족해요.';
 const a=fusePlan([fus.slot],fus.r,fus.r),b=fusePlan(Object.keys(SLOTS),0,S.fuseTop);
 put($('fubatcht'),`${SLOTS[fus.slot].n} ${RARITY[RARITIES[fus.r]].n}: ${text(a)}`);put($('fuallt'),text(b));
 for(const [id,p,n] of[['fubatch',a,'이 부위와 등급 일괄 합성'],['fuall',b,'모든 부위 자동 합성']]){$(id).disabled=!p.times;put($(id),n)}
}
function openFuse(i){fus.state='idle';if(i&&canFuse(i)){fus.slot=T(i).slot;fus.r=T(i).r;fus.mats=[i.instanceId]}else fus.mats=[];fuseUI();if(!$('fuse').open)$('fuse').showModal();$('fuse').scrollTop=0}
function startFuse(){const l=matItems(),r=fuseOne(l);if(r.error)return toast(r.error);if(!r.fused){toast('합성에 실패했어요. 재료는 그대로예요');return fuseUI()}
 fuseBusy=true;Object.assign(fus,{state:'play',t:0,parts:[],out:r.out,best:T(r.out[0]).r,icons:l.map(i=>iconCanvas(T(i))),mats:[],sum:'합성 성공!'});fuseUI();$('fuse').scrollTop=0;ui();chime(0)}
function endFuse(){if(fus.state!=='play')return;fus.state='done';fuseBusy=false;$('fuse').classList.remove('quake');chime(fus.best);fuseUI();if(fus.best>3)toast(`${RARITY[RARITIES[fus.best]].n} 장비 합성 성공!`,fus.best)}
/* 자동 합성: 예정을 보여주고, 확인하면 한 번 실행하고 끝난다. 확인 창을 띄운 사이 얻은 장비는 쓰지 않는다. 연출 없이 결과만 요약한다 */
function askFuse(slots,from,to){const p=fusePlan(slots,from,to);if(!p.times)return fuseUI();fus.ask={slots,from,to,p,ids:new Set(S.items.map(i=>i.instanceId))};fus.state='ask';fuseUI();$('fuse').scrollTop=0}
function batchFuse(){const {slots,from,to,ids}=fus.ask,r=fuseAuto(slots,from,to,new Set(S.items.map(i=>i.instanceId).filter(id=>!ids.has(id))));fus.state='idle';if(r.error){toast(r.error);return fuseUI()}if(!r.fused)return fuseUI();
 const m=[0,0,0,0,0,0];r.out.forEach(i=>m[T(i).r]++);r.out.sort((a,b)=>T(b).r-T(a).r||b.itemLevel-a.itemLevel);const best=T(r.out[0]).r;
 Object.assign(fus,{state:'done',out:r.out,mats:[],best,sum:`사라진 장비 ${r.used}개, 합성 ${r.fused}번<br>새 장비: ${madeText(m)}${r.out.length>40?' (아래는 등급이 높은 40개)':''}`});fuseUI();$('fuse').scrollTop=0;ui();chime(best);if(best>3)toast(`${RARITY[RARITIES[best]].n} 장비 합성 성공!`,best)}
function fuseInit(){
 $('fuslot').innerHTML=Object.entries(SLOTS).map(([k,s])=>`<option value="${k}">${s.n}</option>`).join('');
 $('furar').innerHTML=RARITIES.slice(0,-1).map((r,i)=>`<option value="${i}">${RARITY[r].n} → ${RARITY[RARITIES[i+1]].n}</option>`).join('');
 $('fumax').innerHTML=RARITIES.slice(0,-1).map((r,i)=>`<option value="${i}">${RARITY[r].n}${i?'까지':'만'} 재료로 사용</option>`).join('');
 $('goal').innerHTML=Object.entries(GOALS).map(([k,g])=>`<option value="${k}">${g[0]}</option>`).join('');$('goal').value=S.goal;
 $('fuslot').onchange=e=>{fus.slot=e.target.value;fus.mats=[];fuseUI()};$('furar').onchange=e=>{fus.r=+e.target.value;fus.mats=[];fuseUI()};
 $('fumax').onchange=e=>{S.fuseTop=+e.target.value;save();fuseUI()};
 $('fuauto').onclick=()=>{fus.mats=autoMats(fus.slot,fus.r).slice(0,FUSION.fusionRequiredCount).map(i=>i.instanceId);fuseUI()};
 $('fugo').onclick=()=>matItems().some(i=>i.enhancement)?twice($('fugo'),'강화가 사라져요. 한 번 더 누르면 합성',startFuse):startFuse();
 $('fubatch').onclick=()=>askFuse([fus.slot],fus.r,fus.r);
 $('fuall').onclick=()=>askFuse(Object.keys(SLOTS),0,S.fuseTop);
 $('fuskip').onclick=endFuse;$('fusebtn').onclick=()=>openFuse();
 $('fulist').onclick=$('fumats').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;const id=b.dataset.id,k=fus.mats.indexOf(id);if(k>=0)fus.mats.splice(k,1);else if(fus.mats.length<FUSION.fusionRequiredCount)fus.mats.push(id);else return toast(`재료는 ${FUSION.fusionRequiredCount}개까지예요`);fuseUI()};
 $('fuout').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.f==='go')batchFuse();else if(b?.dataset.f){fus.state='idle';fuseUI()}else if(b?.dataset.id)openItem(byId(b.dataset.id))};
 $('fuse').addEventListener('close',()=>{endFuse();fus.state='idle';if($('bag').open)bagUI()});
 $('goal').onchange=e=>{S.goal=e.target.value;save()};$('best').onclick=()=>{planUI();$('plan').showModal();$('plan').scrollTop=0};
 $('planok').onclick=()=>{const n=applyPlan(plan);$('plan').close();save();bagUI();ui();toast(`${n}개 부위를 바꿨어요`)};
}
