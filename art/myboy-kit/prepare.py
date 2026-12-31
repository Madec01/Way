"""Extraction locale du kit My Boy. Python 3, aucune dépendance."""
import gzip
import hashlib
from pathlib import Path
base=Path(__file__).resolve().parent
def check(data,digest,name):
    if hashlib.sha256(data).hexdigest()!=digest:
        raise SystemExit(f'Empreinte incorrecte pour {name}. Fichier conservé. Vérifier la copie locale.')
files=(base/'SHA256SUMS').read_text(encoding='utf-8').splitlines()
for line in files:
    digest,name=line.split('  ',1)
    target=base/name
    if not target.is_file() and name in ('./models/Roux.glb','./models/Ohra.glb'):
        with gzip.open(str(target)+'.gz','rb') as src:
            data=src.read()
        check(data,digest,name)
        with target.open('xb') as dest:
            dest.write(data)
        print('Extrait',name)
    check(target.read_bytes(),digest,name)
print('Kit My Boy vérifié.',len(files),'fichiers conformes. Lire CODEX.md.')
