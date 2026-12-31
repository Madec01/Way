import {stations,stateAt} from './stations91.js';
const packs=['viaduc91','pont91','siege91'];
import {accent,travelCurve} from './accents.js';
// Orphéon. Stations in metres along -Z. Positive local Z faces the arriving player.
import {cityPose,cityVertex} from './city.js';
import {rigMesh} from './rig.js';
let loaded,promise;
export function loadMetropolis(){
  return promise??=Promise.all(['city.json','city.bin','orchestra.json','city-motion.json',...packs.flatMap(name=>[name+'.json',name+'.bin'])].map(async file=>{
    const r=await fetch('tracks/boss1/'+file);
    if(!r.ok)throw Error(file);
    return file.endsWith('.bin')?r.arrayBuffer():r.json();
  })).then(set=>{
    if(!set[0]?.director||set[2].master!==set[3].master)throw Error('Export Orphéon incompatible');
    loaded=set;
  }).catch(e=>{promise=null;console.warn('RIFT • Orphéon',e)});
}
const clamp=v=>Math.max(0,Math.min(1,v));
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)};
const times=[0,22.49,51,88.89,122.15,131.6,147.45351473922904];
const metres=[0,55,150,264,364,392,440];
const journeys=times.slice(1).map((b,i)=>travelCurve(times[i],b));
export function station(t){
  let i=0;
  while(i<5&&t>times[i+1])i++;
  const u=journeys[i](ramp(t,times[i],times[i+1]));
  // The promenade narrows at the dais, then accelerates under the arm.
  return metres[i]+(metres[i+1]-metres[i])*(i===4?u*(.29+.71*u):u);
}
export function mallet(row,t,side){
  let p=0;
  for(let i=side;i<row.length;i+=2){
    const d=t-row[i][0]/100;
    if(d<-.25)break;
    if(d>.19)continue;
    const u=d/Math.min(1,(d<0?(row[i][0]-(row[i-2]?.[0]??-100)) / 50:((row[i+2]?.[0]??20000)-row[i][0])/38));
    const a=u<-.115?.30*ease(u,-.25,-.115):u<0?.3+.575*ramp(u,-.115,0)**2:
      u<.025?.875+.125*ease(u,0,.025):u<.055?1-.125*ease(u,.025,.055):.875*ease(u,.19,.055);
    p=Math.max(p,a);
  }
  return p;
}
export function performanceAt(score,data,t,steady=false,live){
  const s=cityPose(score,data,t,steady,live),l=live?.[0]??1;
  const strike=(key,index,tail)=>accent(key,t,tail)*(live?.[index]??1)*(steady?.35:1);
  const lift=(v,attack)=>clamp(v+attack*(1-.65*v));
  s.brass=lift(s.brass,strike('brass',3,.24));
  s.keyboard=lift(s.keyboard,strike('keyboard',3,.15));
  s.voice=lift(s.voice,Math.max(strike('vocals',5,.31),strike('backing-vocals',5,.23)));
  s.strings=lift(s.strings,strike('strings',4,.22));
  s.synth=lift(s.synth,strike('synth',2,.16));
  s.bass=lift(s.bass,strike('bass',1,.26));
  const end=ease(t,141,147.43),signal=live?.[2]??1;
  const impulse=(a,b,c)=>ease(t,a,b)*ease(t,c,b);
  return {...s,bass:s.bass*(1-end),conduct:t>123&&t<126.54?(t<125.86?.8*ramp(t,123,125.86):.8+.2*ramp(t,125.86,126.54)):s.conduct,distance:station(t),depthScale:steady?.82:1.24,t,
    spin:((steady?1:2)*s.spin%1)*signal,shutter:Math.max(s.wake,ease(t,6,16)),dock:ease(t,16.91,18.7549),
    bloom:ease(t,21.88,22.55),crown:ease(t,22.49,26.6),
    malletA:l*mallet(score.drums,t,0),malletB:l*mallet(score.drums,t,1),
    trainPhase:ramp(t,68,74.5),shuttlePhase:ramp(t,56,65),
    harpPhase:.5+.5*s.strings*Math.sin((6*t+.18*strike("strings",4))*Math.PI),
    unlock:ease(t,118.4579,120.2969),openSky:.016*ease(t,120.2969,121.5)+.984*ease(t,121.5,122.15),
    head:ease(t,88.89,92.5832),chest:ease(t,96.3066,104.0725)*(1-.4*end),
    prepare:clamp(s.conduct/.64)*ease(s.conduct,1,.69),
    gaze:clamp(.5+(s.leadPitch-.5)*(.35*s.voice+.4*s.synth)+.22*s.brass),
    call:clamp(.67*impulse(97,100,103)+.73*impulse(113,114.77,117)+.84*impulse(126,129.53,132)+.19*s.brass),
    spread:ease(t,111.0724,122.15),fan:ease(t,120.2969,122.15),coda:end,
    relay:impulse(124,125.86,127)+impulse(128,129.53,131.5),
    sunrise:ease(t,120.3,143),radial:(t-22.49)*19};
}
// key, x, elevation, station, yaw, size, maximum longitudinal reach, pass
export const plots=[];
function set(kind,x,y,z,yaw=0,r=1,span=7,pass=0){plots.push({kind,x,y,z,yaw,r,span,pass})}
const tower=(kind,x,z,a,r=1,y=-2.4)=>set(kind,x,y,z,a,r,6*r,kind==='bugle'?2:1);
set('canal',0,0,17);
set('canopy',0,0,11);
set('arcade',0,0,39);
tower('terrace',-8,5,-1.37);
tower('shell',8.4,6,1.22);
tower('bugle',-9.2,17,-1.07);
tower('shell',7.9,18,1.48);
tower('shell',-8,29,-1.27);
tower('terrace',10.2,31,.91,1.16);
tower('bugle',-14,41,-.49,.87);
set('rotunda',0,0,64,0,1,24,7);
for(const [kind,x,z,a,r] of [['shell',27,58,1.8,1.04],['bugle',-27,60,-1.6,1.23],['terrace',25,76,1,1.18],
  ['flower',-17.8,86,-.52,1.36],['bugle',12.1,89,.54,1.03],['terrace',-28,72,-1.31,1.22],
  ['shell',-8.6,101,-1.16,1.03],['flower',14.2,104,.82,1.3],['bugle',-10.4,115,-1,.88],
  ['shell',20,124,.3,1.2],['terrace',-15,133,-.75,1.14]])tower(kind,x,z,a,r);
