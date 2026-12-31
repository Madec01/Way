// Diagnostic only. Capture the WebGL input stream, including animated joints,
// per-instance transforms and active LOD. No changes in the game or asset files.
import {readFileSync as file} from 'node:fs';
import {loadMetropolis,orchestraMesh} from '../../../metropolis.js';
import {choreography} from '../../../worlds.js';
import {Session,target,incoming} from '../../../orbs.js';
import {instrumentalArrangement} from '../../../boss1.js';
const read=n=>JSON.parse(file('tracks/boss1/'+n+'.json'));
const world=read('voyage.rift'),book=read('voices');
const scores=['normal','rift'].map((m,i)=>{
  const l=instrumentalArrangement(world,book,m);
  const notes=new Session(l.notes,()=>{},m,false,null,i?'quad':0).notes;
  for(const n of notes)if(n.kind==='flow')n.thumb=.87;
  return notes;
});
const lookup=new Map();
export function register(pack){
  const models=read(pack);
  const bytes=file('tracks/boss1/'+pack+'.bin');
  for(const [name,m] of Object.entries(models)){
    lookup.set([bytes.length,m.start,m.length].join(),{
      ...m,pack,name,rigs:models[m.source??name].rigs,
      vertices:new Int16Array(bytes.buffer,bytes.byteOffset+m.start,m.count*6),
      bytes:new Uint8Array(bytes.buffer,bytes.byteOffset+m.start,m.count*12),
      index:new Uint16Array(bytes.buffer,bytes.byteOffset+m.start+m.count*12,m.length)
    });
  }
}
export function lookupMesh(name,pack){
  return [...lookup.values()].find(m=>m.name===name&&m.pack===pack);
}
export const camera=(t,w,h,steady)=>{
  const {bank,spin,dive}=choreography(t,world.beats,world.fx,'boss1',steady?'stable':'soft');
  return {w,h,span:Math.min(1.38,Math.max(.69,w/h*.74)),time:t*(steady?.28:1),dive,roll:bank+spin};
};
export function renderer(){
  const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,
    createVertexArray:()=>({}),createBuffer:()=>({}),bindBuffer:(id,b)=>gl[id]=b,
    bufferData:(id,data)=>gl[id].data=data,
    bindVertexArray:v=>gl.vao=v,
    vertexAttribPointer:(i,d,type,norm,stride,start)=>{
      if(i===0){gl.vao.start=start;gl.vao.size=gl[1].data.byteLength}
    },
    enableVertexAttribArray(){},enable(){},disable(){},blendFunc(){},deleteBuffer(){},deleteVertexArray(){},
    uniform4fv:(k,v)=>gl[k]=v,uniform4f:(k,...v)=>gl[k]=v,uniform1f:(k,v)=>gl[k]=v,
    drawElementsInstanced(mode,n,type,start,count){
      const m=lookup.get([gl.vao.size,gl.vao.start,n].join());
      if(!m)throw Error('Unknown VBO '+gl.vao.size);
      for(let j=0;j<count*4;j+=4){
        gl.draw(m,gl.joints,...gl.mount.subarray(j,j+4),...gl.angles.subarray(j,j+3));
      }
    }};
  return gl;
}
export async function scene(){
  const net=globalThis.fetch;
  try{
    globalThis.fetch=async p=>{
      if(p.endsWith('.bin'))register(p.split('/').pop().slice(0,-4));
      return new Response(file(p));
    };
    await loadMetropolis();
  }finally{globalThis.fetch=net}
  const gl=renderer(),band=orchestraMesh(gl),u=new Proxy({},{get:(_,key)=>key});
  return (t,w,h,steady,draw,compact=false)=>{
    gl.drawingBufferWidth=w;gl.drawingBufferHeight=h;
    const s=band.at(t,steady);
    gl.draw=(...args)=>draw(...args,s);
    band.render(u,s,t,compact);
    return s;
  };
}
// Conservative envelopes of the actual upcoming heads, not glyphs or tails.
export function notesAt(t,w,h){
  const marks=new Uint8Array(w*h);
  scores.forEach((row,i)=>{
    for(const n of row){
      if(n.time-t>(n.approach??1.65)||t>Math.max(n.time+.08,n.end||0))continue;
      const {x,y,r}=n.kind==='flow'&&t>=n.time?target(w,h,n,t):incoming(w,h,n,t);
      for(let v=Math.max(0,Math.floor(y-r));v<Math.min(h,y+r);v++)
        for(let u=Math.max(0,Math.floor(x-r));u<Math.min(w,x+r);u++)
          if((u+.5-x)**2+(v+.5-y)**2<r*r)marks[v*w+u]|=1<<i;
    }
  });
  return marks;
}
const near=.4/1.994;
export function frame(t,w,h,steady){
  const {span,time,roll,dive}=camera(t,w,h,steady);
  const cx=w*.5,cy=h*(.366-.13*dive),f=.74*h,ca=Math.cos(roll),sa=Math.sin(roll);
  const inv=new Float32Array(w*h),winner=new Uint16Array(w*h),before=new Uint16Array(w*h);
  const bounds=new Map();
  function tri(ax,ay,az,bx,by,bz,dx,dy,dz,id){
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,dx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,dx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,dy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,dy)-.5));
    if(x1<x0||y1<y0)return;
    const a=bx-ax,b=by-ay,c=dx-ax,d=dy-ay,den=a*d-b*c;
    if(!den)return;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-ax,dy=y+.5-ay,u=(d*dx-c*dy)/den,v=(a*dy-b*dx)/den;
      if(u<0||v<0||u+v>1)continue;
      const k=y*w+x,z=az+(bz-az)*u+(dz-az)*v;
      before[k]|=id;
      if(z>inv[k]){inv[k]=z;winner[k]=id}
    }
  }
  function draw(m,M,x,y,z,r,yaw,mirror,fade,s,tag){
    if(fade<.08)return;
    const tags=m.rigs.map((rig,i)=>tag(i,rig.channel));
    const mark=i=>tag.vertex&&tags[m.bytes[i*12+10]]===1?tag.vertex(i):tags[m.bytes[i*12+10]];
    const c=r*Math.cos(yaw),d=r*Math.sin(yaw);
    const X=new Float32Array(m.count),Y=new Float32Array(m.count),Z=new Float32Array(m.count);
    const I=m.index,V=m.vertices,B=m.bytes;
    let left=w,right=0,top=h,bottom=0,clipped=false;
    for(let i=0;i<m.count;i++){
      const a=V[6*i]*.001,b=V[6*i+1]*.001,g=V[6*i+2]*.001,j=B[12*i+10]*12;
      const px=M[j]*a+M[j+1]*b+M[j+2]*g+M[j+3],
        py=M[j+4]*a+M[j+5]*b+M[j+6]*g+M[j+7],
        pz=M[j+8]*a+M[j+9]*b+M[j+10]*g+M[j+11];
      const depth=(z-d*px-c*pz)*s.depthScale;
      const u=span*(x+mirror*(c*px-d*pz))+.015*Math.sin(time*.45+.03*depth)*Math.max(depth,0),v=y+r*py;
      const sx=(ca*u-sa*v)*f,sy=-(sa*u+ca*v)*f;
      if(depth<near){clipped=true;Z[i]=depth-near;X[i]=sx;Y[i]=sy;continue}
      Z[i]=1/depth;X[i]=cx+sx/depth;Y[i]=cy+sy/depth;
      left=Math.min(left,X[i]);right=Math.max(right,X[i]);top=Math.min(top,Y[i]);bottom=Math.max(bottom,Y[i]);
      const id=mark(i);
      if(!id)continue;
      if(!bounds.has(id))bounds.set(id,[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity]);
      const q=bounds.get(id);
      q[0]=Math.min(q[0],X[i]);q[1]=Math.max(q[1],X[i]);
      q[2]=Math.min(q[2],Y[i]);q[3]=Math.max(q[3],Y[i]);
      q[4]=Math.min(q[4],depth);q[5]=Math.max(q[5],depth);
    }
    if(!clipped&&(left>=w||right<=0||top>=h||bottom<=0))return;
    for(let i=0;i<I.length;i+=3){
      const a=I[i],b=I[i+1],e=I[i+2];
      if(Math.min(Z[a],Z[b],Z[e])<=0){
        if(Math.max(Z[a],Z[b],Z[e])<=0)continue;
        // Homogeneous near-plane clip, then fan triangulation.
        const polygon=[];
        for(const [j,k] of [[a,b],[b,e],[e,a]]){
          const ok=Z[j]>0;
          if(ok)polygon.push([X[j],Y[j],Z[j]]);
          if(ok===(Z[k]>0))continue;
          const p=ok?j:k,q=ok?k:j,D=1/Z[p],u=(D-near)/(D-near-Z[q]);
          polygon.push([cx+((X[p]-cx)*D*(1-u)+u*X[q])/near,
            cy+((Y[p]-cy)*D*(1-u)+u*Y[q])/near,1/near]);
        }
        for(let l=2;l<polygon.length;l++)tri(...polygon[0],...polygon[l-1],...polygon[l],mark(a));
        continue;
      }
      tri(X[a],Y[a],Z[a],X[b],Y[b],Z[b],X[e],Y[e],Z[e],mark(a));
    }
  }
  function metrics(id,marks){
    let frame=0,seen=0,normal=0,rift=0;
    for(let i=0;i<before.length;i++){
      if(before[i]&id)frame++;
      if(winner[i]&id){
        seen++;
        if(marks?.[i]&1)normal++;
        if(marks?.[i]&2)rift++;
      }
    }
    return {frame,seen,normal,rift,box:bounds.get(id)?.map(v=>+v.toFixed(2))};
  }
  return {draw,metrics,inv,winner,before};
}
