/* 장비 화면과 연출. 그림은 items.webp(SHEET.i), 상태 변경은 전부 bag.js의 함수를 거친다. */
const rcol=r=>RARITY[RARITIES[r]].color;
/* 128px 칸 하나를 캔버스로. 반지 2처럼 색을 돌려 쓰는 그림은 픽셀에서 색을 바꾼다(iOS 캔버스에는 filter가 없다) */
const ICON={};
function iconCanvas(t){
 return ICON[t.art+'/'+t.hue]??=(()=>{const n=ICONS.cell,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(SHEET.i,t.art%ICONS.cols*n,Math.floor(t.art/ICONS.cols)*n,n,n,0,0,n,n);
  if(t.hue){const d=x.getImageData(0,0,n,n),p=d.data,a=t.hue*Math.PI/180,C=Math.cos(a),K=Math.sin(a),m=[.213+C*.787-K*.213,.715-C*.715-K*.715,.072-C*.072+K*.928,.213-C*.213+K*.143,.715+C*.285+K*.14,.072-C*.072-K*.283,.213-C*.213-K*.787,.715-C*.715+K*.715,.072+C*.928+K*.072];
   for(let i=0;i<p.length;i+=4){const [r,g,b]=[p[i],p[i+1],p[i+2]];for(let j=0;j<3;j++)p[i+j]=r*m[j*3]+g*m[j*3+1]+b*m[j*3+2]}x.putImageData(d,0,0)}
  return c})();
}

/* ---------- 전투 연출: 속성별 타격 조각, 연쇄선, 바닥에 떨어진 장비 ---------- */
let parts=[],arcs=[],loot=[];
const SHAPE={physical:'line',fire:'flame',cold:'shard',lightning:'bolt',poison:'bubble',holy:'cross',dark:'orb',wind:'curl',earth:'rock'};
function burst(x,y,c,n,shape='orb'){for(let i=0;i<n&&parts.length<110;i++){const a=Math.random()*6.3,v=30+Math.random()*90;
 parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(shape==='flame'||shape==='bubble'?70:20),g:shape==='rock'?320:shape==='flame'||shape==='bubble'?-60:60,t:0,l:.35+Math.random()*.25,c,s:shape,z:3+Math.random()*4,a})}}
const spark=(e,el,crit)=>burst(e.x-e.w*.2,-e.h*.55-(MOB[e.k].air||0),ELEMENT[el].color,crit?7:3,SHAPE[el]);
const arc=(a,l,el)=>arcs.push({p:[a,...l].map(e=>[e.x,-e.h*.5-(MOB[e.k].air||0)]),t:.25,c:ELEMENT[el].color});
function showLoot(i,x,y,to){const t=T(i);
 if(to!=='trash'||t.r>2)loot.push({i:t,x:Math.min(x,view()-30),y,vy:150,t:0,to,land:false});
 if(loot.length>12)loot.shift();
 if(t.r>2)chime(t.r);
 if(t.r>3)toast(`${rar(i).n} 장비 획득! ${t.n}`,t.r);
}
let lastScroll=0;
function fxStep(dt){ // 타격 효과는 배속을 따르고, 떨어진 장비는 읽을 수 있게 실제 시간으로 움직인다. 전투 계산과는 무관하다
 const d=dt*S.speed/3;
 for(const p of parts){p.t+=d;p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=p.g*d}parts=parts.filter(p=>p.t<p.l);
 arcs=arcs.filter(a=>(a.t-=d)>0);
 const w=scroll-lastScroll;lastScroll=scroll;
 for(const l of loot){l.t+=dt;if(!l.land){l.vy-=520*dt;l.y+=l.vy*dt;if(l.y<=0){l.y=0;if(l.vy<-90)l.vy*=-.35;else l.land=true}}if(l.t<lootStay(l))l.x=Math.max(HX+34,l.x-w)}
 loot=loot.filter(l=>l.t<lootStay(l)+.4);
 vfx.forEach(v=>v.t+=d);vfx=vfx.filter(v=>v.t<v.T);
 const s=worn().find(i=>T(i).slot==='weapon');
 if(s&&s.enhancement>=10&&down<=0&&Math.random()<dt*(s.enhancement-6))parts.length<110&&parts.push({x:HX+20+Math.random()*34,y:-28-Math.random()*48,vx:0,vy:-14,g:-10,t:0,l:.7,c:ELEMENT[T(s).el].color,s:'orb',z:1.5+s.enhancement/12,a:0});
}
const lootStay=l=>l.i.r>2?2.6:1.5;
function shape(p){const z=p.z*(1-p.t/p.l*.6);g.fillStyle=g.strokeStyle=p.c;g.lineWidth=2;g.beginPath();
 if(p.s==='line'){g.moveTo(-z*2,0);g.lineTo(z*2,0);return g.stroke()}
 if(p.s==='bolt'){g.moveTo(-z*2,-z);g.lineTo(0,z);g.lineTo(z*.4,-z);g.lineTo(z*2.2,z);return g.stroke()}
 if(p.s==='curl'){g.arc(0,0,z*1.7,0,3.6);return g.stroke()}
 if(p.s==='bubble'){g.arc(0,0,z,0,7);return g.stroke()}
 if(p.s==='shard'){g.moveTo(0,-z*2);g.lineTo(z*.8,0);g.lineTo(0,z*2);g.lineTo(-z*.8,0)}
 else if(p.s==='flame'){g.moveTo(0,-z*2);g.quadraticCurveTo(z*1.6,z*.4,0,z);g.quadraticCurveTo(-z*1.6,z*.4,0,-z*2)}
 else if(p.s==='cross'){g.rect(-z*.35,-z*1.6,z*.7,z*3.2);g.rect(-z*1.6,-z*.35,z*3.2,z*.7)}
 else if(p.s==='rock')g.rect(-z*.8,-z*.7,z*1.6,z*1.4);else g.arc(0,0,z*.8,0,7);
 g.fill()}
