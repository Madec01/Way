// Boss 1 • all envelopes and mechanical phases use master time, including seeks.
export function playParts(score,t,live){
  const level=i=>live?.[i]??1;
  const frame=t*25,index=Math.floor(frame),u=frame-index;
  const sample=row=>((row[index]||0)*(1-u)+(row[index+1]||0)*u)/255;
  let cone=0,hammer=0,skin=0,keys=0,slide=0;
  for(const [tick,v] of score.kicks){
    const age=t-tick/100;
    if(age<0)break;
    if(age<.32)cone+=v/255*Math.exp(-age*12)*Math.cos(age*35);
  }
  for(const [tick,v] of score.drums){
    const age=t-tick/100;
    if(age<-.13)break;
    if(age>.18)continue;
    const gain=level(0);
    hammer=Math.max(hammer,gain*Math.max(0,1-Math.abs(age)/(age<0?.13:.105)));
    if(age>=0)skin=Math.max(skin,gain*(.3+.7*v/255)*Math.exp(-age*21));
  }
  const brass=sample(score.brass)*level(3);
  for(const [start,end,pitch] of score.valves){
    if(start>t*100)break;
    if(end<t*100)continue;
    keys|=1<<(pitch%3);
    slide=Math.max(slide,(78-pitch)/40);
  }
  return {pose:[cone*level(0),hammer,skin,brass],pipes:[keys,slide*brass,sample(score.bass)*level(1)]};
}
