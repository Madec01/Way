// Fixed world anchors. The master locates the boundaries, never the moving eye.
import {flight,worlds} from './worlds.js';
const plans=new WeakMap();
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=(t,a,b)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
export const rests=[[0,8],[42,50],[94,97],[137,175]];
export function sequence(fx,steady,extended=false){
  const slot=+steady+(extended?2:0);
  let pair=plans.get(fx);
  if(!pair)plans.set(fx,pair=[]);
  if(pair[slot])return pair[slot];
  const d=t=>steady?t*5.4:flight(t,[],fx,worlds.finalbattle).distance;
  const doors=fx.filter(c=>c.type==='drop').map(c=>d(c.time)+10);
  const items=[];
  function add(name,x,y,z,r=1,angle=0,side=1,face=false,far=false){
    items.push({name,x,y,z,r,angle,side,face,far});
  }
  // Longitudinal overrun includes the maximal integral of Euphoria, plus
  // the depth of a complete row beyond the camera's far plane.
  const limit=d(247.76)+(steady?0:1743)+156;
  for(let i=0;i*22<(extended?limit:d(248)+99);i++){
    const z=i*22;
    const t=z<doors[0]?0:z<doors[1]?1:z<d(134.66)?2:z<doors[2]?3:4;
    const gap=doors.some(p=>Math.abs(p-z)<12);
    const hand=(i%5<2?1:-1);
    const both=(name,r=1)=>{for(const side of [-1,1])add(name,0,0,z,r,0,side)};
    if(!t){
      both('crypt');
      if(!gap && i%4!==1 && z>d(8)+49 && (z<d(42)||z>d(50)+59))
        add(i%4===0?'relic':'relief',hand*4.68,.73,z,1.34,.98,hand,true);
    }else if(t===1){
      if(z>d(83)&&z<d(95)){
        if(!(i%2))both('dome');
      }else if(!gap){
        both('choirLoft');
        if(z<d(92)){
          for(const side of [-1,1]){
            if(side===hand&&i%4===0)continue;
            const bearer=side!==hand||i%4===1;
            add(bearer?'bearer':'sibyl',side*(bearer?6.03:8.56),bearer?1.91:5.54,z+(bearer?0:4),bearer?1.96:1.12,.91,side,true);
          }
        }
      }
    }else if(t===2){
      both('suspension');
      if(!gap){
        add('belvedere',hand*3.4,i%4-2,z,1,.21,hand);
        add(i%4===1?'pendulum':'colossus',-hand*11.87,i%4===1?4:6.4,z,i%4===1?1.8:3.5,.84,-hand,true);
      }
    }else if(t===3){
      if(!gap && i%5!==0){
        add('ruin',0,0,z,1,.14,hand);
        if(i%4===0)add('ruin',0,0,z,1,0,-hand);
        else add('belvedere',0,-2-i%4,z,1,.43,-hand);
      }
    }else if(!extended && z<doors[4]+9){
      if(!gap && i%2===0)both('court');
      else if(!gap)add('belvedere',hand*6,-1,z,1,.21,hand);
    }
    if(t>0 && i%2===0 && (extended || z<doors[4]+9)){
      for(const side of [-1,1])add('citadel',side*((extended?34:23)+i%7),-5-(i%3)*3,z,1.42,.51,side,false,true);
    }
  }
  return pair[slot]=items.sort((a,b)=>a.z-b.z);
}
export function solo(t){
  return {iris:ease(t,223.18,225.7),shoulders:ease(t,227.6,229.4),arms:ease(t,229.4,235.9),
    wings:ease(t,235.9,241),coda:ease(t,241,247.76)};
}
export function arrangement(place,draw,models){
  const groups=new Map();
  return function(u,s,t,distance,aspect,compact,clay){
    for(const g of groups.values())g.length=0;
    const plan=sequence(s.fx,s.steady,s.assembly);
    const available=rests.reduce((k,[a,b])=>Math.min(k,Math.max(ease(t,a,a-.94),ease(t,b,b+.92))),1);
    let lo=0,hi=plan.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(plan[mid].z<distance-23)lo=mid+1;else hi=mid}
    for(let i=lo;i<plan.length;i++){
      const m=plan[i],z=m.z-distance;
      if(z>108)break;
      if(z>(m.far?108:m.name==='colossus'?92:68)|| (m.face&&(clay||!available)))continue;
      if(z< -(m.name==='court'||m.name==='dome'?22:m.name==='colossus'?15:12))continue;
      const name=(compact||z>32)&&models[m.name+'Low']?m.name+'Low':m.name;
      const key=name+(m.face?m.side:'');
      if(!groups.has(key))groups.set(key,Object.assign([],{name}));
      groups.get(key).push(m);
    }
    for(const list of groups.values()){
      if(!list.length)continue;
      const m=list[0],sing=m.side<0?s.lead:s.chorus;
      const state=m.face?{...s,sing,eyes:clamp(.24*s.wake+.76*sing)}:s;
      for(let j=0;j<list.length;j++){
        const a=list[j],z=a.z-distance;
        place(a.x,a.y,z,a.r,a.angle,a.side,a.face?available:1);
        if(j%14===13||j===list.length-1)draw(u,list.name,state,m.far?3:m.name==='colossus'?4:m.face?5:0);
      }
    }
  }
}

