"""Reproduce timed contact sheets from Chromium captures, without interpolation."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
out=Path(__file__).resolve().parents[1]
times=[float(t) for t in (Path(__file__).parent/'check').read_text().strip().split(',')]
font='/usr/share/fonts/truetype/dejavu/DejaVuSans'
def board(id,src,items,cols,w,h,title,portrait=False):
    cell=w+12
    sheet=Image.new('RGB',(cell*cols+12,82+(h+44)*((len(items)+cols-1)//cols)),'#100d17')
    d=ImageDraw.Draw(sheet)
    d.text((14,17),'RIFT     /     92       +       '+title,fill='#fad59e',font=ImageFont.truetype(font+'-Bold.ttf',23))
    for j,i in enumerate(items):
        t=i[1] if isinstance(i,tuple) else times[i]
        index=i[0] if isinstance(i,tuple) else i
        x=12+j%cols*cell
        y=65+j//cols*(h+44)
        im=Image.open(src+str(index)+'.jpg')
        sheet.paste(im.resize((w,h),Image.Resampling.LANCZOS),(x,y))
        d.text((x+1,y+h+7),('%07.3f s'%t).replace('.',','),fill='#e9e3f7',font=ImageFont.truetype(font+'.ttf',17))
    if id=='sans-oeil':sheet=sheet.convert('L')
    sheet.save(out/(id+'.jpg'),quality=92)
prefix='92attraction2'
board('actes',prefix+'shotswide',[0,2,4,6,9,12,15,20,22,26,29,33,35,38,40,42,44,47],3,454,256,'LE THÉÂTRE HALLUCINÉ     •     Cinq actes')
board('portrait',prefix+'denseportrait',[0,2,4,6,9,13,15,17,20,22,24,27,29,33,35,38,40,42,44,47],5,233,414,'RIFT QUAD     •     Portrait')
board('sans-oeil',prefix+'emptywide',[(0,11),(8,33),(7,41.95),(9,56.8),(1,58.82946),(2,82),(3,117),(4,142),(5,148.4),(6,153)],2,480,270,'GÉOMÉTRIE     •     Sans globe ni fond de scène')
board('roue',prefix+'stablewide',[(int(10*(t-96)),t) for t in [102,104.7,108.4,112,117,120,125,129,132]],3,454,256,'LA ROUE     •     Horizon stable')
board('avant','91attraction2basewide',[0,2,4,6,9,12,15,20,22,26,29,33,35,38,40,42,44,47],3,454,256,'RÉFÉRENCE     •     V91 avant intervention')
