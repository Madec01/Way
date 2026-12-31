import * as T from './three.js';
import {createRobot} from './robot110.js';
import {conduction,ease,windowAt as win} from './cue110.js';
const {PI,sin,cos}=Math, path='tracks/roboticdancebattle/';
const V=(...a)=>new T.Vector3(...a);
export async function stage(canvas,lite,neutral=false){
 const web=new T.WebGLRenderer({canvas,antialias:!lite,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.045,100);
 const json=file=>fetch(path+file+'.json').then(r=>r.json());
 const [source,{beats},hero,big,chief]=await Promise.all([json('sync'),json('voyage.rift'),...[0,1,2].map(i=>createRobot(i,lite))]);
 const score=conduction(source,beats);
 scene.background=new T.Color(0x152436);
 scene.fog=new T.FogExp2(0x254058,.034);
 const key=new T.DirectionalLight(0xffeed9,3.05),edge=new T.DirectionalLight(0x71ddff,3);
 key.position.set(3,6,5);edge.position.set(-5,3,-4);
 const fill=new T.HemisphereLight(0xe5f2ff,0xa69bba,1.42);
 scene.add(key,edge,fill);
 const floor=new T.Mesh(new T.PlaneGeometry(25,25),new T.MeshStandardMaterial({color:0x465468}));
 floor.rotation.x=-PI/2;floor.visible=neutral;scene.add(floor);
 scene.add(hero.group);
 const setup=neutral?null:await machinery(scene,lite,source,[hero,big,chief],web);
 function draw(t,aspect,mode,turn=0,glow=1){
  const s=score(t);
  s.motion=mode==='off'?0:mode==='soft'?.32:1;
  s.glow=glow;
  camera.aspect=aspect;
  hero.pose(t,s);
  if(neutral){camera.position.set(.9,1.2,3.2);camera.lookAt(0,1,0)}
  else setup(t,s,camera,turn);
  camera.updateProjectionMatrix();web.render(scene,camera);
  return s;
 }
 return {web,scene,camera,hero,big,chief,draw,score};
}
import {createHall} from './hall110.js';
async function machinery(scene,lite,source,cast,web){
 const [hero,big,chief]=cast,hall=await createHall(scene,lite);
 const metal=new T.MeshStandardMaterial({color:0x34445d,metalness:.48,roughness:.46});
 const nickel=new T.MeshStandardMaterial({color:0x8897ab,metalness:.45,roughness:.22});
 const dark=new T.MeshPhongMaterial({color:0x111926});
 const lit=color=>new T.MeshBasicMaterial({color}),orange=lit(0xff9a32),blue=lit(0x75edff);
 const add=(g,geo,mat,x=0,y=0,z=0)=>{const a=new T.Mesh(geo,mat);g.add(a);a.position.set(x,y,z);return a};
 const box=(g,mat,x,y,z,w,h,d)=>add(g,new T.BoxGeometry(w,h,d),mat,x,y,z);
 const ring=(g,mat,r,tube,x,y,z)=>add(g,new T.TorusGeometry(r,tube,6,48),mat,x,y,z);
 const group=p=>{const a=new T.Group();p.add(a);return a};
 const pads=cast.map(({group:actor},i)=>{
   const g=group(scene);g.add(actor);
   add(g,new T.CylinderGeometry(1, .83,.27,32),metal,0,-.14);
   add(g,new T.CylinderGeometry(.8, .75,.4,20),dark,0,-.39);
   for(const [r,m] of [[.98,nickel],[.87,i===1?blue:orange],[.67,nickel]])ring(g,m,r,.012,0,.001,0).rotation.x=PI/2;
   const shade=add(g,new T.CircleGeometry(.39,24),new T.MeshBasicMaterial({color:0x030916,transparent:true,opacity:.5}),0,.01);
   shade.rotation.x=-PI/2;
   const parts=g.children.slice(1);
   return (x,y,z,roll,yaw,r)=>{
    g.position.set(x,y,z);g.rotation.z=roll;actor.rotation.y=yaw;
    for(const o of parts)o.scale.set(r,o.geometry.type==='TorusGeometry'?r:1,o.geometry.type==='TorusGeometry'?1:r);
    shade.scale.set(.95,.68,1);
   };
 });
 const desk=group(hero.group.parent);
 box(desk,metal,0,.86,.54,1.58,.1,.43);
 box(desk,nickel,0,.91,.54,1.59,.025,.44);
 for(const side of [-1,1])box(desk,dark,side*.6,.43,.54,.11,.86,.26);
 box(desk,orange,0,.84,.764,1.2,.018,.02);
 const clamp=ring(hero.group.parent,nickel,.145,.041,0,0,0);
 const tether=add(hero.group.parent,new T.CylinderGeometry(.032,.032,1,8),dark);
 const washer=ring(scene,new T.MeshPhongMaterial({color:0xffae46,emissive:0x924408}),.14,.047,0,0,0);
 washer.name='Rondelle';
 ring(washer,nickel,.108,.011,0,0,.03);
 const rim=ring(washer,orange,.15,.009,0,0,.05);
 const shutter=group(big.group.parent);
 box(shutter,metal,0,1.37,1.39,2.1,2.96,.14);
 for(let j=0;j<9;j++)box(shutter,j===5?blue:nickel,0,.2+j*.31,1.47,2,.034,.035);
 const ball=add(scene,new T.IcosahedronGeometry(.54,2),new T.MeshPhongMaterial({flatShading:true,color:0xffdcb4,specular:0xffffff,shininess:5}));
 const spot=new T.PointLight(0xff5734,0,4);scene.add(spot);
 // Service carriages run below the moving decks. Sliding columns terminate
 // on a common magnetic guide rather than hanging in midair.
 pads.forEach((_,i)=>{
   const parent=cast[i].group.parent;
   const strut=group(parent);
   add(strut,new T.CylinderGeometry(.19,.28,4.7,10),nickel,0,-2.8);
   for(const y of [-.59,-1.23,-1.32,-2.41,-4.95])add(strut,new T.CylinderGeometry(.34,.34,.075,12),y===-1.23?orange:dark,0,y);
   box(strut,metal,0,-5,0,.98,.46,2.1);
   box(strut,blue,0,-4.95,1.055,.66,.037,.03);

 });
 const lamp=group(hero.group.parent);
 const horn=add(lamp,new T.CylinderGeometry(.34,.17,.48,16),nickel);
 horn.rotation.x=PI/2;
 ring(lamp,dark,.31,.05,0,0,.23);
 add(lamp,new T.CircleGeometry(.29,24),dark,0,0,.245);
 ring(lamp,orange,.15,.014,0,0,.26);
 box(lamp,metal,0,1.6,0,.12,3,.12);
 const mirror=group(hero.group.parent);
 box(mirror,nickel,0,0,0,.91,1.58,.074);
 const reflection=new T.WebGLRenderTarget(128,224);
 const reflectCam=new T.OrthographicCamera(-.73,.73,1.24,-1.24,.1,10);
 reflectCam.layers.set(3);
 hero.group.traverse(o=>o.layers.enable(3));
 const polished=add(mirror,new T.PlaneGeometry(.85,1.51),new T.MeshBasicMaterial({map:reflection.texture,color:0x9facbb}),0,0,.039);
 polished.scale.x=-1;
 box(mirror,blue,.11,0,.041,.018,1.45,.01).rotation.z=-.27;
 const sideLight=new T.PointLight(0xff9543,5,6);
 scene.add(sideLight);
 const backdrop=add(scene,new T.PlaneGeometry(34,34),new T.ShaderMaterial({
  uniforms:{tint:{value:V(.06,.17,.4)}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform vec3 tint;void main(){float r=distance(v,vec2(.5));gl_FragColor=vec4((.06+1.65*exp(-r*13.))*tint,1.);}'
 }));
 const beams=group(scene);
 const shaft=new T.CylinderGeometry(.55,.02,6.5,8,1,true);
 const shafts=[0x39cfff,0xff3d88,0xffbe55].map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.09,depthWrite:false,blending:T.AdditiveBlending}));
 for(let i=0;i<12;i++){
   const rot=group(beams);rot.rotation.z=i*PI/6;
   add(rot,shaft,shafts[i%3],0,3.25);
 }
 const ranks=await chorus(scene,source,lite);
 const at=(actor,side)=>actor.group.localToWorld(actor.hand(side));
 return (t,s,cam,turn)=>{
  const m=s.motion,z=-3*t*m;
  const club=ease(t,139.56,156.492);
  const energy=win(t,42,45,65,68)+win(t,109,112,137,140)+club;
  scene.fog.color.setRGB(.026+.14*club,.066-.023*club,.115+.083*club);
  backdrop.position.set(0,1.3,z-50);
  backdrop.material.uniforms.tint.value.set(.08+.52*club,.26-.16*club,.41+.04*energy);

  hall.update(t,s,z);
  const duo=ease(t,63,69),battle=win(t,122,126,137,139),end=ease(t,181,185);
  const a=win(t,74.73,78,81.36,85.35)*m*PI/2;
  const flip=win(t,111.928,120,123,126)*PI*m;
  const width=cam.aspect<1?cam.aspect:1;
  const gap=(1.14+.68*battle-.13*end)*duo;
  const away=win(t,98,105,109.62,111.7);
  const approach=win(t,0,6,29,33)*m;
  const close=win(t,69,72,74,75);
  const dist=m===0?5.8/Math.pow(width,.83):(3.76-.83*approach+.9*duo+.97*battle+.32*sin(t*.71)*m+away*6+.68*win(t,150,156,179,183)-1.37*end+1.26*win(t,74.9,77.4,82.5,85.6))/Math.pow(width,.83);
  const rail=z-dist;
  sideLight.position.set(-1.6,2.3,rail+1.22);
  sideLight.intensity=s.glow*(.35+ease(t,2.1,3.4)*(2.1+1.7*s.kick+1.24*energy));
  sideLight.color.setRGB(1,.32-.26*club,.085+.22*club);
  const alert=win(t,11,13.45,15.17,17);
  lamp.visible=t<30;
  lamp.position.set(1.11,2.61-.76*alert,-.08);
  lamp.rotation.y=-.36-1.49*alert;
  mirror.visible=t>25&&t<31;
  mirror.position.set(.9,3.7-2.45*win(t,25,27.75,28.86,31),.35);
  mirror.rotation.y=-.71;
  const lead=.88*(1-duo)*sin(.42*t)*m*width;
  const lift=1.24*(1-cos(a)), bank=1.22*sin(a);
  const stageY=1.28*(1-cos(flip));
  const take=win(t,126.45,127,129.87,130.3),answer=win(t,130,130.59,136.9,137.6);
  const l=-gap-bank+lead,r=gap+bank;
  pads[0](l*cos(flip),stageY+lift+l*sin(flip),rail-1.42*answer,-a+flip,.36*duo-.17*lead+.4*close,1+.59*take);
  if(mirror.visible){
   reflectCam.position.set(l+.9,1.16,rail+2.35);
   reflectCam.lookAt(l,1,rail);
   scene.children.forEach(o=>{if(o.isLight)o.layers.enable(3)});
   web.setRenderTarget(reflection);
   web.render(scene,reflectCam);
   web.setRenderTarget(null);
  }

  big.group.parent.visible=t>=65;
  if(t>=65){
   big.pose(t,s);
   pads[1](r*cos(flip),stageY+lift+r*sin(flip),rail-1.6*take-4*(1-ease(t,65,69)),a+flip,-.39-.45*close,1+.59*answer);
   shutter.position.y=3.4*ease(t,67.98,69);
   shutter.visible=t<69;
  }
  const recall=win(t,169,171,174,177);
  chief.group.parent.visible=t>=140&&t<185;
  if(chief.group.parent.visible){
   chief.pose(t,s);
   pads[2](0,1.46*(1-recall),rail-3.1+2.82*recall-8*(1-ease(t,140,148))-6*end,0,.15,1);
  }
  desk.visible=t<45.15;desk.position.y=-1.52*ease(t,30.08,44.96);
  clamp.visible=t<45.6;
  clamp.position.copy(hero.hand(-1).applyQuaternion(hero.group.quaternion));clamp.rotation.y=PI/2;
  clamp.position.y+=5*ease(t,44.968,45.6);
  tether.visible=t<45.6;
  const release=ease(t,44.968,45.6);
  tether.position.set(0,3.8+3*release,-.33);tether.scale.y=5.5;
  washer.visible=t>=21.6&&(t<25||t>=67.98);
  if(washer.visible){
   const roll=ease(t,21.6,25),pick=ease(t,73.94,74.075),give=ease(t,185.36,185.55);
   washer.position.set(l-.65+roll*2.08+duo*.19,.16+.94*(1-roll),rail+.5);
   // Both targets coincide throughout the exchange. No free flight.
   const show=win(t,184.16,184.92,186.09,186.72);
   if(pick>0)washer.position.lerp(at(big,-1).add(V(-.2*show,0,.1*(1-show))),pick);
   if(give>0)washer.position.lerp(at(hero,1).add(V(.2*show,0,.1*(1-show))),give);
   rim.scale.setScalar(1+.12*win(t,185.45,185.55,185.66,186));
   washer.rotation.set(.36*pick,.41,roll*18+pick*3+give*2);
  }
  const open=ease(t,171.319,173.24);
  beams.position.set(0,3.41,rail-2.2);beams.visible=t>=156.492;
  beams.rotation.z=(t-156.492)*.45*m;
  for(const mat of shafts)mat.opacity=s.glow*(.024+.05*open+.028*s.synth);
  ball.visible=t>=148;ball.rotation.y=s.beat*.4;
  ball.scale.setScalar(.29+.94*open);ball.position.set(0,3.39+.24*open+3*(1-ease(t,148,150)),rail-2);
  spot.position.copy(ball.position);spot.intensity=ball.visible?s.glow*(open?6+4*s.kick:1.6):0;
  ranks(t,s,rail);
  const focus=lead*.79+.45*(answer-take)-.6*ease(t,186,187.25);
  cam.position.set(.35*sin(t*.57)*m,1.55+.24*sin(.5*t)*m,z);
  cam.fov=52+m*(9*away+4*battle);
  cam.lookAt(focus*m,.91+.08*duo*m,rail);cam.rotateZ(turn);
 };
}