function drawLoot(){
 for(const l of loot){const stay=lootStay(l),k=Math.max(0,l.t-stay)/.4,z=26,tx=view()-40,x=mix(l.x,tx,k*k),y=-l.y-15-Math.sin(Math.min(1,k)*Math.PI)*20+k*14;
  if(PASS==='normal'){g.clearRect(x-z/2-3,y-z/2-3,z+6,z+6);continue}
  const c=rcol(l.i.r),b=calm?1:.8+.2*Math.sin(l.t*7);
  if(!k){const q=g.createRadialGradient(x,0,1,x,0,24);q.addColorStop(0,c);q.addColorStop(1,c+'00');g.save();g.translate(0,1);g.scale(1,.32);g.globalAlpha=b;g.fillStyle=q;g.fillRect(x-26,-26,52,52);g.restore();
   if(l.i.r>2){const w=6+l.i.r*2.5,h=l.i.r>3?230:150,p=g.createLinearGradient(0,-h,0,0);p.addColorStop(0,c+'00');p.addColorStop(1,c);g.save();g.globalAlpha=.75*b;g.fillStyle=p;g.fillRect(x-w/2,-h,w,h);g.fillStyle='#fff8';g.fillRect(x-w/8,-h*.7,w/4,h*.7);g.restore()}}
  g.save();g.globalAlpha=1-k*.6;g.translate(x,y);if(!l.land)g.rotate(l.t*9);g.scale(1-k*.5,1-k*.5);g.drawImage(iconCanvas(l.i),-z/2,-z/2,z,z);g.restore();
  if(!k&&l.land)text(l.i.n+(l.to==='box'?' (보관함)':l.to==='trash'?' (분해)':''),x,y-19-loot.indexOf(l)%3*12,11,l.i.r?c:'#fff')}
 if(PASS==='normal')return;
 for(const a of arcs){g.save();g.globalAlpha=Math.min(1,a.t*6);g.strokeStyle=a.c;g.lineWidth=3.5;g.beginPath();a.p.forEach(([x,y],i)=>{if(!i)return g.moveTo(x,y);const [u,v]=a.p[i-1];for(let j=1;j<4;j++)g.lineTo(mix(u,x,j/4)+Math.random()*10-5,mix(v,y,j/4)+Math.random()*24-12);g.lineTo(x,y)});g.stroke();g.strokeStyle='#fff';g.lineWidth=1.2;g.stroke();g.restore()}
 for(const p of parts){g.save();g.globalAlpha=Math.min(1,(p.l-p.t)*5);g.translate(p.x,p.y);g.rotate(p.s==='line'||p.s==='shard'?p.a:0);shape(p);g.restore()}
}
/* 몬스터 발밑: 종류 표시와 걸려 있는 상태이상 */
function drawFoeMarks(e){
 const q=KIND[e.kind];if(q.color&&!e.boss){g.save();g.globalAlpha=.85;g.strokeStyle=q.color;g.lineWidth=2.5;g.beginPath();g.ellipse(e.x,1,e.w*.46,5,0,0,7);g.stroke();g.restore()}
 let i=0;for(const k in e.st){g.fillStyle=STATUS[k].color;g.beginPath();g.arc(e.x-12+i++*8,-e.h-(MOB[e.k].air||0)-20,3,0,7);g.fill()}
 if(e.b?.barrier>0){g.save();g.globalAlpha=.35+.4*Math.min(1,e.b.barrier/e.max*4);g.strokeStyle='#7fd8ff';g.lineWidth=3;g.beginPath();g.ellipse(e.x,-e.h*.5,e.w*.52,e.h*.6,0,0,7);g.stroke();g.restore()}
}
function drawHeroMarks(){
 if(mana>0&&manaMax())bar(HX-24,-heroTop()+7,48,mana/manaMax(),'#5a8cff');
 if(barrier>0||inv>0||nul>0){g.save();g.globalAlpha=inv>0?.85:nul>0?.6:.2+.4*Math.min(1,barrier/D.maxHp*2);g.strokeStyle=inv>0||nul>0?'#fff3a0':'#7fd8ff';g.lineWidth=3;g.beginPath();g.ellipse(HX+4,-46,46,54,0,0,7);g.stroke();g.restore()}
 let i=0;for(const k in hst){g.fillStyle=STATUS[k].color;g.beginPath();g.arc(HX-20+i++*9,-120,3.5,0,7);g.fill()}
}

/* ---------- 착용 모습: 원래 그림의 장비를 지우고 새 장비를 그려 동작마다 한 장씩 만들어 둔다 ----------
   좌표는 atlas 그림 안의 픽셀. weapon [손x,손y,크기,회전], 나머지 [가운데x,가운데y,크기,회전]. cut은 지울 다각형 */
const POSE={},PAD=70;
const WEAR={
 idle:{weapon:[274,192,205,.1],shield:[134,197,128,0],helmet:[192,86,172,0],armor:[208,198,112,0],
  cut:{weapon:[250,195,268,222,248,226,238,206,250,196,276,166,268,152,284,138,300,146,372,54,429,40,429,74,416,108,334,176,340,192,320,204,304,196,300,180,282,170],helmet:[34,72,34,0,190,0,270,40,270,106,250,108,244,96,184,94,160,100,166,130,150,132,122,116,118,76,130,48]},eye:[180,98,30,1]},
 jump:{weapon:[132,88,104,-1.28],helmet:[78,74,86,0],armor:[88,122,52,0],
  cut:{weapon:[34,0,64,0,124,50,130,66,144,68,146,80,116,88,116,76,110,76,92,68,34,20],helmet:[0,88,0,44,80,40,114,60,112,88,102,90,78,89,68,92,68,96,58,98,48,84,48,72]},eye:[78,90,15,.9]},
 slash:{weapon:[106,110,96,.62],helmet:[82,62,86,0],armor:[72,114,54,0],
  cut:{weapon:[0,0,183,0,183,130,98,124,98,114,112,112,114,96,122,88,122,56,104,44,84,38,60,30,20,40,0,56],helmet:[2,68,2,40,40,28,82,38,120,56,118,84,108,84,100,78,80,77,72,82,72,90,60,88,48,76]},eye:[80,79,15,1]},
 run:{weapon:[34,56,92,-2.35],helmet:[116,40,86,.12],armor:[84,86,52,.25],
  cut:{weapon:[0,38,30,38,44,50,38,62,20,60,0,56],helmet:[28,30,28,0,124,0,148,38,146,62,138,66,132,58,112,52,106,62,96,62,78,48,80,30,100,22]},eye:[111,55,15,1.1]},
 block:{shield:[117,84,88,0],helmet:[70,50,84,0],armor:[72,102,50,0],
  cut:{helmet:[0,54,0,16,84,14,104,34,104,46,92,50,90,66,72,64,68,68,58,70,44,62,42,50]},eye:[69,64,14,1]}};
