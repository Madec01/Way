// The camera visits stationary 16 m bays. Its longitudinal coordinate is an
// absolute function of master time, including the two speaker locks.
import { playParts } from './orchestra.js';
import { cityScore } from './city-score.js';
import { rigMesh } from './rig.js';

let assets,loading;
export function loadCity(){
  return loading ??= Promise.all(['bays.json','bays.bin','orchestra.json','city-motion.json'].map(async file=>{
    const r=await fetch('tracks/boss1/'+file);
    if(!r.ok)throw Error(file);
    return file.endsWith('.bin')?r.arrayBuffer():r.json();
  })).then(set=>{
    if(set[2].master!==set[3].master)throw Error('Master incompatible');
    assets=set;
  }).catch(e=>{loading=null;console.warn('RIFT • cité',e)});
}
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const times=[0,22.49,51,88.89,122.15,147.4535];
const normal=[0,18,44,74,89,113],calm=[0,9,21,36,45,58];

export function route(t,steady=false){
  const stops=steady?calm:normal;
  let section=0;
  while(section<4 && t>=times[section+1])section++;
  const u=(t-times[section])/(times[section+1]-times[section]);
  const distance=16*(stops[section]+u*(stops[section+1]-stops[section]));
  return {distance,stops,section};
}

export function cityPose(score,data,t,steady=false,live){
  const s=cityScore(data,t,live);
  const {pose:[cone,hammer,impact,brass],pipes:[keys,slide,bass]}=playParts(score,t,live);
  const track=route(t,steady);
  const drop=t<70?22.49:122.15;
  let age=-1,force=0;
  for(const row of [score.drums,score.kicks]){
    for(const [stamp,level] of row){
      const dt=t-stamp/100;
      if(dt<0)break;
      if(dt<.74 && (age<0 || age>dt)){age=dt;force=level/255*(live?.[0]??1)}
    }
  }
  const key=i=>(keys&i)?Math.min(1,3*brass):0;
  return {...s,...track,age,force,brass,hammer,skin:Math.max(hammer**10,impact),impact,
    deploy:.28+.69*s.deploy,coil:Math.max(0,cone),punch:clamp((cone+.26)/1.26),
    treble:clamp(impact+.52*Math.max(0,cone)),bass,key1:key(1),key2:key(2),key3:key(4),slide,
    gate:Math.max(t>70?ease(t,120.29,118.46):0,ease(t,drop-(steady?1.84:1.04),drop)),charge:ease(t,drop-4.1,drop)*ease(t,drop+3,drop),
    lift:ease(t,122.15,124.91),sunrise:ease(t,120.3,143),
    turbine:(s.spin+.076*t)%1};
}

// One right-hand module per bay, mirrored on the left. A separate service
// corridor carries the train. The conductor has a reserved crossing.
export function district(i,stops){
  if(i===stops[1]||i===stops[4])return 'lock';
  if(i<stops[1])return i%3===0?'tower':'horn';
  if(i<stops[2])return i%4===0?'bridge':i%4===2?'horn':'tower';
  if(i<stops[3])return 'bridge';
  if(i<stops[4])return i%4===0?'horn':'reactor';
  if(i===stops[4]+3)return "maestro";
  if(i<stops[4]+3)return "spire";
  return i%4===2?'tower':'spire';
}

