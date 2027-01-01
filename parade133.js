import {Practice,drills,clamp} from './practice.js';
import {Phrase,phrases,rails,timeline} from './phrases128.js';
import {gesturePainter} from './gestures128.js';

// Attraction 2, master beat indices. Four continuous rails on the first drop,
// hand-off at the second, mirror trilogy for the last release.
const score = [
  [6,'echo'],[14,'violet',5],[24,'green',7],[36,'bounce'],[49,'orange',4],
  [58,'hold',4],[67,'slice'],[80,'chain'],[94,'ribbon',4],[102,'infinity',4],
  [110,'orbit',4],[121,'whole',64],[190,'blueRelay',7],[203,'pulseflow',12],
  [220,'relay',16],[241,'magnet',8],[254,'vibrato',8],[267,'spiral',4],
  [275,'wave',4],[283,'vertical',4],[291,'slide',4],[299,'link',4],
  [307,'chain'],[321,'violet',6,true],[332,'green',7,true],[344,'orange',7,true],
  [356,'echo']
];
const suite=['mirror','parallel','dialog','independent'];
export function paradeScore(beats) {
  return score.map(([beat,key,total,pair],index)=>{
    const start=beats[beat],preview=beats[beat-4],side=index%2?1:-1;
    if(phrases[key]){
      const grid=timeline(beats,false,total,beat,0);
      return {key,start,preview,grid,end:grid.at(total)};
    }
    const notes=[];
    function add(kind,s,step,length=0){
      const n={kind,side:s,time:beats[beat+step],end:beats[beat+step+length],approach:start-preview,key,pair};
      notes.push(n);
      return n;
    }
    if(['echo','slice','bounce','chain'].includes(key)){
      let prev;
      const echo=key==='echo';
      for(let j=0;j<(echo?3:5);j++){
        const cut=key==='slice'||(key==='chain'&&j%2);
        const n=add(cut?'cut':'tap',echo||!(j%2)?side:-side,echo?j:j*2);
        if(echo)n.echo=3-j;
        else {n.prev=prev;n.chain=5-j;prev=n}
      }
    }else{
      add(key==='blueRelay'?'green':key,side,0,total);
      if(pair)add(key,-side,0,total);
      if(key==='blueRelay')add('tap',-side,total).relay=true;
      if(key==='hold')for(const j of [1,2,3,4])add('tap',-side,j);
    }
    return {key,pair,notes,start,preview,end:Math.max(...notes.map(n=>n.end))};
  });
}
export const chapters = [
  ['echo','Billes, rebonds et Flow'],
  ['ribbon','Ruban, huit et orbite'],
  ['whole','Les quatre rails'],
  ['blueRelay','Relais, Pulse et vibrato'],
  ['spiral','Spirale et figures libres'],
  ['chainFinal','Chaîne et Flow miroir']
];
export function passage(beats,key) {
  const parts=paradeScore(beats);
  const index=chapters.findIndex(([id])=>id===key);
  if(index<0)return null;
  const first=id=>id==='chainFinal'?parts.findLastIndex(p=>p.key==='chain'):parts.findIndex(p=>p.key===id);
  const from=first(key),until=index+1<chapters.length?first(chapters[index+1][0]):parts.length;
  const start=parts[from].preview,end=parts[until-1].end+.65;
  return {start,end,until:end,from,stop:until,place:chapters[index][1]};
}
export class Parade {
  constructor(beats,w,h,notify,painter,excerpt){
    this.painter=painter;
    this.w=w;this.h=h;this.results=[];this.index=0;
    this.rollNotes=[];
    this.parts=paradeScore(beats).slice(excerpt?.from,excerpt?.stop);
    for(const p of this.parts){
      const mark=(kind,time,value,text,side)=>{
        const result={kind,time,value,side};
        this.results.push(result);
        notify(result,text);
      };
      if(p.grid){
        p.game=new Phrase(p.key,p.grid,w,h,(i,ok,reason)=>{
          const b=p.game.relay?p.game.relay.next*2:(p.game.block+1)*4;
          mark('flow',p.grid.at(b),+ok,reason,i?1:-1);
        });
      }else p.game=new Practice(p.notes,(n,text)=>{
        mark(n.end>n.time&&n.kind!=='hold'?'flow':n.kind,n.at,n.hit?(text==='Parfait'?1:.85):0,text,n.side);
      });
    }
  }
  get ribbons(){
    return this.parts.flatMap(p=>(p.notes??[])
      .filter(n=>n.kind==='green'||n.kind==='violet')
      .map(n=>({...n,kind:'flow'})));
  }
  get part(){return this.parts[this.index]}
  tick(t){
    while(this.index<this.parts.length-1 && t>=this.parts[this.index+1].preview){
      this.part.game.tick(t);
      this.index++;
    }
    this.part.game.tick(t);
  }
  input(type,id,x,y,t){
    this.tick(t);
    const {game,grid}=this.part;
    if(grid)game.input(type,id,x,y,t);
    else if(type==='down'){
      game.down(id,x,y,t,this.w,this.h);
      const n=game.active.get(id);
      if(n && (n.kind==='violet'||n.kind==='green')){
        this.rollNotes.push({kind:'flow',side:n.side,time:n.time,end:n.end,down:t,duet:n.pair?'twin':'single'});
      }
    }
    else if(type==='move')game.move(id,x,y,t);
    else game.up(id,t,type==='cancel');
  }
  pause(t){
    const {game,grid}=this.part;
    if(grid)return game.restartPhrase(t);
    this.rollNotes=this.rollNotes.filter(n=>n.end<=t);
    for(const n of game.active.values()){
      t=Math.min(t,n.time);
      n.id=null;n.spin=0;
    }
    game.active.clear();
    return t;
  }
  resize(w,h){
    this.w=w;this.h=h;
    for(const p of this.parts){
      if(p.grid)p.game.resize(w,h);
      else for(const n of p.game.active.values()){
        n.x0*=w/n.w;n.x*=w/n.w;n.y0*=h/n.h;n.y*=h/n.h;n.w=w;n.h=h;n.trail=[];
      }
    }
  }
  paint(ctx,w,h,t,still,lite){
    if(w!==this.w||h!==this.h)this.resize(w,h);
    if(this.ctx!==ctx||this.lite!==lite||this.width!==w||this.height!==h){
      this.ctx=ctx;this.lite=lite;this.width=w;this.height=h;
      this.balls=this.painter(ctx,w,h,lite);
      this.ink=gesturePainter(ctx,w,h,lite,this.balls.orb);
    }
    const p=this.parts.findLast(a=>a.preview<=t);
    if(!p||t>p.end+1.4)return;
    const b=p.grid?.beat(t);
    const key=p.key==='whole'?suite[Math.min(3,Math.max(0,Math.floor(b/16)))]:p.key;
    const [name,help]=phrases[key]??drills[key==='blueRelay'?'relay':key];
    ctx.save();
    ctx.globalCompositeOperation='source-over';
    const fade=clamp((t-p.preview)*5)*clamp((p.end+1.4-t)*2);
    ctx.globalAlpha=fade*(p.grid ? .46 : .26);
    ctx.fillStyle='#070324';ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=1;
    if(p.grid){
      if(b<=p.grid.total)this.ink(p.game,t,{lite,glow:1,reduced:still,cursor:false});
    }else this.balls(p.notes,t,0,0,0,0,still,'parade');
    ctx.restore();
    const countdown=p.grid&&b<0?'  ·  '+Math.ceil(-b):'';
    const label=name+(p.pair?' · Miroir':'')+countdown;
    const tip=p.pair?({green:'Les deux pouces vers le centre',violet:'Monte les deux pouces',orange:'Dessine avec les deux pouces'})[key]:help;
    const y=h*(w>h?.25:.215),size=Math.min(18,Math.max(13,w*.039));
    ctx.save();ctx.globalAlpha=fade;ctx.textAlign='center';
    ctx.shadowColor='#08041e';ctx.shadowBlur=6;
    ctx.fillStyle='#fff';ctx.font='bold '+size+'px Barlow,sans-serif';
    ctx.fillText(label.toUpperCase(),w/2,y,w*.9);
    ctx.font='600 '+Math.max(13,size*.88)+'px Barlow,sans-serif';
    ctx.fillText(tip,w/2,y+size*1.25,w*.92);
    for(const side of [-1,1]){
      const hit=this.results.findLast(n=>n.side===side&&n.time<=t&&t-n.time<.54);
      if(!hit)continue;
      ctx.fillStyle=hit.value?'#6cffe4':'#ff9678';
      const x=w*(side<0?.25:.75);
      ctx.globalAlpha=fade*(1-(t-hit.time)/.54);
      ctx.fillRect(x-w*.06,h*.89,w*.12,3);
      ctx.globalAlpha=fade;
    }
    ctx.fillStyle='#fff';
    if(p.grid && b>=0 && b<p.grid.total){
      const on=Math.floor(b)%4;
      for(let j=0;j<4;j++){
        ctx.fillStyle=on===j?'#fff':'#c3abfa88';
        ctx.fillRect(w/2+(j-2)*16,y+size*1.65,13,on===j?3:2);
      }
      if(p.key==='whole' && b<48 && b%16>=12){
        ctx.fillStyle='#ffdc8c';
        ctx.fillText('Puis · '+rails[suite[Math.floor(b/16)+1]][0],w/2,y+size*3);
      }
    }
    ctx.restore();
  }
}
