// Orphéon • continuous controls sampled at absolute seconds. The visual
// partition contains no emitted sound and never reads the player's score.
import {cues} from './orch89-score.js';
const ramp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{const v=ramp(x);return v*v*(3-2*v)};
function lower(row,t){
  let a=0,b=row.length;
  while(a<b){
    const m=(a+b)>>1;
    if(row[m][0]<t)a=m+1;else b=m;
  }
  return a;
}
const banks={};
for(const name of ['heavy','agile']){
  banks[name]=[0,1].map(side=>cues[name].filter((_,j)=>j%2===side));
}
function drums(s,t,name){
  const slow=name==='heavy';
  for(let i=0;i<2;i++){
    const row=banks[name][i];
    let lever=.39;
    for(let j=lower(row,t-.34);j<row.length&&row[j][0]<=t+.42;j++){
      const [a,gain]=row[j],d=t-a;
      const lead=Math.min(slow?.4:.29,.55*(a-(row[j-1]?.[0]??-5)));
      const tail=Math.min(slow?.33:.24,.45*((row[j+1]?.[0]??180)-a));
      if(d< -lead||d>tail)continue;
      const power=gain*.01, u=d/(d<0?lead:tail);
      const apex=.67+.33*power;
      lever=u<-.44?.39+(apex-.39)*ease((1+u)/.56):
        u<=0?apex*(1-ramp(1+u/.44)**2):
        u<.095?0:u<.59?(.52+.20*power)*ease((u-.095)/.495):
        .39+(.13+.20*power)*(1-ease((u-.59)/.41));
      // Shared downward compliance until the hammer and skin separate.
      if(u>=0){
        const compression=ease(u/.08)*(1-ease((u-.08)/.31));
        const ripple=.24*ease((u-.26)/.17)*(1-ease((u-.43)/.56))*Math.sin(17*u)**2;
        s['dent'+i]=(.62+.38*power)*(compression+ripple);
      }
      s.bow=Math.max(s.bow,ease((u+.58)/.58)*(1-ease(u/.84)));
    }
    s['wind'+i]=Math.sqrt(lever);
    s['arm'+i]=lever;
    s['wrist'+i]=lever**1.25;
  }
}
function keys(s,t){
  const row=cues.keyboard;
  for(let j=lower(row,t-4);j<row.length&&row[j][0]<=t+.05;j++){
    const [a,b,id,g]=row[j],d=t-a;
    if(t>b+.11)continue;
    const h=ease(1+d/.05)*(.68+.32*(1-ease(d/.055)))*(1-ease((t-b)/.11));
    s['note'+id]=Math.max(s['note'+id]??0,h*g*.01);
  }
  for(const [a,q] of cues.register){
    const d=t-a;
    if(d>=-.065&&d<.21)s.register=Math.max(s.register,ease(1+d/.065)*(1-ease(d/.21))*q*.01);
  }
}
function pluck(s,t,side,short){
  const row=cues.strings;
  for(let j=lower(row,t-.47);j<row.length&&row[j][0]<=t+.15;j++){
    const [a,...strengths]=row[j],d=t-a;
    for(let i=0;i<8;i++){
      if(!strengths[i])continue;
      const gain=strengths[i]*.01*((i<4)===(side<0)?1:.54);
      const finger=gain*ease(1+d/.14)*(1-ease(d/.12));
      const string=d<0?gain*ease(1+d/.105):gain*Math.exp(-d*(short?14:10))*(.5+.5*Math.cos(((short?56:42)+i*4)*d));
      s['finger'+i]=Math.max(s['finger'+i]??0,finger);
      s['string'+i]=Math.max(s['string'+i]??0,string);
      s.pluck=Math.max(s.pluck,finger);
    }
  }
}
function sustain(d,end,lead,tail){
  return ease(1+d/lead)*(1-ease((d-end)/tail));
}
function reservoirs(s,t,side){
  const row=cues.bass;
  for(let j=lower(row,t-10);j<row.length&&row[j][0]<=t+.075;j++){
    const [a,b,q]=row[j];
    if(t>b+.49)continue;
    for(let i=0;i<3;i++){
      const d=t-a-.072*i;
      const held=sustain(d,b-a,.075,.32);
      const v=held*(.55+.45*(1-ease(d/.14)))*q*.01;
      s['low'+i]=Math.max(s['low'+i]??0,v);
    }
  }
  const horns=cues.brass;
  for(let j=lower(horns,t-6);j<horns.length&&horns[j][0]<=t+.32;j++){
    const [a,b,q,bits]=horns[j],d=t-a;
    if(t>b+.45)continue;
    const phrase=a-(horns[j-1]?.[1]??-1)>.38;
    const force=q*.01*((j%2===0)===(side<0)?1:.63);
    const valve=sustain(d,b-a,.072,.16)*force;
    const air=sustain(d,b-a,.32,.45)*force;
    s.inflate=Math.max(s.inflate,air);
    s.flare=Math.max(s.flare,valve*(phrase?1:.64));
    s.extension=Math.max(s.extension,air*(.68+.32*(1-ease(d/.17))));
    for(let i=0;i<3;i++)if(bits&(1<<i))s['piston'+i]=Math.max(s['piston'+i]??0,valve);
  }
}
export function orchestraPose(t,side,name){
  const s={bow:0,register:0,pluck:0,inflate:0,flare:0,extension:0};
  if(!name||name==='heavy'||name==='agile')drums(s,t,name??(side===-1?'heavy':'agile'));
  if(!name||name==='keyboard')keys(s,t);
  if(!name||name==='harp'||name==='lyre')pluck(s,t,side,name==='lyre');
  if(!name||name==='bass'||name==='horn')reservoirs(s,t,side);
  return s;
}
