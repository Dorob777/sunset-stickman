/* 영웅 그림. 인간 남성은 원래 기사 그림 그대로이고, 나머지 23명은 같은 몸과 동작에 색을 바꾸고 머리, 귀, 뿔, 날개, 꼬리를 그려 넣는다.
   머리 좌표: 얼굴 한가운데가 (0,0), 오른쪽을 본다. 몸 좌표: 가슴이 (0,0). 크기는 대기 그림의 픽셀. 화면에 그리는 크기(size)는 공격 판정과 관계없다 */
const LOOK={
 human:{size:[1,1],skin:'#f1c7a0',suit:'#3c3c44',armor:'#ffffff',cape:'#d8262c',iris:'#2f6fd0',F:{hair:'#8a4a22',back:'pony',front:'bangs',band:'#ffd24a'}},
 elf:{size:[.93,1.05],skin:'#f6d9b8',suit:'#4a5a34',armor:'#d8f0b0',cape:'#2f8a4a',iris:'#2faa5a',ear:'long',leaf:1,M:{hair:'#f0d070',back:'long',front:'part'},F:{hair:'#ffe08a',back:'long',front:'bangs'}},
 dwarf:{size:[1.12,.8],skin:'#e8a878',suit:'#5a3a24',armor:'#ffd9a0',cape:'#8a4a1c',iris:'#5a3a1c',ear:'round',M:{hair:'#c8541c',front:'helm',beard:1},F:{hair:'#d8642a',back:'braid',front:'bangs',band:'#ffc861'}},
 vampire:{size:[.97,1.04],skin:'#e9e2ee',suit:'#2c1a2c',armor:'#c8a8b8',cape:'#7a0c22',iris:'#ff1a2a',ear:'point',fang:1,collar:1,M:{hair:'#17131c',front:'slick'},F:{hair:'#2a1020',back:'long',front:'part',lip:'#c0102a'}},
 ogre:{size:[1.3,1.2],skin:'#d0925a',limb:1,armor:'#c8b8a0',cape:'#6a4a2a',iris:'#e8a01c',ear:'round',tusk:1,M:{hair:'#3a2418',front:'top',horn:'stub'},F:{hair:'#5a2a18',back:'wild',front:'bangs',horn:'stub'}},
 orc:{size:[1.16,1.08],skin:'#7fa83a',limb:1,armor:'#c0b0a0',cape:'#8a2a1c',iris:'#ff9a1c',ear:'point',tusk:1,paint:'#c8281c',M:{hair:'#1c1814',front:'mohawk'},F:{hair:'#2a1c18',back:'pony',front:'mohawk'}},
 darkelf:{size:[.93,1.05],skin:'#75608f',limb:1,armor:'#8a7aa8',cape:'#3a1c5a',iris:'#ff5ad8',ear:'long',M:{hair:'#e6e8f4',back:'long',front:'part',mask:'#2a1c3a'},F:{hair:'#f0f0fa',back:'pony',front:'bangs'}},
 dragon:{size:[1.1,1.08],skin:'#c8482c',limb:1,armor:'#ffb060',cape:'#5a1410',iris:'#ffe02a',horn:'dragon',scale:'#8a2414',tail:'dragon',flame:1,M:{hair:'#ff7a1c',front:'flame'},F:{hair:'#ff9a2c',back:'long',front:'bangs'}},
 beast:{size:[.98,1],skin:'#e8b070',limb:1,armor:'#c8a070',cape:'#a8621c',iris:'#f0b41c',ear:'beast',tail:'beast',stripe:'#7a4418',M:{hair:'#b8641c',back:'wild',front:'spiky'},F:{hair:'#f0964a',back:'long',front:'bangs'}},
 angel:{size:[1,1.06],skin:'#ffe2c8',suit:'#d8c8a8',armor:'#fff6d8',cape:'#f0b83a',iris:'#3aa0f0',halo:1,wing:'feather',M:{hair:'#f4e2a0',front:'part'},F:{hair:'#fff0b8',back:'long',front:'bangs',band:'#ffd24a'}},
 demon:{size:[1.02,1.05],skin:'#b03a58',limb:1,armor:'#8a6a80',cape:'#2a0c1c',iris:'#ffd21c',horn:'demon',wing:'bat',tail:'demon',ear:'point',fang:1,M:{hair:'#1c0c18',front:'slick'},F:{hair:'#3a0c3a',back:'long',front:'part',lip:'#5a0c2a'}},
 undead:{size:[1,1.02],skin:'#b8c8c0',suit:'#26323a',armor:'#7a98a0',cape:'#1c4a52',iris:'#3affd8',glow:1,M:{skull:1,front:'crown'},F:{hair:'#dfe8ee',back:'long',front:'bangs',band:'#5a7a80'}}};
