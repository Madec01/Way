"""Generate 20 Hz lighting envelopes from time-aligned private exports."""
from pathlib import Path
import numpy as np
import json,sys,subprocess
root=Path(__file__).resolve().parents[1]/'tracks/attraction2'
path=root/'performance.json'
book=json.loads(path.read_text())
bands=[]
for file in sorted(Path(sys.argv[1]).glob('[0-4]*.mp3')):
    data=subprocess.check_output(['ffmpeg','-v','error','-i',file,'-ac','1','-ar','24000','-f','f32le','-'])
    mono=np.frombuffer(data,'<f4')
    rms=np.sqrt(np.mean(np.pad(mono,(0,-len(mono)%1200)).reshape(-1,1200)**2,axis=1))
    bands.append(np.minimum(255,255*rms/max(.001,np.percentile(rms[rms>.001],96))).astype(int).tolist())
assert len(bands)==5
book['lights']=bands
path.write_text(json.dumps(book,separators=(',',':')))
