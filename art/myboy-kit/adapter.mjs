// Module autonome, Three.js r169. Injecter une instance de GLTFLoader et
// le même namespace THREE que dans le rendu du jeu. Jamais de CDN au runtime.
export async function loadTrio(THREE, loader, baseURL, lite=false) {
  const rigs = await Promise.all(['Ohra','Roux','Cendre'].map(async name => {
    const {scene,animations}=await loader.loadAsync(new URL(name+(lite?'-Lite':'')+'.glb',baseURL).href);
    const clip=THREE.AnimationClip.findByName(animations,'MyBoy');
    if(!clip||Math.abs(clip.duration-202.56)>.01)throw Error('Conduite incompatible • '+name);
    const actor=new THREE.Group();
    actor.name=name+' • site';
    actor.add(scene);
    // Point de départ pour le cadrage de route105. Recaler les contacts en jeu.
    scene.scale.setScalar(11);
    scene.position.set(0,-8.25,-.43);
    const mixer=new THREE.AnimationMixer(scene);
    const action=mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce,1);
    action.clampWhenFinished=true;
    action.play();action.paused=true;
    scene.traverse(o=>{
      if(!o.isSkinnedMesh)return;
      // Fixer les bornes pour inclure les arcs de chevelure.
      o.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.02,0),1.48);
    });
    function set(t){
      action.time=Math.min(clip.duration,Math.max(0,t));
      mixer.update(0);
    }
    set(0);
    return {scene,actor,mixer,set};
  }));
  return {
    actors:rigs.map(r=>r.actor),
    update(t){for(const r of rigs)if(r.actor.visible)r.set(t)},
    dispose(){
      const resources=new Set();
      for(const r of rigs){
        r.mixer.stopAllAction();r.mixer.uncacheRoot(r.scene);
        r.scene.traverse(o=>{
          if(o.geometry)resources.add(o.geometry);
          if(o.skeleton)resources.add(o.skeleton);
          if(o.material)for(const m of [].concat(o.material))resources.add(m);
        });
        r.actor.removeFromParent();
      }
      for(const r of resources)r.dispose();
    }
  };
}
