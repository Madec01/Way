"""blender -b -t 1 --python-exit-code 1 -P offline/foyer92-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=list(zip(['Laque','Ivoire','Old gold','Velours','Coulisse','Ambre','Titanium','Nacre','Lagon','Indigo'],
                 '100c10 efd9b5 bf8238 8a1725 380d1e f4b84b 49433e ffe9cf 1cc3db 1a1631'.split()))
modules=['foyer92-art.py']
lowModels=['lace','lid','hatch','forest','clavier','pince']
track='attraction2'
stem='foyer92'
spacing=10
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
