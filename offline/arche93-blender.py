"""blender -b -t 2 --python-exit-code 1 -P offline/arche93-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=[('Midnight steel','273449'),('Copper','eb8547'),('Sodium','ffbf6c'),('Carbon','0c1222'),('Vermilion enamel','bb303a'),('Ion','61edff'),('Titanium','617991'),('Ivory','ebdbb3'),('Signal','ff3248'),('Glass','588d9e')]
modules=['arche93-art.py']
lowModels=['fanfare','porter','runner','sentinel','pompe','diapason','tambours','soufflerie','lyre']
track='boss1'
stem='arche93'
spacing=46
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
