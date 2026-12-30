import { sacredScore } from './sacred-score.js';
import { expression, gateAt } from './sentinels.js';

let assets, loading;
export function loadSanctuary(){
  return loading ??= Promise.all(['sanctuary.json','sacred.json','choir.json','sanctuary.bin'].map(async name=>{
    const r=await fetch('tracks/finalbattle/'+name);
    if(!r.ok)throw Error(name);
    return name.endsWith('bin') ? r.arrayBuffer() : r.json();
  })).then(set=>{assets=set}).catch(e=>{loading=null;console.warn('RIFT • sanctuaire',e)});
}
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const loop=x=>x-Math.floor(x);
const flights=[[113.151,118.355],[120.771,126.51],[146.2,150.5],[162.474,168.183],[194.248,200.3],[229.4,235.9]];

export function tableau(data,choir,t,fx,steady,live){
  const music=sacredScore(data,t);
  const [lead,chorus,nod,kick]=expression(choir,t,live);
  let propagation=-2,amplitude=0;
  for(const [stamp,force] of choir.kicks){
    const age=t-stamp/100;
    if(age<0)break;
    if(age<.52){propagation=age;amplitude=force/255*(live?.[0]??1)}
  }
  const gate=gateAt(t,fx,steady);
  const waking=ease(t,4,14.234);
  const solar=ease(t,180.8,184.8);
  const eclipse=ease(t,130,135)*(1-solar);
  const height=ease(t,100,107)*(1-ease(t,130,136));
  const reveal=ease(t,223.18,225.7);
  const closing=ease(t,214,220.48)*(1-reveal);
  const order=flights.findIndex(([a,b])=>t>=a && t<=b);
  const flight=order<0?0:(t-flights[order][0])/(flights[order][1]-flights[order][0]);
  const awake=clamp(.65*waking+.45*chorus+.35*music.brass);
  return {...music,propagation,amplitude,lead,chorus,kick:clamp(nod*2.7),pulse:kick,gate:gate?.open??0,passage:gate,
    wake:waking,eyes:awake,turn:clamp(.85*height+.5*solar+.16*chorus),
    vault:clamp(height*.82+solar*.97+.21*eclipse+.08*music.bass+.14*music.strings),
    fracture:eclipse*(.34+.44*ease(t,143,166)+.21*music.synth)*(1-ease(t,178,183.658)),
    bloom:clamp(.16+.48*music.synth+.26*music.melody+.17*music.strings+.35*solar-.4*eclipse-.6*closing),
    spin:loop(music.spin),gear:loop(music.gear),wing:loop(3*flight+.08*music.melody),
    eclipse,solar,height,reveal,closing,order,flight};
}

// Parent-first affine 3x4 matrices. Each Blender joint uses a different audio
// channel. Interpolate local samples before concatenating the articulated rig.
export function poseRig(rigs,channels,out=new Float32Array(12*rigs.length)){
  for(let i=0;i<rigs.length;i++){
    const {parent,channel,frames}=rigs[i];
    const x=clamp(channels[channel]??0)*(frames.length-1);
    const k=Math.floor(x),u=x-k,a=frames[k],b=frames[k+1]??a;
    const dest=i*12,p=parent*12;
    for(let j=0;j<4;j++){
      const X=a[j]+u*(b[j]-a[j]),Y=a[j+4]+u*(b[j+4]-a[j+4]),Z=a[j+8]+u*(b[j+8]-a[j+8]);
      if(parent<0){out[dest+j]=X;out[dest+j+4]=Y;out[dest+j+8]=Z;continue}
      for(let r=0;r<12;r+=4)out[dest+r+j]=out[p+r]*X+out[p+r+1]*Y+out[p+r+2]*Z+(j===3?out[p+r+3]:0);
    }
  }
  return out;
}

