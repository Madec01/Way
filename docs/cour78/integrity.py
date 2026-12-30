from pathlib import Path
import hashlib,subprocess
root=Path('docs/cour78')
before=Path('../app78/inventory')
allowed={'sentinels.js','art/sanctuary.blend','offline/rig-export.py','offline/sacred-blender.py','release.js','rig.js','sanctuary.js','sw.js','tracks/finalbattle/sanctuary.bin','tracks/finalbattle/sanctuary.json','tunnel.js','voyage.js','README.md'}
protected=[];after=[]
for row in before.read_text().splitlines():
 sha,sz,path=row.split(' ',2)
 if path in allowed:continue
 b=Path(path).read_bytes()
 assert hashlib.sha256(b).hexdigest()==sha and len(b)==int(sz),path
 protected.append(row)
 after.append(f'{hashlib.sha256(b).hexdigest()} {len(b)} {path}')
assert len(protected)==468
for name in ['avant','apres']:
 dest=root/(name+'.sha256')
 dest.write_text('\n'.join(protected if name=='avant' else after)+'\n')
 print(name,len(protected),hashlib.sha256(dest.read_bytes()).hexdigest())
print('V76 / V77 normal and master')
for p in ['normal.rift.json','music.mp3','voices.json','voyage.rift.json','choir.json','sacred.json']:
 path=Path('tracks/finalbattle')/p
 assert (Path('../ref76')/path).read_bytes()==path.read_bytes(),p
 print(path,hashlib.sha256(path.read_bytes()).hexdigest())
