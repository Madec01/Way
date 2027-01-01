import * as THREE from './three.js';
import {GLTFLoader} from './vendor/three169/GLTFLoader.js';

export function createDivas(lite) {
  return loadTrio(THREE,new GLTFLoader(),new URL('./tracks/myboy/models/',import.meta.url),lite,['Ohra']);
}

export async function loadTrio(THREE, loader, baseURL, lite=false, names=['Ohra','Roux','Cendre']) {
  const rigs = await Promise.all(names.map(async name => {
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
      if(lite){
        const m=o.material;
        o.material=new THREE.MeshPhongMaterial({
          color:m.color.clone().multiplyScalar(.48), vertexColors:m.vertexColors,
          side:m.side, shininess: m.metalness>.5?36:14,
          specular:m.metalness>.5?0x705038:0x25212b
        });
        m.dispose();
      }
      // Fixer les bornes pour inclure les arcs de chevelure.
      o.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.02,0),1.48);
    });
    // Blend all articulated rotations towards the same quiet pose.
    // Expressions stay on the unmodified vocal timeline.
    const bones=[];
    scene.traverse(o=>{if(o.isBone)bones.push(o)});
    action.time=10;
    mixer.update(0);
    const rest=bones.map(o=>o.quaternion.clone());
    const full=bones.map(o=>o.quaternion.clone());
    const hips=bones.find(o=>o.name==='root');
    const quietPosition=hips.position.clone(),livePosition=hips.position.clone();
    let last=-1;
    function set(t,mode){
      const amount=mode==='off'?.24:mode==='soft'?.56:1;
      // The mixer skips writes on repeated samples. Restore its unblended pose.
      if(last!==1 && last!==-1)for(let i=0;i<bones.length;i++)bones[i].quaternion.copy(full[i]);
      if(last!==1 && last!==-1)hips.position.copy(livePosition);
      action.time=Math.min(clip.duration,Math.max(0,t));
      mixer.update(0);
      if(amount!==1)for(let i=0;i<bones.length;i++){
        full[i].copy(bones[i].quaternion);
        bones[i].quaternion.slerp(rest[i],1-amount);
      }
      if(amount!==1){
        livePosition.copy(hips.position);
        hips.position.lerp(quietPosition,1-amount);
      }
      last=amount;
    }
    set(0);
    return {scene,actor,mixer,set};
  }));
  return {
    actors:rigs.map(r=>r.actor),
    update(t,mode){for(const r of rigs)if(r.actor.visible)r.set(t,mode)},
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
