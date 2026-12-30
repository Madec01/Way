from pathlib import Path
import json,sys,hashlib
root=Path(sys.argv[1])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
files={}
for p in sorted(root.rglob('*')):
 if not p.is_file():continue
 s=p.relative_to(root).as_posix()
 if s.startswith(('.git','docs/','art/','node_modules/')):continue
 if s.startswith('tracks/') or p.suffix.lower() in ['.mid','.json','.mp3','.wav','.ogg','.m4a','.opus','.flac'] or p.name in ['ensemble.js','orbs.js','sync.js','long-flows.js','boss1.js','rift.js','progression.js','ghost.js','setlist.js']:
  files[s]=[p.stat().st_size,sha(p)]
assert files['tracks/finalbattle/music.mp3'][1]=='3b435a2c3009e4b1a865131e855cabf847104a13700f3b4df61ebc3145bd78e4'
out=sys.argv[2]
Path(out).write_text(json.dumps(files,indent=1)+'\n')
print(len(files),'paths')
if len(sys.argv)>3:
 prev=json.loads(Path(sys.argv[3]).read_text())
 delta=[s for s in sorted(files.keys()|prev.keys()) if files.get(s)!=prev.get(s)]
 print('delta',delta)
