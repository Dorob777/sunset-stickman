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
  for(let i=0;i<(r.items??0);i++)reward1('firstClear',r.grade,HX+70+i*34,60);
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

/* ---------- 배경: 월드 색으로 물들인 몬스터, 배경 물체, 날리는 것 ---------- */
const world=()=>dg?.world??stageInfo(S.stage).world;
let tinted=null;
function monsterSheet(){const w=world();if(!w.tint)return SHEET.c;if(tinted===w)return SHEET.t;tinted=w;
 const c=SHEET.t??=document.createElement('canvas'),i=SHEET.c;c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='color';x.globalAlpha=.55;x.fillStyle=w.tint;x.fillRect(0,0,c.width,c.height);x.globalAlpha=1;x.globalCompositeOperation='destination-in';x.drawImage(i,0,0);return c}
const poly=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
const rod=(w,...p)=>{g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()};
const ball=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7);g.fill()};
/* h: 0~1, 같은 물체라도 크기와 모양을 조금씩 바꾼다 */
const PROP={
 tree(h){rod(9,0,0,3,-48);ball(3,-78,30);ball(-20,-60,22);ball(26,-60,20)},
 pine(){rod(7,0,0,0,-30);for(const [y,w] of[[-18,34],[-48,27],[-76,19]])poly(-w,y,0,y-48,w,y)},
 beam(){rod(9,-34,0,-30,-92);rod(9,34,0,30,-92);rod(11,-44,-94,44,-94);rod(5,-30,-70,-8,-92);rod(5,30,-70,8,-92)},
 tomb(h){if(h>.5){rod(9,0,0,0,-58);rod(9,-17,-40,17,-40)}else{g.beginPath();g.moveTo(-19,0);g.lineTo(-19,-34);g.arc(0,-34,19,Math.PI,0);g.lineTo(19,0);g.fill()}},
 reed(h){for(let i=-3;i<4;i++){const y=-46-((i*37+h*90)%34);rod(2.5,i*8,0,i*9,y);rod(6,i*9,y,i*9,y-12)}},
 cactus(){rod(15,0,0,0,-78);rod(10,0,-30,-24,-32,-24,-56);rod(10,0,-44,22,-46,22,-66)},
 spike(h){poly(-32,0,-14,-62,-4,-34,8,-96-h*24,20,-30,28,-52,40,0)},
 pillar(h){const t=-58-h*56;poly(-13,0,-13,t,-4,t-9*h,4,t+5,13,t-4,13,0);poly(-20,0,-20,-9,20,-9,20,0);if(h>.45)poly(-20,t,-20,t-10,20,t-10,20,t)},
 coral(){rod(8,0,0,-2,-34,-22,-62);rod(8,-2,-34,16,-72);rod(6,8,-54,30,-64);rod(6,-14,-50,-34,-48);ball(-22,-64,7);ball(16,-74,7);ball(31,-65,6)},
 crystal(h){poly(-10,0,-15,-62-h*30,-4,-80-h*30,8,-60,10,0);poly(-14,0,-36,-34,-32,-48,-20,-42,-4,0);poly(6,0,24,-46,34,-50,37,-36,20,0)},
 tower(h){const t=-96-h*40;poly(-22,0,-20,t,20,t,22,0);for(const x of[-24,-7,10])poly(x,t+2,x,t-14,x+14,t-14,x+14,t+2)},
 gear(h){const y=-40;for(let i=0;i<10;i++){const a=i*.628+clock*.4*(h>.5?1:-1);rod(11,Math.cos(a)*24,y+Math.sin(a)*24,Math.cos(a)*38,y+Math.sin(a)*38)}g.lineWidth=13;g.beginPath();g.arc(0,y,24,0,7);g.stroke()}};
function drawProps(w){const off=scroll*.55;
 g.save();g.fillStyle=g.strokeStyle=PASS==='normal'?'#8080f0':tone(w.sky[3],-.35);
 for(let i=Math.floor(off/115)-1;i<(off+view())/115+1;i++){const h=hash(i,31);if(h<.28)continue;g.save();g.translate(i*115+hash(i,8)*60-off,-3);const k=.75+hash(i,5)*.45;g.scale(k,k);PROP[w.prop](hash(i,77));g.restore()}
 g.restore()}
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
