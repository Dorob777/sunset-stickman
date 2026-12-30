import os
import json,re,numpy as np
from PIL import Image,ImageFilter
R=os.path.dirname(os.path.abspath(__file__))+'/../../docs/'
pal=[m.split() for m in re.findall(r"W_\('[^']*','([0-9a-f ]+)'",open(R+'stage-data.js').read())]
dp=[m.split() for m in re.findall(r"W_\('[^']*','([0-9a-f ]+)'",open(R+'dungeon-data.js').read())]
assert len(pal)==20 and len(dp)==12
P={ # 이름: 장면
'ch01':'sunlit green meadow with wildflowers, ancient oaks, distant castle and snowy mountains, golden morning light',
'ch02':'dark ancient forest at dusk, giant twisted mossy trees, glowing green fireflies, mist, ruins between trunks',
'ch03':'abandoned mine cavern interior, broken wooden support beams, hanging lanterns, ore carts, warm amber light shafts',
'ch04':'haunted gothic graveyard at night, crooked tombstones, mausoleum, dead trees, pale blue moon, ghostly fog',
'ch05':'poisonous swamp, bubbling toxic green water behind, rotten trees, giant mushrooms, sickly yellow green fog',
'ch06':'red desert canyon with ancient sandstone temple ruins, dunes, blazing sunset, dust haze',
'ch07':'frozen mountain range, ice spires, snow covered pines, glacier, aurora in cold clear sky',
'ch08':'volcanic canyon, rivers of lava, jagged black basalt cliffs, erupting volcano, ash and embers',
'ch09':'forgotten fallen kingdom, ruined marble palace, broken columns, pink overgrown ivy, dusky rose sky',
'ch10':'dragon nest in high volcanic peaks, enormous dragon bones, colossal eggs, burning orange sky, treasure',
'ch11':'sunken deep sea temple underwater, turquoise light rays, corals, giant carved pillars, bubbles',
'ch12':'thunder plateau, storm clouds, violent lightning strikes on rock spires, purple blue storm light',
'ch13':'crystal cavern, gigantic glowing violet crystals, underground lake reflections, magical sparkle',
'ch14':'demon fortress, black spiked towers, blood red sky, chains, crimson braziers, hellish gothic architecture',
'ch15':'celestial city in the sky, white marble and gold temples floating above clouds, holy sunlight, waterfalls',
'ch16':'clockwork labyrinth of time, colossal brass gears, giant clocks, teal stone halls, golden glow',
'ch17':'void abyss, shattered floating rocks, violet black hole in the sky, purple nebula, dark energy',
'ch18':'ancient battlefield of the gods, colossal broken statues, giant weapons stuck in ground, golden storm sky',
'ch19':'chaos dimension, twisted surreal landscape, magenta and violet rifts in reality, floating shards',
'ch20':'throne of the apocalypse, vast ruined hall under burning sky, colossal black throne, falling meteors, embers',
'gold_normal':'golden mine cavern interior, veins of gold in rock walls, piles of gold coins, ore carts, warm lanterns',
'gold_nightmare':'cursed gold mine cavern, purple crystals and tarnished gold, eerie violet lanterns, mist',
'gold_hell':'infernal gold mine cavern, molten gold falls, lava cracks, red glow, scorched beams',
'equipment_normal':'medieval fantasy weaponsmith street, timber houses, forges, racks of swords and shields, bright afternoon',
'equipment_nightmare':'cursed medieval merchant street at night, purple moonlight, dark timber houses, sinister lanterns, fog',
'equipment_hell':'burning medieval merchant street, houses on fire, red smoke sky, embers, forge glow',
'hero_normal':'grand medieval fantasy tavern hall interior, stone fireplace, wooden beams, banners, barrels, warm candlelight',
'hero_nightmare':'haunted dark tavern hall interior, purple ghostly candlelight, cobwebs, torn banners, gothic windows',
'hero_hell':'infernal heroes guild hall interior, black stone, red banners, blazing braziers, lava light through windows',
'pet_normal':'enchanted lush forest glade, giant magical trees, flowers, waterfall, soft pink petals in sunlight',
'pet_nightmare':'bioluminescent cavern forest at night, blue glowing mushrooms and crystals, moonlight through cave opening',
'pet_hell':'burnt volcanic forest, charred giant trees, lava streams, glowing embers, dark red sky'}
W,H=1152,640
def lay(c,seed):
    r=np.random.RandomState(seed);C=[np.array([int(x[i:i+2],16)for i in(0,2,4)],float)for x in c]
    y=np.linspace(0,1,H)[:,None,None];im=np.ones((H,W,1))*(C[0]*(1-np.clip(y/.7,0,1))+C[1]*np.clip(y/.7,0,1))
    def ridge(base,amp,n,col):
        x=np.interp(np.arange(W),np.linspace(0,W,n),r.rand(n));top=(base-amp*x)*H
        m=(np.arange(H)[:,None]>top[None])[...,None];im[:]=np.where(m,col,im)
    ridge(.66,.3,9,C[2]);ridge(.76,.2,15,C[3])
    im[int(H*.78):]=C[4]*1.15;im+=r.normal(0,14,(H,W,1))
    return Image.fromarray(np.clip(im,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(9))
J=[]
for i,(k,s) in enumerate(P.items()):
    lay((pal+dp)[i],i).save(f'in/{k}.png')
    J.append(dict(id=k,p=s+', side view fantasy rpg battle environment, empty wide flat level ground along the bottom, epic realistic matte painting, dark fantasy concept art, dramatic volumetric light, highly detailed',n='people, character, knight, creature, animal, text, watermark, logo, frame, border, cartoon, flat color, vector, anime, blurry, lowres, stairs in foreground, river in foreground',img=f'in/{k}.png',str=.93,steps=25,seed=11+i))
json.dump(J,open('bg.json','w'))
