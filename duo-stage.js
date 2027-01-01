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