// An 8 x 8 soft exposure field. Cache projected anchors per note and viewport.
// No note references escape the WeakMap. Overlay runs before world bloom.
import {origin,target} from './orbs.js';
export function exposures(){
  const cache=new WeakMap(),grid=new Float32Array(64);
  function paint(x,y,a){
    const l=Math.max(0,Math.floor(x-2)),b=Math.max(0,Math.floor(y-2));
    for(let i=l;i<=Math.min(7,x+2);i++)
      for(let j=b;j<=Math.min(7,y+2);j++){
        let v=Math.max(0,1-.21*((x-i)**2+(y-j)**2));
        grid[8*j+i]=Math.max(grid[8*j+i],a*v*v);
      }
  }
  return function(notes,t,w,h){
    grid.fill(0);
    for(let k=0;k<notes.length;k++){
      const n=notes[k],end=n.end||n.time;
      if(n.done||t>end+.3||n.time-t>2.5)continue;
      let box=cache.get(n);
      if(!box||box.w!==w||box.h!==h){
        const src=origin(w,h,n),dst=target(w,h,n,n.time);
        const path=[];
        if(n.path)for(const p of n.path){
          const q=target(w,h,n,p.time);
          path.push(7*q.x/w,7-7*q.y/h);
        }
        box={w,h,x:7*src.x/w,y:7-7*src.y/h,dx:7*(dst.x-src.x)/w,dy:7*(src.y-dst.y)/h,path,span:n.approach??1.65};
        cache.set(n,box);
      }
      const a=ease(t,n.time-box.span,n.time-.37)*ease(t,end+.28,end-.08);
      const f=clamp(1+(t-n.time)/box.span)**1.65;
      paint(box.x+box.dx*f,box.y+box.dy*f,a);
      paint(box.x+box.dx,box.y+box.dy,a*.76);
      for(let i=0;i<box.path.length;i+=2)paint(box.path[i],box.path[i+1],a*.78);
    }
    return grid;
  }
}
export const veilShader=`#version 300 es
precision highp float;
uniform vec2 size;
uniform float shade[64];
out vec4 color;
void main(){
  vec2 p=gl_FragCoord.xy/size*7.;
  ivec2 ij=ivec2(p);
  int k=ij.y*8+ij.x;
  vec2 f=smoothstep(vec2(0.),vec2(1.),fract(p));
  float a=mix(mix(shade[k],shade[k+1],f.x),mix(shade[k+8],shade[k+9],f.x),f.y);
  color=vec4(.051,.025,.089,.43*a);
}`;
