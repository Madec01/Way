import * as T from './three.js';
const {sin,cos,PI}=Math;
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
    for(let i=0;i<count;i++,offset+=17){
      for(let j=0;j<3;j++)pos[3*i+j]=view.getFloat32(offset+4*j,true);
      col.setHex((view.getUint32(offset+12,false)>>>8)).toArray(rgb,i*3);
      heat[i]=view.getUint8(offset+15);
      joints[4*i]=view.getUint8(offset+16); weights[4*i]=255;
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
  const url=new URL('./tracks/myboy/phoenix'+(lite?'-lite':'')+'.bin',import.meta.url);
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
      if(!w)return;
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
  function update(t,s,reduced,gain=1){
    const amount=reduced?.28:1;
    birth.value=-1; wave.value=1+12*smooth(151.35,156.63,t); fire.value=gain;
    glow.value=.94+.2*s.guitar;
    const turn=bell(97.47,98.4,106.9,108.21,t);
    const sleep=bell(0,1,69.5,73.6,t);
    const gift=bell(140.43,145.5,148.32,152.6,t);
    const airborne=bell(162.14,165.2,194.4,197,t);
    const strained=bell(70.7,74.98,75.2,76.4,t)+bell(155.1,161.5,162.12,162.63,t);
    const fold=.86*bell(57,60,75.53,76.38,t)+.25*bell(76.38,78.5,83.5,86.67,t)
      +.51*bell(137.4,140.43,151.35,153.4,t)+.94*bell(153.4,161.75,162.14,162.91,t);
    const flight=bell(162.14,162.8,166,167,t)+.33*bell(171.3,172,173.7,175.8,t)
      +.77*bell(182.9,183.8,185.95,189.13,t)+.44*bell(189.13,190.6,192,194.4,t);
    const swing=(.5+(t-162.14)*.82)%1;
    const wind=(t*.87)%1;
    // Riff accent reaches the bill at frame 61 of 121. Don't retrigger
    // shoulder movement for every fine attack between the main accents.
    const impact=(dt,power)=>{
      if(dt<-.31||dt>.31)return;
      const level=(.42+.58*power)*amount*(1-gift)*(1-turn);
      mom.sample('Riff',.5+dt/.62,level);
      mom.sample('Watch',1,.33*level*sin((.5+dt/.62)*PI)*sin((t-dt)*4.34));
    };
    impact(s.prevHit,s.prevForce);
    impact(s.nextHit,s.nextForce);
    mom.sample('Sleep',sleep);
    mom.sample('Blink',Math.max(sleep,gift,smooth(195,196,t)));
    mom.sample('Gift',gift);
    mom.sample('Call',s.lead*(1-turn)*(1-gift*.65));
    mom.sample('Look',1,.83*sin(t*1.17)*(1-turn));
    mom.sample('Watch',1,(1-turn)*(.26*sin(t*1.5)+.21*s.lead*Math.sin(s.voicePitch*.23))*amount);
    mom.sample('Pull',strained);
    mom.sample('Fold',fold);
    mom.sample('Breathe',1,(.54*sin(t*3)+.31*s.bass+.14*s.pressure)*(1-turn)*amount);
    mom.sample('Wind',wind,(1-turn)*amount*(.37+s.fine*.6+s.hat*.32));
    mom.sample('Beat',swing,flight*amount);
    mom.sample('Glide',airborne);
    mom.sample('Dive',bell(166.9,168.3,169.4,170.74,t),amount);
    if(!reduced)mom.sample('Spiral',smooth(170.5,172.78,t));
    mom.sample('Part',bell(191.7,194.4,195.8,197.4,t),-1);
    mom.sample('Scatter',smooth(193.87,198.41,t));
    mom.apply();
    if(t>91 && t<112){
      ref.sample('Watch',1,.98*sin((t-97.47)*.81));
      ref.sample('Look',1,-.8*cos((t-97.47)*1.13));
      ref.sample('Breathe',1,sin(t*2.7));
      ref.apply();
    }
    if(t>=148){
      player.sample('Fold',fold);
      player.sample('Wind',wind,amount*(.47+.28*s.fine));
      player.sample('Beat',swing,flight*amount*.54);
      player.apply();
    }
    eye.sample('Blink',1-smooth(10.425,10.84,t)+smooth(14.86,15.95,t));
    eye.sample('Look',1,1-2*smooth(10.64,14.82,t));
    eye.apply();
  }
  return {mother:mom.outer,reflection:ref.outer,wings:player.outer,eye:eye.outer,shadow,young,flock,plume,
    anchor,forehead,update,dispose(){for(const item of disposables)item.dispose()}};
}
