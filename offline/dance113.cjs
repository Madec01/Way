// Exercise the decoded master and the production scene, including reverse seeks.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const folder=process.argv[2]||'/tmp/dance-modes';
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:!process.env.DISPLAY,args:process.env.DISPLAY?['--use-gl=angle','--use-angle=gl','--disable-gpu-sandbox','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
 try{
 for(const lite of [true,false]){
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:432,height:244}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 for(const mode of ['off','soft','stable']){
 await p.goto('http://localhost:4798/myboy.html?check'+(lite?'&lite':''));
 await p.evaluate(m=>localStorage.riftCamera26=m,mode);
 await p.reload();
 await p.waitForFunction(()=>window.check,null,{timeout:60000});
 let initial,cam;
 for(const t of [102,32.71,75.85,87,99,108.21,111,162.14,198,102]){
 const [data,matrix,count]=await p.evaluate(t=>{
 const {draw,web,camera,scene}=check;
 draw(t);
 return [web.domElement.toDataURL('image/jpeg',.92).split(',')[1],camera.matrixWorld.toArray(),scene.children.filter(o=>o.visible&&o.name.endsWith(' • site')).length];
 },t);
 assert.equal(count,t<42.7?1:3);
 if(mode==='off'&&cam)assert.deepEqual(cam,matrix);
 cam=matrix;
 if(t===102&&initial)assert.ok(initial===data,'seek mismatch');
 if(t===102)initial=data;
 fs.writeFileSync(folder+'/'+Number(lite)+'-'+mode+'-'+t+'.jpg',Buffer.from(data,'base64'));
 }
 console.log(lite,mode,'OK');
 }
 assert.deepEqual(errors,[]);
 await p.close();
 }
 }finally{await b.close()}
})()
