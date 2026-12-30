"""blender -b -t 3 --python-exit-code 1 -P offline/solar-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=[('Obsidian','272037'),('Old gold','eaa44f'),('Amber','ffcf76'),('Onyx','09071b'),('Verdigris','9e5139'),('Aquamarine','59f0da'),('Porphyry','534064'),('Alabaster','ffe2b7'),('Garnet','ed4e29')]
modules=['solar-choir-art.py']
lowModels=[]
simplify=['relic','relief','bearer','sibyl','pendulum','colossus','bust','guard','wing','tier']
track='finalbattle'
stem='solar'
spacing=7
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