const FLAT='rgb(128,128,120)';
function dress(){
 if(!SHEET.i)return;const by={};for(const i of worn())by[T(i).slot]=i;
 for(const name in WEAR){const p=makePose(HERO[S.hero.on],name,by);if(p)POSE[name]=p;else delete POSE[name]}
}
/* 인간 남성은 원래 그림을 쓰므로 장비가 없으면 만들 것이 없다. 다른 영웅은 얼굴이 보이도록 투구를 그리지 않는다(능력치는 그대로) */
function makePose(H,name,worn_,maps=['c','n','o']){
  const by={...worn_},plain=H.id==='human_M';if(!plain)delete by.helmet;
  const q=WEAR[name],[ax,ay,w,h]=ATLAS[name],on=['weapon','armor','shield','helmet'].filter(k=>by[k]&&(q[k])),L=plain?null:lookOf(H);
  if(!on.length&&plain)return null;
  const mk=()=>{const c=document.createElement('canvas');c.width=w+PAD*2;c.height=h+PAD*2;const x=c.getContext('2d');x.translate(PAD,PAD);return x};
  const poly=(x,p)=>{x.beginPath();for(let i=0;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.closePath();x.fill()};
  const layer=(k,x,flat)=>{const t=T(by[k]),[px,py,z,a]=q[k],ic=iconCanvas(t),b=ICONS.box[t.art];x.save();x.translate(px,py);x.rotate(a);
   const src=flat?silhouette(ic,flat):ic;
   if(!flat&&k==='weapon'){const e=by[k].enhancement;if(e||t.r>2){x.shadowColor=ELEMENT[t.el].color;x.shadowBlur=(t.r*2+e*.8)*z/130}}
   if(k==='weapon')x.drawImage(src,-.24*z,-.78*z,z,z);
   else{const s=z/Math.max(b[2],b[3]);x.drawImage(src,-(b[0]+b[2]/2)*s,-(b[1]+b[3]/2)*s,ICONS.cell*s,ICONS.cell*s)}
   x.restore()};
  /* 영웅마다 다른 부분. 재질 맵에는 같은 모양을 단색으로 넣는다 */
  const art=(x,flat,[px,py,z,a],unit,f)=>{const t=mk();t.save();t.translate(px,py);t.rotate(a);t.scale(z/unit,z/unit);f(t);t.restore();x.drawImage(flat?silhouette(t.canvas,flat):t.canvas,-PAD,-PAD)};
  const at=q.helmet,fem=H.sex==='F',face=[at[0]+2*at[2]/172,at[1]+(fem?14:8)*at[2]/172,at[2]*(fem?.88:1),at[3]]; // 여성은 머리를 줄여 성인 비율로
  const out={};
  for(const m of maps){const x=mk(),base=mk(),flat=m==='n'?FLAT:m==='o'?'#fff':0;
   if(L&&m==='c')base.drawImage(bodyOf(H,name),0,0);else base.drawImage(SHEET[m],ax,ay,w,h,0,0,w,h);base.globalCompositeOperation='destination-out';for(const k of L?[...on,'helmet']:on)if(q.cut[k])poly(base,q.cut[k]);
   if(L){art(x,flat,q.armor,112,t=>bodyBack(t,L));art(x,flat,face,172,t=>headBack(t,L))}
   if(name==='idle'&&by.shield){base.globalCompositeOperation='source-atop';base.fillStyle=m==='c'?L?mixc(L.cape,'#1a0c1c',.45):'#6e1219':flat;poly(base,[94,152,126,140,176,152,174,214,146,264,106,240,92,200])}
   if(by.weapon&&q.weapon)layer('weapon',x,flat);
   if(name==='slash'&&by.weapon&&!flat)slashArc(x,ELEMENT[T(by.weapon).el].color);
   x.drawImage(base.canvas,-PAD,-PAD);if(L)art(x,flat,q.armor,112,t=>bodyFront(t,L,H));
   if(by.helmet){const [ex,ey,ez]=q.eye;x.fillStyle=flat||'#0b0a0c';x.beginPath();x.ellipse(ex+ez*.55,ey-ez*.1,ez*2,ez*1.65,0,0,7);x.fill()}
   if(by.armor)layer('armor',x,flat);
   if(L)art(x,flat,face,172,t=>head(t,L,H));if(L&&FRONT[name]&&!by.shield){x.save();x.beginPath();FRONT[name].forEach((v,i,a)=>i%2||x.lineTo(v,a[i+1]));x.clip();x.drawImage(base.canvas,-PAD,-PAD);x.restore()}
   if(by.shield&&q.shield)layer('shield',x,flat);
   if(by.helmet){layer('helmet',x,flat);if(!flat&&!CLOSED_HELMET.includes(T(by.helmet).artNo))eyes(x,q.eye)}
   out[m]=x.canvas}
  out.w=silhouette(out.c,'#fff');return out}
function silhouette(c,col){const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const x=o.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,o.width,o.height);return o}
function eyes(x,[ex,ey,z,k]){x.fillStyle='#fff';x.beginPath();x.moveTo(ex,ey);x.lineTo(ex+z,ey+z*.55);x.quadraticCurveTo(ex+z*.4,ey+z*1.1,ex,ey);x.fill();x.beginPath();x.moveTo(ex+z*1.5,ey+z*.65);x.lineTo(ex+z*2.1*k,ey+z*.15);x.quadraticCurveTo(ex+z*2.1*k,ey+z*1,ex+z*1.5,ey+z*.65);x.fill()}
function slashArc(x,c){const q=x.createLinearGradient(8,20,180,80);q.addColorStop(0,c+'00');q.addColorStop(.45,c);q.addColorStop(1,'#fff');
 x.fillStyle=q;x.beginPath();x.moveTo(8,22);x.bezierCurveTo(70,-12,176,-8,182,60);x.quadraticCurveTo(182,82,172,94);x.quadraticCurveTo(154,92,142,84);x.bezierCurveTo(152,40,96,10,8,22);x.fill()}

/* ---------- 소리와 알림 ---------- */
let ac;addEventListener('pointerdown',()=>{try{ac??=new(window.AudioContext||webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}});
const TUNE=[[392],[523,659],[523,659,784],[659,784,988,1319],[392,523,659,784,1047,1319],[196,392,466,587,784,932,1175,1568]];
function chime(r){if(!S.sound||!ac||ac.state!=='running')return;TUNE[r].forEach((f,i)=>{for(const [m,v] of r>3?[[1,.09],[.5,.07],[2.01,.03]]:[[1,.08]]){const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime+i*.085;o.type=r>2?'triangle':'sine';o.frequency.value=f*m;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.012);a.gain.exponentialRampToValueAtTime(.0005,t+.35+r*.12);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+.4+r*.12)}});
 if(r>3){const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.6,ac.sampleRate),d=b.getChannelData(0),a=ac.createGain(),l=ac.createBiquadFilter();for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2;n.buffer=b;l.type='lowpass';l.frequency.value=r>4?900:500;a.gain.value=r>4?.35:.2;n.connect(l).connect(a).connect(ac.destination);n.start()}}
