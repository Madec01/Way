"""blender -b -t 1 --python-exit-code 1 -P offline/drape90-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=list(zip(['Laque','Ivoire','Old gold','Velours','Lie de vin','Miel','Acier','Nacre','Atoll','Limbe'],
                 '100d14 f9e9cf bf8643 82142e 350f1d f4bf59 655965 fdf8eb 1fcbcc 192040'.split()))
modules=['drape90-art.py']
lowModels=['curtain','frame']+['stroma'+str(i) for i in range(4)]
track='attraction2'
stem='drape90'
spacing=14
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
