"""blender -b -t 3 -P offline/sacred-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=[('Obsidian','272037'),('Old gold','eaa44f'),('Amber','ffcf76'),('Onyx','09071b'),('Verdigris','9e5139'),('Aquamarine','59f0da'),('Porphyry','534064'),('Alabaster','ffe2b7'),('Garnet','ed4e29')]
modules=['basilica-art.py','sun-art.py','bird-art.py','precinct-art.py','faces-art.py','titan-art.py']
lowModels=['guardian','oracle','door','wheel','titan','bird','keystone','throne','orbits','choirLoft','ruin','crypt','suspension','court','belvedere','dome']
track='finalbattle'
stem='sanctuary'
spacing=23
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
