import test from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {handPose} from './hands90.js';
const root=new URL('tracks/attraction2/',import.meta.url);
const assets=JSON.parse(readFileSync(new URL('hands90.json',root)));
const mesh=readFileSync(new URL('hands90.bin',root));
// Inspect the quantised vertices supplied to rigMesh, in socket coordinates.
function contact(kind,phase,variant,lod){
  const {name,channels}=handPose(kind,phase,variant),m=assets[name+lod],rigs=assets[name].rigs;
  const pose=poseRig(rigs,channels);
  let pin=Infinity,behind=Infinity,tip=Infinity,min=Infinity,top=-Infinity,junction=Infinity,opposition=Infinity,n=0;
  let tips=[99,99,99,99];
  const halves=new Map();
  for(let i=0;i<m.count;i++){
    const p=m.start+i*12,k=mesh[p+10]*12,mat=mesh[p+9],ch=rigs[k/12].channel;
    if(mat!==7&&ch!=='press'&&ch!=='deflect')continue;
    const x=mesh.readInt16LE(p)/1000,y=mesh.readInt16LE(p+2)/1000,z=mesh.readInt16LE(p+4)/1000;
    const f=j=>pose[j]*x+pose[j+1]*y+pose[j+2]*z+pose[j+3];
    if(ch.startsWith('curl')){
      pin=Math.min(pin,Math.hypot(f(k),f(k+4),f(k+8)));
      behind=Math.min(behind,f(k+8));
      tip=Math.min(tip,Math.hypot(f(k)+channels.reach*.336,f(k+4)+channels.press*.196,f(k+8)));
      let finger=Number(ch.slice(-1));
      tips[finger]=Math.min(tips[finger],f(k+4));
      min=Math.min(min,f(k+4));
    }
    if(ch==='thumb')opposition=Math.min(opposition,f(k+8)-1.092);
    if(ch==='deflect'&&Math.abs(f(k+8))<.003){
      halves.set(k,Math.min(halves.get(k)??Infinity,Math.hypot(f(k)+channels.reach*.336,f(k+4),f(k+8))));
      n++;
      top=Math.max(top,f(k+4));
    }
    if(ch==='press'&&kind!=='string')top=Math.max(top,f(k+4));
  }
  if(halves.size===2)junction=Math.max(...halves.values());
  return {pin,behind,tip,tips,min,top,gap:min-top,junction,n,opposition};
}

// .002 units is smaller than one percent of a fingertip diameter (.27).
const tol=.002;
for(const lod of ['','Low']){
  test('Porcelaine '+(lod||'HD')+' • quatre attaques du clavier, sept attaches, membrane et corniches',()=>{
    for(const [kind,count] of [['key',4],['lock',7],['fist',1],['grip',4],['curtain',2]]){
      for(let variant=0;variant<count;variant++){
        const grip=kind==='grip'||kind==='curtain';
        const {name,channels}=handPose(kind,0,variant);
        assert.ok(assets[name].rigs.length<=36);
        assert.ok(assets[name].rigs.every(r=>r.frames.length===25||r.channel==='rest'&&r.frames.length===1));
        assert.deepEqual(handPose(kind,0,variant),{name,channels});
        if(kind==='lock')for(let k=0;k<7;k++){
          assert.equal(handPose('lock',.4,variant).channels['lock'+k],Number(k===variant));
        }
        let maxGap=0;
        for(const t of [-1,-.38,-.16,-.02,0,.02,.117,.18,.24,.31,.36,.43,.69,.83,1]){
          const c=contact(kind,t,variant,lod);
          assert.ok(c.gap>=-tol,kind+' '+t+' penetration '+c.gap);
          if(t<-.1||t>.6)assert.ok(c.gap>.02);
          if(!t&&grip){
            assert.ok(c.pin<tol&&Math.abs(c.opposition)<tol);
            assert.ok(c.tips.every(h=>Math.abs(h-c.top)<tol));
          }
          if(grip)assert.ok(c.behind>=-tol);
          if(t===0||(!grip&&t>0&&t<=(kind==='fist'||variant===3&&kind==='key'?.25:.36))){
            assert.ok(Math.abs(c.gap)<tol&&c.tip<tol);
            if(kind==='key'&&variant===1)assert.ok(Math.abs(c.tips[1]-c.top)<tol);
            if(kind==='fist')assert.ok(c.tips.every(h=>Math.abs(h-c.top)<tol));
            maxGap=Math.max(maxGap,c.tip);
          }
        }
        // Projection bound for a socket at ±3 units from the optical axis,
        // positive depth >= 3, 1.55 focal factor, 2.12 horizontal gain, maximum hand scale .74.
        for(const height of [320,568,390,844]){
          const screenError=.5*height*1.55*2.12*.74*maxGap*2/(3-.74*maxGap);
          assert.ok(screenError<.125);
        }
      }
    }
  });
  test('Porcelaine '+(lod||'HD')+' • les deux demi-cordes et la pulpe suivent le même point',()=>{
    for(let i=0;i<=48;i++){
      const c=contact('string',-.43*(1-i/48),0,lod);
      assert.ok(c.n>=2&&c.junction<tol&&c.tip<tol&&Math.abs(c.gap)<tol);
    }
    assert.ok(contact('string',-.7,0,lod).gap>.1);
    assert.ok(contact('string',.12,0,lod).gap>.1);
    assert.equal(handPose('string',1).channels.deflect,.5);
  });
}
