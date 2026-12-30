// Final Battle Drop • articulated colonnades, indexed instanced bays and a separate musical gate.
export const statueVertex = `
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 part;
uniform vec4 pose;
uniform vec3 gate;
out float depth;
out vec3 N,P;
flat out int groupId;
flat out int surface;
flat out float song;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  float side=gl_InstanceID%2==0?-1.:1.;
  song=gl_InstanceID%2==0?pose.x:pose.y;
  vec3 p=point*.0005,n=normal;
  P=p;
  surface=int(part.x);
  groupId=int(part.y);
  float station=mod(6.-travel+6.,12.)-6.+float(gl_InstanceID/2)*12.;
  float span=aisle();
  bool portal=gate.z>.5;
  float lift=gate.y*5.;
  float bay=mod(floor((travel+station)/12.),3.);
  float exposed=ruins()+climax()+finale();
  if(portal){
    station=gate.x;
    song=max(pose.x,pose.y);
    if(groupId>=7){
      p.x*=span/6.8;
      if(groupId==7)p.x+=span*gate.y;
      else p.y+=lift;
      p.x*=side;
      N=n*vec3(side,1.,1.);
      depth=station-p.z;
      gl_Position=projectWorld(p.xy,depth);
      return;
    }
  }
  if(station>57.){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(groupId>=3){
    p.x*=span/6.8;
    // Open the vault into a canyon of glass, then the choir and the solar court.
    if(groupId==3 && point.z!=0. && abs(P.z)<5.98)
      p.x+=exposed*7.+storm()*2.;
    if(groupId==4)p.y+=exposed*19.+storm()*(bay==0.?0.:9.);
    if(groupId==6)p.x+=exposed*14.;
    if(groupId==5 && P.y>0.)p.x+=exposed*9.;
    if(groupId==4){
      float fan=(1.-smoothstep(4.,7.,p.x))*movement;
      p.x+=fan*(opening*6.+1.9*storm()+3.8*climax());
      p.y+=fan*(opening*3.+1.6*ruins());
    }
    if(groupId==6){
      float f=smoothstep(-1.,10.,p.y);
      p.y+=f*(storm()*4.+climax()*5.+2.*bands.y+3.*burst);
    }
    p.x*=side;
    N=n*vec3(side,1.,1.);
    depth=station-p.z;
    gl_Position=projectWorld(p.xy,depth);
    return;
  }
  if(part.y==1.){
    mat2 hinge=turn(.49*song);
    p.y+=.35; p.yz=hinge*p.yz; p.y-=.35;
    n.yz=hinge*n.yz;
  }
  // Facing across the nave. Each head pivots on the neck of a fixed column.
  mat2 nod=turn(pose.z-.085*song-.055);
  float bearing=1.71+.28*smoothstep(.55,1.9,size.x/size.y);
  float mask=(bay==0.?storm()+finale():0.);
  float wings=climax()*(bay==1.?1.:.48);
  mat2 yaw=turn(portal?0.:side*mix(bearing,.34,mask+.42*wings));
  if(part.y!=2.){
    p.y+=.46;
    p.yz=nod*p.yz;n.yz=nod*n.yz;
    p.y-=.46;
  }
  p.xz=yaw*p.xz;n.xz=yaw*n.xz;
  N=n;
  // Each pair replaces one bay of the nave. Keep the near pair until it passes.

  float radius=portal?2.64:2.92-.85*mask-.42*ruins();
  float height=1.92+3.45*mask+1.85*wings;
  if(groupId==2)p.y-=smoothstep(1.23,2.04,-p.y)*(height-1.92+2.04*(2.92-radius))/radius;
  if(portal)groupId=-1;
  float z=station-p.z*radius;
  depth=z;
  vec2 base=portal?vec2(0.,4.85+lift):vec2(side*(span+1.7*ruins()),height);
  vec2 xy=base+p.xy*radius;
  gl_Position=projectWorld(xy,z);
}`;
export const statueFragment = `
in float depth;
in vec3 N,P;
flat in int groupId;
flat in int surface;
flat in float song;
uniform vec4 pose;
out vec4 color;
void main(){
  // Atmospheric extinction before the central vanishing point and hit plane.
  vec2 uv=gl_FragCoord.xy/size;
  float clear=groupId>=3?1.:smoothstep(.178,.255,abs(uv.x-.5))*smoothstep(.48,.59,uv.y);
  if(groupId==-1)clear=smoothstep(.63,.724,uv.y);
  if(clear<=0.)discard;
  vec3 n=normalize(N);if(n.z<0.)n=-n;
  vec3 light=normalize(vec3(.32,.68,.67));
  float key=max(0.,dot(n,light));
  float rim=pow(1.-n.z,2.);
  if(groupId>=3){
    float ray=pow(max(0.,cos(.65*depth-.7*P.y-4.*time)),6.);
    vec3 metal=mix(vec3(.022,.014,.052),mainColor,.12)*(.45+key);
    if(surface==1 || surface==4)metal=mix(vec3(.54,.235,.075),accent,.26)*(.36+.83*key);
    if(surface==2 || surface==5)metal=mix(mainColor,accent,ray)*(.28+.38*bands.x+ray*.5+pose.w*.26);
    if(groupId==5)metal+=accent*(.19+.23*song+.2*beat);
    color=vec4(mix(metal,mainColor*.22+accent*.1,smoothstep(14.,55.,depth)),1.-smoothstep(41.,51.,depth));
    return;
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  vec3 violet=vec3(.135,.065,.24),sun=vec3(1.,.51,.16);
  vec3 base=vec3(.18,.125,.23);
  if(surface==1)base=vec3(.95,.49,.105);
  if(surface==3)base*=.16;
  if(surface==4)base=vec3(.49,.19,.12);
  if(surface==6)base=vec3(.38,.275,.34);
  vec3 c=base*(.24+key*.94)*(.93+.14*grain);
  float reflection=pow(max(0.,dot(n,normalize(light+vec3(0,0,1)))),18.);
  c+=vec3(1.,.79,.57)*reflection*(surface==1?.72:.23);
  c+=rim*mix(violet,sun,.49+.35*pose.w);
  c+=vec3(.65,.115,.06)*max(0.,-n.y)*(.24+.54*song);
  if(surface==2)c=vec3(1.,.69,.23)+vec3(.1,.32,.71)*(pose.w+song);
  if(surface==5)c=vec3(1.,.23,.035)*(.41+song+pose.w);
  c+=sun*exp(-9.*length(vec3(abs(P.x)-.27,P.y-.05,P.z-.69)))*(.4+pose.w);
  c+=vec3(1.,.3,.085)*song*exp(-6.*length(P-vec3(0,-.55,.68)));
  c*=.59+.24*accent+.18*mainColor;
  c+=mix(mainColor,accent,song)*(.12+rim*.32+pose.w*.17);
  if(groupId==-1)c+=sun*(.35*rim+.16+float(surface==2)*.5);
  float mist=smoothstep(10.,49.,depth);
  c=mix(c,mainColor*.19+accent*.12,mist);
  color=vec4(c,clear*(1.-smoothstep(41.,51.,depth)));
}`;

