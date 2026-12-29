// 저장본만으로 연다. 게임 파일이 바뀌면 V도 바꿔야 새 버전을 통째로 받는다(test.js가 맞는지 검사한다)
const V='1505272207',C='stickman-'+V;
const FILES=['./','stage-data.js','stage.js','upgrade.js','dungeon-data.js','dungeon.js','hero-data.js','hero-art.js','hero.js','fusion.js','sprites.js','items.js','gear-data.js','gear.js','bag.js','gear-ui.js','skill-data.js','skill.js','skill-auto.js','sprites-c.webp','sprites-n.webp','sprites-o.webp','items.webp','title.woff2','manifest.json','icon.png',...['gold','equipment','hero'].flatMap(k=>['normal','nightmare','hell'].map(d=>`dungeons/dungeon_${k}_${d}.png`)),...Array.from({length:30},(_,i)=>`skills/skill_${String(i+1).padStart(3,'0')}.png`)];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('stickman')).map(x=>caches.delete(x))))));
addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(C).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))});
