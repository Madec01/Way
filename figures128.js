// Adapted from the four-beat gestures in docs/flow-sillages. Practice only.
// Keep screen-space previews independent of the recognition tolerances.
const tau = 2 * Math.PI;
const ease = t => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const links = [[0,0],[.92,-.68],[-.43,-1.2],[-.8,-.25],[.03,-.57]];

export function guide(kind,i,u,w,h) {
  const sign = i ? -1 : 1, angle = tau*u;
  const A = Math.min(w*(w/h>1.1?.083:.117), h*.18, 88);
  const B = Math.min(h*.124,w*.245,100);
  let x=0, y=0;
  switch(kind) {
    case 'vertical': y=.51*Math.cos(2*angle);break;
    case 'slide': x=-.56*Math.cos(2*angle);break;
    case 'orbit':
    case 'spiral': {
      const scale=kind==='spiral'?1-u*.76:1;
      x=.81*scale*Math.sin(angle); y=.59*scale*Math.cos(angle);
      break;
    }
    case 'wave': y=sign*.54*Math.sin(angle);break;
    case 'ribbon': x=.85*Math.sin(angle);y=.68*Math.cos(angle/2);break;
    case 'infinity': x=.84*Math.sin(angle);y=.37*Math.sin(2*angle)+.09-.18*ease(4*u);break;
    case 'link': {
      const j=Math.min(3,Math.floor(4*u)), f=ease(4*u-j);
      x=links[j][0]*(1-f)+links[j+1][0]*f;
      y=links[j][1]*(1-f)+links[j+1][1]*f+.575;
      break;
    }
  }
  return {x:w*(i?.75:.25)+sign*x*A,y:h*.65+y*B};
}

export function checkpoints(i,w,h) {
  return [1,2,3,4].map(j=>guide('link',i,j/4,w,h));
}

function ordered(i,points,w,h) {
  const goals=checkpoints(i,w,h);
  const radius=Math.min(32,Math.min(w,h)*.07,...goals.flatMap((p,k)=>
    goals.slice(k+1).map(q=>distance(p,q)*.44)));
  let next=0;
  for(const p of points){
    const touch=goals.findIndex(q=>distance(p,q)<=radius);
    if(touch>next)return false;
    if(touch===next&&++next===goals.length)return true;
  }
  return false;
}

// Light spatial smoothing followed by arc-length sampling. Timing is tested
// independently so pausing in a bend cannot outweigh the rest of the gesture.
const N=48;
function normalize(points) {
  const clean=[];
  let length=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(let j=0;j<points.length;j++){
    const p=points[j],a=points[j-1]??p,b=points[j+1]??p;
    const m={x:(p.x*2+a.x+b.x)/4,y:(p.y*2+a.y+b.y)/4};
    const d=clean.length?distance(clean.at(-1),m):0;
    if(clean.length && d<1.6)continue;
    length+=d;
    clean.push({...m,length});
    left=Math.min(left,m.x);right=Math.max(right,m.x);
    top=Math.min(top,m.y);bottom=Math.max(bottom,m.y);
  }
  if(length<18||clean.length<5)return null;
  const width=right-left,height=bottom-top,samples=[];
  for(let j=0,k=1;j<=N;j++){
    const s=length*j/N;
    while(k<clean.length-1 && clean[k].length<s)k++;
    const a=clean[k-1],b=clean[k],f=(s-a.length)/(b.length-a.length);
    samples.push({
      x:(a.x+f*(b.x-a.x)-left)/Math.max(width,1)-.5,
      y:(a.y+f*(b.y-a.y)-top)/Math.max(height,1)-.5
    });
  }
  return {samples,width,height,length};
}

function area(p,start,end) {
  let sum=0;
  for(let j=start;j<end;j++){
    sum+=(p[j].x-p[start].x)*(p[j+1].y-p[start].y)-
         (p[j].y-p[start].y)*(p[j+1].x-p[start].x);
  }
  return sum/2;
}

function loops(p,sign) {
  if(distance(p[0],p[N])>.48)return false;
  // Search for a return near the crossing, not necessarily at half length.
  for(let j=12;j<=36;j++){
    if(distance(p[0],p[j])>.39||distance(p[N],p[j])>.42)continue;
    if(sign*area(p,0,j)<-.062 && sign*area(p,j,N)>.062)return true;
  }
  return false;
}

function bends(p,sign) {
  const dx=p[N].x-p[0].x,dy=p[N].y-p[0].y;
  if(dy>-.6)return false;
  // Subtract the slope of the start-to-end chord before checking curvature.
  let first=false,vertical=0,second=false;
  for(let j=1;j<=N;j++){
    const side=sign*(p[j].x-p[0].x-dx*(p[j].y-p[0].y)/dy);
    if(j<N*.56 && side>.22)first=true;
    if(first && j>N*.44 && side<-.22)second=true;
    vertical+=Math.abs(p[j].y-p[j-1].y);
  }
  return second&&vertical<1.9&&Math.abs(area(p,0,N))<.4;
}

