from pathlib import Path
import json,sys,hashlib
root=Path(sys.argv[1])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
files={}
for p in sorted(root.rglob('*'),key=lambda x:x.as_posix()):
 if not p.is_file():continue
 s=p.relative_to(root).as_posix()
 if s.startswith(('.git','docs/','art/','node_modules/')):continue
 if s.startswith('tracks/') or p.suffix.lower() in ['.zip','.midi','.mid','.json','.mp3','.wav','.ogg','.m4a','.opus','.flac'] or p.name in ['engine.js','attraction.js','source-rack.js','audio.js','boss-pulse.js','performance.js','library.js','input.js','mix-library.js','midi-import.js','ensemble.js','orbs.js','sync.js','long-flows.js','boss1.js','rift.js','progression.js','ghost.js','setlist.js']:
  files[s]=[p.stat().st_size,sha(p)]
assert files['tracks/attraction2/music.mp3'][1]=='534f0413bb523e3d3b63fc6d070c16793d99698a545afee877d75c81dbf5b75c'
out=sys.argv[2]
Path(out).write_text(json.dumps(files,indent=1)+'\n')
print(len(files),'paths')
if len(sys.argv)>3:
 prev=json.loads(Path(sys.argv[3]).read_text())
 delta=[s for s in sorted(files.keys()|prev.keys()) if files.get(s)!=prev.get(s)]
 print('delta',delta)
