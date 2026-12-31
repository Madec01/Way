// Six spectral envelopes, not isolated instruments. Sample the live playhead
// directly, including after a seek or a missed frame.
(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const $=id=>document.getElementById(id);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  let frames=[];
  const samples=new Float32Array(6),cues={title:18.98,tunnel:11.36};
  const source='assets/entrance/first-pulse-motion.json';
  (async()=>{
    try{
      const data=await (await fetch(await window.firstPulseAsset(source))).json();
      if(data.hz!==20||data.frames.length!==7197||!data.frames.every(row=>row.length===6&&row.every(Number.isFinite)))return;
      frames=data.frames;
      Object.assign(cues,data.cuesSec);
    }catch{/* Explicit cut times still work without the optional envelopes. */}
  })();
  function sample(t){
    if(!frames.length)return samples;
    const pos=Math.max(0,Math.min(frames.length-1,t*20)),i=Math.floor(pos),p=pos-i;
    const a=frames[i],b=frames[i+1]||a;
    for(let k=0;k<6;k++)samples[k]=(a[k]+(b[k]-a[k])*p)/255;
    return samples;
  }
  let prefs;
  function settings(){
    if(!prefs){
      let read=(key,d)=>{try{return localStorage.getItem(key)??d}catch{return d}};
      const motion=read('riftCamera26',read('riftAutoMotion','immersive'));
      prefs=[reduced.matches||motion==='off'||motion==='stable'||read('rift.motionDepth','75')==='0',
        Math.min(+read('rift.sacredLight',85),+read('rift.cosmicLight',85))/100*(motion==='soft'?.65:1),
        read('riftGraphics','auto')==='lite'||!!navigator.connection?.saveData];
    }
    return prefs;
  }
  window.pulseMotion={sample,settings,cues};
  reduced.addEventListener('change',()=>prefs=null);
  document.addEventListener('input',()=>prefs=null);
  document.addEventListener('DOMContentLoaded',()=>{
    const canvas=$('pulseSky'),c=canvas.getContext('2d'),home=$('home'),cover=$('cover');
    const edge=document.createElement('i');
    edge.className='pulseEdge';cover.appendChild(edge);
    const level=()=>$('homeLevel').textContent=$('homeVolume').value+' %';
    $('homeVolume').addEventListener('input',level);queueMicrotask(level);
    let id,last=0,origin=0,quiet=true;
    function clear(){
      if(quiet)return;
      quiet=true;edge.hidden=true;
      cover.style.removeProperty('--rim');
      c.clearRect(0,0,canvas.width,canvas.height);
    }
    edge.hidden=true;
    function render(ms){
      id=requestAnimationFrame(render);
      if(!pulseAudio.active()){clear();return}
      const [calm,light,lite]=settings();
      if(ms-last<(lite||calm?80:40))return;
      last=ms;quiet=false;edge.hidden=false;
      const t=pulseAudio.time(),[low,body,mid,high,thud,chime]=sample(t);
      const build=ease((t-41.83)/7.61);
      const bloom=ease((t-49.3)/.19)*(1-ease((t-49.49)/7));
      const first=ease((t-26.59)/.6),reverse=ease((t-34.21)/.65);
      const intensity=light*(calm?.22:1)*(.2+.8*clamp(low+mid+body));
      const pulse=clamp((thud-.31)*1.6);
      const glitter=clamp((chime-.32)*1.6);
      if(t<origin||t-origin>.55&&glitter>.36)origin=t;
      const drift=calm?0:t;
      const wave=calm?0:ease((t-origin)/.68);
      const reply=[34.21,27.31,26.95,26.59].find(s=>t>=s&&t<s+.36);
      const pass=(t<34.21?1:-1)*(reply&&!calm?ease((t-reply)/.36):wave);
      cover.style.setProperty('--sweep',360*pass+'deg');
      cover.style.setProperty('--rim',intensity*(.13+.28*pulse+.12*low));
      cover.style.setProperty('--breath',10+20*low+'px');
      edge.style.opacity=intensity*(.04+Math.sin(Math.abs(pass)*Math.PI)*(reply ? .72 : .25+.35*first));
      const w=innerWidth,h=innerHeight;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      const r=cover.getBoundingClientRect();
      c.clearRect(0,0,w,h);
      if(!r.width)return;
      c.save();c.translate(r.x+r.width/2,r.y+r.height/2);
      const base=r.width*(.76+intensity*(.053*low+.06*body+.32*bloom-.11*build*(1-reverse*.4)));
      const glow=c.createRadialGradient(0,0,base*.42,0,0,base*1.63);
      glow.addColorStop(0,'#31e7ff');glow.addColorStop(.52,'#6547f9');glow.addColorStop(1,'#482bff00');
      c.fillStyle=glow;c.globalAlpha=intensity*(.16+.19*pulse+.34*bloom);
      c.fillRect(-w,-h,2*w,2*h);
      for(let i=0;i<(lite?3:6);i++){
        const radius=base*(.87+.185*i);
        const angle=i*1.89+drift*(i%2?.075:-.07)+intensity*(build*.9+.2*mid);
        const color=i%2?'#e782ff':'#7af4ff';
        for(let j=0;j<4;j++){
          const a=angle+j*Math.PI/2;
          c.globalAlpha=intensity*(.065+.09*reverse+.08*first+.12*pulse+.24*bloom);
          c.beginPath();c.arc(0,0,radius,a,a+1.23);c.lineWidth=i%3===0?2:.8;c.strokeStyle=color;c.stroke();
          c.globalAlpha*=.5+high;
          c.beginPath();c.arc(0,0,radius+4,a+.26,a+.35+mid*.28);c.lineWidth=2;c.stroke();
        }
      }
      c.restore();
    }
    function sync(){
      const show=!home.hidden&&!document.hidden&&!$('studioIdent').open&&!$('headphones').open;
      if(show&&!id)id=requestAnimationFrame(render);
      if(!show&&id){cancelAnimationFrame(id);id=0;clear()}
    }
    const observer=new MutationObserver(sync);
    for(const node of [home,$('studioIdent'),$('headphones')])observer.observe(node,{attributeFilter:['hidden','open']});
    document.addEventListener('visibilitychange',sync);sync();
  });
})();
