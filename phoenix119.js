import * as T from './three.js';
// Guitar accents selected from score100 + the authored contact at 162.14.
// One stroke per impulse; no free-running clock or pose history after a seek.
const strokes=[
 [162.14,1],[163.315,.83],[164.663,1],[166.012,.73],[170.054,.94],
 [172.413,.51],[174.267,.64],[176.96,.89],[178.142,.69],[179.491,.78],
 [181.512,.47],[183.7,.98],[184.882,.74],[186.397,1],[188.59,.68]
];
const wheel=[77.356,78.2,79.382,80.392,81.403];
function orbit(t){
 let i=0;
 while(i<wheel.length-2&&t>=wheel[i+1])i++;
 return .5+(t-wheel[i])/(wheel[i+1]-wheel[i]);
}
const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
const bell=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t));

export function unpackPhoenix(bytes){
  const view=new DataView(bytes);
  const length=view.getUint32(0,true);
  const manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,length)));
  let offset=4+length;
  const assets={};
  for(const entry of manifest){
    const count=entry.points;
    const pos=new Float32Array(3*count), rgb=new Float32Array(3*count), heat=new Uint8Array(count);
    const joints=new Uint8Array(count*4),weights=new Uint8Array(count*4);
    const col=new T.Color();
    for(let i=0;i<count;i++,offset+=entry.stride||17){
      for(let j=0;j<3;j++)pos[3*i+j]=view.getFloat32(offset+4*j,true);
      col.setHex((view.getUint32(offset+12,false)>>>8)).toArray(rgb,i*3);
      heat[i]=view.getUint8(offset+15);
      joints[4*i]=view.getUint8(offset+16); weights[4*i]=255;
      if(entry.stride===19){
        joints[4*i+1]=view.getUint8(offset+17);
        const w=view.getUint8(offset+18);
        weights[4*i]=255-w;
        weights[4*i+1]=w;
      }
    }
    const idx=new Uint16Array(entry.faces*3);
    for(let i=0;i<idx.length;i++,offset+=2)idx[i]=view.getUint16(offset,true);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.setAttribute('heat',new T.BufferAttribute(heat,1,true));
    g.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
    g.setIndex(new T.BufferAttribute(idx,1));
    g.computeVertexNormals();
    assets[entry.name]={...entry,g};
  }
  if(offset!==bytes.byteLength)throw Error('My Boy • Phoenix payload');
  return assets;
}
export async function createPhoenix(lite){
  const url=new URL('./tracks/myboy/phoenix123'+(lite?'-lite':'')+'.bin',import.meta.url);
  const response=await fetch(url);
  if(!response.ok) throw Error('Phoenix • '+response.status);
  return phoenixRig(unpackPhoenix(await response.arrayBuffer()));
}
export function phoenixRig(assets){
  const disposables=new Set(Object.values(assets).map(a=>a.g));
  const birth={value:1},glow={value:1},fire={value:1},wave={value:1};
  function forged(isPlayer){
    const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:22,specular:0x684039});
    m.onBeforeCompile=shader=>{
      shader.uniforms.birth=isPlayer?birth:glow;
      shader.uniforms.lightDepth=fire;
      shader.uniforms.wave=wave;
      shader.vertexShader='attribute float heat; varying float spark; varying float flight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n spark=heat; flight=abs(position.x);');
      shader.fragmentShader='uniform float birth; uniform float lightDepth; uniform float wave; varying float spark; varying float flight;\n'+shader.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\n float ignition=birth<0. ? .08+smoothstep(flight-1.6,flight+1.6,wave) : birth; diffuseColor.rgb*=.09+.91*ignition;')
       .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
       totalEmissiveRadiance+=lightDepth*(diffuseColor.rgb*(spark*1.6+.16)+vec3(.31,.09,.04)*rim*ignition);
       if(birth<0.)totalEmissiveRadiance+=lightDepth*vec3(1.,.51,.092)*(spark+.24)*exp(-2.*abs(wave-flight));`);
    };
    m.customProgramCacheKey=()=> 'phoenix119';
    disposables.add(m);
    return m;
  }
  const obsidian=forged(false),plumage=forged(true);
  const darkness=new T.MeshBasicMaterial({color:0x230f23,transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  disposables.add(darkness);
  function actor(name,material=obsidian){
    const {g,bones,clips}=assets[name], outer=new T.Group();
    outer.name=name;
    const skin=new T.SkinnedMesh(g,material);outer.add(skin);
    const byName={},joints=[];
    for(const [key,p,x,y,z] of bones){
      const o=new T.Bone();o.name=key;
      o.position.set(x,y,z);
      if(p!==-1)o.position.sub(new T.Vector3(...bones[p].slice(2)));
      o.rest=o.position.clone();o.index=joints.length;
      (p===-1?skin:joints[p]).add(o);
      joints.push(o);byName[key]=o;
    }
    skin.bind(new T.Skeleton(joints));disposables.add(skin.skeleton);
    skin.boundingSphere=new T.Sphere(new T.Vector3(),16);
    const values=new Float32Array(joints.length*7);
    const curves={};
    for (const [name,[count,tracks]] of Object.entries(clips)) {
      const channels=[];
      for(const [key,track] of Object.entries(tracks))for(const [slot,path] of Object.entries(track))
        channels.push({index:byName[key].index*7+Number(slot),path});
      curves[name]={count,channels};
    }
    function sample(name,u,w=1){
      if(!w||!curves[name])return;
      const {count,channels}=curves[name];
      const frame=Math.max(0,Math.min(count,u*count)),i=Math.min(count-1,Math.floor(frame)),f=frame-i;
      for(const {index,path} of channels)values[index]+=w*(path[i]+(path[i+1]-path[i])*f);
    }
    function apply(){
      for(let j=0,k=0;j<joints.length;j++,k+=7){
        const o=joints[j];
        o.rotation.set(values[k],values[k+1],values[k+2]);
        o.position.set(o.rest.x+values[k+3],o.rest.y+values[k+4],o.rest.z+values[k+5]);
        o.scale.setScalar(1+values[k+6]);
      }
      values.fill(0);
    }
    return {outer,skin,joints,byName,sample,apply};
  }
  const mom=actor('Mother'),ref=actor('Simulacrum'),player=actor('Wings',plumage),eye=actor('Eye');
  const shadow=new T.Mesh(assets.Glider.g,darkness),young=shadow.clone();
  young.material=darkness.clone();disposables.add(young.material);
  const flock=new T.Mesh(assets.Ember.g,obsidian),plume=new T.Mesh(assets.Plume.g,obsidian);
  function anchor(side){
    return mom.byName[(side<0?'L':'R')+'Elbow'].getWorldPosition(new T.Vector3());
  }
  function forehead(){
    return mom.byName.Skull.localToWorld(new T.Vector3(0,.82,1.08));
  }
  const live=!!assets.Mother.clips.Stroke;
  function update(t,s,reduced,gain=1){
    const amount=reduced?.28:1;
    birth.value=-1; wave.value=1+12*smooth(151.35,156.63,t); fire.value=gain;
    glow.value=.94+.2*s.guitar;
    const turn=bell(97.47,98.4,106.9,108.21,t);
    const sleep=bell(0,1,69.5,73.6,t);
    const gift=bell(140.43,145.5,148.32,152.6,t);
    const airborne=bell(162.14,165.2,191.9,194.4,t);
    const strained=bell(70.7,74.98,75.2,76.4,t)+bell(155.1,161.5,162.12,162.63,t);
    const fold=.86*bell(57,60,75.53,76.38,t)+.25*bell(76.38,78.5,83.5,86.67,t)
      +.51*bell(137.4,140.43,151.35,153.4,t)+.94*bell(153.4,161.75,161.99,162.51,t);
    const plunge=bell(166.85,168.3,169.15,170.05,t);
    const arc=bell(174.6,175.38,176.27,176.96,t);
    const bank=-bell(164.8,166.04,166.8,168.1,t)+.84*bell(172.15,172.97,173.7,174.8,t)
        -.79*bell(175.1,176.4,177.33,178.32,t)+.74*bell(180.9,182.5,184.3,186.4,t);
    // Holds, anticipatory saccades and shut-eye breath, authored relative to
    // the chain, the opening in the vault, the gift and the last call.
    const gaze=-.76*bell(68.7,69.18,71.3,72.26,t)+.63*bell(72.5,73.1,74.98,75.64,t)
        +.64*bell(82.65,83.5,85.5,86.94,t)-.43*bell(92.7,94,96.16,97.47,t)
        -.53*bell(139.2,140.43,141.9,143.15,t)+.29*bell(149.18,150.02,151.35,152.5,t)
        +.8*bell(156.1,156.63,158.44,159.55,t)-.55*bell(159.7,160.2,160.84,161.8,t)
        -.76*bell(171.98,172.97,173.33,174.4,t);
    const breath=.8*bell(70.01,71.3,71.54,72.48,t)+.97*bell(73.15,75.04,75.48,75.85,t)
        +.7*bell(97.47,100.95,101.35,104.65,t)+.52*bell(105.4,107.21,107.87,108.21,t)
        +bell(140.43,142.25,142.64,144.12,t)-.67*bell(144.3,145.45,146.45,148,t)
        +.64*bell(147.86,149.11,149.68,151.35,t)+.85*bell(156.63,160.5,162.1,162.45,t);
    const blink=Math.max(sleep,bell(71.1,71.27,71.33,71.57,t),bell(75.64,75.84,75.93,76.18,t),
      bell(99.9,100.15,100.31,100.66,t),bell(142.7,142.93,143,143.23,t),
      bell(144.75,145.45,146.47,147.85,t),bell(161.82,162.06,162.15,162.54,t),smooth(194.62,195.55,t));
    const wheelGain=bell(76.94,77.356,81.403,81.87,t)*amount;
    // The phase of the elliptical headbang passes the bottom of the
    // stroke on each guitar contact; there is no rolling of the skull.
    if(wheelGain)mom.sample('Wheel',(orbit(t)+1)%1,wheelGain);
    const hit=s.hit;
    if(hit>-.3164&&hit<.3836){
      const event=Math.round((t-hit)*1000);
      const side=event===71293||event===82747||event===157585?'Port':
          event===72137||event===84095||event===159439?'Starboard':'Hammer';
      const response=(1-.79*airborne)*(1-.68*sleep)*(1-wheelGain)*(1-gift)*(1-turn);
      mom.sample(live?side:'Riff',.452+hit/.70,(.4+.6*s.force)*response*amount);
    }
    mom.sample('Sleep',sleep);
    mom.sample('Blink',blink);
    mom.sample('Gift',gift);
    mom.sample('Call',s.lead*(1-turn)*(1-gift*.24));
    mom.sample('Look',1,Math.max(-1,Math.min(1,gaze*1.35))*amount);
    mom.sample('Watch',1,gaze*amount);
    mom.sample('Pull',strained);
    mom.sample('Fold',Math.min(1,fold+arc*.58));
    mom.sample('Breathe',1,(breath+.28*s.bass+.14*s.pressure)*amount);
    // Fast tremor decays from each attack. s.fine adds only a small
    // rustle, so neighbouring accents don't interrupt large gestures.
    const wind=s.prevHit*1.31%1;
    const gust=amount*(.72*smooth(0,.075,s.prevHit)*Math.exp(-3.2*s.prevHit)+s.fine*.24+s.hat*.09);
    mom.sample('Wind',wind,gust*(1-turn));
    if(live){
      for(let i=0;i<strokes.length;i++){
        const d=t-strokes[i][0];
        if(d<-.54)break;
        if(d>.59)continue;
        const w=strokes[i][1]*(.48+.52*amount);
        mom.sample('Stroke',.5+d/1.08,w);
        player.sample('Stroke',.5+(d-.045)/1.08,w*.67);
      }
    }else{
      // V119 binary compatibility for archived Blender skin checks.
      mom.sample('Beat',(.5+(t-162.14)*.82)%1,bell(162.14,162.8,166,167,t)*amount);
    }
    mom.sample('Cast',smooth(156.63,162.14,t),amount);
    mom.sample('Scoop',1,bank*amount);
    mom.sample('Glide',airborne);
    mom.sample('Dive',plunge,amount);
    if(!reduced)mom.sample('Spiral',smooth(170.5,172.78,t));
    mom.sample('Part',bell(191.7,194.4,195.8,197.4,t),-.16);
    mom.sample('Scatter',smooth(194.4,198.41,t));
    mom.apply();
    if(t>91 && t<112){
      const echo=bell(97.47,99.81,100.83,102.38,t)-bell(102.82,104.66,105.53,107.97,t);
      ref.sample('Watch',1,echo*amount);
      ref.sample('Look',1,-echo);
      ref.sample('Breathe',1,breath*.56);
      ref.sample('Blink',bell(101.06,101.35,101.45,101.88,t));
      ref.apply();
    }
    if(t>=148){
      const reveal=1-smooth(151.35,153.92,t);
      player.sample('Fold',Math.max(reveal*.84,fold*.7,.9*plunge,arc*.9));
      player.sample('Scoop',1,(bank*.7-.48*bell(151.35,152.2,152.75,154.6,t))*amount);
      player.sample('Wind',wind,gust*.71);
      player.apply();
    }
    eye.sample('Blink',1-smooth(10.08,10.65,t)+smooth(14.86,15.95,t));
    eye.sample('Look',1,1-2*smooth(10.64,14.82,t));
    eye.apply();
  }
  return {mother:mom.outer,reflection:ref.outer,wings:player.outer,eye:eye.outer,shadow,young,flock,plume,
    anchor,forehead,update,dispose(){for(const item of disposables)item.dispose()}};
}
