"""Restaurer localement les six GLB du kit avec Python 3."""
import gzip, hashlib, os
from pathlib import Path
base=Path(__file__).resolve().parent
def check(data,digest,name):
    if hashlib.sha256(data).hexdigest()!=digest:
        raise SystemExit(f'Empreinte incorrecte pour {name}. Vérifier la copie locale.')
files=(base/'SHA256SUMS').read_text(encoding='utf-8').splitlines()
for line in files:
    digest,name=line.split('  ',1)
    target=base/name
    if name.startswith('./models/') and name.endswith('.glb'):
        if target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest()!=digest:
            backup=target.with_name(target.name+'.previous')
            if backup.exists():raise SystemExit(f'Conserver les versions locales dans un autre dossier avant extraction de {name}')
            print('Ancien modèle sauvegardé',backup.name)
            target.rename(backup)
        if not target.is_file():
            with gzip.open(str(target)+'.gz','rb') as src:
                data=src.read()
            check(data,digest,name)
            with target.open('xb') as dest:
                dest.write(data)
            print('Extrait',name)
    check(target.read_bytes(),digest,name)
print('Kit danse vérifié.',len(files),'fichiers conformes. Lire CODEX.md.')
