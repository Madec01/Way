// The three districts are scenes on one axle. Their engraved rims never leave
// the local Blender rigs. Each street unfolds around its own longitudinal axis.
const unit=x=>Math.max(0,Math.min(1,x));
const phase=(t,a,b)=>unit((t-a)/(b-a));
const ease=(t,a,b)=>{const u=phase(t,a,b);return u*u*(3-2*u)};
const pulse=(t,a,b,c,d)=>ease(t,a,b)*ease(t,d,c);
export const axle=1204.3;
export const wheel={name:'quarter',x:-4.3,y:-3.6,z:axle,side:1,scale:1.08};
const catchAt=(t,delay)=>t<=122.15?.25*phase(t,114.7706,118.4579):.25+.75*phase(t,122.15+delay,123.9+delay);
export const crownState=(t,s,out={})=>{
  out.catch0=catchAt(t,.16);
  out.catch1=catchAt(t,.33);
  out.catch2=catchAt(t,0);
  out.chest=Math.max(.56*s.bass,pulse(t,125.8432,125.959,126.123,126.72),pulse(t,129.5306,129.64,129.78,130.23));
  return out;
};
// Longitudinal shutters are seated outside the V91 truss. Their latencies
// are transmission delays from the two conducted calls, never audio offsets.
export const districts=[];
for(let i=0;i<6;i++)for(const side of [1,-1]){
 const z=1172.4+i*4.74;
 const at=125.929+.105*i+(side===1?.06:0);
 districts.push({name:'bellows',side,x:side*((side===-1?18:15.2)+i*2.85),y:-3.4,z,at,scale:.94});
}
for(let i=0;i<8;i++){
 const z=1178.15+2.92*i;
 districts.push({name:'louvre',side:1,x:8.6,y:10.73,z,at:129.535+.047*i,scale:1});
}
for(let i=0;i<3;i++)for(const side of [-1,1]){
 const z=1210+i*3;
 districts.push({name:'louvre',side,x:side*8.33,y:8.73,z,at:129.94+.07*i,scale:1});
}
for(let i=0;i<14;i++){
 const z=1218+i*10.83;
 const side=i%2===0?1:-1;
 const at=135+i*.37;
 districts.push({name:'bellows',side,x:side*16,y:-.74+(i%3)*1.5,z,at,scale:1.04});
 for(let j=0;j<2;j++)
   districts.push({name:'louvre',side,x:side*(8.23+(i%3)*.84),y:10.4+(i%3)*.54,z:z+3.5+j*3.23,at:at+.14+j*.13,scale:1.09});
}
export function ripple(t,p,s,out={}){
 const x=t-p.at;
 if(p.name==='bellows'){
   out.pulse=Math.max(pulse(x,0,.37,1.22,2.24)*.86,s.bass*.14*ease(t,145,143));
 }else{
   out.peel=p.z<1217?phase(x,0,1.07)*ease(t,133.7,132.09):
      phase(x,0,.94)*ease(x,2.6,1.37);
 }
 return out;
}
export const conductor=[
 {name:'cantor',x:-5.5,y:0,z:1193.504,scale:1,side:1},
 {name:'portBass',x:-5.46,y:-1.12,z:1175,scale:1,side:1},
 {name:'portReed',x:6.25,y:-.74,z:1187.5,scale:1,side:1}
];
export function direct(t,s,out={}){
 const call=pulse(t,107.3539,109.1981,110.61,111.0474);
 const gather=pulse(t,114.7706,118.4579,121.72,122.15);
 out.look=.47*pulse(t,106.34,107.3539,109.18,111.0474)+.48*ease(t,112.5,114.77)*ease(t,124.4,123.19)+pulse(t,126.45,127.16,130.3,132.13);
 out.nod=.37*call+.47*gather+.77*pulse(t,125.45,125.86,125.92,126.62)+pulse(t,129.22,129.53,129.61,130.04);
 for(const side of ['W','E']){
   const east=side==='E';
   const a=east?126.98:123.43,b=east?129.53:125.86;
   const prep=.75*gather+(east?.84:.25)*call;
   out['elbow'+side]=prep+pulse(t,a,b-.92,b-.37,b)+.12*pulse(t,b,b+.17,b+.21,b+.55);
   out['wrist'+side]=prep+pulse(t,a+.43,b-.56,b-.32,b)+.2*pulse(t,b,b+.17,b+.24,b+.59);
   out['palm'+side]=prep+pulse(t,a+.78,b-.39,b-.24,b)+.29*pulse(t,b,b+.17,b+.19,b+.49);
 }
 out.lift=.53+.47*ease(t,125.29,125.66)-ease(t,125.67,125.86)+.68*ease(t,125.924,126.079)-.15*ease(t,126.079,126.39);
 out.dent=pulse(t,125.86,125.89,125.9,125.924);
 out.press=pulse(t,125.8432,125.931,126.09,126.47);
 out.open=pulse(t,129.55+.18,130.18,131.94,133.12);
 return out;
}
const state={},slide={},lead={};
export function couronne({rig,u,t,s,d,low}){
 if(d<912)return;
 direct(t,s,lead);
 for(const p of conductor){
   const depth=p.z-d;
   if(depth< -4||depth>270)continue;
   const wing=s.rift&&p.name!=='cantor'
     ? Math.sign(p.x)*(2.1*s.rift.open+.48*s.rift.accent-.59*s.rift.pull) : 0;
   rig.place(p.x+wing,p.y,depth,1,0,1,ease(depth,270,240));
   rig.draw(u,low||depth>71?p.name+'Low':p.name,lead,p.name==='cantor'?6:11);
 }
 const z=axle-d;
 if(z> -38&&z<183){
   rig.place(wheel.x,wheel.y,z,wheel.scale,0,1,ease(z,183,155));
   rig.draw(u,low||z>78?'quarterLow':'quarter',crownState(t,s,state),11);
 }
 for(const p of districts){
    const dz=p.z-d;
    if(dz< -3||dz>85)continue;
    const shift=s.rift?p.side*(4*s.rift.open+s.rift.accent-1.6*s.rift.pull):0;
    rig.place(p.x+shift,p.y,dz,p.scale,0,p.side,ease(dz,85,70));
    rig.draw(u,low||dz>40?p.name+'Low':p.name,ripple(t,p,s,slide),11);
 }
}
