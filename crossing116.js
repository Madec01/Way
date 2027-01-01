// The caldera is a travelling frame. All axial distances are sampled from
// the master, including the deceleration into the last vocal phrase.
import * as T from './three.js';
import {smooth,calderaCue} from './caldera100.js';
const {sin,cos,PI}=Math;
const band=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
export function passage(t){
 const {aurora,blast,front}=calderaCue(t);
 const choir=band(t,81,86,111,118);
 const coda=smooth(186,197,t);
 const rift=band(t,25,32,39,45)+band(t,72,76,80,85)+band(t,101,108,130,140)+band(t,154,162,183,191);
 const open=band(t,155,162,171,179);
 return {choir,coda,rift,open,aurora,blast,front};
}
export function trackCurve(score){
 const distances=new Float64Array(4100);
 for(let i=1;i<distances.length;i++){
  const t=(i-.5)/20,s=score(t),p=passage(t);
  const speed=(5.4+5.9*s.pressure+4*s.bass+5.4*s.kick+6*p.rift+7*p.front)*(1-.73*p.coda);
  distances[i]=distances[i-1]+speed/20;
 }
 return t=>{
  const q=Math.min(distances.length-2,Math.max(0,t*20)),i=Math.floor(q);
  return distances[i]+(q-i)*(distances[i+1]-distances[i]);
 };
}
// A single giant straddles the causeway on three musical arrivals.
// The foot plane of the Ohra rig is -8.33, ankles centred at ±1.8.
export const crossings=[32.71,75.85,162.14];
export function soloist(t,travel,move=1){
 const hit=crossings.find(at=>t>=at-8 && t<=at+1);
 if(hit!==undefined&&move>0){
  const k=move===1?1.64:1.2;
  const lift=smooth(hit-8,hit-5.7,t);
  const metres=travel(hit)-travel(t);
  const d=metres>0?52*Math.tanh(metres/52):metres;
  return {x:0,y:-4.41-(1-lift)*34,z:-d,k,yaw:0,gate:true,visible:lift>0&&d> -8,hit};
 }
 const fade=(a,b,c,d)=>band(t,a,b,c,d);
 const dance=fade(81,85,110,114)+fade(168,173,183,187);
 const lead=fade(2,7,20,24)+fade(34,36,39,42)+fade(43,47,54,59)+
   fade(61,64,65,67.8)+fade(116,119,124,128)+fade(129,131,133,136)+
   fade(136,140,151,154)+smooth(189,195,t);
 const lift=Math.max(dance,lead);
 const x=move*1.52*sin(t*.4)*lead;
 return {visible:lift>.002,x,y:-3.93-11*(1-lift),z:-13.6+2.25*lead-5*(1-lift),
  k:.486+.035*dance,yaw:-x*.11,gate:false};
}

