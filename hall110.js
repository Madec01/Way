// The foundry. One instanced draw per linked assembly from offline/hall110.py.
import * as T from './three.js'

const { sin, cos, PI, exp } = Math
const clamp = x => Math.max(0, Math.min(1, x))
function ramp(x,a,b) {
  const v=clamp((x-a)/(b-a))
  return v*v*(3-2*v)
}
function sample(values,q) {
  const f=clamp(q)*128, i=Math.min(127,Math.floor(f))
  return values[i]+(f-i)*(values[i+1]-values[i])
}

// Broad, cool skylights and warm grazing reflections. The lighting lives in
// world space so the rolling metal still catches the light with glow off.
function steel(background) {
  return new T.ShaderMaterial({
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), score:{value:new T.Vector4()}, show:{value:new T.Vector4()}, horizon:{value:background?.isColor ? background.clone().convertLinearToSRGB() : new T.Color(.08,.14,.21)} },
    fog:true,
    vertexShader:`
      attribute vec3 pigment;
      attribute float kind;
      attribute float stripe;
      uniform vec4 score,show;
      attribute vec2 coverage;
      varying vec2 mask;
      varying vec3 paint;
      #include <fog_pars_vertex>
      void main() {
        mask=coverage;
        vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
        vec4 mvPosition=viewMatrix*world;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        vec3 n=mat3(modelMatrix*instanceMatrix)*normal;
        vec3 eye=normalize(cameraPosition-world.xyz);
        vec3 refl=reflect(-eye,n);
        float sky=.26+.25*dot(n,vec3(-.44,.68,.57));
        float fill=.18*max(0.,dot(n,normalize(vec3(-world.x,1.3-world.y,2.))));
        float band=pow(abs(dot(refl,normalize(vec3(.39,.89,.24)))),10.);
        float gleam=pow(abs(refl.x),16.);
        float tint=score.x;
        vec3 alloy=mix(pigment,pigment*vec3(1.48,.78,.62),tint);
        if (kind==5.) alloy=mix(alloy,vec3(.62,.042,.148),tint);
        float wave=sin(world.z*.43+world.y*.31+score.w);
        float scan=pow(max(0.,cos(world.z*.25-score.w*2.)),26.);
        if(kind==9.) alloy=mix(vec3(.24,.48,.54),alloy,tint);
        paint=alloy*(sky+fill+.06*wave)*vec3(.79,.92,1.07);
        paint+=(.58*band+.22*gleam)*(.11+alloy.g)*mix(vec3(.45,.77,1.),vec3(1.,.75,.56),tint);
        if(kind==4.){
          // A painted registration stripe identifies the same segment overhead.
          if(stripe>.5) paint+=mix(vec3(.02,.22,.28),vec3(.48,.08,.03),tint);
          paint+=vec3(.02,.16,.23)*scan*score.y;
        }
        if(kind==11.){
          float edge=pow(1.-abs(dot(eye,n)),2.);
          paint=mix(vec3(.08,.14,.23),vec3(.48,.22,.11),tint)*(.34+.32*wave);
          paint+=edge*mix(vec3(.12,.28,.5),vec3(.52,.14,.25),tint);
          paint+=vec3(.04,.31,.48)*pow(abs(refl.y),8.)*score.y;
          paint+=vec3(.85,.76,.53)*pow(abs(sin(refl.y*8.+refl.x*4.)),12.)*(.16+.42*score.y);
        }
        if(kind==6.||kind==7.){
          vec3 lamp=kind==7.? pigment:mix(pigment,mix(vec3(.15,.83,1.),vec3(1.,.096,.34),smoothstep(-.4,.4,wave)),tint);
          paint=lamp*(.36+score.y*(.38+.26*score.z+.16*wave+.34*scan));
        }
        // Opposing banks take turns playing the coloured light phrases.
        float side=sin(world.z*.23+world.x*.32+world.y*.31+score.w*.83);
        vec3 cool=mix(vec3(.015,.68,1.),vec3(.11,1.,.51),show.y);
        vec3 hot=mix(vec3(1.,.21,.018),vec3(1.,.018,.33),show.y);
        vec3 dye=mix(cool,hot,smoothstep(-.36,.36,side));
        dye=mix(dye,vec3(.43,.055,1.),show.y*(1.-smoothstep(.0,.39,abs(side))));
        float panel=(kind==4.||kind==5.||kind==8.||kind==9.)?1.:.19;
        float neon=(kind==6.||kind==7.)?1.:0.;
        paint=mix(paint,dye*(.54+.46*score.y),neon*show.x);
        paint+=show.x*dye*(.052+.22*panel+.18*neon)*(.64+.36*wave)*(.6+.4*score.y);
        // Sweeping caustics from the mirror ball on the real trusses.
        vec3 ray=normalize(world.xyz-vec3(0.,3.7,cameraPosition.z-8.));
        float spoke=sin(13.*ray.x+9.*ray.y+score.w*1.6);
        float glint=pow(abs(spoke),14.)*pow(abs(cos(world.z*.86+score.w*1.2)),6.);
        paint+=show.z*glint*(dye+.36)*(.52+show.w);
      }`,
    fragmentShader:`
      varying vec3 paint;
      uniform vec3 horizon;
      varying vec2 mask;
      #include <fog_pars_fragment>
      void main(){
        if(mask.x>0.||mask.y<1.){
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          if(noise<mask.x||noise>=mask.y)discard;
        }
        gl_FragColor=vec4(paint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        #ifdef USE_FOG
        gl_FragColor.rgb=mix(gl_FragColor.rgb,horizon,smoothstep(29.,48.,vFogDepth));
        #endif
      }`
  })
}

