import {practiceGlass,practiceEnamel} from './tunnel.js';
import {clamp,path,pose,wake} from './practice.js';
import {railPainter,persistence} from './rails128.js';
import {geometry} from './orbs.js';
const tau=2*Math.PI;
const inks={tap:'#28cdff',cut:'#ff405b',green:'#26ee9b',orange:'#ff8628',violet:'#b372ff',hold:'#ffd356'};
export function painter(c,w,h,lite){
  const v=Math.min(w,h);
  const sky=c.createRadialGradient(w/2,h*.366,0,w/2,h*.366,Math.max(w,h)*.75);
  ['#7456ab','#271b55','#0c1130','#040816'].forEach((col,i)=>sky.addColorStop([0,.09,.43,1][i],col));
  function line(points,ink,size){
    c.beginPath();for(const p of points)c.lineTo(p.x,p.y);
    c.strokeStyle=ink;c.lineWidth=size;c.stroke();
  }
  function ring(x,y,r,ink,size=1,part=1){
    c.beginPath();c.arc(x,y,r,-tau/4,tau*(part-.25));
    c.strokeStyle=ink;c.lineWidth=size;c.stroke();
  }
  // Bake luminous cross sections once. The glow remains soft on low-end
  // devices without running a full-screen filter on every frame.
  const halos=new Map(),mist=new Map();
  function halo(x,y,r,ink,alpha){
    if(!halos.has(ink)){
      const a=document.createElement('canvas');a.width=a.height=128;
      const g=a.getContext('2d'),f=g.createRadialGradient(64,64,0,64,64,64);
      for(const [u,k] of [[0,'ff'],[.16,'bc'],[.37,'5e'],[.68,'14'],[1,'00']])f.addColorStop(u,ink+k);
      g.fillStyle=f;g.fillRect(0,0,128,128);halos.set(ink,a);
    }
    c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='screen';
    c.drawImage(halos.get(ink),x-r,y-r,2*r,2*r);c.restore();
  }
  let time=0;
  function ball(x,y,r,kind){
    const ink=inks[kind],glass=practiceGlass(kind);
    halo(x,y,r*2.35,ink,.98);
    c.save();c.translate(x,y);
    c.beginPath();
    if(kind==='cut'){
      for(const [u,v] of [[0,-1.16],[.83,-.44],[.83,.57],[0,1.08],[-.83,.57],[-.83,-.44]])c.lineTo(u*r,v*r);
      c.closePath();
    }else c.arc(0,0,r,0,tau);
    c.fillStyle='#050923';c.fill();
    c.strokeStyle=ink;c.lineWidth=r*.07;c.stroke();c.clip();
    if(glass){
      c.save();c.rotate(time*.54);
      c.drawImage(glass,-r,-r,r*2,r*2);c.restore();
    }
    c.globalCompositeOperation='screen';c.globalAlpha*=kind==='orange'||kind==='green'?.39:.76;
    practiceEnamel(c,kind,time,r);
    c.rotate(-time*.83);c.globalAlpha*=.48;
    if(glass)c.drawImage(glass,-r,-r,r*2,r*2);
    c.restore();
    c.save();c.translate(x,y+r*1.14);c.scale(1,.17);halo(0,0,r*1.55,ink,.8);c.restore();
  }
  function silk(pts,r,ink,live=false,phase=time*.84){
    if(pts.length<2||r<1)return;
    const N=pts.length-1,alpha=c.globalAlpha;
    c.save();c.globalCompositeOperation='screen';
    // A soft bundle of fine coloured fibres, blurred once per colour.
    if(!mist.has(ink)){
      const tile=document.createElement('canvas');tile.width=tile.height=96;
      const g=tile.getContext('2d');
      g.filter='blur(8px)';g.fillStyle=ink;
      g.beginPath();g.ellipse(48,48,21,11,0,0,tau);g.fill();
      g.filter='none';
      for(let j=0;j<20;j++){
        g.fillStyle=ink+'40';
        g.fillRect(33+Math.sin(j*17)*9,48+11*Math.sin(j*5),18,1);
      }
      mist.set(ink,tile);
    }
    for(let i=0;i<=N;i+=lite?2:1){
      const a=pts[i],f=i/N;
      const b=pts[Math.min(i+1,N)],span=r*(2.2-1.42*f);
      c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
      c.globalAlpha*=lite?.28:.14;
      c.drawImage(mist.get(ink),-span/2,-span/2,span,span);
      c.restore();
      halo(a.x,a.y,r*(1.12-.46*f),ink,(live?.21:.12)*(1-.65*f)*(lite?2:1));
    }
    // Tangent-aligned strands undulate at different phases. Highlights
    // travel towards the tip, leaving the colour of the body visible.
    const strands=lite?11:16;
    for(let j=0;j<strands;j++){
      const points=[];
      for(let i=0;i<=N;i++){
        const f=i/N,a=pts[i],b=pts[Math.min(i+1,N)],d=pts[Math.max(i-1,0)];
        const dx=b.x-d.x,dy=b.y-d.y,len=Math.hypot(dx,dy)||1;
        const width=r*(.58+.12*Math.sin(f*9+phase*6))*(1-f*.83);
        const offset=width*(.63*Math.sin(j*2.4+f*6+phase*5)+.32*Math.cos(f*13+j*.84+phase*9));
        points.push({x:a.x+dy/len*offset,y:a.y-dx/len*offset});
      }
      c.globalAlpha=alpha*(live?.5:.31);
      line(points,j%4?ink:'#fffaff',Math.max(.7,r*(j%3?.023:.072)));
      const cycle=phase+j*.381;
      const k=Math.floor(N*(1-(cycle-Math.floor(cycle)))),p=points[k];
      halo(p.x,p.y,r*.155,'#ffffff',.86);
    }
    const tip=pts[N];
    c.globalAlpha=alpha;halo(tip.x,tip.y,r*.44,ink,.88);halo(tip.x,tip.y,r*.18,'#ffffff',1);
    c.restore();
  }
  function tunnel(t,beat,roll,thrust,open){
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.save();c.translate(w*.5,h*.366);c.rotate(roll);
    const layers=lite?11:18;
    const phase=t*2.35+thrust;
    for(let i=0;i<layers;i++){
      const z=(i+phase-Math.floor(phase))/layers;
      const r=v*.042*Math.pow(51,z)*(1+open*.34);
      c.save();c.translate(Math.sin(t*.57+z*3)*r*.16,0);
      c.rotate(.28*Math.sin(z*5+t*.45));
      c.globalAlpha=Math.min(1,z*3)*(.64+.25*beat);
      for(let j=0;j<8;j++){
        c.rotate(tau/8);
        c.beginPath();c.moveTo(r,-.38*r);c.lineTo(r,.38*r);c.lineTo(r*1.17,.29*r);c.lineTo(r*1.17,-.29*r);
        c.fillStyle=j%2?'#151332':'#242149';c.fill();
        line([{x:r,y:-.39*r},{x:r,y:.39*r}],j%2?'#6a51a8':'#3e5e9d',1+r*.013);
        line([{x:r,y:-.25*r},{x:r,y:.12*r}],j%2?'#e495ff':'#55e4ff',.7+r*.004);
        line([{x:r,y:.39*r},{x:r*1.26,y:.49*r}],'#6173cb',.8);
      }
      c.restore();
    }
    c.restore();
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#030517ee');shade.addColorStop(.35,'#05052022');shade.addColorStop(1,'#020417ed');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
  }
  const brush=railPainter(c,w,h,lite),tracks=new WeakMap();
  function upstream(n,t,held){
    const pts=wake(n,w,h,t);
    if(!pts.length)return pts;
    // Keep the rear fibres in the depth of the tunnel while the near end
    // turns onto the gesture axis. Hand over to the normal duration guide.
    const blend=held?0:clamp((n.time-t)/.8);
    const depth=blend*blend*(3-2*blend);
    const start=pts[0];
    for(let i=1;i<pts.length;i++){
      const u=i/(pts.length-1),q=pts[i];
      const f=u*u*depth;
      const back=f?pose(n,w,h,t-u*n.approach):q;
      q.x+=(back.x-q.x)*f;
      q.y+=(back.y-q.y)*f;
      if(n.kind==='violet')q.y-=Math.min(h*.18,v*.33)*u*(1-f)*clamp((n.end-t)/(n.end-n.time))*clamp((start.y-h*.39)/(v*.55));
    }
    return pts;
  }
  function downstream(n,t,ink,still){
    const side=n.kind==='green'?n.side:0;
    let a=tracks.get(n);
    if(!a||a.source!==n.trail||t<a.last){
      if(n.done)return;
      a={source:n.trail,last:-Infinity,history:[],points:[]};
      tracks.set(n,a);
    }
    const hist=a.history;
    if(!n.done&&t-a.last>=1/26){
      hist.unshift({x:n.x,y:n.y,t});
      a.last=t;
    }
    while(hist.length&&(hist.length>42||t-hist.at(-1).t>=persistence))hist.pop();
    if(hist.length<2)return;
    const age=n.done?clamp((t-n.at)/persistence):0;
    const drift=(still?.11:.43)*v;
    // Keep old turns at their recorded coordinates as they drift downstream.
    // The thumb can change direction without dragging the entire tail along.
    const pts=a.points;
    pts.length=hist.length;
    for(let i=0;i<hist.length;i++){
      const q=hist[i],f=clamp((t-q.t)/persistence);
      const p=pts[i]??={};
      p.x=q.x+side*drift*f;
      p.y=q.y+(side?0:drift*f);
    }
    if(!n.done){pts[0].x=n.x;pts[0].y=n.y}
    brush.strands(pts,time,ink,.88*(1-age),.79*(1-age)**2,side,true);
  }
  const paint=(notes,t,beat,roll,thrust,open,still,overlay=false)=>{
    time=still?0:t;
    c.lineCap=c.lineJoin='round';
    if(!overlay)tunnel(still?0:t,beat,roll,thrust,open);
    if(!overlay)for(const side of [-1,1]){
      const {x,y,r}=geometry(w,h,side);
      const n=notes.find(n=>n.side===side&&!n.done);
      if(!n||n.id!=null||n.time-t>n.approach)continue;
      c.save();c.translate(x,y+r*.88);c.scale(1,.16);
      halo(0,0,r*1.9,inks[n.kind],.22+.56*clamp(1-(n.time-t)/.75));
      c.restore();
    }
    for(let i=notes.length-1;i>=0;i--){
      const n=notes[i],dt=n.time-t,ink=inks[n.kind];
      const flow=n.kind==='violet'||n.kind==='green'||n.kind==='orange';
      if(flow&&n.id!=null&&(!n.done||t<n.at+persistence))downstream(n,t,ink,still);
      if(overlay&&n.done)continue;
      if(n.done){
        const age=clamp((t-n.at)/.4);
        if(age<1){
          const p=n.id!=null&&n.end>n.time?{x:n.x,y:n.y,r:v*.128}:path(n,w,h,1);
          c.globalAlpha=1-age;
          if(n.hit&&n.kind==='cut'){
            for(const sign of [-1,1]){
              c.save();
              c.translate(p.x+sign*age*p.r*1.6,p.y-age*p.r*1.7);
              c.rotate(sign*age*.9);
              const radius=p.r*.76*(1-age*.66);
              c.beginPath();c.rect(sign<0?-radius*1.2:0,-radius*1.2,radius*1.2,radius*2.4);c.clip();
              ball(0,0,radius,'cut');
              c.restore();
            }
          }
          halo(p.x,p.y,p.r*(1.4+age),n.hit?ink:'#ff9385',.84);c.globalAlpha=1;
        }
        continue;
      }
      if(dt>n.approach)continue;
      if(n.prev&&t<n.prev.time)continue;

      const {x,y,r,p}=pose(n,w,h,t),u=clamp(-dt/(n.end-n.time||1));
      const size=r*.76;
      c.save();c.globalAlpha=n.prev?1:clamp(p*6)*(n.echo && dt>.48?.65:1);
      if(flow){
        const held=n.id!=null;
        const scale=Math.min(1.17,size/(v*.071))*(1-u)**.32;
        brush.strands(upstream(n,t,held),time,ink,scale,c.globalAlpha,n.kind==='green'?n.side:0);
        if(held){
          halo(n.x,n.y,size*1.35,ink,.74*(1-u)**.32);
          c.restore();continue;
        }
      }else if(n.end>n.time){
        const held=n.id!=null,pts=wake(n,w,h,t);
        // Keep the material moving towards the hand at a constant rate.
        const width=size*Math.sqrt(1-u);
        silk(pts,width,ink,held,(t-n.time)*.64);
        if(held){
          // Let light stream past the thumb. Its dimmer downstream wake
          // bends with recent input, even when the pointer is stationary.
          const out=[];
          const reach=v*.19*clamp((t-n.time)*4)*clamp((n.end-t)*3);
          for(let k=0;k<=16;k++){
            const f=k/16,lag=n.trail.findLast(q=>q.t<=t-f*.32)??n.trail[0];
            const sideways=n.kind==='green';
            const wave=Math.sin(f*5-t*6)*.06*reach*f;
            out.push({x:n.x+(lag.x-n.x)*f*.66+(sideways?n.side*reach*f:wave),
                      y:n.y+(lag.y-n.y)*f*.66+(sideways?wave:reach*f)});
          }
          if(reach>1){
            c.save();c.globalAlpha*=.46;
            silk(out,width*.75,ink,false,-t*.86);
            c.restore();
          }
          halo(n.x,n.y,width*1.7,ink,.88);
          c.restore();continue;
        }
      }
      if(n.prev){
        const trail=[];
        for(let k=0;k<12;k++)trail.push(pose(n,w,h,t-k*.016));
        silk(trail,size*.8,ink);
      }
      if(n.kind==='hold'){
        halo(x,y,size*1.74,ink,.64);
        ring(x,y,size*.8,ink,size*.25);
        c.save();c.translate(x,y);practiceEnamel(c,'hold',time,size);c.restore();
      }
      else ball(x,y,size,n.kind);
      c.restore();
    }
  };
  paint.orb=(x,y,r,t,kind="green")=>{time=t;ball(x,y,r,kind)};
  return paint;
}

