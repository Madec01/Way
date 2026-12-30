"""blender -b -t 3 -P offline/city-blender.py -- "$PWD"
Run the V76 exporter with a separate asset set and industrial materials.
The V75 orchestra remains the source library for the cones and pistons.
"""
import sys
from pathlib import Path
palette=[('Midnight steel','273449'),('Copper','eb8547'),('Sodium','ffbf6c'),('Carbon','0c1222'),('Vermilion enamel','bb303a'),('Ion','61edff'),('Titanium','617991'),('Ivory','ebdbb3'),('Signal','ff3248'),('Glass','588d9e')]
modules=['district-art.py','bridge-art.py','maestro-art.py']
lowModels=['tower','horn','reactor']
track='boss1'
stem='city'
spacing=32
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
