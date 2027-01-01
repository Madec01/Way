// Training only. The exercise equations and perspective are those in
// docs/flow-sillages/atelier.js. Optical offsets never reach the judge.
const {sin,cos,PI,min,max,hypot}=Math;
const unit=x=>max(0,min(1,x));
const ease=x=>.5-.5*cos(PI*unit(x));
const suite=['mirror','parallel','dialog','independent'];
const lookAhead=4.2;
export const persistence=1.62;

export function targetX(kind,i,b,w,h){
  const total=kind==='whole'?64:kind==='vibrato'||kind==='magnet'?12:16;
  const t=min(total,max(0,b));
  const section=kind==='whole'?min(3,Math.floor(t/16)):0;
  const u=t-16*section, sign=i?-1:1;
  let v;
  switch(kind==='whole'?suite[section]:kind){
    case 'vibrato':v=-.64*sign*cos(PI*t)*ease(t/.88)*ease((total-t)/.88);break;
    case 'magnet':v=1.16*sign*sin(PI*t/2);break;
    case 'parallel':v=sin(PI*u/2);break;
    case 'dialog':
      v=(Math.floor(u/2)%2===i?1:.08)*sign*(u<8?1:-1)*sin(PI*(u%2)/2)**2;
      break;
    case 'independent':v=i?.95*sin(PI*u/2):.52*sin(PI*u)+.56*sin(PI*u/4);break;
    default:v=sign*sin(PI*u/2);
  }
  const envelope=kind==='whole'?.6+.4*ease(min(u,16-u)):1;
  return w*(i?.75:.25)+w*(w/h>1.1?.087:.118)*v*envelope;
}