let toastT=0;
function toast(msg,r){const e=$('toast');([...document.querySelectorAll('dialog[open]')].at(-1)??document.body).append(e);e.textContent=msg;e.style.setProperty('--c',r==null?'#43204a':rcol(r));e.className=r==null?'on':'on hot';clearTimeout(toastT);toastT=setTimeout(()=>e.className='',r==null?2200:3200)}

/* ---------- 아이템 창 ---------- */
const icon=t=>`<i class="ic" style="background-position:${t.art%ICONS.cols/(ICONS.cols-1)*100}% ${Math.floor(t.art/ICONS.cols)/(ICONS.rows-1)*100}%${t.hue?`;filter:hue-rotate(${t.hue}deg)`:''}"></i>`;
function cell(i,mark=''){const t=T(i);return`<button class="cell r${t.r}" style="--c:${rcol(t.r)}" data-id="${i.instanceId}" aria-label="${rar(i).n} ${t.n} 레벨 ${i.itemLevel}${i.enhancement?' +'+i.enhancement:''}">${icon(t)}${isWorn(i)?'<span class="tag">EQUIPPED</span>':i.isNew?'<span class="tag nw">NEW</span>':''}<small>Lv.${i.itemLevel}</small>${i.enhancement?`<b>+${i.enhancement}</b>`:''}<em>${i.isLocked?'잠금':i.isFavorite?'★':''}</em>${mark}</button>`}
const view_={slot:'',rarity:'',sort:'power',max:1};
function shown(){return bagItems().filter(i=>(!view_.slot||T(i).slot===view_.slot)&&(view_.rarity===''||T(i).r===+view_.rarity))}
let listed=[]; // 화면에 보이는 장비. 창을 연 사이 주운 장비가 함께 정리되지 않게 한다
function bagUI(){
 const now=power(statsNow(),S.stage);
 $('worn').innerHTML=Object.keys(SLOTS).map(k=>{const i=byId(S.gear[k]);return i?cell(i):`<div class="cell none">${SLOTS[k].n}</div>`}).join('')+`<div class="cp">전투력<b>${fmt(Math.floor(now))}</b></div>`;
 const pw=new Map(shown().map(i=>[i,itemPower(i)])),l=[...pw.keys()].sort((a,b)=>b.isFavorite-a.isFavorite||(view_.sort==='power'?pw.get(b)-pw.get(a):view_.sort==='level'?b.itemLevel-a.itemLevel:b.acquiredAt-a.acquiredAt));
 listed=l;$('list').innerHTML=l.map(i=>cell(i,pw.get(i)>now?'<u>▲</u>':'')).join('')||'<p>여기에 해당하는 장비가 없어요. 보스는 반드시 장비를 떨어뜨려요.</p>';
 put($('bagt'),`아이템 ${bagItems().length}/${bagSize()}`);
 const top=S.bagUp>=BAG_UP.max;$('growbtn').disabled=top||S.gold<bagCost();$('growbtn').dataset.ask='';$('growbtn').innerHTML=top?'가방 최대 크기':`가방 ${BAG_UP.size}칸 늘리기<small>${fmt(bagCost())} 골드</small>`;
 $('boxbtn').hidden=!S.box.length;put($('boxbtn'),`임시 보관함 ${S.box.length}개 가져오기`);
 const n=shown().filter(i=>canDump(i)&&T(i).r<=view_.max).length;
 for(const [id,w] of[['sellall','판매'],['breakall','분해']]){put($(id),`${n}개 ${w}`);$(id).disabled=!n;$(id).dataset.ask=''}
 $('sound').checked=S.sound;$('music').checked=S.music;$('gearlook').checked=S.gearLook;$('trash').querySelectorAll('input').forEach(c=>c.checked=!!S.trash[c.value]);
 unseen=0;
}
/* 되돌릴 수 없는 버튼: 한 번 누르면 묻고, 3초 안에 다시 누르면 실행한다 */
function twice(b,msg,f){if(b.dataset.ask){b.dataset.ask='';return f()}b.dataset.ask='1';const old=b.innerHTML;b.textContent=msg;setTimeout(()=>{if(b.dataset.ask){b.dataset.ask='';b.innerHTML=old}},3000)}

/* ---------- 장비 상세, 강화, 재련 ---------- */
let cur=null,locks=new Set,picked=null;
/* 최종 능력치 표. [능력치, 이름, 단위, 항상 표시] 그 밖의 옵션은 어느 한쪽에라도 있을 때만 나온다 */
const ROWS=[['attack','공격력','',1],['defense','방어력','',1],['maxHp','최대 체력','',1],['attackSpeed','공격속도',2,1],['criticalChance','치명타 확률','%',1],['criticalDamage','치명타 피해','%',1],['armorPenetration','방어력 관통','%',1],['damageReduction','피해 감소','%',1],['lifeSteal','생명력 흡수','%',1],['skillDamage','스킬 피해','%',1],['regen','초당 회복','']];
for(const k in OPTION)if(!/(Flat|Percent)$|^hpRegen$/.test(k)&&!ROWS.some(r=>r[0]===k))ROWS.push([k,OPT(k).n,'%']);
function statTable(a,b,diff){const row=(n,x,y,u)=>{const f=v=>u===2?v.toFixed(2):u?pc(v):fmt(Math.round(v)),d=y-x,z=Math.abs(d)<.005||f(x)===f(y);return z&&diff?'':`<tr><th>${n}</th><td>${f(x)}</td><td>${f(y)}</td><td class="${z?'same':d>0?'up':'dn'}">${z?'변화 없음':(d>0?'▲ +':'▼ -')+f(Math.abs(d))}</td></tr>`};
 return`<table class="cmp"><tr><th></th><td>지금</td><td>교체 후</td><td>변화</td></tr>${row('전투력',power(a,S.stage),power(b,S.stage),'')}${ROWS.map(([k,n,u,must])=>must||a[k]>.005||b[k]>.005?row(n,a[k],b[k],u):'').join('')}</table>`}
