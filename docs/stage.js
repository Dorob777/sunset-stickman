/* 스테이지: 번호 계산, 진행 규칙, 배경, 음악, 선택 화면.
   S.stage 지금 스테이지, S.best 최고 클리어(이 번호까지는 최초 보상을 이미 받았다), S.safe 안정적으로 반복할 수 있는 스테이지, S.wall 막힌 스테이지 {at, n: 그 뒤 반복 횟수} */
const stageId=(ch,mid,sub)=>(ch-1)*100+(mid-1)*10+sub;
function stageInfo(g){const ch=Math.floor((g-1)/100)+1,mid=Math.floor((g-1)/10)%10+1,sub=(g-1)%10+1,plan=PLAN[sub-1];
 return{g,ch,mid,sub,plan,world:WORLDS[ch-1],boss:plan.boss&&(plan.boss==='boss'&&mid===10?'world':plan.boss)}}
const stageNo=g=>{const q=stageInfo(g);return`${q.mid}-${q.sub}`};
const chapter=g=>'Chapter '+String(stageInfo(g).ch).padStart(2,'0');
const stageName=g=>`${chapter(g)} / Stage ${stageNo(g)}`;
const frontier=()=>Math.min(STAGES,S.best+1); // 지금까지 열린 가장 높은 스테이지
const kindLabel=q=>q.boss?KIND[q.boss].n:Object.keys(q.plan.mix).map(k=>KIND[k].n).join('·');

let killed=0,bossT=0;
function moveTo(g){const w=stageInfo(g).world;for(const m of[...w.mobs,w.mid,w.boss,w.final])pupImg(monOf(m[1],m[0])); // 이 월드의 그림을 미리 받는다
 S.stage=g;killed=0;bossT=0;foes=[];shots=[];run=1}
/* 클리어한 스테이지를 고르면 그곳을 반복하도록 자동 진행을 끈다 */
function pickStage(g){if(!(g>=1&&g<=frontier())||dungeon||down>0)return false;
 if(g<=S.best)S.go=false;S.wall=null;moveTo(g);save();return true}
function clearStage(){
 const g=S.stage,q=stageInfo(g),first=g>S.best;hp=D.maxHp;
 if(first){const t=q.boss??'normal',r=FIRST[t],n=r.gold*reward();S.best=g;tapInfo();earn('clear',n);S.stone+=r.stones;S.keys=Math.min(DUNGEON.keys,S.keys+(r.keys??0));
  for(let i=0;i<(r.items??0);i++)reward1('firstClear',r.grade,HX+50+i*34,60);
  if(t==='boss'||t==='world')toast(`${t==='world'?q.world.n+' 정복!':'보스 첫 클리어!'} 골드 +${fmt(n)}, 강화석 +${r.stones}, 장비 ${r.items}개`,t==='world'?5:null)}
 if(Math.random()*100<CHEST.chance){S.stone+=CHEST.stones;reward1('treasureChest',CHEST.grade,HX+90,20)}
 if(!q.boss)S.safe=g;
 if(S.wall&&S.best>=S.wall.at)S.wall=null;
 let to=g;
 if(S.go){const w=S.wall;if(!w)to=frontier();else if(++w.n>=BOSS_RULE.retryAfter&&(S.retry||!stageInfo(w.at).boss)){to=w.at;S.wall=null}}
 moveTo(to);
 const u=first&&UPS.find(u=>u.at===S.best+1),k=first&&SKILLCFG.gift[S.best+1];giveGifts();
 note=u?u.n+' 해금!':k?SKILL[k].n+' 획득!':first&&g===STAGES?'모든 스테이지 클리어!':to===g?'':stageInfo(to).ch>q.ch?`${chapter(to)} ${stageInfo(to).world.n}`:'Stage '+stageNo(to);noteT=1.8;save();
}
/* 쓰러지거나 시간이 다 되면 안정적으로 깼던 스테이지로 물러난다. 거기서도 지면 한 칸씩 더 내려간다 */
function failStage(){
 const f=S.stage;let to=S.safe;if(f>S.best)S.wall={at:f,n:0};
 if(f<=to){to=f-1;while(to>1&&stageInfo(to).boss)to--;S.safe=to=Math.max(1,to)}
 moveTo(to);save();
}

