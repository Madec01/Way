const {chromium}=require('playwright'), fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage()
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await page.goto('http://localhost:4798/robot110.js')
 await page.evaluate(async(w)=>{
 const T=await import('./three.js'),{createRobot}=await import('./robot110.js'),sync=await fetch('./tracks/roboticdancebattle/sync.json').then(r=>r.json())
 const renderer=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,30)
 renderer.setSize(w,w);scene.background=new T.Color(0x263346)
 const key=new T.DirectionalLight(0xffeed9,2.1),rim=new T.DirectionalLight(0x89cfff,3)
 key.position.set(6,8,7);rim.position.set(-5,5,-4)
 const grid=new T.GridHelper(16,32,0xc0aac6,0x617082)
 scene.add(grid,key,rim,new T.HemisphereLight(0xe4f6ff,0xd28a69,1.3))
 const actors=await Promise.all([0,1,2].map(n=>createRobot(n)))
 for(const a of actors)scene.add(a.group)
 const {conduction}=await import('./cue110.js')
 const score=conduction(sync,(await (await fetch('./tracks/roboticdancebattle/voyage.rift.json')).json()).beats)
 window.render=(t,i)=>{
 const s=score(t)
 for(const [j,a] of actors.entries())a.group.visible=j===i
 actors[i].pose(t,s)
 camera.position.set(1.05,1.58,i?6.34:5.5);camera.lookAt(0,i?1.32:1.04,0)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
 }
 },+process.env.SIZE||360)
 const times=process.argv.slice(2).map(Number)
 const dir=process.env.DIR||'/tmp/test110'
 fs.mkdirSync(dir,{recursive:true})
 if(process.env.MATCH){
 const room=await b.newPage({viewport:{width:640,height:480}})
 await room.goto('http://localhost:4798/factory-check.html')
 await room.waitForFunction(()=>window.world)
 for(let j=0;j<43;j++){
 const t=48.5+(345+j*6-344)/264*3.68
 const neutral=await page.evaluate(t=>render(t,0),t)
 const stage=await room.evaluate(t=>{draw(t);return factoryScene.toDataURL('image/jpeg',.92).split(',')[1]},t)
 fs.writeFileSync(dir+'/neutral'+j+'.jpg',Buffer.from(neutral,'base64'))
 fs.writeFileSync(dir+'/hall'+j+'.jpg',Buffer.from(stage,'base64'))
 }
 return
 }
 let k=0
 for(const t of times.length?times:Array.from({length:28*24},(_,j)=>40+j/24)){
 const image=await page.evaluate(([t,i])=>window.render(t,i),[t,process.env.ACTOR?+process.env.ACTOR:t>=130&&t<=139?1:t>=171&&t<=172?2:0])
 fs.writeFileSync(dir+'/'+String(k++).padStart(4,'0')+'.jpg',Buffer.from(image,'base64'))
 }
 }finally{await b.close()}
})()