const delta=(d,f)=>Math.abs(d)<.005?'<span>변화 없음</span>':`<span class="${d>0?'up':'dn'}">${d>0?'▲ +':'▼ -'}${f(Math.abs(d))}</span>`;
function optRow(o,i,ctl=''){const q=quality(o,i);return`<li>${ctl}<div><span>${statText(o.stat,o.value)}</span><small style="color:${q.c}">${q.n}</small><div class="ga"><i style="width:${Math.max(4,q.p*100)}%;background:${q.c}"></i></div>${q.lo!=null?`<small>범위 ${fmt(q.lo)}~${fmt(q.hi)}</small>`:''}</div></li>`}
const costText=c=>`<small>${fmt(c.gold)} 골드 · 강화석 ${fmt(c.stone)}</small>`;
const SOURCE={monsterDrop:'몬스터 드롭',goldSummon:'골드 소환',dungeon:'강화석 던전',equipmentDungeon:'장비의 거리',treasureChest:'보물상자',firstClear:'최초 클리어 보상',equipmentFusion:'장비 합성',offline:'오프라인 보상',legacy:'이전 버전 장비'};
function itemCard(i,label,id=''){if(!i)return`<div class="card none" style="--c:#cbb39a">${label}<br>비어 있음</div>`;const t=T(i),k=SLOTS[t.slot].stat,v=baseValue(i);
 return`<div class="card" style="--c:${rcol(t.r)}"><p>${label}</p>${icon(t)}<b ${id&&`id="${id}"`}>${t.n}${i.enhancement?' +'+i.enhancement:''}</b><p><strong style="color:${rcol(t.r)}">${rar(i).n}</strong> · Lv.${i.itemLevel} · 강화 +${i.enhancement}</p><ul><li>${BASE_NAME[k]} +${k==='skillDamage'?pc(v):fmt(Math.round(v))}</li><li>${statText(ELEMENT[t.el].innate[0],ELEMENT[t.el].innate[1]*rar(i).innate)}</li></ul>${i.randomOptions.length?`<ul>${i.randomOptions.map(o=>`<li>${statText(o.stat,o.value)}</li>`).join('')}</ul>`:''}${t.fx?`<ul><li>${t.fx.name}: ${fxText(t.fx)}</li></ul>`:''}</div>`}
function openItem(i){if(!i)return;i.isNew=false;cur=i.instanceId;locks=new Set;picked=null;itemUI();if(!$('item').open)$('item').showModal();$('item').scrollTop=0}
function itemUI(){
 const i=byId(cur)??S.box.find(x=>x.instanceId===cur);if(!i)return $('item').close();
 const t=T(i),on=isWorn(i),k=SLOTS[t.slot].stat,v=baseValue(i),bf=x=>k==='skillDamage'?pc(x):fmt(Math.round(x)),pend=S.pend?.id===cur&&S.pend,mx=i.enhancement>=MAXENH,ec=enhanceCost(i);
 const now=statsNow(),nx=statsWith(i);
 const okPay=c=>S.gold>=c.gold&&S.stone>=c.stone,rf=(m,txt,dis)=>{const c=refineCost(i,m,m==='one'?0:locks.size);return`<button data-r="${m}" ${dis||!okPay(c)?'disabled':''}>${txt}${costText(c)}</button>`};
 $('itemb').innerHTML=`${on?`<div class="hd r${t.r}" style="--c:${rcol(t.r)}"><div class="pic">${icon(t)}</div><div><strong style="color:${rcol(t.r)}">${rar(i).n} ${SLOTS[t.slot].n} · 착용 중</strong><h2 id="itemt">${t.n}${i.enhancement?' +'+i.enhancement:''}</h2><small>${t.en} · Lv.${i.itemLevel} · ${ELEMENT[t.el].n} 속성</small></div></div>
 <h3>기본 능력치</h3><p class="base">${BASE_NAME[k]} <b>+${bf(v)}</b></p><p>${statText(ELEMENT[t.el].innate[0],ELEMENT[t.el].innate[1]*rar(i).innate)} <small>(${ELEMENT[t.el].n} 속성)</small></p>`
 :`<div class="duo">${itemCard(byId(S.gear[t.slot]),'착용 중')}${itemCard(i,'선택한 장비','itemt')}</div><h3>교체하면 바뀌는 최종 능력치</h3>${statTable(now,nx)}`}
 ${i.randomOptions.length?`<h3>랜덤 옵션</h3><ul class="op">${i.randomOptions.map(o=>optRow(o,i,pend?'':`<label><input type="checkbox" data-l="${o.stat}" ${locks.has(o.stat)?'checked':''}>잠금</label><label><input type="radio" name="pk" data-p="${o.stat}" ${picked===o.stat?'checked':''}>선택</label>`)).join('')}</ul>`:''}
 ${on&&t.fx?`<h3>${['','','','유니크','전설','유물'][t.r]} 효과: ${t.fx.name}</h3><p class="fxp" style="--c:${rcol(t.r)}">${fxText(t.fx)}</p>`:''}
 ${pend?`<h3>재련 결과</h3><ul class="op new">${pend.options.map(o=>optRow(o,i)).join('')}</ul><p>전투력 ${delta(power(statsWith({...i,randomOptions:pend.options}),S.stage)-power(nx,S.stage),x=>fmt(Math.round(x)))}</p><div class="act"><button data-a="old" class="alt">이전 옵션 유지</button><button data-a="new">새 옵션 적용</button></div>`:''}
 ${byId(cur)?`<h3>강화</h3><p>${mx?'최고 단계예요':`+${i.enhancement} → +${i.enhancement+1}: ${BASE_NAME[k]} ${bf(v)} → <span class="up">${bf(baseValue(i,i.enhancement+1))}</span>`}</p>${mx?'':`<p>비용 ${costText(ec)}</p>`}
 ${i.randomOptions.length&&!pend?`<h3>재련</h3><p>${S.pend?'다른 장비의 재련 결과를 먼저 골라 주세요.':`잠근 옵션 ${locks.size}개는 그대로 두고, 잠글수록 비용이 두 배가 돼요.`}</p>${S.pend?'':`<div class="act wrap">${rf('all','옵션 모두 다시 뽑기',locks.size>=i.randomOptions.length)}${rf('value','수치만 다시 뽑기',locks.size>=i.randomOptions.length)}${rf('one','선택한 하나만 바꾸기',!picked)}</div>`}`:''}
`:'<p>임시 보관함에 있어요. 가방을 비우고 가져오세요.</p>'}
 <p class="src">${SOURCE[i.acquisitionSource]??''}${i.sourceMonsterId?' · '+MOB_NAME[i.sourceMonsterId]:''}${i.sourceStage?` · ${i.acquisitionSource==='equipmentDungeon'?dName(i.sourceStage):i.sourceStage<=STAGES?stageName(i.sourceStage):i.sourceStage}`:''} · ${new Date(i.acquiredAt||0).toLocaleString('ko',{dateStyle:'short',timeStyle:'short'})}</p>
 <div class="act bar four">${byId(cur)?`<button data-a="${on?'off':'on'}">${on?'장비 해제':'장비 장착'}</button><button class="alt" data-a="lock">${i.isLocked?'잠금 풀기':'장비 잠금'}</button><button class="alt" data-a="fav">${i.isFavorite?'★ 해제':'즐겨찾기'}</button><button data-a="enh" ${mx||!okPay(ec)?'disabled':''}>강화<small>${mx?'최고':'+'+(i.enhancement+1)}</small></button>
 <button class="alt" data-a="fuse" ${canFuse(i)?'':'disabled'}>합성</button><button class="alt" data-a="sell" ${canDump(i)?'':'disabled'}>판매<small>${fmt(sellPrice(i))} 골드</small></button><button class="alt" data-a="break" ${canDump(i)?'':'disabled'}>분해<small>강화석 ${fmt(salvageStones(i))}</small></button>`:''}<button class="alt" data-a="close">닫기</button></div>`;
}
const after=()=>{save();itemUI();if($('bag').open)bagUI();ui()};
function itemClick(e){
 const b=e.target.closest('button');if(!b||b.disabled)return;const i=byId(cur),a=b.dataset.a;if(a==='close')return $('item').close();if(!i)return;
 if(a==='fuse'){$('item').close();return openFuse(i)}
 if(b.dataset.r){if(refineRoll(i,b.dataset.r,{locks:[...locks],stat:picked})){after();$('itemb').querySelector('.new')?.scrollIntoView({block:'center'})}return}
 if(a==='sell'||a==='break')return twice(b,'한 번 더 누르면 '+(a==='sell'?'판매':'분해'),()=>{dump([i],a==='sell'?'sell':'salvage');$('item').close();after();if(sum.state==='done')sumUI();if($('fuse').open)fuseUI()});
 if(a==='on')equip(i);else if(a==='off'){if(!unequip(i))toast('가방이 가득 차서 벗을 수 없어요')}
 else if(a==='lock')i.isLocked=!i.isLocked;else if(a==='fav')i.isFavorite=!i.isFavorite;
 else if(a==='enh'){if(enhance(i)&&i.enhancement%5===0){chime(3);toast(`+${i.enhancement} 강화 성공!`)}}
 else if(a==='old'||a==='new')refinePick(a==='new');
 after();
}