set('exitQuay',0,0,102,0,1,17);
set('exitQuay',0,0,134,0,1,17);
set('belfry',0,0,95);
set('canopy',0,0,121);
for(const [name,z] of [['viaductEntry',164.25],['viaductHarp',192.75],['viaductArch',221.25],['viaductExit',249.75]])
  set(name,0,0,z,0,1,16,3);
for(const z of [281,315,349])set('gantry',0,0,z,0,1,17);
for(const z of [279,312,346])set('atrium',0,0,z,0,1,13,4);
for(const z of [266,296,329,360])set('escapement',0,0,z,0,1,3,4);
set('iris',0,0,371,0,1,9,4);
set('director',0,0,392,0,1,9,6);
set('expressway',0,-7.6,150+24,.19,1,8,8);
set('expressway',0,6.8,306,-.31,.82,8,8);
set('expressway',0,-5,427,-.25,1,8,8);
for(const [x,z,r] of [[11,154,.8],[-15,180,.94],[11,217,.76],[-10,242,.85],[8,262,1],
  [-5,406,.79],[4,414,.84],[-3,434,.9],[6,442,.91],[18,445,1.28],[-22,427,1.3],
  [21,482,1.3],[-13,486,.78]])set('crownRoof',x,-8+r*2,z,.24,r,6,5);
