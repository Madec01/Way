import {scene,frame,notesAt} from './pass.mjs';
import {writeFileSync} from 'node:fs';
const draw=await scene();
const cues=[[.3646,'machine'],[4.4685,'pince'],[8,'cadran'],[16.91,'pavillon'],[22.47,'drum plate'],[24.6,'plate passerelle'],[35.383,'rotundaKeys'],[42.7653,'rotundaKeys'],[58.94,'porter runner sentinel'],[70.94,'porter runner sentinel'],[72.08,'diapason tambours'],[74.39,'diapason tambours'],[80,'soufflerie'],[96.3066,'rue rotor'],[109.1981,'pavillon'],[118.4579,'rotor cantor'],[122.15,'quarter cantor'],[125.86,'portBass cantor'],[129.53,'portReed cantor'],[131.6,'cantor quarter'],[144,'cadran']];
const rows=['time,width,height,mode,LOD,mesh,projected,visible,underNormalHead,underRiftHead'];
for(const [w,h,steady,low] of [[568,320,false,false],[320,568,false,false],[390,844,true,true]]){
 for(const [t,names] of cues){
   const f=frame(t,w,h,steady),list=names.split(' '),marks=notesAt(t,w,h);
   draw(t,w,h,steady,(m,...args)=>{
     const idx=list.indexOf(m.name.replace(/Low$/,''));
     f.draw(m,...args,()=>idx<0?0:1<<idx);
   },low);
   list.forEach((name,i)=>{
     const {frame,seen,normal,rift}=f.metrics(1<<i,marks);
     rows.push([t,w,h,steady?'stable':'soft',low?'compact':'auto',name,frame,seen,normal,rift].join(','));
   });
 }
}
writeFileSync('docs/fractures93/visibility.csv',rows.join('\n')+'\n');
