"""스킬 그림 30장(work/out/skill01.png~)을 192px 아이콘으로 줄여 docs/skills에 넣는다."""
import os
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));os.makedirs(H+'/../../docs/skills',exist_ok=True)
for i in range(1,31):Image.open(f'work/out/skill{i:02d}.png').convert('RGB').resize((192,192),Image.LANCZOS).save(H+f'/../../docs/skills/skill_{i:03d}.webp',quality=86,method=6)