/* ---------- 소환 ---------- */
const sum={kind:'gear',state:'idle',t:0,items:[],n:1,best:0,parts:[]};
const SUM_TIME=[.9,1.1,1.4,1.8,2.3,3];
const KINDS={gear:'장비',skill:'스킬',hero:'영웅',pet:'펫'};
function sumUI(){
 put($('sumg'),fmt(Math.floor(S.gold))+' 골드');put($('sumn'),`누적 ${KINDS[sum.kind]} 소환 ${({gear:S.stats.summons,skill:S.skill.pulls,hero:S.hero.pulls,pet:S.pet.pulls})[sum.kind].toLocaleString()}회`);
 const play=sum.state==='play',done=sum.state==='done';
 $('skip').hidden=!play;$('sumcv').hidden=done;$('sumr').hidden=!done;$('sumbtn').hidden=play;$('sumagain').hidden=!done;
 const c=S.paid[sum.kind],q=n=>fmt(SUMMON_COST(n,c))+' G';
 $('one').innerHTML=`1회 소환<small>${q(1)}</small>`;$('ten').innerHTML=`${SUMMON.many}회 소환<small>${q(SUMMON.many)}</small><mark>${SUMMON.discount*100}% 할인</mark>`;
 put($('sumup'),`${SUMMON.step-c%SUMMON.step}회 더 소환하면 가격이 ${SUMMON.raise*100}% 올라요`);
 put($('sumt'),KINDS[sum.kind]+' 소환');put($('ratest'),sum.kind==='hero'?'영웅 획득 확률':'등급별 획득 확률');for(const k in KINDS){$('tab-'+k).setAttribute('aria-pressed',sum.kind===k);$('tab-'+k).disabled=play}
 put($('sumagain'),`다시 뽑기 (${sum.n}회)`);
 if(done)$('sumr').innerHTML=sum.items.map((i,k)=>{const h=i.pet?petById(i.pet.id)?petCell(i.pet,`<span>${petName(i.pet)}</span>`):'<div class="cell none">합성함</div>':i.hero?heroCell(i):i.skill?skCell(i.skill,`<span>${SKILL[i.skill].n}</span><q>${{new:'새 스킬',mat:'재료 +1',essence:'정수 +1'}[i.how]}</q>`):byId(i.instanceId)?cell(i,`<span>${T(i).n}</span>`):`<div class="cell none">정리함</div>`;return h.replace('class="cell','class="flip cell').replace('style="',`style="animation-delay:${k*60}ms;`)}).join('');
}
function openSummon(k){if(sum.state==='play')return;Object.assign(sum,{kind:k,state:'idle',t:0});$('rates').innerHTML=ratesHTML();sumUI();if(!$('summon').open)$('summon').showModal()}
function startSummon(n){
 const r={gear:summon,skill:summonSkill,hero:summonHero,pet:summonPet}[sum.kind](n);if(r.error)return toast(r.error);
 Object.assign(sum,{state:'play',t:0,items:r.items,n,best:Math.max(...r.items.map(i=>i.hero||i.pet?i.r:i.skill?SKILL[i.skill].r:T(i).r)),parts:[]});$('sumr').className=n===1?'solo':'';sumUI();ui();chime(0);
}
function endSummon(){if(sum.state!=='play')return;sum.state='done';summonBusy=false;$('summon').classList.remove('quake');chime(sum.best);
 $('sumr').style.setProperty('--c',rcol(sum.best));$('sumr').dataset.best=sum.best;sumUI();if(sum.best>3)toast(sum.kind==='hero'?'완성 영웅 등장!':`${RARITY[RARITIES[sum.best]].n} ${KINDS[sum.kind]} 등장!`,sum.best)}
