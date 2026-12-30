// One bounded surface for the entire ident. No custom font or WebGL dependency.
(() => {
  const panel = document.getElementById('studioIdent');
  if (!panel.showModal) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = document.getElementById('introSound');
  const effects = new Audio('rift-pressure.mp3');
  effects.preload='none';
  const end=8600;
  const canvas=document.getElementById('identArt'), c=canvas.getContext('2d',{alpha:false});
  if(!c)return;
  const mark=new Path2D('M2 80 46 7h20l12 32L112 7h23l-19 73H94l11-40-35 33-15-40-29 47Z');
  const letters=[
    'M0 126V0H72Q114 0 114 40Q114 69 88 78L115 126H71L49 84H38V126ZM38 30V55H62Q76 55 76 42Q76 30 62 30Z',
    'M125 0H163V126H125Z','M176 126V0H268V33H214V52H262V83H214V126Z',
    'M276 0H382V33H348V126H310V33H276Z'
  ].map(p=>new Path2D(p));
  const port=new Path2D('M-174 0L-104 -115H104L174 0 104 115H-104Z');
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const tau=Math.PI*2;
  let unit,W,H;
  function resize(){
    const d=Math.min(devicePixelRatio,2,1550/Math.max(panel.clientWidth,panel.clientHeight));
    const w=canvas.width=Math.max(1,Math.round(panel.clientWidth*d));
    const h=canvas.height=Math.max(1,Math.round(panel.clientHeight*d));
    unit=Math.min(w,h)/400;W=w/unit;H=h/unit;
    c.setTransform(unit,0,0,unit,w/2,h/2);
  }
  function glow(x,y,w,h,color,alpha){
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=alpha;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function chrome(y,h){
    const g=c.createLinearGradient(0,y,0,y+h);
    ['#93cfff','#fff','#e7f8ff','#a2aff3','#fff'].forEach((v,i)=>g.addColorStop(i/4,v));
    return g;
  }
  function draw(ms){
    const t=ms*.001,cut=smooth((t-3.15)/1.1),rush=smooth((t-3.72)/1.52);
    const hit=Math.exp(-Math.abs(t-5.24)*4),settle=smooth((t-5.24)/2.8);
    c.fillStyle='#020312';c.fillRect(-W/2,-H/2,W,H);
    glow(-85,-46,416,336,'#2948a7',.36+.44*rush);
    glow(115,76,396,300,'#8a27cc',.23+.46*rush);
    const flight=rush*(1-smooth((t-5.24)/.76));
    for(let i=1;i<=280;i++){
      const a=i*2.39996+.04*t,z=(i*.618034+.027*t+.81*rush)%1;
      const r=28+520*z*z,dx=Math.cos(a),dy=Math.sin(a);
      c.globalAlpha=(.28+.65*(i%9)/9)*Math.sin(z*Math.PI);
      c.strokeStyle=['#a2edff','#b598ff','#ffbf9b'][i%3];
      c.lineWidth=.36+z*.84;
      const tail=r*(1+flight*.54)+.6;
      c.beginPath();c.moveTo(dx*r,dy*r);c.lineTo(dx*tail,dy*tail);c.stroke();
    }
    c.globalAlpha=1;
    if(t<5.24){
      const size=(.73+.27*smooth(t/2.2))*(1+4*rush**4);
      c.save();c.globalAlpha=smooth(t/.65)*(1-rush**6);c.scale(size,size);
      c.rotate(-.27+.09*t);
      glow(0,0,211,211,'#406fff',.8);
      glow(64,-58,131,130,'#ff815e',.76);
      // The near and far halves of the luminous disk pass on opposite sides.
      for(let side=0;side<2;side++){
        if(side===1){
          c.fillStyle='#050627';c.beginPath();c.arc(0,0,103,0,tau);c.fill();
          c.strokeStyle='#b6eeff';c.lineWidth=1.2;c.stroke();
          glow(0,62,107,48,'#5820bb',.33);
        }
        for(let i=0;i<94;i++){
          const r=111+(i*29%94)*1.48;
          const a=(i*.715+t*(.15+5000/r/r))%Math.PI+side*Math.PI;
          c.beginPath();
          c.ellipse(0,0,r,r*.18,0,a,Math.min(a+.15+i%11*.082,(side+1)*Math.PI));
          c.strokeStyle=['#73dfffaa','#ff9c6e99','#c296ff77'][i%3];
          c.lineWidth=.37+i%4*.28;c.stroke();
        }
      }
      const a=-2.85+1.93*smooth(t/1.26)+.29*t;
      const x=103*Math.cos(a),y=103*Math.sin(a);
      glow(x,y,65,65,'#ff9057',.91);glow(x,y,89,2,'#ffddac',1);
      glow(x,y,11,11,'#ffffff',1);c.restore();
      c.save();c.globalAlpha=smooth((t-.72)/.46)*(1-cut);
      c.scale(1+.22*cut,1+.22*cut);
      c.save();c.translate(-41,-69);c.scale(.54,.54);c.fillStyle=chrome(7,74);c.fill(mark);
      c.fillStyle='#ffae73';c.fill(new Path2D('M124 80 139 24l17 12-12 44Z'));c.restore();
      c.fillStyle='white';c.textAlign='center';c.font='italic 900 46px Arial,sans-serif';
      c.fillText('MaDeC',0,14,172);
      c.font='bold 11px Arial,sans-serif';c.fillStyle='#a5eaff';
      [...'GAMES'].forEach((l,i)=>c.fillText(l,21*(i-2),42));c.restore();
    }
    if(t>3.32){
      const entry=smooth((t-3.32)/.79);
      for(let i=0;i<13;i++){
        const d=(i/13+.58*rush+.018*t)%1;
        const s=.14+3.7*d**3;
        c.save();c.scale(s,s);c.rotate((d-.6)*(.58+flight));
        c.globalAlpha=entry*Math.sin(Math.PI*d)*(.25+.7*flight)*(1-.55*settle);
        c.strokeStyle=i%2?'#50eaff':'#ce79ff';c.lineWidth=1.4/s;c.stroke(port);
        c.setLineDash([35,12,4,8]);c.scale(.96,.96);c.lineWidth=4/s;c.stroke(port);c.restore();
      }
      glow(0,0,210,177,'#03031c',rush);
      glow(0,0,450,18,'#8df1ff',flight*.69);
      glow(0,0,190,155,'#e4faff',hit*.66);
    }
    if(t>4.83){
      const zoom=.78+.12*(1-settle);
      c.save();c.scale(zoom,zoom);c.transform(1,0,-.213,1,-178,-63);
      for(let i=0;i<4;i++){
        const f=smooth((t-4.83-i*.05)/.26);
        c.save();c.globalAlpha=f;c.translate(0,(i%2?1:-1)*145*(1-f));
        c.fillStyle=i===1?'#61faff':chrome(0,126);c.fill(letters[i],'evenodd');c.restore();
      }
      c.restore();
      const sweep=smooth((t-5.31)/1.92);
      glow(-137+274*sweep,-49,53,2,'#ffffff',Math.sin(Math.PI*sweep));
      glow(-137+274*sweep,-49,17,17,'#73eaff',Math.sin(Math.PI*sweep));
    }
  }
  let previous, elapsed, frame, fallback, attempt = 0;
  function step(now) {
    if (!panel.open) return;
    if (!effects.paused && effects.readyState >= 2) elapsed = effects.currentTime * 1000;
    else if (previous !== undefined) elapsed += Math.min(66,now-previous);
    previous=now;
    if (elapsed>=end) return panel.close();
    draw(elapsed);
    panel.style.opacity=String(1-smooth((elapsed-end+950)/(950)));
    frame=requestAnimationFrame(step);
  }
  function reflow() { resize(); draw(elapsed); }
  function play() {
    const token = ++attempt;
    previous=undefined;
    elapsed=0;
    panel.style.opacity='1';
    sound.hidden=true;
    clearTimeout(fallback);
    fallback=setTimeout(()=>panel.close(),end+3000);
    effects.currentTime=0;
    effects.play().catch(error=>{
      if (token!==attempt || !panel.open) return;
      if (error.name==='NotAllowedError') sound.hidden=false;
    });
  }
  function open() {
    if(panel.open)return;
    let volume=85;
    try { volume=Number(localStorage.riftVolume ?? 85); } catch { /* private browsing */ }
    effects.volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume/100))*.72:.6;
    panel.showModal();
    play();
    reflow();
    window.addEventListener('resize',reflow);
    frame=requestAnimationFrame(step);
  }
  panel.onclick=e=>{
    if (e.target===sound || (!sound.hidden && e.target!==document.getElementById('introSkip'))) play();
    else panel.close();
  };
  const advice=document.getElementById('headphones');
  let dismiss;
  function recommend(){
    if(document.hidden)return;
    advice.showModal();
    dismiss=setTimeout(()=>advice.close(),3200);
  }
  advice.onclick=()=>advice.close();
  advice.onclose=()=>clearTimeout(dismiss);
  panel.onclose=()=>{
    attempt++;
    effects.pause();
    clearTimeout(fallback);
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',reflow);
    canvas.width=canvas.height=1;
    recommend();
  };
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && panel.open) panel.close();
  });
  panel.addEventListener('replayIdent',()=>{
    if(reduced.matches)return recommend();
    try{sessionStorage.riftIdent='1'}catch{}
    open();
  });
  document.addEventListener('rift-ready',()=>{
    if(location.hash)return;
    try {
      if(sessionStorage.riftIdent)return;
      sessionStorage.riftIdent='1';
    } catch { /* Storage may be disabled. */ }
    if(reduced.matches)recommend();
    else open();
  },{once:true});
})();
