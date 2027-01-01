import { Session, target } from './orbs.js';
import { evoCenter, evoMarkers, dropAt, lockAt, evoAngle } from './evo.js';

const clamp = x => Math.max(0, Math.min(1,x));
const length = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const EPS = 1e-7;
const timingHint = offset => offset < 0 ? 'Trop tôt' : 'Trop tard';
const issues = { miss:'Manqué', direction:'Sens inverse', early:'Trop tôt', late:'Trop tard',
  outside:'Suis le ruban', slice:'Balaie la flèche', timing:'Hors tempo' };
const success = value => value === 1 ? 'Parfait' : value >= .6 ? 'Bien' : 'À reprendre';
const point = (n,t) => target(n.w,n.h,n,t);

// Each compound owns a single budget. A half which has finished waits for its
// partner, even when it failed. No feedback or score depends on pointer order.
export class EvolutionSession extends Session {
  prepare() {
    this.contacts = new Map();
    this.partners = new Map();
    this.clean = new Map();
    this.budget = 1000;
    this.maxPoints = 0;
    this.pulses = {last:-Infinity};
    const groups = new Map(), next = new Map();
    for (let i=this.notes.length-1;i>=0;i--) {
      const n = this.notes[i];
      n.evolution = true;
      if (n.evo==='orbital') n.turns ||= .5;
      n.secondary = !!(n.pair && n.side > 0);
      if (!n.secondary) this.maxPoints += this.budget;
      if (n.pair) {
        const mate = groups.get(n.group);
        if (mate) {
          this.partners.set(n,mate);
          this.partners.set(mate,n);
        } else groups.set(n.group,n);
      }
      if (!n.evo && n.kind==='flow') {
        n.vibrations=(this.energy?.accents ?? []).filter(a=>a.time>n.time+.12 && a.time<n.end-.12);
        n.vibeIndex=0;
      }
      n.cueWindow = this.perfectWindow;
      const limit = next.get(n.side) ?? Infinity;
      n.expires = Math.min(n.time+(n.evo ? this.mode.window : .55), (n.time+limit)/2,
        n.end > n.time ? n.time + (n.end-n.time)*.55 : Infinity);
      next.set(n.side,n.time);
      this.clean.set(n,{...n});
    }
    // A view limited to unmodified gestures lets us reuse the original
    // admission, timing and contact logic without exposing Evolution to it.
    this.base = Object.create(this);
    this.base.notes = this.notes.filter(n=>!n.evo);
    this.pending = Object.create(this.base);
    this.pending.notes=[];
    this.cursor=0;
    this.base.judge = this.judge.bind(this);
    this.special = this.notes.filter(n=>n.evo);
    return this;
  }

  judge(n,t,value,reason) {
    if (n.done) return;
    n.done = true;
    n.value = value;
    n.reason = value ? 'hit' : reason;
    n.diagnostic ??= value ? success(value) : issues[reason] || 'Manqué';
    this.perfectChain = value===1 ? this.perfectChain+1 : 0;
    this.bestPerfect = Math.max(this.bestPerfect,this.perfectChain);
    this.combo = value>=.6 ? this.combo+1 : 0;
    this.best = Math.max(this.combo,this.best);
    this.credit += value;
    this.energy?.score(t,value>=.6 ? value : 0);
    n.multiplier = 1;
    if (!this.zen) this.points += Math.round(this.budget*value);
    this.feedback(n,t,value);
  }

