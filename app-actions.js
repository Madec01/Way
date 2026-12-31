import { release } from './release.js';
const install = document.querySelector('#install');
const update = document.querySelector('#update');
const dialog = document.querySelector('#app-dialog');
const standalone = matchMedia('(display-mode: standalone)');
let promptEvent;
let installed = navigator.standalone === true;

function show(title, text, close = true) {
  const h = document.createElement('h2');
  const p = document.createElement('p');
  h.textContent = title;
  p.textContent = text;
  p.role = 'status';
  dialog.replaceChildren(h, p);
  if (close) {
    const back = document.createElement('button');
    back.textContent = 'Retour';
    back.className = 'primary';
    back.onclick = () => dialog.close();
    dialog.append(back);
  }
  if (!dialog.open) dialog.showModal();
  return p;
}

function refreshInstall() {
  const done = installed || standalone.matches;
  install.disabled = done;
  if (done) install.textContent = '✓ Installé';
  else if (!install.querySelector('svg')) install.textContent = 'Installer RIFT';
}
refreshInstall();
standalone.addEventListener('change', refreshInstall);
window.addEventListener('appinstalled', () => {
  installed = true;
  promptEvent = null;
  refreshInstall();
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  promptEvent = event;
  installed = false;
  refreshInstall();
});

function instructions() {
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  show(
    'Installer RIFT',
    ios
      ? 'Dans Safari, ouvrez Partager, choisissez « Sur l’écran d’accueil », puis « Ajouter ».'
      : 'Ouvrez cette page directement dans Chrome. Touchez ⋮ puis « Ajouter à l’écran d’accueil » et « Installer ». Si vous êtes dans une autre application, utilisez son menu pour ouvrir le lien dans Chrome.'
  );
}

install.onclick = async () => {
  if (!promptEvent) return instructions();
  const request = promptEvent;
  promptEvent = null;
  try {
    await request.prompt();
    await request.userChoice;
  } catch {
    instructions();
  }
};

const workers = navigator.serviceWorker;
const snapshots = new WeakMap();
let registration;
const label = document.querySelector('#buildLabel');
if (label) label.textContent = 'Version ouverte · ' + release;
let stale = false;
function reloadGame() {
  const status = show(
    'Nouvelle version prête',
    'Cette fenêtre utilise encore RIFT ' + release + '. Recharge le jeu pour appliquer la mise à jour.'
  );
  const button = document.createElement('button');
  button.textContent = 'Recharger RIFT';
  button.onclick = () => location.reload();
  status.after(button);
}
function upToDate(title) {
  if (stale) return reloadGame();
  show(title, 'RIFT est à jour. Version ' + release + ' · Vos morceaux et vos records sont conservés.');
  if (label) {
    const launch = document.createElement('button');
    launch.textContent = 'Ouvrir Chronofall';
    launch.onclick = () => location.assign('./#chrono');
    dialog.querySelector('p').after(launch);
  }
}
const percent = data => Math.floor((data.done * 100) / data.total);

function meter(status) {
  const panel = document.createElement('div');
  panel.className = 'updateMeter';
  panel.innerHTML = `<div class="meterTop"><span></span><b></b></div>
    <progress aria-label="Fichiers téléchargés"></progress><div class="meterBottom"></div>`;
  status.after(panel);
  const bar = panel.querySelector('progress');
  return (step, data) => {
    panel.querySelector('span').textContent = ['Recherche', 'Téléchargement', 'Installation'][step - 1];
    panel.querySelector('b').textContent = data ? percent(data) + ' %' : '…';
    panel.querySelector('.meterBottom').textContent =
      'Étape ' + step + ' sur 3' + (data ? '  ·  ' + data.done + ' / ' + data.total + ' fichiers' + (data.reused ? ' · ' + data.reused + ' en cache' : '') : '');
    if (data) {
      bar.max = data.total;
      bar.value = data.done;
    } else bar.removeAttribute('value');
  };
}

