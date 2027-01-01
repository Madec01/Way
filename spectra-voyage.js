// The original worlds render directly in display RGB. Keep their colour space,
// camera and world buffer. Sample the scene before the separate gesture canvas.
export function signals(track,s){
 if(track==='boss1')return [s.coil,s.bass,Math.max(s.brass,s.keyboard),Math.max(s.synth,s.strings)];
 if(track==='attraction2')return [s.kick,s.wave0,s.pitch,s.echo];
 return [s.kick,s.synth,s.lead,s.chorus];
}
export function ripple(t,fx){
 const drop=fx?.findLast(e=>e.type==='drop' && e.time<=t);
 return drop && t-drop.time<1.1 ? (t-drop.time)*.92 : 2;
}

export const composite=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 size,origin,up;
uniform vec4 music,optics; // family, quality, gain, wave radius
uniform sampler2D scene,zMap;
out vec4 color;
float metres(vec2 uv,bool theatre){
 float z=texture(zMap,uv).r;
 return (theatre?.06:.2)/max(.0005,(theatre?.9995:.997)-z);
}
void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec2 p=uv-.5;
 float vignette=1.-.84*dot(p,p);
 if(optics.y<.5){
   vec3 c=textureLod(scene,uv,0.).rgb;
   c+=max(textureLod(scene,uv,2.4).rgb-.145,0.)*.36+max(textureLod(scene,uv,4.6).rgb-.093,0.)*.47;
   color=vec4(c*vignette,1.);
   return;
 }
 bool city=optics.x==1.,theatre=optics.x==2.;
 vec2 ray=uv-origin;
 vec2 xy=ray*vec2(size.x/size.y,1.);
 float r=length(xy),gain=optics.z;
 float ring=exp(-48.*abs(r-optics.w))*(1.-smoothstep(.42,.94,optics.w));
 uv+=ray*ring*.021*gain;
 float depth=metres(uv,theatre);
 vec3 c=textureLod(scene,uv,0.).rgb;
 vec3 hot=textureLod(scene,uv,2.1).rgb;
 vec3 mist=textureLod(scene,uv,4.8).rgb;
 vec3 glow=max(hot-.29,0.)*.51+max(mist-.18,0.)*.42;
 vec3 light;
 float shaft=0.;
 if(city){
   light=mix(vec3(.05,.69,1.),vec3(1.,.41,.09),smoothstep(.14,.81,music.z));
   // Long anamorphic reflections from illuminated windows.
   vec2 dx=vec2(12./size.x,0.);
   vec3 bars=textureLod(scene,uv+dx,3.).rgb+textureLod(scene,uv-dx,3.).rgb;
   glow+=max(bars-.61,0.)*(.19+.23*music.w);
   // Reflect bright overhead windows on deck planes. Normals are inferred
   // from view-space depth, so reflections bank with a Flow.
   vec3 view=vec3(xy/.74,1.)*depth;
   vec3 norm=cross(dFdx(view),dFdy(view));
   norm*=inversesqrt(max(dot(norm,norm),1.e-14));
   float floorMask=smoothstep(.86,.99,abs(dot(up,norm.xy)))*step(dot(up,xy),-.07);
   vec2 reflected=xy-1.42*up*dot(up,xy);
   vec2 sampleUV=origin+reflected*vec2(size.y/size.x,1.);
   vec3 lacquer=textureLod(scene,sampleUV,2.4).rgb;
   c+=gain*floorMask*lacquer*(.18+.16*music.y);
   c*=vec3(1.05,1.08,1.14);
 }else if(theatre){
   light=mix(vec3(.15,.83,1.),vec3(.87,.23,1.),smoothstep(.04,.64,music.z));
   // Refraction confined to the peripheral scenery.
   vec2 offset=ray*(.002+.004*music.w)*smoothstep(.25,.68,r)*gain;
   c.rb=mix(c.rb,vec2(texture(scene,uv+offset).r,texture(scene,uv-offset).b),.52);
   c*=vec3(1.07,1.04,1.1);
 }else{
   light=mix(vec3(.62,.27,.95),vec3(1.,.6,.19),.38+.62*music.w);
   c*=vec3(1.14,1.035,1.08);
   float angle=atan(xy.y,xy.x+.00001);
   float corona=pow(.5+.5*cos(angle*27.+1.2*sin(angle*11.)),6.);
   shaft=(.17*music.z+.22*music.w)*(.6+2.6*corona);
   glow+=light*corona*smoothstep(.04,.18,r)*exp(-2.6*r)*(.08+.17*music.y);
 }
 float air=smoothstep(3.,28.,depth);
 if(optics.y>1.5){
   float occ=0.;
   for(int i=1;i<=8;i++){
     float fi=float(i);
     vec2 d=vec2(cos(fi*2.4),sin(fi*2.4))*(2.+.56*fi)/size;
     float dz=1.-metres(uv+d,theatre)/depth;
     occ+=smoothstep(.004,.032,dz)*(1.-smoothstep(.055,.19,dz));
     vec3 b=textureLod(scene,uv-ray*(fi*.098),2.6).rgb;
     shaft+=max(0.,dot(b,vec3(.27,.58,.15))-.16)*.33;
   }
   c*=1.-.034*occ*gain;
 }
 float beam=shaft*air*exp(-2.8*r)*(.24+.27*music.z+.37*music.w);
 float kick=music.x*exp(-4.*r)*.15;
 vec3 aura=light*(beam+kick+.14*ring+.038*air*(.48+music.y));
 c+=gain*(glow*(.71+.31*music.y+.26*music.x)+aura);
 c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.07);
 c=c/(1.+max(c-.72,0.)*.57);
 color=vec4(c*(.23+.77*vignette),1.);
}`;
