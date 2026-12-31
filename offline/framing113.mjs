import * as T from '../three.js';
import {GLTFLoader} from '../vendor/three169/GLTFLoader.js';
import {loadTrio} from '../singers112.js';
import {danceCamera} from '../dance113.js';
import {sites,frameCamera} from '../route105.js';
import {readFile} from 'node:fs/promises';
const loader=new GLTFLoader();
const trio=await loadTrio(T,{async loadAsync(url){const d=await readFile(new URL(url));return loader.parseAsync(d.buffer.slice(d.byteOffset,d.byteOffset+d.length),'')}},new URL('../tracks/myboy/models/',import.meta.url),true);
const limbs=[];
trio.actors.forEach((g,i)=>{g.position.fromArray(sites[i]);g.rotation.y=sites[i][3];g.traverse(o=>{if(o.isBone&&/foot|hand|finger3-3/.test(o.name))limbs.push(o)})});
const v=new T.Vector3(),cam=new T.PerspectiveCamera();
for(const aspect of [16/9,390/844,1.33,1.5,1.65,1.72])for(const mode of ['stable','soft','off']){
let max=0,when,out=0;
for(let f=2166;f<=2775;f++){
 let t=f/25;trio.update(t,mode);for(const g of trio.actors)g.updateMatrixWorld(true);
 frameCamera(cam,t,aspect,mode);danceCamera(cam,t,aspect,mode);cam.updateMatrixWorld(true);
 let bound=0;
 for(const bone of limbs){v.setFromMatrixPosition(bone.matrixWorld).project(cam);bound=Math.max(bound,Math.abs(v.x),Math.abs(v.y))}
 if(bound>1)out++;
 if(bound>max){max=bound;when=t;}
}
console.log(aspect,mode,{max,when,out}); if(out)process.exitCode=1;
}
