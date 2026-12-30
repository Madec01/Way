import sys,json,hashlib
from pathlib import Path
read=lambda file:json.loads(Path(file).read_text())
ref,out=map(read,['v80.json','v81.json'])
delta=[s for s in sorted(ref.keys()|out.keys()) if out.get(s)!=ref.get(s)]
assert set(delta)<=set(['rift.js','tracks/finalbattle/solar.json','tracks/finalbattle/solar.bin']),delta
reports=[]
for version in (80,81):
 p=Path(f'sessions{version}.json')
 doc=read(p)
 assert not doc['errors']
 assert len(doc['sets'])==15
 for level in doc['sets']:
  assert len(level['cases'])==18
  assert len({c['key'] for c in level['cases']})==6
  assert all(c['shown']=='123456' for c in level['cases'])
 reports.append(doc)
assert reports[0]==reports[1]
a,b=map(read,['r80.json','r81.json'])
for res in (a,b):
 assert res['immutable'] and not res['errors']
 assert len(set(m['hash'] for m in res['lights'] if m['mode']=='soft'))==4
 assert res['lights'][0]['hash']==res['lights'][-1]['hash']
 assert all(x['err']==0 and x['limit']<=14 for x in res['pre']+res['lights'])
for x,y in zip(a['pre'],b['pre']):
 if x['t']<183.658:
  assert x==y, (x['t'],x['hash'],y['hash'])
 else:
  assert x['hash']!=y['hash'], x['t']
assert all(not x['errors'] for x in read('pwa.json'))
result={'diffManifests':delta,'sequencesIdentical':len(reports[1]['sets']),'sessionsIdentical':sum(len(l['cases']) for l in reports[1]['sets']),'beforeThresholdEqual':[x['t'] for x in a['pre'] if x['t']<183.658],'sha256':{k:hashlib.sha256(Path(k).read_bytes()).hexdigest() for k in ('v80.json','v81.json','sessions80.json','sessions81.json','r80.json','r81.json','pwa.json')}}
print(json.dumps(result,indent=2))
