import {ease} from './cosmos-motion.js';

function recent(events,t,play){
  let a=0,b=events.length;
  while(a<b){
    const mid=(a+b)>>1;
    if(events[mid][0]<t-.85)a=mid+1;else b=mid;
  }
  for(let i=a;i<events.length&&events[i][0]<=t+.042;i++){
    const [time,gain,pitch,length]=events[i];
    play(t-time,.34+.66*gain,pitch,length);
  }
}
const wave=(age,tail)=>ease(age,-.042,0)*(1-ease(age,0,tail));
export function resonate(score,t,bass){
  const s={breath:bass*.62,mist:0};
  const excite=(name,value)=>s[name]=Math.max(s[name]||0,value);
  recent(score.synth,t,(age,gain,pitch,length)=>{
    const strength=wave(age,.18+Math.min(.3,length)*.8)*gain;
    if(pitch<0){excite('mist',strength*.55);return}
    const k=Math.max(0,Math.min(6,Math.round((pitch-32)/7)));
    excite('key'+k,strength);
    if(k<6)excite('key'+(k+1),strength*.27);
  });
  recent(score.drums,t,(age,gain,pitch)=>{
    for(let i=0;i<7;i++){
      const delay=(pitch>=40?6-i:i)*.033;
      excite('beat'+i,wave(age-delay,.16)*gain);
    }
  });
  recent(score.percussion,t,(age,gain)=>{
    for(let i=0;i<7;i++)excite('beat'+i,wave(age-.067*i,.33)*gain*1.35);
  });
  recent(score.bass,t,(age,gain,pitch,length)=>{
    excite('breath',gain*wave(age,.29+Math.min(.35,length)));
    for(let i=0;i<5;i++)excite('low'+i,gain*wave(age-.041*i,.3));
  });
  recent(score.other,t,(age,gain)=>excite('mist',gain*wave(age,.72)));
  return s;
}
