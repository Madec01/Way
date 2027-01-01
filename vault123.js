// Le Volcan vivant · rack of five Blender mechanisms, one instanced draw each.
// Spatial axis, cross section and handedness are assigned per phrase below.
// Angles within each mechanism are evaluated from the Blender action, not time deltas.
import * as T from './three.js';
import {route,band,smooth} from './flight119.js';
const {sin,cos,PI}=Math,tau=PI*2;
const V=T.Vector3,Q=T.Quaternion;
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
const vertexShader=`
 attribute float ore;
 varying vec3 P,L;
 varying float alloy,heatLine;
 void main(){
   vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
   P=p.xyz; L=position; alloy=ore;
   heatLine=instanceMatrix[3].z*.9+instanceMatrix[3].y*.7+instanceMatrix[3].x*.5;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`;
const fragmentShader=`
 varying vec3 P,L;
 varying float alloy,heatLine;
 uniform float gain,phase,strike,glass;
 void main(){
   vec3 N=normalize(cross(dFdx(P),dFdy(P)));
   vec3 V=cameraPosition-P;
   float d=max(.001,length(V)); V/=d;
   vec3 R=reflect(-V,N);
   float rim=1.-abs(dot(N,V));
   float grain=.53+.26*sin(L.y*22.+L.x*12.+2.*sin(8.*L.z))+.21*sin(L.x*9.+L.z*15.);
   float key=max(0.,dot(N,vec3(-.44,.68,.57)));
   float streak=pow(max(0.,dot(R,vec3(-.24,.88,-.41))),9.);
   float fire=pow(max(0.,dot(R,vec3(.68,-.58,-.45))),5.);
   float pulse=pow(.5+.5*cos(heatLine+phase+L.z*3.),4.);
   vec3 cool=mix(vec3(.33,.145,.49),vec3(.15,.295,.58),glass);
   vec3 lava=vec3(1.,.139,.021);
   float rock=alloy<.5?.024:alloy<1.5?.045:alloy>8.5?.012:.089;
   vec3 c=rock*(.44+grain*.36+key)*vec3(.74,.52,.86);
   c+=cool*(.125+grain*.43)*(streak+rim*rim*.53);
   c+=lava*(.028+fire*.26+.075*key)*(.39+.61*grain);
   if(alloy>2.5&&alloy<4.5){
     vec3 gold=alloy>3.5?vec3(1.,.46,.092):vec3(.61,.235,.061);
     c=gold*(.43+.4*key+streak+fire+.22*grain+gain*(.24+pulse*(.54+strike)*.97));
   }else if(alloy>5.5&&alloy<6.5){
     c=lava*(.55+gain*(1.2*strike+.54+grain*.61));
   }else if(alloy>6.5&&alloy<7.5){
     c+=cool*(.37+streak*1.65+rim*rim+gain*pulse*.31);
   }
   c=mix(c,vec3(.066,.021,.063),smoothstep(16.,65.,d));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`;

const groups=['Penna','Fang','Rift','Facet','Fold'];
function unpack(bytes,scene) {
 const u={gain:{value:0},phase:{value:0},strike:{value:0},glass:{value:0}};
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,side:T.DoubleSide});
 let start=0;
 const bank=groups.map(name=>{
   const id=new TextDecoder().decode(new Uint8Array(bytes,start,16)).split('\0')[0];
   if(name!==id)throw Error('My Boy • voûte '+id);
   const [count,size]=new Uint16Array(bytes,start+16,2);
   const clip=new Float32Array(bytes,start+20,26*7);
   start+=20+clip.byteLength;
   const data=new Int16Array(bytes,start,count*4);
   const pos=new Float32Array(count*3),ore=new Uint8Array(count);
   for(let i=0;i<count;i++){
     for(let j=0;j<3;j++)pos[3*i+j]=data[4*i+j]/16000;
     ore[i]=data[i*4+3];
   }
   start+=data.byteLength;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(pos,3));
   g.setAttribute('ore',new T.BufferAttribute(ore,1));
   g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,start,size),1));
   start+=2*(size+(size&1));
   const obj=new T.InstancedMesh(g,mat,256);
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
   obj.name=name;obj.frustumCulled=false;obj.count=0;obj.visible=false;
   scene.add(obj);
   return {obj,clip};
 });
 return {bank,u};
}

