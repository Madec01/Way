import {colonnade} from './duo-stage.js';
import organ from './duo-boss1.js';
import {profile,compact,governor} from './spectra-quality.js';
import {composite,signals,ripple} from './spectra-voyage.js';
import {loadCosmos,cosmosMesh} from './cosmos.js';
import {loadMetropolis,orchestraMesh,skylineVertex,skylineFragment} from './metropolis.js';
import {exposures,veilShader} from './precinct.js';
import {loadSanctuary,sacredVertex,sacredFragment,sanctuaryMesh} from './sanctuary.js';
import {cityVertex,cityFragment,cityMesh,loadCity} from './city.js';
import {statueVertex,statueFragment,statueMesh,gateAt} from './sentinels.js';
import { garden } from './biomes.js';
import { itinerary, hues } from './itinerary.js';
import { district } from './landmarks.js';
import { worlds, flight, meshFor, particleVertices } from './worlds.js';

const uniforms = `
precision highp float;
precision highp int;
uniform vec2 size;
uniform vec3 mainColor, accent, bands;
uniform float time, travel, opening, burst, beat, movement;
uniform int world;
uniform vec2 camera,response;
uniform vec4 cityPulse,sacred,electric;
float gridPulse(float distance){
  return electric.y*exp(-abs(distance-32.*electric.x)*.83);
}
float cityWave(float d){
 if(cityPulse.y<=0.) return 0.;
 return cityPulse.y*exp(-abs(d-cityPulse.x*118.)*.145);
}
float echoLight(float d){
 float wave=response.y<0.?0.:exp(-abs(d-160.*response.y)*.21)*(1.-smoothstep(.26,.44,response.y));
 return wave*.75+response.x*.21*exp(-abs(d)*.045);
}
uniform float battle, orchestraSpan;
uniform float torsion, chapter, streak, pull;
float storm(){return smoothstep(0.,1.,chapter)-smoothstep(1.,2.,chapter);}
float ruins(){return smoothstep(1.,2.,chapter)-smoothstep(2.,3.,chapter);}
float climax(){return smoothstep(2.,3.,chapter)-smoothstep(3.,4.,chapter);}
float finale(){return smoothstep(3.,4.,chapter);}
// The waterline travels through the frame before the horizon disappears.
float immersion(){return smoothstep(.03,1.53,chapter)*(1.-smoothstep(2.55,3.98,chapter));}
mat2 roll(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float aisle(){return 6.8*max(.92,size.x/size.y);}
vec4 projectWorld(vec2 p,float z){
  float bend=.015*sin(time*.45+.03*z)*max(z,0.);
  p.x+=bend;

  // Only the scenery converges into the gate. The HUD and hit plane stay fixed.
  if(pull>0.){
    float tunnel=pull*(.46+.54*smoothstep(0.,38.,z));
    p=roll(.12*tunnel)*p*(1.-.78*tunnel);
    p.y-=.088*z*tunnel;
  }

  p=roll(camera.x)*p;
  float focal=1.48;
  p.y+=camera.y*.26*z/focal;
  return vec4(p.x*focal*size.y/size.x,p.y*focal+.268*z,.994*z-.4,z);
}
vec2 viewPlane(vec2 p){return roll(-camera.x)*(p-vec2(0.,camera.y*.13));}
`;
const noise = `
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float mist(vec2 p){
  return .54*noise2(p)+.28*noise2(p*2.7)+.13*noise2(p*6.2)+.05*noise2(p*14.);
}
`;
const skyVertex = `#version 300 es
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,1.,1.);
}`;
const skyFragment =
  `#version 300 es
` +
  uniforms +
  noise +
  `
out vec4 color;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=(uv-vec2(.5,.634))*vec2(size.x/size.y,1.);
  p=viewPlane(p);
  float r=length(p);
  vec3 col=vec3(.009,.013,.054);
  float neb=mist(p*vec2(3.2,6.)+vec2(time*.013,0.));
  if(battle==3.){
    float horizon=exp(-abs(p.y-.01)*4.5);
    float dawn=electric.w;
    float bridge=smoothstep(124.,159.,travel)*(1.-smoothstep(230.,264.,travel));
    vec3 nite=mix(vec3(.016,.03,.095),vec3(.096,.174,.26),bridge);
    vec3 sky=mix(nite,vec3(.325,.16,.312),dawn);
    float cloud=mist(p*vec2(4.,17.)+vec2(time*.03,0.));
    sky+=horizon*mix(vec3(.103,.222,.327),vec3(.758,.49,.204),dawn)*(.61+neb*.55);
    sky+=smoothstep(.31,.77,cloud)*vec3(.16,.10,.079)*(.57+dawn);
    float disc=length(p-vec2(-.19,.086));
    sky+=dawn*vec3(1.,.53,.24)*(.38*(1.-smoothstep(.062,.065,disc))+.44*exp(-disc*6.));
    if(p.y<0.)sky*=.086+.91*exp(p.y*8.);
    color=vec4(sky,1.);return;
  }
  float height=battle>.5?.191:(world==3?.115:.064);
  vec2 q=p-vec2(0.,height);
  float radius=(world==3?.115:.09)+.055*opening+movement*.004*beat;
  float d=length(q)/radius;
  vec3 sun=world==2?vec3(1.,.84,.49):accent;
  if(world==1) sun=vec3(1.,.24,.037);
  col+=mix(mainColor,sun,.55)*exp(-4.3*r)*(.31+neb*.49);
  col+=sun*exp(-abs(p.y)*10.)*(.25+.8*neb)*exp(-abs(p.x)*1.8);
  col+=mainColor*pow(neb,3.)*(world==3?1.3:.43);
  vec2 st=p*235.+time*.13;
  float star=hash(floor(st));
  col+=step(.985,star)*(1.-smoothstep(.0,.32,length(fract(st)-.5)))*(.33+bands.z);
  if(world==3 || world==5){
    vec2 v=mat2(.97,-.24,.24,.97)*q;
    float plane=abs(v.y+.036*exp(-abs(v.x)*13.));
    col+=mix(accent,mainColor,neb)*.012/(plane+.003)*exp(-abs(v.x)*4.);
    col*=smoothstep(.79,.88,d);
    col+=vec3(.91,.8,1.)*.024/(abs(d-.91)+.018);
    col+=mainColor*exp(-abs(d-1.)*4.)*.52;
  } else {
    col+=sun*.27/(.15+abs(d-1.));
    vec3 core=mix(sun,vec3(1.,.98,.83),smoothstep(-.8,1.1,q.y/radius));
    if(world==0 && q.y<0.) core*=.36+.64*smoothstep(.15,.23,fract(p.y*73.));
    col=mix(col,core*1.35,1.-smoothstep(.975,1.,d));
    if(world==1) col+=sun*pow(neb,2.)*.88;
    col+=vec3(.27,.12,.17)*smoothstep(.41,.78,neb)*exp(-abs(p.y)*3.);
  }
  if(battle>.5){
    col*=1.-.33*climax();
    col+=.13*accent*sacred.z*exp(-abs(q.y)*2.5);
    // Split corona. The choral envelope opens the seam.
    float seam=abs(q.y-.49*q.x+.017*sin(q.x*29.+time*.45));
    float edge=.008+.026*bands.z+.084*burst*sacred.w;
    col=mix(col,vec3(.061,.014,.132)+mainColor*.18*neb,1.-smoothstep(.88,.96,d));
    col+=accent*exp(-abs(d-.961)*48.)*(.46+.76*bands.x);
    col+=accent*exp(-abs(seam-edge)*125.)*(1.-smoothstep(.85,1.3,d))*(.33+bands.z);
    col*=.32+.68*smoothstep(0.,edge,seam);
    float shaft=abs(fract(p.x*11.+.5)-.5);
    col+=mainColor*exp(-shaft*18.)*exp(-abs(p.y)*7.)*(.19+bands.y*.61);
  }
  // Five phases, from the native horizon to a night sky.
  if(world==4) {
    col+=sun*exp(-abs(p.y)*9.)*(.25+.32*neb);
    float dust=mist(vec2(p.x*3.+time*.27,p.y*10.+time*.18));
    col=mix(col,vec3(1.,.51,.18)*(.42+dust),storm()*(.52+.36*dust));
    col+=accent*ruins()*.14/(1.+abs(p.y)*7.);
  }
  if(world==0 || world==6){
    float ray=abs(fract(p.x*6.+.5)-.5);
    col+=accent*ruins()*.013/(ray+.016)*smoothstep(.0,.18,p.y);
  }
  if(world==2 || world==7){
    float arc=length(p*vec2(.88,1.)-vec2(0.,-.08));
    col+=mix(mainColor,accent,neb)*ruins()*.005/(abs(arc-.41)+.008);
  }
  if(world==3 || world==5){
    vec2 axis=mat2(.81,.586,-.586,.81)*q;
    col+=accent*ruins()*.008/(.007+abs(length(axis*vec2(1.,4.))-.31));
  }
  float veil=world==4?climax():0.;
  float night=(world==4 || world==3)?finale():0.;
  float disc=length(p-vec2(0.,.20))/.178;
  col=mix(col,vec3(.009,.013,.046)+mainColor*neb*neb*.34,(.81*veil+.94*night)*(1.-.6*veil*night));
  float corona=.012/(.009+abs(disc-1.));
  col+=veil*sun*corona*(.54+neb+.17*bands.x);
  col*=mix(1.,smoothstep(.945,.99,disc),veil);
  col+=veil*vec3(1.,.88,.75)*exp(-abs(disc-1.)*80.);
  col+=(night+.3*veil)*step(.972,star)*(1.-smoothstep(.0,.36,length(fract(st)-.5)))*(.6+bands.z);
  col+=night*vec3(.31,.43,1.)*pow(neb,3.)*1.6;
  if(world==1)col+=storm()*vec3(1.,.14,.02)*neb*neb;

  if(world==7) {
    float curtain=.28+.09*sin(p.x*7.+time*.23)+neb*.17;
    col+=mix(mainColor,accent,neb)*exp(-abs(p.y-curtain)*7.)*(.3+bands.y)*(.25+neb);
  }
  // The skyline changes independently of the foreground landmarks.
  float dawn=finale();
  float activeSky=smoothstep(.0,.85,chapter);
  float stars=step(.97,star)*(1.-smoothstep(0.,.42,length(fract(st)-.5)));
  if(world==0||world==1||world==6||world==7||world==4){
    float sil=0.;
    for(int i=0;i<3;i++){
      float layer=float(i);
      float ridge=.13-.064*layer+.13*(noise2(vec2(p.x*6.+layer*17.+time*.011,layer))-.52);
      ridge+=.115*abs(sin(p.x*3.+layer*.73))-.07;
      float mountain=1.-smoothstep(ridge-.003,ridge+.003,p.y);
      vec3 rock=mix(vec3(.019,.016,.076),mainColor,.32-.105*layer);
      rock+=accent*.23*exp(-abs(p.y-ridge)*32.);
      col=mix(col,rock,mountain*activeSky*(world==4?.44:.87));
      sil=max(sil,mountain);
    }
    if(world==0||world==7||world==6){
      float glow=exp(-abs(p.y-.055)*4.);
      col+=dawn*(vec3(.7,.36,.25)*glow+.26*accent*neb)*(1.-sil*.72);
      col+=dawn*.45*vec3(.87,.64,.59)*smoothstep(.56,.82,noise2(vec2(p.x*3.+time*.03,p.y*23.)));
    }
    if(world==1)col+=climax()*mainColor*.045/(.06+abs(p.y-.14))*neb;
    if(world==7)col+=climax()*stars*accent;
  }
  if(world==2){
    float level=mix(-.58,.64,immersion())+.04*sin(p.x*12.+time)+.055*neb;
    float sub=1.-smoothstep(level-.031,level+.015,p.y);
    vec2 sea=p-vec2(0.,.38);
    float ray=pow(max(0.,sin(26.*atan(sea.y,sea.x)+time*.35)),5.);
    col=mix(col,vec3(.003,.026,.13)+accent*(.08+.27*ray+.22*neb)*exp(-length(sea)*2.1)+stars*.34,sub);
    // Caustic shafts fan out from the moving surface, with ascending air.
    if(sub>0.){
      vec2 water=p-vec2(.18*sin(.3*time),.79);
      float cone=water.x/(.8-water.y);
      float shafts=noise2(vec2(cone*31.+neb*2.,time*.17));
      vec3 deep=vec3(.005,.029,.104);
      vec3 light=vec3(.14,.74,.81)*(.21+.43*pow(shafts,3.));
      col=mix(col,deep+.32*col+light*exp(1.7*(p.y-.26)),sub*.81);
      vec2 air=vec2(p.x*48.+.73*sin(time+p.y*8.),p.y*27.-time*1.45);
      float bubble=length((fract(air)-.5)*vec2(1.,1.78));
      col+=sub*step(.957,hash(floor(air)))*exp(-abs(bubble-.148)*32.)*.51*vec3(.28,.96,1.);
    }
    col+=vec3(.43,.79,.87)*.003/(.008+abs(p.y-level));
    col+=dawn*vec3(.62,.27,.11)*exp(-abs(p.y)*3.);
  }
  if(world==3||world==5){
    float tide=storm()+ruins()+dawn;
    vec2 v=p-vec2(.13,.21);
    float rad=length(v);
    vec3 surface=mix(mainColor*.08,accent,.54+.39*sin(v.y*48.+neb*4.))*smoothstep(-.22,.16,v.y-v.x*.58);
    col=mix(col,surface,tide*(1.-smoothstep(.228,.232,rad)));
    col+=tide*mainColor*.004/(abs(rad-.23)+.006);
    col+=tide*stars*.68;
    if(world==5){
      // Front arc crosses the planet. Its far half is occulted by the disc.
      vec2 orbit=roll(.32+movement*.08*sin(.24*time))*v;
      float radius=length(orbit*vec2(1.,3.7));
      float phase=atan(orbit.y*3.7,orbit.x);
      float rim=.38+.026*movement*bands.x+.11*opening;
      float visible=max(step(orbit.y,0.),smoothstep(.226,.233,rad));
      float trace=.004/(.008+abs(radius-rim))+.0015/(.005+abs(radius-rim-.055));
      float sparks=pow(.5+.5*cos(phase*6.-time*2.7),10.);
      col+=visible*trace*mix(accent,mainColor,sparks)*(.26+.75*tide+.68*bands.y+sparks*(beat+bands.z));
    }
    col+=climax()*accent*.32*pow(.5+.5*cos(31.*atan(p.y,p.x)-time*.7+11.*r),13.)*exp(-2.*r);
  }
  if(battle>.5){
    col=mix(col,vec3(.008,.003,.022),climax()*(1.-smoothstep(.88,.96,d)));
    col+=climax()*vec3(.94,.41,.13)*exp(-abs(d-.952)*58.)*.84;
    if(battle<1.5){
    // A choir of gold pipes, with a split down the nave on each release.
    float ax=abs(p.x)-opening*.054;
    float cell=ax*35.;
    float index=floor(cell);
    float face=abs(fract(cell)-.5);
    float arch=abs(ax-.32);
    float roof=.01+.17*exp(-abs(ax)*14.)+.11*exp(-arch*27.)+.092*hash(vec2(index,42.));
    float cap=roof-.10*face;
    float silhouette=(1.-smoothstep(cap-.003,cap,p.y))*step(.0,ax);
    float windows=(1.-smoothstep(.06,.22,face))*smoothstep(-.04,.08,p.y)*step(p.y,roof-.042);
    float glint=exp(-abs(cap-p.y)*240.);
    vec3 stone=vec3(.039,.012,.082)+mainColor*.19*(.6-face)+accent*(.36*glint+windows*(.33+.63*bands.z));
    col=mix(col*.72,stone,silhouette);
    col+=accent*.25*exp(-abs(p.y-.01)*19.)*(.44+beat);
  }else{
    col*=.74*(1.-.41*smoothstep(3.1,4.,chapter));
    float constellations=pow(noise2(p*370.),24.)*smoothstep(.07,.38,abs(p.x));
    col+=vec3(.76,.57,.88)*constellations;
    col=mix(col,vec3(.032,.016,.075),.34*smoothstep(3.3,4.,chapter));
    col+=.105*vec3(.37,.14,.67)*exp(-abs(p.y)*3.);
    if(p.y<0.)col*=.24+.76*exp(p.y*6.);
  }
  }
  if(orchestraSpan>0.) {
    vec3 day=mix(vec3(.91,.34,.45),vec3(1.,.77,.41),exp(-3.8*abs(p.y-.05)));
    col=mix(col,day,.52*electric.w);
    col+=accent*electric.z*.24*exp(-abs(p.y)*6.);
  }
  if(world==0 && chapter<2.){
    vec2 rain=vec2(p.x*270.+p.y*43.,p.y*8.+time*3.1);
    float trail=step(.89,hash(floor(rain)))*(1.-smoothstep(.0,.13,abs(fract(rain.x)-.5)));
    col+=trail*(1.-fract(rain.y))*mainColor*.24*(1.-ruins());
  }
  if(world==4||world==7||world==0){
    float mistBand=exp(-abs(p.y-.047-.05*neb)*15.);
    col+=mistBand*mix(mainColor,accent,neb)*.26*neb;
  }
  if(world==4 && storm()>0.){
    // A rolling wall of ochre dust overtakes the sun. Wind moves the veils
    // across the route rather than dragging them with the camera.
    float wind=time*.27+1.4*storm();
    vec2 gust=vec2(3.7*p.x-wind,8.*p.y+1.7*sin(p.x*5.-wind));
    float curl=mist(gust+vec2(3.*neb,wind*.4));
    float wall=.13+.17*sin(p.x*4.-wind)+.19*(curl-.26);
    float dust=storm()*(1.-smoothstep(wall-.034,wall+.05,p.y));
    vec3 sand=mix(vec3(.29,.055,.016),vec3(1.,.55,.18),curl);
    col=mix(col,sand,dust*.93);
    col+=storm()*vec3(.81,.35,.1)*exp(-abs(p.y-wall)*31.)*(.25+bands.x*.32);
    vec2 ash=vec2(p.x*11.-time*6.,(p.y+p.x*.11)*301.);
    float grains=step(.93,hash(floor(ash)))*(1.-smoothstep(.02,.4,abs(fract(ash.y)-.5)));
    col+=vec3(1.,.74,.32)*grains*storm()*.38;
  }
  col+=smoothstep(.8,1.,streak)*mainColor*neb*.38;
  color=vec4(col,1.);
}`;
const vertex =
  `#version 300 es
` +
  uniforms +
  `
layout(location=0) in vec3 point;
layout(location=1) in vec4 data;
out vec3 local;
out float depth;
flat out int kind;
flat out float light;
void main(){
  float z=mod(data.x-travel+6.,144.)-6.+point.z;
  vec2 p=point.xy;
  float side=data.w;
  kind=int(data.y);
  light=data.z;
  local=vec3(point.xy,z+travel);
  // Reveal distant objects first. The same geometry travels through the
  // near plane instead of swapping the entire landscape on a beat.
  float fadeIn=smoothstep(.03,.97,chapter+(.32*min(1.,max(0.,z/64.))-.16)*sin(fract(chapter)*3.14159));
  if(abs(side)==1. && world!=4 && fadeIn>=1.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  if(side==7.){
    // A single continuous swimming skeleton. The flukes receive the strongest
    // deflection and the head leads the turn. Its depth is independent of the
    // wrapped road so the animal can stay in view for a whole phrase.
    float shift=time*.43+float(world)*2.;
    float phase=point.x*.37+time*1.65;
    float tail=1.-smoothstep(-8.,3.,point.x);
    float surf=world==2?immersion():1.;
    float sizeFactor=world==7?.67:1.;
    p.y+=tail*(1.32*sin(phase)+.42*point.z*cos(phase));
    p.y+=.22*abs(point.z)*sin(time*1.36+1.42)+.24*bands.y;
    p=roll(.14*sin(shift*.87))*p*sizeFactor;
    p.x+=7.6*sin(shift*.53);
    p.y+=4.45+1.2*sin(shift+.8)+17.*(1.-surf);
    z=22.+4.*cos(.54*shift)+point.z+tail*sin(phase);
    local=point;
  }else if(side>=8. && side<9.){
    // Towers rise block by block, peel back from the road, then lock
    // together from the base up as the opening ends.
    float level=16.*(side-8.);
    float progress=clamp((69.-z)/48.,0.,1.);
    float built=smoothstep(.0,.46,progress-.052*level);
    float pulse=clamp(opening+.33*burst+.16*response.x,0.,1.);
    float fan=pulse*movement*smoothstep(0.,7.,level);
    p.y-=(1.-built)*(3.+level*2.4);
    p.x+=sign(point.x)*((1.-built)*4.+fan*(2.+level));
    p.y+=fan*level*.43;
    p.x+=sign(point.x)*finale()*9.;
    p.y-=finale()*16.;
    light*=.64+.37*built+.39*(1.-abs(2.*built-1.))+.27*fan;
  }else if(side>=4. && side<=6.){
    float breeze=time*(world==7?.54:1.04)+data.x*.4;
    float height=clamp((point.y+2.35)*.24,0.,1.);
    float sway=world==2?.59:world==4?.12:.29;
    p.x+=sway*height*sin(breeze+point.y*.62);
    p.x+=sign(p.x)*opening*(world==7?1.5:3.);
    if(side==6.){
      p.x+=1.34*sin(time*.45+data.x);
      p.y+=.58*sin(breeze+point.x*1.6)+.16*bands.y;
    }
    if(side==5.)p=roll(.11*sin(breeze+point.z*.42))*p;
    if(world==6)p.y+=.44*sin(breeze+point.x*.8);
    if(world==0)p.x*=1.+.57*ruins();
    light*=.83+.13*sin(breeze+point.y)+.17*bands.y;
  }else if(side>=10.){
    float phase=side-10.;
    float along=clamp((z-3.)/58.,0.,1.);
    float at=chapter+.32*(along-.5)*sin(fract(chapter)*3.14159);
    float presence=1.-smoothstep(.06,.98,abs(phase-at));
    float off=1.-presence;
    p*=1.+off*off*8.;
    light*=.22+.78*presence;
    if((world==3 || world==5) && phase==3.)p=roll(.13*time+data.x*.037)*p;
    if(world==2 && phase==2.)p.y+=.55*sin(time+data.x);
    if(world==7 && phase==3.)p.y+=.22*sin(time+data.x);
    if(world==0 && phase==1. && kind==2) p.y+=.16*sin(time*1.6+data.x);
    if(world==4 && phase==1.) {
      float loose=smoothstep(-1.,4.,point.y);
      p.y+=.23*sin(local.z*2.+time*4.)*loose;
      p.x+=loose*(.68+.34*sin(time*3.+point.y*1.3))*(1.+bands.x);
    }
    // Paired buildings open as the camera approaches. A smooth near limit
    // keeps all motion clear of the foreground touch targets.
    if(world==0 || world==6 || (world==2 && phase==3.)){
      float gate=(1.-smoothstep(4.,26.,z))*movement;
      float lift=smoothstep(-2.,5.,point.y);
      p.x*=1.+gate*(.19+.48*opening)*lift;
      p.y+=gate*(1.23+opening*1.4)*lift;
    }
    if(battle>.5){
      p.x*=aisle()/6.8;
      if(phase==1.)p.x+=sign(p.x)*2.6;
      if(phase==2.)p.y+=.36*sin(time*1.6+data.x);
      if(phase==3.)p.y+=bands.z*1.25;
      if(phase==4.)p.y+=2.4+beat*.4;
      light*=.47+.28*bands.z+.19*beat;
    }
    if(world==6 && phase==3.)light*=.82+.45*bands.y;
    if(world==0 && phase==1. && kind==2)light*=.8+.45*beat;
  }else if(side!=3. && world!=4){
    if(abs(side)==1.){
      p*=1.+fadeIn*fadeIn*12.;

    }else if(world==0){
      p.x*=1.+1.8*fadeIn;
      p.y-=fadeIn*(13.+9.*finale());
    }else if(world==1 || world==7){
      p.y-=fadeIn*17.;
    }else if(world==3)p.xy*=1.+fadeIn*2.;
  }
  if(abs(side)==2.) {
    p.y-=13.*(1.-ruins());
  }
  if(abs(side)==1.){
    float reveal=smoothstep(.0,1.,chapter);
    float expansion=smoothstep(.8,1.,streak);
    p.x*=1.+movement*(.37*storm()+.65*finale()+.8*expansion);
    if(world==0) p.y+=movement*(3.*storm()+5.*climax());
    if(world==1) p.y+=movement*ruins()*(3.+sin(data.x)*2.);
    if(world==2) p.y+=movement*ruins()*sin(data.x*.26)*2.;
    if(world==4) p.y-=15.*(1.-storm());
    if(world==6) p.y*=1.+movement*ruins()*.6;
    if(world==7) p.y+=movement*(3.5*storm()+1.3*ruins());
    if(world==2){
      float a=abs(point.x)-2.3;
      float wave=sin(.22*local.z-time*1.8+a*.47)+.4*sin(.53*local.z+time*2.3-a);
      p.y+=a*(.17+movement*.08*bands.x)*wave+movement*.15*bands.y;
      p.x+=side*.24*a*cos(time+local.z*.15);
    }
    if(world==7) p.y+=.55*sin(time*.8+local.z*.09)+movement*bands.y*.35;
    if(world==6) p.y+=movement*bands.x*.48+opening*6.;
    if(battle>.5){
      p.x+=sign(p.x)*movement*(.5*bands.y+1.6*burst);
      light*=1.+.45*beat+.54*bands.z;
    }
    if(world==3 || world==5){
      p.y*=1.+movement*ruins()*.65;
      if(world==5){p*=1.+movement*(.052*bands.x+.12*burst);light*=1.+.5*bands.y+.35*beat;}
      float angle=world==5 ? -time*.18+data.x*.08726646 : time*.11+data.x*.065;
      p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
      p*=1.+opening*1.3;
    }else{
      p.x+=side*opening*(8.+.11*z);
      if(world==1) p.y+=burst*(6.+5.*sin(data.x))+movement*bands.x*.3;
      if(world==0) p.xy*=1.+movement*.024*bands.x;
      p.y+=opening*(world==0?2.:-3.);
    }
  }
  if(world==1 && side==0.) p.x*=1.+opening*.68;
  if(side==3.){
    p*=1.+burst*1.9;
    if(world==1) p.y+=mod(time*1.8+data.x,10.)-4.;
    light*=.6+bands.z+burst;
  }
  // Shift successive structures by increasing angles down the tunnel.
  if(abs(side)==1. || side==3.){
    float depthMix=smoothstep(1.,48.,z);
    float pitch=world==2?.4:1.;
    p=roll(torsion*depthMix*pitch)*p;
    if(world==2) p.y+=abs(torsion)*max(0.,abs(p.x)-2.)*.48;
    if(world==1) p.y+=abs(torsion)*depthMix*5.;
  }
  if(orchestraSpan>0.){
    if(side==0. || (side>=8. && side<9.))p.x+=sign(p.x)*orchestraSpan;
    if(side>=10. && side<12.)p.x*=1.+orchestraSpan*.085;
  }
  if(abs(side)==1.) p.x+=sign(p.x)*cityPulse.w*2.7;
  depth=z;
  gl_Position=projectWorld(p,z);
}`;
const fragment =
  `#version 300 es
` +
  uniforms +
  noise +
  `
in vec3 local;
in float depth;
flat in int kind;
flat in float light;
out vec4 color;
void main(){
  vec3 col=mix(vec3(.016,.022,.066),mainColor,.16)*light;
  if(kind==1 || kind==2) col=(kind==1?mainColor:accent)*light*(.74+.32*beat+.46*bands.y)+vec3(.13)*bands.z;
  if(kind==3){
    vec2 p=vec2(local.x+local.z,local.y)*vec2(3.2,2.);
    float k=hash(floor(p));
    float lamp=step(.51,k)*step(.25,fract(p.x))*step(.62,fract(p.y));
    float block=hash(floor(p/vec2(4.,8.)));
    col+=mix(mainColor,accent,step(.64,block))*lamp*light*(.31+.85*block);
    col+=lamp*(cityWave(depth)*(mainColor+vec3(.52)) + vec3(1.,.51,.13)*cityPulse.z);
    float signboard=step(.92,block)*step(.38,fract(p.x*.25))*step(.3,fract(p.y*.125));
    col=mix(col,accent*(.46+.43*step(.5,k)),signboard);
    col+=mainColor*.11*light;
  }
  if(kind==4){
    float h=noise2(local.xy*1.5+local.z*.5);
    float crack=abs(h-.5);
    col=vec3(.12,.049,.093)*light+mainColor*(.015/(crack+.013))*(.53+bands.x);
    col+=accent*step(crack,.012)*.51;
  }
  if(kind==6){
    float ember=pow(.5+.5*cos(17.*local.y),4.);
    col=accent*(.85+.22*beat)+mainColor*ember*.38;
  }
  if(kind==5 && world==4){
    // Wind ripples break across the lee side of each dune.
    vec3 n=normalize(cross(dFdx(local),dFdy(local)));
    float sun=clamp(dot(n,normalize(vec3(.69,.44,.53))),.0,1.);
    float wind=sin(local.z*.19+local.x*.63+time*.16);
    float sand=.5+.5*cos(6.*local.z+local.x*2.7+wind*5.+local.y*4.);
    vec3 shade=mix(vec3(.18,.044,.09),mainColor,.32);
    col=mix(shade,mix(mainColor,accent,.46),sun)*(.62+.16*light+.11*sand);
    col+=accent*.17*exp(-abs(local.y-.5)*1.6)*sun;
    col=mix(col,vec3(.055,.058,.18)+mainColor*.11*sand,finale()*.81);
  }else if(kind==5){
    vec2 sea=vec2(abs(local.x)*2.1,local.z*1.25);
    float ripple=sin(sea.y*.45+sea.x*.54-time*1.8);
    float crest=.5+.5*sin(sea.x*.23+.22*local.z-time*1.8);
    float threads=abs(fract(sea.x+sin(sea.y*.4+time)*.46)-.5);
    float sheen=.017/(threads+.046);
    col=mix(vec3(.016,.03,.18),mainColor,.065+.14*crest);
    col+=mix(accent,mainColor,crest)*(sheen+.068*ripple+.13*pow(crest,5.));
    col*=smoothstep(1.9,5.,abs(local.x))*.68+.32;
  }
  if(kind==10 || kind==11){
    vec3 ocean=world==2?vec3(.13,.96,.92):mix(accent,vec3(1.,.61,.91),.49);
    float shimmer=.5+.5*sin(local.x*2.1+local.y*6.-time*2.1);
    vec3 skin=mix(vec3(.015,.027,.108),ocean,.09+.2*shimmer+.12*local.y);
    float pulse=pow(max(0.,sin(local.x*.78-time*1.53)),5.);
    float pores=step(.88,hash(floor(local.xy*9.)));
    col=kind==10?skin*light+pores*ocean*(.14+.43*pulse):mix(ocean,vec3(1.),.48)*light*(.86+.58*pulse+.48*bands.y);
  }else if(kind>=7){
    float veins=sin(local.x*7.+local.y*5.+local.z*1.7);
    vec3 tissue=mix(mainColor,accent,.46+.35*sin(local.y*.9+local.z*.54+time*.43));
    if(world==7)tissue=mix(vec3(.12,.77,.56),vec3(1.,.51,.76),.2+.67*finale());
    if(world==0)tissue=mix(vec3(.94,.07,.29),accent,.31+.19*veins);
    if(world==4)tissue=mix(vec3(.06,.27,.25),accent,.32);
    if(world==2)tissue=mix(vec3(.02,.49,.5),accent,.36+.17*veins);
    if(kind==7)col=mix(vec3(.014,.013,.052),tissue,.16+.06*veins)*light;
    else if(kind==8)col=(tissue*(.53+.17*veins)+vec3(.025,.028,.08))*light;
    else col=(.72*tissue+.27*accent+vec3(.18))*light*(.82+.27*beat+.34*bands.z);
  }
  // Refractive facets appear at x50 and fully illuminate at x100.
  float prism=smoothstep(.4,.6,streak);
  if(prism>0. && kind!=1 && kind!=2){
    float facet=.5+.5*cos(dot(local,vec3(.98,1.52,.38))+time*.55);
    col+=mix(mainColor,accent,facet)*prism*(.055+.42*pow(facet,12.))*(.6+bands.z);
  }
  if(world==4)col=mix(col,vec3(.63,.23,.08),storm()*.93*smoothstep(2.,33.,depth));
  if(world==2 && kind<10)col=mix(col,vec3(.014,.134,.24),immersion()*.65*smoothstep(3.,36.,depth));
  col+=echoLight(depth)*(accent+col)*.6;
  float fog=smoothstep(12.,132.,depth);
  col=mix(col,mainColor*.32+accent*.18+vec3(.09,.06,.12),fog);
  if(world!=3) col+=mainColor*.11*exp(-abs(local.y+2.)*.55);
  if(world==1) col+=accent*.26*exp(-abs(local.y+2.)*.55);
  col=mix(col,accent*.28+mainColor*.23,smoothstep(118.,137.,depth));
  color=vec4(col,1.);
}`;
// Perspective-projected water/road intersects the passing geometry at y=-2.3.
const floorFragment =
  `#version 300 es
` +
  uniforms +
  noise +
  `
out vec4 color;
void main(){
  vec2 p=(gl_FragCoord.xy/size-vec2(.5,.634))*vec2(size.x/size.y,1.);
  p=viewPlane(p);
  if(p.y>=-.013 || world==3) discard;
  float z=-1.702/p.y;
  float x=p.x*z/.74;
  float y=z+travel;
  gl_FragDepth=.997-.2/z;
  vec2 pos=vec2(x,y);
  float n=noise2(pos*vec2(.77,5.));
  float h=noise2(pos*vec2(.37,1.3)+time*.35);
  float reflection=exp(-abs(x)*.32)*(n*.8+.28);
  vec3 col=vec3(.01,.021,.065);
  if(world==0){
    if(orchestraSpan>0.){
      // Laminate the roadway over the waveguides at the foot of the piers.
      float lane=abs(x)/orchestraSpan;
      float joint=abs(mod(y+8.,16.)-8.);
      float conduit=abs(lane-2.7+.61*smoothstep(1.,1.61,joint));
      float bus=exp(-conduit*22.)+.18*exp(-abs(conduit-.18)*36.);
      float ripple=gridPulse(lane+.12*joint);
      float strip=exp(-abs(lane-3.18)*26.);
      float rippleMask=pow(.5+.5*cos(lane*13.),5.);
      vec3 wet=mix(mainColor,accent,clamp(.24+.54*h,0.,1.));
      col=vec3(.012,.017,.041)+wet*(.21*reflection+.12*h*n);
      col+=wet*(.52*bus+.42*strip+.07*rippleMask)*(.6+bands.x);
      col+=mix(vec3(.54,.87,1.),accent,.42)*ripple*(.11+1.12*bus+.78*strip);
      col+=.24*accent*electric.z*(bus+strip)+.18*vec3(1.,.43,.2)*electric.w*reflection;
      col*=1.-.84*smoothstep(3.35,3.8,lane);
      if(lane>3.76)discard;
    }else{
    vec2 grid=abs(fract(pos/vec2(1.6,4.))-.5);
    col+=mainColor*.075*step(min(grid.x,grid.y),.016);
    float rail=abs(abs(x)-4.5);
    col+=mainColor*.066/(rail+.046)*(.59+beat*.55);
    col+=accent*.41*exp(-abs(abs(x)-3.7)*11.);
    col+=accent*reflection*.52;
    col+=mainColor*.28*n*exp(-abs(abs(x)-5.));
    float bars=pow(.5+.5*cos(.94*y),4.);
    col+=mainColor*(.09+.34*bars)*exp(-abs(abs(x)-4.5)*.8)*(.7+beat);
    col+=accent*bars*.13*exp(-abs(x)*.24);
    }
  }else if(world==4){
    float ripple=.5+.5*cos(y*3.1+sin(x*1.9+3.*n)*3.);
    col+=mainColor*(.16+.42*h+.11*ripple)+accent*reflection*.45;
  }else if(world==1){
    float lava=abs(.6*h+.4*n-.5);
    col+=mainColor*(.018/(.024+lava)+reflection*.68)*(.62+bands.x*.49);
    col+=accent*.59*step(lava,.015);
  }else{
    col+=mainColor*(.18*n+.28*h+.12)*(.53+bands.x*.38);
    col+=vec3(1.,.89,.63)*reflection*(.19+.57*h);
    col+=accent*pow(n,5.)*.36;
    col+=mainColor*.2*exp(-abs(abs(x)-2.4)*1.5);
    col+=accent*.16*noise2(pos*vec2(4.,2.));
  }
  col=mix(col,accent*.45+mainColor*.45+vec3(.15),smoothstep(14.,106.,z));
  if(world==4)col=mix(col,vec3(.06,.08,.23)+.12*h*accent,finale()*.87);
  if(world==0||world==6){
    float plank=abs(fract(y*.74)-.5);
    float edge=abs(abs(x)-4.5);
    vec3 deck=mix(vec3(.036,.024,.061),mainColor,.15+.17*n);
    deck+=accent*(.035/(edge+.045)+.04*step(plank,.06));
    col=mix(col,deck,(storm()+ruins()+climax())*.84);
  }
  if(world==0||world==2||world==6||world==7){
    vec3 clouds=mix(vec3(.135,.076,.25),accent,.16+.43*h*n);
    clouds+=mainColor*.31*reflection;
    col=mix(col,clouds,finale()*.78);
  }
  if(world==1)col=mix(col,mainColor*(.18+.36*n)+accent*reflection*.45,ruins()+finale());
  if(battle>.5){
    float river=abs(x+sin(y*.19)*.72+.35*n);
    float nave=abs(x)/aisle();
    float base=abs(fract((y+6.)/12.)-.5);
    float seam=abs(fract(nave*4.)-.5);
    col=mix(vec3(.024,.012,.048),mainColor,.09+.09*h);
    col+=.055*accent*(step(.49,base)+step(.48,seam));
    col+=accent*exp(-abs(nave-.51)*100.)*(.25+bands.x*.45);
    col+=mix(mainColor,accent,h)*pow(n,3.)*exp(-base*6.)*smoothstep(.23,.72,nave);
    col+=(.1+bands.x*.14+burst*.28)*accent*exp(-river*.82)*(.6+h);
    // Incised bronze rosettes at the foot of each arcade.
    vec2 slab=vec2(x,mod(y+6.,12.)-6.);
    float radius=length(slab);
    float petal=cos(12.*atan(slab.y,slab.x+.0001))*.31;
    float etched=min(abs(radius-2.85),min(abs(radius-2.59),abs(radius-1.82-petal)));
    float cut=1.-smoothstep(.014,.047+min(.19,fwidth(radius)),etched);
    float veins=exp(-abs(abs(x)-1.38-.12*cos(y*1.52))*55.);
    float path=abs(x)+abs(slab.y)*.13;
    col+=mix(vec3(.33,.145,.05),accent,sacred.y*.7)*(.34*cut+.17*veins)*exp(-z*.045);
    col+=.059*mainColor*noise2(pos*2.66);
    col+=sacred.y*exp(-abs(path-sacred.x*38.)*1.72)*accent*(.14+.52*exp(-seam*22.));
    col*=.67+.33*sacred.w;
  }
  col+=cityWave(abs(y))*(mainColor+accent)*.41;
  col+=echoLight(abs(y))*(mainColor+col);
  if(world==0){
    float wet=noise2(vec2(x*2.,y*.26+3.*n));
    float lamp=abs(abs(x)-3.4-.54*wet);
    col+=mix(mainColor,accent,h)*wet*wet*.38/(.32+lamp)*(.55+.35*beat);
  }
  if(world==4){
    float drift=sin(x*.49+y*.08+time*.23)+.4*sin(y*.26);
    float ridge=.5+.5*cos(y*5.+drift*7.+x*2.);
    col*=.72+.35*smoothstep(.15,.83,drift)+.24*ridge;
    if(storm()>0.){
      float haze=mist(vec2(x*.19-time*1.9,y*.82+x*.26));
      col=mix(col,vec3(.65,.215,.032)+accent*haze*.34,storm()*(.32+.61*clamp(haze,0.,1.)));
    }
  }
  if(world==2||world==7){
    vec2 uv=pos*.77+vec2(time*.31,-time*.26);
    float caustic=abs(sin(uv.x+sin(uv.y))+sin(uv.y*1.46+sin(uv.x+time*.32)));
    col+=accent*.18*exp(-caustic*10.)*exp(-z*.045);
  }
  if(world==2) {
    float sandbank=noise2(vec2(x*.14,y*.27+time*.28));
    vec2 ripple=vec2(x*.92,y*.56);
    float crest=sin(ripple.x+sin(ripple.y+time))+cos(ripple.y*1.33+sin(ripple.x*.52+time));
    vec3 reef=vec3(.003,.046,.115)+vec3(.019,.18,.24)*sandbank+.14*col;
    reef+=vec3(.2,.73,.71)*.012/(abs(crest)+.041)*sandbank;
    col=mix(col,reef,immersion());
  }
  float pathLight=abs(abs(x)-2.4-.55*sin(.3*y));
  col+=smoothstep(.8,1.,streak)*mix(mainColor,accent,h)*.07/(pathLight+.08);
  color=vec4(col,1.);
}`;
function create(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw Error(
        gl.getProgramInfoLog(p) +
          gl
            .getAttachedShaders(p)
            .map(s => gl.getShaderInfoLog(s))
            .join(' ')
      );
    }
    const names = [
      'up','optics','zMap','music','origin','detailLevel','metro','shade','joints','angles','mount','carving','metal','voices','sacred',
      'pose', 'orchestraSpan', 'pipes', 'gate', 'camera',
      'response',
      'cityPulse', 'battle','electric',
      'pull',
      'torsion',
      'chapter',
      'streak',
      'size',
      'time',
      'travel',
      'opening',
      'burst',
      'beat',
      'movement',
      'world',
      'mainColor',
      'accent',
      'bands',
    ];
    return { p, ...Object.fromEntries(names.map(name => [name, gl.getUniformLocation(p, name)])) };
  }
  const sky = program(skyVertex, skyFragment),
    ground = program(skyVertex, floorFragment),
    geometry = program(vertex, fragment);
  const finish = program(skyVertex, composite);
  const target = gl.createFramebuffer(),
    depth = gl.createTexture(),
    texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.bindTexture(gl.TEXTURE_2D,depth);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  let choose,quality,tw=0,th=0;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i ? 4 : 3, gl.FLOAT, false, 28, i ? 12 : 0);
  }
  let sea, municipal, veil, mask, temple, artwork, band, instruments, statues, sculpt, active,
    count,
    sections,
    plants,
    previousTrack,
    last = -10,
    budget = 680000,
    slow = 0;
  let pipes;
  return (track, t, w, h, beats, fx, m, mid, high) => {
    if (gl.isContextLost()) return false;
    const world = worlds[track] ?? worlds.boss1;
    const civic=track==='boss1'&&!!m.energy.symphony&&!m.menu;
    if(band&&(track!=='boss1'||municipal!==civic)){
      band.dispose();gl.deleteProgram(instruments.p);
      if(municipal){gl.deleteProgram(veil.p);veil=mask=undefined}
      band=instruments=undefined;last=-10;
    }
    const choir = track === 'finalbattle';
    if(!choir && statues){
      statues.dispose();
      gl.deleteProgram(sculpt.p);
      statues=sculpt=undefined;
    }
    if(!choir && temple){
      temple.dispose();
      for(const {p} of [artwork,veil]){
        gl.deleteProgram(p);
      }
      temple=artwork=veil=mask=undefined;
    }
    if (choir && statues === undefined) {
      try {
        statues = statueMesh(gl);
        if (statues) {
          const common = '#version 300 es\n' + uniforms;
          sculpt = program(common + statueVertex, common + statueFragment);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        }
      } catch (e) {
        statues = null;
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        console.warn('RIFT • décor de secours', e);
      }
    }
    if(choir && temple===undefined){
      try{
        loadSanctuary();
        temple=sanctuaryMesh(gl);
        if(temple){
          const common='#version 300 es\n'+uniforms;
          artwork=program(common+sacredVertex,common+sacredFragment);
          veil=program(skyVertex,veilShader);mask=exposures();
        }
      }catch(error){
        temple=null;
        console.warn('RIFT • sanctuaire',error);
      }finally{
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      }
    }
    const nave = choir && statues;
    if(track==='boss1' && band===undefined){
      municipal=civic;
      try{
        if(civic)loadMetropolis();else loadCity();
        band=civic?orchestraMesh(gl):cityMesh(gl);
        if(band){
          const common='#version 300 es\n'+uniforms;
          instruments=civic?program(common+skylineVertex,common+skylineFragment):program(common+cityVertex,common+cityFragment);
          if(civic){veil=program(skyVertex,veilShader);mask=exposures()}
        }
      }catch(error){
        band=null;
        console.warn('RIFT • orchestre',error);
      }finally{
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      }
    }
    const orchestra=track==='boss1' && band && !m.menu;
    const ocean=track==='attraction2'&&m.energy.cosmos&&!m.menu;
    if(!ocean&&sea){sea.dispose();sea=null;last=-10}
    if(ocean&&!sea){
      loadCosmos();
      sea=cosmosMesh(gl,program,skyVertex,veilShader,exposures);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      if(!sea)return false;
      last=-10;
    }
    if (m.prepare) return !!band;
    // The civic pass draws its own indexed meshes.
    if (!ocean && !(civic && band) && active !== world) {
      const vertices = meshFor(world.id);
      const districts = itinerary(track).map(([, , type], i) => district(type, i));
      districts.push(garden(world.id));
      const bytes = vertices.byteLength + districts.reduce((sum, m) => sum + m.byteLength, 0);
      gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
      let offset = vertices.byteLength;
      sections = districts.map(m => {
        const first = offset / 28;
        if (m.length) gl.bufferSubData(gl.ARRAY_BUFFER, offset, m);
        offset += m.byteLength;
        return [first, m.length / 7];
      });
      plants = sections.pop();
      count = vertices.length / 7;
      active = world;
      last = -10;
    }
    if(track!==previousTrack||quality!==profile()){
      quality=profile();
      choose=governor(quality,compact());
      last=-10;
      budget=680000;
      slow=0;
    }
    previousTrack = track;
    const dt = t - last;
    // Atelier copies the WebGL buffer after every seek, even at identical times.
    // A presented frame cannot be reused with preserveDrawingBuffer off.
    const copyForMonitor = (track === 'finalbattle'||civic||ocean) && m.energy.viewportWidth;
    if (!copyForMonitor && dt >= 0 && dt < 0.014 && canvas.width > 0) return true;
    if (!m.menu && dt > 0.038 && dt < 0.5) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow >= 10 && budget > 165000) {
      budget = Math.floor(budget * 0.55);
      slow = 0;
    }
    const scale = Math.min(devicePixelRatio, 1.35, Math.sqrt((m.compact ? 112000 : m.menu ? 155000 : budget) / (w * h)));
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    const family=track==='boss1'?1:track==='attraction2'?2:choir?3:0;
    const level=family&&!m.menu&&!m.energy.fixed&&!m.energy.stillTheatre?choose(t):0;
    const bloom=level>0 || (!ocean && !m.compact && budget>275000);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloom ? target : null);
    if (canvas.width !== width || canvas.height !== height || last === -10) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    if(bloom && (tw!==width||th!==height)){
      tw=width;th=height;
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
      gl.bindTexture(gl.TEXTURE_2D,depth);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT16,width,height,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
      gl.bindTexture(gl.TEXTURE_2D,null);
    }
    last=t;
    function present(state,gain,x=.5,y=.634){
      if(!bloom)return;
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,depth);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(finish.p);
      gl.uniform1i(finish.zMap,1);
      gl.uniform2f(finish.size,width,height);
      const bank=(m.energy.roll??0)+(m.energy.spin??0);
      const upX=-Math.sin(bank),upY=Math.cos(bank);
      // Match the eclipsed sun in skyFragment, including barrel rolls.
      const elevation=choir?.191:0;
      gl.uniform2f(finish.origin,x+upX*elevation*height/width,y+upY*elevation);
      gl.uniform2f(finish.up,upX,upY);
      const music=state?signals(track,state):[m.impact,m.bass,mid,high];
      gl.uniform4fv(finish.music,music.map(v=>Number.isFinite(v)?Math.max(0,Math.min(v,1)):0));
      gl.uniform4f(finish.optics,family,level,gain,ripple(t,fx));
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    if(ocean){
      const look=sea.render(t,width,height,m,w,h,level);
      present(look.s,look.light,look.x,look.y);
      return true;
    }
    const { open, burst, distance } = flight(t, beats, fx, world);
    const { steady, fixed } = m.energy;
    const trance = m.energy.trance ?? 0;
    const chapter = m.chapter;
    const hall=choir && temple && !m.menu && !fixed;
    const urban=orchestra && band.at(fixed?0:t,steady,m.energy.live);
    const act=hall && temple.at(t,fx,steady,m.energy.live);
    const rift=m.energy.rift;
    if(rift){
      if(act){
        act.rift=rift;
        if(rift.age>=0){
          act.propagation=rift.age;
          act.amplitude=Math.max(act.amplitude,rift.light);
        }
      }
      if(urban){
        urban.rift=rift;
        urban.hammer=Math.max(urban.hammer,rift.accent);
        urban.brass=Math.min(1,urban.brass+.5*rift.cut);
        urban.synth=Math.min(1,urban.synth+.5*rift.dance);
        urban.strings=Math.min(1,urban.strings+.62*Math.abs(rift.rise));
        urban.bass=Math.min(1,urban.bass+.55*rift.charge);
        if(rift.age>=0){
          urban.age=rift.age;
          urban.force=Math.max(urban.force,rift.light);
        }
      }
    }
    const strength=hall?Number(document.getElementById('sacredLight')?.value??85)*.01:1;
    const colors = hues(track, chapter);
    const power = Math.max(0, trance - 0.4) * 1.5;
    const neon = colors.map((rgb, j) =>
      rgb.map((v, i) => {
        const base = v + ((m.energy.palette?.[j][i] ?? v) - v) * (m.energy.tint ?? 0) * 0.24;
        const mastered = base + ((j ? [1, 0.22, 0.71] : [0.25, 1, 0.95])[i] - base) * power * 0.85;
        return mastered + ([1, 0.63, 0.17][i] - mastered) * m.energy.power * 0.48;
      })
    );
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    const city = m.energy.boss;
    const wave = city?.waves.findLast(w => w.kind !== 'cut' && city.t >= w.time);
    const age = wave ? city.t - wave.time : 0;
    const glow = wave ? city.strength * (wave.resonant ? 2 : wave.paired || wave.kind !== 'tap' ? 1.4 : .82) : 0;
    const fracture = city?.waves.findLast(w => w.kind === 'cut' && w.collision);
    const split = fracture && !fixed && !steady ? city.strength *
      Math.sin(Math.PI * Math.min(1, Math.max(0, (city.t - fracture.time) / .54))) ** 2 : 0;
    for (const u of hall ? [sky, artwork] : orchestra ? civic ? [sky,instruments]:[sky, ground, instruments] : nave ? [sky, ground, geometry, sculpt] : [sky, ground, geometry]) {
      if (u === ground || u === artwork || u===instruments) {
        gl.enable(gl.DEPTH_TEST);
        if (world.id === 3) continue;
      }
      gl.useProgram(u.p);
      gl.uniform2f(u.size, width, height);
      gl.uniform1f(u.detailLevel,level);
      gl.uniform4f(u.sacred,act?.propagation??-2,(act?.amplitude??0)*strength,act?.air??0,strength);
      gl.uniform4f(u.cityPulse, age, glow, city ? city.strength * (city.charge + .24 * Math.max(0, trance - .2)) : 0, split);
      gl.uniform2f(u.response, m.energy.impact ?? 0, m.energy.resonance ?? -1);
      gl.uniform1f(u.pull, m.energy.pull ?? 0);
      gl.uniform1i(u.world, world.id);
      gl.uniform1f(u.battle, civic&&band ? 3 : hall ? 2 : track === 'finalbattle' ? 1 : 0);
      gl.uniform1f(u.orchestraSpan, orchestra ? Math.min(1.38,Math.max(.69,width/height*.74)) : 0);
      gl.uniform4f(u.electric,urban?.age??-1,urban?.force??0,urban?.charge??0,urban?.sunrise??0);
      gl.uniform2f(u.camera, (m.energy.roll ?? 0) + (m.energy.spin ?? 0), m.energy.dive ?? 0);
      gl.uniform1f(u.chapter, chapter);
      gl.uniform1f(u.streak, trance);
      gl.uniform1f(u.torsion, m.energy.twist ?? 0);
      gl.uniform1f(u.time, fixed ? 0 : steady ? t * 0.28 : t);
      gl.uniform1f(u.travel, orchestra ? urban.distance : fixed ? 0 : steady ? t * world.speed * 0.36 : distance + m.energy.extra);
      gl.uniform1f(
        u.opening,
        fixed
          ? 0
          : steady
            ? open * 0.22
            : Math.max(open, power * 0.55, m.energy.opening ?? 0, Math.max(0, trance - 0.4) * 1.48)
      );
      gl.uniform1f(u.burst, fixed ? 0 : steady ? burst * 0.18 : Math.max(burst, power * 0.55));
      gl.uniform1f(u.movement, fixed ? 0 : steady ? 0.22 : 1);
      gl.uniform1f(u.beat, Math.max(m.kick, m.pulse * 0.72));
      gl.uniform3fv(u.mainColor, neon[0]);
      gl.uniform3fv(u.accent, neon[1]);
      gl.uniform3f(u.bands, m.bass, mid, high);
      if(u===artwork){
        temple.render(u,act,t,steady?t*world.speed*.36:distance+m.energy.extra,width/height,m.compact,!!m.energy.solarChoir);
        continue;
      }
      if (u === instruments) {
        band.render(u,urban,fixed?0:t,m.compact);
        continue;
      }
      if (u === sculpt) {
        statues(u, fixed ? 0 : t, m.energy.live, m.compact, fixed || m.menu ? null : gateAt(t,fx,steady));
        continue;
      }
      if (u === geometry && nave) {
        for(let i=Math.max(1,Math.floor(chapter));i<=Math.ceil(chapter);i++){
          const [first,length]=sections[i];
          if (length) gl.drawArrays(gl.TRIANGLES,first,length);
        }
        continue;
      }
      if (u !== geometry) gl.drawArrays(gl.TRIANGLES, 0, 3);
      else if (chapter >= 1 && (world.id === 2 || world.id === 5 || world.id === 6)) {
        gl.drawArrays(gl.TRIANGLES, count - particleVertices, particleVertices);
      } else gl.drawArrays(gl.TRIANGLES, 0, count);
      if (u === geometry) gl.drawArrays(gl.TRIANGLES, ...plants);
      if (u === geometry)
        for (let i = Math.floor(chapter); i <= Math.ceil(chapter); i++) {
          const [first, length] = sections[i];
          if (length) gl.drawArrays(gl.TRIANGLES, first, length);
        }
    }
    if(urban&&rift&&civic){
      pipes??=colonnade(gl,program,organ,[0x192144,0xcbccde,0xd78f4c,0x24f7ff,0xff5569]);
      // Two banks of keys fold into a vaulted organ on the bridge.
      // Stations use the very same accelerated odometer as Orphéon's buildings.
      const distance=urban.distance,first=Math.floor(distance/9);
      const bridge=Math.max(0,Math.min(1,(t-50)/5,(91-t)/5));
      const span=Math.min(1.38,Math.max(.69,width/height));
      for(let j=first;j<first+(m.compact?6:9);j++){
        const z=9*j-distance;
        if(z<-.8)continue;
        const pulse=rift.age<0?0:Math.exp(-Math.abs(z-68*rift.age)*.17);
        const fold=bridge*.79+rift.rail*.53+.48*rift.drop;
        for(const side of [-1,1]){
          const open=.18+.51*urban.brass+.54*rift.open+.47*pulse;
          const note=Math.max(0,Math.cos(j*1.6-urban.pitch*4-t*3))*urban.keyboard;
          const x=side*span*(4.88+.88*rift.spread+.5*Math.sin(j))+.92*rift.sweep;
          pipes.put(x,-1.85+1.23*rift.rise,z,1.93+.32*note,open,
            .35+note+pulse+rift.light*.53,-.29+.48*rift.charge,side*(.14+.33*fold+.18*rift.cut));
          if(bridge||rift.rail||rift.drop){
            const r=Math.min(1,fold);
            pipes.put(x,3.54,z,1.34*r,open,.45+rift.light+pulse,.39,side*(1.41-.34*rift.pull));
          }
        }
      }
      pipes.draw(width/height,(m.energy.roll??0)+(m.energy.spin??0),m.energy.dive??0);
    }
    if((hall||civic&&band) && m.foreground?.length){
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(veil.p);
      gl.uniform2f(veil.size,width,height);
      gl.uniform1fv(veil.shade,mask(m.foreground,t,w,h));
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.disable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ZERO);
    }
    present(act||(civic&&urban),strength,.5,.634+(m.energy.dive??0)*.13);
    return true;
  };
}

let draw;
export function prepareWorld() {
  const canvas = document.getElementById('voyage');
  if (!canvas) return;
  try {
    draw = create(canvas);
  } catch (e) {
    console.warn('RIFT • rendu allégé', e);
  }
  canvas.onwebglcontextlost = e => {
    e.preventDefault();
    draw = null;
  };
  canvas.onwebglcontextrestored = prepareWorld;
}
export function voyage(...args) {
  return draw?.(...args) ?? false;
}
