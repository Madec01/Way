const {chromium}=require('playwright'),fs=require('fs');
const [port,quality]=process.argv.slice(2);
(async()=>{let b=await chromium.launch({headless:false,executablePath:'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']});try{
let p=await b.newPage({serviceWorkers:'block',viewport:{width:640,height:360},hasTouch:true,isMobile:true});
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-180))})
await p.addInitScript(q=>{localStorage.riftCamera26='stable';localStorage.riftGraphics=q;sessionStorage.riftIdent='1';localStorage.riftPiano='off';window.log=[]},quality)
await p.route('**/myboy-world.js',async route=>{let r=await route.fetch();await route.fulfill({response:r,body:(await r.text()).replace('web.render(scene, camera);','web.render(scene,camera);window.log.push([t,performance.now(),web.info.render.triangles,web.info.render.calls,performance.memory?.usedJSHeapSize]);')})})
await p.goto('http://localhost:'+port+'/#myboy');await p.waitForSelector('#start:enabled',{timeout:90000});await p.evaluate(()=>{if(headphones.open)headphones.close()});await p.waitForTimeout(500);await p.tap('#start');await p.waitForSelector('#pause:visible',{timeout:60000});
await p.waitForFunction(()=>window.log.at(-1)?.[0]>202 || document.querySelector('#panel[open]'),null,{timeout:245000,polling:500});
const rows=await p.evaluate(()=>log);console.log(b.version(),rows.length,rows[0],rows.at(-1));fs.writeFileSync('docs/myboy/v105/'+port+quality+'.json',JSON.stringify(rows))
}finally{await b.close()}})()