  press(side,t,id,x,y,radius,viewport,visualTime=t) {
    if (this.contacts.has(id)) return;
    side = this.hand || side;
    const w=viewport?.width,h=viewport?.height;
    // Register the physical press even in empty space. A duplicate Down
    // cannot later claim a note without a real release.
    this.contacts.set(id,null);
    if ([...this.contacts.values()].some(a=>a && a.side===side && !a.done)) return;
    let n, rank=Infinity;
    if (w && h) for (const a of this.special) {
      if (a.done || a.attempt!=null || a.side!==side) continue;
      if (a.detached!=null) {
        if (t>=a.detached && t-a.detached<=.2 &&
            (a.evo==='free' || length(point(a,t),{x,y})<=1.45*a.radius)) {
          this.sample(a,t,x,y,false);
          Object.assign(a,{id,detached:null,last:t,px:x,py:y,recovered:true,outside:null});
          this.contacts.set(id,a);
          this.locate(a,t);
          return a;
        }
        continue;
      }
      if (a.id!=null || t>a.expires+EPS || t<a.time-this.mode.window-EPS) continue;
      const mate=this.partners.get(a);
      // A new physical touch may receive a new pointerId even on one finger.
      // Require actual overlap, not just two different numbers in a time window.
      if (mate?.id!=null && (mate.id===id || this.contacts.get(mate.id)!==mate)) continue;
      if ((a.evo==='pulse'||a.evo==='bounce') &&
          [...this.contacts.values()].some(p=>p && p.group===a.group)) continue;
      const p=target(w,h,a,a.time);
      const gap=length(p,{x,y})/p.r;
      const metric=Math.abs(t-a.time)+.015*gap;
      if (gap>1.3 || metric>=rank) continue;
      n=a; rank=metric;
    }
    if (!n) {
      const a=super.press.call(this.base,side,t,id,x,y,radius,viewport,visualTime);
      if (a) this.contacts.set(id,a);
      return a;
    }
    const start=target(w,h,n,n.time);
    this.contacts.set(id,n);
    Object.assign(n,{id,w,h,x,y,px:x,py:y,contact:start,radius:start.r,down:t,last:t,offset:t-n.time,
      quality:1,progress:0,total:0,count:0,turn:0,lockTicks:0,coverage:1,travel:0});
    if (n.kind==='tap') {
      this.resolve(n,t,this.timing(n.offset),n.down);
    } else if (n.kind==='flow' || n.kind==='hold') {
      const times=n.kind==='flow' && !['orbital','breach'].includes(n.evo) ? evoMarkers(n) : [];
      let prev=start;
      n.checks=times.map(time=>{
        const p=point(n,time), span=length(prev,p);
        const check={...p,time,span,prev,score:0};
        prev=p;
        return check;
      });
      n.hits=times.map(()=>false);
      n.sampleFrom=Math.max(t,n.time);
      if (n.evo==='orbital') n.center=evoCenter(w,h,n);
      this.locate(n,t);
    }
    return n;
  }

  slide(from,...args) {
    if (!from?.evo && !from?.link?.evo) return super.slide(from,...args);
  }

  integrate(n,t,x,y) {
    if (n.detached==null) {
      super.integrate(n,t,x,y);
      while (n.vibrations?.[n.vibeIndex]?.time<=t) {
        const at=n.vibrations[n.vibeIndex++].time;
        if(t-at<.085 && at-this.pulses.last>.17 && n.traced && this.quality(n,at,x,y)>.7) {
          this.buzz?.(6);
          this.pulses.last=at;
        }
      }
      return;
    }
    const until=Math.min(t,n.end);
    while (Math.max(n.down,n.time)+.065+n.count/120<until) n.count++;
    n.coverage=n.count ? n.total/n.count : 0;
    n.gap=true;
  }

  // Keep the original cardinal Flow's forgiving corridor. A brief spatial
  // slip at the exit costs the exit component, not the whole sustained note.
  finish(n,t,exit) {
    if (n.straight && !n.traced) return this.judge(n,t,0,'outside');
    if (n.kind==='flow' && !n.finishDirection && n.traced && n.coverage>=.45 && exit) {
      const trace=n.coverage>.965 && !n.gap ? 1 : n.coverage;
      n.releaseTime=t;
      return this.judge(n,t,.25*this.attack(n.down-n.time)+.5*trace+.25*exit*n.quality);
    }
    return super.finish(n,t,exit);
  }

