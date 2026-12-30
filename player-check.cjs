const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium', args:['--enable-unsafe-swiftshader']});
  const base = process.argv[2] || 'http://localhost:4216/';
  const errors = [];
  try {
    const p = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
    const tap = selector=>p.tap(selector);
    const ready = () => p.waitForSelector('#config:enabled');
    const capture = async name=> {
      if(process.env.CAPTURE) await p.screenshot({path:process.env.CAPTURE+'/'+name+'.png'});
    };
    await p.goto(base+'#boss1');
    await ready();
    await capture('home');
    await tap('#heart');
    await tap('#musics');
    await capture('library');
    await tap('#faves');
    assert.equal(await p.locator('.album').count(),1);
    await tap('#faves');
    await p.fill('#searchMusic','attract');
    assert.equal(await p.locator('.album').count(),1);
    await p.selectOption('#gradeFilter','expert');
    await tap('.album');
    await p.waitForSelector('#sheetPlay:enabled');
    assert.equal(await p.inputValue('#difficulty'),'expert');
    assert.ok(await p.isDisabled('#experiences [data-experience=chrono]'));
    await tap('[data-mode=voyage]');
    await p.waitForSelector('#sheetPlay:enabled');
    assert.ok(await p.isHidden('#modes'));
    await tap('#standard');
    await p.waitForSelector('#sheetPlay:enabled');
    await tap('#experiences [data-experience=zen]');
    await tap('#trackSheet [data-close]');
    await p.reload();
    await ready();
    assert.equal(await p.inputValue('#song'),'attraction2');
    assert.equal(await p.innerText('#config').then(s=>s.toLowerCase()),'zen · expert · quad');
    await tap('#start');
    await p.waitForSelector('#pause');
    console.log('Library, favourites, Voyage, Zen OK');
    for(const mode of ['classic','chrono','live']) {
      await p.goto(base+'?check='+mode+'#boss1');
      await ready();
      await tap('#config');
      await tap('#experiences [data-experience='+mode+']');
      if(mode==='classic'){
        await capture('sheet');
        await p.setViewportSize({width:844,height:390});
        await capture('landscape');
      }
      await tap('#sheetPlay');
      await p.waitForSelector(mode==='classic'?'#pause':'#stage[data-mode='+mode+']:visible');
      console.log(mode,'OK');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})();
