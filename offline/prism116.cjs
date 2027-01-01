// Bake a loop of optical passes for the existing Canvas2D judgement layer.
// No WebGL context, readback or shader compilation is needed during gameplay.
const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
 const data=await (await b.newPage()).evaluate(()=>{
 const canvas=document.createElement('canvas');
 canvas.width=2048;canvas.height=768;
 const gl=canvas.getContext('webgl2',{premultipliedAlpha:false});
 const program=gl.createProgram();
 function attach(type,src){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);
 }
 attach(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
 attach(gl.FRAGMENT_SHADER,`
 precision highp float;
 out vec4 pixel;
 const float tau=6.2831853;
 void main(){
  vec2 atlas=vec2(gl_FragCoord.x,768.-gl_FragCoord.y)/128.;
  vec2 p=fract(atlas)*2.-1.;
  float t=floor(atlas.x)*tau/16.;
  int row=int(atlas.y);
  if(row==5){
    float u=fract(atlas.x);
    float v=p.y;
    float phase=u*14.-t;
    float a=abs(v-.44*sin(phase));
    float b=abs(v+.44*sin(phase+.85));
    vec3 silk=vec3(.39,.89,1.)*exp(-a*23.)+vec3(1.,.51,.94)*exp(-b*17.);
    float caustic=pow(.5+.5*cos(u*21.-t*2.),5.);
    vec3 haze=vec3(.42,.12,1.)*exp(-v*v*3.)*(.46+.47*caustic);
    pixel=vec4(silk+haze,.91*(1.-smoothstep(.72,.99,abs(v))));
    return;
  }
  vec3 pigment[5]=vec3[5](vec3(.014,.63,.97),vec3(.55,.14,1.),vec3(.84,.91,1.),vec3(1.,.035,.13),vec3(1.,.54,.065));
  float r=length(p);
  float mask=1.-smoothstep(.972,.996,r);
  float z=sqrt(max(0.,1.-r*r));
  vec3 n=vec3(p,z);
  float a=atan(p.y,p.x+.00001);
  float f=pow(1.-z,2.);
  float ripples=cos(a*5.+3.*z+t);
  float l=pow(.5+.5*cos(24.*z+2.*ripples-2.*t),7.);
  float ell=length((p-vec2(-.31,-.42))*vec2(.75,1.3));
  vec3 dye=pigment[row];
  vec3 body=dye*(.13+.31*l+.28*pow(.5+.5*cos(3.*a+t),2.)+.81*f);
  body+=vec3(.75,.93,1.)*(exp(-10.*ell)+.41*exp(-108.*abs(r-.89)));
  body+=dye*pow(max(0.,dot(n,normalize(vec3(.51,.72,.24)))),7.);
  body+=vec3(.94,.97,1.)*smoothstep(.972,.998,dot(n,normalize(vec3(-.29,-.46,.86))));
  if(row==3)body=dye*(.26+.54*l)+vec3(1.,.61,.44)*exp(-28.*abs(p.x+.42*p.y-.81*cos(t)));
  if(row==4)mask*=smoothstep(.67,.7,r);
  pixel=vec4(body,mask);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.drawArrays(gl.TRIANGLES,0,3);
 return canvas.toDataURL('image/webp',.94).split(',')[1];
 });
 fs.writeFileSync('prism116.webp',Buffer.from(data,'base64'));
 }finally{await b.close()}
})()