// One scratch curve reused for both hands and every frame. History belongs
// to the input session, so clearing or seeking leaves no cached stroke.
export function railPainter(c,w,h,lite=false){
  const radius=max(13,min(w*.059,h*.046,35)),land=w/h>1.1;
  const N=lite?44:72, samples=Array.from({length:N+1},()=>({}));
  const past=Array.from({length:96},()=>({}));
  const contacts=Float32Array.from({length:28},(_,k)=>radius*.25*sin(k*2.39996));
  const colors=['#a45fff','#d29fff','#f4eaff'];
  const pigments=Array(3);
  let approach=1;
  const ahead=(kind,b,i,y,sky,cursor,p)=>{
    const u=p.a/lookAhead,z=(1-u)/(1+1.3*u);
    const scale=cursor?.055+.945*z:1-.945*ease((u-.12)/.88);
    p.x=w*.5+(targetX(kind,i,b+p.a,w,h)-w*.5)*scale;
    p.y=sky+(y-sky)*z;
    if(approach<1){
      p.x=w*.5+(p.x-w*.5)*approach;
      p.y=h*.366+(p.y-h*.366)*approach;
    }
    p.z=z*approach;
  };
  function fibres(count,time,glow,overlap,opacity=1,scale=1,ax=1,ay=0){
    const fine=lite||overlap,veils=fine?3:7,threads=fine?13:28;
    for(let k=0;k<threads;k++){
      const z=k*2.39996,veil=k<veils,group=(k%4)*.84;
      c.beginPath();
      for(let j=0;j<=count;j++){
        const p=samples[j],q=p.phase+group;
        const flow=.24*sin(q*1.12-.85*time)+.18*cos(p.phase*2.12+group+time*1.16);
        const twist=.56*sin(z+q*.69+time*.88)+.16*sin(z*1.2+q*1.65-time*.95);
        const d=p.span*((flow+twist)*(veil?.83:1)+.09*sin(z+p.phase*3.4+time*1.4));
        // Match the near end to the exact strand origins of the wake.
        c.lineTo(p.x+p.nx*d*(1-p.stitch)+contacts[k]*p.stitch*ax,p.y+p.ny*d*(1-p.stitch)+contacts[k]*p.stitch*ay);
      }
      c.globalAlpha=opacity*(veil?(fine?.17:.11)*glow:(.5+.5*glow)*(k%7===0?.55:(fine?.48:.31)+.09*sin(z+time*.6)));
      c.lineWidth=scale*(veil?radius*(.52+.22*cos(z)):max(.72,radius*(.052+.022*cos(z))));
      c.strokeStyle=pigments[veil?0:k%7===0?2:k%2];c.stroke();
    }
  }
  function rail(kind,b,total,i,y,sky,hand,cursor,time,reduced,glow,overlap){
    const last=min(lookAhead,total-b);
    if(last<.001)return;
    const count=max(4,Math.ceil(N*last/lookAhead));
    for(let j=0;j<=count;j++){
      const p=samples[j];
      p.a=j*last/count;
      ahead(kind,b,i,y,sky,cursor,p);
      p.phase=(p.a+b)*3.1+1.57+i*2.39;
      p.stitch=hand?.good?1-ease(p.a/.26):0;
      p.fade=last<lookAhead?ease((last-p.a)/.45):1;
      p.span=approach*(radius*.64+2)*(.16+.84*p.z)*p.fade*
        (.94+.17*sin(p.phase*1.83-time*1.31)+.16*cos(p.phase*.87+time*.75));
    }
    for(let j=0;j<=count;j++){
      const p=samples[j],a=samples[max(0,j-1)],d=samples[min(count,j+1)];
      const dx=d.x-a.x,dy=d.y-a.y,len=hypot(dx,dy)||1;
      p.nx=-dy/len;p.ny=dx/len;
    }
    for(let k=0;k<3;k++){
      const g=c.createLinearGradient(0,y,0,sky),ink=colors[k];
      g.addColorStop(0,hand?(hand.good?'#83fbe8':'#ffbd8b'):ink);
      g.addColorStop(.21,ink);g.addColorStop(.58,ink+'ca');
      g.addColorStop(.87,ink+'66');g.addColorStop(1,ink+'00');
      pigments[k]=g;
    }
    fibres(count,time,glow,overlap);
    if(!overlap&&!reduced)for(let k=1;k<=(lite?8:25);k++){
      const u=(k*.618034+10-(b/lookAhead)%1)%1;
      if(u*lookAhead>=last)continue;
      const pos=u*lookAhead/last*count,j=Math.floor(pos),p=samples[j],q=samples[j+1];
      if(!q)continue;
      const v=p.span*(.9+.43*sin(k*2.87+time))*(k%2?1:-1);
      c.globalAlpha=p.z*.83*p.fade*ease(u*12)*glow;
      c.fillStyle=k%3?'#ddaaff':'#f9edff';c.beginPath();
      c.arc(p.x+(q.x-p.x)*(pos-j)+v*p.nx,p.y+(q.y-p.y)*(pos-j)+v*p.ny,.46+.84*p.z,0,PI*2);c.fill();
    }
    if(kind==='pulseflow'){
      c.fillStyle='#ffdc87';c.globalAlpha=.87;
      for(let accent=Math.ceil(b);accent<=min(b+last,total);accent++){
        const p=samples[0];p.a=accent-b;
        ahead(kind,b,i,y,sky,cursor,p);
        const r=(.16+.84*p.z)*radius*.35;
        c.beginPath();c.moveTo(p.x,p.y-r);c.lineTo(p.x+r,p.y);
        c.lineTo(p.x,p.y+r);c.lineTo(p.x-r,p.y);c.fill();
      }
    }
  }

  function wake(trace,t,cursor,glow,overlap,contact,x,y){
    let n=0;
    for(let j=trace.length-1;j>=0&&n<past.length;j--){
      const point=trace[j],age=(t-point.t)/persistence;
      if(age>=1)break;
      if(age<0)continue;
      const p=past[n++];
      p.x=point.x;
      // Use the contact's stored height, never the current thumb height.
      const yy=cursor?h*.52:point.y;
      p.y=yy+age*min(cursor?h*.27:h*.24,h-yy-6,165);
      p.t=point.t;p.age=age;p.good=point.good;
    }
    if(n<2)return;
    const join=contact&&past[0].good&&past[0].age<.105;
    // Touchmove delivery can be much slower than sampling, especially in
    // emulation. Smooth the optical trace over ~60 ms on each side, without
    // changing the stored samples or interpolating across a dropped contact.
    for(let j=0;j<n;j++){
      const p=past[j];
      let sx=0,sy=0,weight=0;
      for(let l=max(0,j-3);l<=min(j+3,n-1);l++){
        const a=past[l],k=max(0,1-Math.abs(a.t-p.t)/.084);
        if(!a.good)continue;
        sx+=k*a.x;sy+=k*a.y;weight+=k;
      }
      const attach=join?1-ease(p.age/.105):0;
      p.stitch=attach;
      p.cx=(weight?sx/weight:p.x)*(1-attach)+attach*x;
      p.cy=(weight?sy/weight:p.y)*(1-attach)+attach*(y+p.age*min(h*.24,h-y-6,165));
    }
    // Thin out past strokes before the leading fibres on small GPUs.
    // The brush is stitched to the projected curve only at the contact.
    const fine=lite||overlap,layers=fine?8:13,step=fine?2:1;
    const g=c.createLinearGradient(0,past[0].cy,0,past[0].cy+radius*2.35);
    g.addColorStop(0,join?'#a1fff7':'#ce86ff');
    g.addColorStop(.58,'#b075ff');g.addColorStop(1,'#ae62ff');
    for(let k=0;k<layers;k++){
      const z=k*2.39996;
      const diffuse=k===0;
      c.strokeStyle=diffuse?'#982cff':k%4?g:'#ebbaff';
      for(let j=0;j<n-1;j+=16){
        const age=past[j].age;
        const alpha=(1-age)**1.35;
        c.globalAlpha=alpha*(diffuse?.22*glow:(fine?.72:.54)*(.6+.4*glow));
        c.lineWidth=diffuse?radius*.67*(1-age):max(.5,radius*.057*(1-age));
        c.beginPath();
        let connected=false;
        if(!j&&join){c.moveTo(x+contacts[k],y);connected=true}
        for(let l=j;l<=min(n-1,j+16);l+=step){
          const p=past[l];
          if(!p.good){connected=false;continue}
          if(l>j&&(!past[l-1].good||past[l-step].t-p.t>.12))connected=false;
          const dx=radius*((.30+.54*p.age)*sin(z+3.1*p.t+p.age*4)+.17*cos(z*2+p.age*13));
          const xx=p.cx+p.stitch*contacts[k]+(1-p.stitch)*dx;
          const yy=p.cy+p.age*radius*.32*cos(z+p.age*3);
          if(connected)c.lineTo(xx,yy);else c.moveTo(xx,yy);
          connected=true;
        }
        c.stroke();
      }
    }
  }
  const heights=[0,0];
  const paint=({kind,b,total,t,hands,history,reduced=false,glow=1,cursor=false,orb,flight})=>{
    approach=flight??(orb&&b<0?unit(1+b/4)**1.65:1);
    if(!approach)return;
    const time=reduced?0:t,beat=max(0,b);
    glow=unit(glow);
    const overlap=hands[0]&&hands[1]&&Math.abs(hands[0].x-hands[1].x)<radius*4;
    const sky=h*(land?.28:.295);
    // Transparent alpha strands avoid a screen-composite pass for each fibre.
    c.save();c.lineJoin='round';c.lineCap='round';c.globalCompositeOperation='source-over';
    for(let i=0;i<2;i++){
      const hand=hands[i],x=targetX(kind,i,beat,w,h);
      const y=heights[i]=cursor?h*.52:(hand?.y??h*.72);
      wake(history[i],t,cursor,glow,overlap,b<total&&hand?.good,x,y);
      rail(kind,beat,total,i,y,sky,hand,cursor,time,reduced,glow,overlap);
      if(b>=total)continue;
      if(flight!=null&&b<0)continue;
      if(orb && b<0){
        c.save();c.globalAlpha=unit(approach*6);
        orb(w*.5+(x-w*.5)*approach,h*.366+(y-h*.366)*approach,
          min(w,h)*.097*(.08+.92*approach),time,'violet');
        c.restore();continue;
      }
      const r=radius*(overlap?1.85:2.65);
      const g=c.createRadialGradient(x,y,0,x,y,r);
      const color=hand?(hand.good?'#7bffe9':'#ff995d'):'#bd81ff';
      g.addColorStop(0,color);g.addColorStop(.18,color+'b5');g.addColorStop(.48,color+'3e');g.addColorStop(1,color+'00');
      c.globalAlpha=(hand?.6:.3)*glow*ease((total-b)/.38);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
      if(hand?.good&&!overlap&&!reduced){
        c.fillStyle='#befff4';
        for(let j=0;j<(lite?7:15);j++){
          const f=(t*.97+j*.618+10)%1;
          const p=samples[0];p.a=.38*f;
          ahead(kind,beat,i,y,sky,cursor,p);
          c.globalAlpha=(1-f)*.94*glow;
          const size=1+.44*sin(j*3.1);
          c.fillRect(p.x+(j%2?1:-1)*radius*(.54+f*.86),p.y,size*1.6,size*1.6);
        }
      }
      if(cursor&&hand){
        c.globalAlpha=.94;c.beginPath();c.arc(hand.x,y,radius*.45,0,2*PI);
        c.strokeStyle=color;c.lineWidth=1.8;c.stroke();
      }
    }
    if(b<total&&kind==='magnet'&&hands.every(Boolean)){
      c.globalAlpha=.31*glow;c.strokeStyle='#e49bff';c.lineWidth=1;
      for(let j=0;j<4;j++){
        c.beginPath();c.moveTo(hands[0].x,heights[0]);
        c.quadraticCurveTo(w*.5,(heights[0]+heights[1])*.5+radius*sin(time*3+j*2),hands[1].x,heights[1]);
        c.stroke();
      }
    }
    c.restore();
  };

  // The same woven brush as the rails, oriented along the orb's flight.
  // Both halves share the strand origins at the actual contact.
  paint.strands=(pts,time,ink,scale,opacity,side=0,past=false)=>{
    const count=pts.length-1;
    if(count<1||scale<=0||opacity<=0)return;
    const start=pts[0],end=pts[count];
    c.save();
    for(let k=0;k<3;k++){
      const g=c.createLinearGradient(start.x,start.y,end.x,end.y);
      const tone=k===2?'#fff5ff':ink;
      g.addColorStop(0,k===2?'#ffffff':ink);
      g.addColorStop(.38,tone+'df');
      g.addColorStop(.78,tone+'84');
      g.addColorStop(1,tone+'00');
      pigments[k]=g;
    }
    for(let j=0;j<=count;j++){
      const p=samples[j],a=pts[max(0,j-1)],d=pts[min(count,j+1)],u=j/count;
      const dx=d.x-a.x,dy=d.y-a.y,len=hypot(dx,dy)||1;
      p.x=pts[j].x;p.y=pts[j].y;p.nx=-dy/len;p.ny=dx/len;
      p.phase=(past?-1:1)*u*7+time*2;
      p.stitch=1-ease(u/.22);
      p.span=radius*scale*(.78+.17*sin(p.phase*1.7-time))*(1-.82*u);
    }
    fibres(count,time,1,past,opacity,scale,side?0:1,side?1:0);
    c.restore();
  };
  return paint;
}