// Occupied bays follow the two friends on a helical rail. Every extra has
// one platform and a rigid chain of limbs. Share geometry across all ranks.
async function chorus(scene,source,lite){
 const {joinPlan}=source.staging;
 const bays=[];
 let previous=2;
 for(const {tMs,joined} of joinPlan){
  if(joined<=2)continue;
  for(let n=previous;n<joined;n++){
   if(n===160)continue; // the inspector owns a hero rig
   const j=n-2, tier=Math.floor(j/16);
   const angle=j<6?[.91,-.91,2.1,-2.1,2.72,-2.72][j]:((j*7)%16)*PI/8+tier*.35;
   bays.push({start:tMs/1000,n,tier,angle,delay:(n-previous)*.037});
  }
  previous=joined;
 }
 const tmp=new T.Object3D(),root=new T.Object3D();
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshPhongMaterial(),bays.length*18);
 batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch);
 const colors=[0xc0ced9,0x354361,0x101d30,0xffaf54,0x51f9ff,0xfb6495,0xe9a46e,0xfff6d5].map(v=>new T.Color(v));
 // At this distance the thickness of a finger projects below one pixel.
 // Keep the full set of articulated pivots, draw front faces in one batch.
 const far=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),bays.length*18);
 far.frustumCulled=false;far.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(far);
 let layer;
 function part(c,x,y,z,w,h,d,r=0){
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.z=r;tmp.updateMatrix();
  layer.setMatrixAt(layer.count,tmp.matrix.premultiply(root.matrix));
  layer.setColorAt(layer.count++,colors[c]);
 }
 return (t,s,rail)=>{
  const freeze=win(t,100.96,101.24,109.64,110.12)+win(t,137.25,137.493,139.56,139.81)+win(t,170.59,170.86,172.01,172.5);
  const dance=(1-freeze)*(1-ease(t,183.36,183.7));
  const spin=s.motion*PI*(ease(t,111.928,126.86)+.5*ease(t,141.66,152.815)-ease(t,156.492,170.86));
  const reveal=ease(t,152.815,156.492);
   // Echo Étincelle’s two taps, shoulder lock and delayed shoe slide.
   const phrase=win(t,156.492,156.72,163.63,163.9)+win(t,172.5,172.74,174.98,175.2)+win(t,178.7,178.93,183.48,183.7);
   const cycle=((s.beat-.21)%4+4)%4;
   const hit=(centre,span)=>phrase*(1-ease(Math.abs(cycle-centre),0,span));
   const finger=hit(0,.38)+hit(.58,.32),shoulder=hit(1.6,.48),slide=hit(2.95,.9);
  batch.count=far.count=0;
  for(const {start,tier,angle,delay,n:id} of bays){
   if(t<start-3)break;
   layer=tier>=(lite?2:6)?far:batch;
   const near=id<8;
   const waking=ease(t,start-.24,start+.26);
   const active=ease(t,start+delay,start+delay+.43)*dance;
   const a=angle+spin+tier*.14*reveal,rad=(near?3.5:5.4)-tier*.09;
   const wave=(s.beat-(t<156||t>163.9?delay*1.6+tier*.26:0))*PI;
   const step=sin(wave)*active*(1-phrase),jolt=Math.max(0,sin(wave*2))*active;
   const scale=near?.92:.78;
   // The first pairs overtake the gondola on the spiral to the outside ring.
   const pass=near?win(t,141.66,148.8,150.5,156.492)*s.motion:0;
   root.scale.setScalar(scale);
   root.position.set(sin(a)*(rad+pass),1.3-cos(a)*(rad+pass),rail+pass*14-(near?3.1:5+tier*1.73)-9*(1-ease(t,start-3,start))+.4*sin(a*2));
   root.rotation.z=a;root.updateMatrix();
   const shell=id%3===0?6:0,light=3+id%3;
   const distant=layer===far;
   if(!distant)part(1,0,-.12,0,1.79,.24,1.33);
   part(light,0,-.1,.69,1.54,.034,.02);
   if(waking<1)part(1,0,1+2.35*waking,.53,1.51,2.09,.12);
   if(!waking)continue;
   const hip=.77+.072*jolt,lean=.16*step-.1*slide;
   part(shell,lean,hip+.2,0,.53,.52,.33,-lean);
   if(!distant)part(2,lean,hip+.2,.19,.31,.25,.07);
   part(light,lean,hip+.2,.24,.14,.12,.02);
   part(shell,lean*1.5,hip+.73-.19*(1-waking),0,.64,.47,.45,-lean);
   if(!distant)part(2,lean*1.5,hip+.73,.19,.58,.32,.13,-lean);
   part(t>185&&sin(id*.2+8*t)>.67?2:light,lean*1.5,hip+.73,.27,.39,.082,.02,-lean);
   for(const side of [-1,1]){
    const kick=Math.max(0,side*step),x=side*.19+.16*step+(side>0?.23*slide:0);
    part(1,x,hip*.5+kick*.1,0,.19,hip-kick*.2,.2,-.18*step);
    if(!distant)part(shell,x+.06*step,.1+kick*.2,.06,.24,.18,.38);
    const v=side*step*(id%2&&t>163.9?-1:1)+(side>0?.52*shoulder:0);
    part(shell,lean+side*.4,hip+.21+v*.17,0,.18,.48,.21,side*(.4+v));
    part(light,lean+side*(.51+.1*v),hip+.22+v*.44+(side>0?.19*phrase+.1*finger:0),.13,.2,.29,.26,side*v);
    if(side>0&&phrase>0)part(7,lean+.51+.1*v,hip+.37+v*.44+.19*phrase+.12*finger,.17,.07,.26*phrase,.07);
   }
  }
  for(const mesh of [batch,far]){
   mesh.visible=mesh.count>0;
   if(mesh.visible){
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     attr.clearUpdateRanges();
     attr.addUpdateRange(0,mesh.count*attr.itemSize);
     attr.needsUpdate=true;
    }
   }
  }
 };
}
export async function backdrop(lite){
 const canvas=document.getElementById('factoryScene');
 const {web,draw}=await stage(canvas,lite);
 let last=-Infinity;
 return (ctx,w,h,t,mode,limited,monitor,turn)=>{
  // Lower only the background resolution when the stands fill up.
  const budget=lite||limited?(t>=139.56?135000:190000):510000;
  const scale=Math.min(1.45,Math.sqrt(budget/(w*h)));
  const W=Math.round(w*scale),H=Math.round(h*scale);
  ctx.clearRect(0,0,w,h);
  if(canvas.width!==W||canvas.height!==H)web.setSize(W,H,false);
  else if(!monitor&&t>=last&&t-last<(limited||lite?.031:.015))return;
  last=t;
  draw(Math.max(0,Math.min(188.8,t)),w/h,mode,turn,Number(localStorage.riftGlow100||85)/85);
  if(monitor)ctx.drawImage(canvas,0,0,w,h);
 };
}
