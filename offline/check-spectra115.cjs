// Run with Playwright & Chromium against localhost or the published Pages URL.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    headless: !process.env.MESA,
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: process.env.MESA
      ? ['--use-gl=angle', '--use-angle=gl', '--disable-gpu-sandbox', '--ignore-gpu-blocklist']
      : ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: {width:390,height:844}, hasTouch:true, isMobile:true });
    const errors=[];
    p.setDefaultTimeout(90000);
    p.on('pageerror', e=>errors.push(String(e)));
    p.on('console', m=>{
      if(/Shader Error|INVALID_|RIFT •|GL_INVALID|GL_FRAMEBUFFER/.test(m.text())) errors.push(m.text());
    });
    await p.addInitScript(()=>{
      sessionStorage.riftIdent='1';
      localStorage.riftPiano='off';
      localStorage.riftCamera26='stable';
      localStorage.riftGraphics='standard';
    });
    await p.goto(process.argv[2]||'http://localhost:4798/');
    await p.waitForFunction(()=>navigator.serviceWorker.controller&&!document.querySelector('#bootUpdate').open);
    await p.waitForSelector('#start:enabled');
    await p.evaluate(()=>{if(headphones.open)headphones.close()});
    const names=['Boss 1','Attraction 2','Final Battle Drop'];
    const ids=['boss1','attraction2','finalbattle'];
    for(let i=0;i<3;i++){
      await p.tap('#musics');
      await p.locator('#albums .album').filter({hasText:names[i]}).tap();
      await p.waitForFunction(id=>song.value===id&&!document.querySelector('#sheetPlay').disabled,ids[i]);
      await p.tap('#sheetPlay');
      await p.waitForSelector('#pause:visible');
      const read=()=>p.evaluate(()=>{
        const gl=document.querySelector('#voyage').getContext('webgl2');
        const program=gl.getParameter(gl.CURRENT_PROGRAM);
        const loc=program&&gl.getUniformLocation(program,'optics');
        return loc?Array.from(gl.getUniform(program,loc)):[];
      });
      await p.waitForTimeout(4300);
      const optics=await read();
      console.log(names[i],optics,await p.locator('#buildLabel').textContent(),errors);
      assert.deepEqual(optics.slice(0,2),[i+1,1]);
      for(let j=0;j<6;j++){
        await p.touchscreen.tap(j%2?100:290,580);
        await p.waitForTimeout(200);
      }
      await p.tap('#pause');await p.tap('#resume');
      await p.waitForSelector('#pause:visible');
      await p.waitForTimeout(1600);
      assert.deepEqual((await read()).slice(0,2),[i+1,1]);
      await p.tap('#pause');await p.tap('#exit');
      await p.waitForSelector('#start:enabled');
      assert.deepEqual(errors,[]);
    }
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
