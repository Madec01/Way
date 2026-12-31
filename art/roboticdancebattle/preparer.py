import sys, hashlib, json, base64, zlib, urllib.request
from pathlib import Path
text=Path(sys.argv[1]).read_text(encoding="utf-8-sig")
blob=text.split("\n=== SYNC_V2 ===\n",1)[1].split("\n=== FIN SYNC_V2 ===",1)[0]
raw=zlib.decompress(base64.b64decode("".join(blob.split()),validate=True))
sha=lambda b:hashlib.sha256(b).hexdigest()
if sha(raw)!="45ce09437f43e59966b7fc08cd996c2e1474b0bb7a05c6a435d1d17948ed15bc":
    raise ValueError("JSON incomplet")
p=Path("RIFT_Robotic_Dance_Battle_Synchro_V2.json")
if p.exists() and p.read_bytes()!=raw:raise FileExistsError(p)
if not p.exists():p.write_bytes(raw)
d=json.loads(raw)
for a in d["danceSource"]["actions"]:
    name=a["source"].rsplit("/",1)[1]
    path=Path(name)
    if path.exists(): data=path.read_bytes()
    else:
        url="https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/085/"+name
        with urllib.request.urlopen(url,timeout=60) as res:data=res.read()
    if sha(data)!=a["bvhSha256"]: raise ValueError("Source à vérifier : "+name)
    if not path.exists():path.write_bytes(data)
    print("OK",name)
print("Données vérifiées et prêtes pour Blender.")