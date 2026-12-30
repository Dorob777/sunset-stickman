/* 배경 그림. backgrounds/이름.webp 한 장에 위쪽은 먼 풍경, 아래쪽은 앞의 땅이 들어 있다(art/scenes/pack.py가 만든다).
   이름: 챕터는 ch01~ch20, 던전은 gold_normal처럼 던전_난이도 */
const SCENE={far:780,near:280,mix:60,speed:.12}; // far, near: 두 부분의 높이(px), mix: 땅 위쪽의 흐린 경계, speed: 먼 풍경이 밀리는 빠르기(땅 = 1)
const sceneURL=(k,d)=>`backgrounds/${k}_${DUN_DIFF[d].id}.webp`;
let sceneIs=null; // 지금 배경 한 장만 메모리에 둔다
function sceneArt(){const u=dg?sceneURL(dg.k,dg.d):`backgrounds/ch${String(stageInfo(S.stage).ch).padStart(2,'0')}.webp`;if(sceneIs?.u!==u){const i=new Image;sceneIs={u,i};i.src=u}return sceneIs.i}
/* 땅은 걷는 빠르기로, 풍경은 천천히 민다. 한 장씩 좌우로 뒤집어 이어 붙여 이음매가 보이지 않는다 */
function sceneBack(gy){const i=sceneArt(),p=world().sky,line=gy-10*U;
 if(!i.complete||!i.width){const q=g.createLinearGradient(0,0,0,line);q.addColorStop(0,p[0]);q.addColorStop(1,p[1]);g.fillStyle=q;g.fillRect(-9,0,W+18,line);g.fillStyle=p[4];g.fillRect(-9,line,W+18,H-line);return} // 받는 동안
 const k=Math.max(line/SCENE.far,(H-line)/(SCENE.near-SCENE.mix)),w=i.width*k;
 for(const [y,h,Y,sp] of[[0,SCENE.far,line-SCENE.far*k,SCENE.speed],[SCENE.far,SCENE.near,line-SCENE.mix*k,1]]){const off=scroll*sp*U,a=Math.floor((off-9)/w);for(let n=a;n*w-off<W+9;n++){g.save();g.translate(n*w-off,Y);if(n%2){g.translate(w,0);g.scale(-1,1)}g.drawImage(i,0,y,i.width,h,0,0,w+.6,h*k);g.restore()}}
 g.fillStyle='#140a1828';g.fillRect(-9,0,W+18,line)} // 인물이 묻히지 않게 눌러 준다
/* 챕터 안에서 20스테이지마다 어두워지고 안개가 짙어진다. 마지막 100번째는 붉은 기운이 감돈다 */
function sceneMood(gy){if(PASS==='normal'||dg)return;const n=(S.stage-1)%100,k=Math.floor(n/20),p=world().sky;if(!k)return;
 g.save();g.globalAlpha=.07*k;g.fillStyle='#0a0414';g.fillRect(-9,0,W+18,gy);g.globalAlpha=.12*k;for(let i=0;i<3;i++){const x=((i*W*.6-scroll*.2*U+clock*(9+i*5))%(W*1.8)+W*1.8)%(W*1.8)-W*.4,R=W*.5,q=g.createRadialGradient(x,0,1,x,0,R);q.addColorStop(0,p[1]);q.addColorStop(1,p[1]+'00');g.save();g.translate(0,gy-14*U);g.scale(1,.16);g.fillStyle=q;g.fillRect(x-R,-R,R*2,R*2);g.restore()}
 if(n===99){const q=g.createRadialGradient(W/2,gy*.6,W*.2,W/2,gy*.6,W*.9);q.addColorStop(0,'#a0102000');q.addColorStop(1,'#a01020');g.globalAlpha=.4+.12*Math.sin(clock*3);g.fillStyle=q;g.fillRect(-9,0,W+18,gy)}g.restore()}
