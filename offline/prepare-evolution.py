"""Rebuild the editorial cues, always in absolute master seconds. No audio decoding."""
from pathlib import Path
import json

root = Path(__file__).resolve().parents[1]
tracks = ['finalbattle','attraction2','boss1','myboy','roboticdancebattle']

def inventory(track):
    def read(name):
        return json.loads((root/'tracks'/track/(name+'.json')).read_text())
    world, book = read('voyage.rift'), read('voices')
    digest = world['audio']['sha256']
    assert digest == book['sha256']
    events = {}
    def add(key,t,ref,p=None):
        events.setdefault(key,{})[t]=(ref,p)
    for cue in world['fx']:
        if cue['type']=='drop': add('drop',cue['time'],'fx:drop')
    for page in ['normal','expert','rift']:
        for note in book['charts'][page]['notes']:
            stem = note.get('instrument', note.get('source','?'))
            if note['kind']=='hold' and page=='normal':
                add('held',note['time'],note['sourceId'])
                add('release',note['end'],note['sourceId']+':end')
            if track!='boss1':continue
            add(stem,note['time'],note['sourceId'])
            for i,f in enumerate(note.get('ribbonAccents',[])):
                add(stem,note['time']+f*(note['end']-note['time']),note['sourceId']+':accent:'+str(i))
    if track in tracks[:2]:
        score=read('instruments')
        assert score['audio']['sha256']==digest
        for stem in score['sources']:
            for e in stem['events']:
                if e['type'] in ('note','onset'):
                    add(stem['id'],round(e['time']+stem['offset'],6),e['id'],e.get('pitch'))
    elif track in tracks[-2:]:
        score=read('sync')
        assert digest==score['master']['sha256']
        for k,notes in score['midi'].items():
            for i,(ms,end,pitch,*_) in enumerate(notes):
                add(k,ms/1000,k+':'+str(i),pitch)
    else:
        score=read('orchestra')
        assert digest==score['master']
        for k in ['drums','kicks']:
            for i,(cs,*_) in enumerate(score[k]):add('orch-'+k,cs/100,'orchestra:'+k+':'+str(i))
    return events

# Cues are hand-scored motifs, NOT a repeating density mask.
scores = {}
def begin(track):
    global events, cues
    events=inventory(track)
    cues=scores[track]=[]

def cue(kind,side,stem,times,why,**variant):
    stamps=[]
    for key,desired in zip(stem.split() if ' ' in stem and stem not in events else [stem]*len(times),times):
        t=min(events[key],key=lambda t:abs(t-desired))
        if abs(t-desired)>.16:raise ValueError((key,desired,t))
        stamps.append([t,key,events[key][t][0]])
    assert len(stamps)==len(times)
    assert all(b[0]-a[0]>=.27 for a,b in zip(stamps,stamps[1:]))
    cues.append(dict(evo=kind,side=side,attacks=stamps,reason=why,**variant))

