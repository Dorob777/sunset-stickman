import os
import json,re
R=json.load(open(os.environ.get('HERO_WORK','./work/')+'frames.json'))
o="/* art/heroes가 만든 파일. h: 서 있는 키(픽셀), c: 섬광 색, hit: 칼이 닿는 장, k: 동작별 크기 보정, f: 동작마다 [x, y, 너비, 높이, 몸 중심 x, 발 y] */\nconst HERO_FRAMES={\n"
J=lambda v:json.dumps(v,separators=(',',':'))
for n,v in R.items():o+=f" {n}:{{h:{v['h']},c:'{v['c']}',hit:{J(v['hit'])},k:{J(v['k'])},f:{J(v['f'])}}},\n"
open('docs/hero-frames.js','w').write(o+"};\n")
