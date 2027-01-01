import {solarRender,stalls} from './solar.js';
import {arrangement,solo,sequence} from './precinct.js';
const clay=false;
import {rigMesh} from './rig.js';
export {poseRig} from './rig.js';
import { sacredScore } from './sacred-score.js';
import { expression, gateAt } from './sentinels.js';

let assets, loading;
export function loadSanctuary(){
  return loading ??= Promise.all(['sanctuary.json','sacred.json','choir.json','sanctuary.bin','solar.json','solar.bin'].map(async name=>{
    const r=await fetch('tracks/finalbattle/'+name);
    if(!r.ok)throw Error(name);
    return name.endsWith('bin') ? r.arrayBuffer() : r.json();
  })).then(set=>{assets=set}).catch(e=>{loading=null;console.warn('RIFT • sanctuaire',e)});
}
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const loop=x=>x-Math.floor(x);
const flights=[[113.151,118.355],[120.771,126.51],[146.2,150.5],[162.474,168.183],[194.248,200.3],[229.4,235.9]];

export function prepareCourt(fx){
  for(const steady of [false,true]){
    sequence(fx,steady,true);
    stalls(fx,steady);
  }
}
export function tableau(data,choir,t,fx,steady,live){
  const music=sacredScore(data,t);
  if(live){
    music.bass*=live[1]??1;
    music.synth*=live[2]??1;
    music.brass*=live[3]??1;
    music.strings*=live[4]??1;
    music.air*=live[5]??1;
  }
  const [lead,chorus,nod,kick]=expression(choir,t,live);
  let propagation=-2,amplitude=0;
  for(const [stamp,force] of choir.kicks){
    const age=t-stamp/100;
    if(age<0)break;
    if(age<.52){propagation=age;amplitude=force/255*(live?.[0]??1)}
  }
  const gate=gateAt(t,fx,steady);
  // Continue the very same closed leaves into the fog before gateAt takes
  // over. Never infer a door from the chapter (the eclipse is a silence).
  const upcoming=!gate && fx.find(c=>c.type==='drop' && c.time>t);
  const approach=upcoming?10+(upcoming.time-t)*(steady?9:15):Infinity;
  const waking=ease(t,4,14.234);
  const solar=ease(t,180.8,184.8);
  const eclipse=ease(t,130,134.66)*(1-solar);
  const height=ease(t,100,107)*(1-ease(t,130,136));
  const reveal=ease(t,223.18,225.7);
  const closing=ease(t,214,220.48)*(1-reveal);
  const order=flights.findIndex(([a,b])=>t>=a && t<=b);
  const flight=order<0?0:(t-flights[order][0])/(flights[order][1]-flights[order][0]);
  const quiet=ease(t,132,134.66)*ease(t,137,136.26);
  const awake=clamp(.65*waking+.45*chorus+.35*music.brass);
  return {...music,fx,steady,kicks:choir.kicks,kickGain:live?.[0]??1,...solo(t),propagation,amplitude,lead,chorus,kick:clamp(nod*2.7),pulse:kick,gate:gate?.open??0,passage:gate??(approach<68?{open:0,z:approach}:null),
    wake:waking-.43*quiet,eyes:awake,turn:clamp(.85*height+.5*solar+.16*chorus),
    vault:clamp(height*.82+solar*.97+.21*eclipse+.08*music.bass+.14*music.strings),
    fracture:eclipse*(.34+.44*ease(t,143,166)+.14*music.synth)*(1-ease(t,178,183.658)),
    bloom:clamp(.16+.48*music.synth+.26*music.melody+.17*music.strings+.35*solar-.4*eclipse-.6*closing),
    spin:loop(music.spin),gear:loop(music.gear),wing:loop(3*flight+.08*music.melody),
    eclipse,solar,height,reveal,closing,order,flight};
}

