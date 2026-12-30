def camera(name,location,target,lens):
    cam=bpy.data.cameras.new(name)
    cam.lens=lens
    cam.clip_start=.025
    ob=bpy.data.objects.new(name,cam)
    scene.collection.objects.link(ob)
    ob.location=location
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
scene.camera=camera('Face', (0,-21,0),Z,47)
camera('Trois quarts',(14,-14,6),Z,47)
camera('Profil',(21,0,.2),Z,47)
camera('Intrados',(2.73,-2.61,.12),(1,-1.84,.5),17)
for name,position,power,color in [
        ('Écume',(-5,-7,8),1350,(1,.9,.82)),
        ('Aube',(7,4,4),1970,(.72,.59,1)),
        ('Nuit',(-3,4,-5),770,(.44,.47,1))]:
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy=power
    lamp.color=color
    lamp.size=5
    ob=bpy.data.objects.new(name,lamp)
    scene.collection.objects.link(ob)
    ob.location=position
    ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Minuit')
scene.world.color=(.015,.01,.025)
scene.render.engine='CYCLES'
scene.cycles.samples=3
scene.cycles.max_bounces=2
scene.cycles.use_denoising=False
scene.render.resolution_x=scene.render.resolution_y=480
scene.render.resolution_percentage=100
