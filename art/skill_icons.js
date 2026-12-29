// node art/skill_icons.js : 장비 그림과 효과를 겹쳐 docs/skills/skill_001.png ~ skill_030.png(128px)를 만든다
const {chromium}=require('playwright'),fs=require('fs'),D=__dirname+'/../docs/';
(async()=>{const b=await chromium.launch(),p=await b.newPage();
 await p.addScriptTag({content:fs.readFileSync(D+'items.js','utf8')+';window.ICONS=ICONS'});
 const out=await p.evaluate(async src=>{
  const im=new Image();im.src=src;await im.decode();const N=128,OL='#160a1c';
  const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
  const art=(slot,i,cx,cy,z,rot=0,o={})=>{const k=ICONS.start[slot]+i,t=document.createElement('canvas');t.width=t.height=128;const y=t.getContext('2d');y.drawImage(im,k%15*128,Math.floor(k/15)*128,128,128,0,0,128,128);
   if(o.tint){y.globalCompositeOperation='source-atop';y.fillStyle=o.tint;y.fillRect(0,0,128,128)}
   x.save();x.globalAlpha=o.a??1;x.translate(cx,cy);x.rotate(rot);if(o.flip)x.scale(-1,1);if(o.glow){x.shadowColor=o.glow;x.shadowBlur=14}x.drawImage(t,-z/2,-z/2,z,z);x.restore()};
  const path=(f,fill,w=4,st=OL)=>{x.save();x.lineJoin=x.lineCap='round';x.beginPath();f(x);if(w){x.lineWidth=w*2;x.strokeStyle=st;x.stroke()}if(fill){x.fillStyle=fill;x.fill()}x.restore()};
  const poly=a=>y=>{for(let i=0;i<a.length;i+=2)y.lineTo(a[i],a[i+1]);y.closePath()};
  const grad=(a,b,y0=10,y1=118)=>{const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g};
  const bg=(a,b)=>{const g=x.createRadialGradient(64,56,6,64,64,92);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,N,N)};
  const rays=(col,n=12,cx=64,cy=64)=>{x.save();x.translate(cx,cy);x.fillStyle=col;for(let i=0;i<n;i++){x.rotate(6.2832/n);x.beginPath();x.moveTo(0,0);x.lineTo(100,-9);x.lineTo(100,9);x.fill()}x.restore()};
  const star=(cx,cy,R,r,n,f)=>path(y=>{for(let i=0;i<n*2;i++){const a=i/n*3.1416-1.57,q=i%2?r:R;y.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}y.closePath()},f);
  const bolt=(cx,cy,s,f=grad('#fffbd0','#ffc21e'))=>{x.save();x.translate(cx,cy);x.scale(s,s);path(poly([8,-46,-22,6,-3,6,-12,46,24,-10,4,-10,18,-46]),f,4/s);x.restore()};
  const flame=(cx,cy,s,a='#ff5a1e',b='#ffd23c')=>{for(const [k,f] of[[1,a],[.58,b]]){x.save();x.translate(cx,cy+14*s*(1-k));x.scale(s*k,s*k);path(y=>{y.moveTo(0,-46);y.bezierCurveTo(8,-22,34,-14,30,16);y.bezierCurveTo(28,40,-28,42,-30,14);y.bezierCurveTo(-31,-4,-16,-8,-14,-24);y.bezierCurveTo(-6,-20,-2,-30,0,-46)},f,k===1?4/s:0);x.restore()}};
  const slash=(cx,cy,R,a,f,w=3)=>{x.save();x.translate(cx,cy);x.rotate(a);path(y=>{y.moveTo(-R,R*.35);y.quadraticCurveTo(0,-R*.95,R,R*.1);y.quadraticCurveTo(0,-R*.35,-R,R*.35)},f,w);x.restore()};
  const ring=(R,col,w=5,cx=64,cy=64,sq=1)=>{for(const [l,s] of[[w+5,OL],[w,col]]){x.beginPath();x.ellipse(cx,cy,R,R*sq,0,0,7);x.lineWidth=l;x.strokeStyle=s;x.stroke()}};
  const flake=(cx,cy,R,col='#e6fbff')=>{for(const [w,s] of[[11,OL],[5,col]]){x.lineWidth=w;x.strokeStyle=s;x.lineCap='round';for(let i=0;i<6;i++){const a=i*1.0472;x.save();x.translate(cx,cy);x.rotate(a);x.beginPath();x.moveTo(0,0);x.lineTo(0,-R);x.moveTo(-R*.26,-R*.86);x.lineTo(0,-R*.58);x.lineTo(R*.26,-R*.86);x.stroke();x.restore()}}};
  const shard=(cx,cy,h,a,f=grad('#ffffff','#58c4f5'))=>{x.save();x.translate(cx,cy);x.rotate(a);path(poly([0,-h,h*.24,-h*.45,h*.16,h*.3,-h*.16,h*.3,-h*.24,-h*.45]),f,3);x.restore()};
  const heart=(cx,cy,s,f)=>{x.save();x.translate(cx,cy);x.scale(s,s);path(y=>{y.moveTo(0,34);y.bezierCurveTo(-60,-6,-34,-46,0,-18);y.bezierCurveTo(34,-46,60,-6,0,34)},f,4/s);x.restore()};
  const plus=(cx,cy,s,f)=>path(poly([-s,-3*s,s,-3*s,s,-s,3*s,-s,3*s,s,s,s,s,3*s,-s,3*s,-s,s,-3*s,s,-3*s,-s,-s,-s].map((v,i)=>v+(i%2?cy:cx))),f,3);
  const drop=(cx,cy,s,f='#e8273a')=>path(y=>{y.moveTo(cx,cy-s*1.6);y.bezierCurveTo(cx+s*1.5,cy,cx+s,cy+s,cx,cy+s);y.bezierCurveTo(cx-s,cy+s,cx-s*1.5,cy,cx,cy-s*1.6)},f,3);
  const arrows=col=>[[28,1],[64,1.25],[100,1]].forEach(([u,k])=>path(poly([u,96-52*k,u+15*k,96-30*k,u+6*k,96-30*k,u+6*k,104,u-6*k,104,u-6*k,96-30*k,u-15*k,96-30*k]),col,3));
  const wave=col=>{for(const [w,s] of[[12,OL],[6,col]])for(const R of[26,42,58]){x.lineWidth=w;x.strokeStyle=s;x.lineCap='round';x.beginPath();x.arc(70,74,R,-.75,.55);x.stroke()}};
  const DRAW=[
   ()=>{bg('#d9d0c4','#6b6470');star(82,42,44,20,9,'#ffc83c');star(82,42,24,11,9,'#fff');art('weapon',1,56,72,112)},
   ()=>{bg('#cfd8de','#5a6472');ring(44,'#ffffff',9,64,70,.5);slash(64,46,52,.1,'#fff');art('weapon',0,64,64,92,.6)},
   ()=>{bg('#ddd2b8','#6a5f52');star(88,44,40,18,8,'#ffb52e');art('shield',0,54,68,104,-.15);star(100,28,16,7,5,'#ffe45c')},
   ()=>{bg('#e8f4d8','#5b7a58');heart(64,64,1.25,grad('#ff7a7a','#c81e38'));plus(64,58,8,'#fff')},
   ()=>{bg('#dff3ea','#5d8579');for(let i=0;i<4;i++)path(poly([4,32+i*20,54-i*5,28+i*20,54-i*5,35+i*20]),'#fff',2);art('ring',4,76,64,104,-.2)},
   ()=>{bg('#ffd27a','#a3310f');flame(44,52,1);flame(88,58,.9);art('weapon',11,64,64,116)},
   ()=>{bg('#c9f3ff','#1f5f9c');slash(60,50,56,-.2,'#e9fcff');art('weapon',10,64,68,106);shard(20,34,18,-.3);shard(108,96,16,.5)},
   ()=>{bg('#8d9cf0','#262a6e');path(y=>{y.ellipse(64,26,46,16,0,0,7)},'#cdd6f5');bolt(34,78,.62);bolt(96,78,.62);bolt(64,76,.95)},
   ()=>{bg('#cfd9e8','#3f5680');ring(54,'#8fd0ff',5);art('shield',28,64,64,60,0,{a:0});art('shield',21,64,64,108)},
   ()=>{bg('#e6e9f2','#4c5a86');[-34,-12,12,34].forEach((d,i)=>slash(64+d*.3,64+d,54,-.5,i%2?'#9fd0ff':'#fff'));art('weapon',5,66,66,84)},
   ()=>{bg('#e2c4ff','#4a1f78');ring(50,'#d9b0ff',5,64,64,.95);for(let i=0;i<4;i++)art('weapon',3,64+Math.cos(i*1.571-.785)*27,64+Math.sin(i*1.571-.785)*27,66,i*1.571)},
   ()=>{bg('#ffe08a','#8a1f12');star(64,66,60,36,11,'#ff6a1e');star(64,66,42,25,11,'#ffc52e');flame(64,58,1)},
   ()=>{bg('#d6f6ff','#1b4f94');for(let i=0;i<8;i++)shard(64+Math.cos(i*.785)*34,64+Math.sin(i*.785)*34,28,i*.785+1.571);flake(64,64,40)},
   ()=>{bg('#ff9d9d','#4d0716');slash(64,46,56,.2,'#ff3b50');art('weapon',16,60,64,104);drop(104,88,9);drop(88,108,7);drop(108,56,6)},
   ()=>{bg('#ffe3a6','#7a3d16');wave('#ffc83c');art('helmet',10,48,68,88)},
   ()=>{bg('#b9b0ff','#2a1a78');for(const [w,s] of[[15,OL],[8,'#ffe45c'],[3,'#fff']]){x.lineWidth=w;x.strokeStyle=s;x.lineJoin='round';x.lineCap='round';x.beginPath();x.moveTo(12,30);for(const [u,v] of[[40,46],[32,62],[66,58],[58,82],[92,72],[86,96],[118,100]])x.lineTo(u,v);x.stroke()}for(const [u,v,r] of[[12,30,11],[66,58,13],[116,100,12]])star(u,v,r*1.7,r*.8,7,'#fff6b0')},
   ()=>{bg('#ffe9a0','#80560c');rays('#fff4b055');for(const [u,v,z] of[[26,44,66],[64,30,66],[100,46,66],[44,86,66],[86,90,66]])art('weapon',9,u,v,z,2.36)},
   ()=>{bg('#fff6cf','#a8791a');rays('#ffffff66');ring(54,'#ffe88a',6);art('shield',3,64,64,100,0,{glow:'#fff'})},
   ()=>{bg('#8f7fb8','#1c1030');art('helmet',22,34,60,72,0,{a:.75,tint:'#5a2ea8a0'});art('helmet',22,96,60,72,0,{a:.75,tint:'#5a2ea8a0',flip:true});art('helmet',22,64,72,92,0,{glow:'#c58bff'})},
   ()=>{bg('#ffb45c','#6d0f0a');flame(30,46,.85);flame(98,46,.85);art('helmet',19,64,70,106,0,{glow:'#ff3020'})},
   ()=>{bg('#ffd873','#8c1c05');path(y=>{y.moveTo(44,70);y.quadraticCurveTo(90,40,126,58);y.lineTo(126,122);y.quadraticCurveTo(80,116,44,82)},grad('#ffb02e','#ff4a12',50,120));flame(94,86,.72);flame(112,100,.5);art('helmet',24,46,52,94,0,{tint:'#ff3a0055'})},
   ()=>{bg('#e4fbff','#0f4a96');rays('#ffffff55',10);for(let i=-3;i<4;i++)shard(64+i*17,112-Math.abs(i)*5,66-Math.abs(i)*11,i*.12);flake(64,38,28,'#fff')},
   ()=>{bg('#fff1a0','#40208a');rays('#ffe45c66',14,64,20);bolt(64,60,1.3);bolt(24,84,.6);bolt(106,84,.6);star(64,114,26,11,9,'#fff')},
   ()=>{bg('#fffbe0','#c07a10');rays('#ffffff99',16);path(poly([54,8,74,8,74,40,106,40,106,60,74,60,74,120,54,120,54,60,22,60,22,40,54,40]),grad('#ffffff','#ffcf3c'),5);ring(26,'#fff2a8',5,64,50)},
   ()=>{bg('#ffcf96','#7a3308');art('helmet',1,30,54,66);art('helmet',12,100,54,66);art('helmet',0,64,76,92);path(poly([60,4,68,4,68,40,60,40]),'#c98a3c',3);path(poly([68,6,104,14,68,26]),'#e8433f',3)},
   ()=>{bg('#ff9aa8','#22041c');for(let i=0;i<14;i++)path(poly([64+Math.cos(i*.45)*30,64+Math.sin(i*.45)*30,64+Math.cos(i*.45+.35)*66,64+Math.sin(i*.45+.35)*66,64+Math.cos(i*.45+.5)*60,64+Math.sin(i*.45+.5)*60]),i%2?'#ff4a6a':'#8a2bd8',2);path(y=>y.arc(64,64,31,0,7),'#0a0210',4);ring(31,'#ff8fb0',4);art('necklace',30,64,56,62)},
   ()=>{bg('#ffc0a0','#54040c');rays('#ff6a4a66',12);art('ring',4,22,60,70,-.3,{tint:'#a01018b0'});art('ring',4,106,60,70,.3,{flip:true,tint:'#a01018b0'});art('helmet',24,64,64,108,0,{tint:'#d8142888',glow:'#ffb03c'})},
   ()=>{bg('#ffd0b8','#4a0a28');ring(54,'#ffc83c',7);x.strokeStyle='#fff';x.lineWidth=4;for(let i=0;i<12;i++){x.save();x.translate(64,64);x.rotate(i*.5236);x.beginPath();x.moveTo(0,-46);x.lineTo(0,-39);x.stroke();x.restore()}art('necklace',25,64,60,84)},
   ()=>{bg('#fffbe0','#b01c2c');rays('#fff6b0aa',18);art('ring',15,64,92,112,0,{a:0});art('helmet',21,64,62,112,0,{glow:'#fff'});plus(18,24,4,'#fff');plus(110,24,4,'#fff')},
   ()=>{bg('#ff7a6a','#1a0206');rays('#ff2a3a88',16,64,110);star(64,112,40,16,12,'#ffb03c');art('weapon',28,64,54,124,2.36,{glow:'#ff2a3a'});slash(64,92,50,3.14,'#ffd0c0',2)}];
  return DRAW.map(f=>{x.clearRect(0,0,N,N);x.save();x.beginPath();x.roundRect(0,0,N,N,22);x.clip();f();x.restore();return c.toDataURL('image/png').split(',')[1]});
 },'data:image/webp;base64,'+fs.readFileSync(D+'items.webp','base64'));
 out.forEach((d,i)=>fs.writeFileSync(D+'skills/skill_'+String(i+1).padStart(3,'0')+'.png',Buffer.from(d,'base64')));await b.close()})();
