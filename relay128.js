// Atelier only. b is the fractional beat, t is absolute song time after input
// calibration. One uninterrupted cosine covers both halves of a hand-off.
const amplitude=(w,h)=>Math.min(.267*w, .43*Math.min(w,h));
const middle=(i,w)=>w/2+(i?1:-1)*Math.min(22,w*.057);
const centerX=(b,w,h)=>w/2-amplitude(w,h)*Math.cos(.5*Math.PI*b);
export function ideal(i,b,w,h){
  const x=centerX(b,w,h);
  return i ? Math.max(middle(i,w),x) : Math.min(middle(i,w),x);
}
const clamp=v=>Math.min(1,Math.max(0,v));
const beats=16;
const grace=.205;
export class Relay {
  constructor(w,h,notify){
    this.notify=notify;
    this.hands=[null,null];
    this.release=[null,null];
    this.steps=Array.from({length:beats/2},()=>({}));
    this.next=0;
    this.resize(w,h);
  }
  resize(w,h){
    this.w=w;this.h=h;
    // Keep progress relative to each half of the passage after a rotation.
    this.span=amplitude(w,h)-Math.min(22,w*.057);
    this.tol=Math.min(this.span*.39,Math.max(23,Math.min(w*.081,50)));
  }
  suspend(){
    this.release.fill(null);
    this.hands.fill(null);
    for(let k=this.next;k<this.steps.length;k++)this.steps[k]={};
  }
  down(id,x,y,t,b){
    const i=Number(x>=this.w/2);
    if(this.hands[i]||this.hands[1-i]?.id===id)return;
    const hand={id,i,down:b};
    this.hands[i]=hand;
    this.move(id,x,y,t,b);
  }
  move(id,x,y,t,b){
    const hand=this.hands.find(p=>p?.id===id);
    if(!hand)return;
    hand.y=clamp(y/this.h);
    const outer=ideal(hand.i,2*hand.i,this.w,this.h);
    const pos=(hand.i?-1:1)*(x-outer)/this.span;
    if(hand.pos===undefined||Math.abs(pos-hand.mark)>.025){
      hand.mark=pos;
      hand.lastMove=b;
    }
    hand.pos=pos;
    this.sample(hand,t,b);
  }
  sample(hand,t,b){
    const {pos,i}=hand,delta=this.tol/this.span;
    // At an outer turn one stroke can complete the previous transfer
    // and launch the next one without lifting or waiting.
    const k=Math.round(b/2);
    if(i===k%2&&Math.abs(b-2*k)<=.4&&Math.abs(pos)<=delta){
      const prev=this.steps[k-1],next=this.steps[k];
      if(next&&k>=this.next&&next.start?.hand!==hand)
        next.start={hand,pos,b};
      const incoming=prev?.receive;
      if(incoming?.hand===hand&&b-incoming.b>=.28&&incoming.pos-pos>=.50&&hand.lastMove>=2*k-.54)
        prev.arrived=true;
    }
    const j=Math.floor(b/2),step=this.steps[j];
    if(!step||j<this.next||Math.abs(pos-1)>delta)return;
    const offset=b-(2*j+1);
    if(Math.abs(offset)>.36)return;
    if(i===j%2){
      const start=step.start;
      if(start?.hand!==hand||pos-start.pos<.5||b-start.b<.28||hand.lastMove<2*j+.52)return;
      // Retain the last valid position up to the accent if held there.
      if(!step.pass||Math.abs(offset)<step.pass.error)
        step.pass={hand,t,error:Math.abs(offset)};
    }else if(!step.receive&&hand.down>=2*j+1-.36){
      step.receive={hand,pos,t,b};
    }
  }
  up(id,t,b,cancel=false){
    const p=this.hands.find(hand=>hand?.id===id);
    if(!p)return;
    if(cancel)p.cancelled=true;
    else this.sample(p,t,b);
    this.release[p.i]={b,y:p.y};
    this.hands[p.i]=null;
  }
  tick(t,b){
    for(const hand of this.hands)if(hand)this.sample(hand,t,b);
    while(this.next<this.steps.length&&b>=2*(this.next+1)){
      const j=this.next++,s=this.steps[j],a=s.pass,r=s.receive;
      const error=!s.start?'Pars du bord':
        !a||a.hand.cancelled?'Glisse jusqu’au centre':
        !r||r.hand.cancelled||a.hand.id===r.hand.id?'Change de pouce':
        Math.abs(a.t-r.t)>grace+1e-6?'Rapproche les contacts':
        !s.arrived?'Continue vers le bord':'';
      this.notify(1-j%2,!error,error||'Relais réussi');
    }
  }

