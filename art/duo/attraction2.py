# Split nacre quills. The curling barbs peel away from the luminous rachis.
for s in (-1,1):
 for j in range(4):
  f=j*.25
  blade(s,[(.01,.11+f),(.16,.27+f),(.36-.036*j,.67+f),(.31-.03*j,.86+f),(.05,.4+f)],.01*j,2 if j%2 else 1,.22+.078*(3-j),.052,.012)
  blade(s,[(.095,.27+f),(.275-.025*j,.63+f),(.30-.028*j,.75+f)],.041+.01*j,3 if j%2 else 4,.22+.078*(3-j),.015,.002)
spine(.083,1.95,2)
prism('Lens',[(0,.27),(.066,.84),(0,1.8),(-.066,.84)],.102,.044,3,lift=.18)
