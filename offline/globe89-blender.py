"""blender -b -t 1 --python-exit-code 1 -P offline/globe89-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=list(zip('Abîme Perle Atoll Limbe Lagon Miel Vaisseaux Prune Rosée Éclat'.split(),
                 '03030b f2e7ec 3498ab 201346 8fdeda c39961 c07c96 754969 de839b fff8ed'.split()))
modules=['globe89-art.py']
lowModels=['globe']
track='attraction2'
stem='globe89'
spacing=0
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