export async function createHall(scene,lite=false) {
  const response=await fetch(new URL('./tracks/roboticdancebattle/hall.json',import.meta.url))
  if (!response.ok) throw Error('Hall 110 '+response.status)
  const {models,palette,curves,expansion}=await response.json()
  const paints=palette.map(h=>new T.Color('#'+h))
  const material=steel(scene.background), parts={}, matrix=new T.Matrix4()
  for (const [name,[data,indices]] of Object.entries(models)) {
    const pos=[],norm=[],pigment=[],kind=[]
    for (let i=0;i<data.length;i+=7) {
      for (let j=i;j<i+3;j++) {
        pos.push(data[j]*.001)
        norm.push(data[j+3]/127)
      }
      const k=data[i+6]
      kind.push(k)
      pigment.push(...paints[k].toArray())
    }
    const geo=new T.BufferGeometry()
    for (const [key,array] of Object.entries({position:pos, normal:norm, pigment, kind}))
      geo.setAttribute(key,new T.Float32BufferAttribute(array,key==='kind'?1:3))
    geo.setIndex(indices)
    const limit=name==='roller'||name==='axle'?128:64
    geo.setAttribute("coverage",new T.InstancedBufferAttribute(new Float32Array(limit*2),2))
    const stripe=new Float32Array(limit)
    if (name==='arch'||name==='span') for(let i=0;i<limit;i+=8) stripe[i]=1
    geo.setAttribute('stripe',new T.InstancedBufferAttribute(stripe,1))
    const mesh=new T.InstancedMesh(geo,material,limit)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    mesh.name='Atelier · '+name
    mesh.frustumCulled=false
    scene.add(mesh)
    parts[name]=mesh
  }
  const batches=Object.values(parts)
  // Tangential x, radial y. Rotate on the part's own pin after seating it.
  let detail=1,full=1,horizon=1;
  function put(mesh,z,a,x=0,y=0,pin=0,tilt=0) {
    const u=a+pin, c=cos(u), b=sin(u), h=cos(tilt), v=sin(tilt)
    matrix.set(c,-b*h,b*v,x*cos(a)-y*sin(a),
               b,c*h,-c*v,1.3+x*sin(a)+y*cos(a),
               0,v,h,z,0,0,0,1)
    // Complementary masks replace the detailed arch with its distant silhouette.
    const span=mesh===parts.span
    const fine=mesh===parts.arch||mesh===parts.wheel||mesh===parts.bolt
    mesh.geometry.attributes.coverage.setXY(mesh.count,span?full:0,span?horizon:fine?full:detail)
    mesh.setMatrixAt(mesh.count++,matrix)
  }
  const angles=new Float64Array(15)
  function update(t,s,z=-3*t) {
    for(const mesh of batches) mesh.count=0
    const motion=s.motion??1, kick=s.kick??0, beat=s.beat??0
    const copper=.42*ramp(t,44.968,54)+.28*ramp(t,111.928,120)+.3*ramp(t,149,157)
    const still=(1-ramp(t,65,66)+ramp(t,74.73,75))*(1-ramp(t,100.9,101.24)+ramp(t,111.928,112.3))*
      (1-ramp(t,136.7,137.493)+ramp(t,141.66,142))*(1-ramp(t,170.4,170.86)+ramp(t,172.5,173))*(1-ramp(t,182,183.7))
    const colour=.29*ramp(t,13,30)+.33*ramp(t,41,46)+.25*ramp(t,73,81)+.13*ramp(t,109,112);
    material.uniforms.show.value.set(colour,ramp(t,79,141),ramp(t,152.8,156.492)*(1-ramp(t,182,185))*(s.glow??1),s.synth??0);
    material.uniforms.score.value.set(copper,s.glow??1,kick*still,Math.min(t,183.7)*motion)
    for(let i=0;i<15;i++) {
      const [a,b,values]=curves[i]
      angles[i]=sample(values,(t-a)/(b-a))*motion
    }
    const [claw,jaw,shell,,left,right,bridge,rose,arena,swap,tier,crown,floor,prism,exit]=angles
    const blast=sample(expansion,(t-132.495)/4.998)*motion
    const free=ramp(t,111.928,112.9)*motion, open=ramp(t,156.492,158.6)*motion
    const fly=2*PI*ramp(t,48.46,52.18)
    const curtain=ramp(t,149,152.815)*motion
    const opening=ramp(t,156.492,159)*motion
    const handstand=ramp(t,130.3,131)*(1-ramp(t,134.12,134.65))*motion
    const roll=Math.min(beat,126)*1.35*motion
    const row=(t-59.99)/4.19
    const contacts=[13.069,13.3,30.42,30.66,54.5,54.75,156.492,156.77,171.57,171.81]
    const base=Math.floor(-z/12)
    for(let n=base;n<=base+(lite?5:6);n++) {
      const plane=-12*n, d=z-plane
      const range=lite?24:40, switchAt=lite?17:30;
      horizon=1-ramp(d,lite?38:50,lite?48:60)
      detail=1-ramp(d,range-6,range)
      full=1-ramp(d,switchAt-2,switchAt+2)
      const near=detail>0, spin=n%2?left:right
      const mount=jaw+shell+spin+bridge+arena+swap+crown+exit
      const spiral=ramp(t,141.66,151)*(.21*n%(.5*PI))*motion
      const wave=sin(n*1.38+beat*PI*.5)*still*motion
      let thump=0
      for(const contact of contacts) {
        const delta=t-contact-Math.max(0,d-8)*.026
        thump+=exp(-100*delta*delta)
      }
      for(let j=0;j<8;j++) {
        const a=j*PI/4, side=j%2?1:-1
        const lag=motion*.13*sin(arena)*side
        const angle=a+mount+lag
        const lift=blast*(j%2?1.45:1)+open*2.6
        const reach=2.2*sin(PI*ramp(t,111.928,112.9))*motion
        const far=full===0
        const shoeRoll=motion*(s.synth??0)*wave*.16
        if(near && d> -6) put(parts.gallery,plane,a+crown+exit)
        if(d> -6 && full<1) put(parts.span,plane,angle,0,-lift)
        if(d> -6 && full>0) put(parts.arch,plane,angle,0,-lift)

        if (!near) continue
        if(d> -1.5 && (j%2===0 || n%3===0 && !lite)) {
          const index=motion*(.28*wave+.34*thump+.21*kick*still)
          const lock=handstand
          put(parts.shoe,plane,angle,0,-7.97-lift+index*(1-lock)+.4*lock,shoeRoll*(1-lock))
          if(!far) for(const k of [-1,1]) put(parts.bolt,plane,angle,k*(2.76+free*2.4+reach),-9-lift-free*1.8)
        }
        if(j%2===0 && d>1 && !far) {
          const wind=(Math.min(beat,98)*.23+fly)*motion
          put(parts.wheel,plane+1.35,angle,0,-9.6-lift,wind*(j%4===0?1:-1))
        }
        if(d> -3 && (n%3===1 || (n>=25&&n<=28) || n>=38)) {
          const fold=side*(.66+.22*wave)*(1-ramp(t,96.6,101.24)+ramp(t,110,112))
          put(parts.fork,plane-3,a+claw+rose+prism+exit,0,-10.65-lift+open*2.4,fold*motion)
        }
        if(n>=38 && j%2===1){
          put(parts.petal,plane-6,a+crown+prism+exit,0,-12.1+curtain*4.5-opening*2,side*(1-curtain)*1.3*motion)
        }
        if(d> -10 && j%2===0 && (!lite||j%4===0)) {
          const axis=a+shell+spin+bridge+tier+spiral+floor+exit
          if(n*4<110 && (j%4===0||n%2)) {
            for(let k=0;k<5;k++) {
              const hinge=sample(curves[3][2],row-.46*k/4.19)*motion
              const at=plane-2.7-1.6*k, height=-7.62-.3*k*ramp(t,60,65)*motion
              put(parts.roller,at,axis,0,height,0,hinge)
              put(parts.axle,at+.1*sin(hinge),axis,0,height+.1*cos(hinge),0,hinge+roll)
            }
          } else {
            const fold=(1-ramp(t,149.08+j*.28,152.815))*1.28
            put(parts.mirror,plane-6,axis,0,-9.46+open*2.34,side*fold*motion)
          }
        }
      }
    }
    for(const mesh of batches){mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.coverage.needsUpdate=true}
  }
  function dispose() {
    for(const mesh of batches) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
    }
    material.dispose()
  }
  return {update,dispose}
}
