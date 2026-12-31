"""blender -b -t 1 --python-exit-code 1 -P offline/soleil92-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=list(zip(['Laque','Ivoire','Old gold','Velours','Coulisse','Ambre','Titanium','Nacre','Lagon','Indigo'],
                 '100c10 efd9b5 bf8238 8a1725 380d1e f4b84b 49433e ffe9cf 1cc3db 1a1631'.split()))
modules=['soleil92-art.py']
lowModels=["leftSun","rightSun","voussure","manual","flight"]
track='attraction2'
stem='soleil92'
spacing=10
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
