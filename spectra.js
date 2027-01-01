// RIFT Spectra. No game UI is sampled. All animation phases come from master seconds.
import * as T from './three.js';
import {profile,governor} from './spectra-quality.js';
const vertexShader='varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}';
const down=`
 varying vec2 st;
 uniform sampler2D frame;
 uniform vec2 texel;
 vec3 lightAt(vec2 u){
  vec3 c=texture2D(frame,u).rgb;
  float v=max(c.r,max(c.g,c.b));
  return c*smoothstep(.34,.96,v);
 }
 void main(){
  vec2 d=texel*1.35;
  vec3 b=lightAt(st)*2.+lightAt(st+d)+lightAt(st-d)+lightAt(st+vec2(d.x,-d.y))+lightAt(st+vec2(-d.x,d.y));
  gl_FragColor=vec4(b/6.,1.);
 }`;
const composite=`
 varying vec2 st;
 uniform sampler2D frame,bright,zMap;
 uniform vec2 texel,planes;
 uniform vec4 music,look;
 uniform vec3 source;
 uniform float detail;
 float metres(vec2 uv){
  float z=texture2D(zMap,uv).r;
  return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
 }
 void main(){
  vec2 uv=st;
  float seconds=look.x, strength=look.y, motion=look.z;
  vec2 p=uv-.5;

  vec2 v=p*vec2(texel.y/texel.x,1.);
  float r=length(v);
  vec3 base=texture2D(frame,uv).rgb;
  float depth=metres(uv);
  // Heat refraction above incandescent rock, not across the whole screen.
  #ifdef CALDERA
   float heat=smoothstep(.1,.55,base.r-base.b)*smoothstep(2.,11.,depth);
   float gust=sin(uv.y*81.-seconds*4.+sin(uv.x*37.+seconds*1.8));
   uv.x+=heat*gust*.004*motion*strength;
  #endif
  float wave=look.w;
  float crest=exp(-52.*abs(r-wave))*(1.-smoothstep(.42,.82,wave));
  uv+=p*crest*.032*strength*motion;
  vec3 c=texture2D(frame,uv).rgb;
  vec3 halo=vec3(0.);
  float shade=0.;
  // Sample a spiral in pixel space for bloom and short contact shadows.
  vec2 dir=vec2(1.,0.);
  float sum=0.;
  for(int i=0;i<12;i++){
   if(i==6 && detail<1.5)break;
   vec2 delta=dir*(1.+float(i)*.48)*texel;
   float w=1./(1.+float(i)*.2);
   halo+=texture2D(bright,uv+delta*3.4).rgb*w;
   if(detail>1.5){
    float dz=depth-metres(uv+delta);
    shade+=smoothstep(.006,.026,dz/depth)*(1.-smoothstep(.045,.15,dz/depth));
   }
   sum+=w;
   dir=mat2(-.737,.676,-.676,-.737)*dir;
  }
  halo/=sum;
  vec2 ray=source.xy-uv;
  float dist=length(ray*vec2(texel.y/texel.x,1.));
  float rays=0.;
  if(detail>1.5){
   for(int i=1;i<=8;i++){
    vec2 sampleUV=uv+ray*(float(i)*.105);
    vec3 b=texture2D(bright,sampleUV).rgb;
    rays+=dot(b,vec3(.22,.62,.16))*.125;
   }
  }
  c*=1.-shade*.033;
  float mist=(1.-exp(-depth*planes.y*.00013));
  #ifdef CALDERA
   vec3 tint=vec3(1.,.34,.075);
   vec3 haze=mix(vec3(.23,.095,.35),tint,.42+.32*music.y);
   c=c*vec3(1.13,1.015,.96)+vec3(.002,.003,.009);
   c+=strength*(halo*vec3(.58,.36,.33)+haze*(mist*.065+rays*.34)*source.z);
  #else
   vec3 tint=mix(vec3(.08,.67,1.),vec3(1.,.105,.4),smoothstep(.24,.74,uv.x));
   c=c*vec3(1.04,1.02,1.08)+vec3(.001,.002,.006);
   c+=strength*(halo*.32+tint*(rays*.27+mist*.018)*source.z);
   // Anisotropic shafts beneath the mirrorball. Fade before the dancers.
   vec2 axis=vec2(-ray.x*texel.y/texel.x,ray.y);
   float azimuth=atan(axis.x,max(.0001,axis.y));
   float lobe=pow(.5+.5*cos(azimuth*17.+seconds*1.6),10.);
   float air=smoothstep(.03,.24,axis.y)*(1.-smoothstep(.26,.86,dist));
   c+=tint*strength*source.z*air*lobe*.085*smoothstep(3.,7.,depth);
  #endif
  c+=strength*tint*(.1*crest+source.z*.115*exp(-7.*dist));
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=max(vec3(.0),mix(vec3(l),c,1.11));
  c*=1.-.33*dot(p,p);
  // Soft shoulder avoids clipping hot highlights.
  c=c/(.96+.21*c);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`;

