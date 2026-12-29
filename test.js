// node test.js : 규칙 점검 + 자동 강화 봇으로 진행 속도 시뮬레이션
const {chromium}=require('playwright'),assert=require('assert');
(async()=>{
 const srv=require('http').createServer((q,r)=>{const f=q.url.replace(/^\/game\//,'')||'index.html';
  try{const d=require('fs').readFileSync(__dirname+'/docs/'+f);r.setHeader('content-type',{html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',webp:'image/webp'}[f.split('.').pop()]||'font/woff2');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(0);
 const url='http://localhost:'+srv.address().port+'/game/';
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),shots=process.argv[2];
 const p=await b.newPage({viewport:{width:390,height:760}}),errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto(url);await p.waitForTimeout(3500);
 if(shots)await p.screenshot({path:shots+'/a.png'});
 const r=await p.evaluate(()=>{
  window.requestAnimationFrame=()=>0;
  const o={};S=fresh();S.gold=9;o.poor=buy(UPS[0]);S.gold=10;o.ok=buy(UPS[0]);o.left=S.gold;
  S.gold=1e9;o.locked=buy(UPS[3]);
  o.cap=offlineGold(1e9)===offlineGold(8*3600);o.neg=offlineGold(-5);S=fresh();o.off=[offlineGold(59),offlineGold(600)];o.fmt=[fmt(9999),fmt(1e4),fmt(1.5e8),fmt(1e30)];
  localStorage.setItem(KEY,'{"gold":"x","stage":-3,"lv":{"atk":null,"spd":999}}');const l=load();o.bad=[l.gold,l.stage,l.lv.atk,l.lv.spd];
  for(const k in MOB)if(!ATLAS[k])throw k;S=fresh();hp=stat('hp');wave=1;foes=[];down=0;run=1;o.reach={};let deaths=0,d0=0;
  for(let i=0;i<20*60*60;i++){step(1/20);if(down>0&&!d0)deaths++;d0=down>0;
   if(i%20===0){let u;equipBest();sellWeak();while(u=UPS.filter(canBuy).sort((a,b)=>cost(a)-cost(b))[0])buy(u)}
   if(i%6000===5999)o.reach[(i+1)/1200+'분']=S.stage+' (사망 '+deaths+')'}
  return o});
 console.log(r);
 assert(!r.poor&&r.ok&&r.left===0&&!r.locked&&r.cap&&r.neg===0);
 assert.deepEqual(r.fmt,['9,999','1.00만','1.50억','1.00e+30']);
 assert.deepEqual(r.bad,[0,1,0,60]);
 assert.deepEqual(r.off,[0,112]); // 1스테이지 보상 112골드의 0.1배 x 10분
 // 오프라인 보상 창, 길게 누르기, 보스 화면
 const q=await b.newPage({viewport:{width:720,height:760}});q.on('pageerror',e=>errs.push(e.message));
 await q.addInitScript(()=>localStorage.setItem('sunset-stickman-1',JSON.stringify({gold:5000,stage:6,t:Date.now()-7200e3,lv:{atk:25,hp:25,reg:20,spd:5,cri:2}})));
 await q.goto(url);assert(await q.locator('#off').isVisible());await q.click('#offok');
 const lv=()=>q.evaluate(()=>S.lv.atk);let a=await lv();await q.click('#u-atk');assert.equal(await lv(),a+1);
 await q.hover('#u-atk');await q.mouse.down();await q.waitForTimeout(800);await q.mouse.up();assert(await lv()>a+3);
 await q.evaluate(()=>{wave=5;foes=[];run=.01});await q.waitForTimeout(2200);
 if(shots)await q.screenshot({path:shots+'/b.png'});
 const s=await b.newPage({viewport:{width:360,height:560}});await s.goto(url);
 assert(await s.evaluate(()=>document.documentElement.scrollWidth<=360&&$('panel').getBoundingClientRect().bottom<=innerHeight));
 await q.evaluate(()=>{slow=3});await q.waitForTimeout(300);assert(await q.evaluate(()=>sharp===1&&cv.width===Math.round(W)));
 // 아이템 창: 장착, 교체, 약한 장비 판매, 가득 찬 가방, 손상된 저장 데이터
 await q.evaluate(()=>{S.gear={};S.bag=[{s:'sword',r:0,p:1},{s:'sword',r:4,p:10},{s:'cape',r:1,p:5}]});
 await q.click('#bagbtn');const base=await q.evaluate(()=>stat('atk'));
 await q.click('#best');assert(await q.evaluate(b=>S.gear.sword.r===4&&S.gear.cape.r===1&&S.bag.length===1&&Math.abs(stat('atk')/b-1.85)<1e-9,base));
 if(shots)await q.screenshot({path:shots+'/bag0.png'});
 await q.click('#junk');assert.equal(await q.evaluate(()=>S.bag.length),0);await q.click('#bagx');
 assert(await q.evaluate(()=>{S.bag=Array(30).fill(0).map(()=>({s:'helm',r:0,p:1}));const g=S.gold;drop({boss:true,x:0,h:0});return S.bag.length===30&&S.gold>g}));
 assert(await q.evaluate(()=>{const old=localStorage.getItem(KEY);localStorage.setItem(KEY,'{"stage":3,"bag":[null,{"s":"x","r":0,"p":1},{"s":"helm","r":9,"p":1},{"s":"helm","r":1,"p":2}],"gear":{"sword":{"s":"helm","r":1,"p":1}}}');const l=load();localStorage.setItem(KEY,old);S.bag=[];return l.stage===3&&l.bag.length===1&&!l.gear.sword}));
 // 조명: 재질 맵이 실제로 쓰이고, 그래픽 메모리가 비워져도 복구된다
 assert(await q.evaluate(()=>!!gl&&!U2&&gl.getError()===0));
 await q.evaluate(async()=>{const x=gl.getExtension('WEBGL_lose_context');x.loseContext();await new Promise(r=>setTimeout(r,200));x.restoreContext();await new Promise(r=>setTimeout(r,400))});
 assert(await q.evaluate(()=>{render();const b=new Uint8Array(4);gl.readPixels(cv.width>>1,cv.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);return b[0]+b[1]+b[2]>60&&gl.getError()===0}));
 // 오프라인 실행: 한 번 연 뒤에는 인터넷 없이 열려야 한다
 const c=await b.newContext({viewport:{width:390,height:844}}),o=await c.newPage();
 await o.goto(url);await o.evaluate(()=>navigator.serviceWorker.ready);await o.waitForTimeout(200);assert(await o.evaluate(()=>note==='오프라인 준비 완료'));
 await o.evaluate(()=>{S.gold=777;save()});
 srv.closeAllConnections();await new Promise(r=>srv.close(r));
 await o.reload();await o.waitForTimeout(500);
 // 완전히 껐다가 오프라인으로 다시 켜도 그림과 전투가 살아 있어야 한다
 await o.close();const o2=await c.newPage();await c.setOffline(true);await o2.goto(url);await o2.evaluate(()=>ready);
 const c0=await o2.evaluate(()=>clock);await o2.waitForTimeout(4000);
 assert(await o2.evaluate(c0=>['c','n','o'].every(k=>SHEET[k].width>1000)&&clock>c0+1&&foes.length>0&&S.gold>=777,c0));
 if(shots)await o2.screenshot({path:shots+'/off.png'});
 assert(await o2.evaluate(()=>S.gold>=777&&document.fonts.check("20px 'Black Han Sans'")));
 
 assert.deepEqual(errs,[]);console.log('통과');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