// Isolate the packed Blender attributes from the procedural world VAO.
export function statueMesh(gl){
  if(!data)return;
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const bytes=new DataView(data).getUint32(0,true)*12;
  const vertices=gl.createBuffer(),elements=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(data,4,bytes),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.SHORT,false,12,0);
  gl.vertexAttribPointer(1,3,gl.BYTE,true,12,6);
  gl.vertexAttribPointer(2,2,gl.UNSIGNED_BYTE,false,12,9);
  for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
  const indices=new Uint16Array(data,4+bytes);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  // Blender writes complete material groups in descending articulation order.
  const groups = new DataView(data,4,bytes);
  const first = group => indices.findIndex(i=>groups.getUint8(i*12+10)<=group);
  const bayStart=first(6), faceStart=first(1);
  gl.bindVertexArray(null);
  const draw=(uniforms,t,live,compact,passage)=>{
    gl.bindVertexArray(vao);
    gl.uniform4fv(uniforms.pose,expression(track,t,live));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform3f(uniforms.gate,0,0,0);
    gl.drawElementsInstanced(gl.TRIANGLES,indices.length-bayStart,gl.UNSIGNED_SHORT,bayStart*2,compact?8:12);
    if(passage){
      gl.uniform3f(uniforms.gate,passage.z,passage.open,1);
      gl.drawElementsInstanced(gl.TRIANGLES,bayStart,gl.UNSIGNED_SHORT,0,2);
      gl.drawElements(gl.TRIANGLES,indices.length-faceStart,gl.UNSIGNED_SHORT,faceStart*2);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  };
  draw.dispose=()=>{
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(elements);
  };
  return draw;
}

export function expression({lead,choir,kicks},t,live) {
  const sample=row=>{
    const f=t*25,i=Math.floor(f),u=f-i;
    return ((row[i]||0)*(1-u)+(row[i+1]||0)*u)/255;
  };
  let nod=0,glow=0;
  for(const [tick,strength] of kicks){
    const age=t-tick/100;
    if(age<-.12)break;
    if(age>.42)continue;
    const power=(.38+.62*strength/255)*(live?.[0]??1);
    // Wind up, strike, then ease back before the next downbeat.
    nod+=power*(.35*Math.exp(-(((age-.041)/.084)**2))-.102*Math.exp(-(((age+.081)/.056)**2))-.054*Math.exp(-(((age-.22)/.096)**2)));
    if(age>=0)glow=Math.max(glow,power*Math.exp(-age*10));
  }
  return [sample(lead)*(live?.[5]??1),sample(choir)*(live?.[5]??1),nod,glow];
}

let loading,data,track;
export function loadSentinels(){
  if(!loading) loading=Promise.all(['atlas.bin','choir.json'].map(async name=>{
    const response=await fetch('tracks/finalbattle/'+name);
    if(!response.ok)throw Error(name);
    return name.endsWith('bin')?response.arrayBuffer():response.json();
  })).then(([model,score])=>{
    track=score;
    data=model;
  }).catch(e=>{loading=null; console.warn('RIFT • statues',e);});
  return loading;
}

// The two doors part on the downbeat. The keystone rises before the camera passes.
export function gateAt(t,fx,steady=false){
  const speed=steady?9:15;
  for(const cue of fx){
    if(cue.type!=='drop')continue;
    const age=t-cue.time;
    const z=10-age*speed;
    if(z>56)break;
    if(z< -4)continue;
    const u=Math.min(1,Math.max(0,(age+.42)/.42));
    return {z,open:u*u*(3-2*u)};
  }
  return null;
}