// Mechanical layout. The outer / inner dimensions are deliberately not
// concentric across rows. The large arch in the prison is anchored to the
// shoulders, while at the mirror each branch is a complete, offset gallery.
function stations(lite){
 const all=[];
 const ring=(kind,t,start,end,r,count,len,twist,axis=0,base,branch=0)=>{
   const p=new V(...(base??route(t)));
   const q=new Q().setFromAxisAngle(X,axis);
   const n=lite&&kind!==4?Math.max(5,Math.round(count*.76)):count;
   all.push({kind,t,start,end,r,n,len,twist,p,q,branch});
 };
 for(let i=0;i<5;i++){
   const t=[2.6,6.6,15.95,21.35,26.8][i];
   ring(0,t,t-12,t+8,6.25+i*.09,9,5.1,i*.47);
 }
 // Pinwheel fracture. First floor, then walls, then a vertical shaft.
 for(let i=0;i<7;i++)
   ring(2,29.3+i*.93,22,41,5.8+.55*i,12,2.52,.17*i,i<4?0:-PI/2);
 for(let i=0;i<6;i++)ring(1,34.9+i*1.08,31,46,7.3+.45*sin(i*3),12,2.9,i*.33,-.94);
 for(let i=0;i<7;i++)
   ring(0,54.1+i*2.15,45,75,10.2-3.1*sin(i*.49),11,9.9,.28*i);
 // Two giant hinged remiges emerge on either side of the prison, clipping
 // the upper field of view, then we go behind the shoulder and fly out.
 for(let i=0;i<4;i++)ring(0,75.85+i*.28,63,90,15.4+i*.83,12,12,.13*i,0,[8,-40,-135-i*7]);
 for(let i=0;i<4;i++)ring(0,89+i*1.87,84,99,10.1-i*.64,10,9.2,.37*i);
 // Side galleries stagger in depth. Each branch has its own vanishing point.
 for(let i=0;i<5;i++)for(let branch=0;branch<4;branch++)
   ring(4,113.18+i*1.46,106,124,3.8,6,9.5,.1*i,0,undefined,branch);
 for(let i=0;i<16;i++)
   ring(3,118.4+i*1.25,110+i*.86,122+i*1.3,5.52+1.1*cos(i*.8),10,5.05,.48*i);
 for(let i=0;i<4;i++)
   ring(0,119.8+i*2.68,111+i*2.68,124+i*2.68,8.6,10,7.3,.81*i);
 for(let i=0;i<9;i++)
   ring(2,162.6+i*.77,151,174,11+.8*sin(i),11,6.7,.39*i,PI/2);
 for(let i=0;i<5;i++)ring(1,169.7+i*1.53,164+i*1.3,174+i*1.53,12.5,11,4.6,.24*i);
 for(let i=0;i<7;i++)ring(0,176.8+i*.84,173+i*.74,179+i*.84,9.2+i*.55,14,10.8,.15*i);
 return all;
}

