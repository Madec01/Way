import {flight,worlds} from '../../../worlds.js'
import {Euphoria} from '../../../performance.js'
import {eachSinger} from '../../../solar.js'
import {sequence} from '../../../precinct.js'
import level from '../../../tracks/finalbattle/voyage.rift.json' with {type:'json'}
import archive from '../../../tracks/finalbattle/voices.json' with {type:'json'}
const {fx}=level, power=new Euphoria(level)
for(const n of archive.charts.rift.notes) power.score(n.time,1)
console.log('profil,t,z,extra,solMin,solMax,gauche,droite,rangs,citadelles')
for(const profile of ['soft','euphoria','stable']){
 const steady=profile==='stable',sites=sequence(fx,steady,true).filter(o=>o.name==='citadel')
 for(const t of [...new Set([183.658,194.248,223.807,223.808,247.759,247.76,...Array.from({length:641},(_,i)=>183.7+i*.1)])].sort((a,b)=>a-b)){
 const extra=profile==='euphoria'?power.state(t).extra:0
 const z=steady?5.4*t:flight(t,[],fx,worlds.finalbattle).distance+extra
 const slab=22*Math.floor(z/22),row=new Set(),counts=[0,0]
 eachSinger({fx,steady,reveal:1},t,z,568/320,(m,d,f)=>{if(m.role!=='dais'&&d>0&&f>.01){counts[+(m.mirror>0)]++;row.add(m.row)}})
 const n=sites.filter(o=>o.z>z&&o.z<z+108).length
 if(!n||!counts[0]||!counts[1])throw Error(t)
 console.log([profile,t.toFixed(3),z.toFixed(3),extra.toFixed(3),slab-33,slab+121,...counts,row.size,n].join(','))
 }
}
