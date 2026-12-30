import {rigMesh,poseRig} from './rig.js';
import {motion,ease} from './cosmos-motion.js';

let data,loading;
export function loadCosmos(){
  return loading??=Promise.all(['tides.json','iris83.json','iris83.bin'].map(async name=>{
    const r=await fetch('tracks/attraction2/'+name);
    if(!r.ok)throw Error(name);
    return name.endsWith('.bin')?r.arrayBuffer():r.json();
  })).then(set=>{data=set}).catch(err=>{loading=null;console.warn('RIFT • cosmos',err)});
}
const head=`#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 bands,pose,camera;
uniform float time,carving;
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
 vec2 p=rot(camera.x)*(uv-.5)*size/size.y;
 p.y-=.14;
 float r=length(p);
 vec2 a=vec2(abs(p.x),p.y);
 float pull=pose.x;
 vec2 end=vec2(.5+pull*.16+pose.y*.12,.02+.12*sin(time*1.6));
 float chord=clamp((a.x-.2)/(end.x-.2),0.,1.);
 float y=mix(.047,end.y,chord)-.092*sin(chord*3.14)*(1.-pull);
 float wire=smoothstep(.22,.26,a.x)*(1.-smoothstep(.97,1.,chord))*exp(-abs(a.y-y)*325.);
 float mass=length((a-end)*vec2(.68,1.));

 vec2 q=rot(.4)*p*4.+time*.026;
 float f=cloud(q)*.55+cloud(q*2.7)*.29+cloud(q*6.9)*.13+cloud(q*17.)*.06;
 vec3 c=vec3(.016,.012,.075)+vec3(.19,.065,.37)*f;
 float aurora=exp(-abs(q.y-time*.026+f*2.-1.)*1.65);
 c+=vec3(.68,.21,.53)*f*aurora+mix(vec3(.33,.1,.65),vec3(.88,.52,.33),pose.w)*exp(-r*3.);
 vec2 cell=p*70.+time*.08;
 c+=smoothstep(.962,1.,hash(floor(cell)))*max(0.,1.-length(fract(cell)-.5)*6.);
 c+=vec3(.99,.74,.5)*wire;
 if(mass<.067)c=vec3(.26,.19,.33)+.45*vec3(1.,.94,1.)*pow(mass/.067,5.);
 color=vec4(c*(.6+.4*smoothstep(-.4,.15,p.y))*camera.y,1.);
}`;
const vertex=head+`
layout(location=0)in vec3 point;
layout(location=1)in vec3 normal;
layout(location=2)in vec3 part;
uniform vec4 joints[180],mount[14],angles[14];
out vec3 N,P;
out float deep,fade;
flat out int surface;
void main(){
 int i=int(part.y)*3;
 mat4x3 M=transpose(mat3x4(joints[i],joints[i+1],joints[i+2]));
 vec4 a=angles[gl_InstanceID],root=mount[gl_InstanceID];
 P=point*.001;vec3 p=M*vec4(P,1.);N=M*vec4(normal,0.);
 p.xz=rot(a.x)*p.xz;N.xz=rot(a.x)*N.xz;
 p.x*=a.y;N.x*=a.y;
 p*=root.w;
 float z=root.z-p.z;
 vec2 v=rot(-camera.x)*(p.xy+root.xy);
 deep=z;fade=a.z;surface=int(part.x);
 gl_Position=vec4(1.55*v.x*size.y/size.x,1.55*v.y+.21*z,.999*z-.12,z);
}`;
const fragment=head+`
in vec3 N,P;
in float deep,fade;
flat in int surface;
out vec4 color;
const vec3 colors[10]=vec3[10](vec3(.036,.015,.077),vec3(.095,.06,.24),vec3(.34,.14,.53),vec3(.54,.32,.94),vec3(.96,.39,.61),vec3(.94,.54,.22),vec3(.99,.78,.62),vec3(.66,.64,.98),vec3(1.,.88,.59),vec3(.36,.9,1.));
void main(){
 vec3 n=normalize(N), l=normalize(vec3(-.6,.8,.42));
 float rim=pow(1.-abs(n.z),2.6);
 float gloss=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),22.);
 vec3 base=colors[surface];
 float fiber=sin(P.y*56.+sin(P.x*12.)*3.+P.z*23.);
 vec3 c=base*(.35+.76*max(0.,dot(l,n))+.055*fiber)+vec3(.21,.22,.52)*rim+gloss*.6;
 c+=max(0.,dot(n,vec3(.7,-.6,.12)))*vec3(.36,.082,.14);
 if(surface>=8)c=base*(.77+.28*bands.y+.14*bands.x);
 color=vec4(mix(vec3(.07,.025,.14),c*camera.y,fade*(1.-smoothstep(20.,68.,deep))),1.);
}`;
export function cosmosMesh(gl,program,skyVertex,veilShader,exposures){
 if(!data)return;
 const [score,models,bytes]=data,eye=rigMesh(gl,models,bytes);
 const cloud=program(skyVertex,sky),u=program(vertex,fragment),veil=program(skyVertex,veilShader),mask=exposures();
 return {dispose(){eye.dispose();for(const obj of [u,cloud,veil])gl.deleteProgram(obj.p)},
 render(t,width,height,m,w,h){
 const s=motion(score,t),aspect=width/height,k=Math.min(1,aspect*.94),lod=m.compact?'Low':'';
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clear(gl.DEPTH_BUFFER_BIT);
 for(const p of [cloud,u]){
 gl.useProgram(p.p);gl.uniform2f(p.size,width,height);
 gl.uniform1f(p.time,t);gl.uniform4f(p.bands,s.kick,s.bass,s.synth,s.air);
 gl.uniform4f(p.pose,s.tension,s.split,s.bud,s.bloom);
 gl.uniform4f(p.camera,0,.4+.6*ease(t,0,29),0,0);
 if(p===cloud)gl.drawArrays(gl.TRIANGLES,0,3);
 }
 gl.enable(gl.DEPTH_TEST);
 const z=11+4*s.split;
 for(const name of ['core','orbits','blades','lids','crown']){
 eye.place(0,.66,z,k);eye.draw(u,name+lod,s);
 }
 gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
 if(m.foreground?.length){
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.useProgram(veil.p);gl.uniform2f(veil.size,width,height);
 gl.uniform1fv(veil.shade,mask(m.foreground,t,w,h));gl.drawArrays(gl.TRIANGLES,0,3);
 gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);
 }
 }};
}
