// One bounded surface for the entire ident. No custom font or WebGL dependency.
(() => {
  const panel = document.getElementById('studioIdent');
  if (!panel.showModal) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = document.getElementById('introSound');
  const music = new Audio();
  music.preload = 'none';
  music.src = 'sl-amethyst.mp3';
  // Slampe · Fupi, CC0 · 67.450–75.871 s, 114 BPM.
  const beat = 60000/114, drop = 8 * beat, end = 16 * beat;
  const peaks = [drop, ...Array.from({length:7}, (_,i) => drop + (i+1)*beat)];

  const canvas = document.getElementById('identArt');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const mark = new Path2D('M2 80 46 7h20l12 32L112 7h23l-19 73H94l11-40-35 33-15-40-29 47Z');
  const flare = new Path2D('M124 80 139 24l17 12-12 44Z');
  const gate = new Path2D('M0 -1 L.866 -.5 .866 .5 0 1 -.866 .5 -.866 -.5Z');
  const smooth = x => {
    x = Math.max(0, Math.min(1, x));
    return x*x*(3-2*x);
  };

  let bg, alloy, rim, w, h, unit;
  function resize() {
    const ratio = Math.min(devicePixelRatio, 2, 1600 / Math.max(panel.clientWidth, panel.clientHeight));
    w = canvas.width = Math.max(1, Math.round(panel.clientWidth*ratio));
    h = canvas.height = Math.max(1, Math.round(panel.clientHeight*ratio));
    unit = Math.min(w,h)/400;
    ctx.setTransform(unit,0,0,unit,w/2,h/2);
    bg = ctx.createRadialGradient(0,0,0,0,0,425);
    bg.addColorStop(0,'#1c3461');
    bg.addColorStop(.48,'#0b112d');
    bg.addColorStop(1,'#020514');
    rim = ctx.createLinearGradient(-165,-145,145,145);
    rim.addColorStop(0,'#6beeff');
    rim.addColorStop(.55,'#8861ff');
    rim.addColorStop(1,'#ffb773');
    alloy = ctx.createLinearGradient(36,8,105,82);
    alloy.addColorStop(0,'#fff');
    alloy.addColorStop(.46,'#93faff');
    alloy.addColorStop(.47,'#61c9f8');
    alloy.addColorStop(1,'#a490ff');
  }

  function draw(ms) {
    const pulse = reduced.matches ? 0 : peaks.reduce((v,t) =>
      ms < t ? v : Math.max(v, Math.exp((t-ms)/185)), 0);
    ctx.fillStyle = bg;
    ctx.fillRect(-w/unit,-h/unit,2*w/unit,2*h/unit);
    ctx.strokeStyle = rim;
    for (let i=0;i<6;i++) {
      const t = (i/6+(reduced.matches ? .07 : ms/6900))%1;
      const radius = 128+490*t*t+12*pulse;
      ctx.save();
      ctx.rotate(.36*t-.17);
      ctx.scale(radius,radius);
      ctx.lineWidth = (1.15+t)/radius;
      ctx.globalAlpha = (.58+.37*pulse)*Math.sin(Math.PI*t);
      ctx.stroke(gate);
      ctx.restore();
    }

    // Keep the full studio signature legible from the very first painted frame.
    const transition = smooth((ms-drop+beat)/(1.5*beat));
    const scale = reduced.matches ? 1 : .94+.06*smooth(ms/2700)+.12*transition+.018*pulse;
    ctx.save();
    ctx.globalAlpha = 1-transition;
    ctx.scale(scale,scale);
    ctx.save();
    ctx.translate(-48,-96);
    ctx.scale(.6,.6);
    ctx.fillStyle = alloy;
    ctx.fill(mark);
    ctx.fillStyle = '#ffb773';
    ctx.fill(flare);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'italic 900 56px Arial, sans-serif';
    ctx.fillText('MaDeC',0,17,211);
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = '#9beaff';
    [...'GAMES'].forEach((letter,i) => ctx.fillText(letter,(i-2)*22,49));
    ctx.restore();

    if (transition>0) {
      ctx.save();
      ctx.globalAlpha = transition;
      const zoom = reduced.matches ? 1 : .78+.22*smooth((ms-drop+beat)/(1.6*beat))+.02*pulse;
      ctx.scale(zoom,zoom);
      ctx.transform(1,0,-.19,1,0,0);
      ctx.font = '900 106px Arial, sans-serif';
      ctx.textBaseline = 'middle';
      let x = -ctx.measureText('RIFT').width/2+6;
      for (const letter of 'RIFT') {
        ctx.fillStyle = letter==='I'?'#81efff':'#fff';
        ctx.fillText(letter,x,0);
        x += ctx.measureText(letter).width-4;
      }
      ctx.restore();
    }
  }

  let previous, elapsed, frame, fallback, attempt = 0;
  function step(now) {
    if (!panel.open) return;
    if (!music.paused && music.readyState >= 2) elapsed = music.currentTime * 1000;
    else if (previous !== undefined) elapsed += Math.min(66,now-previous);
    previous=now;
    if (elapsed>=end) return panel.close();
    draw(elapsed);
    panel.style.opacity=String(1-smooth((elapsed-end+2*beat)/(2*beat)));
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
    music.currentTime=0;
    music.play().catch(error=>{
      if (token!==attempt || !panel.open) return;
      if (error.name==='NotAllowedError') sound.hidden=false;
    });
  }
  function open() {
    if(panel.open)return;
    let volume=85;
    try { volume=Number(localStorage.riftVolume ?? 85); } catch { /* private browsing */ }
    music.volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume/100))*.72:.6;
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
  panel.onclose=()=>{
    attempt++;
    music.pause();
    clearTimeout(fallback);
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',reflow);
    canvas.width=canvas.height=1;
  };
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && panel.open) panel.close();
  });
  panel.addEventListener('replayIdent',()=>{
    if(reduced.matches)return;
    try{sessionStorage.riftIdent='1'}catch{}
    open();
  });
  if (location.hash || reduced.matches) return;
  try {
    if (sessionStorage.riftIdent) return;
    sessionStorage.riftIdent = '1';
  } catch { /* Storage may be disabled. */ }
  open();
})();