export const sacredVertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 part;
uniform vec4 joints[144],mount[14],angles[14];
uniform float carving;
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
  vec2 actual=base.xy+p.xy;
  if(carving!=2. && carving!=1.)actual.x*=clamp(.54+.36*size.x/size.y,.69,1.08);
  gl_Position=projectWorld(actual,depth);
}`;

export const sacredFragment=`
uniform vec4 metal,voices;
uniform float carving;
in vec3 N,P;
in float depth,opacity,height,patina;
flat in int surface;
uniform float detailLevel;
out vec4 color;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  float free=max(smoothstep(.15,.36,abs(uv.x-.5)),smoothstep(.48,.73,uv.y));
  float fade=smoothstep(42.,65.,depth);
  if(carving==3.)fade=smoothstep(64.,100.,depth);
  if(carving>=15.)fade=smoothstep(66.,104.,depth);
  if(carving==4.)fade=smoothstep(55.,88.,depth);
  float visibility=opacity*(carving==2.?1.:1.-fade);
  if(visibility<.009)discard;
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  float rim=pow(1.-n.z,2.);
  vec3 sun=vec3(1.,.51,.155);
  vec3 bronze=vec3(.39,.13,.069);
  vec3 base=vec3(.064,.037,.106);
  if(surface==1)base=vec3(.84,.403,.116);
  if(surface==3)base=vec3(.016,.006,.02);
  if(surface==4)base=mix(bronze,vec3(.045,.28,.266),smoothstep(.75,1.,sin(P.x*21.+P.y*12.)*sin(P.z*19.)));
  if(surface==6)base=vec3(.235,.144,.247);
  if(surface==7)base=vec3(.67,.45,.32);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float key=max(0.,dot(n,normalize(vec3(.48,.73,.58))));
  float spec=pow(max(0.,dot(n,normalize(vec3(-.26,.42,1.)))),surface==1?31.:10.);
  float heat=metal.y;
  spec*=mix(.18,1.,patina)*(.5+.5*metal.x);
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
    vec3 glass=surface==2?vec3(1.,.64,.24):surface==5?vec3(.23,.48,.42):vec3(1.,.15,.048);
    c=glass*(.2+.67*metal.x+.42*voices.x+.6*current+line*(.3*voices.y+.42*voices.z));
  }
  float mist=(carving>1.5?.14:.74)*smoothstep(13.,61.,depth);
  c=mix(c,mainColor*.19+light*.12,mist);
  c*=mix(.45,1.,metal.x)*(.46+.54*sacred.w);
  // Gold grazing the stone, quieter cavities. Preserve cool negative space.
  float face=step(4.,carving);
  float inset=pow(max(0.,1.-abs(n.y)),4.);
  vec3 rimLight=vec3(.29,.146,.039)*pow(rim,2.)+.069*vec3(.51,.28,1.);
  c+=rimLight*(.32+.52*patina+.55*face)*(.54+.46*metal.x);
  c*=.81+.19*smoothstep(-5.,1.,height);
  if(surface==0||surface==6)c+=inset*.045*vec3(.85,.31,.09)*patina;
  c*=mix(.46,1.,free);
  c*=1.+face*.37;
  if(carving==3.)c=mix(c*.38,vec3(.113,.066,.147),smoothstep(19.,76.,depth));
  if(carving>=15.){
    float rank=carving-15.;
    float spread=exp(-abs(sacred.x*54.-(height+2.6+abs(depth)*.13))*.53)*sacred.y;
    float back=pow(max(0.,dot(n,normalize(vec3(-sign(uv.x-.5)*.8,.26,.45)))),3.);
    vec3 fill=vec3(.081,.058,.162)*(.64+.55*rim);
    vec3 dusk=vec3(.208,.124,.297);
    float edgeLight=back*.54+.35*rim+max(-n.y,0.)*.29;
    vec3 warmth=vec3(.81,.37,.09)*(edgeLight+spread*.42)*(.51+.25*metal.y);
    // Violet skylight on cold stone, grazing brazier light under the bronze.
    c=base*(.22+.57*key+.14*patina)+fill+warmth+.034*grain;
    c+=vec3(.082,.045,.211)*max(0.,-n.y)*(.58+patina);
    c+=vec3(.21,.135,.29)*rim*rim;
    c+=spec*vec3(.56,.36,.15)*(.53+.47*patina);
    if(surface==3)c=vec3(.015,.006,.023)+rim*.031;
    if(carving==15. && surface==1)c+=vec3(.11,.065,.022)*key;
    if(surface==2||surface==5||surface==8){
      c=mix(vec3(.32,.134,.045),c,.18);
      c+=sun*sacred.w*(.14+.52*spread+.15*line*voices.y+.15*voices.z);
      if(carving==15.&&surface==2)c+=vec3(.42,.21,.062)*(.58+.42*sacred.w);
    }
    if(carving==19.)c*=.57+.32*spread;
    else if(carving==20.){
      float tread=exp(-abs(fract((P.z+11.)*.5)-.5)*42.);
      c*=.65;
      float echo=exp(-abs(depth-35.+sacred.x*71.)*.25)*sacred.y;
      c+=vec3(.16,.082,.24)*(.38+.47*echo)*smoothstep(1.,4.,abs(P.x));
      if(surface==2)c+=sun*(.23+echo*.63+.18*metal.z);
      if(surface==6)c+=vec3(.13,.062,.1)*(.6+echo);
      c+=sun*(.04+spread*.6)*tread*smoothstep(1.7,4.,abs(P.x));
    }else c*=1.04-.044*rank;
    c*=mix(.53,1.,free);
    c=mix(c,dusk,smoothstep(21.,99.,depth)*.67);
  }
  if(detailLevel>.5){
    vec3 gilding=mix(vec3(.53,.19,.83),sun,.38+.55*voices.x);
    float engraving=pow(.5+.5*sin(height*4.+depth*.37-metal.w),5.);
    c+=sacred.w*gilding*(rim*.21+spec*.18+patina*engraving*(.05+.19*voices.y))*(.4+.6*free);
  }
  ${clay?'c=vec3(.16+.48*key+.1*rim);':''}
  color=vec4(c,visibility);
}`;

export function sanctuaryMesh(gl){
  if(!assets)return;
  const [models,music,choir,bytes]=assets;
  const {place,draw,dispose}=rigMesh(gl,models,bytes);
  const choirRig=rigMesh(gl,assets[4],assets[5]);
  const rooms=arrangement(place,draw,models);
  function render(u,s,t,distance,aspect,compact,classic=false){
    if(classic && t>=183.658){
      s={...s,assembly:true};
    }
    if(classic && t>=177){
      sequence(s.fx,s.steady,true);
      stalls(s.fx,s.steady);
    }
    const model=name=>compact&&models[name+'Low']?name+'Low':name;
    const charge=clamp(s.solar*.37+s.reveal*.48+s.brass*.22-.34*s.closing);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform4f(u.metal,.16+.84*s.wake-.21*s.coda,charge*(1-.46*s.coda),s.piano,6.283*s.spin);
    gl.uniform4f(u.voices,Math.max(s.lead,s.chorus),s.synth,s.strings,s.air);
    rooms(u,s,t,distance,aspect,compact,clay);
    if(s.assembly){
      // A continuous engraved bridge also carries the camera through the door gaps.
      const slab=Math.floor(distance/22);
      for(let j=slab-1;j<=slab+5;j++)choirRig.place(0,0,22*j-distance,1);
      choirRig.draw(u,'causeway',s,20);
      for(const side of [-1,1])for(let j=slab-1;j<=slab+5;j++)
        choirRig.place(side*12,-3.3,22*j-distance,1);
      choirRig.draw(u,'causeway',s,19);
      solarRender(choirRig,u,s,t,distance,compact,aspect);
    }
    if(!clay){
      const size=Math.min(1,aspect+.32);
      const rose=ease(t,67,75)*ease(t,94,90)+ease(t,136,142)*ease(t,184,179);
      if(rose>0){
        const bloom=ease(t,69,82)*ease(t,94,91)+ease(t,136,145)*ease(t,162,150)+ease(t,178,183.658);
        place(0,7.36,44,(4.81+s.fracture)*size,0,1,rose);
        draw(u,model('wheel'),{...s,bloom},2);
      }
      if(s.passage){
        const {z,open}=s.passage;
        // Tension loads the lintel. Carry the original hinge rig farther
        // apart on success, without rewinding or replaying its animation.
        const cut=s.rift;
        const slide=cut?2.36*cut.open+.72*cut.accent:0;
        for(const side of [-1,1])place(side*slide,cut?-.26*cut.pull:0,z,1,0,side);
        draw(u,model('door'),s);
        place(0,5.08+6.8*open+(cut?.open??0)*2,z-1.17,2.66);
        draw(u,model('keystone'),{...s,eyes:ease(z,42,16),turn:0,sing:.72*Math.max(s.lead,s.chorus),brass:clamp(s.brass+open)});
      }
      if(s.order>=0){
        const f=s.flight;
        place(0,(s.eclipse>0?3.5:5.09)+.81*s.melody+.55*s.woodwind,32-10*f,1.76*size,0,s.order%2===0?1:-1,ease(f,0,.13)*ease(f,1,.85));
        draw(u,model('bird'),s,1);
      }
      if(s.closing>0||s.reveal>0){
        const z=56-14*ease(t,223,246),scale=z*Math.min(.144,.055+.066*aspect);
        const y=z*.105;
        const sun={...s,kick:s.assembly?salute(s,t):s.kick,wake:ease(t,223.808,227.6),sing:Math.max(s.chorus,s.lead),
          brass:ease(t,224,230),bloom:ease(t,223.808,231)};
        place(0,y,z,scale,0,1,.23*s.closing+s.reveal);
        draw(u,model('orbits'),sun,2);
        if(t>=223.808)for(const part of ['throne','titan']){
          place(0,y,z,scale,0,1,Math.min(1,s.reveal*5.2));
          draw(u,model(part),sun,2);
        }
      }
    }
    gl.disable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ZERO);
    gl.bindVertexArray(null);
  }
  return {render,dispose(){choirRig.dispose();dispose()},at:(...args)=>tableau(music,choir,...args)};
}


// One weighted downstroke per major phrase. Smaller singers carry the subdivisions.
export function salute(s,t){
  let weight=0;
  for(const [stamp,force] of s.kicks){
    if(stamp<22384||force<212)continue;
    if(stamp!==22384 && stamp!==22781 && stamp!==23134 && stamp!==23575)continue;
    const age=t-stamp/100;
    weight=Math.max(weight,.64*force/255*ease(age,-.48,.065)*ease(age,1.26,.065));
  }
  return weight*s.kickGain;
}
