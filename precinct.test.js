import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tableau,poseRig,loadSanctuary,sanctuaryMesh} from './sanctuary.js';
import {sequence,rests,arrangement,exposures} from './precinct.js';
import {flight,worlds} from './worlds.js';

const asset=name=>readFileSync('tracks/finalbattle/'+name);
const data=name=>JSON.parse(asset(name+'.json'));
const models=data('sanctuary'),score=data('sacred'),choir=data('choir');
const normal=data('normal.rift'),{fx}=normal;
const at=(t,steady=false,cues=fx)=>tableau(score,choir,t,cues,steady);
const location=(t,steady)=>steady?5.4*t:flight(t,[],fx,worlds.finalbattle).distance;
test('Precinct • every essential articulated assembly retains its bones in Low',()=>{
  for(const name of ['wheel','titan','orbits','throne','bird','door','keystone','colossus','bearer','relic','relief','pendulum','sibyl','ruin','choirLoft','suspension']){
    const m=models[name],low=models[name+'Low'];
    assert.equal(low.source,name);
    assert.ok(low.length<.6*m.length);
    const used=new Set();
    const bytes=asset('sanctuary.bin');
    for(let i=0;i<low.count;i++)used.add(bytes[low.start+12*i+10]);
    const rig=m.rigs;
    const pose=u=>poseRig(rig,Object.fromEntries(rig.map(({channel})=>[channel,u])));
    const a=pose(0);
    assert.ok([.2,.5,.75,1].some(u=>pose(u).some((v,i)=>used.has(Math.floor(i/12))&&Math.abs(v-a[i])>.001)),name);
  }
});
test('Precinct • independent choirs, silence, rosette, six flights and restoration',()=>{
  const peaks=[0,0];
  for(let i=0;i<6194;i++){
    const s=at(i/25);
    peaks[0]=Math.max(peaks[0],s.lead-s.chorus);
    peaks[1]=Math.max(peaks[1],s.chorus-s.lead);
    if(!s.synth && !at((i+1)/25).synth)assert.equal(at((i+1)/25).spin,s.spin);
  }
  assert.ok(peaks.every(v=>v>.05));
  for(const [i,t] of [115,121,147,166,196,232].entries())assert.equal(at(t).order,i);
  assert.ok(at(150).fracture>0);
  assert.equal(at(183.658).fracture,0);
  assert.notDeepEqual(poseRig(models.ruin.rigs,at(150)),poseRig(models.ruin.rigs,at(184)));
  for(const cues of [fx,data('voyage.rift').fx]){
    for(const steady of [false,true]){
      for(const {time:t} of cues.filter(c=>c.type==='drop')){
        assert.equal(at(t-.65,steady,cues).gate,0);
        const mid=at(t-.21,steady,cues).gate;
        assert.ok(mid>.49&&mid<.51);
        assert.ok(at(t-.001,steady,cues).gate<1);
        for(const offset of [0,.001])assert.equal(at(t+offset,steady,cues).gate,1);
      }
      for(const t of [134.659,134.66,134.661,136.26])assert.equal(at(t,steady,cues).passage,null);
    }
  }
});
test('Precinct • rooms follow master in both travel profiles, masks leave clean intervals',()=>{
  for(const steady of [false,true]){
    const all=sequence(fx,steady);
    let cursor=-1;
    for(const name of ['crypt','choirLoft','dome','suspension','ruin','court']){
      const k=all.findIndex(m=>m.name===name);
      assert.ok(k>cursor,name);
      cursor=k;
    }
    const seen=new Set();
    const stage=arrangement(()=>{},(_,name)=>seen.add(name.replace(/Low$/,'')),models);
    for(const [a,b] of rests)for(let t=a;t<b;t+=.28)stage(null,at(t,steady),t,location(t,steady),1,false,false);
    for(const m of all)if(m.face)assert.ok(!seen.has(m.name));
  }
});
test('Precinct • 14-instance boundaries, one reveal and distinct phases after direct seeks',async()=>{
  const keep=global.fetch;
  try{
    global.fetch=async path=>new Response(readFileSync(path));
    await loadSanctuary();
  }finally{global.fetch=keep}
  let units=0,arrays=0,peak=0,draws=[],blend=false;
  const gl=new Proxy({
    BLEND:1,createBuffer(){units++;return {}},createVertexArray(){arrays++;return {}},
    deleteBuffer(){units--},deleteVertexArray(){arrays--},
    enable(k){if(k===1)blend=true},disable(k){if(k===1)blend=false},
    drawElementsInstanced(_,count,type,offset,n){
      assert.ok(n>0&&n<=14);peak=Math.max(n,peak);
      draws.push(Object.keys(models).find(key=>models[key].length===count && models[key].start+12*models[key].count===offset)??count);
    }
  },{get:(o,k)=>o[k]??(()=>{})});
  const hall=sanctuaryMesh(gl);
  const once=(t,steady,low)=>{
    draws=[];
    hall.render({},at(t,steady),t,location(t,steady),1.78,low);
    assert.ok(!blend);
    return draws;
  };
  for(const steady of [false,true]){
    let seen=false;
    for(let i=0;i<=2477;i++){
      const t=i*.1,low=i%2===0;
      const count=once(t,steady,low).filter(v=>v===models[low?'titanLow':'titan'].length).length;
      assert.equal(count,Number(t>=223.808));
      if(count)seen=true;
      if(seen)assert.ok(count);
    }
    for(const t of [223.808,230,245,219,150,223.807,247.76]){
      const before=once(t,steady,false);
      once(52,!steady,true);
      assert.deepEqual(once(t,steady,false),before);
    }
  }
  assert.ok(peak>1);
  const arm=t=>poseRig(models.throne.rigs,at(t));
  assert.equal(at(229.4).arms,0);assert.equal(at(235.9).wings,0);
  assert.equal(at(247.76).coda,1);
  for(const [a,b] of [[227,229.4],[229.4,235.9],[235.9,241]])assert.notDeepEqual(arm(a),arm(b));
  hall.dispose();assert.equal(units+arrays,0);
});
test('Precinct • exposure is local and leaves score intact',()=>{
  const mask=exposures(),snapshot=JSON.stringify(normal);
  for(const t of [14.3,17,19,64,104,224]){
    const field=mask(normal.notes,t,390,844);
    assert.ok(field.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    if(t===17)assert.ok(Math.max(...field)>.4&&Math.min(...field)===0);
  }
  assert.equal(snapshot,JSON.stringify(normal));
  assert.ok(mask([],0,390,844).every(x=>!x));
});
test('Precinct • synthetic 14 and 15 copy runs flush without dropping instances',()=>{
  for(const count of [14,15,28,29]){
    const cues=[];
    const plan=sequence(cues,false);
    const sample=plan.find(m=>m.name==='crypt');
    plan.length=0;
    for(let i=0;i<count;i++)plan.push({...sample,z:i});
    const batches=[];
    let n=0;
    arrangement(()=>n++,()=>{batches.push(n);n=0},models)(null,{fx:cues,steady:false},0,0,1.8,false,false);
    assert.deepEqual(batches,count===14?[14]:count===15?[14,1]:count===28?[14,14]:[14,14,1]);
  }
});
test('Precinct • rosette returns, telescope, no halo before the fifth threshold',async()=>{
  const rig=models.wheel.rigs;
  const before=poseRig(rig,{bloom:0}),peak=poseRig(rig,{bloom:1});
  assert.notDeepEqual(before,peak);
  assert.deepEqual(before,poseRig(rig,{bloom:0}));
  for(const t of [214,220.48,223.18])assert.equal(at(t).reveal,0);
  assert.equal(at(227).reveal,1);
  assert.notDeepEqual(poseRig(models.orbits.rigs,at(241)),poseRig(models.orbits.rigs,at(247.76)));
  for(const t of [0,63.658,104.904,134.66,183.658,194.248,223.808,247.76]){
    for (const step of [-.001,0,.001]){
      const a=at(t+step);
      at(20,true);at(240);at(70);
      assert.deepEqual(a,at(t+step));
    }
  }
});
