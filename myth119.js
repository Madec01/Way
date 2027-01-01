import * as T from './three.js';
import {band,smooth,sites,parentPose,route} from './flight119.js';
import {v} from './horizon119.js';
const {sin,cos,PI}=Math;
const up=v(0,1,0);
export function chainPoint(a,b,t,f,pulse=0,rift){
 const tension=band(71.3,75.85,78,87,t)+smooth(156.63,162.14,t);
 const recoil=smooth(162.14,163.6,t);
 const p=a.clone().lerp(b,f);
 const arc=4*f*(1-f);
 p.y-=arc*(2.15-1.92*tension+.37*pulse);
 if(rift)p.y+=arc*.38*rift.pull;
 p.z+=arc*.38*sin(f*PI*2-t*3)*pulse;
 // Once fractured each half falls towards its own torn shackle.
 if(recoil){
  const k=f<.5?-1:1;
  p.addScaledVector(b.clone().sub(a),k*(recoil*.35+(rift?.accent??0)*.11));
  p.y-=recoil*(18+11*f);
  p.z+=recoil*4*sin(f*11);
 }
 return p;
}
export function myth(scene,camera,land,bird,rocks,lite){
 const {mother,eye,reflection,plume,young,shadow,wings}=bird;
 for(const [name,xyz] of Object.entries(sites)){
   const part=rocks[name];part.position.set(...xyz);scene.add(part);
 }
 scene.add(camera,mother,eye,reflection,plume,young,shadow);
 camera.add(wings);
 eye.position.set(-6.6,1.35,6);eye.rotation.y=.49;
 const metal=new T.MeshStandardMaterial({color:0x936349,metalness:.42,roughness:.48,emissive:0x90270c,side:T.DoubleSide});
 const links=land.batch(land.geo('Maillon'),metal,60);
 const dummy=new T.Object3D();
 const flock=land.batch(bird.flock.geometry,bird.flock.material,lite?27:51);
 const flame=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  uniforms:{at:{value:0}},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;uniform float at;void main(){
    vec2 p=q;p.x+=.057*sin(p.y*18.-at*9.)*(p.y+.3);
    float d=length(vec2(p.x*2.7*(1.+p.y),p.y+.04));
    gl_FragColor=vec4(vec3(1.,.51,.19)*exp(-9.*length(q))+vec3(1.3,1.17,.92)*(1.-smoothstep(.06,.29,d)),1.);
  }`
 }));
 scene.add(flame);
 const firePos=v();
 function update(t,s,motion,gain,aspect){
   const calm=motion<.5;
   rocks.cave.visible=t<46;
   rocks.well.visible=t<61;
   const second=t>=121;
   rocks.prison.visible=(t>=43&&t<102)||(t>=129&&t<168);
   rocks.prison.position.set(...(second?[0,-72,-370]:sites.prison));
   rocks.lake.visible=t>=86&&t<131;
   rocks.heart.visible=t>116&&t<170;
   rocks.crown.visible=t>123&&t<177;
   rocks.update(t,s,calm,!gain,gain);
   eye.visible=t<22;
   bird.update(t,s,calm,gain);
   mother.visible=(t>=52&&t<111)||(t>=131&&t<199.5);
   const [x,y,z,heading]=parentPose(t);
   mother.position.set(x,y,z);
   mother.scale.setScalar(1+1.35*band(52,54,56,58,t));
   mother.rotation.set(0,heading,-.88*band(52,54,56,59,t));
   reflection.visible=t>92&&t<111;
   // The image belongs to the broken plates, not to the subsequent
   // migration of the real bird. Carry it upwards with the ceiling.
   const lift=smooth(109.32,110.95,t);
   const mirror=parentPose(Math.min(t,108.21));
   reflection.position.set(mirror[0],-110-mirror[1]+24*lift,mirror[2]);
   reflection.rotation.set(0,heading,-.88*band(52,54,56,59,t));reflection.scale.y=-1;
   const focus=bird.forehead();
   const chains=rocks.prison.visible&&((t>=60&&t<89)||(t>=131&&t<164));
   links.count=0;
   if(chains){
    const count=lite?15:21;
    for(const side of [-1,1]){
     const a=bird.anchor(side),b=rocks.socket(side);
     let p=a;
     for(let i=1;i<=count;i++){
       const f=i/count;
       const echo=Math.max(0,1-Math.abs(s.prevHit-.15-f*.27)*6)*s.prevForce;
       const q=chainPoint(a,b,t,f,echo*(.75+.25*s.force),s.rift);
       const broken=t>162.14&&i===Math.ceil(count/2);
       if(!broken){
         dummy.position.copy(p).lerp(q,.5);
         dummy.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());
         dummy.rotateY(i*PI*.5+.28*sin(i*.36)+s.hat*.11);
         dummy.scale.set(.93,p.distanceTo(q)*1.31,.93);
         dummy.updateMatrix();links.setMatrixAt(links.count++,dummy.matrix);
       }
       p=q;
     }
    }
   }
   metal.emissiveIntensity=gain*((s.rift?.light??0)+.13+.48*s.fine+.34*s.bass+.65*smooth(156.63,162.14,t));
   links.visible=!!links.count;links.instanceMatrix.needsUpdate=links.visible;
   const reach=band(145.45,146.15,150.5,151.35,t);
   flame.visible=reach>0&&gain>0;
   if(flame.visible){
     const u=smooth(145.45,151.35,t);
     firePos.copy(focus).lerp(camera.localToWorld(v(0,.35,-2)),u);
     firePos.y+=1.55*sin(u*PI);
     flame.position.copy(firePos);flame.quaternion.copy(camera.quaternion);
     flame.material.uniforms.at.value=t;
     flame.scale.setScalar(reach*(2.65-u)*(.87+.22*s.lead));
   }
   wings.visible=t>148;
   if(wings.visible){
     const height=2*4.8*Math.tan(camera.fov*PI/360);
     const open=.62+.38*smooth(148,151.35,t)-.15*band(156.63,161.6,162.14,162.9,t);
     const w=height*aspect*.074*open;
     wings.scale.set(w,Math.min(w,height*.098),Math.min(w,.49));
     wings.position.set(0,-height*(.84-.5*smooth(148,152,t)+.04*sin(3*t)*motion),-4.8);
     wings.rotation.set(-.21,0,0);
   }
   plume.visible=(t>=119.04&&t<138.9)||t>=197;
   if(plume.visible){
     if(t<140){
       const future=route(t+1.18),arc=sin(PI*smooth(119.04,137.4,t));
       const a=band(119.04,119.72,136.8,138.9,t);
       plume.scale.setScalar(.91*a);
       plume.position.set(future[0]+arc*2.4*sin(t*1.4),future[1]-1+2.55*s.contour+.44*s.solo+.002*s.pitch+.28*s.fine,future[2]-4.1);
       plume.rotation.set(.16*cos(t),sin(t*1.6)*.8,-.4+.48*s.contour+.23*sin(2*t));
     }else{
       plume.scale.setScalar(.68);
       plume.position.copy(camera.localToWorld(v(-1.6+3.2*smooth(197,199.3,t),1.2-5.8*smooth(197.9,200.3,t),-12+10*smooth(197,199.9,t))));
       plume.rotation.set(.25,.33*sin(4*t),.8);
     }
   }
   // Contact shadows move on the cloud deck, separate from the player's wings.
   const cameo=band(52,53.8,55.6,57.4,t);
   shadow.visible=t>=187||cameo>0;
   young.visible=t>=187;
   shadow.rotation.set(0,-.17,0);
   young.rotation.set(0,.07,0);
   if(cameo){
     shadow.position.set(28-56*smooth(52,57,t),-61.85,-91);
     shadow.scale.set(2,.014,2);shadow.material.opacity=cameo*.72;
   }else if(young.visible){
     const u=smooth(189.13,198.03,t),rise=smooth(197,201,t);
     const alpha=smooth(187,189.13,t);
     shadow.position.set(-13+3*u,-1.85,-628-29*u-(motion===0?16:0));
     young.position.set(-4-rise,-1.8,-625-27*u-5*rise-(motion===0?16:0));
     shadow.material.opacity=.86*(1-smooth(194.4,198.03,t))*alpha;
     young.material.opacity=.87*alpha;
     const span=Math.min(1,aspect*1.4);
     shadow.scale.set(.89*span,.018,1.1);
     young.scale.set((.38+1.13*rise)*span,.017,.56+1.08*rise);
   }
   const flockA=band(86.67,88,94,97.47,t),flockB=band(177.5,180.7,182.4,185,t);
   const form=smooth(177.5,180.9,t),count=flock.instanceMatrix.count;
   flock.count=0;
   if(flockA||flockB)for(let i=0;i<count;i++){
     const a=i*2.399,u=i/(count-1)*2-1,k=Math.abs(u),sweep=Math.sin(6*t+i);
     const size=flockA?.58+.32*s.back:1.45;
     if(flockA)dummy.position.set(5+11*u+4*cos(t+a),-36-2*(t-88)+4*sin(t+a),-177-4*(t-87)-10*cos(a));
     else {
       const body=i%5===0;
       dummy.position.set((body?u*.7:u*16)+(1-form)*27*cos(a),
         12+(body?u*8:1+4*k+2.8*sin(k*PI*1.3))+18*(1-form)*sin(a)+.32*sweep,
         -531-3*cos(a)-.7*(t-180));
     }
     dummy.rotation.set(.23*sweep,PI+.2*sin(a),.31*sweep*(.35+.65*motion));
     dummy.scale.setScalar(size*(flockA+flockB));dummy.updateMatrix();flock.setMatrixAt(flock.count++,dummy.matrix);
   }
   flock.visible=!!flock.count;flock.instanceMatrix.needsUpdate=flock.visible;
   return flame.visible?firePos:plume.visible?plume.position:mother.visible?focus:eye.visible?eye.position:rocks.heart.visible?rocks.heart.position:rocks.well.position;
 }
 return update;
}
