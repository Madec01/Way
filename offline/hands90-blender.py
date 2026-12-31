"""blender -b -t 1 --python-exit-code 1 -P offline/hands90-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=list(zip(['Laque','Ivoire','Old gold','Velours','Lie de vin','Ambre','Titanium','Nacre','Fil','Ombre'],
                 '1d1320 efe7db d1a05b 8b162e 350b20 ffb461 726471 fff9ed 56dfeb 292343'.split()))
modules=['hands90-art.py']
lowModels=simplify=['clavier','verrou','salon','pince','tension','ressort']
track='attraction2'
stem='hands90'
spacing=6
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