set('dais',0,0,383,0,1,17);
for(const z of [279,312,346])set('generator',0,0,z,0,1,13,4);
tower('bugle',-13,407,-.72,1.05,-8);
tower('flower',13,412,.52,1.09,-9);
set('rotunda',-31,-13.5,454,0,.76,18,7);
tower('terrace',-22,474,-.34,.83,-13);
tower('shell',-12,463,-.38,.8,-15);
set('viaductArch',29,-10,460,-1.27,.83,19,3);
set('viaductHarp',6.41,-10,467,-1.27,.83,19,3);
// Broken silhouettes of the lower boroughs, deliberately separated from the spans.
for(const [x,y,z,a,r] of [[-36,-3,26,.1,1.1],[35,-4,45,.4,1.15],[-39,4,91,-.45,1.1],
 [40,2,102,.6,1.36],[-34,-3,133,.18,1.24],[37,-7,144,-.26,1.21],
 [-34,-4,160,-.7,.97],[39,-8,176,.34,1.66],[-39,-10,193,.47,1.34],[30,-9,209,.88,.84],
 [-29,-3,220,.71,.76],[41,-8,243,.29,1.52],[-38,-7,254,-.67,1.34],
 [33,0,282,-.32,1.25],[-36,1,301,-.25,1.2],[32,4,332,.72,1.1],[-32,-2,357,.06,1.6],
 [28,-5,383,.36,1.33],[-31,-2,404,-.4,1.35],[32,-12,431,.41,.82],[-13,-11,414,.23,.69],
 [-3,-11,451,.12,.55],[22,-6,490,.44,1.27],[-8,-5,498,-.22,1.41],[0,-7,526,.25,1.42]])
  set('blocks',x,y,z,a,r,14*r,5);
