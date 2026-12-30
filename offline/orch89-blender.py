"""blender -b -t 3 -P offline/orch89-blender.py -- "$PWD"
Rebuild Orphéon using the shared articulated export format.
The V77 library can still be rebuilt separately with bays-blender.py.
"""
import sys
from pathlib import Path
palette=[('Midnight steel','273449'),('Copper','eb8547'),('Sodium','ffbf6c'),('Carbon','0c1222'),('Vermilion enamel','bb303a'),('Ion','61edff'),('Titanium','617991'),('Ivory','ebdbb3'),('Signal','ff3248'),('Glass','588d9e')]
modules=['orch89-art.py']
lowModels='heavy agile keyboard harp lyre horn bass'.split()
simplify=lowModels
track='boss1'
stem='orch89'
spacing=9
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
