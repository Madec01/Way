import {eyeScore} from './iris89-score.js';
import {ease,clamp} from './cosmos-motion.js';

const pulse=(d,lead,tail)=>ease(d,-lead,0)*(1-ease(d,0,tail));
function lowerBound(a,t,keys=true){
  let l=0,h=a.length;
  while(l<h){
    const i=(l+h)>>1;
    if((keys?a[i][0]:a[i])<t)l=i+1;else h=i;
  }
  return l;
}
export function register(pitch){return Math.max(0,Math.min(6,Math.round((pitch-32)/7)))}

// Input in master seconds. The eye is evaluated before camera blocking and skinning.
export function animateEye(s,t,score){
  const {kicks,petals,chips}=eyeScore;
  let squeeze=0,kick=0,echo=0,rebound=0;
  for(let i=lowerBound(kicks,t-.43,false);i<kicks.length&&kicks[i]<=t+.065;i++){
    const d=t-kicks[i];
    kick=Math.max(kick,pulse(d,.046,.245));
    squeeze=Math.max(squeeze,pulse(d,.064,.186));
    rebound=Math.max(rebound,.105*pulse(d-.215,.067,.135));
    echo=Math.max(echo,pulse(d-.057,.072,.237));
  }
  s.kick=kick;
  s.squeeze=clamp(.104+.896*(squeeze-rebound*(1-squeeze)));
  s.echo=echo;
  for(let i=0;i<3;i++){
    const a=score?.lights[1];
    if(!a){s['wave'+i]=s.bass;continue}
    const x=clamp((t-.072*i)*20/(a.length-1))*(a.length-1),lo=Math.floor(x);
    s['wave'+i]=(a[lo]+(x-lo)*(a[lo+1]-a[lo]||0))/255;
  }
  // Each earlier extraction already matched the eleven explicit percussion
  // accents. A narrow pressure transient also reaches the shell in profile.
  s.pullA=clamp(s.pullA+.22*echo);
  s.pullB=clamp(s.pullB+.24*kick);
  for(let i=0;i<7;i++){
    s['chip'+i]=0;
    s['fern'+i]=0;
  }
  for(let i=lowerBound(chips,t-.34);i<chips.length&&chips[i][0]<=t+.06;i++){
    const [at,n,v]=chips[i],g=(i+n)%7;
    s['chip'+g]=Math.max(s['chip'+g],(.62+.38*v)*pulse(t-at,.06,.33));
  }
  let tone=0,weight=0;
  for(let i=lowerBound(petals,t-2.25);i<petals.length&&petals[i][0]<=t+.06;i++){
    const [at,end,n,v]=petals[i];
    if(end<t-.235)continue;
    const d=t-at,k=register(n),gain=clamp(.48+.86*v);
    // A held note props its leaf open. Fresh articulated attacks can still flex it.
    const gate=ease(d,-.052,0)*(1-ease(t,end,end+.19));
    const a=gate*gain*(.31+.69*(1-ease(d,0,.112)));
    s['sector'+k]=Math.max(s['sector'+k]??0,a);
    s['fern'+k]=Math.max(s['fern'+k],gain*pulse(d-.052,.066,.192));
    if(n>=48){
      const w=gate*v*v*(.1+.9*(1-ease(d,0,.144)));
      tone+=w*Math.tanh((n-64)/7);
      weight+=w;
    }
  }
  const wake=ease(t,13.804,29),listen=tone/(.09+weight);
  s.pitch=.58*s.pitch+.23*listen;
  s.gazeY=clamp(.5-s.pitch*.67-.19*listen+.19*s.split);
  // Change fixation on the satellites' phrases. No free-running eye oscillation.
  s.gazeX=clamp(.5+wake*(.28*pulse(t-31.26,3.8,3.6)-.42*pulse(t-40.89,6.1,3.6)
    +.37*pulse(t-45.5,2.4,6.2)-.43*pulse(t-65.262,3.2,4.7)+.42*pulse(t-79.964,4.4,6.5)
    -.43*pulse(t-97.86262,2.4,4)+.32*s.split+.143*listen));
  const blink=.32*pulse(t-45,.21,.53)+.36*pulse(t-88.5986,.57,1.07)+.23*pulse(t-134.4943,.31,.52);
  s.upper=clamp(s.upper-blink+.06*s.air-.063*echo);
  s.lower=clamp(s.lower-.44*blink-.11*s.tension+.043*echo);
  s.pleat=clamp(.55*(1-s.upper)+blink+.23*s.tension+.28*echo);
  return s;
}