/* [움직임 빠르기, 달릴 때 튀는 높이] */
const GAIT={human:[1,3.5],elf:[1.25,5],dwarf:[.9,2.5],vampire:[.85,2],ogre:[.6,6],orc:[.85,4.5],darkelf:[1.3,3],dragon:[.7,4.5],beast:[1.35,6.5],angel:[.8,8],demon:[.9,5],undead:[.65,2]};
const HAIR={
 long:'M-20,-44 C-88,-40 -92,40 -78,104 C-66,98 -62,88 -56,92 C-52,82 -44,86 -36,66 L-16,10Z',
 pony:'M-26,-44 C-92,-86 -132,-22 -108,58 C-100,46 -94,44 -90,32 C-80,34 -78,14 -70,4 C-64,-12 -50,-18 -34,-18Z',
 braid:'M-30,-30 C-70,-20 -74,6 -60,18 C-82,30 -76,50 -62,54 C-80,66 -70,86 -56,86 C-64,100 -54,112 -44,106 C-34,96 -36,84 -44,78 C-32,68 -34,54 -44,48 C-30,38 -30,20 -20,8Z',
 wild:'M0,-50 L-40,-70 L-44,-48 L-86,-52 L-70,-26 L-104,-8 L-76,6 L-98,36 L-66,34 L-70,64 L-40,46 L-10,20Z',
 bangs:'M-56,16 C-74,-72 52,-88 60,-6 C52,-16 46,-20 40,-24 C40,-14 34,-8 28,-4 C28,-14 26,-20 20,-24 C14,-12 -4,-4 -18,-4 C-14,-10 -12,-16 -12,-20 C-26,-12 -36,2 -40,28 C-48,30 -54,26 -56,16Z',
 part:'M-56,20 C-72,-72 50,-88 60,0 C50,-22 36,-32 18,-38 C-8,-28 -32,-14 -40,26 C-48,30 -54,28 -56,20Z',
 slick:'M-54,14 C-70,-74 48,-82 58,-14 C46,-32 34,-36 26,-34 L16,-22 L6,-36 C-20,-32 -36,-12 -42,14Z',
 spiky:'M-56,18 L-72,-10 L-56,-16 L-66,-44 L-40,-42 L-36,-72 L-10,-54 L8,-82 L22,-54 L50,-62 L46,-36 L66,-18 L46,-16 L34,-4 L24,-22 L6,-6 L-6,-22 L-24,0 L-34,-4 L-42,20Z',
 mohawk:'M-46,-20 C-66,-40 -70,-62 -58,-74 L-44,-66 L-38,-92 L-18,-78 L-4,-104 L12,-78 L34,-88 L34,-64 L52,-58 C50,-44 44,-38 36,-38 C10,-50 -20,-44 -46,-20Z',
 top:'M-16,-46 C-30,-60 -26,-76 -34,-92 C-10,-98 22,-92 20,-70 C20,-60 16,-52 16,-46Z',
 flame:'M-52,8 C-74,-20 -66,-46 -80,-66 C-60,-66 -52,-56 -48,-48 C-50,-70 -36,-88 -28,-104 C-22,-88 -10,-78 -6,-64 C0,-78 14,-88 20,-98 C22,-80 34,-70 34,-54 C42,-58 48,-64 52,-70 C54,-48 60,-32 56,-10 C40,-30 20,-34 -4,-30 C-26,-26 -38,-8 -42,14Z'};
