export const clamp=x=>Math.max(0,Math.min(1,x));
export function ease(t,a,b){const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const pulse=(t,a,attack,tail)=>ease(t,a-attack,a)*(1-ease(t,a,a+tail));
export function motion(d,t){
  const at=x=>{const f=Math.max(0,Math.min(x.length-1,20*t)),i=Math.floor(f);return x[i]+(f-i)*((x[i+1]??x[i])-x[i])};
  const [drums,bass,percussion,synth,air]=d.lights.map(x=>at(x)/255);
  const phase=at(d.phase),pitch=at(d.melody)-.5;
  let kick=0;
  for(const a of d.kicks)if(Math.abs(t-a)<.31)kick=Math.max(kick,pulse(t,a,.036,.3));
  const sectors={};
  d.percussion.forEach((a,i)=>{if(Math.abs(t-a)<.81)sectors['sector'+(i<4?i:i-4)]=pulse(t,a,.095,.8)});
  const tension=(.24*ease(t,90.764,96.9585)+.76*ease(t,96.9585,103.38175))*(1-ease(t,103.864,104.776));
  const split=t<103.864?0:(.39+.61*ease(t,103.864,105.6))*(1-ease(t,136.3,144.06));
  const bud=ease(t,138.086,146.8),bloom=t<147.968?0:.32+.68*ease(t,147.968,150.5);
  const wake=ease(t,15.644,29),open=t<56.076?.18*wake+.16*ease(t,29,53)+.09*ease(t,54,56):1;
  const lids=(open-.4*ease(t,84,89)+.39*ease(t,96.9585,97.86)-.39*pulse(t,103.82,.44,.47))*(1-bud);
  return {...sectors,t,kick,bass,percussion,synth,air,phase,pitch,drums,tension,split,bud,bloom,
    closed:(1-ease(lids,0,.8))*(1-bloom),upper:lids+.07*pulse(t,15.644,.1,.6),lower:lids*.96,
    unfold:t<56.076?0:.42+.58*ease(t,56.076,60),
    pullA:clamp(.24*wake+.39*bass+.47*tension+.26*split),pullB:clamp(.37*ease(t,24,34)+.24*bass+.45*tension+.24*split),
    branch:ease(t,149.802,153.478),gyro:.5+.5*ease(t,13.804,15.644)*Math.sin(phase+split*.8),
    gazeX:.5+wake*(.22*Math.sin(phase*.53)-.47*pulse(t,97.86,.90,4)+.29*split),
    gazeY:.5+pitch*1.35-.32*split+.15*tension};
}

// Camera-space blocking. The orbit continues beyond each bay. Only the bays
// are fixed in the world. Their centres are cut through by the camera.
const orbit=[
 [0,-9,16,36,-.9],[13.804,-3,6,26,-.53],[28.9342,2,2,22,.48],
 [40.89,-1,1,16,-.32],[49,.8,1,14,.32],[56.076,0,.12,11.8,0],
 [64,3,2,12,.54],[71,5,1.3,11,1.24],[77,3,1,14,1.93],[83.868,-2,1.1,17,1.05],
 [90.764,-1,1.7,14,.37],[96.9585,0,.6,12,.05],[103.864,0,.11,12,0],
 [109.372,-3,.5,14,-.47],[117,3,1,13,-1.34],[125,4,0,16,-2.36],
 [134.4943,1,1,20,-1.19],[140.384,-.8,1,15,-.56],[147.968,0,.31,12,0],
 [153.478,1.4,.22,12,.34],[157,-3,1,13,-.52],[163.6281,0,-.8,17,.36],[167,0,-.88,17,.31]];
export const passages=[['rosette',64,68],['breach',112,116,120],['calyx',154.5,156,158]];
export const travel=(t,stable=false)=>(stable?2.45:3.15)*t;
export function ballet(s,aspect,stable=false){
 const {t,phase,pitch,bass,tension,bloom}=s,k=Math.min(1,aspect*.87),narrow=1-ease(aspect,.6,1.32);
 const i=t>=167?orbit.length-1:Math.max(1,orbit.findIndex(a=>a[0]>=t)),a=orbit[i-1],b=orbit[i],u=ease(t,a[0],b[0]);
 const coord=j=>a[j]+u*(b[j]-a[j]);
 const camZ=travel(t,stable);
 const models=[];
 function add(stem,name,x,y,z,scale,yaw=0,mirror=1,channels=s){
   models.push({stem,name,x,y,z,scale,yaw,mirror,channels});
 }
 const x=coord(1)*k,y=coord(2)+narrow*.85,z=coord(3);
 for(const name of ['core','orbits','blades','lids','crown'])add('iris83',name,x,y,z,k,coord(4));
 const coil=ease(t,56.076,69.8)+ease(t,145,153.478);
 for(const j of [-1,1]){
   const A=j<0, delay=A?0:.68, v=t-delay;
   const dive=pulse(v,34,6,6), soar=pulse(v,42,4,3);
   const bat=ease(v,5,27),early=pulse(t,21,6,7);
   const phi=coil*Math.PI*2;
   const c=Math.cos(phi), r=Math.sin(phi), approach=ease(t,45,54);
   const reach=9.45+1.2*tension+2.1*s.split+2.15*bloom;
   const dx=j*(reach*c+2.3*Math.sin(v*.44)*(1-approach)+2*pulse(v,76,6,9));
   const dy=j*(2.45*r+1.3*Math.sin(phase*.44+.38*j)+2.4*dive-1.6*soar)+pitch*3;
   const depth=z+1.4+(8.6*j*r-1.4*r*r)*k+1.25*j*Math.sin(v*.39)*(1-r*r)+(A?9*early:-16*early);
   const wing=clamp(.24+.18*Math.sin(v*.94)+.41*bat+.28*bloom-.38*tension+.42*soar);
   const ch={...s,wing,bend:clamp(.5+.32*Math.sin(v*.89)+pitch),glide:clamp(.5+.37*Math.sin(v*.89-.9)),fan:clamp(wing+.34*s.synth-.22*dive)};
   add('partners83',A?'amethyst':'aureole',x*.62+dx*k*(1-.14*narrow),y*.42+dy*k+narrow*(.4+j*3.55)+(!A?early*1.6:0),depth,
    k*(1.16+.42*pulse(v,36,9,10)+.40*bloom-.27*tension),.45*Math.sin(v*.5)+.46*r,-j,ch);
 }
 for(const [name,...times] of passages)for(const [n,at] of times.entries()){
    add('reefs83',name,Math.sin(n*2)*.49,n%2?.28:-.3,travel(at,stable)-camZ,1+n*.06,0,n%2?-1:1);
 }
 for(const j of [-1,1]){
   const q=phase*.19+j;
   const drift=1-pulse(t,34,14,17)-pulse(t,78,7,10);
   const flank=j*(22+31*drift+3*Math.cos(q))*k;
   add('reefs83',j<0?'moon':'pearl',flank,2+j*7*Math.sin(q)+drift*10,33+4*j*Math.sin(q),k*(j<0?3.7:8.8),q);
 }
 return {t,s,camZ,models};
}
