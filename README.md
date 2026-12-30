# 노을 스틱맨 키우기

자동으로 싸우는 방치형 RPG. 아이폰 홈 화면에 추가해 오프라인으로 즐긴다.

- `docs/`: 게임 (GitHub Pages로 공개되는 폴더)
- `art/`: 원본 시안과 그림을 만드는 도구
- `docs/gear-data.js`, `docs/skill-data.js`: 장비와 스킬의 모든 수치(확률, 가격, 능력치, 비용, 난이도)
- `docs/stage-data.js`: 월드 20개, 소스테이지 구성, 성장률, 월드별 난이도(`HARD`), 최초 클리어 보상. `docs/stage.js`: 스테이지 진행, 배경, 음악, 선택 화면
- `docs/dungeon-data.js`: 던전 4종의 모든 수치(하루 횟수, 성장률, 난이도 배율, 보상, 장비 확률, 제한 시간, 보스). `docs/dungeon.js`: 하루 횟수, 도전, 소탕, 보상, 보스, 화면.
- `docs/upgrade.js`: 상위 능력치 6종(극 치명타, 더블·트리플 슬래쉬, 세게치기, 왕의 심장). 해금 조건, 비용, 증가량은 맨 위 `UPGRADE`
- `docs/hero-data.js`: 영웅 12종족의 배율, 성장, 패시브, 초월, 소환 확률. `docs/hero.js`: 영웅 소환, 성장, 교체, 화면. `docs/hero-art.js`: 영웅 24명의 그림(기사 그림에 종족별 부분을 그려 넣는다)
- `docs/pet-data.js`: 펫 30종, 등급 배율과 상한, 영웅 궁극기 24종, 일반 스테이지와 던전의 난이도 보정(`STAGE_TUNE`, `DUNGEON_TUNE`). `docs/pet.js`: 펫 전투, 장착, 소환, 합성, 자동 장착, 화면. `docs/ultimate.js`: 궁극기 게이지, 발동, 연출
- `docs/fx.webp`: 전투 효과 그림 17칸(흰 빛. 게임이 색을 입힌다. 이름과 순서는 `docs/skill.js`의 `FXN`). `docs/ults/`: 궁극기 아이콘 24개(영웅 이름)
- `docs/pets/pet_001.webp`~`030.webp`: 펫 그림(384px 한 장, 오른쪽을 보고 발밑이 376). 움직임은 `docs/pet-anim.js`의 `PET_VIS`(이동 유형, 본체 높이, 관절 좌표)가 만든다. 같은 크기로 바꾸면 교체되고 관절 좌표만 맞추면 된다, 이름은 `docs/pet-data.js`의 `PET_LIST`에서 바꾼다. 모두 이 게임을 위해 새로 만든 캐릭터다
- `docs/fusion.js`: 장비 등급 합성과 자동 장착. 필요 수량, 비용, 성공률, 가방 칸 수는 `docs/gear-data.js`의 `FUSION`, `GEAR`
- `docs/gear.js` 장비 계산, `docs/bag.js` 가방과 저장, `docs/skill.js` 스킬, `docs/skill-auto.js` 최적 스킬 자동 장착(비중은 `docs/skill-data.js`의 `SKILL_AUTO`), `docs/gear-ui.js` 장비 화면과 골드 터치
- `docs/skills/skill_001.webp`~`030.webp`: 스킬 아이콘(192px). 같은 이름의 정사각형 그림으로 바꾸면 교체된다
- `art/items/`, `art/cut_items.py`: 장비의 처음 시안과 자르는 도구.
- `art/paint/`: 배경, 펫, 장비, 스킬 그림을 만든 도구. `jobs.json`이 그림마다의 설명과 설정이고, 공개 모델 Stable Diffusion XL(라이선스: CreativeML Open RAIL++-M)로 `gen.py` → `*_pack.py` 순서로 만든다
- 파일을 고친 뒤에는 `node test.js version`으로 버전을 바꿔야 설치된 앱이 새 파일을 받는다
- `test.js`: `node test.js` (playwright 필요)

