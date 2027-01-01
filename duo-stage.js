// Two poses sampled from the Blender pivots. A single instanced draw per set.
export function decodeDuo(data){
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer);
  const a=new Float32Array(bytes.length/13*7);
  for(let i=0,j=0;i<bytes.length;i+=13){
    for(let k=0;k<6;k++)a[j++]=v.getInt16(i+2*k,true)/10000;
    a[j++]=v.getUint8(i+12);
  }
  return a;
}
export function assembly(T,scene,data,count,colors){
  const buf=new T.InterleavedBuffer(decodeDuo(data),7),g=new T.BufferGeometry();
  for(const [key,n,offset] of [['position',3,0],['extended',3,3],['alloy',1,6]])
    g.setAttribute(key,new T.InterleavedBufferAttribute(buf,n,offset));
  const pose=new T.InstancedBufferAttribute(new Float32Array(count*2),2);
  g.setAttribute('drive',pose);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{inks:{value:colors.map(x=>new T.Color(x))}},
    vertexShader:`
    attribute vec3 extended;
    attribute float alloy;
    attribute vec2 drive;
    varying vec3 eye;
    varying vec2 paint;
    void main(){
      vec4 v=modelViewMatrix*instanceMatrix*vec4(mix(position,extended,drive.x),1.);
      gl_Position=projectionMatrix*v;eye=v.xyz;paint=vec2(alloy,drive.y);
    }`,
    fragmentShader:`
    uniform vec3 inks[5];
    varying vec2 paint;
    varying vec3 eye;
    void main(){
      vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
      float diff=.22+.68*abs(dot(n,normalize(vec3(-.6,.85,.35))));
      float edge=pow(1.-abs(dot(n,normalize(eye))),3.);
      vec3 col=inks[int(paint.x+.5)];
      col=paint.x>2.5?col*(.4+paint.y*2.):col*(diff+.4*paint.y)+edge*inks[3]*.27;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`});
  const mesh=new T.InstancedMesh(g,mat,count),o=new T.Object3D();
  mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  return {
    begin(on){mesh.visible=!!on;mesh.count=0},
    put(x,y,z,rx,ry,rz,size,deploy,light){
      o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'ZYX');o.scale.setScalar(size);
      o.updateMatrix();mesh.setMatrixAt(mesh.count,o.matrix);
      pose.setXY(mesh.count++,Math.min(1,Math.max(0,deploy)),light);
    },
    finish(){pose.needsUpdate=mesh.instanceMatrix.needsUpdate=true}
  };
}
// Sibling renderer for the WebGL2 worlds. Reuse their depth attachments,
// master time and projection. Never render into the touch canvas.
export function colonnade(gl,program,data,colors,ocean=false){
 const {p}=program(`#version 300 es
 precision highp float;
 layout(location=0) in vec3 rest;
 layout(location=1) in vec3 unfolded;
 layout(location=2) in float alloy;
 layout(location=3) in vec4 base;
 layout(location=4) in vec4 drive;
 uniform vec3 view;
 out vec3 pos;
 out vec2 surface;
 mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
   vec3 q=mix(rest,unfolded,drive.x)*base.w;
   q.yz=rotate(drive.z)*q.yz;
   q.xy=rotate(drive.w)*q.xy;
   pos=base.xyz+vec3(q.xy,-q.z);
   vec2 xy=rotate(view.y)*pos.xy;
   float z=pos.z;
   gl_Position=${ocean?'vec4(1.55*xy.x/view.x,1.55*xy.y+.17*z,.999*z-.12,z)':'vec4(1.48*xy.x/view.x,1.48*xy.y+(.268+.26*view.z)*z,.994*z-.4,z)'};
   surface=vec2(alloy,drive.y);
 }`,`#version 300 es
 precision highp float;
 in vec2 surface;
 in vec3 pos;
 uniform vec3 palette[5];
 out vec4 color;
 void main(){
   vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
   vec3 col=palette[int(surface.x+.5)];
   float edge=pow(1.-abs(dot(n,normalize(pos))),2.);
   float l=.22+.58*abs(dot(n,normalize(vec3(.4,.8,-.4))));
   col=surface.x>2.5?col*(.45+.89*surface.y):col*(l+.31*surface.y)+edge*palette[3]*.28;
   color=vec4(col,1.);
 }`);
 const view=gl.getUniformLocation(p,'view'),pal=gl.getUniformLocation(p,'palette[0]');
 const paints=colors.flatMap(c=>[16,8,0].map(k=>((c>>k)&255)/255));
 const verts=decodeDuo(data),params=new Float32Array(64*8);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 function attr(i,n,stride,offset,step=0){
   gl.enableVertexAttribArray(i);
   gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,offset*4);
   gl.vertexAttribDivisor(i,step);
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
 attr(0,3,7,0);attr(1,3,7,3);attr(2,1,7,6);
 const inst=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferData(gl.ARRAY_BUFFER,params.byteLength,gl.DYNAMIC_DRAW);
 attr(3,4,8,0,1);attr(4,4,8,4,1);gl.bindVertexArray(null);
 let count=0;
 return {
   put(x,y,z,r,open,light,tilt,spin){
     params.set([x,y,z,r,Math.min(1,Math.max(0,open)),light,tilt,spin],count++*8);
   },
   draw(aspect,bank,lift=0){
     if(!count)return;
     gl.useProgram(p);gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST);
     gl.uniform3f(view,aspect,bank,lift);gl.uniform3fv(pal,paints);
     gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferSubData(gl.ARRAY_BUFFER,0,params,0,count*8);
     gl.drawArraysInstanced(gl.TRIANGLES,0,verts.length/7,count);
     gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);count=0;
   }
 };
}
