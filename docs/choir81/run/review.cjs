const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required']});try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
await p.goto((process.argv[2]||'http://localhost:4481/')+'docs/choir81/');
await p.selectOption('#format','portrait');await p.selectOption('#scene',{index:32});await p.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth));
await p.screenshot({path:'proof.jpg'});
const stats=await p.evaluate(async()=>{
const v=document.querySelector('video');const canvas=document.createElement('canvas');canvas.width=390;canvas.height=220;const pen=canvas.getContext('2d');const shots=[];
v.currentTime=0;await v.play();let last=-2;
function tick(now,m){if(m.mediaTime-last>1.8||m.mediaTime>=39&&m.mediaTime-last>=.5){pen.drawImage(v,0,0,390,220);shots.push(canvas.toDataURL('image/jpeg',.92).split(',')[1]);last=m.mediaTime}v.requestVideoFrameCallback(tick)}
v.requestVideoFrameCallback(tick);
await new Promise(r=>v.onended=r);let q=v.getVideoPlaybackQuality();return {frames:q.totalVideoFrames,dropped:q.droppedVideoFrames,duration:v.duration,rate:v.playbackRate,shots}});
stats.shots.forEach((s,i)=>fs.writeFileSync('play'+i+'.jpg',Buffer.from(s,'base64')));delete stats.shots;console.log(stats)
}finally{await b.close()}})()
