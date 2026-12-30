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
  const tension=ease(t,96.9585,103.38175)*(1-ease(t,103.864,104.776));
  const split=t<103.864?0:(.39+.61*ease(t,103.864,105.6))*(1-ease(t,136.3,144.06));
  const bud=ease(t,138.086,146.8),bloom=t<147.968?0:.32+.68*ease(t,147.968,150.5);
  const wake=ease(t,15.644,29),open=t<56.076?.18*wake+.35*ease(t,29,53)+.14*ease(t,54,56):1;
  const lids=(open-.24*ease(t,84,89)+.23*ease(t,96.9585,97.86)-.39*pulse(t,103.82,.44,.47))*(1-bud);
  return {...sectors,t,kick,bass,percussion,synth,air,phase,pitch,drums,tension,split,bud,bloom,
    upper:lids+.07*pulse(t,15.644,.1,.6),lower:lids*.96,
    unfold:t<56.076?0:.42+.58*ease(t,56.076,60),
    pullA:clamp(.24*wake+.39*bass+.47*tension+.26*split),pullB:clamp(.37*ease(t,24,34)+.24*bass+.45*tension+.24*split),
    branch:ease(t,149.802,153.478),gyro:.5+.5*Math.sin(phase),
    gazeX:.5+wake*(.22*Math.sin(phase*.53)-.47*pulse(t,97.86,.90,4)+.29*split),
    gazeY:.5+pitch*1.35-.32*split+.15*tension};
}
