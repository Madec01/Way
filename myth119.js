import * as T from './three.js';
import {band,smooth,sites,parentPose,route,sample} from './flight119.js';
import {v} from './horizon119.js';
const {sin,cos,PI}=Math;
const up=v(0,1,0);
// The animator's downstrokes in master seconds. A small lift follows each
// impact while the keel gains ground. The rest of the bird can then glide.
const strokes=[162.14,163.315,164.663,166.012,170.054,172.413,174.267,
 176.96,178.142,179.491,181.512,183.7,184.882,186.397,188.59];
function push(t){
 let lift=0;
 for(const beat of strokes){
   const dt=t-beat;
   if(dt>-.21&&dt<.88)lift+=band(-.21,.08,.14,.88,dt)-.32*band(-.21,-.12,-.08,.04,dt);
 }
 return lift;
}
// Independent of the canvas and head tracking. Hints are measured in
// body half-heights, roll and incidence in radians. Between the gates
// the right and left shoulders bank successively into the slipstream.
const posture=[
 [148,-2.05,0,0],[150,-1.34,.04,.05],[151.35,-.65,-.13,-.17],
 [153.5,-.51,.19,-.25],[156.63,-.69,-.08,-.13],[161.96,-.95,0,.03],
 [162.14,-.94,0,.03],[163,-.36,.1,-.38],[164.66,.08,-.24,-.26],
 [166.01,.92,.19,-.14],[166.87,1.64,.12,-.1],[167.95,2.1,0,0],
 [169.6,1.74,0,0],[170.8,.69,.29,-.48],[172.41,-.46,.21,-.19],
 [173.85,-.74,-.08,-.26],[174.65,-.64,.28,-.33],[175.43,-1.41,.03,-.21],
 [176.5,-1.18,-.16,-.05],[177.4,-.54,-.22,-.28],[178.9,-.81,.06,-.13],
 [180.9,-.91,.02,-.14],[182.1,-.44,-.21,-.32],[183.75,-.74,-.19,-.24],
 [185.95,-.63,.24,-.18],[189.13,-.87,-.05,-.16],[194.4,-.69,.13,-.21],
 [198.03,-.58,-.06,-.2],[202.56,-.92,0,-.3]
];
export function bodyFrame(wings,t,aspect,motion){
 const [x,y,z,heading,tilt]=route(t);
 const [level,bank,incidence]=sample(posture,t),power=push(t-.089);
 // During the last tuck keep the wrists outside the central touch lanes.
 const open=.7+.3*smooth(149.3,151.35,t)+.175*band(160.9,161.77,162.14,162.9,t);
 const depth=4.8-.31*power*motion;
 const span=.59+.43*Math.max(0,1-aspect);
 const half=depth*span;
 const w=half*aspect*.146*open;
 const pitch=tilt*PI/180*(motion<.5?0:1);
 const yaw=-heading*PI/180;
 const height=half*(level-.11*power*motion);
 // The spine is sampled from the track before framing corrections and roll.
 const reach=depth*cos(pitch)-height*sin(pitch);
 wings.position.set(x-sin(yaw)*reach,y+height*cos(pitch)+depth*sin(pitch),z-cos(yaw)*reach);
 wings.rotation.set(pitch+incidence,yaw,bank*(.2+.8*motion)*Math.min(1,aspect),'YXZ');
 wings.scale.set(w*1.065,Math.min(w,half*.181),Math.min(w,.49));
}
export function chainPoint(a,b,t,f,pulse=0,rift,out=v()){
 const tension=band(70.45,71.3,75.85,87,t)+smooth(156.63,162.14,t);
 const p=out.copy(a).lerp(b,f),arc=4*f*(1-f);
 p.y-=arc*(2.15-1.92*tension+.37*pulse);
 if(rift)p.y+=arc*.38*(rift.pull??0);
 p.z+=arc*.38*sin(f*PI*2-t*3)*pulse;
 // Propagate the snap from the centre. The free ends lash away first,
 // leaving the socket and the elbow physically attached at either end.
 if(t>162.14){
   const centre=1-Math.abs(2*f-1),dt=t-162.14-(1-centre)*.11;
   const recoil=smooth(0,.35,dt),fall=smooth(.08,1.42,dt);
   const tether=f<.5?a:b;
   p.lerp(tether,recoil*.88);
   p.y+=centre*(1.6*sin(recoil*PI)-fall*5.7);
   p.z+=centre*(1.6*recoil+1.9*fall)*sin(f*13);
 }
 return p;
}
// basin119 exports each quad as two triangles. Keep its sculpted outline,
// sharing vertices along the sweep and sampling every other row on mobile.
export function linkLod(g,lite){
 const src=g.attributes.position;
 if(src.count!==32*8*6)return g;
 const step=lite?2:1,rows=32/step,cols=8/step;
 const vertices=new Float32Array(rows*cols*3),indices=[];
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const k=i*cols+j,l=(i+1)%rows*cols+j,u=(j+1)%cols-j;
   const o=step*(8*i+j)*6;
   vertices[3*k]=src.getX(o);vertices[3*k+1]=src.getY(o);vertices[3*k+2]=src.getZ(o);
   indices.push(k,l,l+u,k,l+u,k+u);
 }
 g.deleteAttribute('normal');
 g.setAttribute('position',new T.BufferAttribute(vertices,3));
 g.setIndex(indices);g.computeVertexNormals();
 return g;
}
export function myth(scene,camera,land,bird,rocks,lite){
 const {mother,eye,reflection,plume,young,shadow,wings}=bird;
 for(const [name,xyz] of Object.entries(sites)){
   const part=rocks[name];part.position.set(...xyz);scene.add(part);
 }
 scene.add(camera,mother,eye,reflection,plume,young,shadow);
 scene.add(wings);
 eye.position.set(-6.6,1.35,6);eye.rotation.y=.49;
 const metal=new T.MeshStandardMaterial({color:0x936349,metalness:.42,roughness:.48,emissive:0x90270c,side:T.DoubleSide});
 const links=land.batch(linkLod(land.geo('Maillon'),lite),metal,84);
 const dummy=new T.Object3D();
 const flock=land.batch(bird.flock.geometry,bird.flock.material,lite?27:51);
 // Near-black bodies give the second flock a legible contour against the sun.
 const silhouette=land.batch(bird.flock.geometry,new T.MeshPhongMaterial({
   color:0x240d20,emissive:0x370c08,specular:0xa66c37,side:T.DoubleSide
 }),lite?61:97);
 const molt=land.batch(plume.geometry,plume.material,lite?9:17);
 const fragments=land.batch(land.geo('Ecaille'),metal,lite?8:16);
 const from=v(),to=v(),dir=v(),tip=v();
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
   let [x,y,z,heading]=parentPose(t);
   // A negative silhouette precedes a single wing overhead. Keep the
   // thorax beyond the left side until the prison reveal.
   const pass=band(51.5,54.1,55.25,57.4,t),air=push(t)*motion;
   x+=pass*20-23*band(55,56.35,57.95,59.86,t);
   y+=pass*8+.28*air;
   z+=pass*43-.63*air;
   const final=band(185.95,189.13,197.1,198.8,t);
   // Pull back for the paired shadows, then turn the beak towards us.
   y-=final*(.8+3.45*smooth(190,194.4,t));
   z-=final*5;
   heading-=1.46*band(191.85,194.4,195.55,197.9,t);
   const profile=band(171.45,172.97,173.21,174.65,t);
   x+=profile*3.1+Math.max(0,1-aspect)*6.7*band(171.2,172.6,174.78,176,t);
   heading-=.58*profile;
   const bank=motion*(.33*band(163.9,165,165.6,166.9,t)-.42*band(172.56,173.35,174.1,175.45,t)
     +.35*band(175.45,176.63,177.4,179.55,t)-.29*band(185,186.4,187,189.13,t));
   const brace=band(70.8,71.3,71.46,72.55,t)+band(75.31,75.85,75.95,76.64,t);
   y-=.56*brace;
   z+=.58*brace;
   mother.position.set(x,y,z);
   mother.scale.setScalar(1+1.35*band(52,54,56,58,t));
   mother.rotation.set(-.12*air+.13*brace,heading-.43*pass,bank-.32*pass,'YXZ');
   reflection.visible=t>92&&t<111;
   // The image belongs to the broken plates, not to the subsequent
   // migration of the real bird. Carry it upwards with the ceiling.
   const lift=smooth(109.32,110.95,t);
   const mirror=parentPose(Math.min(t,108.21));
   reflection.position.set(mirror[0],-110-mirror[1]+24*lift,mirror[2]);
   reflection.rotation.set(0,heading,-.88*band(52,54,56,59,t));reflection.scale.y=-1;
   const focus=bird.forehead();
   // Continuous tow through the mirror. Beyond the spur the shackles
   // disappear inside rock, then feed through to the other side of the lake.
   links.count=0;
   function cable(a,b,count,thickness,mirrored=false){
     const dt=t-162.14;
     from.copy(a);
     for(let i=1;i<=count;i++){
       const f=i/count;
       const echo=Math.max(0,1-Math.abs(s.prevHit-.055-f*.31)*6)*s.prevForce;
       chainPoint(a,b,t,f,echo*(.75+.25*s.force),s.rift,to);
       if(mirrored)to.y+=4*f*(1-f)*3;
       if(!(dt>0&&i===Math.ceil(count/2))){
         dummy.position.copy(from).lerp(to,.5);
         dummy.quaternion.setFromUnitVectors(up,dir.copy(to).sub(from).normalize());
         dummy.rotateY(i*PI*.5+.28*sin(i*.36)+s.hat*.11);
         const scale=thickness*(1-smooth(.59,1.68,dt));
         dummy.scale.set(scale,from.distanceTo(to)*1.31,scale);
         dummy.updateMatrix();links.setMatrixAt(links.count++,dummy.matrix);
       }
       from.copy(to);
     }
   }
   if((t>=60&&t<111)||(t>=131&&t<163.82)){
     const count=lite?15:21;
     for(const side of [-1,1]){
       const a=bird.anchor(side),b=rocks.socket(side);
       // First mooring continues behind the viewer as we pass the shackle.
       if(side===-1&&t<92)cable(tip.set(-5.4,-43.1,-112),b,36,1.37);
       const join=smooth(89,96,t);
       if(t>=89&&t<111){
         b.lerp(tip.set(x+side*25,-54,z-1),join);
       }
       cable(a,b,count,.93);
       if(t>93&&t<111){
         a.y=-110-a.y+24*lift;
         b.y=-110-b.y+24*lift;
         cable(a,b,count,.82*smooth(93,96,t),true);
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
   if(wings.visible)bodyFrame(wings,t,aspect,motion);
   fragments.count=0;
   const scrape=t-174.65;
   if(scrape>0&&scrape<.83){
     for(let i=0;i<fragments.instanceMatrix.count;i++){
       const u=scrape-i*.006;
       if(u<=0)continue;
       dummy.position.set(10-u*(.95+1.27*cos(i)),8.7+u*(4*sin(i)-5*u),-444.6-u*(4+1.8*cos(7*i)));
       dummy.rotation.set(7*u,i,9*u);
       dummy.scale.setScalar(.17*(1-smooth(.24,.83,u))*(1+.42*sin(i)));
       dummy.updateMatrix();fragments.setMatrixAt(fragments.count++,dummy.matrix);
     }
   }
   fragments.visible=!!fragments.count;fragments.instanceMatrix.needsUpdate=fragments.visible;
   // Return the lost quills along curved paths on the last stroke, then
   // let the outermost layer fly on after the rig itself has dissolved.
   molt.count=0;
   if((t>75.85&&t<80.8)||t>=194.4){
     const scatter=t>=194.4,age=scatter?t-194.4:t-75.85;
     for(let i=0;i<molt.instanceMatrix.count;i++){
       const side=i%2?-1:1;
       const dt=age-.071*i,phase=dt*(scatter?.142:.29);
       const a=band(0,.16,.71,1,phase);
       if(!a)continue;
       const u=sin(PI*phase);
       dummy.position.set((scatter?-5:8)+side*(5.6+3*sin(i)+u*(scatter?13:4)),
         (scatter?8:-40)+1.2*sin(i*3)+u*(4*cos(i)+.46)-phase*(scatter?10:0),
         (scatter?-645:-148)+u*(scatter?14:7)+cos(i));
       dummy.rotation.set(i+phase*2,side*phase*7,i*.83+phase*3.5);
       dummy.scale.setScalar(a*(scatter?.58:.44));dummy.updateMatrix();
       molt.setMatrixAt(molt.count++,dummy.matrix);
     }
   }
   molt.visible=!!molt.count;molt.instanceMatrix.needsUpdate=molt.visible;
   plume.visible=(t>=119.04&&t<138.9)||t>=197;
   if(plume.visible){
     if(t<140){
       const future=route(t+1.18),arc=sin(PI*smooth(119.04,137.4,t));
       const a=band(119.04,119.72,136.8,138.9,t);
       plume.scale.setScalar(.91*a);
       plume.position.set(future[0]+arc*(2.4*sin(t*1.4)+.94*(s.contour-.5)),future[1]-1+2.55*s.contour+.44*s.solo+.002*s.pitch+.28*s.fine,future[2]-4.1);
       plume.rotation.set(.16*cos(t),sin(t*1.6)*.8,-.4+.48*s.contour+.23*sin(2*t));
     }else{
       plume.scale.setScalar(.68);
       plume.position.copy(camera.localToWorld(v(-1.6+3.2*smooth(197,199.3,t),1.2-5.8*smooth(197.9,200.3,t),-12+10*smooth(197,199.9,t))));
       plume.rotation.set(.25,.33*sin(4*t),.8);
     }
   }
   // Contact shadows move on the cloud deck, separate from the player's wings.
   const cameo=band(51.9,53.25,54.3,56.2,t);
   shadow.visible=t>=187||cameo>0;
   young.visible=t>=187;
   shadow.rotation.set(0,-.17,0);
   young.rotation.set(0,.07,0);
   if(cameo){
     shadow.position.set(19-54*smooth(51.9,56.2,t),-61.85,-103);
     shadow.scale.set(2,.014,2);shadow.material.opacity=cameo*.72;
   }else if(young.visible){
     const u=smooth(189.13,198.03,t),rise=smooth(197,201,t);
     const alpha=smooth(187,189.13,t);
     shadow.position.set(-17+4*u,-1.85,-635-28*u-(motion===0?16:0));
     young.position.set(-1-rise*4,-1.8,-628-29*u-5*rise-(motion===0?16:0));
     shadow.material.opacity=.86*(1-smooth(194.4,198.03,t))*alpha;
     young.material.opacity=.87*alpha;
     const span=Math.min(1,aspect*1.4);
     shadow.scale.set(.89*span,.018,1.1);
     young.scale.set((.38+1.13*rise)*span,.017,.56+1.08*rise);
   }
   const flockA=band(86.67,88,94,97.47,t),flockB=band(177.5,180.7,182.4,183.64,t);
   const form=smooth(177.5,180.9,t),release=smooth(180.97,182.86,t);
   const group=flockA?flock:silhouette,count=group.instanceMatrix.count;
   flock.count=0;silhouette.count=0;
   if(flockA||flockB)for(let i=0;i<count;i++){
     const a=i*2.399,u=i/(count-1)*2-1,k=Math.abs(u),sweep=sin(6*t+i);
     const size=flockA?.58+.32*s.back:1.55;
     if(flockA){
       const entry=smooth(87,90,t);
       dummy.position.set(5+11*u+4*cos(t+a)+7*(1-entry),-36-2*(t-88)+4*sin(t+a)+s.back,
          -177-4*(t-87)-10*cos(a)+32*(1-entry));
     }else{
       const span=Math.min(1,aspect*1.24);
       // Three overlapping ranks weave a single hooked-wing silhouette.
       // The central flock forms the neck, the chest and a split tail.
       const centre=i%5===0;
       const rank=i%3,wing=1.2+12.6*k;
       const fx=centre?sin(a)*(.34+Math.max(0,-u)*2.1):Math.sign(u)*wing;
       const fy=centre?u*7.2:1+5*k-2.85*sin(k*PI*1.12)-rank*(1.46-.97*k);
       dummy.position.set(fx*span+(1-form)*27*cos(a)+release*10*(u<0?-1:1),
         14.4+fy+18*(1-form)*sin(a)+.11*sweep+release*8,
         -531-1.7*cos(a)-.7*(t-180));
     }
     dummy.rotation.set(.23*sweep,PI+.2*sin(a),.31*sweep*(.35+.65*motion)+flockB*u*.37);
     dummy.scale.setScalar(size*(flockA+flockB));dummy.updateMatrix();group.setMatrixAt(group.count++,dummy.matrix);
   }
   for(const g of [flock,silhouette]){
     g.visible=!!g.count;g.instanceMatrix.needsUpdate=g.visible;
   }
   return flame.visible?firePos:plume.visible?plume.position:mother.visible?focus:eye.visible?eye.position:rocks.heart.visible?rocks.heart.position:rocks.well.position;
 }
 return update;
}