  draw(c,t,b,{lite=false,reduced=false,glow=1,orb}={}){
    const {w,h,hands}=this;
    const beat=Math.min(beats,Math.max(0,b));
    const r=Math.max(13,Math.min(31,w*.059,h*.049));
    const left=centerX(0,w,h),right=w-left,x=centerX(beat,w,h);
    const dir=beat<beats&&Math.floor(beat/2)%2===0?1:-1;
    const passage=1-Math.abs(beat%2-1);
    // Interpolate heights only through the middle. Both contacts keep their
    // own heights, so no finger has to move vertically to finish a transfer.
    const height=i=>{
      const last=this.release[i],hand=hands[i];
      if(hand)return h*hand.y;
      return h*(last ? .70+(last.y-.70)*clamp(1-(beat-last.b)*2):.70);
    };
    const y0=height(0),y1=height(1);
    const row=px=>y0+(y1-y0)*clamp((px-middle(0,w))/(middle(1,w)-middle(0,w)));
    const y=row(x),alpha=.32+.68*glow;
    const header=h*(h<425?.45:.435);
    const line=(from,to,py,color,weight)=>{
      c.strokeStyle=color;c.lineWidth=weight;c.beginPath();c.moveTo(from,py);c.lineTo(to,py);c.stroke();
    };
    c.save();
    c.lineCap=c.lineJoin='round';
    c.textAlign='center';c.textBaseline='middle';
    // The three cues are above the playing area, visible behind real thumbs.
    for(let i=0;i<3;i++){
      const cx=left+(right-left)*i/2;
      const label=i===1?'Passe':(i===0)===(dir>0)?(beat<2?'Appuie':'Repars'):'Arrive';
      const lit=clamp(1-Math.abs(x-cx)/((right-left)*.46));
      c.fillStyle=lit>.4?'#ecfffd':i===1?'#d8bfff':'#9ae6d9';
      c.font='700 '+Math.round(r*.78+6)+'px Barlow,sans-serif';
      c.fillText(String(dir>0?i+1:3-i),cx,header);
      if(h>=460){
        c.font='600 '+Math.min(17,Math.round(r*.45+5))+'px Barlow,sans-serif';
        c.fillText(label,cx,header-r*1.23);
      }
      if(i<2){
        const mid=cx+(right-left)*.25;
        line(cx+r,2*mid-cx-r,header,'#cab0ff8c',1.25);
        const step=reduced?.5:beat%1;
        const spark=mid+dir*(step-.5)*((right-left)*.5-r*2);
        line(spark-r*.2,spark+r*.2,header,'#f1e4ff',2.4);
      }
    }
    c.globalCompositeOperation='screen';
    for(let i=0;i<2;i++){
      const end=i?right:left,slot=middle(i,w),cy=i?y1:y0;
      const gradient=c.createLinearGradient(end,0,slot,0);
      gradient.addColorStop(0,'#52d7ae5e');gradient.addColorStop(1,'#c9adffb0');
      line(end,slot,cy,gradient,2.4);
      // Separate landing pads, never a timer or a new type of orb.
      const good=hands[i]&&Math.abs(hands[i].pos*this.span-Math.abs(ideal(i,beat,w,h)-end))<=this.tol;
      for(const px of [end,slot]){
        const power=px===slot?passage:clamp(1-Math.abs(end-x)/(r*3));
        const col=good?'#84ffe4':px===slot?'#cf98ff':'#54ffca';
        c.globalAlpha=alpha*(.54+.46*power);
        c.strokeStyle=col;c.lineWidth=1.5;
        c.beginPath();c.ellipse(px,cy,r*.78,r*.27,0,0,Math.PI*2);c.stroke();
        if(!lite||power>.4){
          const g=c.createRadialGradient(px,cy,0,px,cy,r*1.85);
          g.addColorStop(0,col+'93');g.addColorStop(1,col+'00');
          c.fillStyle=g;c.fillRect(px-2*r,cy-2*r,r*4,r*4);
        }
      }
    }
    if(!reduced&&beat>0){
      const count=lite?5:12,n=lite?16:28;
      for(let k=0;k<count;k++){
        c.beginPath();
        for(let j=0;j<=n;j++){
          const f=j/n,u=Math.max(0,beat-f*.88),px=centerX(u,w,h);
          const wave=Math.sin(k*2.39+u*6+beat*1.5)+.52*Math.cos(11*u+k);
          c.lineTo(px,row(px)+r*.36*(1-.59*f)*wave);
        }
        c.globalAlpha=alpha*(k%4?.32:.09);
        c.lineWidth=k%4?1:r*.36;
        c.strokeStyle=k%3?'#3effc9':'#ede8ff';c.stroke();
      }
    }
    c.restore();
    orb?.(x,y,r,reduced?0:t,'green');
  }
}