export const sacredVertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 part;
uniform vec4 joints[144],mount[14],angles[14];
out vec3 N,P;
out float depth,opacity,height,patina;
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
  gl_Position=projectWorld(base.xy+p.xy,depth);
}`;

export const sacredFragment=`
uniform vec4 metal,voices;
uniform float carving;
in vec3 N,P;
in float depth,opacity,height,patina;
flat in int surface;
out vec4 color;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  float free=max(smoothstep(.15,.36,abs(uv.x-.5)),smoothstep(.48,.73,uv.y));
  float visibility=opacity*(carving>1.5?1.:1.-smoothstep(42.,65.,depth));
  if(visibility<.009)discard;
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  float rim=pow(1.-n.z,2.);
  vec3 sun=vec3(1.,.51,.155);
  vec3 bronze=vec3(.39,.13,.069);
  vec3 base=vec3(.064,.037,.106);
  if(surface==1)base=vec3(.91,.467,.155);
  if(surface==3)base=vec3(.016,.006,.02);
  if(surface==4)base=mix(bronze,vec3(.045,.28,.266),smoothstep(.75,1.,sin(P.x*21.+P.y*12.)*sin(P.z*19.)));
  if(surface==6)base=vec3(.235,.144,.247);
  if(surface==7)base=vec3(.96,.75,.49);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float key=max(0.,dot(n,normalize(vec3(.48,.73,.58))));
  float spec=pow(max(0.,dot(n,normalize(vec3(-.26,.42,1.)))),22.);
  float heat=metal.y;
  vec3 light=mix(accent,sun,heat);
  vec3 c=base*(.28+key*.99+.13*grain+.24*patina);
  c+=mix(vec3(.165,.079,.31),light,.4+heat*.32)*rim*.84;
  c+=spec*vec3(1.,.84,.49)*(surface==1?.86:.33);
  float current=exp(-abs(6.+max(0.,height+2.)-sacred.x*38.)*.74)*sacred.y;
  float line=.5+.5*cos(P.y*6.+P.x*3.-metal.w);
  c+=sun*(.061*heat+current*.34+.18*metal.z*line);
  if(surface==7)c+=vec3(.68,.4,.16)*metal.x;
  if(surface==0 || surface==6)c*=.76+.2*key;
  if(surface==2||surface==5||surface==8){
    vec3 glass=surface==2?vec3(1.,.64,.24):surface==5?vec3(.15,.93,.91):vec3(1.,.15,.048);
    c=glass*(.2+.67*metal.x+.42*voices.x+.6*current+line*(.3*voices.y+.42*voices.z));
  }
  float mist=(carving>1.5?.14:.74)*smoothstep(13.,61.,depth);
  c=mix(c,mainColor*.19+light*.12,mist);
  c*=mix(.45,1.,metal.x)*(.46+.54*sacred.w);
  c*=mix(.36,1.,free);
  color=vec4(c,visibility);
}`;

export function sanctuaryMesh(gl){
  if(!assets)return;
  const [models,music,choir,bytes]=assets;
  const vbo=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bytes),gl.STATIC_DRAW);
  const all={};
  for(const [name,m] of Object.entries(models)){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.vertexAttribPointer(0,3,gl.SHORT,false,12,m.start);
    gl.vertexAttribPointer(1,3,gl.BYTE,true,12,m.start+6);
    gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,false,12,m.start+9);
    for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(bytes,m.start+m.count*12,m.length),gl.STATIC_DRAW);
    const rigs=models[m.source??name].rigs;
    all[name]={...m,rigs,vao,matrix:new Float32Array(rigs.length*12)};
  }
  gl.bindVertexArray(null);
  const positions=new Float32Array(56),angles=new Float32Array(56);
  let count=0;
  function place(x,y,z,scale,yaw=0,mirror=1,fade=1){
    const i=4*count++;
    positions[i]=x;positions[i+1]=y;positions[i+2]=z;positions[i+3]=scale;
    angles[i]=yaw;angles[i+1]=mirror;angles[i+2]=fade;
  }
  function draw(u,name,s,style=0){
    if(!count)return;
    const m=all[name];
    gl.bindVertexArray(m.vao);
    gl.uniform4fv(u.joints,poseRig(m.rigs,s,m.matrix));
    gl.uniform4fv(u.mount,positions,0,4*count);
    gl.uniform4fv(u.angles,angles,0,4*count);
    gl.uniform1f(u.carving,style);
    gl.drawElementsInstanced(gl.TRIANGLES,m.length,gl.UNSIGNED_SHORT,0,count);
    count=0;
  }
  function render(u,s,t,distance,aspect,compact){
    const span=6.8*Math.max(.9,aspect);
    const stride=12; // Immutable world spacing keeps the entire bay on the same clock.
    const first=Math.floor((distance-6)/stride);
    const limit=compact?6:7;
    const charge=clamp(s.solar*.37+s.reveal*.48+s.brass*.22-.34*s.closing);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform4f(u.metal,.16+.84*s.wake,charge,s.piano,6.283*s.spin);
    gl.uniform4f(u.voices,Math.max(s.lead,s.chorus),s.synth,s.strings,s.air);
    // Flanking bays. Recycle behind the near plane, never at the contact line.
    for(let i=first;i<first+limit;i++){
      const z=i*stride-distance;
      if(z< -6.01)continue;
      for(const side of [-1,1])place(side*(span-6.8),0,z,1,0,side);
    }
    draw(u,'arcade',s);
    for(const side of [-1,1]){
      const sing=side<0?s.lead:s.chorus;
      for(let j=0;j<2;j++)for(let lod=compact?1:0;lod<2;lod++){
        for(let i=first;i<first+limit;i++){
          const depth=i*stride-distance;
          if((i%3===0?1:0)!==j || depth< -6 || Number(compact||depth>21)!==lod)continue;
          const size=(j?2.36:2.79)+s.height*(j?2.4:1.04)+s.solar*.48;
          const z=i*stride-distance;
          place(side*(span+.21+s.height*3.4),size*2.04-3.85,z,size,1.81-.35*j,side);
        }
        draw(u,(j?'oracle':'guardian')+(lod?'Low':''),{...s,sing,eyes:clamp(s.eyes+.62*sing)});
      }
    }
    if(t>35 && s.reveal<1){
      for(let i=first;i<first+limit;i++){
        if(i%3!==0 || i*stride-distance< -6)continue;
        const z=i*stride-distance;
        if(!compact && s.height+s.eclipse>.01){
          for(const d of [-1,1])place(d*(span+2.6),6.6,z,2.38,1.06,d,s.height+s.eclipse);
        }
        place(0,7.44+s.vault*3.6,z,1.04+.56*s.solar,0,1,ease(t,35,55)*(1-s.reveal));
      }
      draw(u,'wheel',s);
    }
    // The chancel rosette and the broken eclipse are the same mechanism.
    const rose=ease(t,55,64)*ease(t,106,100)+ease(t,134,141)*ease(t,186,181);
    if(rose>0){
      const size=(3.95+1.24*s.synth+1.31*s.fracture)*Math.min(1,aspect+.27);
      place(0,7.36,44, size,0,1,rose);
      draw(u,'wheel',s,2);
    }
    if(s.passage){
      const {z,open}=s.passage;
      for(const side of [-1,1])place(0,0,z,1,0,side);
      draw(u,'door',s);
      place(0,5.08+6.8*open,z-1.17,2.66);
      draw(u,'keystone',{...s,eyes:ease(z,42,16),turn:0,sing:.72*Math.max(s.lead,s.chorus),brass:clamp(s.brass+open)});
    }
    if(s.order>=0){
      const f=s.flight;
      place(0,5.42+1.24*s.melody+.55*s.woodwind,30-17*f,2.02,0,s.order%2===0?1:-1,ease(f,0,.13)*ease(f,1,.85));
      draw(u,'bird',s,1);
    }
    if(s.reveal>0){
      const approach=ease(t,223,246);
      const z=55-16*approach;
      const scale=7.25*Math.min(1,aspect+.21);
      const y=z*.151;
      const sun={...s,wake:ease(t,223.808,227.6),sing:Math.max(s.chorus,s.lead),
        brass:ease(t,224,230),bloom:ease(t,223.808,231),spin:loop(s.spin+approach*.24)};
      place(0,y,z+scale*1.1,scale,0,1,s.reveal);
      draw(u,'wheel',sun,2);
      place(0,y,z,scale,0,1,s.reveal);
      draw(u,'titan',sun,2);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
  return {render,at:(...args)=>tableau(music,choir,...args)};
}
