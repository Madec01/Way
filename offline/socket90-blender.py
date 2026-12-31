import sys
from pathlib import Path
palette=list(zip('Laque Ivoire Laiton Grenat Velours Ambre Acier Nacre Lagon Ombre'.split(),'191116 f3dfbb c49b50 96242c 460e22 ffbc56 58516a fff4de 39bfbf 1b2635'.split()))
modules=['socket90-art.py']
lowModels=simplify=['niche']
track='attraction2'
stem='socket90'
spacing=0
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
