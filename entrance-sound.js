// Short, non-musical studio and tunnel effects. No samples or media requests.
window.entranceSound=(()=>{
  let ctx,bus,enabled=true,volume=.85;
  const button=document.getElementById('introSound');
  try{enabled=localStorage.riftPiano!=='off'}catch{}
  document.addEventListener('DOMContentLoaded',()=>{
    const check=document.getElementById('pianoEnabled');
    check.checked=enabled;
    check.onchange=()=>{
      enabled=check.checked;
      try{localStorage.riftPiano=enabled?'on':'off'}catch{}
    };
  });
  function stop(){
    button.hidden=true;
    if(!ctx)return;
    const old=ctx;
    bus.gain.setTargetAtTime(0,old.currentTime,.04);
    setTimeout(()=>old.close().catch(()=>{}),240);
    ctx=null;
  }
  return (phase,elapsed=0)=>{
    stop();
    if(!enabled||phase==='title'||!phase||document.hidden||!window.AudioContext)return;
    try{
      volume=Number(localStorage.riftVolume??85)/100;
      if(!volume)return;
      ctx=new AudioContext();
      const ac=ctx,studio=phase==='studio',t=ac.currentTime;
      bus=ac.createGain();bus.connect(ac.destination);
      bus.gain.value=0;bus.gain.setTargetAtTime(Math.min(volume,1)*.52,t,.08);
      const air=ac.createBuffer(2,ac.sampleRate*3,ac.sampleRate);
      for(let ch=0;ch<2;ch++){
        const a=air.getChannelData(ch);
        for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      }
      const wind=ac.createBufferSource(),filter=ac.createBiquadFilter();
      wind.buffer=air;wind.loop=true;wind.connect(filter).connect(bus);
      filter.type='lowpass';filter.Q.value=3;
      filter.frequency.value=180;
      wind.start();
      if(studio){
        const hit=t+Math.max(.09,1.04-elapsed);
        filter.frequency.exponentialRampToValueAtTime(1670,hit);
        filter.frequency.exponentialRampToValueAtTime(90,hit+.61);
        filter.frequency.exponentialRampToValueAtTime(890,Math.max(hit+.65,t+4-elapsed));
        const thud=ac.createOscillator(),amp=ac.createGain();
        thud.connect(amp).connect(bus);
        thud.frequency.setValueAtTime(166,hit);
        thud.frequency.exponentialRampToValueAtTime(36,hit+.24);
        amp.gain.setValueAtTime(0,hit);
        amp.gain.linearRampToValueAtTime(.68,hit+.012);
        amp.gain.exponentialRampToValueAtTime(.001,hit+1.23);
        thud.start(hit);thud.stop(hit+1.24);
      }else{
        filter.frequency.value=415;
        const swell=ac.createOscillator(),range=ac.createGain();
        swell.frequency.value=.48;range.gain.value=230;
        swell.connect(range).connect(filter.frequency);swell.start();
      }
      ac.onstatechange=()=>{if(ctx===ac)button.hidden=ac.state==='running'};
      ac.onstatechange();
      ac.resume().catch(()=>{});
    }catch{stop()}
  };
})();
