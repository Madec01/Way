"""blender -b -t 3 --python-exit-code 1 -P offline/reefs83-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=list(zip('Obsidienne Indigo Améthyste Violette Aube Or Ivoire Nacre Champagne Opale'.split(),
                 '110e23 292453 63329a 9668d2 ee89c6 dc9e51 f9dba3 e1c7d9 ffe9b6 91b9ec'.split()))
modules=['reefs83-art.py']
lowModels='rosette breach calyx reef moon pearl garden shoal'.split()
simplify=lowModels
track='attraction2'
stem='reefs83'
spacing=17
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
