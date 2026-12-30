// One bounded surface for the entire ident. No custom font or WebGL dependency.
(() => {
  const panel = document.getElementById('studioIdent');
  if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches || !panel.showModal) return;
  try {
    if (sessionStorage.riftIdent) return;
    sessionStorage.riftIdent = '1';
  } catch { /* Storage may be disabled. */ }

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
    ctx.fillStyle = bg;
    ctx.fillRect(-w/unit,-h/unit,2*w/unit,2*h/unit);
    ctx.strokeStyle = rim;
    for (let i=0;i<6;i++) {
      const t = (i/6+ms/3100)%1;
      const radius = 128+490*t*t;
      ctx.save();
      ctx.rotate(.36*t-.17);
      ctx.scale(radius,radius);
      ctx.lineWidth = (1.15+t)/radius;
      ctx.globalAlpha = .68*Math.sin(Math.PI*t);
      ctx.stroke(gate);
      ctx.restore();
    }

    // Keep the full studio signature legible from the very first painted frame.
    const transition = smooth((ms-1370)/240);
    const scale = .94+.06*smooth(ms/900)+.12*transition;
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
      const zoom = .78+.22*smooth((ms-1370)/410);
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

  let previous, elapsed=0, frame;
  function step(now) {
    if (!panel.open) return;
    // A long startup task must not skip the studio card.
    if (previous !== undefined) elapsed += Math.min(66,now-previous);
    previous=now;
    if (elapsed>=2590) return panel.close();
    draw(elapsed);
    if (elapsed>2340) panel.style.opacity=String(1-smooth((elapsed-2340)/250));
    frame=requestAnimationFrame(step);
  }
  function reflow() { resize(); draw(elapsed); }
  panel.onclick=()=>panel.close();
  panel.showModal();
  const fallback=setTimeout(()=>panel.close(),5000);
  panel.onclose=()=>{
    clearTimeout(fallback);
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',reflow);
    canvas.width=canvas.height=1;
  };
  window.addEventListener('resize',reflow);
  reflow();
  frame=requestAnimationFrame(step);
})();