for(const p of plots)if(p.kind==='canal')p.span=25;
// Extend the railway itself. Tile complete blocks in world space, not screen space.
// Landmarks stay unique. Cross the conductor once and leave the dais clear.
const routes=[
  [-Infinity,0,1],[0,42,5],[42,86,1],[86,150,4],
  [150,264,3],[264,366,3],[366,402,1],[402,450,4],[450,Infinity,1]
];
export function railwayDistance(s){
  if(s<0)return s;
  let d=0;
  for(let i=1;i<routes.length;i++){
    const [a,b,n]=routes[i];
    // Ensure continuous velocity across districts. Speed increases in the
    // extra spans, easing down over the unique monuments at full scale.
    if(s<=b){
      if(n===1)return d+s-a;
      const u=(s-a)/(b-a);
      const blend=.105;
      const integral=x=>x*x/(2*blend);
      const run=u<blend?integral(u):u>1-blend?1-blend-integral(1-u):u-blend*.5;
      return d+s-a+(b-a)*(n-1)*run/(1-blend);
    }
    d+=n*(b-a);
  }
}
export const express=[];
for(const p of plots){
  const [a,b,n]=routes.find(([a,b])=>p.z>=a&&p.z<b);
  for(let j=0;j<n;j++){
    if(p.pass===8&&j!==1)continue;
    const z=p.z<0?p.z:railwayDistance(a)+p.z-a+(j?j*(b-a):0);
    express.push({...p,z,original:p.z});
  }
}
export const scenery=express.filter(p=>{
    if(['director','iris','dais'].includes(p.kind))return false;
    if(p.z>510&&p.z<901&&p.pass!==8&&Math.abs(p.x)<20)return false;
    if(p.z>=980&&p.z<1210&&Math.abs(p.x)<26)return false;
    if(p.pass===1||p.pass===2)return Math.abs(p.x)>10;
    if(p.z<510&&['canopy','exitQuay','belfry','arcade'].includes(p.kind))return false;
    return true;
});
const clay=false;
export const skylineVertex=cityVertex.replace('out vec3 N,P;', 'out vec3 N,P; uniform vec4 metro;').replace('depth=base.z-p.z;', 'depth=(base.z-p.z)*metro.x;');
export const skylineFragment=`
uniform vec4 pose,pipes,metal,voices,metro;
uniform float carving;
in vec3 N,P;
in float depth,opacity,height,patina,axis;
flat in int surface;
out vec4 color;
void main(){
  float z=depth/metro.x+travel;
  bool chief=carving==6.;
  float fog=smoothstep(13.,140.,depth);
  vec3 n=normalize(N); if(n.z<0.)n=-n;
  float key=max(0.,dot(n,normalize(vec3(-.59,.66,.36))));
  float edge=pow(1.-abs(n.z),2.);
  float light=dot(n,normalize(vec3(.48,.74,.5)));
  float scratch=patina-.5;
  float radial=length(vec2(axis,z-222.86))+max(0.,height+2.4);
  float surge=step(0.,metro.y)*exp(-abs(radial-metro.y)*.43);
  float answer=exp(-abs((z-1184.)*.45+abs(axis)+abs(height)*.22-(metro.z-125.86)*3.9)*.39)*step(125.86,metro.z);
  surge+=answer*.58;
  float deckShadow=exp(-abs(z-1184.)*.59)*smoothstep(1.,3.,-height);
  float current=abs(axis)+abs(height+2.4)+abs(P.z)*.35;
  float wave=gridPulse(current);
  float localKey=voices.x*pow(.5+.5*cos(height*2.7+6.*voices.z+axis*.4),6.);
  float voice=carving==1.?pose.x:carving==2.?pipes.x:carving==3.?pose.z:carving==4.?metal.y:voices.y;
  vec3 cool=vec3(.12,.225,.369),brass=vec3(.85,.397,.146);
  vec3 base=surface==1?brass:surface==3?vec3(.045,.074,.134):surface==4?vec3(.44,.082,.048):
    surface==6?vec3(.31,.41,.53):surface==7?vec3(.84,.72,.51):surface==9?vec3(.041,.125,.19):cool;
  float rim=pow(max(0.,light),surface==1?24.:10.);
  float occlusion=.81+.18*smoothstep(-3.,2.,height)+.24*scratch;
  float power=.26+.57*key+.22*voice+.16*metro.w;
  vec3 c=base*power*occlusion;
  c+=mix(vec3(.19,.35,.53),vec3(.91,.42,.18),electric.w)*edge*(surface==9?.63:.26);
  c+=vec3(.78,.64,.44)*rim*(surface==3?.12:.49);
  c+=vec3(.36,.15,.052)*max(0.,-n.y)*metro.w;
  float streak=.5+.5*cos(P.y*1.6+P.z*.65-6.28*metal.z);
  if(surface==2||surface==5||surface==8){
    vec3 lamp=surface==2?vec3(1.,.61,.245):surface==8?vec3(1.,.19,.058):vec3(.44,.64,.75);
    float glow=.34+.72*localKey+.62*voice+.22*metal.x+.57*wave;
    if(carving==3.)glow+=.6*metal.w*streak;
    if(carving==5.)glow*=.44+.4*streak;
    if(chief)glow+=.33*voices.w+.19*metro.w;
    c=lamp*(glow+surge+.22*metro.w);
  }
  if(abs(n.y)<.2 && (carving==5.||carving==1.||carving==2.) && (surface==0||surface==3)){
    vec2 grid=vec2((P.x+P.z)*2.1,P.y*1.83);
    float cell=fract(sin(dot(floor(grid),vec2(54.1,97.3)))*453.31);
    float lightwell=step(.73,cell)*step(.25,fract(grid.x))*step(.6,fract(grid.y));
    c+=vec3(.88,.52,.28)*lightwell*(.28+localKey*.25+.18*electric.w);
  }
  if(height< -1.9&&abs(n.y)>.9){
    float glint=pow(.5+.5*sin(z*31.+axis*5.),9.);
    c+=mix(vec3(.046,.12,.165),brass*.42,electric.w)*(.5+glint*.13)*exp(-abs(axis)*.48);
    c*=1.-deckShadow*.54;
  }
  if(chief)c*=.65+.35*smoothstep(114.,122.15,metro.z);
  if(carving==10.)c*=.46;
  if(carving==7. && height< -2. && height> -2.7){
    float ripple=step(0.,metro.y)*exp(-abs(radial-metro.y)*.86);
    c+=vec3(.69,.32,.068)*ripple;
  }
  if(carving==7.)c+=vec3(.25,.095,.03)*surge;
  if(carving==3.&&height< -3.)c*=1.5;
  if(carving==4.)c+=vec3(.21,.094,.035)*electric.z*streak;

  c+=vec3(.72,.31,.069)*(.52*surge+.21*wave+.2*cityWave(depth));
  c*=mix(.68,1.,smoothstep(.0,.56,length((gl_FragCoord.xy/size-vec2(.5,.46))*vec2(1.,1.4))));
  vec3 haze=mix(vec3(.064,.119,.237),vec3(.91,.467,.36),electric.w*.77);
  c=mix(c,haze,fog*.72);
  c*=1.-.31*smoothstep(3.,16.,-height);
  if(${clay?'true':'false'})c=vec3(.19+.45*key+.08*edge+.08*fog);
  color=vec4(c,opacity);
}`;
export function orchestraMesh(gl){
  if(!loaded)return;
  const [models,bytes,score,motion]=loaded;
  const baseRig=rigMesh(gl,models,bytes), modules={};
  packs.forEach((name,i)=>{
    const data=loaded[4+i*2];
    modules[name]={data,rig:rigMesh(gl,data,loaded[5+i*2])};
  });
  const groups=new Map();
  for(const p of scenery){
    const key=p.kind+(p.pass===8?p.z:'')+((p.pass===1||p.pass===2)?Math.sign(p.x):0);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(p);
  }
  function render(u,s,t,compact){
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    const activation=ease(t,4,22.49)-.58*ease(t,103,120.2)+.55*ease(t,120.3,124);
    gl.uniform4f(u.metro,s.depthScale,s.radial,t,activation);
    gl.uniform4f(u.metal,s.bass,s.synth,s.spin,s.strings);
    gl.uniform4f(u.voices,s.keyboard,s.voice,s.pitch,s.conduct);
    const left=cityPose(score,motion,Math.max(0,t-.057),false,s.live);
    for(const list of groups.values()){
      const {kind,pass,x}=list[0];
      const rig=baseRig;
      const far=pass===5?105:78;
      let nearest=Infinity;
      for(const p of list){
        const dz=p.z-s.distance;
        if(dz>=-p.span)nearest=Math.min(nearest,dz-p.span);
      }
      if(nearest===Infinity||nearest>=far)continue;
      const response=pass===2?.33+.67*(x>0?s.answer:1-s.answer):1;
      const state=pass===8?{...s,tram:ramp(t,list[0].original===174?46:list[0].original===306?89:131,list[0].original===174?58:list[0].original===306?101:144)}:pass===2?{...s,slide:s.slide*response,key1:s.key1*response,key2:s.key2*response,key3:s.key3*response}:
        pass===1&&x<0?{...s,coil:left.coil,bass:left.bass}:s;
      gl.uniform4f(u.pose,state.coil,s.hammer,s.impact,compact?1:0);
      gl.uniform4f(u.pipes,s.brass*response,s.slide,0,0);
      let count=0;
      const lod=(compact||nearest>44)&&models[kind+'Low']?kind+'Low':kind;
      for(const p of list){
        const dz=p.z-s.distance;
        if(dz< -p.span||dz>=far+p.span)continue;
        if(p.pass===5 && (Math.abs(p.x)-p.span)>(dz+p.span)*1.95)continue;
        rig.place(p.x,p.y,dz,p.r,p.yaw,1,ease(dz-p.span,far,far-21));
        if(++count===14){rig.draw(u,lod,state,pass);count=0}
      }
      if(!count)continue;
      rig.draw(u,lod,state,pass);
    }
    const track=modules.siege91.rig;
    for(const p of stations){
      if(p.kind==='rail'){
        const dz=p.z-s.distance;
        if(dz>=-6&&dz<=124)track.place(0,0,dz,1,0,1,ease(dz,124,104));
      }
    }
    track.draw(u,'rail',s,10);
    for(const p of stations){
      if(p.kind==='rail')continue;
      const dz=p.z-s.distance, far=p.pass===6?230:119;
      if(dz< -p.span||dz>far+p.span)continue;
      const {data,rig}=modules[p.pack];
      const lod=(compact||dz-p.span>48)&&data[p.kind+'Low']?p.kind+'Low':p.kind;
      rig.place(p.x,p.y,dz,p.r,p.yaw,1,ease(dz-p.span,far,far-23));
      rig.draw(u,lod,stateAt(p,t,s),p.pass);
    }
    gl.disable(gl.BLEND);gl.bindVertexArray(null);
  }
  return {render,dispose(){baseRig.dispose();for(const mod of Object.values(modules))mod.rig.dispose()},at:(t,steady,live)=>{
    const state=performanceAt(score,motion,t,steady,live);
    state.distance=railwayDistance(state.distance);
    state.live=live;
    return state;
  }};
}
