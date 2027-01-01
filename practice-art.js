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
  function arrow(x,y,r,a){
    c.save();c.translate(x,y);c.rotate(a);
    const pts=[{x:-r*.42,y:-r*.44},{x:r*.13,y:0},{x:-r*.42,y:r*.44}];
    line(pts,'#1c153d',r*.28);line(pts,'white',r*.13);c.restore();
  }
  function ball(x,y,r,kind){
    const ink=inks[kind],g=c.createRadialGradient(x-.26*r,y-.38*r,0,x,y,r);
    for(const [u,col] of [[0,'white'],[.18,ink],[.68,'#13122d'],[.88,ink],[1,'#ffffff']])g.addColorStop(u,col);
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=g;
    if(!lite){c.shadowColor=ink;c.shadowBlur=r*.48}
    c.fill();c.shadowBlur=0;ring(x,y,r*1.08,ink,1.3);
    if(kind==='cut'||kind==='violet')arrow(x,y,r,-tau/4);
    if(kind==='orange')for(let j=0;j<3;j++){
      c.save();c.translate(x,y);c.rotate(j*tau/3);ring(0,-r*.25,r*.35,'white',r*.083,.52);c.restore();
    }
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
        const tip=pts.at(-1);
        line(pts,ink+'39',size*.95);line(pts,ink+'ad',size*.48);line(pts,'#ffffffc0',size*.066);
        if(slide||vertical)arrow(tip.x,tip.y,Math.max(14,size*.64),vertical?-tau/4:n.side<0?0:Math.PI);
        if(n.id!=null){
          const b=path(n,w,h,u);
          if(free&&n.trail.length>1){
            line(n.trail,ink+'66',v*.033);line(n.trail,'#ffe8cc',v*.007);
          }else if(!free){
            line([a,b],ink,v*.038);line([a,b],'white',v*.008);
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
        line(trail,ink+'6a',size*.48);line(trail,'#ffffffcc',size*.084);
      }
      if(n.kind==='hold')ring(x,y,size*.8,ink,size*.32);
      else ball(x,y,size,n.kind);
      if(n.kind==='green')arrow(x,y,size,n.side<0?0:Math.PI);
      if(n.chain>1){
        const dir=-n.side;
        for(let j=0;j<2;j++)arrow(x+dir*size*(1.15+j*.4),y-size*.87,size*.56,dir>0?-.64:Math.PI+.64);
      }
      c.restore();
    }
  };
}