  locate(n,t) {
    n.fingerX=n.px/n.w; n.fingerY=n.py/n.h;
    const p=point(n,t);
    n.quality=n.evo==='free' ? 1 : clamp((1.45-length(p,{x:n.px,y:n.py})/p.r)/.96);
    if (!n.quality) n.outside ??= t;
    else {
      if (n.outside!=null) n.recovered=true;
      n.outside=null;
    }
    n.progress=clamp((t-n.time)/(n.end-n.time));
  }

  // A 120 Hz grid in calibrated song time. For sparse input we retain the
  // previous contact but never draw an invented line across a long gap.
  sample(n,t,x,y,contact=true) {
    const until=Math.min(t,n.end), dt=t-n.last;
    for (let at=n.sampleFrom+n.count/120; at<=until+EPS; at=n.sampleFrom+n.count/120) {
      n.count++;
      if (!contact) { n.previous=null; continue; }
      const f=dt<=.08 && dt>0 ? clamp((at-n.last)/dt) : 0;
      const s={x:n.px+f*(x-n.px),y:n.py+f*(y-n.py),t:at};
      const prev=n.previous;
      if (prev) n.travel+=length(s,prev);
      const p=point(n,at);
      const d=length(s,p)/p.r;
      n.total+=n.evo==='free' ? 1 : clamp((1.45-d)/.96);
      if (n.evo==='orbital') {
        const c=n.center, r=length(c,p);
        const arm=length(c,s);
        if (arm<.32*r) n.cutCenter=true;
        if (prev && arm>=.48*r && arm<=1.6*r && length(c,prev)>=.48*r) {
          const a=Math.atan2(s.y-c.y,s.x-c.x)-Math.atan2(prev.y-c.y,prev.x-c.x);
          const delta=Math.atan2(Math.sin(a),Math.cos(a));
          if (Math.abs(delta)<.6) n.turn+=delta*Math.sign(n.turns);
        }
      } else if (n.evo==='breach') this.compression(n,s,prev);
      else for (let i=0;i<n.checks.length;i++) {
        const c=n.checks[i];
        const diff=at-c.time;
        if (Math.abs(diff)>this.mode.window || (n.lastIndex??-1)>i) continue;
        // Adjacent Pulse diamonds on a short thumb arc can be only 8 CSS
        // pixels apart. Keep a usable pad; order, travel and time still gate it.
        const tolerance=n.evo==='flowPulse' ? Math.max(c.r*.55,c.span*.45) : Math.min(c.r*1.1,c.span*.45);
        const gap=length(c,s);
        if (gap>tolerance || n.travel<(n.used??0)+.26*c.span && !n.hits[i]) continue;
        const score=Math.min(this.timing(diff),gap<=tolerance*.68 ? 1 : .85);
        if (!score || score<c.score || (score===c.score && Math.abs(diff)>=Math.abs(c.sample.t-c.time))) continue;
        if (!n.hits[i]) {
          n.hits[i]=true;
          n.used=n.travel;
          n.lastIndex=i;
          if (at-this.pulses.last>.085 && t-at<.085) { this.buzz?.(7); this.pulses.last=at; }
        }
        c.score=score;
        c.sample=s;
      }
      n.previous=s;
    }
    if (n.count) n.coverage=n.total/n.count;
  }

  compression(n,s,prev) {
    const drop=dropAt(n), lock=lockAt(n);
    const anchor=point(n,lock), span=length(anchor,point(n,n.time));
    const dx=(s.x-anchor.x)*n.side;
    if ((n.x-s.x)*n.side>=span*.52) n.compressed=true;
    if (s.t<lock) return;
    if (n.compressed && length(s,anchor)<span*.27 && s.t<=drop) n.lockTicks++;
    if (n.lockTicks>=.55*(drop-lock)*120) n.locked=true;
    if (!n.compressed || n.burst!=null) return;
    const travel=Math.abs(point(n,n.end).x-anchor.x);
    if (dx<travel*.07) { n.departure=null; return; }
    if (dx>travel*.14 && n.departure==null && prev) n.departure=prev.t;
    if (dx>=travel*.58 && n.departure!=null) {
      n.burst=n.departure;
      n.offset=n.burst-drop;
      n.opened=n.locked && Math.abs(s.y-anchor.y)<travel*.55 &&
        s.t-n.departure<=.24 && Math.abs(n.offset)<=this.mode.window;
    }
  }

