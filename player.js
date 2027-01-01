import {scores,directEvolution,evolutionKey} from './evolution134.js';
import {rails} from './phrases128.js';
import {chapters} from './parade133.js';
import { finales, shortSelected, stamp } from './formats.js';
import { medal } from './progression.js';

const $ = id => document.getElementById(id);
export const catalog = {
  boss1: [130, '2:27', 'Cyberpunk'],
  attraction2: [131, '2:46', 'Planant'],
  finalbattle: [136, '4:07', 'Épique'],
  roboticdancebattle: [129, '3:08', 'Groove'],
  myboy: [178, '3:22', 'Volcanique']
};
const experiences = {
  classic: ['Classique','Jouer la musique'],
  evolution: ['Évolution','Flow à sillages'],
  chrono: ['Chronofall','Courir en rythme'],
  zen: ['Zen','Se laisser porter'],
  live: ['Live','Réinventer la musique']
};
const pressed = (el,on) => el.setAttribute('aria-pressed',String(on));
const read = key => JSON.parse(localStorage.getItem(key) || '[]');
const normalize = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

export function setupPlayer({ tracks, setArt, stop, stats, themes }) {
  const song = $('song'), difficulty = $('difficulty'), sheet = $('trackSheet'), library = $('musicShelf');
  const favorites = new Set(read('riftFavorites'));
  const cards = new Map();
  let selected = directEvolution() || ['#evolution','#rails'].includes(location.hash) ? 'evolution' : !location.hash && Object.hasOwn(experiences,localStorage.riftExperience)
    ? localStorage.riftExperience : 'classic';
  let record = '',scoreKey='';
  const videos = () => {
    for (const [mode,button] of cards) {
      const video = button.querySelector('video');
      if(!video)continue;
      if (sheet.open && mode === selected && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        video.play().catch(()=>{});
      else video.pause();
    }
  };
  sheet.addEventListener('close',videos);
  document.addEventListener('visibilitychange',videos);
  for (const [mode,[title,description]] of Object.entries(experiences)) {
    const button = document.createElement('button');
    button.innerHTML = (mode==='evolution'?'':'<video muted loop playsinline preload="none" poster="cards/'+mode+'.webp" src="cards/'+mode+'.webm"></video>')+'<b>'+title+'</b><small>'+description+'</small>';
    if(mode==='evolution'){
      button.hidden=true;
    }
    button.dataset.experience = mode;
    button.onclick = () => {
      selected = localStorage.riftExperience = mode;
      refresh();
    };
    cards.set(mode,button);
    $('experiences').append(button);
  }
  const chapter=$('paradeChapter');

  chapter.onchange=refresh;
  const formats = document.querySelectorAll('.lengthChoice');
  for (const button of document.querySelectorAll('[data-length]')) button.onclick = () => {
    stop();
    localStorage.riftLength = button.dataset.length;
    song.dispatchEvent(new Event('lengthchange'));
  };
  function refresh() {
    const id = song.value, boss = id === 'boss1';
    const plan=scores[id];
    const attraction = !!plan || id==='attraction2';
    if(chapter.dataset.song!==id){
      chapter.dataset.song=id;
      chapter.replaceChildren(new Option('Parcours complet · '+catalog[id][1],''));
      const choices=plan?plan.rails.map(([t,key],i)=>[i,rails[key][0]+' · '+stamp(t)]):chapters;
      for(const [key,name] of choices)chapter.add(new Option(name,key));
    }
    const evo = cards.get('evolution');
    evo.hidden = !attraction && id!=='finalbattle';
    evo.lastChild.textContent=attraction?'Rails et billes · Duo':'Flow à sillages';
    if(selected==='evolution' && evo.hidden)selected='classic';
    const parade = selected==='evolution' && attraction;
    if (!boss && selected === 'chrono') selected = localStorage.riftExperience = 'classic';
    $('paradeOptions').hidden=!parade;
    const classic = selected === 'classic', chart = classic || selected === 'zen' || (selected==='evolution' && !parade);
    const voyage = difficulty.value === 'voyage';
    if (!voyage) localStorage.riftStandard = difficulty.value;
    for (const [mode,button] of cards) pressed(button,mode === selected);
    const chrono = cards.get('chrono');
    chrono.disabled = !boss;
    chrono.lastChild.textContent = boss ? 'Courir en rythme' : 'Sur Boss 1 uniquement';
    $('trackIndex').hidden = chart || parade;
    $('cover').querySelector('.timeBadge').textContent = chart && shortSelected()
      ? 'Courte · '+stamp(finales[id].duration) : catalog[id][1];
    for (const group of formats) {
      group.hidden = !chart;
      const [full,short] = group.children;
      full.textContent = 'Intégrale · '+catalog[id][1];
      short.textContent = 'Courte · '+stamp(finales[id].duration);
      pressed(full,!shortSelected());
      pressed(short,shortSelected());
    }
    $('arrangement').hidden = !chart;
    $('free').hidden = selected !== 'live';
    $('pilot').hidden = selected !== 'chrono';
    for (const key of ['train','travel','openMix','sample','learn'])
      $(key).hidden = !classic || (!boss && ['sample','learn'].includes(key));
    $('modes').hidden = voyage;
    pressed($('standard'),!voyage);
    pressed(sheet.querySelector('[data-mode=voyage]'),voyage);
    const label = experiences[selected][0];
    const hand = {quad:'Quad',0:'Duo',1:'Main droite','-1':'Main gauche'}[$('hand').value];
    $('config').dataset.experience = selected;
    $('config').textContent = parade ? 'Évolution · '+(chapter.value?chapter.selectedOptions[0].text:'Rails et billes · Duo') : chart ? [label,difficulty.selectedOptions[0].text,hand].join(' · ') : label;
    const high = Number(localStorage['stage.chrono80']);
    const silkBest=selected==='evolution'?Number(localStorage.getItem(plan?evolutionKey(id):parade?'rift.parade133.attraction2':'rift.sillages.v130.'+scoreKey)):0;
    $('best').textContent = selected==='evolution' ? (silkBest?'Record Évolution · '+silkBest.toLocaleString('fr-FR'):'Évolution · Aucun record') : classic ? (record || 'Aucun record') : selected === 'chrono'
      ? high ? 'Record · '+high.toLocaleString('fr-FR') : 'Aucun record' : 'Sans score';
    $('sheetTitle').textContent = $('studioTrack').textContent = song.selectedOptions[0].text;
    $('sheetMeta').textContent = 'MaDeC · '+$('metadata').textContent;
    setArt($('thumb'),song.selectedIndex);
    pressed($('heart'),favorites.has(id));
    videos();
  }
  function sync() {
    const pending = $('start').disabled;
    for (const id of ['train','sheetPlay','config','atelierTab','heart','musics','standard']) $(id).disabled = pending;
    sheet.querySelector('[data-mode=voyage]').disabled = pending;
    for (const btn of document.querySelectorAll('[data-length]')) btn.disabled = pending;
    $('sheetPlay').textContent = pending ? 'Chargement…' : '▶　JOUER';
  }
  new MutationObserver(sync).observe($('start'),{attributes:true,attributeFilter:['disabled']});
  sync();
  function openSheet() {
    stop();
    sheet.showModal();
    sheet.scrollTop = 0;
    videos();
  }
  $('config').onclick = openSheet;
  $('sheetPlay').onclick = () => {sheet.close(); $('start').click();};
  $('standard').onclick = () => {
    if (difficulty.value === 'voyage') {
      difficulty.value = localStorage.riftStandard || 'normal';
      difficulty.dispatchEvent(new Event('change'));
    }
  };
  $('atelierTab').onclick = () => { stop(); $('creation').showModal(); };
  for (const b of document.querySelectorAll('[data-close],#creation button,.extras button'))
    b.addEventListener('click',()=>b.closest('dialog').close(),true);
  $('start').addEventListener('click',()=>{
    localStorage.riftRecent = JSON.stringify([song.value,...read('riftRecent').filter(id=>id!==song.value)]);
  });
  function favorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    localStorage.riftFavorites = JSON.stringify([...favorites]);
    pressed($('heart'),favorites.has(song.value));
  }
  $('heart').onclick = () => favorite(song.value);
  const grade = $('gradeFilter');
  grade.add(new Option('Difficulté',''));
  for (const option of difficulty.options) if (option.value !== 'voyage') grade.add(option.cloneNode(true));
  grade.value = '';
  for (const mood of new Set(Object.values(catalog).map(c=>c[2]))) $('moodFilter').add(new Option(mood,mood));
  function albums() {
    const recent = read('riftRecent'), order = [...tracks];
    if ($('sortMusic').value) order.sort((a,b)=>[...recent,...tracks].indexOf(a)-[...recent,...tracks].indexOf(b));
    const query = normalize($('searchMusic').value.trim()), tempo = $('tempoFilter').value;
    const ratings = stats(), mode = grade.value || difficulty.value;
    const grid = $('albums');
    grid.replaceChildren();
    for (const id of order) {
      const i = tracks.indexOf(id), title = song.options[i].text, [bpm,length,mood] = catalog[id];
      if (!normalize(title+' MaDeC').includes(query) ||
        ($('faves').ariaPressed === 'true' && !favorites.has(id)) ||
        ($('moodFilter').value && $('moodFilter').value !== mood) ||
        (tempo && (tempo==='slow') !== (bpm<=131))) continue;
      const item = document.createElement('article');
      item.style.setProperty('--accent',themes[id]);
      const rank = medal(ratings,id,mode);
      item.innerHTML = '<button class="album"><span class="art"><span class="timeBadge">'+length+'</span></span><b>'+title+'</b><small>'+bpm+' BPM · '+mood+'</small><small>Classique · Zen · Live'+(id==='boss1'?' · Chronofall':'')+'</small><em>'+difficulty.querySelector('[value="'+mode+'"]').text+' · '+(rank || 'Non classé')+'</em></button><button class="like" aria-label="Favori '+title+'">♥</button>';
      setArt(item.querySelector('.art'),i);
      item.firstChild.onclick = () => {
        library.close();
        const change = id !== song.value || difficulty.value !== mode;
        song.value = id;
        difficulty.value = mode;
        if (change) song.dispatchEvent(new Event('change'));
        if (grade.value && !['classic','zen','evolution'].includes(selected)) selected = localStorage.riftExperience = 'classic';
        refresh();
        openSheet();
      };
      pressed(item.lastChild,favorites.has(id));
      item.lastChild.onclick = () => { favorite(id); albums(); };
      grid.append(item);
    }
    if (!grid.children.length) grid.textContent = 'Aucun titre pour ces filtres.';
  }
  $('musics').onclick = () => { stop(); albums(); library.showModal(); };
  $('faves').onclick = () => { pressed($('faves'),$('faves').ariaPressed !== 'true'); albums(); };
  library.oninput = albums;
  return key => {scoreKey=key;record = $('best').textContent;refresh();};
}