/* ---------- 배경: 월드와 날리는 것 ---------- */
const world=()=>dg?.world??stageInfo(S.stage).world;
const RISE=['ember','bubble','wisp'];
function drawAir(w){if(calm)return;const [k,c]=w.air,V=view()+30,up=RISE.includes(k),slow=k==='firefly'||k==='dust';
 g.save();g.fillStyle=g.strokeStyle=c;g.lineWidth=1.6;
 for(let i=0;i<20;i++){const v=.5+hash(i,3),x=(((hash(i,1)*V-clock*v*(slow?7:16)-scroll*.7)%V)+V)%V-15,q=(hash(i,2)+clock*v*(slow?.02:.09))%1,y=-190*(up?q:1-q)+Math.sin(clock*2+i)*6-4,z=1.6+hash(i,4)*2.2;
  g.globalAlpha=.75*Math.sin(Math.PI*q)*(k==='firefly'||k==='wisp'||k==='spark'?.55+.45*Math.sin(clock*5+i*2):1);g.beginPath();
  if(k==='leaf'||k==='feather')g.ellipse(x,y,z*2,z*.8,clock*2+i,0,7);else if(k==='spark'){g.moveTo(x-z*2,y);g.lineTo(x+z*2,y);g.moveTo(x,y-z*2);g.lineTo(x,y+z*2)}else g.arc(x,y,z,0,7);
  k==='bubble'||k==='spark'?g.stroke():g.fill()}
 g.restore()}
let lightOf=null,light=null;
function worldLight(){const w=world();if(lightOf!==w){lightOf=w;const [a,b]=[rgb(w.sky[0]),rgb(w.sky[1])];light=[b.map(c=>mix(1,c,.45)*1.12),a.map(c=>mix(.5,c,.25)*.98)]}return light}

/* ---------- 음악: 월드마다 다른 음계와 빠르기로 그때그때 만든다. 보스전은 빨라진다 ---------- */
let musT=0,musN=0;
function music(){
 if(!S.music||!ac||ac.state!=='running')return;
 const t0=ac.currentTime;if(musT<t0)musT=t0+.05;
 while(musT<t0+.25){const w=world(),[root,scale,bpm,wave]=w.tune,id=WORLDS.indexOf(w),n=musN++%64,step=30/bpm/(foes.some(e=>e.boss)?1.3:1);
  const note=(f,v,d,type)=>{const o=ac.createOscillator(),a=ac.createGain(),l=ac.createBiquadFilter();o.type=type;o.frequency.value=f;l.type='lowpass';l.frequency.value=1500;a.gain.setValueAtTime(0,musT);a.gain.linearRampToValueAtTime(v,musT+.02);a.gain.exponentialRampToValueAtTime(.0004,musT+d);o.connect(l).connect(a).connect(ac.destination);o.start(musT);o.stop(musT+d+.02)};
  const deg=(n%32)>>3,base=[0,3,1,4][deg],hz=k=>root*2**((scale[((k%5)+5)%5]+12*Math.floor(k/5))/12);
  if(n%4===0)note(hz(base)/4*(n%8?1.5:1),.05,step*3.6,'triangle');
  if(hash(n%16+(n>47?16:0),id+3)>.42)note(hz(base+Math.floor(hash(n%32,id+50)*6)),wave==='sine'||wave==='triangle'?.032:.013,step*2.2,wave);
  musT+=step}
}