begin('finalbattle')
cue('flowPulse',1,'strings-midi',[78.7503,79.5213,80.5159,81.0627,82.6099,83.3804],'Cordes en paliers, retenir la remontée après la suspension')
cue('pulse',-1,'synth-midi',[3.65,4.31,4.97],'Trois appuis du motif initial, appel, reprise et retour',)
cue('magnetic',-1,'bass-midi',[65.09,65.97,66.85,67.73,68.62],'Ostinato grave, deux pompages sur les têtes de cellule')
cue('bounce',1,'bass-midi synth-midi bass-midi synth-midi',[72.15,72.47,73.03,73.48],'Basse puis contrechant aigu, relance syncopée')
cue('orbital',-1,'strings-midi',[29.005,31.87],'Tour du motif de cordes, retour au registre grave',turns=.5)
cue('orbital',1,'strings-midi',[93.1823,97.7087],'Reprise circulaire, alternance de deux notes',turns=-1)
cue('breach',-1,'drums drop',[61.008,63.658],'Prendre le roulement, libérer sur la première rupture')
cue('breach',-1,'percussion drop',[181.008,183.658],'Pulsation sous le chœur puis retour du synthé')
# Additional compositions
cue('free',1,'vocals-midi',[14.2341,16.0159,17.7811,19.5526],'Grands intervalles de la première voix')
cue('charge',-1,'held release',[21.3021,25.0674],'Relâcher au retrait de la basse tenue')
cue('wave',-1,'vocals-midi strings-midi strings-midi strings-midi strings-midi',[49.5415,50.5156,51.6151,52.8284,54.6878],'La ligne chantée se fond dans le mouvement des cordes',parallel=False)
cue('cross',-1,'drop',[104.904],'Reprise de la batterie, ouverture',angles=['left','right'])
cue('vibrato',-1,'synth-midi',[116.1511,116.594,117.0365,117.4744,117.9171,118.3591,118.8025,119.2401,119.6823],'Alternance des octaves du synthé',vertical=False)
cue('wave',-1,'strings-midi',[142.2658,143.1514,144.0315,144.9165,145.7966,146.5733],'Cordes en ascension, cette fois ensemble',parallel=True)
cue('pulse',-1,'synth-midi',[186.0785,186.411,186.7394,187.073],'Pré-réponse rapide à gauche',limit=3)
cue('pulse',1,'synth-midi',[188.0676,188.7288,189.3902],'Rappel du rythme initial dans un registre plus haut')
cue('impact',-1,'drop',[194.248],'Double ponctuation après la tenue de basse')
cue('free',-1,'vocals-midi',[203.3021,203.9687,204.8539,206.6194],'Réponse vocale de la main opposée')
cue('cross',-1,'drop',[223.808],'Relance vers le chœur final',angles=['up-left','up-right'])
cue('orbital',1,'backing-vocals-midi',[231.3175,235.7288],'Descente cadentielle du chœur',turns=2,limit=2,spiral=True)
cue('charge',1,'held release',[240.2029,242.1826],'Résolution du clavier avant la basse finale')

begin('attraction2')
cue('pulse',-1,'synth-midi',[11.283,11.7413,12.1996],'Répétition sur la même hauteur')
cue('flowPulse',1,'synth-midi',[48.0329,48.9492,49.8664,50.7885],'Retour à la tonique du motif de synthé')
cue('impact',-1,'drop',[56.076],'Premier changement de tableau')
cue('magnetic',-1,'bass-midi',[59.0672,60.4427,61.8229],'Grave, changement de registre et détente')
cue('wave',-1,'synth-midi',[90.7617,91.7984,92.8294,93.9811],'Deux registres imbriqués du synthé',parallel=False)
cue('cross',-1,'drop',[103.864],'Compression sur le retour du motif',angles=['right','left'])
cue('bounce',-1,'drums synth-midi drums synth-midi',[115.11016,115.8035,116.23766,116.9496],'Synthé en réponse à la batterie')
cue('vibrato',1,'synth-midi',[125.22,125.6783,126.1426,126.6004],'Contretemps de la montée',vertical=True)
cue('vibrato',-1,'synth-midi',[129.356,129.8196,130.1631,130.7359,131.1941,131.6531],'Réponse du synthé en inversion',vertical=False,limit=3)
cue('breach',-1,'drums drop',[145.65297,147.968],'Serrer après le relais, ouvrir la dernière scène')
cue('free',1,'synth-midi',[151.4025,152.4391,153.3562,154.6217],'Trois sauts de registre au retour du thème')

begin('boss1')
cue('free',1,'strings',[12.177,13.057,13.869,14.901],'Respiration après le premier ruban')
cue('charge',-1,'held release',[31.735,33.5365],'Fin de la réponse chorale')
cue('pulse',-1,'orch-kicks',[44.17,44.63,45.09],'Trois coups graves au sortir du relais')
cue('flowPulse',1,'keyboard',[54.0001,54.427,55.689,56.533],'Phrase du clavier du pont')
cue('magnetic',-1,'bass',[61.973,62.843,63.819,64.689,66.073],'Deux cycles de basse puis reprise des cuivres')
cue('bounce',1,'bass brass bass',[71.205,71.709,72.535],'Cuivres et basse en réponse')
cue('bounce',1,'bass brass bass',[74.381,75.459,76.229],'Reprise de la réponse des cuivres',limit=2)
cue('wave',-1,'strings',[98.1092,99.879,101.637,103.525],'Cordes longues en contrepoint',parallel=False)
cue('breach',-1,'synth drop',[120.307,122.15],'Tension finale du synthé, ouverture de la ville')
cue('pulse',1,'orch-kicks',[125.86,126.32,126.78,127.24],'Reprise des impacts graves, un coup supplémentaire',limit=3)
cue('orbital',1,'strings',[133.2235,138.649],'Couronne des cordes',turns=1,spiral=True)

