import {ensemble} from './ensemble.js';

// Absolute master seconds. A new note can retrigger even while the stem
// envelope remains high. Keep a little weight from the preceding transient.
export function accent(name,t,tail=.19){
  const row=ensemble[name], ms=t*1000;
  let lo=0, hi=row.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(row[mid][0]<=ms+.00001)lo=mid+1;
    else hi=mid;
  }
  let value=0;
  for(let i=lo-1;i>=0;i--){
    const u=(ms-row[i][0])/(tail*1000);
    if(u>=1)break;
    value=Math.max(value,(1-u)**2*row[i][1]*.01);
  }
  return value;
}
export function instruments(t){
  return [Math.max(accent('percussion',t),accent('drums',t)),accent('bass',t,.29),
    accent('synth',t),Math.max(accent('brass',t,.24),accent('keyboard',t)),
    accent('strings',t,.26),Math.max(accent('vocals',t,.32),accent('backing-vocals',t,.27),accent('other',t))];
}

// Integrate phrase density once per district. Normalising each integral
// preserves physical arrival at every authored landmark, including both drops.
export function travelCurve(a,b){
  const n=Math.ceil((b-a)*50),area=new Float64Array(n+1);
  for(const [name,row] of Object.entries(ensemble)){
    for(const [ms,weight,pitch] of row){
      const start=(ms*.001-a)*50;
      if(start < -34 || start>n+6)continue;
      const amp=(name==='drums'||name==='percussion'?.24:.56)*weight*.01*(pitch?1.2:1);
      for(let j=Math.max(1,Math.ceil(start-6));j<=Math.min(n,start+34);j++){
        const d=j-start;
        area[j]+=amp*(d<0?1+d/6:(1-d/34)**2);
      }
    }
  }
  for(let i=1;i<=n;i++){
    const t=a+i/50;
    const surge=Math.max(0,1-Math.abs(t-22.49)/3,1-Math.abs(t-122.15)/3);
    area[i]=area[i-1]+.84+Math.min(1.7,area[i])+surge*1.6;
  }
  return u=>{
    const f=u*n,i=Math.min(n-1,Math.floor(f));
    return (area[i]+(area[i+1]-area[i])*(f-i))/area[n];
  };
}
