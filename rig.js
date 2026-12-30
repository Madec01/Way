const clamp=x=>Math.max(0,Math.min(1,x));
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

export function rigMesh(gl,models,bytes){
  const vbo=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bytes),gl.STATIC_DRAW);
  const all={},buffers=[vbo];
  for(const [name,m] of Object.entries(models)){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.vertexAttribPointer(0,3,gl.SHORT,false,12,m.start);
    gl.vertexAttribPointer(1,3,gl.BYTE,true,12,m.start+6);
    gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,false,12,m.start+9);
    for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
    const elements=gl.createBuffer();
    buffers.push(elements);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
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
  function dispose(){
    for(const {vao} of Object.values(all))gl.deleteVertexArray(vao);
    for(const buffer of buffers)gl.deleteBuffer(buffer);
  }
  return {place,draw,dispose};
}