export function unpackVault(scene,bytes,lite=false){
 const {bank,u}=unpack(bytes,scene),racks=stations(lite);
 const mount=new Q(),pose=new Q(),next=new Q(),aux=new Q();
 const center=new V(),point=new V(),scale=new V(),mat=new T.Matrix4();
 function insert({clip,obj},phase,angle,width,height,depth,radius,row){
   const f=Math.max(0,Math.min(25,phase*25)),k=Math.min(24,f|0),j=k*7,v=f-k;
   const x=clip[j]+v*(clip[j+7]-clip[j]),y=clip[j+1]+v*(clip[j+8]-clip[j+1]),
     z=clip[j+2]+v*(clip[j+9]-clip[j+2]);
   pose.fromArray(clip,j+3).slerp(next.fromArray(clip,j+10),v);
   mount.copy(row.q).multiply(aux.setFromAxisAngle(Z,angle));
   point.set(x*width,radius+y*height,z*depth).applyQuaternion(mount).add(center);
   scale.set(width,height,depth);
   mat.compose(point,mount.multiply(pose),scale);
   obj.setMatrixAt(obj.count++,mat);
 }
 return function update(t,s,camera,motion,gain){
   const turn=.14+.86*motion;
   const strike=s.fine*.62+s.kick*.57+s.snare*.43;
   const echo=(lag,span=.36)=>s.prevForce*band(lag-.08,lag+.02,lag+.055,lag+span,s.prevHit)
      +s.nextForce*band(lag-.08,lag+.02,lag+.055,lag+span,s.nextHit);
   u.gain.value=gain;
   u.phase.value=2*t;
   u.strike.value=strike;
   u.glass.value=band(101,108,130,137,t);
   for(const {obj} of bank)obj.count=0;
   for(const row of racks){
     const {kind,t:at,start,end,r,n,len,twist,p,q,branch}=row;
     if(t<=start||t>=end||p.distanceToSquared(camera.position)>68*68)continue;
     const reveal=band(start,start+1.7,end-1.6,end,t);
     let radius=r+(1-reveal)*32,rotation=twist,h=3,arc=1,depth=len;
     const after=at>150;
     center.copy(p);
     if(kind===1){
       rotation+=(Math.round((at-34.9)/1.08)%2?1:-1)*turn*((t-at)*.88+.48*echo(.08));
       h=r*.58;
       center.x+=.66*sin(twist*11);
     }else if(kind===3){
       const morph=band(129.82,131.3,134.4,137.4,t);
       const group=Math.round((at-118.4)/1.25);
       rotation+=(group%2?1:-1)*turn*(twist+.55*s.contour+
          (t-119)*.21+smooth(129.82,137.4,t)*tau);
       radius+=1.36*morph*cos(3*twist)+smooth(136.1,138.6,t)*5;
     }else if(kind===4){
       const join=smooth(113.8+twist,118.7+twist,t);
       const heading=branch*PI*.5+turn*smooth(110,119,t)*PI*.62;
       const offset=(1-join)*11.8;
       center.x-=sin(heading)*offset;
       center.y+=cos(heading)*offset;
       radius+=join*(2.1+branch*.75);
       rotation+=heading+turn*twist*3;
       arc=1.04;
     }
     for(let i=0;i<n;i++){
       let phase=0,a=i*tau/n+rotation,rr=radius;
       if(kind===0){
         const top=cos(a)>0;
         if(at<30){
           phase=.035+.69*band(3.25,3.9,5.8,7.5,t)+.58*(top?band(15.95,16.75,18.3,20,t):band(21.35,22.26,23.3,25,t));
           phase+=s.guitar*.17;
           if(at<9&&cos(a)<.52)continue;
         }else if(at<70){
           phase=.06+(1-smooth(53.5+twist,56.9+twist,t))*.81+s.lead*.14;
           rr+=7*(1-smooth(52,56,t));
         }else if(at<86){
           const wake=smooth(at-.10,at+.55,t);
           rr+=6.2*(1-wake)+band(79,80.5,81.3,83,t)*2;
           phase=.9*(1-wake)+.04+.37*echo(.05+.22*twist)+s.back*.2;
           if(!top)phase*=.54;
         }else if(after){
           if(cos(a)<-.39)continue;
           phase=.07+.65*(1-smooth(at-2.8,at-.75,t))+.16*echo(.12);
         }else{
           if(at<99)rr+=band(89,90.3,91.4,93,t)*3;
           phase=.15+echo(.08+.27*twist)*.52+.22*s.contour+s.back*.21;
           a+=turn*(s.solo?twist*s.contour:.04*s.lead);
         }
         h=r*.57;arc=1.32;
       }else if(kind===1){
         if(after)rr+=band(164,166,171.9,174,t)*9;
         else rr+=1.3;
         const open=band(at-1.08,at-.07,at+.35,at+.83,t);
         phase=.18+.69*open+.09*s.snare+.18*echo(.025)+.055*cos(i*3);
       }else if(kind===2){
         // Hinged seam toward the maternal face. The walls face the camera
         // through this slit before opening out into the upper shaft.
         if(after && cos(i*tau/n+twist)<-.55)continue;
         if(!after && at>=32.71 && cos(i*tau/n+twist)<-.40)continue;
         const startAt=after?162.14+(168.76-at)*.25:32.71+Math.abs(i*2/n-1)*.45+.12*(at-29.3);
         phase=smooth(startAt-.035,startAt+(after?2.45:1.55),t);
         a+=turn*phase*(after?(1.47+.16*i)*(1-smooth(163.8,165.6,t)):.77+twist);
         h=r*.51;
         arc=1.06;
         if(!after && at<32.71){
           const split=smooth(32.71,33.52,t);
           center.z=p.z-9*split;
         }
         rr-=r*.11*band(156.63,161.6,162.14,162.6,t);
       }else if(kind===3){
         const spiral=.5+.5*sin(i*2*tau/n+twist*3);
         phase=.08+.46*spiral+.38*s.contour+.15*echo(.08+spiral*.16);
         const scatter=band(129.82+spiral*.81,131.5,133.4,136.8,t);
         rr+=scatter*spiral*3.2;
         a+=scatter*(spiral-.5)*turn;
         h=r*.63;arc=1.22;
       }else{
         // Keep the outer halves intact and peel apart the inner lintels.
         const inner=cos(i*tau/n+twist+turn*twist*3);
         if(inner<-.25){
           const split=smooth(110.3+twist,112.3+twist,t);
           a+=split*(sin(i*tau/n+twist+turn*twist*3)>0?-1:1)*1.95;
         }
         phase=smooth(107.9+Math.min(branch,2)*.74+twist,111.1+branch*.64+twist,t);
       }
       rr-=.23*s.bass+.14*s.kick;
       insert(bank[kind],phase,a,r*tau/n*arc,h,depth,rr,row);
     }
   }
   for(const {obj} of bank){
     obj.visible=obj.count>0;
     if(obj.visible)obj.instanceMatrix.needsUpdate=true;
   }
 };
}
export async function createVault(scene,lite){
 const response=await fetch(new URL('./tracks/myboy/vault123'+(lite?'-lite':'')+'.bin',import.meta.url));
 if(!response.ok)throw Error('Volcan • '+response.status);
 return unpackVault(scene,await response.arrayBuffer(),lite);
}
