# Three gilded pipe stacks with telescopic collars, chromatic piano keys
spine(.27,1.53,0)
for i in [-1,0,1]:
 x=.168*i
 h=1.48-.3*i
 for y,w,d,m,dy in [(.09,.052,h-.19,2,.07),(h-.25,.07,.095,1,.23),(h-.14,.052,.09,3,.27),(h-.06,.08,.07,2,.31)]:
  prism('Piston',[(x-w,y),(x+w,y),(x+w,y+d),(x-w,y+d)],.11,.092,m,(x,.14),.12*i,dy,.014)
for s in [-1,1]:
 for j in range(5):
  y=.29+j*.215
  l=.5+.09*(4-j)
  blade(s,[(.24,y), (l,y+.28),(l-.03,y+.42),(.24,y+.19)],.15,1 if j%2==0 else 0,.1+.08*j,.14)
  blade(s,[(l-.12,y+.26),(l-.04,y+.31),(l-.063,y+.38),(l-.15,y+.33)],.229,3 if j%2 else 4,.1+.08*j)
