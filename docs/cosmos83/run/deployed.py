"""Depuis la racine, après construction de Pages. Vérifie les octets livrés."""
from pathlib import Path
import hashlib,subprocess
from concurrent.futures import ThreadPoolExecutor
sha=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
def verify(local):
    url='https://madec01.github.io/Way/'+str(local)+'?build='+sha[:10]
    body=subprocess.check_output(['curl','-fsSL','--retry','2',url])
    digest=hashlib.sha256(body).hexdigest()
    assert digest==hashlib.sha256(local.read_bytes()).hexdigest(),local
    return f'{digest}  {local}  {len(body)}'
assets=[Path(n) for n in ('sw.js','index.html','rift.js','release.js','cosmos.js','cosmos-motion.js','voyage.js','tunnel.js','docs/cosmos83/index.html','docs/cosmos83/finale.jpg','tracks/attraction2/music.mp3','tracks/attraction2/voices.json','tracks/attraction2/voyage.rift.json','tracks/attraction2/tides.json')]
assets+=sorted(Path('tracks/attraction2').glob('*83.*'))
with ThreadPoolExecutor(4) as pool:
    for row in pool.map(verify,assets):print(row)
