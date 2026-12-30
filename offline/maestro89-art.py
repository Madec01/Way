# Keep the identical city masonry and the clearance of the overhead passage.
# Reparent the articulated upper body to a floating sternum on a gimbal.
source=(root/'offline/director-art.py').read_text()
piers,body=source.split('cx=-4\n')
body=body[:body.index('load=pivot')]+'load=base\n'+body[body.index('for sign in [-1,1]:',body.index('load=pivot')):]
body=body.replace('key(0,y=-.17),key(.5,y=.07),key(1,y=.32)','key(0,y=-.62),key(.5,y=.04),key(1,y=.66)')
body=body.replace('key(.58,.14*side),key(.8,-.086 if leader else .033)','key(.58,.23*side),key(.8,-.124 if leader else .047)')
body=body.replace('key(.57,.25),key(.8,-.196)','key(.57,.35),key(.8,-.23)')
body=body.replace('key(.67,.245),key(.8,-.44)','key(.67,.39),key(.8,-.57)')
body=body.replace("key(.55,side*.092),key(1,-side*.28)","key(.47,side*.26),key(.8,-side*.55),key(1,-side*.34)")
body=body.replace("key(1,z=-angle*1.58)","key(.78,z=-angle*1.82),key(1,z=-angle*1.24)")
exec(piers+'''cx=-4
base=pivot('Orphéon • rotation thoracique','lean',(-4,1.48,.65),[
 key(0,.084,x=.07,y=-.23,d=(0,-.11,0)),key(.5),key(1,-.068,x=-.055,y=.21,d=(0,.14,.12))],base)
'''+body)
