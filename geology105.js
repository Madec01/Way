// Les orgues, l'anneau et le plancher. Local +Y is the pillar spine;
// the slabs pivot at their outer lip, +X points toward the seam.
import {lavaCurtain} from './magma100.js';
import * as T from './three.js';
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const band=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t));
const stoneCode=`
varying vec3 vLocal;
varying vec3 vWorld;
varying float vCrack;
varying float vPhase;
uniform float time, arc, pressure, quake, flame;
uniform bool pillar;
`;

function rockMaterial(clock, pillar) {
  return new T.ShaderMaterial({
    uniforms:{...clock,pillar:{value:pillar}},
    side:T.DoubleSide,
    vertexShader: `${stoneCode}
      attribute float cleft;
      void main(){
        vCrack=cleft;
        vLocal=position;
        vWorld=(instanceMatrix*vec4(position,1.)).xyz;
        vPhase=atan(instanceMatrix[3].z+5.,instanceMatrix[3].x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader:`${stoneCode}
      uniform sampler2D crust;
      void main(){
        vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        vec2 uv=pillar ? vec2(vLocal.x+vLocal.z*.53,vLocal.y*7.) :
          vec2(vLocal.x*4.+vLocal.y*.42,vLocal.z+vLocal.y*3.27);
        vec3 stone=texture2D(crust,uv*.44).rgb;
        float fault=pow(stone.r,3.);
        float key=max(0.,dot(n,normalize(vec3(.25,.55,-.78))));
        float rim=1.-clamp(dot(n,normalize(cameraPosition-vWorld)),0.,1.);
        vec3 c=mix(vec3(.014,.007,.026),vec3(.11,.12,.19),key);
        c*=.26+stone.r*.7+rim*rim*.69;
        float wave;
        float veins;
        if(pillar){
          float spiral=cos(3.*vPhase+11.*vLocal.y-(time-76.)*3.);
          wave=arc*(.54+.46*spiral);
          veins=pow(max(0.,vLocal.y),6.)+.34*vCrack;
          c+=vec3(.16,.047,.30)*arc*(.26+wave)*rim;
        }else{
          wave=quake;
          veins=.12+vCrack*.67+smoothstep(.75,.99,vLocal.x)*.14;
        }
        float lava=veins*(.08+pressure*.3+wave*1.1)*(.18+fault*1.23);
        c+=flame*vec3(1.,.112,.012)*lava;
        c+=flame*vec3(.36,.44,.093)*smoothstep(.63,1.3,lava);
        gl_FragColor=vec4(mix(c,vec3(.095,.075,.16),.45*smoothstep(12.,60.,length(vWorld-cameraPosition))),1.);
        #include <colorspace_fragment>
      }`
  });
}

function vents(count,lite,clock) {
  const shape=new T.CylinderGeometry(.058,.29,1,lite?5:7,lite?11:20);
  shape.translate(0,.5,0);
  const material=new T.ShaderMaterial({
    uniforms:clock,
    vertexShader:`
      uniform float time;
      varying float local;
      void main(){
        local=position.y;
        vec3 p=position;
        float seed=instanceMatrix[3].z;
        p.xz*=.8+.28*sin(seed+local*17.-time*6.6);
        p.x+=sin(seed*4.+time*4.-local*6.)*local*.18;
        p.z+=local*local*1.37;
        p.y=local*(1.-local*.73);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float local;
      uniform float time;
      void main(){
        float hot=.5+.5*cos(time*7.-local*32.);
        gl_FragColor=vec4(mix(vec3(1.,.035,.001),vec3(1.7,.77,.13),hot*(1.-local)),1.);
        #include <colorspace_fragment>
      }`
  });
  const jets=new T.InstancedMesh(shape,material,count);
  jets.name='Soupiraux';
  jets.frustumCulled=false;
  return jets;
}

// Key times are master seconds. A single scratch pivot and quaternion
// suffice, including after a discontinuity or backtracking in the editor.
function sample(o,rot,clip,t){
  const frames=clip.keys;
  let i=1;
  while(i<frames.length-1 && frames[i][0]<t)i++;
  const a=frames[i-1],b=frames[i],u=smooth(a[0],b[0],t);
  o.position.set(a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2]),a[3]+u*(b[3]-a[3]));
  o.quaternion.fromArray(a,4).slerp(rot.fromArray(b,4),u);
  o.scale.fromArray(clip.scale);
}

export async function geology(scene,lite) {
  const [shapes,crust]=await Promise.all([
    fetch('tracks/myboy/geology105.json').then(r=>r.json()),
    new T.TextureLoader().loadAsync('tracks/myboy/basalt.webp'),
  ]);
  crust.wrapS=crust.wrapT=T.RepeatWrapping;
  const clock={torrent:{value:0},time:{value:0},arc:{value:0},pressure:{value:0},quake:{value:0},flame:{value:1},crust:{value:crust}};
  const columns=rockMaterial(clock,true),shale=rockMaterial(clock,false);
  const groups=[];
  let ventCount=0;
  for(const {id,v,f,hot,clips} of shapes){
    const pillar=id.startsWith('Orgue'),baseCliff=id==='Escarpement';
    const base=new T.BufferGeometry();
    base.setAttribute('position',new T.Float32BufferAttribute(v,3));
    base.setIndex(f);
    const geo=base.toNonIndexed();
    const face=new Float32Array(f.length);
    for(let i=0;i<face.length;i++)face[i]=hot[Math.floor(i/3)];
    geo.setAttribute('cleft',new T.BufferAttribute(face,1));
    const active=clips.filter((_,i)=>!lite || !pillar || i%4!==1);
    const mesh=new T.InstancedMesh(geo,pillar?columns:shale,active.length);
    mesh.name=id;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(const c of active)if(c.socket)ventCount++;
    scene.add(mesh);
    groups.push({mesh,pillar,active,baseCliff});
  }
  const jets=vents(ventCount,lite,clock);
  const falls=lavaCurtain(ventCount+7,lite,clock);
  scene.add(jets,falls);
  const o=new T.Object3D(),q=new T.Quaternion(),vent=new T.Object3D();
  return (t,s)=>{
    const crown=band(74.7,76.45,86.67,90,t);
    const gap=smooth(108.35,110.32,t);
    const shake=band(101.21,101.4,101.75,102.41,t);
    clock.time.value=t;
    clock.arc.value=crown;
    clock.pressure.value=(s.pressure*.47+s.bass*.4+s.kick*.13)*(1-smooth(186,189.13,t));
    clock.quake.value=shake*.62+gap*band(108.3,109,137.4,140.43,t);
    clock.flame.value=s.fire===false?0:1;
    let emitted=0,streams=0;
    const torrent=band(109.13,110.53,137.4,140.43,t)+.33*band(154,159,182,189.13,t);
    const lift=band(108.74,109.52,116.5,119.04,t);
    for(const {mesh,pillar,active,baseCliff} of groups){
      for(let i=0;i<active.length;i++){
        const c=active[i];
        sample(o,q,c,t);
        if(!pillar && !baseCliff)o.position.y+=s.bass*.047;
        o.updateMatrix();
        mesh.setMatrixAt(i,o.matrix);
        if(!c.socket || s.fire===false)continue;
        if(torrent>.006){
          // Preserve the hinge and local axis while the stream fills.
          vent.matrix.copy(o.matrix);
          falls.setMatrixAt(streams++,vent.matrix);
        }
        if(lift<.006)continue;
        vent.position.fromArray(c.socket).applyMatrix4(o.matrix);
        vent.rotation.set(.32*Math.sin(i),o.position.x>0?-.63:.59,0);
        const size=lift*(.38+.51*s.kick+.38*s.snare+.28*s.bass);
        vent.scale.set(size,10*size,size);
        vent.updateMatrix();
        jets.setMatrixAt(emitted++,vent.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    const roux=band(43,45,63,65,t)+band(108.3,109,117,120,t);
    clock.torrent.value=Math.max(torrent,roux);
    if(roux>.006 && s.fire!==false){
      for(const x of [4.96,5.24,5.63]){
        vent.matrix.set(0,0,1,x,-(7.5+7.5*gap),.13,0,8,1.21,.55,0,-7.7,0,0,0,1);
        falls.setMatrixAt(streams++,vent.matrix);
      }
    }
    if(torrent>.006 && s.fire!==false){
      for(const x of [-2.3,-1.7,2.2,2.55]){
        vent.matrix.set(0,0,1,x,-8.6,.24,0,-.725,1.3,1,0,1.8,0,0,0,1);
        falls.setMatrixAt(streams++,vent.matrix);
      }
    }
    falls.count=streams;
    falls.visible=streams>0;
    if(streams)falls.instanceMatrix.needsUpdate=true;
    jets.count=emitted;
    jets.visible=emitted>0;
    if(emitted)jets.instanceMatrix.needsUpdate=true;
  };
}
