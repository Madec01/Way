import {readFileSync as file} from 'node:fs';
import {Session,target} from '../../../orbs.js';
import {instrumentalArrangement} from '../../../boss1.js';
import {ribbonAngle} from '../../../barrel.js';
import {fitThumbs} from '../../../boss-pulse.js';
import assert from 'node:assert/strict';
console.log('track,mode,arrangement,hand,time,end,side,turns');
for(const id of ['boss1','attraction2']){
 const read=k=>JSON.parse(file('tracks/'+id+'/'+k+'.json'));
 const source=read('voyage.rift'),book=read('voices');
 for(const mode of ['accessible','normal','expert','rift','voyage']){
   const l=instrumentalArrangement(source,book,mode);
   for(const solo of [true,false])for(const hand of [0,'quad']){
     const session=new Session(solo?l.soloNotes:l.notes,()=>{},mode,solo,null,hand);
     fitThumbs(session.notes,.87);
     const width=568,height=320;
     for(const [index,n] of session.notes.entries()){
       if(n.kind!=='flow'||n.end-n.time<2.55)continue;
       session.tick(n.time);
       const {x,y,r}=target(width,height,n,n.time);
       assert.equal(session.press(n.side,n.time,index,x,y,r,{width,height}),n);
       const half=n.time+(n.end-n.time)*.5;
       const theta=ribbonAngle(session.notes,half);
       assert.ok(Math.abs(Math.abs(theta)-Math.PI)<.001,id+' '+mode+' '+n.time+' '+theta);
       console.log([id,mode,solo?'solo':'duo',hand,n.time,n.end,n.side,Math.round(theta/Math.PI)].join(','));
     }
   }
 }
}
