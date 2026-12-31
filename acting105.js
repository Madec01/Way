// Absolute master seconds. A full revolution connects two adjacent low poses.
// A different attack spacing leads into every passage; rests are deliberate.
const phrases = [
  [32.71,33.554,34.059,34.903,35.747,36.585,37.596],
  [39.283,40.038,40.799,42.231],
  [48.382,49.559,50.403,51.414,52.257,53.267,54.278],
  [59.163,60.34,61.523,63.038,63.882],
  [67.757,68.601,69.444,70.455,71.293,72.137,73.148],
  [75.85,77.356,78.2,79.382,80.392,81.403,82.747,84.095,84.944,85.789],
  [108.21,109.382,110.392,111.653,112.752,114.773,115.7,117.804],
  [119.153,121.512,124.205,125.892,127.575,128.585,129.367,130.267,131.283,132.46,133.814,134.825,136.09,136.762,138.037,138.871],
  [152.528,153.538,154.549,155.559,156.403,157.585,158.429,159.439,160.45],
  [162.14,163.315,164.663,166.012,167.356,168.705,170.054,171.403,172.413],
  [174.267,175.111,176.121,176.96,178.142,179.491,180.502,181.512,182.523,183.7,184.882,186.397,187.247,188.59]
];
export const smooth=(x,a,b)=>{
  const v=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return v*v*(3-2*v);
};
const band=(x,a,b,c,d)=>smooth(x,a,b)*(1-smooth(x,c,d));
export function windmill(out,i,t){
  out.power=0;out.angle=out.speed=0;
  for(let m=0;m<phrases.length;m++){
    const line=phrases[m], a=line[0], b=line[line.length-1];
    if(t<a-.31 || t>b+.57) continue;
    const solo=m===7;
    // Keep the high line in suspension over the descending rhythm guitar.
    const restraint=(i===2? .85*band(t,129.42,129.85,132.46,133.81):0)
      +(i===0? .79*band(t,172.92,173.7,180.5,182.52):0);
    const offset=(i===1?.105:i===2?-.067:0)*smooth(t,a,a+.48)*(1-band(t,182.52,183.49,183.9,184.7));
    const at=t-offset;
    let j=0;
    while(j+2<line.length && at>line[j+1])j++;
    const step=line[j+1]-line[j], u=(at-line[j])/step;
    const dir=(m===1||m===5||m===8?-1:1)*(i===1?-1:1);
    // A faster sweep on the descent, then a short apex on the back swing.
    const f=u+.041*Math.sin(Math.PI*2*u);
    out.angle=dir*6.28318530718*(j+f);
    out.speed=dir*6.28318530718/step;
    out.power=band(t,a-.31,a+.03,b+.07,b+.57)*(1-restraint)*(i===2?.82:i===1?1:.97);
    if(solo && i===1)out.power*=.61+.39*smooth(t,126.4,129.82);
    return out;
  }
  return out;
}

// Echoes are one backing bus. Roles are stage decisions, not two stems.
export function backing(i,t){
  if(i===1)return Math.max(band(t,48.53,48.72,49.23,49.44),band(t,43.32,43.50,46.6,46.85),band(t,53.77,54.15,57.25,57.52),
    band(t,157.85,157.95,159.55,159.84),band(t,182.7,182.92,183.5,183.83),band(t,185.85,186,186.66,186.89));
  return Math.max(band(t,159.55,159.84,161.05,161.28),
    band(t,183.5,183.83,184,184.2),band(t,188.59,188.74,189.48,189.63));
}
const blinks=[
  [12.26,17.92,21.21,26.61,32.62,42.49,49.91,60.97,68.96,86.02,97.4,105.13,124.21,139.76,144.61,149.02,156.5,172.24,185.27,193.9],
  [46.27,53.25,57.29,65.08,72.42,82.55,92.18,101.41,117.66,127.41,138.32,146.31,161.04,171.06,180.26,190.2],
  [71.17,79.19,86.48,94.82,108.02,117.82,129.82,138.81,152.62,158.49,166.89,179.55,189.35]
];
export function blinkAt(i,t){
  for(const ms of blinks[i])if(t>=ms-.11&&t<ms+.15)return band(t,ms-.11,ms-.014,ms+.019,ms+.15);
  return 0;
}
const rounds=[[10.7,10.85,11.06,11.34],[16.19,16.33,16.54,16.79],[21.54,21.71,22.17,22.42],[27,27.23,27.52,27.91],[42.75,43.18,44.33,44.57],[45.9,46.08,46.3,46.55],[87.08,87.24,87.49,87.65],[90.8,91.13,91.33,91.51],[140.56,140.83,141.31,141.87],[143,143.17,143.68,144.35],[145.68,145.82,146.33,147.1],[197.1,197.29,197.53,197.92]];
export function roundAt(t){
  for(const [a,b,c,d] of rounds)if(t>=a&&t<d)return band(t,a,b,c,d);
  return 0;
}

import diction from './diction107.js';

// Use the performance's local beat intervals. The singers mark half-time,
// with a smaller pickup on the intervening beat. Absolute time makes this seekable.
export function beatPhase(t){
  const a=diction.beats, ms=t*1000;
  let lo=0, hi=a.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(a[mid]<=ms)lo=mid;
    else hi=mid;
  }
  return lo+(ms-a[lo])/(a[hi]-a[lo]);
}
export function nod(phase,i){
  const p=Math.PI*(phase-[.025,.11,-.065][i]);
  return .72*Math.cos(p)+.28*Math.cos(2*p)-.12*Math.sin(2*p);
}
export function vowels(t,choir){
  const data=choir?diction.choir:diction.lead;
  const x=Math.min(data.length-1,Math.max(0,40*t)),k=Math.floor(x);
  const a=data.charCodeAt(k)-256,b=data.charCodeAt(Math.min(k+1,data.length-1))-256;
  return {open:((a>>4)*(1-x+k)+(b>>4)*(x-k))/15,
          round:((a&15)*(1-x+k)+(b&15)*(x-k))/15};
}
