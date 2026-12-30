from pathlib import Path
from json import load
from math import *
frames=load(open('/tmp/stage83.json'))
c=['#141436','#261845','#442663','#301c43','#754962']
s=['<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="670" viewBox="0 0 1160 670"><rect width="100%" height="100%" fill="#09091d"/><g font-family="sans-serif" fill="#ffefdf">']
def txt(x,y,t,k=15):
 s.append(f'<text x="{x}" y="{y}" font-size="{k}">{t}</text>')
def X(t):return 42+t*6.46
txt(35,40,'ATTRACTION 2     /     Plan et coupe de l’orbite',25)
for i,(y,label) in enumerate([(224,'PLAN    •    écart horizontal'),(497,'COUPE    •    altitude')]):
 txt(42,y-149,label,16)
 times=[0,28.9342,56.076,103.864,147.968,166.25351]
 for j,t in enumerate(times[:-1]):
  x=X(t)
  s.append(f'<rect x="{x}" y="{y-114}" width="{X(times[j+1])-x}" height="216" fill="{c[j]}"/>')
  txt(x+6,y-123,['I   Matière','II   Satellites','III   Conjonction','IV   Rupture','V   Floraison'][j])
  txt(x+6,y+93,str(t)+' s',12)
 for at in [64,68,112,116,120,154.5,156,158]:
  x=X(at)
  s.append(f'<path d="M{x} {y-114} v94 m0 40 v53" stroke="#fff" opacity=".53" stroke-width="4"/>')
 for f,clr in [(0,'#fff'),(5,'#c38bfa'),(6,'#ffb869')]:
  def pt(frame):
   obj=frame['models'][f]
   return f"{X((frame['camZ']+obj['z'])/3.15):.2f},{y-6*obj['xy'[i]]:.2f}"
  s.append(f'<polyline points="{" ".join(map(pt,frames))}" stroke="{clr}" fill="none" stroke-width="2.6"/>')
 s.append(f'<path d="M42 {y}h1074" stroke="#ccc" stroke-dasharray="3 5"/>')
txt(42,630,'Blanc  Œil     /     Violet  Améthyste     /     Or  Auréole     /     Traits verticaux  Rangées traversées')
txt(42,654,'Positions du monde, profil doux. Horizontalement, 3,15 unités par seconde de trajet caméra. Verticalement, 6 pixels par unité.',13)
Path('docs/cosmos83/plan.svg').write_text(''.join(s)+'</g></svg>')
