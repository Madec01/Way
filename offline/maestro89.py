"""blender -b -t 1 --python-exit-code 1 -P offline/maestro89.py -- "$PWD" """
import sys
from pathlib import Path
src=(Path(sys.argv[-1])/'offline')
exec((src/'city-blender.py').read_text().split('modules=')[0])
modules=['maestro89-art.py']
lowModels=simplify=['director']
track='boss1'
stem='maestro89'
spacing=64
exec((src/'rig-export.py').read_text())