  move(id,t,x,y,threshold=16) {
    const n=this.contacts.get(id);
    if (!n || n.done || n.attempt!=null || t<n.last) return;
    if (!n.evo) return super.move.call(this.base,id,t,x,y,threshold);
    if (n.kind==='cut') {
      const dx=x-n.x,dy=y-n.y,d=Math.hypot(dx,dy);
      if (d>=threshold) {
        const angle=Math.acos(Math.cos(Math.atan2(dy,dx)-evoAngle(n)))*180/Math.PI;
        const before=Math.hypot(n.px-n.x,n.py-n.y);
        n.crossing=n.last+(t-n.last)*clamp((threshold-before)/(d-before || 1));
        n.offset=n.crossing-n.time;
        const good=angle<=this.mode.degrees && t-n.down<=.32;
        this.resolve(n,t,good ? this.timing(n.offset) : 0,n.crossing,good ? null : 'Sens inverse');
      }
    } else {
      this.sample(n,t,x,y);
      n.px=x; n.py=y;
      this.locate(n,t);
      if (n.evo==='breach' && n.burst!=null) this.finishSpecial(n,t);
    }
    n.px=x;n.py=y;n.last=t;
  }

  finishSpecial(n,t) {
    const entry=this.timing(n.down-n.time);
    const offset=t-n.end;
    const exit=this.timing(offset);
    const trace=n.coverage>.97 && !n.gap ? 1 : n.coverage;
    n.releaseTime=t;
    if (n.evo==='breach') {
      const score=n.opened ? .25*entry+.25*trace+.5*this.timing(n.offset) : 0;
      return this.resolve(n,t,score,n.burst??t,score ? null :
        !n.locked ? 'Maintiens le verrou' : n.burst==null ? 'Écarte davantage' : timingHint(n.offset));
    }
    n.offset=offset;
    if (n.evo==='charge') {
      const value=exit && trace>=.55 ? .15*entry+.2*trace+.65*exit : 0;
      return this.resolve(n,t,value,t,exit===1 ? null : timingHint(offset));
    }
    let quality=trace;
    if (n.evo==='orbital') {
      const ratio=n.turn/Math.abs(n.turns*2*Math.PI);
      if (n.cutCenter || ratio<.65 || trace<.4)
        return this.resolve(n,t,0,t,ratio<-.1 ? 'Sens inverse' : 'Suis l’orbite');
      quality*=clamp((ratio-.5)/.43);
    } else {
      const marks=n.checks.reduce((sum,c)=>sum+c.score,0)/n.checks.length;
      if (!(marks>0)) return this.resolve(n,t,0,t,n.evo==='vibrato' ? 'Alterne les extrêmes' : 'Rejoins les repères');
      quality=marks*(n.evo==='free' ? trace : .6+.4*trace);
    }
    const complete=t>=n.end-this.mode.window && t<=n.end+this.mode.window;
    const value=(.15*entry+.7*quality+.15*exit)*(complete ? 1 : .6);
    this.resolve(n,t,value,t,complete ? null : timingHint(offset));
  }