function register() {
  if (!workers) return Promise.resolve(null);
  return workers
    .register('./sw.js', { updateViaCache: 'none' })
    .then(reg => {
      const badge = () => {
        const data = snapshots.get(reg.installing);
        update.classList.toggle('ready', stale || !!reg.waiting);
        update.toggleAttribute('data-loading', !!data);
        update.style.setProperty('--done', data ? percent(data) + '%' : '0%');
        update.textContent = stale
          ? 'Recharger RIFT'
          : data
            ? 'Téléchargement · ' + percent(data) + ' %'
            : reg.waiting
              ? 'Installer la mise à jour'
              : 'Mettre à jour · ' + release;
      };
      const watch = () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', badge);
        worker.postMessage('WATCH_UPDATE');
      };
      workers.addEventListener('message', e => {
        if (e.data?.type === 'RIFT_VERSION' && e.source === workers.controller) {
          const current = /^way-run-(\d+)$/.exec(e.data.version);
          stale = !!current && 'V' + current[1] !== release;
          if (stale && label) label.textContent = 'Version ouverte · ' + release + ' · Rechargement nécessaire';
          badge();
          return;
        }
        if (e.data?.type !== 'RIFT_PROGRESS' || e.source !== reg.installing) return;
        snapshots.set(e.source, e.data);
        badge();
      });
      reg.addEventListener('updatefound', watch);
      const verify = () => workers.controller?.postMessage('RIFT_VERSION');
      workers.addEventListener('controllerchange', verify);
      window.addEventListener('pageshow', verify);
      verify();
      watch();
      badge();
      return reg;
    })
    .catch(() => null);
}
registration = register();

function reached(worker, states, onProgress) {
  return new Promise((resolve, reject) => {
    let timeout;
    function finish(ok) {
      clearTimeout(timeout);
      worker.removeEventListener('statechange', check);
      workers.removeEventListener('message', receive);
      if (ok) resolve();
      else reject(new Error('Update unavailable'));
    }
    function check() {
      if (states.includes(worker.state)) return finish(true);
      if (worker.state === 'redundant') return finish(false);
      clearTimeout(timeout);
      timeout = setTimeout(() => finish(false), 90000);
    }
    function receive(e) {
      if (e.data?.type !== 'RIFT_PROGRESS' || e.source !== worker) return;
      onProgress(e.data);
      check();
    }
    worker.addEventListener('statechange', check);
    if (onProgress) workers.addEventListener('message', receive);
    check();
  });
}

update.onclick = async () => {
  if (stale) return reloadGame();
  if (!workers) return show('Mise à jour', 'Ouvrez RIFT dans un navigateur compatible en HTTPS.');
  const status = show('Mise à jour', 'Recherche d’une nouvelle version…');
  const paint = meter(status);
  paint(1);
  update.disabled = true;
  try {
    const reg = (await registration) || (await (registration = register()));
    if (!reg) throw new Error('Registration failed');
    if (!reg.installing) {
      try {
        await reg.update();
      } catch (error) {
        if (!reg.waiting) throw error;
      }
    }
    const candidate = reg.installing || reg.waiting;
    if (!candidate) {
      if (dialog.open && status.isConnected) upToDate('Mise à jour');
      return;
    }
    const replacing = !!reg.active;
    status.textContent = 'Préparation des fichiers de RIFT…';
    paint(2, snapshots.get(candidate));
    await reached(candidate, ['installed', 'activating', 'activated'], data => paint(2, data));
    // Closing the dialog leaves the new worker waiting for the next launch.
    if (!status.isConnected || !dialog.open) return;
    dialog.querySelector('button').remove();
    status.textContent = 'Fichiers prêts. Activation de RIFT…';
    paint(3);
    const lock = event => event.preventDefault();
    dialog.addEventListener('cancel', lock);
    try {
      if (replacing) candidate.postMessage('APPLY_UPDATE');
      await reached(candidate, ['activated']);
      if (replacing) {
        sessionStorage.wayUpdated = 'yes';
        location.reload();
      } else upToDate('Installation terminée');
    } finally {
      dialog.removeEventListener('cancel', lock);
    }
  } catch {
    if (dialog.open && status.isConnected) {
      show(
        'Mise à jour impossible',
        'Vérifiez votre connexion et l’espace disponible. Vos morceaux et vos records sont conservés.'
      );
      const retry = document.createElement('button');
      retry.textContent = 'Réessayer';
      retry.onclick = () => update.click();
      dialog.append(retry);
    }
  } finally {
    update.disabled = false;
  }
};