export function spectra(web,volcanic,small){
 const choose=governor(profile(),small);
 const u={frame:{value:null},bright:{value:null},zMap:{value:null},
  music:{value:new T.Vector4()},look:{value:new T.Vector4()},source:{value:new T.Vector3()},
  texel:{value:new T.Vector2()},planes:{value:new T.Vector2()},detail:{value:0}};
 const cam=new T.Camera(),quad=new T.PlaneGeometry(2,2);
 const pass=fragmentShader=>new T.Mesh(quad,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,
   defines:volcanic?{CALDERA:1}:{},depthTest:false,depthWrite:false}));
 const seed=pass(down),finish=pass(composite);
 seed.frustumCulled=finish.frustumCulled=false;
 let target,blur;
 const source=new T.Vector3();
 function begin(t,s,mode,gain){
  web.info.autoReset=false;web.info.reset();
  const level=choose(t);
  const motion=mode==='off'?0:mode==='soft'?.24:1;
  const waveAt=(volcanic?[32.71,75.85,108.21,162.14]:[44.968,111.928,156.492,171.319]).find(a=>t>=a&&t<a+.85);
  u.detail.value=level;
  u.music.value.set(s.kick||0,s.bass||0,s.synth||0,volcanic?s.lead||0:s.brass||0);
  u.look.value.set(motion?t:0,level?Math.min(1.25,gain):0,motion,waveAt?(t-waveAt)*.99:2);
  return level;
 }
 function render(scene,camera,point,flare){
  if(!u.detail.value){web.render(scene,camera);return}
  const {width:w,height:h}=web.domElement;
  if(!target){
   target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(w,h)});
   blur=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
   u.frame.value=target.texture;u.bright.value=blur.texture;
  }
  target.setSize(w,h);blur.setSize(Math.ceil(w/5),Math.ceil(h/5));
  u.texel.value.set(1/w,1/h);u.planes.value.set(camera.near,camera.far);
  web.setRenderTarget(target);web.render(scene,camera);
  u.zMap.value=target.depthTexture;
  source.copy(point).project(camera);
  u.source.value.set(.5+.5*source.x,.5+.5*source.y,source.z>1?0:flare);
  web.setRenderTarget(blur);web.render(seed,cam);
  web.setRenderTarget(null);web.render(finish,cam);
 }
 function dispose(){
  target?.dispose();blur?.dispose();quad.dispose();seed.material.dispose();finish.material.dispose();
 }
 return {u,begin,render,dispose};
}

// A longitudinal coordinate from the actual weights survives welding and skinning.
// Its surface gradient follows the windmill even when the head is upside down.
function strandDistance(mesh){
 const {skinIndex,skinWeight}=mesh.geometry.attributes;
 const lengths=mesh.skeleton.bones.map(b=>b.name.startsWith('Hair')?1+Number(b.name.slice(-2)):0);
 const d=new Float32Array(skinIndex.count);
 for(let i=0;i<d.length;i++)for(let j=0;j<4;j++)
  d[i]+=lengths[skinIndex.getComponent(i,j)]*skinWeight.getComponent(i,j);
 mesh.geometry.setAttribute('along',new T.BufferAttribute(d,1));
}
const hair=`
 vec3 axis=cross(normal,dFdx(vViewPosition)*dFdy(lockU)-dFdy(vViewPosition)*dFdx(lockU));
 axis=axis*inversesqrt(max(1.e-14,dot(axis,axis)));
 float shine=dot(axis,normalize(V+vec3(.41,.78,.26)));
 float silk=exp(-92.*shine*shine);
 float satin=exp(-42.*pow(abs(shine+.34),2.));
 outgoingLight+=intensity*(vec3(.29,.145,.091)*silk+vec3(.086,.045,.15)*satin)*(.24+.62*rim+.18*band.z);
 outgoingLight+=fire*rim*(.36+.44*band.y);
`;
const skin=`
 float wrap=clamp(.47-.55*normal.y,0.,1.);
 vec3 warmth=vec3(1.,.32,.16)*(.12+.13*band.w);
 outgoingLight+=diffuseColor.rgb*intensity*(warmth+vec3(.055,.058,.099));
 outgoingLight+=fire*(.22*rim+.19*wrap*wrap)*(.41+band.x*.42+band.y*.46);
`;
const alloy=`
 vec3 R=reflect(-V,normal);
 float strip=smoothstep(.72,.99,cos(R.y*8.+R.x*2.7+sin(fx.x*.8)));
 float brush=1.+.09*sin(surface.y*440.)*(1.-smoothstep(.003,.014,fwidth(surface.y)));
 vec3 club=mix(vec3(.045,.5,.94),vec3(1.,.065,.29),smoothstep(-.4,.4,R.x));
 vec3 reflection=mix(vec3(.44,.55,.72),club,smoothstep(25.,103.,fx.x));
 outgoingLight+=intensity*reflection*(.095*strip*brush+.52*rim)*(.65+.45*band.z+.31*band.x);
 outgoingLight+=intensity*vec3(.14,.08,.04)*max(0.,-R.y)*(.63+band.y);
`;
export function finishMaterials(actors,u,robot){
 if(profile()==='lite')return;
 const seen=new Set();
 for(const actor of actors)actor.traverse(o=>{
  if(!o.isMesh || (robot?!o.geometry.attributes.pivotId||!o.material.isMeshPhongMaterial:!o.isSkinnedMesh))return;
  const isHair=o.name.includes('Crini');
  if(isHair)strandDistance(o);
  const m=o.material;
  if(seen.has(m))return;
  seen.add(m);
  const code=robot?alloy:isHair?hair:o.name.includes('Parure')?
    'outgoingLight+=fire*(.52*rim+.19*pow(abs(normal.y),8.))*(.78+band.z);':skin;
  const original=m.onBeforeCompile;
  m.customProgramCacheKey=()=>code;
  m.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer);
   shader.uniforms.fx=u.look;shader.uniforms.band=u.music;
   shader.vertexShader='varying vec3 surface;'+(isHair?'attribute float along;varying float lockU;':'')+ '\n'+shader.vertexShader
    .replace('#include <project_vertex>', 'surface=transformed;'+(isHair?'lockU=along;':'')+'\n#include <project_vertex>');
   shader.fragmentShader='uniform vec4 fx,band;varying vec3 surface;'+(isHair?'varying float lockU;':'')+ '\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`{
     vec3 V=normalize(vViewPosition);
     float intensity=fx.y;
     float rim=pow(1.-clamp(dot(V,normal),0.,1.),3.);
     vec3 fire=vec3(1.,.186,.042)*intensity*(.77+.22*sin(fx.x*2.3+surface.x*4.)*fx.z);
     ${code}
    }
    #include <opaque_fragment>`);
  };
 });
}

