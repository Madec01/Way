import * as T from './three.js';
import {sites} from './route105.js';

const rise=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const open=t=>rise(t,82,88)*(1-rise(t,112,118.6));

// Three outcrops remain when the lava lake drains. Local sole plane in
// the prepared GLBs is -0.08 after scaling. The performers never move sites.
export function danceStage(scene,basin,actors){
 const material=new T.ShaderMaterial({
  uniforms:{fire:{value:0},pulse:{value:0}},
  vertexShader:`
    varying vec3 p;
    void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
    varying vec3 p;
    uniform float fire,pulse;
    uniform vec3 footA,footB;
    float shadow(vec3 foot){vec2 d=foot.xz-p.xz;return exp(-dot(d,d)*.78)/(1.+max(0.,foot.y-.85));}
    void main(){
      float r=length(p.xz);
      float a=atan(p.z,p.x);
      float cut=sin(13.*a+sin(5.*a)+.15*p.y);
      float edge=1.-smoothstep(.03,.13,abs(r-5.06+.075*cut));
      float side=1.-smoothstep(-.24,0.,p.y);
      float strata=sin(5.*p.y+3.*cut+sin(11.*a))+sin(19.*p.y+5.*cut);
      float vein=smoothstep(.94,1.,cut)*side*(.6+.25*strata);
      float rim=exp(-6.*abs(p.y+.44))*side;
      float fissure=1.-smoothstep(.0,.04,abs(sin(8.*a+.46*sin(r*4.))*r));
      float ripple=exp(-7.*abs(r-4.58+.18*cut));
      float grain=sin(r*9.+cut)*sin(11.*p.x+sin(4.*p.z));
      vec3 rock=vec3(.044,.045,.086)*(.84+.27*cut+.22*grain+.13*side*strata);
      vec3 lava=vec3(1.,.23,.035)*fire;
      vec3 c=rock+lava*(edge*(.76+pulse)+vein*.82+.16*smoothstep(3.,5.6,r)+rim*.77+ripple*(.12+pulse)+fissure*.35);
      c*=1.-.84*max(shadow(footA),shadow(footB));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 });
 const shelf=new T.CylinderGeometry(5.62,6.45,12,23,1,true).translate(0,-6,0);
 const lid=new T.CircleGeometry(5.62,23).rotateX(-Math.PI/2);
 // Match the polygon orientation of the side faces.
 lid.rotateY(Math.PI/46);
 const plinths=sites.map(([x,y,z],i)=>{
  const feet=[];
  actors[i].traverse(o=>{if(o.isBone&&o.name.startsWith('foot'))feet.push(o)});
  const mat=material.clone();
  mat.uniforms.footA={value:new T.Vector3()};
  mat.uniforms.footB={value:new T.Vector3()};
  const g=new T.Group();
  g.position.set(x,y-8.33,z);
  g.add(new T.Mesh(shelf,mat),new T.Mesh(lid,mat));
  scene.add(g);
  return {g,feet,u:mat.uniforms};
 });
 return (t,s,gain)=>{
  const amount=open(t);
  basin.position.y=-15.3*amount;
  for(const {g,feet,u} of plinths){
   g.visible=amount>0;
   if(!g.visible)continue;
   u.fire.value=s.fire?gain:0;
   u.pulse.value=.34*s.kick+.16*s.guitar;
   feet[0].getWorldPosition(u.footA.value).sub(g.position);
   feet[1].getWorldPosition(u.footB.value).sub(g.position);
  }
  return amount;
 };
}

// Compose the answering phrases from opposite sides, then hold the entire
// triangle of dancers in view throughout the lunges and guitar pickup.
export function danceCamera(camera,t,aspect,mode){
 const amount=open(t);
 if(mode==='off'){
  camera.position.set(1,6.8,27);
  camera.lookAt(0,1.35,-5);
  camera.fov=360/Math.PI*Math.atan(Math.max(.50,.65/aspect));
  camera.updateProjectionMatrix();
  return;
 }
 if(!amount)return;
 const soft=mode==='soft';
 const sweep=soft?0:rise(aspect,1.35,1.77);
 const reply=rise(t,87,92);
 const wide=rise(t,91,97.42);
 const guitar=rise(t,107,111);
 const eye=new T.Vector3((8-16*reply)*(1-wide)*sweep+2.6*sweep*guitar,
  5.2+wide*1.6-5*guitar,22+4*wide-3*guitar);
 const look=new T.Vector3((4-8*reply)*(1-wide)*sweep,1.25+.6*guitar,-5);
 const aim=new T.Matrix4().lookAt(eye,look,camera.up);
 camera.position.lerp(eye,amount);
 camera.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(aim),amount);
 const tan=Math.max(.50+.045*guitar,(.65+(.13+.095*sweep)*(1-wide)+.04*guitar)/aspect);
 camera.fov=T.MathUtils.lerp(camera.fov,360/Math.PI*Math.atan(tan),amount);
 camera.updateProjectionMatrix();
}