begin('myboy')
cue('pulse',-1,'Guitar',[8.142,8.82,9.502],'Battement du riff')
cue('flowPulse',1,'Vocals',[15.955,16.971,17.648,18.325,19.002],'Première phrase syllabée')
cue('impact',-1,'drop',[32.71],'Ouverture du volcan')
cue('magnetic',-1,'Bass',[34.398,35.241,36.418,37.091,37.934],'Descente de la basse en deux pompages')
cue('charge',1,'held release',[43.341,45.341],'Sortie de la voyelle tenue')
cue('free',1,'Vocals',[64.711,67.231,68.58,69.585],'Grand saut de registre vocal')
cue('cross',-1,'drop',[75.85],'Percée au-dessus des coulées',angles=['down-left','down-right'])
cue('orbital',-1,'Keyboard',[97.768,102.992],'Tourbillon des arpèges de clavier',turns=-1,spiral=True)
cue('cross',-1,'drop',[108.21],'Retour du refrain, directions inversées',angles=['up','down'])
cue('vibrato',1,'Guitar',[119.153,119.492,119.824,120.502,121.007,121.345,121.851],'Riff avec un silence entre deux groupes',vertical=True)
cue('pulse',1,'Guitar',[131.028,131.366,131.705,132.038],'Sélection des retours au do dans le solo',limit=3)
cue('charge',-1,'held release',[151.184,152.2],'Tenue vocale avant la montée finale')
cue('breach',-1,'Drums drop',[159.533,162.14],'Roulement et éruption')
cue('wave',-1,'Vocals',[173.966,176.215,178.137],'Deux voix du refrain en mouvement parallèle',parallel=True)

begin('roboticdancebattle')
cue('pulse',1,'Drums',[3.513,3.982,4.446],'Appel de la batterie')
cue('flowPulse',1,'Vocals',[6.66,7.357,7.941,8.868,9.8],'Premier motif vocal descendant')
cue('charge',-1,'held release',[26.358,28.223],'Fin de la tenue synthétique')
cue('impact',-1,'drop',[44.968],'Entrée de la première machine')
cue('cross',-1,'drop',[74.73],'Ouverture du duo',angles=['left','right'])
cue('magnetic',-1,'Bass',[76.478,77.29,78.222,79.034,79.967],'Pulsation du duo')
cue('wave',-1,'Keyboard',[81.357,82.175,82.988,83.914,84.847],'Alternance des deux registres',parallel=False)
cue('vibrato',1,'Synth',[104.378,104.962,105.425,105.888,106.472,106.935,107.404,107.867],'Alternance grave et aigu du synthé',vertical=False)
cue('impact',-1,'drop',[111.928],'Retour de la danse')
cue('bounce',1,'Brass',[134.3,134.722,135.186,135.649],'Cuivres alternés entre les danseurs')
cue('pulse',-1,'Brass',[137.04,137.503],'Réplique finale des cuivres',limit=3)
cue('breach',-1,'Drums drop',[154.175,156.492],'Ouverture sur la dernière confrontation')
cue('orbital',1,'Synth',[159.045,163.795],'Dernière figure tournante',turns=1.5,spiral=True,limit=2)
cue('cross',-1,'drop',[171.319],'Salve finale',angles=['down','up'])
cue('vibrato',-1,'Keyboard',[182.805,183.264,183.722,184.181,184.639,185.097],'Reprise accélérée au clavier',vertical=True)
out=root/'evolution-data.js'
out.write_text('// Generated by python3 offline/prepare-evolution.py\nexport const scores = '+json.dumps(scores,ensure_ascii=False,separators=(',',':')).replace('},{"evo"', '},\n{"evo"')+';\n')
