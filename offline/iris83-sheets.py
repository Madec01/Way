"""Combine diagnostic Blender renders and rig.js silhouettes. Requires Pillow."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import math,json
root=Path(__file__).resolve().parents[1]
dst=root/'docs/cosmos83/iris'
dst.mkdir(parents=True,exist_ok=True)
small=ImageFont.truetype('DejaVuSans.ttf',16)
large=ImageFont.truetype('DejaVuSans.ttf',23)
def sheet(name,title,rows,w=306,white=False):
    bg,fg=('#fcf8f2','#121021') if white else ('#151322','#fde2c4')
    board=Image.new('RGB',(len(rows[0])*w+40,len(rows)*(w+36)+69),bg)
    draw=ImageDraw.Draw(board)
    draw.text((20,16),title,fill=fg,font=large)
    for i,row in enumerate(rows):
        for j,(pic,label) in enumerate(row):
            x,y=20+w*j,55+(w+36)*i
            if type(pic)==str:pic=Image.open('/tmp/study/'+pic+'.png')
            board.paste(pic.resize((w-3,w-3),Image.Resampling.LANCZOS),(x,y))
            draw.text((x+4,y+w+2),label,fill=fg,font=small)
    board.save(dst/(name+'.webp'),quality=88)
views=['Profil du corps','Trois quarts','De face']
def shadow(d,yaw):
    im=Image.new('L',(512,512),255)
    draw=ImageDraw.Draw(im)
    c,s=math.cos(yaw),math.sin(yaw)
    def xy(x,y,z):
        X=x*c+z*s
        Z=-x*s+z*c
        k=1.55*256/(6.45-Z)
        return (256+k*X,256-k*y)
    pts=[xy(*v) for v in d['xyz']]
    ids=d['triangles']
    for i in range(0,len(ids),3):
        draw.polygon([pts[k] for k in ids[i:i+3]],fill=0)
    return im
shadows=json.load(open('/tmp/iris83-shadows.json'))
for low in [False,True]:
    rows=[]
    for d in shadows:
        if d['name'].endswith('Low')!=low:continue
        label=('Améthyste' if 'amethyst' in d['name'] else 'Auréole')+' · '+('essor' if d['wing'] else 'repos')
        rows.append([(shadow(d,a),label) for a in [0,.7854,1.5708]])
    sheet('formes'+str(int(low)),'PROFIL    /    TROIS QUARTS    /    FACE     •     '+('3D allégée' if low else '3D complète'),rows,254,True)
sheet('duo','VOLUMES    /    Les deux forces, au repos puis en extension',
    [[(name+str(k)+str(n),label) for n,label in enumerate(views)] for name in ['amethyst','aureole'] for k in [0,1]])
if Path('/tmp/study/iris73.png').exists():
    labels=['Sommeil','Première fente','Éveil','Traction','Rupture','Bouton','Première ouverture','Fleur']
    poses=[('iris%d0'%i,l) for i,l in enumerate(labels)]
    sheet('poses','MÉTAMORPHOSE    /    Une sculpture, huit attitudes sans émission',[poses[:4],poses[4:]])
    sheet('angles','STRATES    /    L’iris et la corolle à différentes profondeurs',
        [[('iris%d%d'%(i,j),l) for j,l in enumerate(['Face','Trois quarts','Profil','Sous la couronne'])] for i in (2,7)])
