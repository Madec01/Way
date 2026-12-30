from pathlib import Path
from hashlib import sha256
from subprocess import check_output
import json
target=Path('docs/city79')
def sha(p):return sha256(Path(p).read_bytes()).hexdigest()
old={line.split(' ',2)[2]:line for line in (target/'avant.txt').read_text().splitlines()}
present=set(check_output(['git','ls-files','-z']).decode().strip('\0').split('\0'))
allowed=set('README.md art/city.blend city.js city.test.js offline/city-blender.py offline/rig-export.py release.js rift.js sw.js tracks/boss1/city.bin tracks/boss1/city.json tunnel.js voyage.js'.split())
new=set('metropolis.js city-orpheon.test.js offline/city-verify.py offline/bays-blender.py offline/boulevard-art.py offline/facade-art.py offline/viaduct-art.py offline/director-art.py tracks/boss1/bays.bin tracks/boss1/bays.json'.split())
assert not set(old)-present
add=sorted(f for f in present-set(old) if not f.startswith('docs/city79/'))
assert set(add)==new,add
changed=[]
with (target/'apres.txt').open('w') as log:
 for f in sorted(set(old)|new):
  path=Path(f)
  line=f"{sha(f)} {path.stat().st_size} {f}"
  print(line,file=log)
  if f in old and old[f]!=line:changed.append(f)
assert allowed==set(changed),changed
for ext in ('bin','json'):
 assert sha('tracks/boss1/bays.'+ext)==old['tracks/boss1/city.'+ext].split()[0]
for f in old:
 if f.startswith('tracks/') and f not in allowed and not f.startswith('tracks/finalbattle/sanctuary.') and Path('../ref77',f).exists():assert sha(f)==sha(Path('../ref77',f)),f
assets=['actual-before.json','actual-after.json','actual-77.json']
assert len(set(sha(target/'protect'/f) for f in assets))==1
o=json.loads((target/'protect'/'actual-after.json').read_text())
cases=[c for r in o['sets'] for c in r['cases']]
assert not o['errors'] and len(cases)==270
print(len(old),'→',len(old)+len(new),'hors preuves')
print('modifiés',changed)
print('ajoutés',add)
print('0 suppression, 0 renommage, 0 modification hors périmètre')
print(len(o['sets']),len(cases),len(set(c['key'] for c in cases)),sha(target/'protect'/'actual-after.json'))
