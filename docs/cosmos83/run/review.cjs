const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});try{
async function review(names){
const p=await b.newPage({viewport:{width:568,height:320},hasTouch:true});
await p.goto('http://localhost:4683/README.md');
for(const name of names){
const stats=await p.evaluate(async(name)=>{
document.body.innerHTML='<video width=568 height=320 src="docs/cosmos83/'+name+'.mp4"></video>';
const v=document.querySelector('video');const canvas=document.createElement('canvas');canvas.width=390;canvas.height=220;const pen=canvas.getContext('2d');const shots=[];
await v.play();let last=-2;
function tick(now,m){if(m.mediaTime-last>(name==='pilot'?.47:name==='full'?2:.9)){pen.drawImage(v,0,0,390,220);shots.push(canvas.toDataURL('image/jpeg',.92).split(',')[1]);last=m.mediaTime}v.requestVideoFrameCallback(tick)}
v.requestVideoFrameCallback(tick);
await new Promise(r=>v.onended=r);let q=v.getVideoPlaybackQuality();return {frames:q.totalVideoFrames,dropped:q.droppedVideoFrames,duration:v.duration,rate:v.playbackRate,shots}},name);
stats.shots.forEach((s,i)=>fs.writeFileSync(name+'play'+i+'.jpg',Buffer.from(s,'base64')));delete stats.shots;console.log(name,stats)
}}
const [main,...excerpts]=process.argv.slice(2);await Promise.all([review([main]),review(excerpts)])}finally{await b.close()}})()
