import {readFileSync as file,writeFileSync as write} from 'node:fs';
import {stations} from '../../../stations91.js';
import {cues} from '../../../orch89-score.js';
import {station} from '../../../metropolis.js';
import {distance} from './mounts.mjs';

const dir='docs/orpheon91/';
const read=n=>JSON.parse(file(dir+n+'.json'));
const mounts=read('mounts'),rows=read('metrics');
const f=x=>+x.toFixed(5);
const labels={origin:'Origine monde (unités)',yaw:'Orientation de la racine (rad)',scale:'Échelle de la racine',relativeTranslation:'Translation relative (unités)',relativeRotation:'Rotation relative (rad)',relativeScale:'Échelle relative',relativeDepth:'Δz + ΔD (unités)'};
const coverage=parts=>parts.map(p=>p.seen).join('/');
const control=r=>'['+r.t+'](id/'+r.t+'-'+r.id+'.png)';
const lines=[
'# Orphéon · positions et surfaces visibles',
'',
'Le point de frappe du lourd à **70,94 s** est à **10,07 unités devant la caméra** au moment où le bras enjambe la voie. Le diamètre apparent du feutre change avec la profondeur. À **71,15 s**, la relève est encore très petite sur le deuxième massif. Le cadrage devient plus favorable en approchant de **73,92 s**. Pour le chef, le regard à **109,1981 s** est un mouvement du rig lointain, trop petit pour identifier une direction du regard sur le diagnostic réduit. La tour de cuivres est alors le sujet. Le visage devient lisible à la révélation.',
'',
'## Reproduction depuis la racine · Node 24',
'',
'~~~sh','node --test stations91.test.js viaduc91.test.js pont91.test.js','node docs/orpheon91/run/metrics.mjs mounts','node docs/orpheon91/run/metrics.mjs','~~~',
'',
'Les commandes ci-dessus lisent les exports locaux. Elles écrivent [les contrôles des poses fixes](mounts.json), [les mesures de surface détaillées](metrics.json), les vues d’identifiants et cette feuille. Les clichés sont des **projections de diagnostic**. Pour apprécier lumière et mouvement, consulter les prises du jeu, [le viaduc](viaduc.md) et [le pont](pont.md).',
'',
'## Conduite et visibilité par phrase',
'',
'Chaque horaire ouvre la passe d’identifiants sur le décor en perspective douce. Les colonnes donnent les pixels encore visibles après occultation dans l’ordre des pièces de la légende. Or, turquoise, violet, bleu correspondent aux pièces 1 à 4. Le rouge sombre indique les surfaces du sujet cachées. Le gris montre le relief des autres éléments. Les disques roses et bleus représentent les positions des notes Normal Duo et RIFT Quad. Un zéro signale une surface absente de cette projection. Quelques pixels suffisent à identifier une présence géométrique, sans garantir une lecture confortable.',
'',
'Les échantillons viennent du flux de rendu de `orchestraMesh`, avec les VAO, indices, joints de Blender, déports locaux, instances de la ville et variantes soumises. La rasterisation CPU réapplique la transformation du shader, son facteur de profondeur, la courbure, le roulis automatique, la plongée, le plan proche et le test de profondeur réciproque. Deux formats, 568 × 320 et 320 × 568, en doux puis stable. Jeu sans impulsion du joueur ni traction de portail. Le diagnostic ignore le brouillard, les halos, le texte et les traînées, traite comme solides les objets de fondu supérieur ou égal à 8 % et échantillonne les centres de pixels sans anticrénelage. Les mesures de notes utilisent les rayons des têtes de `incoming` et la position du Flow engagé de `target`, pas le pixel exact de chaque glyphe.',
'',
'| Master (s) | Machine · source | D(t) | Station du support | Pièces | Paysage doux | Portrait doux | Paysage stable | Portrait stable |',
'|---|---|---:|---:|---|---|---|---|---|',
...rows.map(r=>'| '+[control(r),r.id+' · '+r.source,f(r.player),f(r.station),r.labels.join('/'),...Object.values(r.views).map(v=>coverage(v.parts))].join(' | ')+' |'),
'',
'## Préparation, action et retour · paysage doux',
'',
'Les temps sont des secondes absolues. Pour les percussions la durée en millisecondes est le plateau nominal où le levier reste au contact dans `orch89.js` avant le rebond. Le contact observé est borné par les échantillons où le feutre et la peau ont chacun au moins un pixel visible. Le seuil ne renseigne ni sur la continuité entre échantillons ni sur la perception humaine. Pour les autres familles, la fenêtre donne les instants inspectés avant et après le repère musical. Le retour ne désigne alors pas une fin de tenue. Les durées et accords du pupitre sont conservés dans le champ `attack` du JSON.',
'',
'Le repère XYZ est le pivot de la peau, ou celui de la première pièce repérée dans les autres cas. Pour le sommier, le mouvement du registre précède le premier accord. Les coordonnées sont transversales, verticales et longitudinales développées. Les occultations et les recouvrements avec les notes indiquent des pixels au repère. Les intervalles indiquent les premier et dernier échantillons de la fenêtre avec la pièce active visible. Les trois contrôles « avant · pendant · après » peuvent donc révéler des occultations partielles même lorsque la fenêtre est longue.',
'',
'| Repère | Avant → après | Plateau (ms) · observé | XYZ | Visible entre | Cachés | Sous notes Normal / RIFT | Relais |',
'|---|---|---|---|---|---:|---:|---|',
...rows.map((r,i)=>{
  const v=r.views.H;
  const drum=r.labels[1]==='peau';
  function visible(q){
    const p=q.parts;
    if(drum)return p[0].seen&&p[1].seen;
    if(r.id==='maestro')return p[1].seen||p[2].seen;
    return p[r.source==='register'?1:0].seen;
  }
  const inFrame=r.frames.filter(visible);
  const range=a=>a.length?a[0].t+' → '+a.at(-1).t:'hors champ';
  const contact=inFrame.filter(q=>q.t>=r.t&&q.t<=r.t+r.contact+1e-6);
  const parts=v.parts;
  const sum=k=>parts.reduce((s,p)=>s+p[k],0);
  const next=rows.slice(i+1).find(q=>q.t>r.t&&q.id!==r.id&&q.id!=='maestro');
  return '| '+[r.t,range(r.frames),drum?f(1000*r.contact)+' · '+range(contact):'—',v.xyz?.join(', ')??'—',range(inFrame),sum('frame')-sum('seen'),sum('normal')+' / '+sum('rift'),r.t===22.47?'rotonde 22.49':next?.id??'repos'].join(' | ')+' |';
}),
'',
'À 70,94 s le dessus du bras échappe déjà au cadre. À 131,6 s la caméra arrive sous l’avant-bras et le visage a quitté le champ. Les tests de franchissement sont distincts des projections. Le coude hors champ ne prouve ni le passage ni son absence. Les visibilités du feutre, de la peau et de la hampe sont mesurées indépendamment. À 58,94 s en portrait stable, le feutre peut sortir du cadre avant sa peau. Le contact amont retenu sur les quatre écrans est celui de 56,17 s.',
'',
'## Contrôle des ancrages',
'',
'La passe rejoue tout le morceau à '+mounts.fps+' Hz et alterne les rapports d’écran, les profils et les variantes compactes. Elle compare la profondeur brute envoyée par chaque placement à S − D(t), avant multiplication par 0,82 ou 1,24. La variation entre première et dernière soumission doit également compenser la distance parcourue. Pour chaque base, la transformation soumise est appliquée puis inversée sur les joints fixes précédant les articulations. Les pivots mobiles restent exclus de la comparaison au repos. Sur les ouvrages où socle et pied sont fusionnés dans le joint racine, le test porte sur ce joint unique. Les tolérances, 0,00002 en position, 0,0000002 en angle et échelle du support et 10⁻¹⁰ pour le calcul relatif, couvrent la transmission Float32 à plusieurs centaines d’unités et le calcul inverse en Float64. Le contrôle ne mesure pas l’erreur de quantification des sommets, exportés au millième.',
'',
'| Mesure | Max | Objet | t (s) |','|---|---:|---|---:|',
...Object.entries(mounts.best).map(([k,v])=>'| '+[labels[k],v.error.toExponential(6),v.id,f(v.t)].join(' | ')+' |'),
'',
'### Implantation permanente des assemblages',
'',
'Pour les ouvrages, le tableau `trace` de `mounts.json` échantillonne à 2 Hz le temps, la profondeur relative, les coordonnées du support en paysage doux et le cosinus entre sa normale avant et la direction du joueur. Les coordonnées projetées passent à `null` derrière le plan proche. Ce contrôle de perspective est indépendant de la passe de surfaces. Les bornes indiquent les soumissions au rendu, y compris les déports arrière et les fondus lointains. Les travées de voie sont détaillées dans le JSON. Les dates ne pilotent jamais les coordonnées des assises.',
'',
'| Identifiant | Support Blender | x, y, S | Échelle | Lacet rad | Demi-portée | Première → dernière soumission |',
'|---|---|---|---:|---:|---:|---|',
...stations.filter(p=>p.kind!=='rail').map(p=>{
 const q=mounts.stations.find(s=>s.id===p.id);
 return '| '+[p.id,p.pack+' · '+p.kind,[p.x,p.y,f(p.z)].join(', '),p.r,p.yaw,p.span,f(q.start)+' → '+f(q.end)].join(' | ')+' |';
}),
'',
'### Distance historique et voie développée',
'',
'| Master (s) | Station | D(t) |','|---:|---:|---:|',
...[0,4.4685,22.47,22.49,35.383,37.2345,42.7653,51,53,56.17,58.94,60,66,68.17,70.94,71.15,72.32,74.3697,76.4,77,88.89,109.1981,118,122.15,125.86,129.53,131.6,135,147.45351].map(t=>'| '+[t,f(station(t)),f(distance(t))].join(' | ')+' |'),
'',
'### Sources musicales',
'',
'La banque mécanique contient '+Object.entries(cues).map(([k,a])=>k+' × '+a.length).join(', ')+'. Les commandes de cette banque sont en secondes du master. Les numéros du clavier désignent les leviers. Les bits des cuivres codent des positions de piston stylisées. Les attaques de `ensemble.js` sont en millisecondes, celles de `orchestra.json` utilisées par `mallet` en centièmes. Le mouvement urbain est échantillonné à 25 Hz. Les positions des mécanismes sont reconstruites à chaque accès, sans décalage supplémentaire.',
'',
'Le choc à 22,47 s précède la propagation de la rotonde de 20 ms. Le relais du lourd à l’agile dure 210 ms. Les quatre commandes de haubans à 74,3697 s et la frappe agile à 74,39 s sont à 20,3 ms d’intervalle. Les maintiens des cuivres à 79,6981 et 81,547 s se recouvrent jusqu’à 83,3963 s. Les attaques de basse à 125,8432 et 129,5306 s et les attaques de synthé à 125,929 et 129,535 s restent distinctes des ordres et des frappes. La transmission du mécanisme à l’autre rive ajoute 180 ms à la commande de synthé de 129,535 s. Le dernier maintien de basse à 140,6092 s court jusqu’à 144,2913 s, au-delà de l’attaque brève de 144,033 s.',
''];
write(dir+'placement.md',lines.join('\n'));
