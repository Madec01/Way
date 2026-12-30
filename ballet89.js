import paths from './partners89-score.js';
import {clamp,ease} from './cosmos-motion.js';

function before(rows,t) {
  let a=0,b=rows.length;
  while(a<b){
    const i=(a+b)>>>1;
    if(rows[i][0]<=t)a=i+1;else b=i;
  }
  return a-1;
}

// Each column has its own delay. Bends reach the head first, then travel
// through the spine, crests and filament tips. No phase is accumulated.
function sing(c,rows,t,ray,lift,weight){
  const n=6;
  let gap=0,press=0,head=0;
  const wave=new Float32Array(11);
  for(let i=before(rows,t+.13);i>=0;i--){
    const [time,gain,pitch,length]=rows[i],age=t-time;
    if(age>1.5)break;
    if(pitch<0)continue;
    const high=pitch>=69;
    const solo=ray?high:!high;
    const tail=Math.min(.59,length*.74);
    const power=(solo?1:.21)*(.48+gain*.55)*weight;
    const polarity=pitch<62?-.9:(pitch-68)*.12;
    if(age<0)gap=Math.max(gap,power*ease(age,-.12,-.042)*(1-ease(age,-.042,0)));
    for(let k=0;k<11;k++){
      const d=age-.041*k;
      if(d<-.054||d>.43+tail)continue;
      const envelope=ease(d,-.054,0)*(1-ease(d,0,.24))+
        .36*ease(d,.085,.20)*(1-ease(d,tail,.31+tail));
      wave[k]=Math.max(wave[k],power*envelope);
      if(!k){
        press=Math.max(press,power*envelope);
        head+=polarity*power*envelope;
      }
    }
  }
  const span=(ray?.43:.29)+.27*c.synth+.16*c.bloom-.21*c.tension;
  c.lift=clamp(lift+.13*head);
  c.bend=clamp(.24+.5*lift+.52*head+.18*c.pitch);
  c.rise=clamp(span+.64*press-.31*gap);
  c.fall=clamp(span+.62*wave[2]+.16*(1-lift)-.34*gap);
  c.glide=clamp(.35+.56*wave[2]+.28*head);
  c.counter=clamp(.59-.52*wave[3]+.18*head);
  for(let i=0;i<5;i++){
    c['fold'+i]=clamp(span-.11+.76*wave[2+i]+.21*c.bloom);
    if(i<3)c['flare'+i]=clamp(.31+.19*c.synth+.71*wave[2*i]-.22*gap);
    if(ray)c['lash'+i]=clamp(.4+.37*(lift-.5)+.74*wave[6+i]-.41*wave[4+i]);
  }
  for(let i=0;i<n;i++){
    if(ray)c['back'+i]=clamp(.52+.28*(lift-.5)+.61*wave[i+2]-.57*wave[i]);
    else c['silk'+i]=clamp(.38+.81*wave[5+i]-.38*wave[3+i]);
  }

  return press;
}

const beat=(t,a,b,d)=>ease(t,a-b,a)*(1-ease(t,a,a+d));
export function dance(stage,s,t,aspect,events){
  const eye=stage.models.find(root=>root.name==='core');
  const screen=Math.min(1,.81*aspect),portrait=1-ease(aspect,.61,1.43);
  const wake=ease(t,6,28),rest=1-ease(t,162.6,164.1);
  for(const root of stage.models){
    if(root.name!=='amethyst'&&root.name!=='aureole')continue;
    const path=paths[root.name],ray=root.name==='amethyst';
    const i=Math.max(1,Math.min(path.length-1,before(path,t)+1));
    const a=path[i-1],b=path[i],mix=clamp((t-a[0])/(b[0]-a[0]));
    const at=j=>a[j]+mix*(b[j]-a[j]);
    const ch=root.channels;
    const weight=wake*rest*(ray?.93+.07*s.pullA:.83+.17*s.pullB);
    const push=sing(ch,events?.synth??[],t,ray,at(5),weight);
    let response=0;
    for(const [j,[time]] of (events?.percussion??[]).entries()){
      if((j%2===0)===ray)response=Math.max(response,beat(t,time,.11,.44));
    }
    const leap=Math.max(beat(t,56.076,.11,.91),beat(t,103.864,.16,.78),beat(t,147.968,.14,1.21));
    ch.rise=clamp(ch.rise+.48*response+.42*leap);
    ch.fall=clamp(ch.fall+.39*response+.53*leap);
    ch.lift=clamp(ch.lift+response*.27);
    const z=at(3);
    root.x=at(1)*screen;
    root.y=at(2)*(1-.29*portrait)+portrait*z*.079+(.44*response+.18*push+.1*leap);
    root.z=z;
    root.yaw=at(4);
    root.scale=screen*(1.07+.32*wake+.075*s.bloom-.18*s.tension)*(.70+.30*ease(z,7,14));
    // Ease away from the core when the orbit leans towards one performer.
    // The correction acts in stage space, independently of the player's roll.
    const dx=root.x-eye.x,dy=root.y-eye.y,dz=root.z-eye.z;
    const dist=Math.hypot(dx,dy,dz);
    const safe=4.8*eye.scale+1.86*root.scale;
    const deficit=safe-dist;
    if(deficit>-.8){
      const offset=(deficit>.8?deficit:(deficit+.8)**2/3.2)/Math.max(dist,.001);
      root.x+=dx*offset;
      root.y+=dy*offset;
      root.z=Math.max(6.6,root.z+dz*offset);
    }
    const edge=root.z*Math.min(aspect,1.66)/1.55;
    const spanX=Math.abs(root.x)/edge;
    if(spanX>.74)root.x=Math.sign(root.x)*edge*(.74+.18*Math.tanh((spanX-.74)/.18));
    const maxY=root.z*.34;
    if(root.y>maxY)root.y=maxY+.61*Math.tanh((root.y-maxY)/.61);
  }
  return stage;
}
