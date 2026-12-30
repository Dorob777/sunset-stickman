# 노을 스틱맨 키우기

자동으로 싸우는 방치형 RPG. 아이폰 홈 화면에 추가해 오프라인으로 즐긴다.

- `docs/`: 게임 (GitHub Pages로 공개되는 폴더)
- `art/`: 원본 시안과 그림을 만드는 도구
- `docs/gear-data.js`, `docs/skill-data.js`: 장비와 스킬의 모든 수치(확률, 가격, 능력치, 비용, 난이도)
- `docs/stage-data.js`: 월드 20개, 소스테이지 구성, 성장률, 월드별 난이도(`HARD`), 최초 클리어 보상. `docs/stage.js`: 스테이지 진행, 배경, 음악, 선택 화면
- `docs/dungeon-data.js`: 던전 4종의 모든 수치(하루 횟수, 성장률, 난이도 배율, 보상, 장비 확률, 제한 시간, 보스). `docs/dungeon.js`: 하루 횟수, 도전, 소탕, 보상, 보스, 화면. `docs/dungeons/dungeon_{gold,equipment,hero}_{normal,nightmare,hell}.png`: 배경 9장(1024x768. 위에서부터 후경 320, 중경 256, 전경 192px이고 좌우로 이어진다). 같은 이름과 크기의 그림으로 바꾸면 교체된다. 지금 그림은 `art/dungeons.js`가 그린다
- `docs/upgrade.js`: 상위 능력치 6종(극 치명타, 더블·트리플 슬래쉬, 세게치기, 왕의 심장). 해금 조건, 비용, 증가량은 맨 위 `UPGRADE`
- `docs/hero-data.js`: 영웅 12종족의 배율, 성장, 패시브, 초월, 소환 확률. `docs/hero.js`: 영웅 소환, 성장, 교체, 화면. `docs/hero-art.js`: 영웅 24명의 그림(기사 그림에 종족별 부분을 그려 넣는다)
- `docs/pet-data.js`: 펫 30종, 등급 배율과 상한, 영웅 궁극기 24종, 일반 스테이지와 던전의 난이도 보정(`STAGE_TUNE`, `DUNGEON_TUNE`). `docs/pet.js`: 펫 전투, 장착, 소환, 합성, 자동 장착, 화면. `docs/ultimate.js`: 궁극기 게이지, 발동, 연출
- `docs/pets/pet_001.png`~`030.png`: 펫 그림(128px 칸 6개: 대기 2, 이동 2, 공격, 스킬. 오른쪽을 본다). 같은 이름과 크기로 바꾸면 교체되고, 이름은 `docs/pet-data.js`의 `PET_LIST`에서 바꾼다. 원본은 `art/pets.js`. 모두 이 게임을 위해 새로 만든 캐릭터다
- `docs/fusion.js`: 장비 등급 합성과 자동 장착. 필요 수량, 비용, 성공률, 가방 칸 수는 `docs/gear-data.js`의 `FUSION`, `GEAR`
- `docs/gear.js` 장비 계산, `docs/bag.js` 가방과 저장, `docs/skill.js` 스킬, `docs/skill-auto.js` 최적 스킬 자동 장착(비중은 `docs/skill-data.js`의 `SKILL_AUTO`), `docs/gear-ui.js` 장비 화면과 골드 터치
- `docs/skills/skill_001.png`~`030.png`: 스킬 아이콘. 같은 이름의 정사각형 그림으로 바꾸면 교체된다
- `art/items/`, `art/cut_items.py`: 아이템 원본과 자르는 도구. `art/skill_icons.js`: 스킬 아이콘 만드는 도구
- 파일을 고친 뒤에는 `node test.js version`으로 버전을 바꿔야 설치된 앱이 새 파일을 받는다
- `test.js`: `node test.js` (playwright 필요)

## 새 그림(원본 시안)과 넣는 곳
- 영웅 24명: `art/heroes/sheets/종족_성별.webp`가 원본 시트, `docs/heroes/종족_성별.webp`가 동작 프레임을 모은 시트, `종족_성별_p.webp`가 초상화 256x256
- `docs/hero-frames.js`: 프레임 좌표, 발 위치, 타격 프레임, 섬광 색. `docs/hero-anim.js`: 동작별 초당 장 수, 우선순위, 종족 키, 빠진 동작의 대체(`HERO_ALT`)
- 프레임을 다시 만들기: `HERO_WORK` 폴더의 `sh/00.png`~`23.png`에 원본을 두고 `art/heroes`의 `lb.py`(이름표 찾기) → `seg.py`(자르기) → `up.py`(선명하게, Real-ESRGAN 가중치 필요) → `pack.py`(묶기) → `frames_js.py`
- `docs/puppet.js`: 인물을 그리는 엔진. 영웅은 프레임 한 장, 몬스터는 그림 한 장을 휘어 움직인다
- `docs/monster-data.js`: 몬스터 50종의 이름, 키, 움직임, 고유 특성, 월드별 배치. 그림은 `docs/monsters/번호.webp`
- `docs/scene.js`: 배경. `docs/backgrounds/이름.webp`를 넣고 `SCENE.files`와 `sw.js`의 `FILES`에 이름을 더하면 적용된다
- 아직 필요한 그림: 인간 남성의 피격, 회피, 방어, 스킬 시전, 궁극기, 사망과 초상화. 배경 32장(1920x1080 이상, 인물과 글자 없음, 땅이 시작되는 선은 위에서 78%). 배경 이름은 `ch01`~`ch20`, `gold_normal`, `gold_nightmare`, `gold_hell`, `equipment_*`, `hero_*`, `pet_*`
