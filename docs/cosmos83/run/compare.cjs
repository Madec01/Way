const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 await p.goto((process.argv[2]||'http://localhost:4683/')+'docs/cosmos83/#3');
 for(const format of ['wide','portrait']){
   await p.selectOption('#format',format);
   for(let i=0;i<37;i++){
     await p.selectOption('#moment',{index:i});
     await p.evaluate(()=>Promise.all(['ref','jeu'].map(id=>document.getElementById(id).decode())));
     if(i===9)await p.screenshot({path:'compare'+format+'.jpg'})
   }
 }
 console.log('74 pairs',errors);
 if(errors.length)process.exitCode=1;
 }finally{await b.close()}
})()
