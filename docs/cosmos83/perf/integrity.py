"""Contrôle bloquant des manifestes, des sessions et des preuves du navigateur."""
import sys,json,hashlib
from pathlib import Path
def read(file):return json.loads(Path(file).read_text())
ref,out=map(read,['v82.json','v83.json'])
assert ref.keys()<=out.keys()
added=sorted(out.keys()-ref.keys())
changed=sorted(s for s in ref if ref[s]!=out[s])
visual=['tracks/attraction2/'+f for f in ['tides.json']+[name+'.'+ext for name in ['iris83','partners83','reefs83'] for ext in ['json','bin']]]
assert set(added)==set(visual),added
assert changed==['rift.js'],changed
reports=[]
for version in (82,83):
 doc=read(f'sessions{version}.json')
 assert not doc['errors']
 assert len(doc['sets'])==15
 assert len(doc['records'])==90
 for level in doc['sets']:
  cases=level['cases']
  assert len(cases)==18
  assert len({c['key'] for c in cases})==6
  assert all(c['shown']=='123456' and int(c['saved'])==max(123456,c['points']) for c in cases)
  if level['id']=='attraction2':
   assert level['edition']==69 and all(c['key'].startswith('way.rift.v69.attraction2.') for c in cases)
   assert level['audio']['sha256']==ref['tracks/attraction2/music.mp3'][1]
 for k,v in {c['key']:c['saved'] for level in doc['sets'] for c in level['cases']}.items():
  assert doc['records'][k]==v
 reports.append(doc)
assert reports[0]==reports[1]
pages=read('pages.json')
assert not pages['errors'] and len(pages['cases'])==90
expected=[c for s in reports[0]['sets'] if s['id']=='attraction2' for c in s['cases']]
for p,e in zip(pages['cases'],expected):
 assert all(p[k]==e[k] for k in ('key','span','startHash')) and min(p['samples'])>0
a,b=map(read,['r82.json','r83.json'])
for initial,final in zip(read('r83-initial.json')['pre'],b['pre']):
 assert all(initial[k]==final[k] for k in ('t','tri','calls'))
 assert (initial['hash']==final['hash'])==(initial['t']<=159)
for res in (a,b):
 assert res['immutable'] and not res['errors']
 assert res['cameras'][0]['hash']==res['cameras'][-1]['hash']
 assert res['restored']['hash']==res['pre'][6]['hash']
 for i,item in enumerate(res['responses']):
  assert not item['err'] and item['calls']>0
  if i>=5:
   old=res['responses'][i-5]
   assert item['live']==old['live'] and item['hash']==old['hash']
 assert all(x['err']==0 for x in res['pre']+res['cameras']+res['compact']+[res['menu'],res['other'],res['restored']])
for x,y in zip(a['responses']+[a['menu'],a['other']],b['responses']+[b['menu'],b['other']]):
 if x['id']!='attraction2' or x['context']!='game':assert x['hash']==y['hash'],(x,y)
 else:assert x['hash']!=y['hash']
assert all(x['calls']>0 for x in b['compact'])
assert all(x['calls']==0 for x in a['compact'])
pwa=read('pwa.json')
assert len(pwa)==2 and {x['update'] for x in pwa}=={False,True}
modes=read('modes.json')
assert not modes['errors']
steps={row['label']:row for row in modes['log'] if 'label' in row}
assert set(steps)=={'menu','zen','live','atelier','pause','reprise','chrono','pilot','retour'}
assert not any(steps[key]['requests'] for key in ('menu','zen','live'))
assert steps['reprise']['indexed']>steps['pause']['indexed']
seeks=[row for row in modes['log'] if 't' in row]
assert all(row['calls']>0 for row in seeks) and seeks[1]['hash']==seeks[-1]['hash']
assert len({r['hash'] for r in b['lights']})==3 and b['lights'][1]['hash']==b['lights'][3]['hash']
assert len({r['hash'] for r in b['cameras']})==4
lectures=read('lectures.json')
assert len(lectures)==9
for k,lecture in lectures.items():
 assert lecture['played']==1102 and lecture['score'][2]==265
 assert not lecture['errors'] and lecture['last']>=166.25
 if k.startswith('garden'):
  assert not lecture['skipped']
  assert any(r[4]>=10 and r[0]>=159 for r in read(k)['rows'])
 if k.startswith('play83'):
  assert not lecture['skipped']
  rows=read(k)['rows']
  for start,end in ((54,60),(101,109),(146,154)):
   assert any(row[4]>=10 and row[3]>10000 for row in rows if start<=row[0]<=end)
for version in (82,83):
 windows=read(f'windows{version}.json')
 assert not windows['errors'] and all(w['err']==0 for w in windows['windows'])
 assert [w['at'] for w in windows['windows']]==[56.076,103.864,147.968]
for x in pwa:
 assert not x['errors'] and x['online']==x['offline']
 assert x['current']==['way-run-83'] and x['online']['version']=='V83'
 if x['update']:assert x['activeDuringGame']=='way-run-82'
 for path in added:assert dict(x['assets'])[path]==out[path][1]
 for path,digest in x['scripts']:assert hashlib.sha256((Path(sys.argv[1])/path).read_bytes()).hexdigest()==digest,path
result={'addedVisual':added,'changed':changed,'removed':[], 'sequencesIdentical':len(reports[1]['sets']),'sessionsIdentical':sum(len(l['cases']) for l in reports[1]['sets']),'recordsIdentical':len(reports[1]['records']), 'sha256':{k.name:hashlib.sha256(k.read_bytes()).hexdigest() for k in sorted(Path('.').glob('*.json')) if k.name!='comparison.json'}}
print(json.dumps(result,indent=2))