// Each numbered slab travels through the same orbit after a time seek.
// At the near end every lane settles on a common plane, with bevel gaps.
export function slab(d,lane,phase,amount,span){
 const side=Math.sign(lane),slot=Math.abs(lane);
 const u=smooth(3.2+slot,21+slot*2.1,d);
 const orbit=amount*u;
 const angle=side*(Math.atan(lane*side*.31)+orbit*(TAU+.36*slot+phase*.47));
 const radius=Math.hypot(4.44,lane*1.38)+orbit*(1.55+.55*slot);
 return {x:radius*sin(angle)*span,y:-radius*cos(angle),spin:angle-side*Math.atan(slot*.31),tilt:orbit*sin(phase+d*.17)*1.8};
}
const shared=`
uniform float clock,travel,heat,span,power;
uniform vec4 band,voice,act;
uniform sampler2D rock,melt;
varying vec3 P;varying vec3 block;
varying vec3 N;
varying vec2 V;
vec3 fire(float f){
 return vec3(1.,.112,.009)*f+vec3(.38,.57,.15)*pow(max(0.,f),3.);
}
vec3 glass(float f){
 return mix(vec3(.21,.068,.67),vec3(.032,.59,.78),.5+.5*cos(f+band.w*2.7));
}
`;
const vertex=shared+`
void main(){
 vec4 v=vec4(position,1.);
 block=position;N=normal;
 #ifdef USE_INSTANCING
 v=instanceMatrix*v;
 N=mat3(instanceMatrix)*normal;
 #endif
 V=uv;P=v.xyz;
 gl_Position=projectionMatrix*modelViewMatrix*v;
}`;
const sky=`
 vec3 d=normalize(P);
 vec2 p=d.xy;
 float a=atan(p.y-.19,p.x+.00001),r=length(p-vec2(0.,.19));
 float fold=cos(a*8.+.72*sin(9.*r-clock*.55));
 vec2 uv=vec2(r*1.35-clock*.026,fold*.21+.063*sin(r*22.-clock*.6));
 float cloud=texture2D(rock,uv).r+texture2D(rock,uv*2.35).g*.44;
 float corona=pow(.5+.5*cos(24.*r+2.6*fold+cloud*4.-clock*1.5),4.);
 vec3 sky=mix(vec3(.009,.005,.046),vec3(.26,.021,.044),exp(-3.2*r));
 sky+=glass(fold+4.*r)*(.14+act.x*.7)*(.07+cloud*.45+corona*.54);
 sky+=fire(.4+act.z*.69+band.x*.12)*exp(-4.3*r);
 c=sky;
`;
const river=`
 vec2 p=vec2(P.x,P.z-travel);
 vec2 uv=p*vec2(.13,.067);
 float crack=texture2D(melt,uv).r;
 float grain=texture2D(rock,uv*1.32).r;
 float x=abs(p.x+.09*sin(p.y*4.)+.24*grain);
 float stream=exp(-abs(x-span*4.)*2.);
 float vein=pow(crack,4.);
 float ring=abs(fract(.067*p.y+.027*x)-.5);
 float track=exp(-140.*ring)*smoothstep(1.,4.,x);
 c=vec3(.019,.01,.038)*(.48+grain);
 c+=heat*fire(.66*vein+stream*.89+.12*grain);
 c+=glass(p.y*.3)*(.12+.62*act.x)*(.32*grain+track);
 float lattice=abs(fract(.17*x+.09*sin(p.y*.88))-.5);
 c+=vec3(.1,.45,.83)*exp(-lattice*42.)*act.x*grain;
 float shine=pow(max(0.,1.-abs(P.x)*.09),9.)*(.06+.35*grain);
 c+=fire(.27+act.z)*shine;
`;
const basalt=`
 vec3 n=normalize(N);
 vec2 uv=vec2((P.z-travel)*.17+P.x*.1,P.y*.14);
 float stone=texture2D(rock,uv).r;
 float fissure=texture2D(melt,uv*.55).r;
 float seam=pow(1.-abs(dot(n,normalize(P))),3.);
 float facing=max(0.,dot(n,normalize(vec3(-sign(P.x),.25,-.44))));
 float red=exp(-.26*max(0.,P.y+4.));
 float v=pow(fissure,7.)*(.14+.72*red+band.x*.36);
 c=vec3(.022,.026,.067)*(.12+stone)*(facing+.22);
 c+=fire(v+red*.12)*heat;
 c+=glass(P.y*.39+.2*P.z)*(.09+.45*act.x)*(.24*stone+seam*.43);
 float ledge=exp(-92.*abs(fract(V.x*6.)-.5));
 c+=glass(P.y*.4)*ledge*(.18+act.x*.67)*(.6+band.w);
 c*=mix(vec3(.48,.65,.92),vec3(.87,.86,1.),red);
 c+=vec3(.54,.18,.084)*pow(max(0.,n.y),5.)*(.12+stone*.55);
`;
const ribs=`
 vec3 n=normalize(N);
 float f=pow(1.-abs(dot(n,normalize(P))),2.);
 float u=V.x*6.283;
 float crest=pow(.5+.5*cos(12.*u-clock*2.),9.);
 float enamel=pow(.5+.5*cos(6.283*V.y*4.),6.);
 float pulse=pow(.5+.5*cos(P.z*.29+clock*3.+4.*u),10.);
 vec3 edge=mix(fire(.82),glass(u*3.),.14+.76*act.x);
 c=vec3(.024,.012,.042)+edge*(.11*f+.06*enamel+.076*crest);
 c+=edge*(.5+.77*pulse+.43*band.z)*pow(.5+.5*cos(6.283*V.y*3.),16.);
 c+=vec3(.4,.13,.025)*pow(.5+.5*cos(60.*u),10.);
 c+=vec3(.62,.42,.18)*f*(.22+.35*voice.x);
`;
const jewel=`
 vec3 n=normalize(N);
 float f=pow(1.-abs(dot(n,normalize(P))),2.);
 float glint=pow(.5+.5*sin(n.x*8.+n.z*4.+clock*.88+band.w*2.),6.);
 c=glass(P.y*.36+P.x*.1)*(.18+.6*f+.41*glint)*(.48+.86*act.x);
 c+=fire(.24+.43*glint)*(.59+voice.z);
`;
const plates=`
 float x=abs(block.x),z=abs(block.z);
 float edge=max(max(x,z),.5*(x+z)+.065);
 vec2 p=vec2(P.x,P.z-travel);
 float grain=texture2D(rock,p*.19).r;
 float fissure=texture2D(melt,p*.22).r;
 float line=smoothstep(.90,.99,edge);
 float stripe=exp(-92.*abs(edge-.78));
 float shine=pow(max(0.,dot(normalize(N),normalize(vec3(.4,.6,-.36)))),9.);
 float wave=pow(.5+.5*cos(P.z*.76+clock*5.+abs(P.x)*.21),5.);
 vec3 flux=mix(fire(.82),glass(P.z*.23+clock*.8),act.x*.82);
 c=vec3(.014,.007,.036)+grain*vec3(.041,.032,.066);
 c+=flux*(line*(.16+.42*wave)+stripe*(.12+band.x*.29)+shine*.56);
 c+=heat*fire(pow(fissure,6.)*.52)*(.5+band.z);
 c+=glass(P.z*.32)*(.05+.22*act.x)*grain;
`;
const platform=`

 float grain=texture2D(rock,P.xz*.19).r;
 c=vec3(.045,.022,.065)*(grain+.67);
 c+=fire(.59)*pow(.5+.5*cos(V.y*23.),14.)*(.5+.7*band.x);
 c+=glass(P.x*.42)*.16*grain;
`;
const curtain=`
 vec2 q=V;
 float u=q.x-.5;
 float wave=sin(q.y*13.+clock*3.+P.z)*.09*q.y;
 vec2 p=vec2(u+wave,q.y-clock*.82);
 float a=texture2D(rock,p*vec2(1.3,.61)).r;
 float b=texture2D(melt,vec2(p.x*1.3,p.y*.53+clock*.1)).r;
 float tongues=texture2D(flames,vec2(q.x+wave,q.y*.76+.09*a)).r;
 float v=(.38+.45*tongues+.19*a+.22*b-.78*abs(u+wave)-q.y*.77);
 alpha=smoothstep(.0,.13,q.y)*smoothstep(.04,.37,v)*(1.-smoothstep(.31,.5,abs(u)))*(1.-smoothstep(.62,1.,q.y));
 float fringe=sin(14.*v+q.y*5.+clock*2.+P.z*.29+band.w*3.);
 vec3 aurora=.5+.5*cos(vec3(.4,2.1,4.2)+fringe*1.65+q.y*5.+clock*.84);
 vec3 spectrum=mix(aurora*aurora,vec3(.56,.07,1.),smoothstep(.42,.93,v));
 float dream=clamp(.32+.85*act.x+.24*voice.z+.18*band.w,0.,1.);
 c=mix(fire(max(0.,v*1.75)),spectrum*max(0.,v*2.),dream)*(.6+.7*power);
 c+=vec3(.04,.31,.76)*pow(.5+.5*fringe,7.)*dream;
`;
const fragment=code=>shared+`
 uniform sampler2D flames;
 void main(){
 vec3 c;float alpha=1.;
 ${code}
 float farFog=smoothstep(29.,75.,-P.z);
 ${code===sky?'': 'c=mix(c,vec3(.064,.023,.104)+vec3(.11,.028,.012)*act.z,farFog*.86);'}
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
 }`;
