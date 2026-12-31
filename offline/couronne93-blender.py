"""blender -b -t 1 --python-exit-code 1 -P offline/couronne93-blender.py -- "$PWD" """
import sys
from pathlib import Path
src=(Path(sys.argv[-1])/'offline')
exec((src/'city-blender.py').read_text().split('modules=')[0])
modules=['couronne93-art.py']
lowModels=['quarter','bellows','louvre','cantor','portBass','portReed']
track='boss1'
stem='couronne93'
spacing=64
exec((src/'rig-export.py').read_text())
