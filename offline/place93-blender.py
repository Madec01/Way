"""blender -b -t 2 -P offline/place93-blender.py -- "$PWD" """
import sys
from pathlib import Path
palette=[('Midnight steel','273449'),('Copper','eb8547'),('Sodium','ffbf6c'),('Carbon','0c1222'),('Vermilion enamel','bb303a'),('Ion','61edff'),('Titanium','617991'),('Ivory','ebdbb3'),('Signal','ff3248'),('Glass','588d9e')]
modules=['place93-art.py']
lowModels=simplify=['plate','crown','rotundaKeys','drum','passerelle']
track='boss1'
stem='place93'
spacing=60
exec((Path(sys.argv[-1])/'offline/rig-export.py').read_text())
# Editable proof scene. Duplicate animation owners and share their mesh data.
# The rendering pack above only contains the instanced source components.
scene.frame_set(1)
col=bpy.data.collections.new('Rotonde • station 231 • profil longitudinal')
scene.collection.children.link(col)
def guide(name,p,scale):
    o=bpy.data.objects.new(name,None)
    col.objects.link(o)
    o.empty_display_type='CUBE'
    o.scale=scale
    o.location=p
guide('Dégagement de la voie',(0,29,0),(1.2,52,1.3))
for i in range(-2,16):
    guide('Traverses',(0,i*6,-1.55),(1.1,.1,.13))
for x,y in [(-6.1,0),(-5,16),(6,35)]:
    guide('Pilier ancré',(x,y,-11),(.6,.9,8))

for name,p,k,r in [('drum',(0,0,0),1,1),('passerelle',(0,19,0),1,1),
        ('plate',(0,7,0),1,1),('plate',(0,7,0),-1,1),('plate',(0,28,0),-1,1),
        ('plate',(0,28,0),1,1),('crown',(0,10,0),1,1),('crown',(0,23,0),-1,1.42),
        ('rotundaKeys',(0,76,0),1,1)]:
    frame=bpy.data.objects.new(name+' • transmission',None)
    col.objects.link(frame)
    frame.rotation_euler.x=pi/2
    frame.location=p
    frame.scale=(r*k,r,r)
    jointMap={}
    for obj in models[name][1]+[x[0] for x in models[name][2]]:
        copy=obj.copy()
        col.objects.link(copy)
        copy.parent=jointMap.get(obj.parent,frame)
        jointMap[obj]=copy
for key in list(models):
    models[key][0].hide_viewport=True
    models[key][0].hide_render=True
scene.frame_set(21)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'place93-scene.blend'),compress=True)