function turn(p,sign,spiral){
  if(sign*area(p,0,N)>-.34)return false;
  const gap=distance(p[0],p[N]);
  if(!spiral)return gap<.34;
  // Estimate the pole using the guide's final radius (24% of the first).
  // Compare whole sectors so an irregular drawing speed has little effect.
  if(gap<.33||p[0].y-p[N].y<.26)return false;
  const pole={x:(p[0].x+p[N].x)/2,y:p[N].y-.31*(p[0].y-p[N].y)};
  const bands=[0,0,0];
  for(let j=0;j<N;j++)bands[Math.floor(3*j/N)]+=distance(p[j],pole);
  return bands[0]>bands[1]*.97 && bands[1]>bands[2]*1.07 && bands[0]>bands[2]*1.25;
}

function swings(p,ref,axis) {
  let direction=0,extreme=p[0][axis],flips=0,error=0;
  for(let j=0;j<=N;j++){
    const value=p[j][axis];
    error+=Math.abs(value-ref[j][axis]);
    if((value-extreme)*direction>0)extreme=value;
    else if(Math.abs(value-extreme)>.18){
      if(direction)flips++;
      direction=Math.sign(value-extreme);extreme=value;
    }
  }
  return {flips,error:error/(N+1)};
}

const failed=reason=>({ok:false,reason});
const success={ok:true,reason:'Bien joué'};
export function judge(kind,i,points,w,h,duration){
  if(points.length<7 || !(duration>0) || points.at(-1).t-points[0].t<duration*.47)
    return failed('Tiens plus longtemps');
  for(let j=0;j<points.length;j++){
    const p=points[j],dt=j?p.t-points[j-1].t:0;
    if(!Number.isFinite(p.x+p.y+p.t)||dt<0||dt>Math.max(.22,duration*.18))
      return failed('Garde le contact');
  }
  // A fresh phrase can start under a thumb still finishing the previous
  // one. Trim a repositioning jump only within the outer 12% of the window.
  let start=0,end=points.length;
  const jump=Math.min(w,h)*(['spiral','link'].includes(kind) ? .04 : .093);
  for(let j=1;points.length>24&&j<points.length;j++){
    if(distance(points[j],points[j-1])<jump)continue;
    if(points[j].t-points[0].t<duration*.12)start=j;
    if(points.at(-1).t-points[j].t<duration*.12){end=j;break}
  }
  if(start||end<points.length)points=points.slice(start,end);
  if(points.length<7 || points.at(-1).t-points[0].t<duration*.47)return failed('Tiens plus longtemps');
  // A fast flick padded by waiting at either end is not a full phrase.
  const radius=Math.min(w,h)*.018;
  const first=points.find(p=>distance(p,points[0])>radius);
  const last=points.findLast(p=>distance(p,points.at(-1))>radius);
  if(!first||!last||last.t-first.t<duration*.23)return failed('Étale le geste');
  if(kind==='link')return ordered(i,points,w,h)?success:failed('Suis les numéros');
  const actual=normalize(points);
  const model=normalize(Array.from({length:81},(_,k)=>guide(kind,i,k/80,w,h)));
  if(!actual||!model||actual.length<model.length*.3)return failed('Plus ample');
  if(actual.length>model.length*3.1)return failed('Plus régulier');
  const p=actual.samples,r=model.samples,sign=i?-1:1;
  if(['wave','vertical','slide'].includes(kind)){
    const axis=kind==='slide'?'x':'y';
    const major=axis==='x'?actual.width:actual.height,minor=axis==='x'?actual.height:actual.width;
    if(major<10||minor>major*.64)return failed('Reste dans l’axe');
    const {flips,error}=swings(p,r,axis);
    return flips===(kind==='wave'?2:3)&&error<.26?success:failed('Suis les retours');
  }
  if(actual.width<Math.max(9,model.width*.29)||actual.height<Math.max(10,model.height*.28))return failed('Plus ample');
  if(kind==='ribbon'&&!bends(p,sign))return failed('Deux courbes en S');
  if(kind==='infinity'&&!loops(p,sign))return failed('Referme les boucles');
  if(kind==='orbit'&&!turn(p,sign,false))return failed('Ferme le tour');
  if(kind==='spiral'&&!turn(p,sign,true))return failed('Resserre le tour');
  const error=p.reduce((sum,a,j)=>sum+distance(a,r[j]),0)/(N+1);
  return error<.32?success:failed('Suis le sens');
}