// Lightweight view models keep the training paint code separate from Session's
// scoring fields (notably x/y, which are the initial contact in a ranked run).
export function silkLayer(notes){
  const entries=notes.filter(n=>n.sillage).map(n=>({n,view:{
    side:n.side,kind:n.sillage,time:n.time,end:n.end,approach:n.approach??1.65,trail:[]
  }}));
  let draw,width,height,quality,previous=-Infinity;
  const visible=[];
  return (ctx,w,h,t,still,lite)=>{
    if(!draw||w!==width||h!==height||lite!==quality||t<previous-.1){
      draw=painter(ctx,w,h,lite);width=w;height=h;quality=lite;
      for(const {view} of entries)view.trail=[];
    }
    previous=t;
    visible.length=0;
    for(const {n,view} of entries){
      if(n.time-t>view.approach)continue;
      if(n.done){
        if(!view.done){view.done=true;view.at=t}
        if(view.id==null||t>=view.at+persistence)continue;
      }else if(n.id!=null){
        view.id=n.id;
        view.x=n.px;view.y=n.py;
        const trail=view.trail;
        if(!trail.length||t-trail.at(-1).t>=1/60){
          trail.push({x:n.px,y:n.py,t});
          if(trail.length>32)trail.shift();
        }
      }
      visible.push(view);
    }
    if(!visible.length)return;
    ctx.save();
    // Give translucent fibres contrast against the pink choir walls.
    // Fade the shade in before contact and out with the trailing fibres.
    ctx.globalCompositeOperation='source-over';
    for(const n of visible){
      const p=n.id==null?pose(n,w,h,t):n;
      const r=Math.min(w,h)*.42;
      const shade=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
      shade.addColorStop(0,'#06021bc7');
      shade.addColorStop(.52,'#08042476');
      shade.addColorStop(1,'#08042400');
      ctx.globalAlpha=n.done?clamp(1-(t-n.at)/.68):clamp((t-n.time+n.approach)/.62);
      ctx.fillStyle=shade;
      ctx.fillRect(p.x-r,p.y-r,2*r,2*r);
    }
    ctx.globalAlpha=1;
    draw(visible,t,0,0,0,0,still,true);
    ctx.restore();
  };
}
