import {createHash} from 'node:crypto';
import {readFileSync as read, writeFileSync,createWriteStream} from 'node:fs';
import {gzipSync} from 'node:zlib';
const load=f=>import(process.cwd()+'/'+f+'.js');
const {instrumentalArrangement}=await load('boss1'), {Session,target}=await load('orbs'), {cardinalFlows}=await load('final-flows'),{markResonance,Euphoria}=await load('performance'),{finales}=await load('formats');
const out=process.argv[2],hash=createHash('sha256');
let count=0;
const stream=createWriteStream(out+'.gz'),{createGzip}=await import('node:zlib'),zip=createGzip({level:2});zip.pipe(stream);
for(const id of ['boss1','attraction2','finalbattle','myboy','roboticdancebattle']){
 const get=f=>JSON.parse(read('tracks/'+id+'/'+f+'.json')),world=get('voyage.rift'),book=get('voices');
 for(const mode of ['accessible','normal','expert','rift','voyage']){
 const level=instrumentalArrangement(world,book,mode);
 for(const hand of [0,'quad',-1,1])for(const solo of Number(hand)?[true]:[false,true])for(const short of [false,true]){
 const s=new Session(solo?level.soloNotes:level.notes,undefined,level.difficulty,solo,new Euphoria(level,()=>0),hand);
 cardinalFlows(s.notes,.87);markResonance(s.notes,level.fx);
 if(short){s.notes=s.notes.filter(n=>n.time>=finales[id].first&&n.time<level.audio.duration);s.checkRelays()}
 const movements=s.notes.map(n=>({...n,link:n.link?.time,contact:target(390,844,n,n.time)}));
 for(const n of s.notes){
  const at=t=>target(390,844,n,t),p=at(n.time);
  s.press(n.side,n.time,n.side,p.x,p.y,p.r,{width:390,height:844});
  if(n.kind==='cut'){const {directionAngle}=await load('orbs'),a=directionAngle(n.direction);s.move(n.side,n.time+.02,p.x+55*Math.cos(a),p.y+55*Math.sin(a))}
  for(let t=n.time+.04;t<n.end;t+=.04){const q=at(t);s.move(n.side,t,q.x,q.y)}
  s.release(n.side,n.end);
 }
 const row=JSON.stringify({id,mode,hand,solo,short,movements,points:s.points,credit:s.credit,combo:s.best})+'\n';
 hash.update(row);zip.write(row);count++;
 }}
}
zip.end();writeFileSync(out+'.sha256',hash.digest('hex')+'  '+count+' sessions\n');