const mixc=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const sizeOf=h=>{const [x,y]=LOOK[h.race].size;return h.sex==='F'?[x*.96,y*1.07]:[x,y]}; // 여성은 조금 더 날씬하고 크다
const INK='#0d0a0e';
/* 외곽선, 밝은 색, 아래쪽 그늘을 한 번에 칠한다 */
function blob(x,d,c,{lw=6,sh=.22,dx=-7,dy=-8}={}){const p=new Path2D(d);x.lineJoin='round';x.lineCap='round';x.fillStyle=mixc(c,'#1a0c1c',sh);x.fill(p);x.save();x.clip(p);x.translate(dx,dy);x.fillStyle=c;x.fill(p);x.restore();x.strokeStyle=INK;x.lineWidth=lw;x.stroke(p)}
const line2=(x,d,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.lineCap='round';x.lineJoin='round';x.stroke(new Path2D(d))};
const lookOf=h=>{const r=LOOK[h.race];return{...r,...r[h.sex]}};
/* 몸 뒤: 날개와 꼬리 */
function bodyBack(x,L){
 if(L.wing==='feather')for(const [k,a] of[[.8,.5],[1,0]]){x.save();x.rotate(a);x.scale(k,k);blob(x,'M-10,-10 C-40,-90 -100,-140 -168,-128 C-150,-114 -158,-108 -172,-100 C-152,-92 -158,-80 -168,-70 C-146,-64 -150,-50 -156,-38 C-134,-36 -134,-22 -136,-10 C-114,-14 -108,2 -106,12 C-80,-2 -60,20 -10,20Z','#fffaf0',{sh:.14});line2(x,'M-30,-30 C-70,-86 -110,-104 -140,-104 M-34,-12 C-70,-52 -100,-66 -132,-66 M-34,4 C-62,-20 -90,-32 -112,-30','#cdbf9a',4);x.restore()}
 if(L.wing==='bat')for(const [k,a] of[[.8,.5],[1,0]]){x.save();x.rotate(a);x.scale(k,k);blob(x,'M-10,-10 C-30,-80 -70,-130 -120,-146 C-126,-130 -150,-116 -178,-112 C-160,-92 -156,-66 -160,-40 C-140,-52 -120,-46 -110,-22 C-96,-34 -78,-26 -70,4 C-50,-8 -30,4 -10,20Z','#8a1c34',{sh:.4});line2(x,'M-14,-10 C-40,-70 -80,-120 -120,-146 M-120,-144 C-124,-110 -116,-60 -110,-24 M-120,-144 C-140,-120 -152,-80 -160,-42 M-120,-144 C-96,-100 -80,-50 -70,2','#2a0a16',5);x.restore()}
 if(L.tail==='dragon'){blob(x,'M-10,30 C-60,70 -120,60 -150,20 C-160,4 -176,2 -186,8 C-176,-22 -148,-24 -132,-2 C-110,30 -60,30 -20,4Z',L.skin);for(const [a,b] of[[-60,34],[-94,24],[-124,2]])blob(x,`M${a},${b} l-6,-22 l20,16Z`,L.scale,{lw:4})}
 if(L.tail==='beast'){blob(x,'M-10,30 C-60,60 -110,40 -122,-6 C-128,-40 -108,-66 -84,-58 C-98,-44 -100,-26 -92,-6 C-80,24 -50,20 -20,6Z',L.hair);blob(x,'M-124,-20 C-126,-46 -108,-66 -84,-58 C-94,-48 -99,-38 -98,-24 L-108,-30 L-114,-18Z','#fff1dc',{lw:4})}
 if(L.tail==='demon'){line2(x,'M-10,30 C-60,70 -110,50 -120,0',INK,17);line2(x,'M-10,30 C-60,70 -110,50 -120,0',L.skin,7);blob(x,'M-120,8 L-142,-6 L-118,-38 L-98,-4Z',L.skin,{lw:5})}}
