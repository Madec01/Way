from pathlib import Path
import numpy as np
from PIL import Image
p=Path('../app78')
def read(f):return np.array(Image.open(p/(f+'.jpg'))).astype(float)
for aspect in ['wide','portrait']:
 for i in [0,4]:
  print(aspect,'nef' if i==0 else 'titan', 'valeurs moyennes RVB du tiers supérieur')
  for k in range(4):
   im=read('78lightcheck'+aspect+str(i+k))
   print([20,40,85,100][k],np.round(im[:len(im)//3].mean((0,1)),2))
 for n in range(22):
  a,b=[read(v+aspect+str(n)) for v in ['76compare','78cap']]
  assert a.shape==b.shape and np.abs(a-b).mean()>1
