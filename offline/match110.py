"""Combine the outputs of source110.py and MATCH=1 SIZE=480 DIR=/tmp/compare110 node offline/check-dance110.cjs"""
import subprocess
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
src=Path('/tmp/compare110')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',23)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
for j in range(43):
 dest=Image.new('RGB',(1600,640),'#101824')
 draw=ImageDraw.Draw(dest)
 for x,label,name in [(0,'01    CMU 85_04    /    BLENDER','source'),(480,'02    TRANSFERT    /    IK','neutral'),(960,'03    RIFT    /    USINE 3D','hall')]:
  im=Image.open(src/f'{name}{j}.jpg')
  dest.paste(im,(x,80))
  draw.text((x+30,29),label,fill='#ffb566',font=font)
 draw.text((30,587),f'FANCY FOOT WORK     /     IMAGE  {345+6*j}     /     120 i/s',fill='#f8edd9',font=small)
 draw.text((991,587),f'MASTER    {48.5+(345+j*6-344)/264*3.68:06.3f} s',fill='#f8edd9',font=small)
 dest.save(src/f'proof{j}.jpg',quality=95)
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate',str(264/(6*3.68)),'-i',str(src/'proof%d.jpg'),'-ss','48.514','-i','tracks/roboticdancebattle/music.mp3','-shortest','-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-crf','17','-c:a','aac','-movflags','+faststart','/tmp/match110.mp4'],check=True)
