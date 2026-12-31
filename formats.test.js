import {instrumentalArrangement} from './boss1.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {finales, stamp} from './formats.js';

for(const [id,clip] of Object.entries(finales)){
  test(id+' • finale starts four beats before play and includes the last drop',()=>{
    for(const mode of ['accessible','normal','expert','rift','voyage']){
      const read=file=>JSON.parse(readFileSync('tracks/'+id+'/'+file+'.json'));
      const chart=instrumentalArrangement(read('voyage.rift'),read('voices'),mode);
      const beats=chart.beats;
      assert.equal(beats[beats.indexOf(clip.intro)+4],clip.first);
      assert.equal(stamp(chart.audio.duration-clip.intro),stamp(clip.duration));
      assert.ok(chart.fx.some(f=>f.type==='drop' && f.time>clip.first));
      assert.ok(chart.notes.some(n=>n.time>=clip.first));
    }
  });
}
