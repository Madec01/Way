"""python offline/orch89-score.py /private/path/Boss1-stems-midi.analysis.json
Compile joint cues only. Offsets are already accounted for in ensemble.js."""
from collections import defaultdict
from pathlib import Path
import hashlib,json,sys
world=Path('tracks/boss1')
analysis=json.loads(Path(sys.argv[1]).read_text())
master=analysis['audio']['sha256']
assert master==hashlib.sha256((world/'music.mp3').read_bytes()).hexdigest()
original=json.loads((world/'orchestra.json').read_text())
assert master==original['master']
stem=json.loads(Path('ensemble.js').read_text().split('ensemble=')[1].strip().rstrip(';'))
cues={}
def notes(role):
    track=next(t for t in analysis['sources'] if t['id']==role)
    dt=track['offset']
    return [(round(n['time']+dt,5),round(n['end']+dt,5),int(n['pitch']),n['intensity']) for n in track['events'] if n['type']=='note']
def grade(gain):
    return min(100,round(56+gain*96))
keyboard=notes('keyboard')
# Unique order instead of assigning each group the closest theoretical chord.
pitches=sorted(set(e[2] for e in keyboard))
assert len(pitches)==25
cues['keyboard']=[[t,end,pitches.index(p),grade(gain)] for t,end,p,gain in keyboard]
cues['register']=[[t/1000,q] for t,q,p in stem['keyboard'] if not p and not any(abs(t/1000-a)<.061 for a,*_ in keyboard)]
# The central drum attacks are rounded to centiseconds only in orchestra.json.
# Hang one hammer from each wrist, address the two alternating banks independently.
for family,key in [('kicks','heavy'),('drums','agile')]:
    cues[key]=[[t/100,round(q/2.55)] for t,q in original[family]]
# The 8 registers of the harps are ordered by pitch. Collapse unisons within
# one register at a simultaneous onset, never successive attacks.
rows=defaultdict(dict)
for t,end,p,gain in notes('strings'):
    j=sum(p>=v for v in [46,53,58,62,68,74,81])
    rows[t][j]=max(rows[t].get(j,0),grade(gain))
cues['strings']=[[t]+[d.get(j,0) for j in range(8)] for t,d in sorted(rows.items())]
# Low and brass are phrase gestures rather than separate pitched keys.
for family in ['bass','brass']:
    rows=defaultdict(list)
    for t,end,p,gain in notes(family):
        rows[t].append((end,p,gain))
    actions=[]
    for t,events in sorted(rows.items()):
        end=max(e[0] for e in events)
        power=grade(max(e[2] for e in events))
        # Confirm tongue pressure from the 25 Hz isolated source.
        v=max(original[family][max(0,int(t*25)-1):round(t*25)+7] or [0])
        if v<13:continue
        code=sum({1<<(p%3) for _,p,_ in events})
        actions.append([t,end,round(power*min(1,v/110)),code])
    for ms,q,p in stem[family]:
        t=ms/1000
        if not any(abs(a-t)<.065 for a in rows):
            actions.append([t,t,q,0])
    cues[family]=sorted(actions)
    print(family,'115-135',len([e for e in actions if 115<e[0]<135]))
for k,v in cues.items():
    print(k,len(v),v[:1],v[-1:])
Path('orch89-score.js').write_text('// Absolute master seconds, lever IDs and mechanical pressure. See offline/orch89-score.py.\nexport const cues='+json.dumps(cues,separators=(',',':'))+';\n')