/* 마법진: 대기 중에는 천천히 돌고, 소환하면 가장 높은 등급의 색과 연출로 바뀐다 */
/* 합성도 같은 마법진을 쓴다. sum.icons가 있으면 재료가 가운데로 모이고, 전설과 유물은 빛기둥이 선다 */
function drawCircle(c,sum,dt,end){
 const x=c.getContext('2d'),d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;
 if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 sum.t+=dt;const play=sum.state==='play',T1=SUM_TIME[sum.best],p=play?Math.min(1,sum.t/T1):0,rv=Math.max(0,(p-.45)/.55),r=sum.best,col=play&&rv>0?rcol(r):'#ffc861',R=Math.min(w,h)*.36*(1+rv*.12);
 x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);x.save();x.translate(w/2,h/2);
 const q=x.createRadialGradient(0,0,2,0,0,R*(1.3+rv*(.3+r*.14)));q.addColorStop(0,play?'#fff':col+'55');q.addColorStop(.25+.1*rv,col+(play?'cc':'33'));q.addColorStop(1,col+'00');x.fillStyle=q;x.fillRect(-w/2,-h/2,w,h);
 if(rv>0&&r===3||rv>0&&r===4){x.save();x.rotate(sum.t*.8);x.fillStyle=col+'66';const n=r===3?12:20;for(let i=0;i<n;i++){x.rotate(6.283/n);x.beginPath();x.moveTo(0,0);x.lineTo(R*2.2*rv,-R*.13);x.lineTo(R*2.2*rv,R*.13);x.fill()}x.restore()}
 x.strokeStyle=col;x.lineWidth=2.5;const spin=sum.t*(play?1+p*(3+r):.25);
 for(const [k,s,n] of r>1&&rv>0?[[1,1,6],[.8,-1.4,3],[1.22,.7,8]]:[[1,1,6],[.72,-1.4,3]]){x.save();x.rotate(spin*s);x.beginPath();x.arc(0,0,R*k,0,7);x.stroke();
  for(let j=0;j<(n===3?2:1);j++){x.beginPath();for(let i=0;i<=n;i++){const a=(i*(n===6||n===8?(n===8?3:2):1)/n+j/6)*6.283;x.lineTo(Math.cos(a)*R*k,Math.sin(a)*R*k)}x.stroke()}
  for(let i=0;i<12;i++){x.rotate(6.283/12);x.fillStyle=col;x.fillRect(R*k*.9,-1.5,R*k*.07,3)}x.restore()}
 if(play&&r>0&&sum.parts.length<30+r*22&&rv>0)for(let i=0;i<1+r;i++){const a=Math.random()*6.3,v=60+Math.random()*(60+r*45);sum.parts.push({x:0,y:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:.7+Math.random()*.5})}
 for(const s of sum.parts){s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;x.globalAlpha=Math.max(0,1-s.t/s.l);x.fillStyle=Math.random()<.3?'#fff':col;x.beginPath();x.arc(s.x,s.y,2.6,0,7);x.fill()}x.globalAlpha=1;sum.parts=sum.parts.filter(s=>s.t<s.l);
 if(r===5&&rv>0){x.strokeStyle='#ffd0d6';x.lineWidth=3;for(let k=0;k<3;k++){const a=Math.floor(sum.t*9+k*7)*2.4;x.beginPath();x.moveTo(Math.cos(a)*R*2,Math.sin(a)*R*2);for(let j=1;j<=6;j++){const m=1-j/6;x.lineTo(Math.cos(a)*R*2*m+(hash(j+Math.floor(sum.t*18),k)-.5)*26*m,Math.sin(a)*R*2*m+(hash(k,j+Math.floor(sum.t*18))-.5)*26*m)}x.stroke()}}
 if(sum.icons&&play){if(rv>0&&r>3){const w2=R*.55*Math.min(1,rv*2),q=x.createLinearGradient(-w2,0,w2,0);q.addColorStop(0,col+'00');q.addColorStop(.5,'#fff');q.addColorStop(1,col+'00');x.fillStyle=q;x.fillRect(-w2,-h/2,w2*2,h)}
  const m=ease(Math.min(1,p/.5)),D2=R*1.15*(1-m),z=44*(1-m*.6);if(p<.55)sum.icons.forEach((ic,k)=>{const a=-1.571+k*6.283/sum.icons.length+m*4;x.drawImage(ic,Math.cos(a)*D2-z/2,Math.sin(a)*D2-z/2,z,z)});
  if(rv>.25){const k=Math.min(1,(rv-.25)*2.5),z2=92*k,ic=iconCanvas(T(sum.out[0]));x.drawImage(ic,-z2/2,-z2/2,z2,z2)}}
 if(play&&p>.93&&!calm){x.fillStyle=`rgba(255,255,255,${(p-.93)/.07*.85})`;x.fillRect(-w/2,-h/2,w,h)}
 x.restore();
 if(play){c.closest('dialog').classList.toggle('quake',r===5&&rv>.1&&!calm);if(sum.t>=T1)end()}
}
function ratesHTML(){const row=(n,a)=>`<tr><th>${n}</th>${a.map(x=>`<td>${x}</td>`).join('')}</tr>`,q=S.stats;if(sum.kind==='hero')return heroRates();if(sum.kind==='pet')return`<table><tr>${RARITIES.map(r=>`<th style="color:${RARITY[r].color}">${RARITY[r].n}</th>`).join('')}</tr><tr>${PETCFG.petSummonRates.map(x=>`<td>${x}%</td>`).join('')}</tr></table><p>등급을 먼저 정하고, 그 등급에서 30종이 같은 확률로 나와요. 10회 소환도 하나하나 따로 뽑아요.</p>`;
 return`<table><tr><th></th>${RARITIES.map(r=>`<th style="color:${RARITY[r].color}">${RARITY[r].n}</th>`).join('')}</tr>${row('소환',GRADES.summon.map(x=>x+'%'))}${row('일반·강화',GRADES.mob.map(x=>x+'%'))}${row('정예',GRADES.elite.map(x=>x+'%'))}${row('중간 보스',GRADES.mid.map(x=>x+'%'))}${row('보스',GRADES.boss.map(x=>x+'%'))}${row('획득 수',RARITIES.map(r=>fmt(q.byRarity[r]||0)))}</table>
 <p>장비가 나올 확률: ${Object.values(KIND).map(k=>`${k.n} ${k.drop}%`).join(', ')}</p><p>소환 장비 레벨은 캐릭터 레벨(지금 ${S.level})과 같아요. 10회 소환도 하나하나 따로 뽑아요. 스킬은 등급 안의 5종이 같은 확률로 나와요. 지금까지 소환에 쓴 골드: ${fmt(q.goldSpent)}</p><p>골드 획득 경로: 사냥 ${fmt(Math.floor(S.income.monster))} · 최초 클리어 ${fmt(Math.floor(S.income.clear))} · 터치 ${fmt(S.income.tap)} · 오프라인 ${fmt(Math.floor(S.income.offline))} · 판매 ${fmt(S.income.sell)}</p><p>몬스터별 드롭: ${Object.entries(q.byMonster).map(([k,n])=>`${MOB_NAME[k]} ${fmt(n)}개`).join(', ')||'아직 없음'}</p>`}

/* ---------- 버튼 연결(index.html이 준비된 뒤 한 번) ---------- */
/* ---------- 골드 터치 ---------- */
let tapId=null,tapT=0,tapNext=0,tapLog=[],floats=0;
/* t 시각의 지급. 최근 1초에 이미 상한만큼 줬으면 주지 않는다 */
const tapGold=(best=S.best)=>Math.floor(GOLD_TAP.baseTapGold*(1+GOLD_TAP.tapGoldGrowthPerStage)**best);
function tapPay(t){const m=GOLD_TAP.maxTapsPerSecond;if(tapLog.length>=m&&t-tapLog[tapLog.length-m]<999.5)return false;
 tapLog.push(t);if(tapLog.length>m)tapLog.shift();const g=tapGold();earn('tap',g);tapShow(g);return true}
