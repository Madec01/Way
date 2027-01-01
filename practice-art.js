import {practiceGlass,practiceEnamel} from './tunnel.js';
import {clamp,path,pose} from './practice.js';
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
  function silk(pts,r,ink,live=false){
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
        const width=r*(.58+.12*Math.sin(f*9-time*3))*(1-f*.83);
        const offset=width*(.63*Math.sin(j*2.4+f*6-time*2)+.32*Math.cos(f*13+j*.84-time*4));
        points.push({x:a.x+dy/len*offset,y:a.y-dx/len*offset});
      }
      c.globalAlpha=alpha*(live?.5:.31);
      line(points,j%4?ink:'#fffaff',Math.max(.7,r*(j%3?.023:.072)));
      const k=Math.floor(N*((time*.84+j*.381+10)%1)),p=points[k];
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
  return (notes,t,beat,roll,thrust,open,still)=>{
    time=still?0:t;
    c.lineCap=c.lineJoin='round';
    tunnel(still?0:t,beat,roll,thrust,open);
    for(const side of [-1,1]){
      const {x,y,r}=geometry(w,h,side);
      ring(x,y,r*.84,'#adddff69',1.4);
      const n=notes.find(n=>n.side===side&&!n.done);
      if(n&&n.time-t<.85&&n.id==null)
        ring(x,y,r*(.86+.74*clamp((n.time-t)/.85)),inks[n.kind],2.5);
    }
    for(let i=notes.length-1;i>=0;i--){
      const n=notes[i],dt=n.time-t,ink=inks[n.kind];
      if(n.done){
        const age=clamp((t-n.at)/.4);
        if(age<1){
          const p=path(n,w,h,1);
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
          ring(p.x,p.y,p.r*(.75+age),n.hit?ink:'#ff9385',4*(1-age));c.globalAlpha=1;
        }
        continue;
      }
      if(dt>n.approach)continue;
      if(n.prev&&t<n.prev.time)continue;

      const {x,y,r,p}=pose(n,w,h,t),u=clamp(-dt/(n.end-n.time||1));
      const size=r*.76;
      c.save();c.globalAlpha=n.prev?1:clamp(p*6)*(n.echo && dt>.48?.65:1);
      if(n.end>n.time){
        const a=path(n,w,h,0),b=path(n,w,h,1);
        const vertical=n.kind==='violet',slide=n.kind==='green',free=n.kind==='orange';
        const pts=[];
        for(let j=0;j<=32;j++){
          const f=j/32;
          const extent=slide||vertical?1:.75+.25*clamp((n.end-n.time)/2.4);
          const wave=free?Math.sin(f*12+t*3)*v*.054:Math.sin(f*6)*v*.007;
          pts.push({x:x+(slide?(b.x-a.x)*extent*f:wave*f)*p,
            y:y+(slide?wave*f:-v*.31*extent*f)*p});
        }
        silk(pts,size,ink);
        if(n.id!=null){

          if(free&&n.trail.length>1){
            silk([...n.trail].reverse(),size*.75,ink,true);
          }else if(!free&&n.kind!=='hold'){
            silk(pts.slice(0,1+Math.round(u*32)),size*.82,ink,true);
          }
          // Keep the remaining duration above the contact.
          const top=a.y-v*.19;
          ring(a.x,top,v*.046,'#191030',6);
          ring(a.x,top,v*.046,ink,4,1-u);
          c.restore();continue;
        }
      }
      if(n.prev){
        const trail=[];
        for(let k=0;k<12;k++)trail.push(pose(n,w,h,t-k*.009));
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
}