## 새 그림(원본 시안)과 넣는 곳
- 영웅 24명: `art/heroes/sheets/종족_성별.webp`가 원본 시트, `docs/heroes/종족_성별.webp`가 동작 프레임을 모은 시트, `종족_성별_p.webp`가 초상화 256x256
- `docs/hero-frames.js`: 프레임 좌표, 발 위치, 타격 프레임, 섬광 색. `docs/hero-anim.js`: 동작별 초당 장 수, 우선순위, 종족 키, 빠진 동작의 대체(`HERO_ALT`)
- 프레임을 다시 만들기: `HERO_WORK` 폴더의 `sh/00.png`~`23.png`에 원본을 두고 `art/heroes`의 `lb.py`(이름표 찾기) → `seg.py`(자르기) → `up.py`(선명하게, Real-ESRGAN 가중치 필요) → `pack.py`(묶기) → `frames_js.py`
- `docs/puppet.js`: 인물을 그리는 엔진. 영웅은 프레임 한 장, 몬스터는 그림 한 장을 휘어 움직인다
- `docs/monster-data.js`: 몬스터 50종의 이름, 키, 움직임, 고유 특성, 월드별 배치. 그림은 `docs/monsters/번호.webp`
- `docs/scene.js`: 배경. `docs/backgrounds/이름.webp`(1800x1060: 위 780px은 먼 풍경, 아래 280px은 땅)를 같은 이름과 크기로 바꾸면 교체된다
- 아직 필요한 그림: 인간 남성의 피격, 회피, 방어, 스킬 시전, 궁극기, 사망과 초상화

## 노을 다이스 (`docs/dice/`)
주사위 족보로 싸우는 로그라이트. 주소 끝에 `/dice/`를 붙여 열고 따로 설치한다. 저장(`sunset-dice-1`)과 오프라인 저장본(`dice-`)이 노을 스틱맨 키우기와 나뉘어 있고, 영웅, 몬스터, 배경, 장비, 펫, 던전의 이름과 그림은 `docs/`의 것을 함께 쓴다
- `rules.js`: 족보와 배율, 스킬 카드 27장(`DSK`: 계열, 등급, 장착할 곳, 발동 시점, 효과와 설명), 가방, 전역 효과, 같은 카드 강화(Lv.5까지, `SK_JUMP`에서 크게 뛴다)와 만렙 보상(`BONUS`), 종족 특성, 난이도, 보상, 처치 보상(`DROP`), 큰 족보가 더 나오는 정도(`LUCK`), 뽑기. `ui.js`: 화면과 연출. `scene3d.js`: 3D 무대(WebGL2). 배경과 인물 그림을 공간에 세우고 두께, 볼록한 빛, 그림자, 카메라를 만든다
- `puppet.js`: 영웅 그림 한 장을 관절(`RIG`)로 움직이는 동작(`MOVES`). 상세 창, 궁극기 전신 장면, 전투가 함께 쓴다
- `body/종족_성별.webp`: 배경 없는 전신(가로 960), `back/`: 영웅 뒤에 까는 배경, `faces/`: 얼굴 384px. `art/heroes`의 `cut.py`(전신), `backs.py`(배경), `faces.py`(얼굴)로 만든다. 그림을 바꾸면 `RIG`의 좌표도 맞춰야 한다
- `skills/`: 스킬 그림 17장(나머지는 `../skills`). `art/dice-icons`에서 `go.js`(그리기) → `mk.py`(효과를 얹어 줄이기)
- `node dice-sim.js`: 화면 없이 하루씩 키워 보며 3000스테이지(챕터 30개 x 1-1~10-10)까지 며칠 걸리는지 본다. 하루 400턴(2배속 30분쯤)에 150일이 목표이고, 적의 세기는 `rules.js`의 `FOE_LN`. `node dice-test.js`: 시험. 파일을 고친 뒤(함께 쓰는 `docs/`의 파일도) `node dice-test.js version`
- 제목 글꼴 `title.woff2`는 쓰는 글자만 담겨 있어, 새 글자를 쓰면 다시 뽑아야 한다