const manualRestart=sessionStorage.wayUpdated==='yes';
if (sessionStorage.wayUpdated === 'yes') {
  sessionStorage.removeItem('wayUpdated');
  upToDate('Mise à jour terminée');
}

// This dialog owns the launch until the current cache is known to be usable.
// Once dismissed, no delayed network callback may reload a running game.
async function startup(){
  const panel=document.querySelector('#bootUpdate');
  const status=document.querySelector('#bootStatus');
  const skip=document.querySelector('#bootContinue');
  const ready=()=>document.dispatchEvent(new Event('rift-ready'));
  if(!workers || !navigator.onLine || manualRestart)return ready();
  const paint=meter(status);
  const started=performance.now();
  let timer, slow, finished=false, applying=false;
  function timeout(ms){
    clearTimeout(timer);
    timer=setTimeout(()=>finish('Connexion trop lente · '+release),ms);
  }
  function finish(message){
    if(finished)return;
    finished=true;
    clearTimeout(timer);
    clearTimeout(slow);
    skip.hidden=true;
    status.textContent=message;
    panel.querySelector('.updateMeter').hidden=true;
    setTimeout(()=>{
      panel.close();
      ready();
    },Math.max(350,800-(performance.now()-started)));
  }
  panel.oncancel=e=>{
    e.preventDefault();
    if(!applying)finish('Ouverture de RIFT · '+release);
  };
  skip.onclick=()=>finish('Ouverture de RIFT · '+release);
  // The opening owns the screen on a normal launch. Deep links and
  // same-session reloads keep the standalone update dialog.
  const entrance=document.getElementById('studioIdent');
  if(!entrance.open) panel.showModal();
  status.textContent='Recherche de mises à jour…';
  paint(1);
  timeout(entrance.open?16000:8000);
  slow=setTimeout(()=>{if(!applying)skip.hidden=false},4500);
  try{
    const reg=await registration;
    if(finished)return;
    if(!reg)throw Error('Registration failed');
    if(!reg.installing&&!reg.waiting)await reg.update();
    if(finished)return;
    const candidate=reg.installing||reg.waiting;
    if(candidate){
      status.textContent=reg.active?'Téléchargement de la mise à jour':'Préparation du jeu hors connexion';
      const progress=data=>{
        if(finished)return;
        timeout(20000);
        paint(2,data);
      };
      progress(snapshots.get(candidate));
      await reached(candidate,['installed','activating','activated'],progress);
      if(finished)return;
      applying=true;
      skip.hidden=true;
      timeout(12000);
      status.textContent='Installation de RIFT…';
      paint(3);
      // Tiny patches can finish while Chromium is still serving startup imports.
      // Give those requests time to settle before replacing the active worker.
      if(reg.active)await new Promise(resolve=>setTimeout(resolve,650));
      if(candidate.state==='installed')candidate.postMessage('APPLY_UPDATE');
      await Promise.all([reached(candidate,['activated']),new Promise(resolve=>setTimeout(resolve,480))]);
    }
    if(finished)return;
    // A worker can take control before registration resolves. Compare the
    // running build to the release actually served by the active cache.
    if(workers.controller){
      const response=await fetch('./release.js',{cache:'no-store'});
      const version=/export const release = '([^']+)'/.exec(await response.text())?.[1];
      if(finished)return;
      if(!version)throw Error('Missing version');
      if(version!==release){
        if(sessionStorage.riftReloadTarget===version)return finish('Rechargement nécessaire · '+version);
        sessionStorage.riftReloadTarget=version;
        clearTimeout(timer);
        clearTimeout(slow);
        if(entrance.open && entrance.dataset.phase==='studio'){
          await Promise.race([new Promise(resolve=>entrance.addEventListener('tunnel',resolve,{once:true})),
                              new Promise(resolve=>document.addEventListener('visibilitychange',resolve,{once:true})),
                              new Promise(resolve=>setTimeout(resolve,12700))]);
        }
        if(entrance.open)entrance.dispatchEvent(new Event('save-pulse'));
        location.reload();
        return;
      }
    }
    sessionStorage.removeItem('riftReloadTarget');
    finish('RIFT est à jour · '+release);
  }catch{
    finish('Mise à jour indisponible · '+release);
  }
}
startup();
