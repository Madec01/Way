const fs = require('fs'),
  path = require('path'),
  http = require('http');
const { chromium } = require('playwright');
module.exports = async function run(action, dir, inject = false, worker = false) {
  let root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    let url = decodeURIComponent(req.url.split('?')[0]);
    let file = path.resolve(root, '.' + url + (url.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + '/') || !fs.existsSync(file)) {
      res.writeHead(404);
      res.end();
      return;
    }
    const mime =
      {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.json': 'application/json',
        '.css': 'text/css',
        '.webmanifest': 'application/manifest+json',
        '.mp3': 'audio/mpeg',
        '.woff2': 'font/woff2',
        '.webp': 'image/webp',
        '.png': 'image/png',
        '.webm': 'video/webm',
      }[path.extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
    if (inject && url === '/rift.js')
      return res.end(
        fs.readFileSync(file) +
          '\nwindow.probe={shelf,previewTunnel,report,render,choose,select,hand,solo,start,home,record,showBest,target,directionAngle,results,get session(){return session},get level(){return current},get state(){return state},get clock(){return clock},get openExperience(){return openExperience}};'
      );
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: process.env.CPU_ONLY
      ? ['--disable-gpu', '--autoplay-policy=no-user-gesture-required']
      : [
          '--ignore-gpu-blocklist',
          '--use-gl=angle',
          '--use-angle=gl-egl',
          '--disable-software-rasterizer',
          '--enable-precise-memory-info',
          '--autoplay-policy=no-user-gesture-required',
        ],
  });
  const ctx = await browser.newContext({
    viewport: { width: 455, height: 265 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: worker ? 'allow' : 'block',
  });
  const errors = [];
  ctx.on('page', page => {
    page.on('pageerror', e => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on('response', r => {
      if (r.status() >= 400 && !r.url().includes('favicon')) errors.push([r.status(), r.url()]);
    });
    page.on('console', m => {
      if (m.type() === 'error' && !m.text().includes('favicon')) console.warn(m.text().slice(0, 125));
    });
  });
  ctx.setDefaultTimeout(160000);
  try {
    await action(ctx, origin, newdir => (root = path.resolve(newdir)), errors);
  } finally {
    await browser.close();
    server.close();
  }
};