export const cityVertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 part;
uniform vec4 joints[144],mount[14],angles[14];
out vec3 N,P;
out float depth,opacity,height,patina,axis;
flat out int surface;
void main(){
  int i=int(part.y)*3;
  mat4x3 M=transpose(mat3x4(joints[i],joints[i+1],joints[i+2]));
  vec4 base=mount[gl_InstanceID],a=angles[gl_InstanceID];
  P=point*.001;
  vec3 p=M*vec4(P,1.);
  vec3 n=M*vec4(normal,0.);
  mat2 r=roll(a.x);
  p.xz=r*p.xz;n.xz=r*n.xz;
  p*=vec3(a.y*base.w,base.w,base.w);
  n.x*=a.y;
  N=n;
  depth=base.z-p.z;
  height=base.y+p.y;
  surface=int(part.x);
  opacity=a.z;patina=part.z/255.;
  axis=base.x+p.x;
  gl_Position=projectWorld(vec2(axis*orchestraSpan,height),depth);
}`;

export const cityFragment=`
uniform vec4 pose,pipes,metal,voices;
uniform float carving;
in vec3 N,P;
in float depth,opacity,height,patina,axis;
flat in int surface;
out vec4 color;
void main(){
  bool farCity=carving==5.;
  bool maestro=carving==6.;
  float fog=farCity?smoothstep(23.,mix(100.,66.,pose.w),depth):smoothstep(14.,mix(74.,57.,pose.w),depth);
  float mask=maestro?opacity:opacity*(1.-smoothstep(.72,1.,fog));
  if(mask<.01)discard;
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  vec3 copper=vec3(.95,.39,.115);
  vec3 base=vec3(.081,.116,.174);
  vec3 lamp=mix(mainColor,vec3(.32,.89,1.),.32);
  if(surface==1)base=copper;
  if(surface==3)base=vec3(.015,.014,.032);
  if(surface==4)base=vec3(.57,.059,.055);
  if(surface==6)base=vec3(.29,.335,.415);
  if(surface==7)base=vec3(.89,.76,.58);
  float lit=max(0.,dot(n,normalize(vec3(-.46,.78,.62))));
  float reflection=pow(max(0.,dot(n,normalize(vec3(.25,.58,1.)))),21.);
  float rim=pow(1.-n.z,2.);
  float path=abs(axis)+max(0.,height+2.3)+.09*abs(P.z);
  float wave=gridPulse(path);
  float keys=voices.x*pow(.5+.5*cos(height*2.7+6.*voices.z),6.);
  float responseLight=carving==1.?pose.x:carving==2.?pipes.x:carving==3.?pose.z:carving==4.?metal.y:voices.y;
  vec3 c=base*(.26+lit*.77+.22*patina+.33*responseLight);
  c+=mix(lamp,accent,.54+.46*n.x)*rim*(.19+.23*lit);
  c+=reflection*mix(vec3(.35),vec3(1.,.79,.55),float(surface==1));
  float wire=.5+.5*cos(P.y*1.6+P.z*.65-6.28*metal.z);
  if(surface==2||surface==5||surface==8){
    vec3 glow=surface==2?vec3(1.,.575,.21):surface==8?vec3(1.,.092,.085):lamp;
    float power=.37+.23*metal.x+.57*keys+wave+.44*responseLight;
    if(carving==3.)power+=.51*metal.w*wire;
    if(farCity)power*=.41+.38*wire+.17*step(.5,sin(height*4.+abs(axis)));
    c=glow*power;
  }
  if(carving==2.)c+=copper*pipes.x*(.12+wire*.35+exp(-length(P.xy-vec2(-1.3,2.94))*2.));
  if(carving==1.)c+=lamp*pose.x*.42*exp(-abs(length(P.xy)-1.5));
  if(surface==9){c=lamp*(.19+.36*rim);mask*=.23;}
  c+=(.13*wave+.084*electric.z+cityWave(depth)*.17)*accent;
  vec2 uv=gl_FragCoord.xy/size;
  float free=max(smoothstep(.15,.37,abs(uv.x-.5)),smoothstep(.48,.73,uv.y));
  c*=mix(.45,1.,free);
  vec3 haze=mix(mainColor*.165+accent*.06,vec3(.68,.27,.25),electric.w);
  color=vec4(mix(c,haze,fog*(maestro?.19:.74)),mask);
}`;

export function cityMesh(gl){
  if(!assets)return;
  const [models,bytes,score,motion]=assets;
  const {place,draw,dispose}=rigMesh(gl,models,bytes);
  const names=['tower','horn','bridge','reactor','spire','lock'];
  function render(u,s,t,compact){
    const first=Math.floor((s.distance+8)/16);
    const last=first+(compact?4:5);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform4f(u.pose,s.coil,s.hammer,s.impact,compact?1:0);
    gl.uniform4f(u.metal,s.bass,s.synth,s.spin,s.strings);
    gl.uniform4f(u.voices,s.keyboard,s.voice,s.pitch,s.conduct);
    gl.uniform4f(u.pipes,s.brass,s.slide,0,0);
    for(let i=first;i<first+(compact?5:7);i++){
      for(const sign of [-1,1])place(sign*24,-s.sunrise*5,16*i-s.distance,1,0,sign);
    }
    draw(u,'skyline',s,5);
    for(const sign of [-1,1]){
      const z=((t*18*sign-s.distance+4800)%120)-16;
      place(sign*21,2.38-s.sunrise*5,z,1,0,sign,ease(z,compact?54:78,compact?37:56));
    }
    draw(u,'express',s,5);
    for(const kind of names){
      const responsive=kind==='horn';
      for(const side of responsive?[-1,1]:[0]){
        const power=s.brass*(.32+.68*(side>0?s.answer:1-s.answer));
        gl.uniform4f(u.pipes,power,s.slide,0,0);
        const state=responsive?{...s,key1:s.key1*power,key2:s.key2*power,key3:s.key3*power,slide:s.slide*power}:
          kind==='reactor'?{...s,spin:s.turbine}:s;
        for(let i=first;i<=last;i++){
          const z=16*i-s.distance;
          const part=district(i,s.stops);
          if(part==='bridge' && kind==='horn' && i%2===0)place(13.45*side,0,z-1,1,.62,side);
          if(part!==kind)continue;
          if(responsive){place(side*7.12,0,z-1,1,.41,side);continue}
          for(const d of [-1,1]){
            if(kind==='tower'){
              const r=i%2===0?1:.86;
              place(d*6.28,2.3*(r-1),z+1,r,.53,d);
            }else place(kind==="spire" && i<s.stops[4]+3?d*6:0,0,z,1,0,d);
          }
        }
        const model=compact && models[kind+'Low'] ? kind+'Low':kind;
        draw(u,model,state,({tower:1,horn:2,bridge:3,reactor:4,lock:1,spire:4})[kind]);
      }
    }
    const distance=16*(s.stops[4]+3)-s.distance;
    if(t>88.89 && distance> -8){
      place(0,10.8,distance,1.58,0,1,ease(t,88.89,92.58));
      draw(u,'maestro',s,6);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
  return {render,dispose,at:(t,steady,live)=>cityPose(score,motion,t,steady,live)};
}