/* ---------- 화면 ---------- */
let seeCh=1,seeMid=1;
function stagesUI(){
 const top=frontier(),t=stageInfo(top);
 put($('bestt'),S.best?`최고 클리어: ${stageName(S.best)}`:'아직 클리어한 스테이지가 없어요');
 $('worlds').innerHTML=WORLDS.map((w,i)=>{const lock=stageId(i+1,1,1)>top,done=S.best>=(i+1)*100;return`<button data-ch="${i+1}" aria-pressed="${seeCh===i+1}" ${lock?'disabled':''} style="--a:${w.sky[1]};--b:${w.sky[3]}"><b>${i+1}</b><span>${w.n}</span><small>${lock?'잠금':done?'정복':i+1===t.ch?'도전 중':''}</small></button>`}).join('');
 put($('wname'),`Chapter ${String(seeCh).padStart(2,'0')} ${WORLDS[seeCh-1].n}`);
 $('mids').innerHTML=PLAN.map((_,i)=>`<button class="alt" data-mid="${i+1}" aria-pressed="${seeMid===i+1}" ${stageId(seeCh,i+1,1)>top?'disabled':''}>${i+1}</button>`).join('');
 $('subs').innerHTML=PLAN.map((_,i)=>{const g=stageId(seeCh,seeMid,i+1),q=stageInfo(g);return`<button data-g="${g}" class="${g===S.stage?'here':''} ${q.boss?'bs':''}" ${g>top?'disabled':''}><b>${stageNo(g)}</b><small>${kindLabel(q)}${q.boss?'':'<br>'+q.plan.count+'마리'}</small><small>${g>top?'잠금':g===S.stage?'지금 여기':g<=S.best?'클리어':'도전'}</small></button>`}).join('');
}
const bossName=e=>`${KIND[e.kind].n} ${e.name}`;
function hudText(){const b=foes.find(e=>e.boss),q=stageInfo(S.stage);
 return dg?dunHud():dungeon?'강화석 던전':q.boss?b?`${bossName(b)} · 남은 시간 ${Math.ceil(bossT)}초`:KIND[q.boss].n+' 등장 준비':`몬스터 ${killed} / ${q.plan.count}`}
function stageHud(){
 const q=stageInfo(S.stage);put($('wn'),dg?DUNGEONS[dg.k].n+' · '+DUN_DIFF[dg.d].n:`${chapter(S.stage)} · ${q.world.n}`);put($('sn'),'Stage '+(dg?dStage(dg.G):stageNo(S.stage)));$('dunexit').hidden=!dg;for(const k of['go','retry','stagebtn'])$(k).hidden=!!dg;
 put($('beststage'),S.best?`최고 ${stageInfo(S.best).ch}장 ${stageNo(S.best)}`:'최고 없음');
 for(const x of SPEEDS)$('x'+x).setAttribute('aria-pressed',S.speed===x);
 for(const k of['go','retry']){$(k).setAttribute('aria-pressed',S[k]);put($(k).lastChild,S[k]?'ON':'OFF')}
}
function stageInit(){
 $('ctl').innerHTML=`<div role="group" aria-label="게임 배속">${SPEEDS.map(x=>`<button id="x${x}" aria-label="${x}배속">${x}x</button>`).join('')}</div><button id="go">자동 진행<small></small></button><button id="retry">보스 재도전<small></small></button><button id="stagebtn">스테이지<small id="beststage"></small></button><button id="dunexit" hidden>던전 나가기</button>`;
 for(const x of SPEEDS)$('x'+x).onclick=()=>{S.speed=x;save();ui()};
 for(const k of['go','retry'])$(k).onclick=()=>{S[k]=!S[k];save();ui()};
 const show=()=>{const q=stageInfo(S.stage);seeCh=q.ch;seeMid=q.mid;stagesUI()};
 $('stagebtn').onclick=()=>{show();$('stages').showModal();$('wname').scrollIntoView()};
 $('stages').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.ch){seeCh=+d.ch;const t=stageInfo(frontier());seeMid=seeCh===t.ch?t.mid:1;stagesUI();$('wname').scrollIntoView({behavior:calm?'auto':'smooth'})}else if(d.mid){seeMid=+d.mid;stagesUI()}
  else if(d.g||b.id==='gotop'){const was=S.go;if(!pickStage(d.g?+d.g:frontier()))return toast('던전이나 쓰러진 동안에는 옮길 수 없어요');$('stages').close();toast(stageName(S.stage)+(was&&!S.go?' 반복 사냥. 자동 진행을 껐어요':'(으)로 이동했어요'));ui()}});
}
