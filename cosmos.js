import {animateEye} from './iris89.js';
import {dance} from './ballet89.js';
import {resonate} from './resonators.js';
import {rigMesh,poseRig} from './rig.js';
import {motion,ease,ballet} from './cosmos-motion.js';

let data,loading;
export function loadCosmos(){
  return loading??=Promise.all(['tides.json','iris89.json','iris89.bin','partners89.json','partners89.bin','reefs83.json','reefs83.bin','chimes84.json','chimes84.bin','resonators.json','globe89.json','globe89.bin'].map(async name=>{
    const r=await fetch('tracks/attraction2/'+name);
    if(!r.ok)throw Error(name);
    return name.endsWith('.bin')?r.arrayBuffer():r.json();
  })).then(set=>{data=set}).catch(err=>{loading=null;console.warn('RIFT • cosmos',err)});
}
const head=`#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 bands,pose,camera;
uniform float time,carving;uniform vec4 metal;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
const sky=head+`
out vec4 color;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float cloud(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec2 p=rot(-camera.x)*(uv-.5)*size/size.y;
 p.y-=.14;
 float r=length(p);
 float arc=sin(time*.12+p.x*4.)*.06;
 vec2 q=rot(.64-.95*pose.w+pose.y*1.1)*p*4.+time*.026;
 q.y+=arc+pose.y*abs(q.x-time*.026)*.42;
 float f=cloud(q)*.55+cloud(q*2.7)*.29+cloud(q*6.9)*.13+cloud(q*17.)*.06;
 vec3 c=vec3(.016,.012,.075)+vec3(.19,.065,.37)*f;
 float aurora=exp(-abs(q.y-time*.026+f*2.-1.)*1.65);
 c+=mix(vec3(.55,.28,.67),vec3(1.,.51,.19),pose.w)*f*aurora+mix(vec3(.29,.125,.51),vec3(.88,.52,.33),pose.w)*exp(-r*3.);
 float tide=p.y-arc-p.x*.17;
 c+=vec3(.23,.18,.38)*pow(max(0.,1.-abs(tide+f*.08+.07)*2.),6.)*(.22+f)*(1.+bands.w);
 float streams=exp(-38.*abs(tide+.11*sin(p.x*7.+time*.47)+.06*cos(p.x*4.-time*.32)));
 c+=vec3(.61,.36,.19)*streams*(.19+bands.z*.32)*smoothstep(.06,.41,abs(p.x));
 float crest=sin(14.*tide+3.*f+2.*abs(p.x));
 c+=vec3(.43,.23,.55)*smoothstep(.06,.46,abs(p.x))*(
   metal.x*aurora+metal.y*.48*exp(-abs(tide+.34)*14.)+
   metal.z*.44*smoothstep(.86,1.,crest)*f);
 vec2 cell=p*70.+time*.08;
 c+=smoothstep(.962,1.,hash(floor(cell)))*max(0.,1.-length(fract(cell)-.5)*6.);
 vec2 drift=p*36.+vec2(time*.31,arc*2.+time*.09);
 c+=vec3(1.,.68,.37)*smoothstep(.948,1.,hash(floor(drift)))*max(0.,1.-length(fract(drift)-.5)*5.)*(.56+bands.x*.4);
 color=vec4(c*(.6+.4*smoothstep(-.4,.15,p.y))*camera.y,1.);
}`;
const vertex=head+`
layout(location=0)in vec3 point;
layout(location=1)in vec3 normal;
layout(location=2)in vec3 part;
uniform float voices[7];
uniform vec4 joints[180],mount[14],angles[14];
out vec3 N,P,local;
out float deep,fade;
flat out int surface;out float flare;
void main(){
 int i=int(part.y)*3;
 mat4x3 M=transpose(mat3x4(joints[i],joints[i+1],joints[i+2]));
 vec4 a=angles[gl_InstanceID],root=mount[gl_InstanceID];
 P=point*.001;vec3 p=M*vec4(P,1.);N=M*vec4(normal,0.);
 local=p; p.xz=rot(a.x)*p.xz;N.xz=rot(a.x)*N.xz;
 p.x*=a.y;N.x*=a.y;
 p*=root.w;
 float z=root.z-p.z;
 // Gimbal keeps the two harps in view during a full roll.
 float bank=carving==7.?sin(camera.x)*.085:camera.x;
 vec2 v=rot(bank)*(p.xy+root.xy);
 flare=carving==2.&&abs(floor((part.y-2.)/4.)-metal.x)<.1?metal.y:0.;
 if(carving==2.&&part.y>=2.&&part.y<30.)flare+=.67*voices[(int(part.y)-2)/4];
 if(carving==7.)flare=max(0.,length(M[0])-1.)*2.7;
 deep=z;fade=a.z;surface=int(part.x);
 gl_Position=vec4(1.55*v.x*size.y/size.x,1.55*v.y+(.21+camera.z)*z,.999*z-.12,z);
}`;
const fragment=head+`
in vec3 N,P,local;
in float deep,fade;
flat in int surface;in float flare;
out vec4 color;
const vec3 colors[10]=vec3[10](vec3(.036,.015,.077),vec3(.095,.06,.24),vec3(.34,.14,.53),vec3(.54,.32,.94),vec3(.96,.39,.61),vec3(.94,.54,.22),vec3(.99,.78,.62),vec3(.66,.64,.98),vec3(1.,.88,.59),vec3(.36,.9,1.));
// The wet layer carries the same catchlight across iris and pupil. P is
// the unskinned Blender coordinate, so fibres move with the ciliary rig.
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
   float thread=sin(72.*a+sin(23.*a+3.*r)*1.62+sin(r*9.+a*7.));
   float spokes=.5+.19*thread+.18*sin(39.*a-r*4.)+.11*sin(a*105.+r*7.);
   c=mix(vec3(.021,.071,.18),vec3(.08,.81,.82),spokes);
   if(surface==4)c+=vec3(.135,.23,.215);
   if(surface==5)c=mix(c,vec3(.94,.58,.164),.87);
   c*=1.17-.6*smoothstep(1.46,2.,r);
   c+=vec3(.37,.2,.04)*(1.-smoothstep(.85,1.23,r));
   if(surface==3)c*=vec3(.32,.23,.47);
   if(surface==0)c=vec3(.008,.009,.027);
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
void main(){
 vec3 n=normalize(N), l=normalize(vec3(-.6,.8,.42));
 float rim=pow(1.-abs(n.z),2.6);
 float gloss=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),22.);
 vec3 base=colors[surface];
 float fiber=sin(P.y*56.+sin(P.x*12.)*3.+P.z*23.);
 base=mix(base,vec3(.8,.52,.78),pose.w*.32);
 vec3 c=base*(.35+.76*max(0.,dot(l,n))+.055*fiber)+vec3(.21,.22,.52)*rim+gloss*.6;
 c+=max(0.,dot(n,vec3(.7,-.6,.12)))*vec3(.36,.082,.14);
 if(surface>=8)c=base*(.77+.28*bands.y+.14*bands.x);
 c+=vec3(1.,.58,.27)*flare*(.82+.15*fiber);
 c+=vec3(.6,.32,.5)*pow(1.-abs(n.z),4.)*.52;
 c*=.77+.22*smoothstep(-.4,.8,n.y);
 if(carving==7.){
   c+=base*.21+vec3(.58,.42,.23)*rim+vec3(.42,.51,.73)*flare;
 }
 if(carving==3.)c+=vec3(.19,.084,.31)*(.81+.22*fiber)+rim*vec3(.26,.17,.39);
 if(carving==1.){
   c+=base*max(0.,n.z)*.36+vec3(.16,.095,.24)*rim;
   if(surface==0)c*=.29;
 }
 if(carving==6.)c+=vec3(.38,.24,.14)*rim+base*.16;
 if(carving==4.)c+=vec3(.22,.14,.065)+rim*vec3(.27,.2,.08);
 if(carving==8.)c=ocular(n,l);
 vec3 fog=vec3(.095,.045,.195);
 color=vec4(mix(fog,c,fade*(1.-smoothstep(16.,57.,deep)))*camera.y,1.-smoothstep(32.,50.,deep));
}`;

// Endpoints come from the same local-to-parent pose samples as the skin.
export function socket(model,root,name){
 const index=model.rigs.findIndex(r=>r.name===name)*12;
 if(index<0)throw Error("Missing socket "+name);
 const a=poseRig(model.rigs,root.channels),x=a[index+3],y=a[index+7],z=a[index+11];
 const c=Math.cos(root.yaw),r=Math.sin(root.yaw);
 return [root.x+root.scale*root.mirror*(x*c-z*r),root.y+root.scale*y,root.z-root.scale*(x*r+z*c)];
}
const thread=head+`
uniform vec4 mount[2];
out float v;
void main(){
 v=float(gl_VertexID/2)/56.;
 float side=float(gl_VertexID%2)*2.-1.;
 vec3 chord=mount[1].xyz-mount[0].xyz;
 vec3 p=mount[0].xyz+v*chord;
 float arch=sin(v*3.14159);
 p.y+=arch*(.55+(.8+sin(v*5.+time*2.)*.41)*(1.-pose.x))*mount[0].w;
 p.xy+=normalize(vec2(-chord.y,chord.x)+.0001)*side*(.028+.02*arch);
 vec2 a=rot(camera.x)*p.xy;
 gl_Position=vec4(1.55*a.x*size.y/size.x,1.55*a.y+(.21+camera.z)*p.z,.999*p.z-.12,p.z);
}`;
const glint=head+`
in float v;
out vec4 color;
void main(){
 float f=pow(max(0.,cos(v*5.-time*6.)),6.);
 color=vec4(mix(vec3(.56,.32,.66),vec3(1.,.86,.52),f),camera.w*(.57+.32*f));
}`;
export function cosmosMesh(gl,program,skyVertex,veilShader,exposures){
 if(!data)return;
 const [score,models,bytes,partners,pbytes,reefs,rbytes,harp,hbytes,events,globe,gbytes]=data;
 const batches={globe:rigMesh(gl,globe,gbytes),harp:rigMesh(gl,harp,hbytes),iris83:rigMesh(gl,models,bytes),partners83:rigMesh(gl,partners,pbytes),reefs83:rigMesh(gl,reefs,rbytes)};
 const cloud=program(skyVertex,sky),u=program(vertex,fragment),veil=program(skyVertex,veilShader),wire=program(thread,glint),mask=exposures();
 return {dispose(){for(const batch of Object.values(batches))batch.dispose();for(const obj of [wire,u,cloud,veil])gl.deleteProgram(obj.p)},
 render(t,width,height,m,w,h){
 const s=motion(score,t),aspect=width/height,k=Math.min(1,aspect*.87),lod=m.compact?'Low':'';
 const song=resonate(events,t,s.bass);
 const voices=new Float32Array(7);
 for(let i=0;i<7;i++){
   voices[i]=song['key'+i]??0;
   const key='sector'+i;
   s[key]=Math.max(s[key]??0,.52*voices[i]);
 }
 animateEye(s,t,score);
 const stage=dance(ballet(s,aspect,m.energy.steady),s,t,aspect,events);
 const light=Number(document.getElementById('cosmicLight')?.value??85)*.01;
 const dawn=.4+.53*ease(t,0,29)-.32*s.split+.11*s.bloom;
 const pull=ease(t,33,40)*(1-ease(t,57,59))+ease(t,70,74)*(1-ease(t,78,81))
   +ease(t,87,94)*(1-ease(t,104,111))+ease(t,132,144)*(1-ease(t,151,158));
 function prepare(p){
 gl.useProgram(p.p);gl.uniform2f(p.size,width,height);
 gl.uniform1f(p.time,t);gl.uniform4f(p.bands,s.kick,s.bass,s.synth,s.air);
 gl.uniform4f(p.pose,s.tension,s.split,s.bud,s.bloom);
 gl.uniform4f(p.camera,(m.energy.roll??0)+(m.energy.spin??0),dawn*(.55+.53*light),(m.energy.dive??0)*.26,pull);
 }
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clear(gl.DEPTH_BUFFER_BIT);
 prepare(cloud);gl.uniform4f(cloud.metal,song.mist,song.breath,song.beat3??0,0);gl.drawArrays(gl.TRIANGLES,0,3);
 prepare(u);gl.enable(gl.DEPTH_TEST);
 gl.uniform1fv(u.voices,voices);
 const sector=score.percussion.findLastIndex(time=>time<=t+.095);
 const id=sector<4?sector:sector-4;
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 // Fold the outer lyres behind the accents when the dancers cross their rims.
 const clear=(a,b)=>ease(t,a,a+1)*ease(t,b,b-1);
 const wings=clear(67,78)+clear(102,110)+clear(151,157);
 // Keep the eye globe visible from the orbit. Its spin leads the slower shell.
 const eyeRoot=stage.models.find(r=>r.name==='core');
 const angle=Math.atan2(eyeRoot.x,eyeRoot.z)+.37*Math.sin(eyeRoot.yaw);
 const opening=ease(t,13.804,28);
 const blink=(a,b,c)=>ease(t,a,b)*ease(t,c,b);
 const wake=(.11+.54*opening+.32*ease(t,56.04,56.18)-.19*ease(t,83,89)
             +.16*ease(t,95,98)-.8*ease(t,138,146.8)+.82*ease(t,147.925,148.16));
 const squint=.59*blink(44.79,45,45.36)+.74*blink(88,88.5986,89.22)
     +.42*blink(103.43,103.8,104.16)+.54*blink(134,134.4943,135.02);
 const lift=Math.max(0,Math.min(1,wake-squint+.07*s.air+.061*s.kick-.046*s.echo));
 const globeScale=eyeRoot.scale*(1.09+.13*(1-k)+.045*s.wave0);
 const pupil={...s,upper:lift,lower:Math.min(1,.08+.87*lift-.11*s.tension)};
 gl.uniform4f(u.metal,0,0,lift,angle);
 batches.globe.place(eyeRoot.x,eyeRoot.y*.76,eyeRoot.z,globeScale,angle);
 batches.globe.draw(u,'globe'+lod,pupil,8);
 gl.uniform4f(u.metal,id,s['sector'+id]??0,0,0);
 for(const root of stage.models){
   if(root.stem==='iris83'){
     if(root.name==='lids')continue;
     // Keep the orbital cage and the unfolding sculptures behind the cornea.
     const shell=root.name==='core';
     root.z+=(shell?6.6:4.7)*k;
     root.scale*=shell?1.13:1.26;
     root.yaw*=.4;
     root.y*=.76;
   }
   const reach=root.scale*(root.stem==='reefs83'?root.name==='pearl'?1.5:root.name==='moon'?4:9:8);
   if(root.z < -reach||root.z>50+reach||Math.abs(root.x)>reach+1.6*(root.z+reach)*Math.max(aspect,1))continue;
   const {x,y,z,scale,yaw,mirror,name,channels,stem}=root;
   const batch=batches[stem];
   const flower=name==='calyx'?1+.36*clear(151,157):1;
   batch.place(x,y,z,scale*flower,yaw,mirror);
   batch.draw(u,name+(['moon','pearl'].includes(name)?'Low':lod),channels,name==='crown'?2:name==='amethyst'?3:name==='aureole'?4:name==='blades'||name==='core'?1:stem==='reefs83'?6:0);
 }
 // Paired nacre harps curve into the upper corners of the orbit.
 const depth=8.3+.6*Math.sin(s.phase*.26);
 const unit=(1-.31*wings)*depth*.153*Math.min(1,aspect*.87)*(.88+.12*s.synth+.08*s.bloom);
 for(const side of [-1,1]){
   batches.harp.place(side*aspect*depth*(.615+.02*s.tension+.038*wings),depth*(.031+.15*(1.-k)),depth,unit,
     .14+.16*Math.sin(.63*s.phase+side),side,.83+.17*song.mist);
 }
 batches.harp.draw(u,'lyre'+lod,song,7);
 // Broken reefs and drifting clusters, batched by shape.
 for(const [name,arrivals] of Object.entries({
   reef:[2,16,24,44,73,82,109,128,134],shoal:[7,12,22,32,49,77,92,114,139,145,164],
   garden:[152,159,165,170,174]})){
   let count=0;
   for(const at of arrivals){
     const depth=(at-t)*(m.energy.steady?2.45:3.15);
     if(depth < -9||depth>54)continue;
     const j=(at*7%5)<2?-1:1;
     const scale=name==='reef'?1.5:name==='garden'?1.18:.63;
     for(let i=0;i<(m.compact?1:2);i++){
       batches.reefs83.place(j*(8.4+2.7*wings+3*i+Math.cos(at+1.5*t))*Math.max(.74,k),3*Math.sin(at+t*.61)+i*2-1-(name==='garden'?7*ease(t,159,162):0),depth+4*i,scale*(1-.4*i),.6*Math.sin(at+s.phase+i),-j);
       count++;
     }
   }
   if(count)batches.reefs83.draw(u,name+'Low',s);
 }
 gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);
 gl.bindVertexArray(null);
 if(pull>0){
   prepare(wire);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   const eye=stage.models.find(r=>r.name==='core');
   for(const [name,key,sign] of [['amethyst','A',-1],['aureole','B',1]]){
     const root=stage.models.find(r=>r.name===name);
     gl.uniform4fv(wire.mount,[...socket(models.core,eye,'Socket '+key),sign,...socket(partners[root.name],root,'Tether '+key),0]);
     gl.drawArrays(gl.TRIANGLE_STRIP,0,114);
   }
   gl.disable(gl.BLEND);
 }
 gl.disable(gl.DEPTH_TEST);
 if(m.foreground?.length){
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.useProgram(veil.p);gl.uniform2f(veil.size,width,height);
 gl.uniform1fv(veil.shade,mask(m.foreground,t,w,h));gl.drawArrays(gl.TRIANGLES,0,3);
 gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);
 }
 }};
}
