import {guide,checkpoints} from './figures128.js';
import {railPainter} from './rails128.js';
import {rails} from './phrases128.js';

// The preview is a silhouette, never a moving target during play.
export function gesturePainter(c,w,h,lite,orb){
  const rail=railPainter(c,w,h,lite),v=Math.min(w,h);
  const guides=new Map();
  function profile(kind,i){
    const key=kind+i;
    if(!guides.has(key)){
      const shape=new Path2D(),pts=[];
      for(let j=0;j<=96;j++){
        const p=guide(kind,i,j/96,w,h);
        shape.lineTo(p.x,p.y);pts.push(p);
      }
      guides.set(key,{shape,pts,goals:checkpoints(i,w,h)});
    }
    return guides.get(key);
  }
  return (session,t,options)=>{
    const {grid,kind,hands,history}=session;
    const b=grid.beat(t);
    if(session.relay)return session.relay.draw(c,t,b,{...options,orb});
    if(rails[kind])return rail({...options,orb,kind,b,total:grid.total,t,hands,history});
    c.save();
    c.lineCap=c.lineJoin='round';
    const ink=kind==='slide'?'#41f5b5':kind==='link'?'#ffae68':'#cd90ff';
    for(let i=0;i<2;i++){
      const {shape,pts,goals}=profile(kind,i);
      if(kind==='link'){
        c.font='bold '+Math.max(14,v*.042)+'px Barlow,sans-serif';
        c.textAlign='center';c.textBaseline='middle';
        goals.forEach(({x,y},j)=>{
          c.beginPath();c.arc(x,y,v*.04,0,Math.PI*2);
          c.fillStyle='#321e39';c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
          c.fillStyle='#fff';c.fillText(j+1,x,y);
        });
      }else{
        const preview=b<0;
        c.globalAlpha=preview?.96:.44;
        c.strokeStyle=ink;c.lineWidth=2;c.stroke(shape);
        c.strokeStyle=ink+'41';c.lineWidth=8;c.stroke(shape);
        // Emboss the initial direction on the template, away from contact.
        const p=pts[14],q=pts[17];
        c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
        c.strokeStyle='white';c.lineWidth=2.4;c.beginPath();c.moveTo(-6,-5);c.lineTo(1,0);c.lineTo(-6,5);c.stroke();c.restore();
        c.beginPath();c.arc(pts[0].x,pts[0].y,4,0,Math.PI*2);c.fillStyle='#fff';c.fill();
        if(preview&&!options.reduced){
          const progress=Math.floor(((b+4)*.5%1+1)%1*96);
          c.beginPath();for(let j=0;j<=progress;j++)c.lineTo(pts[j].x,pts[j].y);
          c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
        }
      }
      const trace=history[i];
      c.globalAlpha=1;
      for(let j=1;j<trace.length;j++){
        const a=trace[j-1],z=trace[j];
        if(z.t-a.t>.06||Math.hypot(z.x-a.x,z.y-a.y)>v*.14)continue;
        c.globalAlpha=Math.max(0,Math.min(1,1-(t-z.t)/1.6))*options.glow;
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(z.x,z.y);
        c.strokeStyle=ink+'50';c.lineWidth=9;c.stroke();
        c.strokeStyle='#fff1fa';c.lineWidth=2;c.stroke();
      }
      c.globalAlpha=1;
    }
    c.restore();
  };
}
