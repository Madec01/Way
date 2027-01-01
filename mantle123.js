import * as T from './three.js';
import {band,smooth} from './flight119.js';
// Each chamber carries its own rest and split vertices. Use the same positions
// for reverse playback and scrubbing, with no simulation history.
export function readMantle(buffer){
 const view=new DataView(buffer), shells=[];
 for(let i=0;i<buffer.byteLength;){
  const n=view.getUint32(i,true),m=view.getUint32(i+4,true),at=view.getFloat32(i+8,true);
  i+=12;
  const g=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(buffer,i,n*8),8);
  g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
  g.setAttribute('openPose',new T.InterleavedBufferAttribute(data,3,3));
  g.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,6));
  i+=n*32;
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,i,m),1));i+=2*m;
  shells.push({g,at});
 }
 return shells;
}
export const zones=[[26.2,29.3,43,47],[36,42,69,75],[50,60,98,106],[81,92,139,145],[116,126,162.14,165.4],[161,165,179,183],[170,176,186,189]];
export async function mantle(scene,lite,basalt){
 const data=await fetch('tracks/myboy/mantle123'+(lite?'-lite':'')+'.bin').then(r=>r.arrayBuffer());
 const rooms=readMantle(data).map(({g,at})=>{
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{stone:{value:basalt},openK:{value:0},ink:{value:new T.Vector4()},fog:{value:new T.Vector3()}},
   vertexShader:`attribute vec3 openPose;uniform float openK;varying vec3 P;varying vec2 V;
   void main(){P=mix(position,openPose,openK);V=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:`uniform sampler2D stone;uniform vec4 ink; uniform vec3 fog;varying vec3 P;varying vec2 V;
   void main(){
    vec3 n=normalize(cross(dFdx(P),dFdy(P)));
    float d=distance(cameraPosition,P),l=dot(n,normalize(vec3(-.6,.65,.41)))*.5+.5;
    float a=texture2D(stone,V*.31).r;
    float b=texture2D(stone,V.yx*vec2(.26,1.6)+a*.13).r;
    float q=V.x+.24*sin(V.y*1.6+V.x*1.18)+.21*a+.052*b;
    float line=abs(fract(q)-.5);
    float rim=1.-smoothstep(.006,.036,line);
    float heat=pow(max(0.,cos(V.y*1.82-ink.x+V.x*.61)),6.);
    vec3 rock=vec3(.044,.018,.074)+vec3(.29,.146,.208)*(a*.85+b*.45)*(.23+.91*l);
    rock+=vec3(.22,.15,.28)*pow(l,9.)*b;
    vec3 ore=mix(vec3(1.,.34,.04),vec3(.64,.62,1.),ink.z);
    rock+=ore*(rim*(.19+ink.y*(.48+heat))+.24*exp(-12.*line)*ink.y);
    gl_FragColor=vec4(mix(rock,fog,.77*smoothstep(14.,74.,d)),1.);
   }`});
  const wall=new T.Mesh(g,mat);wall.frustumCulled=false;scene.add(wall);
  return {wall,at,u:mat.uniforms};
 });
 return (t,s,motion,gain,haze)=>{
  for(let i=0;i<rooms.length;i++){
   const {wall,at,u}=rooms[i],f=band(...zones[i],t);
   wall.visible=f>0;
   if(!wall.visible)continue;
   u.openK.value=spread(i,t,s,at,f);
   u.ink.value.set(t*(1+motion*3),gain*(.18+.48*s.fine+.46*s.keys+.34*s.back+.65*s.kick),band(97,108,119,135,t),0);
   u.fog.value.copy(haze);

  }
 };
}
export function spread(i,t,s,at,f){
 const hit=.32*smooth(at-.55,at,t)+.68*smooth(at,at+.74,t)-.76*smooth(at+.74,at+3,t);
 return hit+.19*s.bass+.14*s.guitar+.09*s.kick+(i===4?8:12)*(1-f);
}
