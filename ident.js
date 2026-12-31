// One bounded surface for the entire ident. No custom font or WebGL dependency.
(() => {
  const panel = document.getElementById('studioIdent');
  if (!panel.showModal) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = document.getElementById('introSound');
  const canvas=document.getElementById('identArt'), c=canvas.getContext('2d',{alpha:false});
  if(!c)return;
  const highlight=new Path2D('M-42 -7 -22 -40 -31 -7Z');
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
    delete canvas.dataset.coast;
    const d=Math.min(devicePixelRatio,1.65,1370/Math.max(panel.clientWidth,panel.clientHeight));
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
  // Extruded arc segments, projected from camera space. Each plate slides out
  // radially and hinges in depth, independently of the adjacent plates.
  function arch(a,b,r,z,depth,tilt){
    const R=r+34, near=z+tilt;
    const inner=r/z,outer=R/near;
    const arc=(ri,ro)=>{
      c.beginPath();c.arc(0,0,ro,a,b);c.arc(0,0,ri,b,a,true);c.closePath();
    };
    const back=r/(z+depth);
    arc(back,inner);c.fillStyle='#0a112d';c.fill();
    arc(back,back+(inner-back)*.17);c.fillStyle=plate;c.fill();
    const mid=inner-(inner-back)*.14;
    arc(mid,mid+(inner-mid)*.22);c.fillStyle=light;c.fill();
    arc(back,inner);
    c.strokeStyle='#465184';c.lineWidth=.6;c.stroke();
    arc(inner,outer);c.fillStyle=plate;c.fill();
    c.strokeStyle='#94c9ff80';c.stroke();
    arc(inner+2/z,inner+6/z);c.fillStyle=light;c.fill();
    a+=.023;b-=.023;
    arc(inner+12/z,inner+16/z);c.fillStyle='#030717';c.fill();
    b=a+.052;
    arc(inner+20/z,inner+28/z);c.fillStyle='#d2f6ff';c.fill();
  }
  let plate,light;
  function paintRings(t,travel,split,calm){
    c.fillStyle='#040519';c.fillRect(-W/2,-H/2,W,H);
    glow(-120,-75,410,330,'#005799',.62);
    glow(145,85,380,390,'#5d169a',.67);
    glow(0,0,133,130,'#709bff',.7);
    for(let i=0;i<165;i++){
      const radius=26+((i*71.37+travel*30)%520);
      const x=Math.cos(i*13.7),y=Math.sin(i*13.7);
      c.strokeStyle=i%2?'#b4fcff96':'#ffa6ec8f';
      c.lineWidth=.45+i%3*.28;
      c.beginPath();c.moveTo(radius*x,radius*y);
      const len=calm?1:1+radius*split*.08;
      c.lineTo((radius+len)*x,(radius+len)*y);c.stroke();
    }
    // An interrupted optical track sits behind each row of moving panels.
    for(let k=9;k>=0;k--){
      const z=1.1*(k+1-travel%1)+.46;
      const n=k+Math.floor(travel);
      const f=1/z,angle=.32*n+.21*t*(n%2?1:-1);
      const x=split*(Math.sin(t*.86+z*.55)*56),y=split*Math.cos(t+z*.4)*35;
      c.save();c.translate(x,y);
      c.globalAlpha=smooth(10-z/1.1)*smooth((z-.46)/.6);
      plate=c.createLinearGradient(-340*f,-320*f,340*f,320*f);
      ['#5985b2','#16203c','#4e759d','#0d1530','#393260','#b084cb','#191838'].forEach((v,i)=>plate.addColorStop(i/6,v));
      light=c.createLinearGradient(-355*f,0,355*f,0);
      light.addColorStop(0,'#2bfaff');light.addColorStop(.48,'#ecfbff');light.addColorStop(1,'#ed75ff');
      c.strokeStyle=light;c.lineWidth=.8;
      c.beginPath();c.arc(0,0,414*f,-angle,-angle+4.9);c.stroke();
      c.strokeStyle='#c2deff4d';c.lineWidth=2.2;
      c.beginPath();c.arc(0,0,435*f,-angle+.7,-angle+4.9);c.stroke();
      const count=n%3?12:8;
      for(let j=0;j<count;j++){
        const u=(1+Math.cos(j*2.7+n*1.6+t*2.2))*.5;
        const lift=(.12+.88*split)*u*u;
        const a=angle+j*tau/count+.11*lift;
        arch(a,a+tau/count-.025-.16*lift,345+165*lift,z,.34,.058*lift*z);
      }
      c.restore();
    }
    glow(-175,0,132,205,'#00edff',.14);
    glow(175,0,132,206,'#cb3aff',.16);
    glow(0,0,288,265,'#05071e',.97-.82*split);
    glow(0,0,96,96,'#75eaff',split*.86);
    glow(0,0,60,2,'#eeffff',split);
    const shade=c.createLinearGradient(0,.27*H,0,.5*H);
    shade.addColorStop(0,'#02041c00');shade.addColorStop(.55,'#02041cb8');shade.addColorStop(1,'#02041cef');
    c.fillStyle=shade;c.fillRect(-W/2,.27*H,W,.24*H);
  }
  function studio(t){
    c.save();
    const out=smooth((t-3.25)/.87);
    c.globalAlpha=smooth(t/.46)*(1-out);
    const scale=.87+.13*smooth(t/1.08)+out*out;
    c.scale(scale,scale);
    glow(0,-29,123,100,'#1772ce',.59);
    for(let j=0;j<3;j++){
      c.save();const v=1-smooth((t-.1*j)/.84);
      c.translate(-68+(j-1)*180*v,-87+(j===1?-150:80)*v);
      c.beginPath();c.rect([0,47,94][j],0,47,90);c.clip();
      c.fillStyle=chrome(7,73);c.fill(mark);
      c.restore();
    }
    c.fillStyle='#62faff';c.fill(highlight);
    const show=smooth((t-.83)/.61);c.globalAlpha*=show;
    glow((show-.5)*140,-6,103,2,'#d7ffff',1);
    c.textAlign='center';c.font='900 34px sans-serif';c.letterSpacing='5px';
    c.fillStyle='#f7fcff';c.fillText('MADEC',3,41);
    c.font='600 13px sans-serif';c.letterSpacing='9px';c.fillStyle='#84f6ff';c.fillText('GAMES',5,68);
    c.restore();
  }
  function title(t,calm){
    c.save();
    c.translate(0,-14);
    const s=Math.min(W*.78/413,1.12);
    c.scale(s,s);
    glow(0,0,370,152,'#01041b',1);
    glow(0,0,270,115,'#070d2c',1);
    for(let j=0;j<4;j++){
      const p=smooth((t-.16*j)/.72);
      if(!p)continue;
      c.save();c.globalAlpha=p;
      const fly=calm?0:(1-p)**2;
      c.translate(-182,(j%2?1:-1)*145*fly-61);
      c.transform(1,0,-.17,1,0,0);
      for(let i=7;i>=1;i--){
        c.fillStyle=i===7?(j<2?'#00ceff':'#bc50ff'):'#203975';
        c.save();c.translate(0,i);c.fill(letters[j]);c.restore();
      }
      c.fillStyle=j===1?'#68faff':chrome(0,126);c.fill(letters[j]);
      c.clip(letters[j]);
      const beam=calm?0:(t%5-1)*355;
      if(beam>0&&beam<550)glow(beam-64,55,64,200,'#ffffff',.87);
      c.restore();
    }
    c.globalAlpha=smooth((t-.6)/.7);
    glow(-54,70,94,4,'#47eeff',.85);
    glow(127,-61,103,3,'#ffbaff',.82);
    // The title is silent. The pulse is timed to the four letter arrivals.
    const beat=calm?0:t*4;
    for(let i=-35;i<=35;i++){
      const h=1+Math.exp(-Math.abs(i)*.13)*(6+6*Math.cos(beat+i*.76)+5*Math.sin(i*3.1)**2);
      c.fillStyle=i<0?'#62faff':'#ffc5ff';
      c.fillRect(i*4,100-h*.5,1.8,h);
    }
    c.restore();
  }
  const advice=document.getElementById('headphones');
  const enter=document.getElementById('enterRift');
  let phase,elapsed,travel,clock,lastFrame,frame,dismiss,updateReady=false,homeReady=false;
  document.addEventListener('rift-ready',()=>updateReady=true);
  document.addEventListener('rift-home-ready',()=>homeReady=true);
  function stage(next){
    phase=panel.dataset.phase=next;
    elapsed=0;
    window.entranceSound?.(phase);
    if(next==='loading')panel.dispatchEvent(new Event('tunnel'));
    if(next==='title')enter.focus({preventScroll:true});
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(document.hidden||now-lastFrame<(phase==='title'&&elapsed>2?40:16))return;
    const dt=(now-lastFrame)/1000;
    lastFrame=now;elapsed+=dt;clock+=dt;
    const calm=reduced.matches;
    // On slow devices Chromium can defer the worker update check until
    // main-thread load subsides. Hand the long wait to the compositor.
    const holding=phase==='loading'&&elapsed>=3&&(!updateReady||!homeReady);
    if(holding && canvas.dataset.coast && canvas.width>1)return;
    if(holding)canvas.dataset.coast='true';
    else if(canvas.dataset.coast)delete canvas.dataset.coast;
    if(phase==='studio'&&elapsed>=4.12)stage('loading');
    if(phase==='loading'&&elapsed>=3&&updateReady&&homeReady)stage('title');
    const split=phase==='studio'?smooth((elapsed-3.25)/.87):phase==='loading'?1:1-smooth(elapsed/1.26);
    if(!calm)travel+=dt*(.24+split*2.7);
    paintRings(calm?1:clock,travel,calm?.14:split,calm);
    if(phase==='studio')studio(calm?2:elapsed);
    if(phase==='title')title(elapsed,calm);
  }
  function open(resume=false){
    if(panel.open)return;
    clock=travel=0;
    stage(resume?'loading':'studio');
    panel.showModal();
    resize();
    window.addEventListener('resize',resize);
    lastFrame=performance.now();
    frame=requestAnimationFrame(draw);
  }
  sound.onclick=()=>window.entranceSound?.(phase,elapsed);
  document.getElementById('introSkip').onclick=()=>stage('loading');
  panel.onclick=e=>{
    if(phase!=='title'||e.target===sound)return;
    try{sessionStorage.riftIdent='1'}catch{}
    panel.close();
  };
  panel.addEventListener('keydown',()=>panel.classList.add('keyboard'));
  panel.addEventListener('pointerdown',()=>panel.classList.remove('keyboard'));
  panel.oncancel=e=>e.preventDefault();
  panel.onclose=()=>{
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',resize);
    canvas.width=canvas.height=1;
    recommend();
  };
  function recommend(){
    if(document.hidden){
      document.addEventListener('visibilitychange',recommend,{once:true});
      return;
    }
    if(advice.open||panel.open)return;
    advice.showModal();
    dismiss=setTimeout(()=>advice.close(),4500);
  }
  advice.onclick=()=>advice.close();
  advice.onclose=()=>clearTimeout(dismiss);
  document.addEventListener('visibilitychange',()=>{
    if(!panel.open)return;
    lastFrame=performance.now();
    window.entranceSound?.(phase,elapsed);
  });
  panel.addEventListener('replayIdent',()=>open());
  if(location.hash)return;
  let resume=false;
  try{
    resume=!!sessionStorage.riftResumeTunnel;
    delete sessionStorage.riftResumeTunnel;
    if(!resume&&sessionStorage.riftIdent){
      // A returning tab skips the cinematic, but still gets the listening tip.
      document.addEventListener('rift-ready',recommend,{once:true});
      return;
    }
  }catch{}
  open(resume);
})();
