// 저장본으로 바로 열고, 인터넷이 되면 뒤에서 새 버전을 받아 다음 실행에 쓴다
const C='stickman';
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','sprites.js','sprites-c.webp','sprites-n.webp','sprites-o.webp','title.woff2','manifest.json','icon.png']))));
addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const net=fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok)await(await caches.open(C)).put(e.request,r.clone());return r});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(caches.match(e.request).then(hit=>hit||net));
});