const hash=i=>{const h=sin(i*435.37+3.1)*113.83;return h-Math.floor(h)};
const v=(x,y,z)=>new T.Vector3(x,y,z);
const TAU=2*PI;
export async function crossing(scene,score,actors,lite){
 const distance=trackCurve(score);
 const u={};
 for(const k of ['clock','travel','heat','span','power'])u[k]={value:0};
 for(const k of ['band','voice','act'])u[k]={value:new T.Vector4()};
 await Promise.all(['basalt','melt','embers'].map(async(name,i)=>{
  const tex=await new T.TextureLoader().loadAsync('tracks/myboy/'+name+'.webp');
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  u[['rock','melt','flames'][i]]={value:tex};
 }));
 const add=(geo,code,n)=>{
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment(code),
   side:T.DoubleSide,transparent:code===curtain,depthWrite:code!==curtain,forceSinglePass:true,
   blending:code===curtain?T.AdditiveBlending:T.NormalBlending});
  const m=n?new T.InstancedMesh(geo,mat,n):new T.Mesh(geo,mat);
  m.frustumCulled=false;scene.add(m);return m;
 };
 const dome=add(new T.SphereGeometry(114,36,22),sky);dome.renderOrder=-5;
 add(new T.PlaneGeometry(90,86).rotateX(-PI/2).translate(0,-4.85,-38),river);
 const count=lite?28:40,stations=9;
 const columns=add(new T.CylinderGeometry(.76,1,1,6,1).translate(0,.5,0),basalt,count*6);
 const crystals=add(new T.OctahedronGeometry(1),jewel,stations*(lite?12:24));
 const fireJets=add(new T.PlaneGeometry(1,1).translate(0,.5,0),curtain,stations*4);
 const arcs=[];
 for(let i=0;i<2;i++){
  const path=[];
  for(let j=0;j<120;j++){
   const a=j*TAU/120,r=7.6+.88*cos(a*6)+(i?.37:-.37);
   path.push(v(cos(a)*r,sin(a)*r,1.12*sin(6*a+i*PI)));
  }
  arcs.push(add(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),lite?84:144,i?.15:.37,lite?6:9,true),ribs,stations));
 }
 // Clipped corners avoid sharp silhouettes when seen edge-on.
 const tile=new T.BoxGeometry(2,2,2,5,1,5);
 const pos=tile.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  if(Math.abs(x*z)>.99){pos.setX(i,x*.87);pos.setZ(i,z*.87)}
 }
 const road=add(tile,plates,6*32);
 const stages=add(new T.CylinderGeometry(3.12,1.8,5,12).translate(0,-2.61,0),platform,3);
 const dummy=new T.Object3D();
 function place(m,x,y,z,w,h,d,a=0,b=0,c=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(a,b,c);
  dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);
 }
 const meshes=[road,columns,crystals,fireJets,...arcs,stages];
 const ash=new T.BufferGeometry(),dust=[];
 for(let i=0;i<(lite?210:520);i++)dust.push(hash(i+7)*28-14,hash(i+76)*14-6,-hash(i+606)*50);
 ash.setAttribute('position',new T.Float32BufferAttribute(dust,3));
 const motes=new T.Points(ash,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float travel,clock;uniform vec4 band;varying float fade;void main(){
 vec3 p=position;p.z=mod(p.z+travel,50.)-50.;
 p.y=mod(p.y+clock*1.15,14.)-5.;
 p.x+=sin(clock+position.y);
 fade=smoothstep(0.,6.,-p.z)*smoothstep(1.,5.,abs(p.x));
 gl_PointSize=clamp(23./max(.7,-p.z),1.,6.)*(1.+band.x*.4);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(1.,.46,.13,fade*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`}));
 motes.frustumCulled=false;scene.add(motes);
 return (t,s,mode,aspect,gain)=>{
  const move=mode==='off'?0:mode==='soft'?.45:1;
  const p=passage(t),z=distance(t)*move,clock=t*move;
  const star=soloist(t,distance,move);
  // Reserve the entire line of sight as the giant rises. In portrait the
  // canyon narrows, but her skeleton keeps its original proportions.
  const approach=star.gate?smooth(star.hit-8,star.hit-6.2,t)*(1-smooth(star.hit-1.6,star.hit,t)):0;
  const span=Math.min(1,Math.max(.49,aspect*1.12));
  u.span.value=span;u.clock.value=clock;u.travel.value=z;
  u.power.value=s.fire?gain:0;u.heat.value=s.fire?(.59+.44*s.bass+.33*s.pressure)*gain:0;
  u.band.value.set(s.kick,s.bass,s.fine,s.contour);
  u.voice.value.set(s.lead,s.back,s.synth,s.keys);
  u.act.value.set(p.aurora,p.front,p.blast,p.open);
  for(const m of meshes)m.count=0;
  const bend=d=>move*(1-p.open)*(.043*d)*(sin((z+d)*.074)+.32*sin((z+d)*.13));
  const energy=move*(.27+.73*Math.max(p.rift,p.choir,p.aurora,.32*s.synth));
  for(let j=0;j<32;j++){
   const id=Math.floor(z/2.1)+j,d=id*2.1-z;
   const scale=1-smooth(44,63,d);
   const ahead=d+star.z;
   const seated=smooth(-15,-4,star.y)*(1-smooth(0,7,star.z));
   const clear=1-Math.max(approach*(1-smooth(0,10,ahead)),
      seated*(1-smooth(3,10,Math.abs(ahead))));
   for(let l=0;l<6;l++){
    const lane=l-2.5;
    const a=slab(d,lane,sin(id*.37),clear*energy*(1-.88*p.open),span);
    place(road,a.x,a.y,-d,.667*span*scale,.18*scale,1.016*scale,a.tilt,.33*a.tilt,a.spin);
   }
  }
  // Absolute station numbers keep each outcrop stable through buffer recycling.
  const step=80/count;
  for(let j=0;j<count;j++){
   const i=Math.floor(z/step)+j,d=i*step-z;
   const far=1-smooth(54,73,d);
   if(!far)continue;
   for(const side of [-1,1]){
    for(let k=0;k<3;k++){
     const a=hash(i+side*22+k*106),b=hash(i+side*91+k*24);
     const vista=band(t,36,43,59,68)+band(t,80,86,95,101)+band(t,133,141,151,156);
     const h=(4+12*b+4*k)*(1-.65*p.open-.68*vista)*far;
     const x=side*(7.7+approach*3+a*2+k*3.1+p.open*5+vista*2)+bend(d);
     place(columns,x*span,-5.6,-d-k*.71,(1.58+.67*a)*span,h,step*.98,.06*b,a,.24*side*(a-.42));
    }
   }
  }
  for(let j=0;j<stations;j++){
   const i=Math.floor(z/9)+j,d=9*i-z,scale=1-smooth(49,67,d);
   if(!scale)continue;
   const x=bend(d)*span;
   const roll=move*(.25*sin(i*.92+clock*.38)+p.aurora*.48*sin(i*.88+clock*.72));
   const clear=Math.max(approach*(1-smooth(0,10,d+star.z)),
     smooth(-15,-4,star.y)*(1-smooth(1.,9.,Math.abs(d+star.z))));
   const shell=(i%3===0?1:p.rift)*(1-p.open);
   const spread=1+clear*(.74+1.65*approach)+(1-shell)*3.2+(1-scale)*4+.047*s.kick;
   if(shell>.001){
    for(const a of arcs)place(a,x,.45,-d,span*spread,spread,shell,0,0,roll);
   }
   const spokes=lite?12:24;
   for(let l=0;l<spokes;l++){
    const a=TAU*l/spokes+roll,r=7.5+1.08*cos(6*(a-roll));
    const h=(1.03+1.48*hash(i*41+l)+.81*s.fine+.63*s.contour)*scale;
    const facet=(1-clear)*(.35+.65*p.rift)*(1-p.open*.98)*smooth(-.72,-.44,sin(a));
    place(crystals,x+span*r*cos(a),.45+r*sin(a),-d,.58*span*facet,h*facet,.82*facet,0,a*.33,a-PI*.5+.34*sin(i*.91+clock*.83));
   }
   if(s.fire)for(const side of [-1,1]){
    const tall=(2+4*hash(i+side)+s.kick*3+p.rift*5+15*p.coda)*scale*(1-.55*band(t,134,141,150,155));
    place(fireJets,x+side*span*(6.32+clear*2.),-4.9,-d,3.7*span,tall,1);
    place(fireJets,x+side*span*(7.12+clear*2.),-4.9,-d-2.8,5*span,tall*.78,1);
   }
  }
  const actor=actors[0];
  if(actor){
   actor.visible=star.visible;
   if(star.visible){
    const {x,y,z:depth,k,yaw,gate}=star;
    actor.position.set(x,y+8.33*k,depth);
    actor.scale.setScalar(k);actor.rotation.y=yaw;
    if(!gate)place(stages,x,y,depth,k*1.25,1,k*1.25);
   }
  }
  for(const m of meshes){m.visible=m.count>0;m.instanceMatrix.needsUpdate=m.visible}
 };
}
