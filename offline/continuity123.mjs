import fs from 'node:fs';
import {route} from '../flight119.js';
import {createScore} from '../score100.js';
const d=JSON.parse(fs.readFileSync('tracks/myboy/sync.json')),score=createScore(d);
const marks=[
 ['nappe','basalte','paroi gauche'],
 ['guitare','premiers battements des lames','voûte'],
 ['voix','tension de la paupière','œil à gauche'],
 ['voix','regard','pupille'],
 ['voix','ouverture et suivi','passage près de l’œil'],
 ['voix','réponse haute','dessus'],
 ['voix','réponse basse','dessous'],
 ['basse','cendres ascendantes','interstices du sol'],
 ['guitare','fracture','plancher puis parois'],
 ['percussion','bascule de plaques','puits'],
 ['guitare','contre-rotation','crocs opposés'],
 ['voix','rideau de feu','brèche de ciel'],
 ['voix','passage de la mère','aile en haut'],
 ['voix','chemin de chaînes','maillons proches'],
 ['guitare','contraction','cou et attaches'],
 ['guitare','contact du bec et onde','épaules et couverture de plumes'],
 ['chœurs','oiseaux','sortie de galerie'],
 ['nappe','chambre noyée','double inversé'],
 ['clavier','frémissement','miroir'],
 ['guitare','soulèvement','plaques du lac'],
 ['guitare','retournement','quatre galeries'],
 ['solo','conduite des facettes','plume guide'],
 ['solo','bris de symétrie','double hélice'],
 ['basse','ouverture du cœur','valves'],
 ['voix','apaisement','tête'],
 ['voix','flamme','du front au regard'],
 ['guitare','éclosion','ailes du joueur'],
 ['basse','dernière tension','ancrages'],
 ['guitare','rupture et poussée','couronne et cheminée'],
 ['voix','réponse','profil en vol'],
 ['chœurs','silhouette','nuée'],
 ['guitare','éruption','crête en avant'],
 ['guitare','ouverture à l’aube','flancs'],
 ['nappe','deux ombres','nuages'],
 ['voix','dernier regard et mue','ailes puis tête'],
 ['nappe','héritage','plume et ombre unique'],
 ['fin','tenue','ombre']
];
const doc=['# Conduite visuelle V123','',
'Les sources indiquent le rôle de mise en scène. Les repères ne sont pas tous des attaques isolées. Les bornes de préparation et de retour délimitent les fenêtres de lecture entre deux repères. Les contacts instrumentaux détaillés figurent dans la table suivante.','',
'| Préparer (s) | Repère (s) | Source | Suite du mouvement | Cadre | Relais (s) |',
'|---:|---:|---|---|---|---:|'];
d.cues.forEach(({tMs},i)=>{
 const t=tMs/1000;
 doc.push('| '+[Math.max(0,t-.55).toFixed(3),t.toFixed(3),...marks[i],((d.cues[i+1]?.tMs??202560)/1000).toFixed(3)].join(' | ')+' |');
});
doc.push('','## Accents de guitare analysés','','| s | Force | Position de caméra XYZ |','|---:|---:|---|');
for(const {ms,force} of score.accents)doc.push('| '+[ms/1000,force.toFixed(3),route(ms/1000).slice(0,3).map(n=>n.toFixed(2)).join(', ')].join(' | ')+' |');
fs.writeFileSync('docs/myboy/phoenix/123/conduite.md',doc.join('\n')+'\n');
