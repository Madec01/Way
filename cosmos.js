import {colonnade} from './duo-stage.js';
import plumes from './duo-attraction2.js';
import {roue} from './roue92.js';
import {rigMesh,poseRig} from './rig.js';
import {animateEye} from './iris89.js';
import {eyeScore} from './iris89-score.js';
import {clamp,ease} from './cosmos-motion.js';
import {distance,actions,eventPhase,regard,clavier,strike,windowAt,passage} from './theatre90.js';
import {galleryRun,wings} from './coulisses92.js';
import {soleil} from './soleil92.js';
import {ruban} from './ruban92.js';
import {handPose} from './hands90.js';
import {curtainGrip,frameGrip,stromaGrip} from './drape90.js';
const assets=['globe89','socket90','loges90','hands90','drape90','soleil92','ruban92','roue92','foyer92'];
let data,loading;
export function loadCosmos(){
 const read=async n=>{
   const r=await fetch('tracks/attraction2/'+n);
   if(!r.ok)throw Error(n);
   return n.endsWith('.bin')?r.arrayBuffer():r.json();
 };
 return loading??=Promise.all([read('tides.json'),read('resonators.json'),...assets.map(n=>Promise.all([read(n+'.json'),read(n+'.bin')]))])
 .then(set=>{data=set}).catch(err=>{loading=null;console.warn('RIFT • théâtre',err)});
}
const head=`#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 bands,pose,camera;
uniform float time,carving,detailLevel;uniform vec4 metal;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
// Endpoints come from the same local-to-parent pose samples as the skin.
export function socket(model,root,name){
 const index=model.rigs.findIndex(r=>r.name===name)*12;
 if(index<0)throw Error("Missing socket "+name);
 const a=poseRig(model.rigs,root.channels),x=a[index+3],y=a[index+7],z=a[index+11];
 const c=Math.cos(root.yaw),r=Math.sin(root.yaw);
 return [root.x+root.scale*root.mirror*(x*c-z*r),root.y+root.scale*y,root.z-root.scale*(x*r+z*c)];
}
const vertex=head+`
layout(location=0)in vec3 point;
layout(location=1)in vec3 normal;
layout(location=2)in vec3 part;
uniform vec4 joints[144],mount[14],angles[14];
out vec3 N,P,local,Q;
flat out int surface;
void main(){
 int i=int(part.y)*3;
 mat4x3 M=transpose(mat3x4(joints[i],joints[i+1],joints[i+2]));
 vec4 a=angles[gl_InstanceID],root=mount[gl_InstanceID];
 P=point*.001;vec3 p=M*vec4(P,1.);local=p; N=M*vec4(normal,0.);
 p.xz=rot(a.x)*p.xz;N.xz=rot(a.x)*N.xz;
 p.x*=a.y;N.x*=a.y;
 p.xy=rot(a.z)*p.xy;N.xy=rot(a.z)*N.xy;
 p*=root.w;
 float z=root.z-p.z;
 p.xy+=root.xy;
 if(carving<7.){
   p.x*=camera.y; N.x/=camera.y;
   float arc=clamp(z/20.,0.,1.);
   p.xy+=pose.xy*arc*arc;
 }
 p.xy=rot(camera.x)*p.xy;
 Q=vec3(p.xy,z);surface=int(part.x);
 gl_Position=vec4(1.55*p.x*size.y/size.x,1.55*p.y+.17*z,.999*z-.12,z);
}`;
const fragment=head+`
in vec3 N,P,local,Q;
flat in int surface;
out vec4 color;
// The wet layer carries the same catchlight across iris and pupil. P is
// the unskinned Blender coordinate, so fibres move with the ciliary rig.
float weave(float a,float r){
   float thread=sin(72.*a+sin(23.*a+3.*r)*1.62+sin(r*9.+a*7.));
   float spokes=.5+.19*thread+.18*sin(39.*a-r*4.)+.11*sin(a*105.+r*7.);
   return spokes;
}
// The first room, projected into the recess behind the cornea. One level only.
uniform sampler2D memoryHall;
vec3 foyer(vec2 p){
 vec2 uv=vec2(.5,.585)+p*vec2(.56,.61);
 return textureLod(memoryHall,uv,0.).rgb*(1.-smoothstep(.59,.85,length(p)));
}
vec3 ocular(vec3 n,vec3 l){
 float grazing=pow(1.-abs(n.z),2.);
 float shade=.68+.28*dot(l,n);
 vec3 c;
 if(surface==1 || surface==6){
   float tint=smoothstep(1.95,3.8,abs(P.x));
   c=mix(vec3(1.,.976,.921),vec3(.87,.41,.53),tint*.76);
   c*=shade+.23;
   if(surface==6)c=mix(c,vec3(.6,.11,.21),.55);
 }else if(surface==7 || surface==8){
   float wrinkle=.5+.5*sin(length(P.xy*vec2(.55,1.3))*27.+sin(P.x*5.));
   c=mix(vec3(.096,.028,.105),vec3(.49,.185,.315),smoothstep(.15,.94,shade));
   c*=.93+.07*wrinkle;
   if(surface==8)c=vec3(.98,.54,.48)*shade;
   c+=vec3(.92,.56,.52)*pow(max(0.,dot(n,normalize(vec3(-.2,.7,1.)))),27.);
 }else{
   float a=atan(P.y,P.x),r=length(P.xy);
   float spokes=weave(a,r);
   c=mix(vec3(.021,.071,.18),vec3(.08,.81,.82),spokes);
   if(surface==4)c+=vec3(.135,.23,.215);
   if(surface==5)c=mix(c,vec3(.94,.58,.164),.87);
   c*=1.17-.6*smoothstep(1.46,2.,r);
   c+=vec3(.37,.2,.04)*(1.-smoothstep(.85,1.23,r));
   if(surface==3)c*=vec3(.32,.23,.47);
   if(surface==0)c=vec3(.008,.009,.027)+pose.w*foyer(P.xy);
   if(surface==9)c=vec3(1.34,1.45,1.5);
 }
 c+=grazing*vec3(.18,.13,.32);
 if(length(local)<3.84){
   // Directional shadow under the lid, sky reflection over the wet lens.
   float clearance=metal.z*.79+.051*asin(clamp(local.x/3.88,-1.,1.))-atan(local.y,local.z);
   c*=.47+.53*smoothstep(-.02,.37,clearance);
   vec2 r=local.xy-vec2(.17*metal.w,.0);
   vec2 p=r-vec2(-.49,.62);
   float d=length(vec2(p.x*.87,p.y-p.x*.27));
   float spark=length(r-vec2(-.12,.84));
   float arc=length((r-vec2(-.06,.7))*vec2(.52,1.));
   c+=vec3(.56,.74,.96)*(.24*exp(-3.1*arc)+.17*exp(-3.*length(r-vec2(.6,-.84))));
   c+=vec3(.92,1.,1.)*(1.-smoothstep(.105,.156,d)+1.-smoothstep(.044,.075,spark));
 }
 return c;
}
const vec3 pigments[10]=vec3[10](vec3(.039,.025,.048),vec3(.94,.8,.625),vec3(.86,.526,.179),vec3(.56,.038,.086),vec3(.24,.018,.052),vec3(1.,.58,.22),vec3(.36,.31,.36),vec3(.98,.89,.76),vec3(.08,.69,.79),vec3(.08,.07,.17));
void main(){
 vec3 n=normalize(N);
 if(carving!=8.&&dot(n,vec3(-Q.xy,Q.z))<0.)n=-n;
 vec3 l=normalize(vec3(-.6,.8,.42));
 float rim=pow(1.-abs(n.z),2.6);
 float gloss=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),22.);
 float side=abs(dot(n,normalize(vec3(.77,.43,.45))));
 vec3 gold=vec3(1.,.62,.29);
 vec3 base=pigments[surface];
 float lamp=pow(max(0.,sin(Q.z*1.04+Q.y*.2)),4.);
 float key=.29+.35*max(0.,dot(l,n))+.24*side+.15*lamp;
 float polish=surface==2?.82:surface==1||surface==7?.33:surface==0?.21:.07;
 vec3 c=base*key+gold*(polish*(gloss+.47*pow(side,16.))+.07*rim);
 if(surface==2)c+=gold*(.15+.09*sin(local.z*56.));
 if(surface==5)c=gold*(.67+.27*bands.z);
 if(surface==0)c+=vec3(.33,.145,.096)*lamp*rim;
 if(carving==3.)c*=1.18;
 if(carving==1.&&Q.y< -3.6&&surface==0){
   float reflection=.5+.5*sin(Q.z*1.8+.6*sin(12.*Q.x));
   c+=vec3(.14,.059,.03)*reflection*rim;
 }
 if(carving==5.)c+=base*.24;
 if(carving==7.)c*=.62+.26*smoothstep(3.9,5.1,length(local.xy));
 if(carving==6.){
   float r=length(local.xy)*.29;
   float v=weave(atan(local.y,local.x),r);
   c=mix(vec3(.009,.051,.115),vec3(.1,.77,.84),v)*(.32+key*.72);
   if(surface==2||surface==5)c=mix(c*.58,gold*(.25+.66*key),smoothstep(.41,.9,v));
   c*=.77+.22*cos(Q.z*1.35);
   float thread=0.;
   for(int i=0;i<4;i++){
     float hitTime=i==0?150.03457:i==1?154.05104:i==2?159.91324:164.282;
     float dt=pose.z-hitTime;
     thread+=smoothstep(.0,.05,dt)*(1.-smoothstep(.39,.76,dt))*(1.-smoothstep(.1,2.4,abs(Q.z-6.-dt*14.)));
   }
   c+=gold*.47*thread;
   c+=vec3(.01,.095,.16)*rim;
 }
 float t=pose.z;
 float fly=smoothstep(55.8,56.9,t)*(1.-smoothstep(74.,79.,t));
 float wings=smoothstep(91.,104.,t)*(1.-smoothstep(132.,144.,t));
 float drk=1.-smoothstep(4.,28.93,t)+.58*smoothstep(49.,55.,t)*(1.-smoothstep(56.,57.,t));
 if(carving<7.){
   c*=mix(vec3(1.),vec3(.6,.39,.45),drk);
   c+=fly*vec3(.11,.135,.18)*rim;
   c=mix(c,c*vec3(.64,.56,1.03)+vec3(.13,.04,.32)*rim,wings*.87);
   c*=.77+.23*smoothstep(1.,5.,Q.z);
   if(carving==3.&&t<28.)c+=mix(vec3(.29,.194,.137),vec3(.014,.064,.11),step(Q.y,-4.0))*drk*(.35+side+rim);
 }
 float haze=smoothstep(10.,34.,Q.z);
 vec3 fog=mix(vec3(.092,.025,.049),vec3(.017,.046,.09),pose.w);
 c=mix(c,fog,haze*.72);
 if(carving==8.)c=mix(ocular(n,l),fog,haze*.18);
 if(detailLevel>.5){
   vec3 film=.5+.5*cos(vec3(.4,2.4,4.6)+6.*rim+bands.y*2.+n.y*2.7);
   if(carving==8.){
     float lens=1.-smoothstep(3.75,3.98,length(local));
     float glint=pow(max(0.,dot(n,normalize(vec3(-.25,.36,1.)))),95.);
     c+=lens*(film*rim*.34+vec3(.69,.86,1.)*glint*(.27+.38*bands.x));
   }else c+=mix(vec3(.58,.34,.67),film,.65)*rim*(.064+.11*bands.w+.08*bands.z)*(.53+.47*lamp);
 }
 if(camera.w<0.)c=vec3(.19+.57*abs(dot(n,l))+.06*gloss)*(1.-haze*.7);
 else c*=camera.w;
 color=vec4(c,1.);
}`;
const quarter=Math.PI/2;
const finaleHands=actions.filter(e=>e.at>150);
const fibreRows=finaleHands.map(e=>Math.round((e.z-passage(e.at,148.884,7.4))/4.25));
const neutral=false,omitEye=false;
export function cosmosMesh(gl,program,skyVertex,veilShader,exposures){
 let plumage;
 if(!data)return;
 const [score,events,...packs]=data;
 const meshes=packs.map(p=>p[0]);
 const batches=packs.map(([models,bytes])=>rigMesh(gl,models,bytes));
 const [globe,socketRig,gallery,hands,drape]=batches;
 const u=program(vertex,fragment),veil=program(skyVertex,veilShader),mask=exposures();
 const keys=new Float32Array(24),manual=[keys.subarray(0,12),keys.subarray(12)];
 const inset=gl.createTexture();
 const sampler=gl.getUniformLocation(u.p,'memoryHall');
 let ready=false,memoryTime;
 return {dispose(){gl.deleteTexture(inset);for(const b of batches)b.dispose();gl.deleteProgram(u.p);gl.deleteProgram(veil.p)},
 render(t,width,height,m,w,h,level=0){
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,inset);
  const replay=4.39+(m.energy.fixed||m.energy.stillTheatre?0:ease(t,165.1192,165.83)*2.77);
  if(!ready||memoryTime!==replay){
   memoryTime=replay;
   // Bake once in a square corner of the current target, before the real
   // draw clears it. Independent of seek time, light settings and thumb span.
   const n=Math.min(176,width,height);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.viewport(0,0,n,n);
   paint(replay,n,n,{energy:{steady:true}},n,n);
   gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGB,0,0,n,n,0);
   gl.viewport(0,0,width,height);
   ready=true;
  }
  const look=paint(t,width,height,m,w,h,level);
  gl.bindTexture(gl.TEXTURE_2D,null);
  return look;
 }};
 function paint(t,width,height,m,w,h,level=0){
 const fixed=!!m.energy.fixed,reduced=m.energy.stillTheatre;
 const breathTime=t;
 if(fixed||reduced)t=39.7;
 const aspect=width/height,k=Math.min(1,aspect*.87);
 const span=Math.min(2.12,aspect);
 const d=distance(t);
 const light=ready?Number(document.getElementById('cosmicLight')?.value??85)*.01:.85;
 const air=score.lights[4][Math.min(score.lights[4].length-1,Math.max(0,Math.floor(t*20)))]/255;
 const s=animateEye({air,upper:0,lower:0,pullA:0,pullB:0,split:0,pitch:0},reduced&&!fixed?breathTime:t,score);
 const finale=ease(t,147.968,149.5);
 const eye=regard(s,t,k,reduced,span);
 const cut=m.energy.rift;
 if(cut){
   eye.pose.gazeX+=.28*cut.sweep+.15*cut.side*cut.accent;
   eye.pose.gazeY+=.22*cut.rise;
   eye.pose.pleat=clamp(eye.pose.pleat+.34*cut.charge);
   const lift=.22*cut.open+.08*cut.accent-.46*cut.pull;
   eye.pose.upper=clamp(eye.pose.upper+lift);
   eye.pose.lower=clamp(eye.pose.lower+lift*.77);
   eye.pose.squeeze=clamp(eye.pose.squeeze+.69*cut.accent);
   s.echo=clamp(s.echo+.64*cut.light);
 }
 const roll=fixed||reduced||m.energy.steady?0:m.energy.fullTurn
   ? (m.energy.roll??0)+(m.energy.spin??0)
   : Math.sin(m.energy.roll??0)*.1;
 gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 gl.clearColor(.048,.014,.028,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(u.p);gl.uniform1f(u.detailLevel,level);gl.uniform1i(sampler,0);gl.uniform2f(u.size,width,height);
 gl.uniform4f(u.camera,roll,span,0,neutral?-1:.65+.39*light);
 gl.uniform4f(u.bands,s.kick,s.wave0,air,s.echo);
 gl.uniform4f(u.pose,eye.x,eye.y,t,finale);
 gl.uniform4f(u.metal,0,0,eye.pose.upper,eye.yaw);
 const lod=m.compact?'Low':'';
 if(!omitEye){
  globe.place(eye.x,eye.y,eye.z,eye.scale,eye.yaw,1,0);
  globe.draw(u,'globe'+lod,eye.pose,8);
 }
 if(!omitEye){
 socketRig.place(eye.x,eye.y,eye.z+.24,eye.scale,eye.yaw,1,0);
 socketRig.draw(u,'niche'+lod,s,7);
 }
 const hit=Math.max(strike(eyeScore.chips,t,.24),strike(events.drums,t,.19)*.52);
 const bass=Math.max(strike(events.bass,t,.4),s.wave0*.66,windowAt(t,14.95928,15.07,15.09,15.41));
 const ctx={t,d,low:m.compact,s,hand,keys,distance,gallery,drape,lod,u,eye,bass,hit,air,manual,meshes};
 galleryRun(ctx);
 clavier(keys,t);
 if(!reduced){
   wings({...ctx,rig:batches[8]});
   if(t<84)soleil({...ctx,rig:batches[5]});
   if(t>91)roue({...ctx,rig:batches[7],soleilRig:batches[5]});
   if(t>126)ruban({...ctx,rig:batches[6]});
 }
 function hand(kind,phase,variant,side,x,y,z,size){
   if(z< -3||z>32)return;
   const a=side*quarter;
   const {name,channels}=handPose(kind,phase,variant);
   const actor=(name==='clavier'||name==='pince')?batches[8]:hands;
   actor.place(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z,size,0,side===2?-1:1,side===2?0:a);
   actor.draw(u,name+(z>12?'Low':lod),channels,3);
 }
 for(const e of actions){
   if(e.at>150||e.at>119&&e.at<122)continue;
   const z=e.station-d;
   if(z< -3||z>22)continue;
   const scale=windowAt(t,e.at-3.5,e.at-1,e.at+e.hold+1.17,e.at+e.hold+3);
   if(scale<=0)continue;
   const lift=e.at===20.46838?1-ease(t,18.3,20.46838):0;
   // Rise beside the centre line, then reach across the ceiling.
   const swing=3.12*Math.sin(lift*Math.PI);

   hand(e.kind,eventPhase(e,t),e.variant,e.side,4.06-1.42*scale-lift*8.6,e.offset+swing,z,(e.at===43.64432?1.12:.84)*scale);
 }
 if(t<12||t>=139&&t<154){
   const last=t>100,at=last?147.968:4.39;
   const open=last?ease(t,at,at+.9-.25*(cut?.open??0)):.32*ease(t,at,5.25)+.68*ease(t,5.75,7.6);
   const z=reduced?8:passage(t,at,last?8.2:10);
   const [x,y,dz]=frameGrip(open);
   for(let side=0;side<4;side++){
     drape.place(0,0,z,1,0,1,side*quarter);
     hand('grip',Math.min(0,(t-at+1)/2)+ease(t,at+(last?1:3.22),at+(last?2:4.15)),side,side,x,y,z-dz,.68);
   }
   drape.draw(u,'frame'+lod,{open},5);
 }
 if(t>141){
   const stride=4.25;
   const origin=reduced?7:passage(t,148.884,7.4);
   const first=Math.max(0,Math.ceil((-2-origin)/stride));
   // All rows with the same clip and LOD share one instanced draw.
   // Split only at a grade change or an independently articulated cascade.
   for(let side=0;side<4;side++){
    let batch='',pose;
    for(let i=first;i<first+(m.compact?4:9);i++){
     const z=origin+i*stride;
     if(z>eye.z+1||i<0)continue;
     const taking=finaleHands.some((e,j)=>side===e.side&&i===fibreRows[j]);
     if(!taking&&(side+i)%3!==0)continue;
     const unfold=ease(t,147.968,148.74);
     const wave=ease(t,149.8+.16*i,151+.16*i);
     const shape={unfold,squeeze:eye.pose.squeeze*unfold,wave};
     const name='stroma'+side;
     const grade=name+(z>8?'Low':lod);
     if(batch&&(batch!==grade||pose.wave!==wave))drape.draw(u,batch,pose,6);
     batch=grade;
     pose=shape;
     drape.place(0,0,z,1,0,1,0);
     for(const e of finaleHands)if(e.at>150&&side===e.side&&i===Math.round((e.z-(reduced?7:passage(e.at,148.884,7.4)))/stride)){
       const scale=windowAt(t,e.at-2.6,e.at-.8,e.at+e.hold+.29,e.at+e.hold+1);
       if(scale<=0)continue;
       const [x,y,dz]=stromaGrip(packs[4][0][name],shape,side);
       const a=side*quarter;
       hand('string',eventPhase(e,t),0,side,x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a),z-dz,.74*scale);
     }
    }
    if(batch)drape.draw(u,batch,pose,6);
   }
 }
 if(t>=48&&t<61){
   const open=ease(t,56.076,57.3-.48*(cut?.open??0)),z=reduced?8:passage(t,56.076,9);
   const [x,y,dz]=curtainGrip(open);
   for(const side of [0,2]){
    drape.place(0,0,z,1,0,side?-1:1,0);
    hand('curtain',Math.min(0,(t-54.3)/2)+ease(t,57.24,58.4),0,side,x,y,z-dz,.63);
   }
   drape.draw(u,'curtain'+lod,{open},5);
 }
 if(cut&&!omitEye){
   plumage??=colonnade(gl,program,plumes,[0x281450,0x9667cc,0xf5b373,0x43f9e9,0xff55c2],true);
   const bloom=.45+.55*ease(t,48,56.076)+.36*ease(t,99,104)+.31*ease(t,141,148);
   const count=m.compact?16:24;
   for(let j=0;j<count;j++){
     const a=2*Math.PI*j/count+.23*cut.sweep+.16*cut.dance*Math.sin(t*2);
     const x=-Math.sin(a),y=Math.cos(a);
     const ripple=.5+.5*Math.cos(a*4-t*5+cut.pitch*5);
     const lift=.26*cut.spread+.28*cut.drop+.12*ripple*cut.rail;
     const r=eye.scale*(4.7+lift);
     const open=.15+.32*s.echo+cut.open*.63+.33*ripple*cut.dance+.35*cut.accent;
     plumage.put(eye.x+x*r,eye.y+y*r*(.72+.16*eye.pose.upper),eye.z-2.15,
       eye.scale*bloom*(1.12+.42*ripple+.52*cut.heat),open,cut.light*ripple+s.echo*.6,
       .48*cut.pull-.55*cut.open,a+.27*cut.sweep);
   }
   plumage.draw(aspect,roll);
 }
 gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
 if(m.foreground?.length&&!neutral){
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(veil.p);gl.uniform2f(veil.size,width,height);
  gl.uniform1fv(veil.shade,mask(m.foreground,t,w,h));gl.drawArrays(gl.TRIANGLES,0,3);
  gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);
 }

 const c=Math.cos(roll),sn=Math.sin(roll),f=.775/Math.max(1,eye.z);
 return {s,light,x:.5+f*(eye.x*c+eye.y*sn)/aspect,y:.585+f*(eye.y*c-eye.x*sn)};
 }
}
