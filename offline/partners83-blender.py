"""blender -b -t 3 --python-exit-code 1 -P offline/partners83-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=list(zip('Obsidienne Indigo Améthyste Violette Aube Or Ivoire Nacre Champagne Opale'.split(),
                 '110e23 292453 63329a 9668d2 ee89c6 dc9e51 f9dba3 e1c7d9 ffe9b6 91b9ec'.split()))
modules=['partners83-art.py']
lowModels='amethyst aureole'.split()
track='attraction2'
stem='partners83'
spacing=0
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
