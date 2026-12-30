// Boss 1 • all envelopes and mechanical phases use master time, including seeks.
let assets,loading;
export function loadOrchestra(){
  return loading ??= Promise.all(['orchestra.bin','orchestra.json'].map(async file=>{
    const r=await fetch('tracks/boss1/'+file);
    if(!r.ok)throw Error(file);
    return file.endsWith('.bin')?r.arrayBuffer():r.json();
  })).then(pair=>{assets=pair}).catch(e=>{loading=null;console.warn('RIFT • orchestre',e)});
}

export function playParts(score,t,live){
  const level=i=>live?.[i]??1;
  const frame=t*25,index=Math.floor(frame),u=frame-index;
  const sample=row=>((row[index]||0)*(1-u)+(row[index+1]||0)*u)/255;
  let cone=0,hammer=0,skin=0,keys=0,slide=0;
  for(const [tick,v] of score.kicks){
    const age=t-tick/100;
    if(age<0)break;
    if(age<.32)cone+=v/255*Math.exp(-age*12)*Math.cos(age*35);
  }
  for(const [tick,v] of score.drums){
    const age=t-tick/100;
    if(age<-.13)break;
    if(age>.18)continue;
    const gain=level(0);
    hammer=Math.max(hammer,gain*Math.max(0,1-Math.abs(age)/(age<0?.13:.105)));
    if(age>=0)skin=Math.max(skin,gain*(.3+.7*v/255)*Math.exp(-age*21));
  }
  const brass=sample(score.brass)*level(3);
  for(const [start,end,pitch] of score.valves){
    if(start>t*100)break;
    if(end<t*100)continue;
    keys|=1<<(pitch%3);
    slide=Math.max(slide,(78-pitch)/40);
  }
  return {pose:[cone*level(0),hammer,skin,brass],pipes:[keys,slide*brass,sample(score.bass)*level(1)]};
}

