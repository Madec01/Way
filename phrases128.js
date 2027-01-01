// Training only. Maps master seconds to fractional beats on the actual grid.
// Half pace consumes two real beats per gesture beat. Audio is never retimed.
import {targetX} from './rails128.js';
import {judge} from './figures128.js';
import {Relay} from './relay128.js';
export const rails={
 mirror:['Miroir','Rapproche et écarte les pouces',16],
 parallel:['Slalom','Glisse dans le même sens',16],
 dialog:['Dialogue','Alterne tous les deux temps',16],
 independent:['Indépendants','Un rythme par pouce',16],
 whole:['Les quatre rails','Enchaîne les quatre motifs sans relâcher',64],
 pulseflow:['Flow Pulse','Traverse les accents sans lâcher',16],
 vibrato:['Flow vibrato','Fais de petits allers-retours',12],
 magnet:['Flow magnétique','Rapproche puis écarte les pouces',12]
};
export const shapes={
 ribbon:['Ruban en S','Dessine un S en remontant',12],
 infinity:['Huit','Deux boucles opposées depuis le centre',12],
 orbit:['Orbite','Un tour depuis le bas, vers l’intérieur',8],
 spiral:['Spirale','Resserre les boucles',12],
 wave:['Flow Wave','Un pouce monte, l’autre descend',8],
 vertical:['Aller-retour vertical','Monte et redescends en rythme',8],
 slide:['Aller-retour vert','Vers le centre, puis reviens',8],
 link:['Points libres','Relie les points dans l’ordre',8]
};
export const phrases={...rails,...shapes,relay:['Relais','Gauche, centre, droite, puis retour',16]};
export function timeline(beats,half,total,firstBeat,startTime){
 const stride=half?2:1,base=firstBeat??(32+4*stride),start=startTime??beats[32];
 function at(b){
   const q=base+b*stride,j=Math.floor(q);
   return beats[j]-start+(q-j)*(beats[j+1]-beats[j]);
 }
 function beat(t){
   const time=start+t;
   let lo=0,hi=beats.length-1;
   while(hi-lo>1){const mid=(lo+hi)>>1;if(beats[mid]>time)hi=mid;else lo=mid;}
   return (lo+(time-beats[lo])/(beats[lo+1]-beats[lo])-base)/stride;
 }
 return {start,duration:at(total)+1.55,at,beat,total};
}
const trackSample=(list,x,y,t,good,max)=>{
 if(list.length>=max)list.shift();
 list.push({x,y,t,good});
};
export class Phrase{
 constructor(kind,grid,w,h,notify){
   this.kind=kind;this.grid=grid;this.w=w;this.h=h;
   this.notify=notify;this.hands=[null,null];this.history=[[],[]];
   this.samples=[[],[]];
   this.good=[0,0];this.next=0;this.block=0;this.frames=0;
   if(kind==='relay')this.relay=new Relay(w,h,notify);
 }
 resize(w,h){
   for(const p of [this.hands,...this.history,...this.samples])for(const q of p)if(q){
     q.x*=w/this.w;q.y*=h/this.h;
   }
   this.w=w;this.h=h;this.relay?.resize(w,h);
 }
 restartPhrase(offset){
   const b=this.relay?this.relay.next*2:this.block*4;
   this.relay?.suspend();
   this.hands.fill(null);
   for(const a of [...this.history,...this.samples])a.length=0;
   this.frames=0;this.good.fill(0);
   this.next=Math.ceil((this.grid.at(b)-this.grid.at(0))*90);
   return b>=this.grid.total?offset:Math.min(offset,this.grid.at(b-1));
 }
 input(type,id,x,y,t){
   const b=this.grid.beat(t);
   if(this.relay){
     if(type==='down'||type==='move')this.relay[type](id,x,y,t,b);
     else this.relay.up(id,t,b,type==='cancel');
     return;
   }
   this.tick(t);
   let i=this.hands.findIndex(p=>p?.id===id);
   if(type==='down'){
     if(i!==-1)return;
     i=+(x>=this.w/2);
     if(this.hands[i])return;
     this.hands[i]={id,x,y,good:false};
   }else if(i!==-1){
     const hand=this.hands[i];
     if(type==='move'){hand.x=x;hand.y=y}
     else this.hands[i]=null;
   }
 }
 tick(t){
   if(this.relay){this.relay.tick(t,this.grid.beat(t));return}
   // Integrate on a bounded fixed time grid, including stationary fingers.
   const {at,beat,total}=this.grid;
   const limit=Math.min(t,at(total));
   while(at(0)+this.next/90<=limit){
     const stamp=at(0)+this.next++/90;
     const b=beat(stamp);
     if(b>=(this.block+1)*4-1e-7)this.grade();
     if(this.block*4>=total)break;
     this.frames++;
     for(const i of [0,1]){
       const p=this.hands[i];
       if(!p)continue;
       if(rails[this.kind]){
         p.good=Math.abs(p.x-targetX(this.kind,i,b,this.w,this.h))<=Math.min(this.w*.09,Math.max(24,this.w*.064));
         if(p.good)this.good[i]++;
       }else{
         p.good=true;
         trackSample(this.samples[i],p.x,p.y,stamp,true,640);
       }
       if(this.next%2)trackSample(this.history[i],p.x,p.y,stamp,p.good,80);
     }
   }
   if(t>=at(total)&&this.block*4<total)this.grade();
   for(const a of this.history)while(a.length&&a[0].t<t-1.62)a.shift();
 }
 grade(){
   const {at}=this.grid;
   const start=at(this.block*4),end=at(this.block*4+4);
   for(const i of [0,1]){
     let ok=this.good[i]>=this.frames*.62,reason=ok?'Fluide':'Suis la courbe';
     if(shapes[this.kind]){
       const pts=this.samples[i];
       const continuous=pts.length>=this.frames*.58&&pts.every((p,j)=>!j||p.t-pts[j-1].t<.23);
       if(continuous)({ok,reason}=judge(this.kind,i,pts,this.w,this.h,end-start));
       else {ok=false;reason='Garde le contact'}
     }
     this.notify(i,ok,reason);
     this.good[i]=0;this.samples[i].length=0;
   }
   this.block++;this.frames=0;
 }
}
