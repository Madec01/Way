// Six authored asset groups, one draw per group. Blender object pivots and
// sampled pose channels live in a compact RGBA32F transform palette.
import * as T from './three.js';
const vertexShader=`
 attribute float joint;
 attribute vec4 ore;
 uniform sampler2D pose;
 varying vec3 P,L;
 varying vec4 pigment;
 void main(){
  int i=int(joint);
  mat4 m=mat4(texelFetch(pose,ivec2(0,i),0),texelFetch(pose,ivec2(1,i),0),
              texelFetch(pose,ivec2(2,i),0),texelFetch(pose,ivec2(3,i),0));
  pigment=ore;
  L=position;
  vec4 p=modelMatrix*m*vec4(position,1.);
  P=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }
`;
const fragmentShader=`
 varying vec3 P,L;
 varying vec4 pigment;
 uniform float heat,clock,mirror,mapped;
 uniform sampler2D stone;
 void main(){
  vec3 n=normalize(cross(dFdx(P),dFdy(P)));
  vec3 v=cameraPosition-P;
  float d=length(v);
  v/=max(d,.001);
  vec3 ref=reflect(-v,n);
  float facet=.5+.5*dot(n,normalize(vec3(.5,.8,.25)));
  float rim=pow(1.-abs(dot(n,v)),3.);
  vec3 rock=pigment.rgb;
  float mineral=sin(L.y*10.+2.*sin(L.z*2.+L.x+.5*L.y))+sin(L.y*35.+3.5*sin(L.z+L.y));
  vec3 c=rock*(.48+facet*1.3+mineral*.12)*vec3(1.,.72,.66);
  c+=vec3(.24,.041,.013)*max(.0,-ref.y)*(.24+.67*heat);
  c+=vec3(.47,.37,.31)*pow(max(.0,dot(ref,normalize(vec3(-.25,.84,-.56)))),16.);
  c+=vec3(.21,.105,.067)*rim;
  float current=sin(2.5*P.y+P.x+P.z*.85-clock*4.);
  vec2 uv=vec2(L.x+.51*L.y+.7*L.z,L.y+.63*L.z-.3*L.x)*.095;
  float grain=mix(.47,texture2D(stone,uv).r,mapped);
  c*=.39+grain*.82;
  c+=pigment.a*rock*(.52+grain*.43+mineral*.15+current*.22)*heat*1.44;
  if(pigment.a>.77&&pigment.a<.84 && P.y< -34. && P.z < -24. && P.z > -29.){
   vec2 flow=vec2(P.x*.24,(P.y+clock*5.)*.08);
   float river=mix(.5,texture2D(stone,flow).r,mapped);
   c=vec3(.18,.014,.006)+vec3(1.,.165,.025)*river*river*1.72*(.24+heat);
  }
  float opacity=1.;
  if(mirror>.0 && pigment.a==.0 && pigment.b>.26){
   c=vec3(.105,.14,.2)+vec3(.32,.23,.14)*rim+mineral*.011;
   opacity=mirror;
  }
  float fog=1.-exp(-d*d*.00026);
  if(d>92.)discard;
  gl_FragColor=vec4(mix(c,vec3(.16,.047,.044),fog),opacity);
  #include <colorspace_fragment>
 }
`;
const matrix=new T.Matrix4(),a=new T.Quaternion(),b=new T.Quaternion(),p=new T.Vector3(),scale=new T.Vector3();
const smooth=(a,b,t)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};
const lerp=(a,b,u)=>a+(b-a)*u;
function sample(keys,t,signal,s,reduced){
 let i=0;
 while(i+2<keys.length&&keys[i+1][0]<t)i++;
 const A=keys[i],B=keys[i+1]||A,u=Math.min(1,Math.max(0,(t-A[0])/(B[0]-A[0]||1)));
 p.set(lerp(A[1],B[1],u),lerp(A[2],B[2],u),lerp(A[3],B[3],u));
 scale.set(lerp(A[8],B[8],u),lerp(A[9],B[9],u),lerp(A[10],B[10],u));
 a.fromArray(A,4).slerp(b.fromArray(B,4),u).normalize();
 const amp=reduced?.25:1;
 if(signal==='heart')scale.multiplyScalar(1+amp*(.13*s.kick+.07*s.bass)*(1-smooth(140.43,145,t)));
 if(signal==='vortex')scale.multiplyScalar(1+amp*(.12*s.contour+.09*s.synth)*(1-smooth(137.4,140,t)));
 if(signal==='feather')p.y+=amp*(.51*s.lead+.13*s.hat);
 if(signal==='breath')p.y+=amp*.24*s.bass;
 if(signal==='crust')p.y+=amp*.14*s.pressure;
 if(signal==='collision')p.y+=amp*.31*s.snare;
 if(signal==='socket')p.y+=amp*(.21*s.guitar+.18*s.fine);
 return matrix.compose(p,a,scale);
}
export function unpackStrata(bytes){
 const len=new DataView(bytes).getUint32(0,true);
 const sections=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,len)));
 const parts={},out={},sockets=[new T.Vector3(),new T.Vector3()];
 let start=len+4;
 for(const [name,[count,rows,size]] of Object.entries(sections)){
  const g=new T.BufferGeometry();
  const packed=new Int16Array(bytes,start,size*6);
  const positions=new Float32Array(size*3),joints=new Uint16Array(size),colors=new Uint8Array(size*4);
  const raw=new Uint8Array(bytes,start,size*12);
  for(let i=0;i<size;i++){
   for(let j=0;j<3;j++)positions[3*i+j]=packed[6*i+j]/384;
   joints[i]=packed[6*i+3];
   for(let j=0;j<4;j++)colors[4*i+j]=raw[12*i+8+j];
  }
  g.setAttribute('position',new T.BufferAttribute(positions,3));
  g.setAttribute('joint',new T.BufferAttribute(joints,1));
  g.setAttribute('ore',new T.BufferAttribute(colors,4,true));
  start+=size*12;
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,start,count).slice(),1));
  start+=(count+(count&1))*2;
  const floats=new Float32Array(rows.length*16);
  const texture=new T.DataTexture(floats,4,rows.length,T.RGBAFormat,T.FloatType);
  const uniforms={stone:{value:null},mapped:{value:0},pose:{value:texture},clock:{value:0},heat:{value:1},mirror:{value:0}};
  const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide,transparent:name==='lake',depthWrite:name!=='lake'});
  m.forceSinglePass=true;
  const mesh=new T.Mesh(g,m);
  mesh.name=name;mesh.frustumCulled=false;
  parts[name]={rows,texture,floats,uniforms};
  out[name]=mesh;

 }
 out.bindStone=texture=>{
  for(const name in parts){
   parts[name].uniforms.stone.value=texture;
   parts[name].uniforms.mapped.value=texture?1:0;
  }
 };
 out.socket=side=>out.prison.localToWorld(sockets[side<0?0:1].clone());
 out.update=(t,s,reduced,dark=false,gain=1)=>{
  for(const name in parts){
   if(!out[name].visible && name!=='prison')continue;
   const {rows,texture,floats,uniforms}=parts[name];
   uniforms.heat.value=dark?0:gain*(.58+s.kick*.33+s.pressure*.55);
   uniforms.clock.value=t*(reduced?.24:1);
   uniforms.mirror.value=name==='lake'?.14+.78*smooth(108.21,110,t):0;
   for(let i=0;i<rows.length;i++){
    const [tag,signal,keys]=rows[i];
    sample(keys,t,signal,s,reduced).toArray(floats,i*16);
    if(signal==='socket')sockets[tag==='West'?0:1].copy(p);
   }
   texture.needsUpdate=true;
  }
 };
 out.dispose=()=>{
  for(const name in parts){
   parts[name].texture.dispose();
   out[name].geometry.dispose();
   out[name].material.dispose();
   out[name].removeFromParent();
  }
 };
 return out;
}
export async function createStrata(lite){
 const url=new URL('./tracks/myboy/strata119'+(lite?'-lite':'')+'.bin',import.meta.url);
 const file=await fetch(url);
 if(!file.ok)throw Error('Strata · '+file.status);
 return unpackStrata(await file.arrayBuffer());
}
