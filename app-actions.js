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
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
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
let registration;
function register() {
  if (!workers) return Promise.resolve(null);
  return workers.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    const badge = () => update.classList.toggle('ready', !!reg.waiting);
    const watch = () => reg.installing?.addEventListener('statechange', badge);
    reg.addEventListener('updatefound', watch);
    workers.addEventListener('controllerchange', badge);
    watch();
    badge();
    return reg;
  }).catch(() => null);
}
registration = register();

function reached(worker, states) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(false), 60000);
    function finish(ok) {
      clearTimeout(timeout);
      worker.removeEventListener('statechange', check);
      if (ok) resolve();
      else reject(new Error('Update unavailable'));
    }
    function check() {
      if (states.includes(worker.state)) finish(true);
      else if (worker.state === 'redundant') finish(false);
    }
    worker.addEventListener('statechange', check);
    check();
  });
}

update.onclick = async () => {
  if (!workers) return show('Mise à jour', 'Ouvrez RIFT dans un navigateur compatible en HTTPS.');
  const status = show('Mise à jour', 'Recherche en cours…');
  update.disabled = true;
  try {
    const reg = (await registration) || (await (registration = register()));
    if (!reg) throw new Error('Registration failed');
    if (!reg.waiting && !reg.installing) await reg.update();
    const candidate = reg.waiting || reg.installing;
    if (candidate && reg.active) {
      status.textContent = 'Téléchargement de la nouvelle version…';
      await reached(candidate, ['installed', 'activating', 'activated']);
      // Closing the dialog cancels the reload if the player has started a run.
      if (!status.isConnected || !dialog.open) return;
      show('Mise à jour', 'Installation en cours…', false);
      const lock = event => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      dialog.addEventListener('cancel', lock, true);
      try {
        candidate.postMessage('APPLY_UPDATE');
        await reached(candidate, ['activated']);
        sessionStorage.wayUpdated = 'yes';
        location.reload();
      } finally {
        dialog.removeEventListener('cancel', lock, true);
      }
    } else {
      if (candidate) await reached(candidate, ['activated']);
      status.textContent = 'RIFT est à jour.';
    }
  } catch {
    if (dialog.open && (status.isConnected || !dialog.querySelector('button'))) {
      show('Mise à jour impossible', 'Vérifiez votre connexion, puis réessayez. Vos morceaux et vos records sont conservés.');
    }
  } finally {
    update.disabled = false;
  }
};

if (sessionStorage.wayUpdated === 'yes') {
  sessionStorage.removeItem('wayUpdated');
  show('Mise à jour terminée', 'RIFT est à jour. Vos morceaux et vos records sont conservés.');
}
