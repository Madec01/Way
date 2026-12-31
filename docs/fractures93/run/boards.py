from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,sys
source=Path(sys.argv[1])
out=Path('docs/fractures93')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16)
def sheet(name,prefix,ids,times,n,w,h):
    canvas=Image.new('RGB',(n*(w+6),((len(ids)+n-1)//n)*(h+38)),(9,15,28))
    pen=ImageDraw.Draw(canvas)
    for j,(i,t) in enumerate(zip(ids,times)):
        x=3+(j%n)*(w+6)
        y=3+(j//n)*(h+38)
        img=Image.open(source/(prefix+str(i)+'.jpg'))
        canvas.paste(img.resize((w,h),Image.Resampling.LANCZOS),(x,y))
        pen.text((x+10,y+h+5),str(t).replace('.',',')+' s',font=font,fill=(245,188,121))
    canvas.save(out/(name+'.jpg'),quality=92)
check=[float(t) for t in (source/'check').read_text().split(',')]
ids=[0,1,2,5,6,9,12,16,18,20,23,26,27,29,31,34,37,40,44,47,49]
for k,fmt,n,w,h in [('paysage','shotswide',3,476,268),('portrait','denseportrait',7,218,387)]:
    sheet(k,'93boss1'+fmt,ids,[check[i] for i in ids],n,w,h)
sheet('telephone','93boss1shotsphone',range(14),[4,22.47,24,28,58.94,70.94,72,74.39,96,109,122.15,126,133,145],7,210,454)
sheet('reprise','93boss1finalwide',range(12),[4.1,4.4685,4.85,7.56,10.16,12.85,92.58,97,103,107.35,109.1981,111.04],3,454,256)
sheet('tour','93boss1rollwide',range(2,7),[4.45,5.46,6.45,7.44,8.5],5,322,181)
sheet('oeil','93attraction2rollwide',[0,2,4,6,8,9,10,11,12,13],[48,49.5,51.1,52.6,54.2,90.8,92.35,93.9,95.45,97],5,322,181)
lines=[json.loads(line) for line in (source/'profiles.log').read_text().splitlines() if line.startswith('[{')]
assert len(lines)==2 and all(r['error']==0 for p in lines for r in p)
(out/'profiles.json').write_text(json.dumps(dict(normal=lines[0],reduced=lines[1]),indent=2))
triptych=[176,197,234,564,577,596,971,988,1006,1120,1152,1176]
sheet('transitions','93boss1moviewide',triptych,[i/8 for i in triptych],3,454,256)
