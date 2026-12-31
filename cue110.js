const clamp=x=>Math.min(1,Math.max(0,x));
export function ease(t,a,b){
 const x=clamp((t-a)/(b-a));return x*x*(3-2*x);
}
export function windowAt(t,a,b,c,d){return ease(t,a,b)*(1-ease(t,c,d))}
function locate(times,t){
 let lo=0,hi=times.length;
 while(lo<hi){const j=(lo+hi)>>1;if(times[j]<=t)lo=j+1;else hi=j}
 return lo-1;
}
export function conduction(source,beats){
 const {frames,hz,channels}=source.envelopes;
 const kicks=source.kicks.filter(k=>k[2]).map(k=>k[0]/1000);
 const plan=source.staging.joinPlan;
 return function sample(t){
  const n=Math.min(frames.length-1,Math.max(0,t*hz)),i=Math.floor(n),f=n-i;
  const j=Math.max(0,Math.min(beats.length-2,locate(beats,t)));
  const k=locate(kicks,t);
  const s={beat:j+(t-beats[j])/(beats[j+1]-beats[j]),kick:k<0?0:Math.exp(-14*(t-kicks[k])),joined:0};
  for(let c=0;c<channels.length;c++){
   const name=channels[c],value=(frames[i][c]*(1-f)+frames[Math.min(i+1,frames.length-1)][c]*f)/255;
   s[name]=s[name[0].toLowerCase()+name.slice(1).replaceAll(' ','')]=value;
  }
  for(const p of plan){if(t*1000<p.tMs)break;s.joined=p.joined}
  return s;
 }
}
