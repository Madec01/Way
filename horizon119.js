import {vents} from './crests123.js';
import * as T from './three.js';
import chunks from './basin119.js';
import {smooth,band} from './flight119.js';
const {sin,cos,PI}=Math;
export const v=(...a)=>new T.Vector3(...a);
const shared=`
uniform sampler2D basalt, magma, embers;
uniform float frameWidth,time, shine, dawn, dusk, clouds, ice, charge, fever;
uniform vec3 sun, haze;
varying vec3 P,N,Q;
varying vec2 V;
vec3 lava(float x){
 return vec3(1.,.091,.011)*x+pow(max(0.,x),3.)*vec3(.48,.29,.035);
}
float swirl(vec2 p){
 float a=texture2D(basalt,p).r;
 float b=texture2D(magma,p*1.52+.24*a).r;
 return .66*a+.45*b;
}
`;
const sky=`
 vec3 d=normalize(P-cameraPosition);
 float h=max(.0,d.y);
 vec2 p=d.xz/(abs(d.y)+.24)*.22+vec2(.007*time,.0);
 float m=swirl(p+sin(p.yx*6.+time*.092)*.041);
 float dist=length(d-sun);
 float halo=exp(-dist*3.3);
 vec3 base=mix(vec3(.115,.05,.16),vec3(.31,.18,.38),dawn);
 vec3 c=mix(haze,base,smoothstep(-.08,.56,h+.11*(m-.4)));
 c+=vec3(.39,.14,.088)*m*(.4+1.6*halo);
 c+=vec3(.95,.44,.12)*(halo*.68+1.-smoothstep(.096,.099,dist+.013*m))*(.47+.6*dawn);
 c=mix(c,vec3(.83,.43,.27)*m+.29*haze,smoothstep(.35,.91,m)*.68);
 gl_FragColor=vec4(c+vec3(1.,.75,.41)*dawn*(1.-smoothstep(.068,.074,dist)),1.);
`;
const ground=`
 vec2 p=P.xz*.019;
 float a=swirl(p+.006*time);
 float b=swirl(p*2.7+.2*a-.014*time);
 float l=smoothstep(.47,.89,a*.63+b*.5);
 vec3 hot=mix(vec3(.092,.048,.095)+a*.13,lava(1.13+.34*b)*(.56+.42*shine),l);
 vec3 sky=mix(vec3(.21,.105,.23),vec3(.85,.51,.31),a*.8+b*.34);
 sky+=smoothstep(.46,.79,a)*vec3(.32,.22,.13);
 sky+=vec3(.22,.14,.08)*smoothstep(.42,.82,swirl(p*3.+.01*time));
 vec3 c=mix(hot,sky*(1.-.33*dusk),clouds);
 gl_FragColor=vec4(mix(c,haze,smoothstep(14.,104.,length(P-cameraPosition))),1.);
`;
const rock=`
 float r=texture2D(basalt,P.xz*.061+P.y*.038).r;
 float m=texture2D(magma,P.xy*.055+P.z*.033).r;
 float light=dot(normalize(N),normalize(vec3(.7,.44,-.21)))*.5+.5;
 float vein=abs(sin(atan(Q.x+.001,Q.z)*13.+Q.y*3.+r*5.+m*.55));
 float gold=(1.-smoothstep(.0,.15,vein))*smoothstep(.27,.96,Q.y+m*.5);
 vec3 c=vec3(.048,.031,.083)+r*vec3(.31,.175,.19)*(.35+light);
 c+=lava(.5+.53*gold+.47*smoothstep(.65,1.08,Q.y))*shine*(.13+gold*.88)*(.54+charge);
 c+=light*vec3(.21,.088,.05)*(.38+dawn);
 gl_FragColor=vec4(mix(c,haze,smoothstep(8.,103.,length(P-cameraPosition))*.96),1.);
`;
const fire=`
 vec2 q=V;
 float u=q.x-.5;
 float wave=sin(q.y*9.+time*3.+P.z)*.10*q.y;
 vec2 p=vec2(u+wave,q.y-time*.72);
 float a=texture2D(basalt,p*vec2(1.3,.61)).r;
 float b=texture2D(magma,vec2(p.x*1.3,p.y*.53+time*.1)).r;
 float tongues=texture2D(embers,vec2(q.x+wave,q.y*.76+.09*a)).r;
 float f=(.34+.5*tongues+.19*a+.22*b-.82*abs(u+wave)-q.y*.77);
 float alpha=smoothstep(0.,.17,q.y)*smoothstep(.035,.36,f)*(1.-smoothstep(.31,.5,abs(u)))*(1.-smoothstep(.62,1.,q.y));
 vec3 c=mix(lava(max(0.,f*1.8)),vec3(.21,.47,1.2)*f*2.,ice);
 gl_FragColor=vec4(c*shine,alpha*(.54+.46*smoothstep(.1,.45,abs(gl_FragCoord.x/frameWidth-.5))));
`;
export async function landscape(scene,lite){
 const base='tracks/myboy/';
 const load=async file=>{
  const map=await new T.TextureLoader().loadAsync(base+file+'.webp');
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
 };
 const [buf,basalt,magma,embers]=await Promise.all([fetch(base+'basin119.bin').then(r=>r.arrayBuffer()),load('basalt'),load('melt'),load('embers')]);
 const vars={frameWidth:1,time:0,shine:1,dawn:0,dusk:0,clouds:0,ice:0,charge:0,fever:0,sun:v(),haze:v(),basalt,magma,embers};
 const uniforms=Object.fromEntries(Object.entries(vars).map(([k,value])=>[k,{value}]));
 function paint(body,flags={}){
  return new T.ShaderMaterial({uniforms,side:T.DoubleSide,...flags,vertexShader:shared+`
   void main(){
    V=uv; Q=position;mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
     m=m*instanceMatrix;
    #endif
    P=(m*vec4(position,1.)).xyz;N=mat3(m)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,fragmentShader:shared+'void main(){'+body+'}'});
 }
 const mesh=(g,m)=>{const a=new T.Mesh(g,m);scene.add(a);return a};
 const dome=mesh(new T.SphereGeometry(195,28,14),paint(sky,{side:T.BackSide,depthWrite:false}));
 dome.renderOrder=-2;
 const sea=mesh(new T.PlaneGeometry(370,370),paint(ground));
 sea.rotation.x=-PI/2;
 function geo(name){
  const [offset,num]=chunks[name],g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,offset,num*3),3));
  g.computeVertexNormals();
  return g;
 }
 function batch(g,m,count){
  const a=new T.InstancedMesh(g,m,count);a.frustumCulled=false;scene.add(a);a.count=0;return a;
 }
 const stone=paint(rock);
 const high=batch(geo('Bifide'),stone,4),far=batch(geo('Lointain'),stone,62);
 const debris=batch(geo('Ecaille'),stone,lite?42:88);
 const jets=batch(new T.PlaneGeometry(1,1).translate(0,.5,0),paint(fire,{transparent:true,blending:T.AdditiveBlending,depthWrite:false}),46);
 const pivot=new T.Object3D();
 function place(b,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  pivot.position.set(x,y,z);pivot.rotation.set(rx,ry,rz);pivot.scale.set(w,h,d);pivot.updateMatrix();
  b.setMatrixAt(b.count++,pivot.matrix);
 }
 // World-space ash wraps in a camera-centred volume. The reversal
 // at the first floor fracture depends on seconds, not frame history.
 const motes=new T.BufferGeometry(),dust=new Float32Array((lite?160:440)*3);
 for(let i=0;i<dust.length;i++)dust[i]=Math.sin(i*45.53)*678.07%1*17;
 motes.setAttribute('position',new T.BufferAttribute(dust,3));
 const ash=new T.Points(motes,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   blending:T.AdditiveBlending,vertexShader:shared+`
 void main(){
   vec3 drift=vec3(sin(position.z+time)*1.3,-.48*time+3.8*max(0.,time-27.5),0.);
   vec3 p=mod(position+drift-cameraPosition+17.,34.)-17.;
   P=p;
   gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
   gl_PointSize=clamp(23./max(.1,gl_Position.w),1.,4.);
 }`,fragmentShader:shared+`
 void main(){float a=(1.-smoothstep(.08,.51,length(gl_PointCoord-.5)))*shine;
 gl_FragColor=vec4(vec3(1.,.51,.19),a*(1.-smoothstep(6.,17.,length(P)))*(.42+charge)*(1.-clouds));}`}));
 ash.frustumCulled=false;scene.add(ash);
 // Broken silhouettes in the valley and beyond the lake.
 const ridges=[[-34,-68,-59,18,42],[33,-74,-74,26,38],[43,-73,-94,20,45],
 [-47,-69,-104,22,51],[38,-80,-154,22,47],[-38,-74,-165,20,40],[-24,-82,-219,21,54],[41,-89,-232,29,60]];
 const sun=v();
 function update(t,s,camera,motion,gain){
  const eye=camera.position;
  uniforms.frameWidth.value=camera.userData.width;
  const dawn=smooth(183.75,190.4,t),dusk=smooth(189,202,t);


  const tide=band(65,70,105,109,t);
  const lift=smooth(167,171,t);
  sun.set(.17+.16*sin(.081*t),.17+.025*dawn,-1).normalize();
  vars.haze.set(.61-.37*tide+.13*dawn+.26*s.air,.161+.054*tide+.29*dawn,.124+.211*tide+.24*dawn);
  vars.haze.lerp(v(.075,.035,.126),Math.max(1-smooth(42,48,t),.86*band(108,115,163,167,t),dusk*.56));
  vars.haze.lerp(v(.075,.13,.24),.83*band(96,102,124,134,t));
  ash.visible=gain>0&&t<169;
  uniforms.time.value=t*(.34+.66*motion);
  uniforms.dawn.value=dawn;uniforms.dusk.value=dusk;
  uniforms.shine.value=gain;uniforms.ice.value=band(98,102,111,118,t);
  uniforms.clouds.value=lift;uniforms.charge.value=.15*s.keys+.32*s.kick+.38*s.pressure+.24*s.bass;
  dome.position.copy(eye);
  sea.position.set(eye.x,-62-41*smooth(91,97,t)+101*lift*lift-22*band(165,170,187,190,t),eye.z);
  sea.visible=t>39;
  for(const a of [high,far,debris,jets])a.count=0;
  function peak(x,y,z,w,h,ang=0,tip=0){
    const dist=Math.hypot(x-eye.x,z-eye.z);
    if(dist>112||far.count>=62)return;
    const use=!lite&&dist<38&&high.count<4;
    place(use?high:far,x,y,z,w,h,w*.85,ang,x*.37,tip);
  }
  const fireAt=(x,y,z,w,h)=>{
   if(gain>0&&jets.count<46&&Math.hypot(x-eye.x,z-eye.z)<88)
    place(jets,x,y,z,w,h,1,0,Math.atan2(eye.x-x,eye.z-z));
  };
  if(t>38 && t<164){
   // Only the two breaches and the lake see distant outcrops.
   for(const [x,y,z,w,h] of ridges)peak(x,y,z,w,h);
   peak(23,-64,-99,19,33);
   peak(-31,-64,-126,24,44);
   for(let i=0;i<8;i++){
    const a=PI*i/4;
    fireAt(9*cos(a),-52,-16+9*sin(a),3,9+12*s.bass);
   }
   fireAt(-24,-62,-71,9,24+6*s.guitar);
  }
  if(t<33)for(let i=0;i<6;i++)fireAt(i%2?-6:6,-6,9-i*5,2,2+5*s.pressure);
  if(t>=108&&t<143){
   for(let i=0;i<debris.instanceMatrix.count;i++){
    const z=-232-i*(lite?2.9:1.39);
    if(Math.abs(z-eye.z)>64)continue;
    const u=smooth(108.21,114+i*.14,t),side=i%2?-1:1;
    const a=i*2.4+side*(u*PI+motion*.32*t+.46*s.synth+.3*s.strings);
    const r=10+5*cos(i*.86)+4*(1-u);
    const x=sin(a)*r,y=-73+cos(a)*r;
    const size=.5+u*(1.9+.5*sin(i)+.33*s.snare);
    place(debris,x,y,z,size,size*1.24,size,cos(i),i,-a);
   }
  }
  for(let i=0;i<12;i++){
   const a=PI*i/6;
   fireAt(15*cos(a),-81,-365+11*sin(a),3,5+8*band(155,162.14,164,168,t)+s.kick*2);
  }
  if(t>163){
   for(let i=0;i<12;i++){
    const side=i%2?-1:1, z=-388-12*i;
    const fall=smooth(170+i*.58,172.5+i*.58,t);
    peak(side*(21+6*sin(i*1.82)+fall*7),-23,z,16,43+9*cos(i*2)-fall*17,0,-side*fall*.54);
   }
   for(const [at,x,y,z,w] of vents){
    if(Math.abs(z-eye.z)>100)continue;
    const e=t-at,burst=band(-.026,0,.19,1.22,e),load=band(-1.28,0,.02,1.2,e);
    const sink=smooth(188,190.4,t);
    const height=y+20+load*1.4-sink*38;
    peak(x,-20-38*sink,z,w,height+38*sink);
    if(e< -1.28||e>2)continue;
    fireAt(x,y-4-38*sink,z+w*.15,w*(.37+.65*burst),3*load+burst*17);
    for(let i=0;i<8;i++){
     const a=i*2.4, dt=Math.max(0,e+.038),r=dt*(4+2*sin(i));
     const h=y-38*sink+dt*(13+i)-dt*dt*14, k=.25+burst*.42;
     if(debris.count<debris.instanceMatrix.count)place(debris,x+r*cos(a),h,z+r*sin(a),k,k*1.6,k,dt*4,a,dt*3);
     if(i%2===0)fireAt(x+r*cos(a),h-1,z+r*sin(a),k*3,burst*4);
    }
   }
  }
  for(const a of [high,far,debris,jets]){a.visible=!!a.count;a.instanceMatrix.needsUpdate=a.visible}
  return sun;
 }
 return {update,geo,batch,basalt,haze:vars.haze};
}