// One shared low-resolution reflection pass for the active decks only.
// Each proxy shares the robot's batched geometry and current pose uniforms.
export function decks(pads,u,web){
 if(profile()==='lite')return {paint(){},dispose(){}};
 const mirror=new T.Scene(),map=new T.WebGLRenderTarget(1,1);
 mirror.add(new T.HemisphereLight(0xfff1de,0x569bff,2.1));
 const scale=new T.Matrix4().makeScale(1,-1,1),matrix=new T.Matrix4();
 const resolution={value:new T.Vector2()};
 for(const {top} of pads){
  const m=top.material=top.material.clone();
  m.onBeforeCompile=shader=>{
   shader.uniforms.imageSize=resolution;
   shader.uniforms.under={value:map.texture};
   shader.uniforms.detail=u.detail;
   shader.uniforms.band=u.music;
   shader.uniforms.fx=u.look;
   shader.fragmentShader='uniform sampler2D under;uniform vec2 imageSize;uniform float detail;uniform vec4 band,fx;'+ '\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`if(detail>.5 && vDeck.y>.13){
      vec2 uv=gl_FragCoord.xy/imageSize;
      vec2 d=vec2(0.,1.8)/imageSize;
      vec3 ghost=texture2D(under,uv).rgb*.5+.25*(texture2D(under,uv+d).rgb+texture2D(under,uv-d).rgb);
      float radial=length(vDeck.xz);
      outgoingLight=outgoingLight*.63+ghost*.39+fx.y*vec3(.025,.19,.32)*pow(radial,5.)*(.46+band.x*.38);
    }
    #include <opaque_fragment>`);
   shader.vertexShader='varying vec3 vDeck;'+ '\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDeck=position;');
   shader.fragmentShader='varying vec3 vDeck;'+ '\n'+shader.fragmentShader;
  };
 }
 const clones=[];
 for(const {actor} of pads)actor.traverse(o=>{
  if(!o.geometry?.attributes.pivotId)return;
  const proxy=new T.Mesh(o.geometry,o.material);
  proxy.matrixAutoUpdate=false;proxy.frustumCulled=false;mirror.add(proxy);
  clones.push({actor,proxy,o});
 });
 return {
  paint(cam){
   if(!u.detail.value)return;
   const {width:w,height:h}=web.domElement;
   resolution.value.set(w,h);map.setSize(Math.ceil(w/3),Math.ceil(h/3));
   for(const {actor,o,proxy} of clones){
    const deck=actor.parent;
    proxy.visible=deck.visible;
    if(!proxy.visible)continue;
    o.updateWorldMatrix(true,false);
    matrix.copy(deck.matrixWorld).invert();
    proxy.matrix.copy(deck.matrixWorld).multiply(scale).multiply(matrix).multiply(o.matrixWorld);
    proxy.matrixWorldNeedsUpdate=true;
   }
   web.setRenderTarget(map);web.render(mirror,cam);web.setRenderTarget(null);
  },
  dispose(){map.dispose()}
 };
}