/* 몸 앞: 여성 영웅의 전투 치마, 높은 깃 */
function bodyFront(x,L,h){
 if(h.sex==='F'){blob(x,'M-31,-20 C-34,-4 -23,8 -21,25 L16,25 C20,8 32,-4 29,-22 C16,-13 -16,-13 -31,-20Z',mixc(L.armor,'#8c8c98',.45),{lw:5});line2(x,'M-24,-8 C-14,0 12,0 23,-10 M-1,-2 L-2,22','#f0b83a',3.5);blob(x,'M-30,26 L-46,66 L-26,60 L-14,74 L0,62 L16,72 L26,58 L42,60 L24,26Z',L.cape,{lw:5});line2(x,'M-31,27 L25,27',INK,11);line2(x,'M-30,27 L24,27','#f0b83a',5)}
 if(L.collar)blob(x,'M-46,-52 C-70,-76 -70,-96 -64,-108 C-40,-96 -20,-66 -6,-46 C10,-60 30,-70 48,-92 C52,-70 44,-50 24,-38Z',L.cape,{lw:5})}
function headBack(x,L){
 if(L.halo){line2(x,'M-46,-86 C-46,-104 50,-104 50,-86 C50,-70 -46,-70 -46,-86Z',INK,13);line2(x,'M-46,-86 C-46,-104 50,-104 50,-86 C50,-70 -46,-70 -46,-86Z','#ffe05a',7)}
 if(L.ear==='long')blob(x,'M44,-6 L92,-34 L56,16Z',L.skin,{lw:5});
 if(L.horn==='dragon')blob(x,'M36,-40 C44,-70 34,-96 12,-116 C10,-92 2,-70 -2,-46Z','#f0dcb0',{lw:5});
 if(L.horn==='demon')blob(x,'M20,-46 C52,-60 60,-92 42,-124 C78,-108 84,-60 46,-32Z','#3a2430',{lw:5});
 if(L.back)blob(x,HAIR[L.back],L.hair)}
