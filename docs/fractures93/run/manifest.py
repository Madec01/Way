"""Attributes the full game tree, excluding this evidence directory to avoid recursion."""
from pathlib import Path
import subprocess,hashlib
out=Path('docs/fractures93')
def read(path):
    return {f:(sha,int(n)) for sha,n,f in (line.split(' ',2) for line in path.read_text().splitlines())}
a=read(out/'before.txt')
b={}
for f in subprocess.check_output(['git','ls-files','-z']).decode().split('\0'):
    if not f or f.startswith('docs/fractures93/'):continue
    data=Path(f).read_bytes()
    b[f]=(hashlib.sha256(data).hexdigest(),len(data))
(out/'after.txt').write_text(''.join(f'{sha} {n} {f}\n' for f,(sha,n) in b.items()))
delta={f:'added' if f not in a else 'deleted' if f not in b else 'changed' for f in sorted(a.keys()|b.keys()) if a.get(f)!=b.get(f)}
(out/'delta.txt').write_text(''.join(v+' '+f+'\n' for f,v in delta.items()))
print(len(a),len(b),len(delta))
assert {f for f,v in delta.items() if v!='added'}=={'metropolis.js','city-orpheon.test.js','stations91.test.js','rift.js','tunnel.js','cosmos.js','release.js','sw.js'}
assert (out/'gestures93.json').read_bytes()==(out/'gestures92.json').read_bytes()