  resolve(n,t,value,at,diagnostic) {
    if (n.done || n.attempt!=null) return;
    n.attempt=value;
    n.at=at;
    n.diagnostic=diagnostic || (value ? success(value) : timingHint(at-n.time));
    const mate=this.partners.get(n);
    if (!mate) return this.judge(n,t,value,'timing');
    if (mate.attempt==null) return;
    const a=n.secondary ? mate : n;
    const b=a===n ? mate : n;
    let combined=0;
    if (a.attempt && b.attempt) {
      let sync=this.timing(a.at-b.at);
      if (a.checks?.length) {
        let harmony=0;
        for (let i=0;i<a.checks.length;i++) {
          const left=a.checks[i], right=b.checks[i];
          if (!left.sample || !right?.sample) continue;
          const dt=(left.sample.t-left.time)-(right.sample.t-right.time);
          const separation=length(left.sample,right.sample);
          const error=Math.abs(separation-length(left,right));
          harmony+=this.timing(dt)*clamp(1.6-error/(left.r+right.r));
        }
        sync=.3*sync+.7*harmony/a.checks.length;
      }
      combined=(a.attempt+b.attempt)*.5*sync;
      if (combined>1-EPS) combined=1;
      a.diagnostic=b.diagnostic=sync<.6 ? 'Ensemble sur le temps' : success(combined);
    } else {
      // Local reason stays on the failed half. One thumb alone gives no hit.
      a.failedSide=a.attempt ? b.side : a.side;
      a.diagnostic=(a.id==null)!==(b.id==null)
        ? 'Deuxième pouce manquant' : (a.attempt ? b.diagnostic : a.diagnostic);
    }
    b.done=true;
    b.reason=combined ? 'hit' : 'timing';
    b.value=combined;
    this.judge(a,t,combined,'timing');
  }

  release(id,t) {
    const n=this.contacts.get(id);
    this.contacts.delete(id);
    if (!n || n.done || n.attempt!=null) return;
    if (!n.evo) return super.release.call(this.base,id,t);
    if (n.kind==='cut') return this.resolve(n,t,0,t,'Balaie la flèche');
    this.moveEnd(n,t);
    if (n.kind==='flow' && n.evo!=='breach' && t<n.end-this.mode.window) {
      Object.assign(n,{id:Symbol('reprise'),detached:t,outside:t,last:t,gap:true,quality:0});
      return;
    }
    this.finishSpecial(n,t);
  }

  moveEnd(n,t) {
    this.sample(n,t,n.px,n.py);
    this.locate(n,t);
  }

  cancel(id,t) {
    const n=this.contacts.get(id);
    this.contacts.delete(id);
    if (!n || n.done || n.attempt!=null) return;
    n.diagnostic='Contact perdu';
    if (n.evo) this.resolve(n,t,0,t,n.diagnostic);
    else this.judge(n,t,0,'cancel');
  }

  interrupt(t) {
    let rewind=t;
    for (const n of this.notes) {
      if (n.done || (n.id==null && n.attempt==null)) continue;
      rewind=Math.min(rewind,n.time);
      for (const k of Object.keys(n)) delete n[k];
      Object.assign(n,this.clean.get(n));
    }
    this.contacts.clear();
    this.pulses.last=-Infinity;
    return rewind;
  }

  tick(t) {
    // Keep tick cost proportional to the few notes in play. Admission stays
    // on the complete list so direct early catches and seeks still work.
    const pending=this.pending.notes, notes=this.base.notes;
    while (this.cursor<notes.length && notes[this.cursor].time<=t+2) pending.push(notes[this.cursor++]);
    super.tick.call(this.pending,t);
    while (pending[0]?.done) pending.shift();
    for (const n of this.special) {
      if (n.done || n.attempt!=null) continue;
      if (n.id==null) {
        if (t>n.expires+EPS) this.resolve(n,t,0,t,'Manqué');
      } else if (n.detached!=null) {
        if (t>n.detached+.2) this.resolve(n,t,0,t,'Trop tôt');
      } else if (n.kind==='cut') {
        if (t>n.down+.32) this.resolve(n,t,0,t,'Balaie la flèche');
      } else {
        // A real finger may rest on the lock for seconds without producing
        // move events. Settle only samples older than the interpolation horizon.
        if (n.evo==='breach' && t>n.last+.09) this.sample(n,t-.085,n.px,n.py);
        this.locate(n,t);
        if (t>n.end+this.mode.window+EPS) this.resolve(n,t,0,t,'Trop tard');
      }
    }
  }
}