export const orchestraVertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 part;
uniform vec4 pose;
uniform vec3 pipes,gate;
out vec3 N,P;
out float depth;
flat out int surface,family;
void main(){
  int g=int(part.y);
  surface=int(part.x);
  family=g<2?0:g<7?1:2;
  vec3 p=point*.0005,n=normal;
  P=p;
  float side=gl_InstanceID%2==0?-1.:1.;
  float offset=6.*float(family);
  float line=floor((travel-offset+12.)/18.)+float(gl_InstanceID/2);
  float bay=mod(line,3.);
  float z=line*18.-travel+offset;
  float span=4.3*max(.88,size.x/size.y);
  float radius=1.,yaw=-.77,pitch=.0;
  vec2 base;
  if(family==0){
    float r=length(p.xy);
    if(p.y>1.02)r=length(vec2(abs(p.x)-.32,p.y-1.35))/.298;
    if(g==1)p.z+=pose.x*.41*(1.-smoothstep(.21,.76,r));
    radius=(bay==1.?1.55:bay==2.?2.02:2.52)+.19*storm();
    base=vec2(span+.36, radius-1.31+ruins()*2.2);
    if(gate.z>.5){
      radius=min(3.35,span*.7);
      z=gate.x;
      yaw=-.56*gate.y;
      base=vec2(radius*1.18+gate.y*span*1.6,1.);
    }
  }else if(family==1){
    radius=1.54+.34*climax()+.23*finale();
    base=vec2(span-.23,1.58+bay*.81+climax());
    pitch=.29+pose.w*.12;
    yaw=-(bay==1.?.66:1.96)-.14*pose.w;

    if(g>=3 && g<=5 && (int(pipes.x)&(1<<(g-3)))!=0)p.y-=.33*min(1.,pose.w*3.);
    if(g==6)p.x+=pipes.y*.93;
  }else{
    radius=1.46+.33*storm();
    base=vec2(span*.65,3.41+.36*bay);
    yaw=-.15;
    if(g==7 && p.y>2.02 && abs(p.x)>3.)p.x=sign(p.x)*span*.65/radius;
    pitch=.43;
    if(g==8)p.z-=.19*pose.z*(1.-smoothstep(.28,.92,length(p.xy)));
    if(g==9){
      vec3 pivot=vec3(1.18,1.55,.26);
      mat2 wind=roll(-.96*(1.-pose.y));
      p-=pivot;p.yz=wind*p.yz;p+=pivot;n.yz=wind*n.yz;
    }
  }
  p.yz=roll(pitch)*p.yz;n.yz=roll(pitch)*n.yz;
  p.xz=roll(-yaw)*p.xz;n.xz=roll(-yaw)*n.xz;
  N=n*vec3(side,1.,1.);
  depth=z-p.z*radius;
  gl_Position=projectWorld((base+p.xy*radius)*vec2(side,1.),depth);
}`;
export const orchestraFragment=`
uniform vec4 pose;
uniform vec3 pipes;
in vec3 N,P;
in float depth;
flat in int surface,family;
out vec4 color;
void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  vec2 uv=gl_FragCoord.xy/size;
  float mask=max(smoothstep(.15,.31,abs(uv.x-.5)),smoothstep(.61,.8,uv.y));
  float alpha=mask*(1.-smoothstep(27.,48.,depth));
  if(alpha<.015)discard;
  float light=max(0.,dot(n,normalize(vec3(-.4,.8,.58))));
  float shine=pow(max(0.,dot(n,normalize(vec3(.25,.55,1.)))),15.);
  float rim=pow(1.-n.z,2.);
  float attack=family==0?max(0.,pose.x):family==1?pose.w:pose.z;
  vec3 gold=vec3(1.,.51,.115);
  vec3 base=vec3(.11,.135,.205);
  if(surface==1)base=gold;
  if(surface==2)base=vec3(.87,.64,.44);
  if(surface==3)base=vec3(.017,.012,.034);
  if(surface==4)base=vec3(.59,.032,.066);
  if(surface==6)base=vec3(.52,.175,.038);
  vec3 c=base*(.31+light*.83+.37*attack)+shine*(.4+base);
  c+=mix(mainColor,accent,.5+.48*n.x)*(.07+rim*.45+cityWave(depth)*.32);
  if(surface==5)c=mix(mainColor,vec3(1.),attack)*(.56+attack+.38*pipes.z);
  if(family==1)c+=gold*pose.w*(.14+exp(-3.*length(P.xy))*2.2+rim*.5);
  if(family==0)c+=mainColor*max(.0,pose.x)*exp(-3.*abs(length(P.xy)-.55));
  if(family==2)c+=accent*pose.z*.95;
  color=vec4(mix(c,mainColor*.21+accent*.09,smoothstep(8.,45.,depth)),alpha);
}`;

export function orchestraMesh(gl){
  if(!assets)return;
  const [data,score]=assets;
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const bytes=new DataView(data).getUint32(0,true)*12;
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(data,4,bytes),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.SHORT,false,12,0);
  gl.vertexAttribPointer(1,3,gl.BYTE,true,12,6);
  gl.vertexAttribPointer(2,2,gl.UNSIGNED_BYTE,false,12,9);
  for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  const indices=new Uint16Array(data,4+bytes);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  const parts=new Uint8Array(data,4,bytes);
  const speakers=indices.findIndex(i=>parts[i*12+10]>=2);
  gl.bindVertexArray(null);
  return (u,t,live,compact,passage)=>{
    const state=playParts(score,t,live);
    gl.bindVertexArray(vao);
    gl.uniform4fv(u.pose,state.pose);
    gl.uniform3fv(u.pipes,state.pipes);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform3f(u.gate,0,0,0);
    gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,compact?6:8);
    if(passage){
      gl.uniform3f(u.gate,passage.z,passage.open,1);
      gl.drawElementsInstanced(gl.TRIANGLES,speakers,gl.UNSIGNED_SHORT,0,2);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  };
}