function head(x,L,h){
 const fem=h.sex==='F',face=fem?'M-46,-8 C-48,-54 52,-54 54,-6 C56,22 38,46 12,52 C-18,50 -44,26 -46,-8Z':'M-48,-8 C-48,-54 52,-54 55,-6 C57,24 42,46 16,51 C-20,54 -48,30 -48,-8Z';
 if(L.skull){blob(x,'M-50,-10 C-52,-60 56,-62 58,-8 C58,12 50,18 46,22 L44,46 L-4,50 L-10,28 C-34,26 -50,14 -50,-10Z','#e6e2cc');x.fillStyle=INK;for(const [a,b,r] of[[2,4,15],[40,4,12]]){x.beginPath();x.ellipse(a,b,r,14,0,0,7);x.fill()}x.fill(new Path2D('M22,18 L16,28 L30,28Z'));line2(x,'M4,38 L4,48 M14,37 L14,48 M24,37 L24,47 M34,36 L34,46 M0,37 L42,35',INK,4);
  x.save();x.shadowColor=L.iris;x.shadowBlur=14;x.fillStyle=L.iris;for(const a of[5,41]){x.beginPath();x.arc(a,5,6,0,7);x.fill()}x.restore()}
 else{
  blob(x,face,L.skin,{dx:-4,dy:-6});
  if(L.scale)for(const [a,b] of[[-34,22],[-26,34],[-38,8],[46,20]])blob(x,`M${a},${b} l8,-7 l8,7 l-8,9Z`,L.scale,{lw:2.5,sh:0});
  if(L.stripe)line2(x,'M-42,18 L-24,20 M-40,30 L-22,28 M54,14 L44,16',L.stripe,6);
  if(L.paint)line2(x,'M-12,28 L-20,42 M0,30 L-6,46 M44,26 L42,38',L.paint,6);
  // 눈
  for(const [a,w,s] of[[-14,30,1],[30,20,-1]]){const y=fem?0:4,ht=fem?23:16;
   x.save();const e=new Path2D(fem?`M${a},${y+6} C${a+w*.2},${y-6} ${a+w*.8},${y-6} ${a+w},${y+7} C${a+w*.9},${y+ht} ${a+w*.1},${y+ht} ${a},${y+6}Z`:s>0?`M${a},${y-4} L${a+w},${y+7} C${a+w*.9},${y+ht+2} ${a+w*.2},${y+ht} ${a},${y-4}Z`:`M${a+w},${y-4} L${a},${y+7} C${a+w*.1},${y+ht+2} ${a+w*.8},${y+ht} ${a+w},${y-4}Z`);
   if(L.glow){x.shadowColor=L.iris;x.shadowBlur=14}x.fillStyle=L.glow?L.iris:'#fff';x.fill(e);x.shadowBlur=0;x.clip(e);if(!L.glow){x.fillStyle=L.iris;x.beginPath();x.ellipse(a+w*.58,y+9,fem?7.5:6,fem?9:7,0,0,7);x.fill();x.fillStyle=INK;x.beginPath();x.ellipse(a+w*.6,y+9,3,fem?5:4,0,0,7);x.fill();x.fillStyle='#fff';x.fillRect(a+w*.62,y+3,4,4)}x.restore();
   if(fem){line2(x,`M${a-3},${y+7} C${a+w*.2},${y-7} ${a+w*.8},${y-7} ${a+w+2},${y+7}`,INK,5.5);line2(x,s>0?`M${a-2},${y+6} l-9,-5`:`M${a+w},${y+6} l7,-6`,INK,4)}
   else line2(x,s>0?`M${a-4},${y-7} L${a+w},${y+5}`:`M${a+w+3},${y-7} L${a},${y+5}`,INK,7)}
  // 입
  if(fem)line2(x,'M14,34 C20,38 28,38 33,33',L.lip??mixc(L.skin,'#a01c30',.6),5);else line2(x,'M10,36 C18,32 28,32 36,35',INK,4.5);
  if(L.fang)for(const a of[16,29])blob(x,`M${a-3},35 l6,0 l-3,9Z`,'#ffffff',{lw:2,sh:0});
  if(L.tusk){const k=fem?.7:1;for(const a of[6,38])blob(x,`M${a-5*k},38 L${a+5*k},38 L${a+(a<20?-3:3)},${38-20*k}Z`,'#fff1d0',{lw:3.5,sh:.1})}
  if(L.mask)blob(x,'M-46,14 C-20,24 30,24 54,14 C54,34 38,48 14,52 C-20,52 -42,36 -46,14Z',L.mask,{lw:5});
  if(L.beard)blob(x,'M-48,2 C-60,50 -44,92 -22,96 C-18,112 6,124 18,112 C34,116 52,92 52,72 C62,50 58,24 54,4 C48,20 42,26 32,26 C24,22 14,22 6,28 C-14,30 -34,20 -36,-2Z',L.hair)}
 if(L.ear==='long')blob(x,'M-34,-4 C-60,-22 -96,-40 -120,-38 C-104,-12 -68,18 -34,20Z',L.skin,{lw:5});
 if(L.ear==='point')blob(x,'M-32,-6 C-46,-20 -62,-32 -74,-34 C-72,-12 -56,14 -34,18Z',L.skin,{lw:5});
 if(L.ear==='round')blob(x,'M-34,-6 C-58,-18 -64,16 -34,20Z',L.skin,{lw:5});
 if(L.front==='helm'){blob(x,'M-58,-2 C-66,-78 54,-84 62,-8 L40,-14 L-34,-4 L-34,14 L-56,16Z','#b8a890');blob(x,'M-60,-6 L62,-18 L62,-4 L-58,8Z','#e8a83a',{lw:5});blob(x,'M-40,-46 C-84,-60 -88,-92 -78,-108 C-66,-84 -44,-76 -20,-64Z','#f0e0c0',{lw:5});blob(x,'M36,-62 C64,-66 76,-90 70,-108 C56,-92 38,-86 18,-72Z','#f0e0c0',{lw:5})}
 else if(L.front==='crown')blob(x,'M-52,-20 L-62,-78 L-36,-52 L-22,-92 L0,-56 L20,-94 L32,-54 L60,-76 L58,-18 C20,-36 -20,-36 -52,-20Z','#4a6a74');
 else if(L.front)blob(x,HAIR[L.front],L.hair);
 if(L.ear==='beast'){blob(x,'M-46,-30 L-62,-92 L-10,-58Z',L.hair,{lw:5});blob(x,'M-42,-42 L-52,-76 L-22,-56Z','#f8c8b0',{lw:0.1,sh:0});blob(x,'M20,-58 L48,-98 L56,-36Z',L.hair,{lw:5});blob(x,'M30,-56 L45,-80 L49,-46Z','#f8c8b0',{lw:0.1,sh:0})}
 if(L.horn==='dragon')blob(x,'M-10,-50 C-36,-88 -84,-100 -116,-84 C-88,-76 -64,-50 -46,-24Z','#f0dcb0',{lw:5});
 if(L.horn==='demon')blob(x,'M-14,-50 C-44,-64 -56,-94 -40,-126 C-82,-108 -90,-58 -44,-26Z','#4a2c3a',{lw:5});
 if(L.horn==='stub')for(const a of[-34,26])blob(x,`M${a-10},-40 L${a},-70 L${a+14},-46Z`,'#f0dcb0',{lw:5});
 if(L.band){line2(x,'M-50,-20 C-20,-40 30,-42 58,-20',INK,13);line2(x,'M-50,-20 C-20,-40 30,-42 58,-20',L.band,7);blob(x,'M10,-46 L20,-34 L10,-22 L0,-34Z',mixc(L.iris,'#ffffff',.2),{lw:4,sh:0})}
 if(L.leaf)for(const [a,b] of[[-44,-34],[-34,-48]])blob(x,`M${a},${b} c-22,-2 -30,-14 -34,-26 c18,0 30,8 34,26Z`,'#5ac04a',{lw:4})}
