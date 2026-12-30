const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await b.newPage({viewport:{width:568,height:320},serviceWorkers:'block'});
 await p.goto('http://localhost:4379/docs/city79/');
 for(const name of ['place','pont','maestro','stable']){
  const start=Date.now();
  const result=await p.evaluate(async name=>{
   document.body.innerHTML='<video playsinline width="568" height="320"></video>';
   const v=document.querySelector('video');v.src=name+'.mp4';
   const colors=[],c=document.createElement('canvas'),pen=c.getContext('2d');c.width=192;c.height=108;
   let t=-1;
   function sample(now,metadata){
     if(metadata.mediaTime>=t){
       pen.drawImage(v,0,0,192,108);
       colors.push(c.toDataURL('image/jpeg',.9).split(',')[1]);t=Math.ceil(metadata.mediaTime+.01);
     }
     if(!v.ended)v.requestVideoFrameCallback(sample);
   }
   await v.play();v.requestVideoFrameCallback(sample);
   await new Promise(resolve=>v.onended=resolve);
   return {name,duration:v.duration,rate:v.playbackRate,frames:v.getVideoPlaybackQuality().totalVideoFrames,dropped:v.getVideoPlaybackQuality().droppedVideoFrames,colors}
  },name);
  result.colors.forEach((s,i)=>fs.writeFileSync('read'+name+i+'.jpg',Buffer.from(s,'base64')));
  console.log({...result,colors:result.colors.length,elapsed:Date.now()-start})
 }
 }finally{await b.close()}
})()
