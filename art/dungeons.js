// 던전 배경 9장을 그린다: node art/dungeons.js [출력 폴더] (그 뒤 색 수를 줄이려면 pngquant나 PIL quantize)
// 한 장은 1024x768이고 좌우로 이어진다. 위에서부터 후경 320px, 중경 256px(투명), 전경 192px(투명). 같은 이름과 크기의 그림으로 바꾸면 게임에 그대로 쓰인다
const {chromium}=require('playwright'),fs=require('fs'),out=process.argv[2]||__dirname+'/../docs/dungeons/';
const draw=([kind,d])=>{
 const c=document.createElement('canvas');c.width=1024;c.height=768;const g=c.getContext('2d'),INK='#170d1c';let seed=7+d*31+kind.length;const R=()=>(seed=seed*16807%2147483647)/2147483647;
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 const P={gold:[{top:'#7a4a24',low:'#e8b45a',rock:'#6a4630',dark:'#3e281e',wood:'#8a5a32',acc:'#ffd23c',glow:'#ffdf7a'},{top:'#1e1236',low:'#6a3a9a',rock:'#3c2858',dark:'#1e1430',wood:'#4e3a5c',acc:'#b46aff',glow:'#c88aff'},{top:'#260a0c',low:'#a8321c',rock:'#4a1e1c',dark:'#240c0e',wood:'#4a2a24',acc:'#ff8a1c',glow:'#ff6a24'}],
  equipment:[{top:'#5aa8d8',low:'#ffe6b4',rock:'#b09a80',dark:'#5a4a44',wood:'#9a6a3c',acc:'#e8a83c',glow:'#ffe08a'},{top:'#1c1440',low:'#7a4aa8',rock:'#4e4468',dark:'#28203c',wood:'#54406a',acc:'#b46aff',glow:'#c890ff'},{top:'#28080c',low:'#c83c1c',rock:'#5a2c2a',dark:'#2a1012',wood:'#50281f',acc:'#ff6a24',glow:'#ff9a3c'}],
  hero:[{top:'#6a4226',low:'#a8703c',rock:'#8a5a34',dark:'#4a2c1c',wood:'#a06a38',acc:'#e8b03c',glow:'#ffcf6a'},{top:'#241a40',low:'#54387a',rock:'#44305c',dark:'#221830',wood:'#5a4074',acc:'#a868f0',glow:'#c088ff'},{top:'#2e0c0e',low:'#7a241a',rock:'#5a2420',dark:'#280e10',wood:'#6a2e22',acc:'#ff5a24',glow:'#ff8a3c'}]}[kind][d];
 const path=(p,f,w=4,s=INK)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(f){g.fillStyle=f;g.fill()}if(w){g.strokeStyle=s;g.lineWidth=w;g.lineJoin='round';g.stroke()}};
 const box=(x,y,w,h,f,l=4)=>{path([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],f,0);g.fillStyle='#ffffff1c';g.fillRect(x,y,w,Math.min(6,h/3));g.fillStyle='#00000026';g.fillRect(x+w*.72,y,w*.28,h);path([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],0,l)};
 const ball=(x,y,r,f,l=4,ry=r)=>{g.beginPath();g.ellipse(x,y,r,ry,0,0,7);g.fillStyle=f;g.fill();if(l){g.lineWidth=l;g.strokeStyle=INK;g.stroke()}};
 const line=(p,s,w)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=s;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke()};
 const glow=(x,y,r,f=P.glow,a='88')=>{const q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,f+a);q.addColorStop(1,f+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)};
 const crystal=(x,y,z,f=P.acc)=>{glow(x,y-z*.6,z*1.6,P.glow,'66');for(const [a,h,w] of[[-.5,.7,.22],[.45,.75,.22],[0,1.15,.28]]){const X=x+a*z;path([[X-w*z,y],[X-w*z*1.1+a*z*.4,y-h*z*.7],[X+a*z*.6,y-h*z],[X+w*z+a*z*.4,y-h*z*.65],[X+w*z,y]],f,3);path([[X,y],[X+a*z*.5,y-h*z*.92],[X+w*z*.8+a*z*.35,y-h*z*.62],[X+w*z*.8,y]],mix(f,'#ffffff',.35),0)}};
 const flame=(x,y,z,f='#ff8a1c')=>{glow(x,y-z*.4,z*1.8,f,'77');for(const [k,q] of[[1,f],[.6,mix(f,'#fff2a0',.65)]]){g.beginPath();g.moveTo(x-z*.4*k,y);g.bezierCurveTo(x-z*.7*k,y-z*.5*k,x-z*.05*k,y-z*.6*k,x-z*.1*k,y-z*1.2*k);g.bezierCurveTo(x+z*.5*k,y-z*.8*k,x+z*.6*k,y-z*.35*k,x+z*.35*k,y);g.closePath();g.fillStyle=q;g.fill();if(k===1){g.lineWidth=3;g.strokeStyle=INK;g.stroke()}}};
 const lantern=(x,y)=>{glow(x,y+16,70);line([[x,y-14],[x,y]],INK,4);box(x-10,y,20,26,P.glow,4);box(x-13,y-5,26,7,P.dark,3)};
 const sword=(x,y,L,a,f='#cfd6e4')=>{g.save();g.translate(x,y);g.rotate(a);path([[-6,0],[-6,-L],[0,-L-12],[6,-L],[6,0]],f,3);g.fillStyle='#ffffff77';g.fillRect(-4,-L,3,L);box(-15,0,30,7,P.acc,3);box(-4,7,8,17,P.wood,3);g.restore()};
 const shield=(x,y,z,f=P.rock)=>{path([[x-z,y-z],[x,y-z*1.25],[x+z,y-z],[x+z*.85,y+z*.35],[x,y+z*1.25],[x-z*.85,y+z*.35]],f,4);path([[x,y-z*.7],[x+z*.2,y-z*.1],[x+z*.6,y],[x+z*.2,y+z*.15],[x,y+z*.8],[x-z*.2,y+z*.15],[x-z*.6,y],[x-z*.2,y-z*.1]],P.acc,2)};
 const barrel=(x,y,z)=>{g.beginPath();g.moveTo(x-z*.4,y);g.quadraticCurveTo(x-z*.62,y-z*.6,x-z*.4,y-z*1.2);g.lineTo(x+z*.4,y-z*1.2);g.quadraticCurveTo(x+z*.62,y-z*.6,x+z*.4,y);g.closePath();g.fillStyle=P.wood;g.fill();g.save();g.clip();g.fillStyle='#0000002a';g.fillRect(x+z*.15,y-z*1.3,z,z*1.4);g.restore();g.lineWidth=4;g.strokeStyle=INK;g.stroke();for(const k of[.25,.95])line([[x-z*.47,y-z*k],[x+z*.47,y-z*k]],mix(P.dark,'#9a9aa8',.4),6)};
 const tile=(y0,f)=>{g.save();g.beginPath();g.rect(0,y0,1024,y0?y0===320?256:192:320);g.clip();const s=seed;for(const dx of[-1024,0,1024]){seed=s;g.save();g.translate(dx,y0);f();g.restore()}g.restore()};
 const sky=()=>{const q=g.createLinearGradient(0,0,0,320);q.addColorStop(0,P.top);q.addColorStop(1,P.low);g.fillStyle=q;g.fillRect(0,0,1024,320)};
 const bumps=(y,h,f,n=16)=>{const p=[[0,330]];const s=Array.from({length:n},()=>R());for(let i=0;i<=n;i++)p.push([i*1024/n,y-s[i%n]*h]);p.push([1024,330]);path(p,f,0)};
 if(kind==='gold'){
  sky();tile(0,()=>{bumps(210,120,mix(P.low,P.rock,.5));bumps(270,90,mix(P.low,P.rock,.8),11);
   for(let i=0;i<13;i++){const x=i*79+R()*30,h=40+R()*90;path([[x-26,-4],[x+26,-4],[x+R()*8,h]],mix(P.top,P.dark,.5),0)}
   for(let i=0;i<9;i++){const x=40+i*112+R()*30,y=120+R()*120;glow(x,y,46);const v=[[x-34,y+8],[x-12,y-6],[x+8,y+6],[x+34,y-10]];line(v,P.acc,7);line(v,mix(P.acc,'#ffffff',.6),2)}
   if(d===2)for(const x of[190,640,900]){glow(x,200,90,'#ff5a1c','66');path([[x-13,30],[x+13,30],[x+20,320],[x-20,320]],'#ff6a1c',0);path([[x-5,30],[x+5,30],[x+8,320],[x-8,320]],'#ffd24a',0)}
   if(d<2)for(const x of[150,520,860])crystal(x,300,44)});
  tile(320,()=>{for(const x of[20,362,704]){box(x+4,40,24,216,P.wood);box(x+252,40,24,216,P.wood);box(x-14,22,310,26,P.wood);line([[x+30,100],[x+82,50]],P.wood,14);line([[x+250,100],[x+198,50]],P.wood,14);lantern(x+140,62)}
   for(const [x,z] of[[190,70],[520,86],[860,74]]){path([[x-z*1.3,258],[x-z,200],[x-z*.3,170],[x+z*.4,184],[x+z,214],[x+z*1.3,258]],P.rock);for(let i=0;i<5;i++)path([[x-z*.7+i*z*.3,232-i%2*22],[x-z*.55+i*z*.3,216-i%2*22],[x-z*.4+i*z*.3,230-i%2*22],[x-z*.55+i*z*.3,242-i%2*22]],P.acc,3)}
   if(d===2)for(const x of[330,690,1000])flame(x,256,48)});
  tile(576,()=>{line([[0,166],[1024,166]],mix(P.dark,'#a8a8b8',.45),7);for(let i=0;i<22;i++)box(i*46.55+4,170,30,12,P.wood,3);line([[0,163],[1024,163]],mix(P.dark,'#d8d8e8',.6),4);
   for(const x of[150,690]){for(let i=0;i<7;i++)ball(x-46+i*15,86-(i%3)*9,14,i%2?P.acc:mix(P.acc,'#ffffff',.3),3);path([[x-66,84],[x+66,84],[x+50,142],[x-50,142]],mix(P.rock,'#8a8a9a',.35));line([[x-58,102],[x+58,102]],mix(P.dark,'#c0c0d0',.4),6);for(const a of[-30,30]){ball(x+a,148,15,P.dark);ball(x+a,148,5,'#9a9aa8',2)}}
   const pile=(x,z)=>{for(let r=0;r<4;r++)for(let i=0;i<7-r*2+1;i++)ball(x-z*(3-r)+i*z*.95,160-r*z*.55,z*.6,d?mix(P.acc,'#ffd23c',.35):'#ffd23c',2.5,z*.32)};pile(400,20);pile(920,22);
   sword(520,150,0,0);line([[540,158],[575,84]],P.wood,9);line([[540,92],[572,80],[606,98]],'#aab0c0',10);crystal(300,160,38);crystal(830,160,32)});
 }else if(kind==='equipment'){
  sky();tile(0,()=>{if(!d)for(const [x,y] of[[130,70],[560,50],[860,96]]){for(const a of[-34,0,34])ball(x+a,y,a?22:32,'#fff6e4cc',0)}else ball(760,80,42,d===1?'#d8b0ff':'#ff7a3c',0);
   for(let i=0;i<9;i++){const x=i*114,h=70+R()*90,w=74+R()*34,f=mix(P.low,P.dark,.38);path([[x,330],[x,300-h],[x+w/2,250-h],[x+w,300-h],[x+w,330]],f,0);g.fillStyle=P.glow+'aa';g.fillRect(x+w*.3,310-h,10,14);g.fillRect(x+w*.6,310-h,10,14)}
   const f=mix(P.low,P.dark,.25);for(const x of[470])path([[x,330],[x,110],[x+20,110],[x+20,90],[x+40,90],[x+40,110],[x+70,110],[x+70,60],[x+90,20],[x+110,60],[x+110,110],[x+150,110],[x+150,330]],f,0)});
  tile(320,()=>{const shop=(x,w,roof,sign)=>{const H=150;box(x,256-H,w,H,mix(P.rock,'#fff1dc',d?0:.25));for(const a of[0,w-13])box(x+a,256-H,13,H,P.wood,3);line([[x+8,256-H*.45],[x+w-8,256-H*.45]],P.wood,9);path([[x-20,256-H],[x+w/2,256-H-78],[x+w+20,256-H]],roof);line([[x+10,256-H-12],[x+w-10,256-H-12]],'#00000033',5);
     glow(x+w*.27,200,60);box(x+w*.14,166,w*.28,44,P.glow);line([[x+w*.28,166],[x+w*.28,210]],INK,3);box(x+w*.58,176,w*.26,80,P.wood);ball(x+w*.79,218,4,P.acc,2);
     for(let i=0;i<5;i++)path([[x+w*.08+i*w*.08,146],[x+w*.16+i*w*.08,146],[x+w*.165+i*w*.08,166],[x+w*.075+i*w*.08,166]],i%2?'#fff1dc':roof,2);
     box(x+w*.4,72,56,48,mix(P.wood,'#fff1dc',.25));sign(x+w*.4+28,98)};
   shop(16,210,mix(P.acc,P.dark,.35),(x,y)=>sword(x-4,y+10,22,.6));shop(272,204,mix('#3a7ac8',P.dark,d?.5:.15),(x,y)=>shield(x,y,14));
   shop(528,220,mix('#a83a2c',P.dark,.25),(x,y)=>{path([[x-18,y-8],[x+18,y-8],[x+10,y],[x+6,y+10],[x-8,y+10],[x-8,y]],'#9aa0b0',3)});box(700,10,30,80,P.rock);if(d)flame(715,12,26,P.acc);else ball(722,4,14,'#e8e0d8aa',0);
   shop(800,196,mix('#7a4ac0',P.dark,.2),(x,y)=>{ball(x,y+3,12,P.acc,3);box(x-4,y-17,8,10,'#e8e8f0',3)});if(d===2)for(const x of[250,505,775,1012])flame(x,256,44)});
  tile(576,()=>{g.fillStyle='#00000022';for(const x of[60,560]){box(x,92,150,10,P.wood);box(x+8,92,11,74,P.wood,3);box(x+131,92,11,74,P.wood,3);for(let i=0;i<4;i++)sword(x+32+i*29,112,48,0,['#cfd6e4','#e8c86a','#b8d8f0',mix(P.acc,'#ffffff',.3)][i])}
   for(const x of[310,800]){line([[x,166],[x,40]],INK,10);line([[x,166],[x,40]],P.dark,5);lantern(x,34)}
   box(370,130,70,36,P.dark);path([[356,104],[450,104],[436,118],[418,122],[418,134],[388,134],[388,122],[366,116]],'#8a90a4');if(d)glow(404,100,40);shield(486,132,25,mix(P.rock,'#5a8ad0',.4));barrel(250,166,44);barrel(870,166,48);shield(940,134,24);sword(980,150,58,.25)});
 }else{
  sky();tile(0,()=>{for(let i=0;i<16;i++){g.fillStyle=i%2?'#0000001c':'#ffffff10';g.fillRect(i*64,0,64,320);line([[i*64,0],[i*64,320]],mix(P.top,P.dark,.6),3)}box(-6,16,1040,22,P.wood,4);
   for(const x of[90,600]){glow(x+45,120,110,d?P.glow:'#ffe8a0');box(x,70,90,100,d?P.glow:'#ffe6a4',5);line([[x+45,70],[x+45,170]],P.dark,6);line([[x,120],[x+90,120]],P.dark,6);box(x-10,168,110,12,P.wood)}
   path([[330,46],[450,46],[450,190],[390,160],[330,190]],d===2?'#8a1a1c':d?'#5a2a9a':'#2f5a9a');shield(390,104,30,P.acc);if(d===2){path([[366,72],[350,40],[378,62]],'#e8dcc8',3);path([[414,72],[430,40],[402,62]],'#e8dcc8',3)}
   sword(810,170,90,.7);sword(890,170,90,-.7);shield(850,120,30);lantern(240,60);lantern(520,60);lantern(960,60)});
  tile(320,()=>{path([[40,256],[40,90],[70,60],[250,60],[280,90],[280,256]],mix(P.rock,'#8a8088',.45));box(26,56,268,20,P.wood);path([[84,256],[84,150],[110,120],[210,120],[236,150],[236,256]],'#1a0c10');flame(135,254,52,d===1?'#a04aff':'#ff8a1c');flame(185,254,58,d===1?'#c07aff':'#ff6a1c');for(const x of[60,150,244])ball(x,44,9,P.acc,3);
   box(400,24,330,120,P.dark);for(const y of[62,102,142]){box(400,y,330,8,P.wood,3);for(let i=0;i<11;i++){const x=414+i*29,f=['#5aa05a','#c85a4a','#5a8ac8',P.acc][Math.floor(R()*4)];box(x,y-24,13,24,mix(f,P.dark,d?.35:.1),2.5);box(x+4,y-32,5,9,mix(f,'#ffffff',.3),2)}}
   box(370,176,400,80,P.wood);box(356,164,428,16,mix(P.wood,'#fff1dc',.2));for(let i=0;i<5;i++)box(388+i*76,192,58,50,mix(P.wood,P.dark,.3),3);
   for(const [x,y] of[[850,256],[916,256],[982,256],[883,186],[949,186],[916,116]]){ball(x,y-35,34,P.wood,4);ball(x,y-35,24,mix(P.wood,P.dark,.25),3);ball(x,y-35,5,P.acc,2)}});
  tile(576,()=>{for(const x of[120,560]){box(x,94,190,14,mix(P.wood,'#fff1dc',.15));box(x+18,108,14,58,P.wood,3);box(x+158,108,14,58,P.wood,3);for(const a of[44,118]){box(x+a,68,22,26,mix(P.acc,P.wood,.35),3);ball(x+a+11,68,13,'#fff6e4',2.5,6);g.beginPath();g.arc(x+a+26,81,8,-1.4,1.4);g.lineWidth=4;g.strokeStyle=INK;g.stroke()}box(x+80,78,20,16,'#c88a4a',3);
     for(const [a,s] of[[-34,1],[212,-1]]){box(x+a-12,122,36,9,P.wood,3);box(x+a-10,131,7,35,P.wood,3);box(x+a+15,131,7,35,P.wood,3);box(s>0?x+a-14:x+a+18,78,8,46,P.wood,3)}}
   barrel(400,166,54);barrel(452,166,44);barrel(860,166,52);if(d===2){flame(950,166,40);flame(490,166,30)}if(d===1)crystal(950,166,40)});
 }
 return c.toDataURL('image/png').split(',')[1]};
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),p=await b.newPage();for(const k of['gold','equipment','hero'])for(const [d,n] of['normal','nightmare','hell'].entries())fs.writeFileSync(`${out}/dungeon_${k}_${n}.png`,Buffer.from(await p.evaluate(draw,[k,d]),'base64'));await b.close()})();