function tapStop(){if(tapId===null)return;tapId=null;clearInterval(tapT);$('tap').classList.remove('on');save();ui()}
const tapBlocked=()=>GOLD_TAP.onlineOnly&&document.hidden||!!document.querySelector('dialog[open]');
function tapStart(e){
 if(tapId!==null||e.button||tapBlocked())return; // 두 번째 손가락은 무시한다
 tapId=e.pointerId;try{$('tap').setPointerCapture(tapId)}catch{}
 const now=performance.now();tapPay(now);tapNext=now+GOLD_TAP.autoTapIntervalMs;$('tap').classList.add('on');
 if(GOLD_TAP.holdToAutoTap)tapT=setInterval(()=>{if(tapBlocked())return tapStop();const n=performance.now();if(n-tapNext>1000)tapNext=n;while(n>=tapNext){tapPay(tapNext);tapNext+=GOLD_TAP.autoTapIntervalMs}},GOLD_TAP.autoTapIntervalMs/4);
}
function tapInfo(){const g=tapGold();put($('tapnow'),`터치 +${fmt(g)} · 홀드 +${fmt(g*GOLD_TAP.maxTapsPerSecond)}/초`);put($('tapsum'),`누적 ${fmt(Math.floor(S.income.tap))} G`);
 put($('tapbest'),S.best?`최고 ${stageInfo(S.best).ch}장 ${stageNo(S.best)}`:'최고 클리어 없음');put($('tapnext'),S.best<STAGES?`다음 클리어 후 +${fmt(tapGold(S.best+1))}`:'최고 단계')}
function tapShow(g){tapInfo();put($('gold'),fmt(Math.floor(S.gold))+' 골드');
 if(calm||floats>7)return;for(const c of floats%2?['co']:['co','fl']){const f=document.createElement('i');f.className=c;if(c==='fl')f.textContent='+'+fmt(g);f.style.cssText=`left:${8+Math.random()*26}%;--x:${Math.random()*60-30}px`;floats++;f.onanimationend=()=>{f.remove();floats--};$('tap').append(f)}}
function tapInit(){const b=$('tap');b.onpointerdown=tapStart;
 for(const k of['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(k,e=>{if(e.pointerId===tapId)tapStop()});
 b.onpointermove=e=>{if(e.pointerId!==tapId)return;const r=b.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)tapStop()};
 b.onclick=e=>{if(!e.detail&&!tapBlocked())tapPay(performance.now())}; // 키보드
 b.oncontextmenu=e=>e.preventDefault();for(const k of['blur','pagehide'])addEventListener(k,tapStop);document.addEventListener('visibilitychange',()=>{if(document.hidden)tapStop()})}

function gearUI(){
 skillInit();heroInit();tapInit();stageInit();fuseInit();
 const opts=(l,first)=>`<option value="">${first}</option>`+l.map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
 $('fslot').innerHTML=opts(Object.entries(SLOTS).map(([k,s])=>[k,s.n]),'모든 부위');$('frar').innerHTML=opts(RARITIES.map((r,i)=>[i,RARITY[r].n]),'모든 등급');
 $('fmax').innerHTML=RARITIES.slice(0,5).map((r,i)=>`<option value="${i}" ${i===view_.max?'selected':''}>${RARITY[r].n}${i?' 이하':''}</option>`).join('');
 $('trash').innerHTML=RARITIES.slice(0,5).map(r=>`<label><input type="checkbox" value="${r}">${RARITY[r].n}</label>`).join('');
 for(const [id,k] of[['fslot','slot'],['frar','rarity'],['fsort','sort'],['fmax','max']])$(id).onchange=e=>{view_[k]=k==='max'?+e.target.value:e.target.value;bagUI()};
 $('trash').onchange=e=>{S.trash[e.target.value]=e.target.checked;save()};for(const [k,s] of[['sound','sound'],['music','music'],['gearlook','gearLook']])$(k).onchange=e=>{S[s]=e.target.checked;save()};
 const act=f=>()=>{f();save();bagUI();ui()};
 $('bagbtn').onclick=()=>{bagUI();ui();$('bag').showModal()};
 $('growbtn').onclick=()=>twice($('growbtn'),`${fmt(bagCost())} 골드로 늘리기, 한 번 더`,act(()=>toast(growBag()?`가방이 ${bagSize()}칸이 됐어요`:'가방을 늘리지 못했어요')));
 $('boxbtn').onclick=act(()=>{if(!claimBox())toast('가방에 빈칸이 없어요')});
 for(const [id,how,w] of[['sellall','sell','판매'],['breakall','salvage','분해']])$(id).onclick=()=>twice($(id),'한 번 더 누르면 '+w,act(()=>{const r=dump(listed.filter(i=>T(i).r<=view_.max),how);toast(`${r.n}개 ${w}: ${how==='sell'?fmt(r.sum)+' 골드':'강화석 '+fmt(r.sum)}`)}));
 for(const id of['worn','list','sumr','planb'])$(id).onclick=e=>{const b=e.target.closest('[data-id],[data-sk],[data-h],[data-pet]');if(b)b.dataset.pet?openPet(petById(b.dataset.pet)):b.dataset.h?openHeroInfo(b.dataset.h):b.dataset.sk?openSkill(b.dataset.sk):openItem(byId(b.dataset.id))};
 $('itemb').onclick=itemClick;$('itemb').onchange=e=>{const d=e.target.dataset;if(d.l)e.target.checked?locks.add(d.l):locks.delete(d.l);if(d.p)picked=d.p;itemUI()};
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 $('bag').addEventListener('close',()=>S.items.forEach(i=>i.isNew=false)); // 창을 닫으면 다 본 것으로 친다
 // 창을 닫으면 알림이 그 안에 갇히지 않게 꺼내 둔다
 document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{if(d.contains($('toast')))document.body.append($('toast'))}));
 $('sumbtnopen').onclick=()=>openSummon('gear');for(const k in KINDS)$('tab-'+k).onclick=()=>openSummon(k);
 $('ratesbox').ontoggle=()=>$('rates').innerHTML=ratesHTML();
 $('one').onclick=()=>startSummon(1);$('ten').onclick=()=>startSummon(SUMMON.many);$('sumagain').onclick=()=>startSummon(sum.n);$('skip').onclick=endSummon;
 $('summon').addEventListener('close',()=>{endSummon();sum.state='idle'});
 dunInit();petInit();ultInit();
}
