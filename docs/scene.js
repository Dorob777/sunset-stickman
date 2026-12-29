/* 배경 그림 자리. 파일을 backgrounds/에 넣고 아래 목록에 이름을 적으면 그 지역에 바로 쓰인다(sw.js의 FILES에도 더한다).
   이름: 챕터는 ch01~ch20, 던전은 gold_normal처럼 던전_난이도. 가로 16:9, 땅이 시작되는 선은 그림 높이의 SCENE.ground */
const SCENE={files:[],ground:.78,far:.12};
const scenes={};
function sceneArt(){const n=dg?`${dg.k}_${DUN_DIFF[dg.d].id}`:'ch'+String(stageInfo(S.stage).ch).padStart(2,'0');if(!SCENE.files.includes(n))return null;const o=scenes[n]??=(()=>{const i=new Image();i.onload=()=>i.ok=true;i.src=`backgrounds/${n}.webp`;return i})();return o.ok?o:null}
/* 땅 위는 천천히, 땅은 걷는 빠르기로 민다. 한 장씩 좌우로 뒤집어 이어 붙여 이음매가 보이지 않는다 */
function sceneBack(i,gy){const line=gy-10*U,cut=i.height*SCENE.ground,k=Math.max(line/cut,(H-line)/(i.height-cut)),w=i.width*k;
 for(const [y,h,Y,sp] of[[0,cut,line-cut*k,SCENE.far],[cut,i.height-cut,line,1]]){const off=scroll*sp*U,a=Math.floor(off/w);for(let n=a;n*w-off<W+9;n++){g.save();g.translate(n*w-off,Y);if(n%2){g.translate(w,0);g.scale(-1,1)}g.drawImage(i,0,y,i.width,h,0,0,w+.6,h*k+.6);g.restore()}}
 g.fillStyle='#140a1828';g.fillRect(-9,0,W+18,line)} // 인물이 묻히지 않게 눌러 준다
/* 챕터 안에서 20스테이지마다 어두워지고 안개가 짙어진다. 마지막 100번째는 붉은 기운이 감돈다 */
function sceneMood(gy){if(PASS==='normal'||dg)return;const n=(S.stage-1)%100,k=Math.floor(n/20),p=world().sky;if(!k)return;
 g.save();g.globalAlpha=.07*k;g.fillStyle='#0a0414';g.fillRect(-9,0,W+18,gy);g.globalAlpha=.12*k;for(let i=0;i<3;i++){const x=((i*W*.6-scroll*.2*U+clock*(9+i*5))%(W*1.8)+W*1.8)%(W*1.8)-W*.4,R=W*.5,q=g.createRadialGradient(x,0,1,x,0,R);q.addColorStop(0,p[1]);q.addColorStop(1,p[1]+'00');g.save();g.translate(0,gy-14*U);g.scale(1,.16);g.fillStyle=q;g.fillRect(x-R,-R,R*2,R*2);g.restore()}
 if(n===99){const q=g.createRadialGradient(W/2,gy*.6,W*.2,W/2,gy*.6,W*.9);q.addColorStop(0,'#a0102000');q.addColorStop(1,'#a01020');g.globalAlpha=.4+.12*Math.sin(clock*3);g.fillStyle=q;g.fillRect(-9,0,W+18,gy)}g.restore()}
