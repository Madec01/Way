"""blender -b -t 3 -P offline/viaduc91-blender.py -- "$PWD"
Rebuild Orphéon using the shared articulated export format.
The V77 library can still be rebuilt separately with bays-blender.py.
"""
import sys
from pathlib import Path
palette=[('Midnight steel','273449'),('Copper','eb8547'),('Sodium','ffbf6c'),('Carbon','0c1222'),('Vermilion enamel','bb303a'),('Ion','61edff'),('Titanium','617991'),('Ivory','ebdbb3'),('Signal','ff3248'),('Glass','588d9e')]
modules=['viaduc91-art.py']
lowModels=['porter','runner','sentinel']
simplify=lowModels
track='boss1'
stem='viaduc91'
spacing=40
# The generic decimator can tilt both caps into one plane. The striking
# surface and its edge are load-bearing, including under the light setting.
exporter=(Path(sys.argv[-1])/'offline/rig-export.py').read_text()
guard='if len(o.data.polygons)<='
assert exporter.count(guard)==1
exec(exporter.replace(guard,'if o.parent.name.startswith("Membrane") or len(o.data.polygons)<='))