/* 원래 그림의 픽셀 색만 바꾼다: 빨강 -> 망토, 회색 -> 갑옷, 어두운 회색 -> 옷이나 피부 */
const BODY={};
function bodyOf(h,name){const L=lookOf(h),key=h.id+name,[px,py,z,a]=WEAR[name].armor,cos=Math.cos(a),sin=Math.sin(a);return BODY[key]??=(()=>{const [ax,ay,w,ht]=ATLAS[name],c=document.createElement('canvas');c.width=w;c.height=ht;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(SHEET.c,ax,ay,w,ht,0,0,w,ht);
 const d=x.getImageData(0,0,w,ht),p=d.data,rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255),A=rgb(L.armor),C=rgb(L.cape),B=rgb(L.limb?L.skin:L.suit),K=rgb(L.skin);
 for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const X=i/4%w-px,Y=Math.floor(i/4/w)-py,arm=h.sex==='F'&&Y*cos-X*sin<z*.24&&!(name==='idle'&&(X<-30||X>85)||name==='block'&&X>12),E=arm?K:B,r=p[i],g=p[i+1],b=p[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);let q=null;
  if(r>60&&r>g*1.9&&r>b*1.7){const k=r*1.12;q=[C[0]*k+(g+b)*.12,C[1]*k+(g+b)*.12,C[2]*k+(g+b)*.12]}
  else if(mx-mn<40){const l=(r+g+b)/3,t=Math.max(0,Math.min(1,(l-78)/26)),k=Math.max(0,Math.min(1,(l-20)/24)),s=(L.limb||arm?.35+l/95:.55+l/80)*255;q=[0,1,2].map(j=>(l*A[j])*t+(1-t)*(l*(1-k)+k*Math.min(255,E[j]*s)))}
  if(q)for(let j=0;j<3;j++)p[i+j]=Math.min(255,q[j])}
 x.putImageData(d,0,0);return c})()}
/* 방패가 얼굴이나 치마보다 앞에 있는 자세 */
const FRONT={idle:[94,152,126,140,176,152,174,214,146,264,106,240,92,200],block:[84,50,110,41,138,50,138,92,112,128,86,108]};
