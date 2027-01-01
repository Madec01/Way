// RIFT · Étude tactile indépendante. Textures et tunnel adaptés de l'atelier RIFT.
const $=s=>document.getElementById(s),C=$('scene'),c=C.getContext('2d',{alpha:false}),box=$('box'),pads=[...document.querySelectorAll('.pad')];
const tau=2*Math.PI,inks={violet:'#b372ff',green:'#26ee9b',orange:'#ff8628',cut:'#ff305a',tap:'#23eaff',hold:'#ffc85d'},clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),sin=Math.sin,cos=Math.cos;
const names=['Miroir','Slalom','Relais','Duo'],bpm=[96,120,140],touch=[null,null],keys=new Set(),values=[0,0],traces=[[],[]];
let W,H,V,lineY,skyY,land,dpr,artist,R,tol,clock=0,mode=1,rate=1,show=true,met=true,state='ready',beat=0,holdAt=0,last=0,noHands=0,previous='ready',nextTap=-1,audio=null,gradeTime=0;
let saved={};try{saved=JSON.parse(localStorage.getItem('rift.phrases.v1'))||{}}catch{}
let classicCursor=saved.show!==false,railCursor=false;
try{railCursor=localStorage.getItem('rift.phrases.offset')==='yes'}catch{}
show=railCursor;
const anchor=[0,0];let restY=0,padTop=0;
const relay=()=>id()==='relay';
const direct=()=>relay()||isRail()&&!railCursor;
function placement(){
  show=relay()?false:isRail()?railCursor:classicCursor;box.classList.toggle('relay',relay());box.classList.toggle('direct',direct());resize()
}
function yAt(i){return direct()?anchor[i]:lineY}

if([0,1,2].includes(saved.rate))rate=saved.rate;
function save(){try{localStorage.setItem('rift.phrases.v1',JSON.stringify({show:classicCursor,rate}))}catch{}}
const thumb='<svg viewBox="0 0 32 32"><path d="M5 15C5 1 27 1 27 15M4 20v-1m24 0v3M7 25c4-5-1-15 9-15s6 10 10 15M11 27c4-4-1-13 5-13s1 9 6 14m-7 0c2-3 1-7 1-10"/></svg>';
pads.forEach(s=>s.querySelector('.knob').innerHTML=thumb);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function resize(){
 const old=W;W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;
 V=Math.min(W,H);land=W/H>1.1;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1500000/(W*H)));
 C.width=W*dpr;C.height=H*dpr;c.setTransform(dpr,0,0,dpr,0,0);
 artist=liquid(c,W,H,false);
 let padsTop=$('pads').offsetTop;
 lineY=padsTop-Math.min(119,Math.max(74,H*.137));skyY=land?Math.max(64,H*.215):Math.max(128,H*.255);
 if(land){lineY=padsTop-Math.min(H*.172,94)}
 R=clamp(Math.min(W*.059,H*.046),13,35);
 tol=Math.min(W*.09,Math.max(24,W*.064));
 $('message').style.top=(lineY+(padsTop-lineY)*.63)+'px';
 if(direct()){
   padTop=padsTop;restY=H*(land?.795:.822);anchor.fill(restY);lineY=restY;
   skyY=land?Math.max(82,H*.278):Math.max(164,H*.295);
   const info=$('info');
   $('message').style.top=(info.offsetTop+info.offsetHeight+(land?0:3))+'px';
   pads.forEach((pad,i)=>pad.style.setProperty('--rest',(restY-padTop)+'px'));
 }
 if(old&&Math.abs(old-W)>20){traces.forEach(a=>a.length=0);releaseAll();if(!auto&&(state==='run'||state==='count'))setState('ready')}
}
const total=()=>lesson().length||16,idx=b=>mode?mode-1:Math.min(3,Math.floor(Math.max(0,b)/16)),center=i=>W*(i?.75:.25);
function targetX(i,b){
 let t=clamp(b,0,total()),m=idx(t),u=t-16*(mode?0:m),sign=i?-1:1;

 const env=ease(t/.88)*ease((total()-t)/.88);
 const amp=W*(land?.087:.118);
 let v;
 if(id()==='vibrato')v=.64*sign*(-cos(Math.PI*t))*env;
 else if(id()==='magnet')v=1.16*sign*sin(tau*t/4);
 else if(m===0)v=sign*sin(tau*u/4);
 else if(m===1)v=sin(tau*u/4);
 else if(m===2){let z=u%2;v=(Math.floor(u/2)%2===i?1:.08)*sign*(u<8?1:-1)*sin(Math.PI*z/2)**2}
 else v=i?.95*sin(tau*u/4):(.52*sin(Math.PI*u)+.56*sin(tau*u/8));
 return center(i)+amp*v*(id()==='whole'?(.6+.4*ease(Math.min(u,16-u))):1);
}
function stage(i,b,a){
 const u=a/4.2,z=(1-u)/(1+1.3*u),s=direct()?1-.945*ease((u-.12)/.88):.055+.945*z;
 return {x:W*.5+(targetX(i,b+a)-W*.5)*s,y:skyY+(yAt(i)-skyY)*z,w:(R*.64+2)*(.16+.84*z),z};
}
const success=(i,b)=>touch[i]&&Math.abs(touch[i].x-targetX(i,b))<=tol;
function halo(x,y,r,ink,alpha){
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='lighter';
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,ink+'dd');g.addColorStop(.35,ink+'63');g.addColorStop(1,ink+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
function pathStroke(points,col,width){
 c.beginPath();for(let j=0;j<points.length;j++){let p=points[j];c.lineTo(p.x,p.y)}
 c.strokeStyle=col;c.lineWidth=width;c.stroke();
}

function glowTrail(i){
 const a=traces[i];if(a.length<2)return;
 c.save();c.globalCompositeOperation='lighter';
 const reach=direct()?Math.max(26,Math.min(H-yAt(i)-6,151)):Math.min(H*.155,123);
 for(let j=0;j<15;j++){
   const k=j*2.399;
   const grad=c.createLinearGradient(0,yAt(i),0,yAt(i)+reach);
   grad.addColorStop(0,j%3?'#ac53ffc0':'#dfbaffb5');grad.addColorStop(.52,'#9b4fff63');grad.addColorStop(1,'rgba(132,47,255,0)');
   c.globalAlpha=j%4?.83:.19;c.lineWidth=j%4?V*.0025:R*.52;
   c.strokeStyle=grad;c.beginPath();let pen=false;
   for(const p of a){
     if(!p.good){pen=false;continue}
     let age=(clock-p.time)/1.72;
     let x=p.x+R*(.36+.39*age)*sin(k+3.1*p.time+age*4)+R*.16*cos(k*2+age*13);
     let y=yAt(i)+age*reach; if(direct()){y+=age*R*.28*cos(k+age*3);x+=age*R*.23*cos(k*2-p.time*4)}
     if(!pen)c.moveTo(x,y);else c.lineTo(x,y);
     pen=true;
   }
   c.stroke()
 }
 c.restore()
}
function marker(i,b){
 if(direct()){
    const x=targetX(i,b),y=yAt(i),ok=success(i,b);
    // Seuls les rails sont dessinés pendant le jeu. Les empreintes guident le premier contact.
    if(!touch[i]){
      pads[i].style.setProperty('--restX',(x-i*W/2)+'px');
      pads[i].style.setProperty('--rest',(y-padTop)+'px');
    }
    const hue=touch[i]?ok?'#90ffe8':'#ffb075':'#c6a0ff';
    halo(x,y,R*2.7,hue,touch[i]?.36:.31);
    if(ok&&!reduce){
      c.save();
      for(let j=0;j<20;j++){
        const f=(clock*.97+j*.618)%1,ref=stage(i,b,Math.min(total()-b,.42*f));
        const dx=(j%2?1:-1)*R*(.68+f*(.55+.45*sin(j*6.92)));
        c.globalAlpha=(1-f)*.95;c.fillStyle=j%3?'#a6fff7':'#ead2ff';c.beginPath();c.arc(ref.x+dx,ref.y,1+sin(j*3.1)*.52,0,tau);c.fill();
      }c.restore()
    }
    if(touch[i]){
      const tail=Math.min(R*1.72,H-y);
      const g=c.createLinearGradient(x,y,x,y+tail);
      g.addColorStop(0,hue+'99');g.addColorStop(1,hue+'00');
      c.fillStyle=g;c.beginPath();c.moveTo(x-R*.71,y-.4);c.lineTo(x+R*.71,y-.4);c.lineTo(x+R*.3,y+tail);c.lineTo(x-R*.3,y+tail);c.fill()
    }
    return
 }

 let tr=touch[i],good=success(i,b),x=targetX(i,b),r=R*(good?1.12:1),y=lineY;
 const color=good?'#89ffec':'#d7adff';
 c.save();c.translate(x,y);
 halo(0,0,r*(good?3:2),'#9d54ff',good?.68:.34);
 c.strokeStyle=color;c.lineWidth=good?2.5:1.75;
 c.beginPath();c.ellipse(0,0,tol+3,r*.63,0,0,tau);c.stroke();
 if(!show||!tr){
  c.fillStyle=good?'#ccfff9':'#eadbff';c.beginPath();c.moveTo(0,-r*.36);c.lineTo(r*.26,0);c.lineTo(0,r*.36);c.lineTo(-r*.26,0);c.fill();
 }
 if(good&&!reduce)for(let k=0;k<14;k++){
   let a=(clock*1.29+k*.618)%1,o=k*3.6;
   c.globalAlpha=1-a;c.fillStyle=k%3?'#e7cbff':'#a6fff7';c.beginPath();c.arc(cos(o)*(1+a)*tol,-a*r*(1.15+1.4*sin(k))+sin(o)*r*.6,1.3,0,tau);c.fill()
 }
 c.restore();
 if(!show)return;
 let xx=tr?tr.x:x;if(id()==='magnet'&&good)xx+=.36*(x-xx);
 c.save();
 if(!tr&&state==='run'){c.restore();return}
 if(tr&&!good){
   c.setLineDash([3,5]);pathStroke([{x,y},{x:xx,y}],'#f6bd92',1.65);c.setLineDash([]);
 }
 artist.orb(xx,y,R*.87,reduce?0:clock);
 c.strokeStyle=!tr?'#cb9bff':good?'#97fff0':'#ffb580';c.lineWidth=1.85;
 c.beginPath();c.arc(xx,y,R*1.1,0,tau);c.stroke();
 if(tr){c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(xx-5,y+R*1.36);c.lineTo(xx+5,y+R*1.36);c.lineTo(xx,y+R*1.58);c.fill()}
 c.restore()
}
function draw(){
 c.lineJoin=c.lineCap='round';
 const b=beat;
 c.fillStyle='#07061e';c.fillRect(0,0,W,H);c.save();c.translate(0,skyY-H*.366);
 artist.tunnel(reduce?0:clock*.29,reduce?.1:.12+.20*accent(),0,0,0);c.restore();
 let night=c.createLinearGradient(0,0,0,H);
 night.addColorStop(0,'#05061af7');night.addColorStop(skyY/H,'#04072238');night.addColorStop(lineY/H,'#05061a8c');night.addColorStop((lineY+R*2.35)/H,'#07061dc9');night.addColorStop(1,'#05071a');
 c.fillStyle=night;c.fillRect(0,0,W,H);
 if(isRail()){for(let i=0;i<2;i++){rail(i,b);glowTrail(i)}}
 let bleed=c.createLinearGradient(0,skyY-62,0,skyY+28);bleed.addColorStop(0,'#17113500');bleed.addColorStop(.63,'#171135a8');bleed.addColorStop(1,'#17113500');
 c.fillStyle=bleed;c.fillRect(0,skyY-62,W,90);halo(W/2,skyY,V*.28,'#9651ff',.48);
 const grad=c.createLinearGradient(0,0,W,0);
 [0,.25,.5,.75,1].forEach((a,i)=>grad.addColorStop(a,i%2?'#e1d3ffdd':'#9162fb30'));
 if(!direct())pathStroke([{x:0,y:lineY},{x:W,y:lineY}],grad,1.45);
 if(relay())drawRelay(b);else if(isRail()){for(let i=0;i<2;i++)marker(i,b);extraRails(b)}else drawOther(b);beatGlow();
}
// Bibliothèque tactile. Les formes sont des exemples synthétiques au métronome.
const items=[];
let group,chosen=0,auto=false,script=[],noteHit=[],sounds=[],effects=[],result='',resultEnd=-1,extraData={},lastGrade=0;
function add(id,name,kind,action,description,length=8,rail=0){
 items.push({id,name,kind,action,description,length,rail,group})
}
group='Rails violets';
add('mirror','Miroir','violet','Rapproche et écarte les pouces.','Suis les deux rails sans lever les doigts.',16,1);
add('parallel','Slalom','violet','Glisse dans le même sens.','Garde les pouces parallèles.',16,2);
add('dialog','Dialogue','violet','Change de pouce tous les deux temps.','Inverse les rôles à chaque phrase.',16,3);
add('independent','Indépendants','violet','Suis chaque rail séparément.','Les deux courbes ont des rythmes différents.',16,4);
add('whole','Les 4 rails','violet','Suis les rails de gauche à droite.','Enchaîne les quatre motifs sans relâcher.',64,0);
group='Billes et exercices RIFT';
add('tap','Tap','tap','Tape sur le bleu à son arrivée.','Alterne gauche et droite.',10);
add('slice','Slice','cut','Balaie dans le sens de la flèche.','Commence le geste au passage du rouge.',10);
add('hold','Hold','hold','Garde le pouce sur la zone dorée.','Tiens jusqu’à la fin du cercle.',10);
add('vertical','Flow violet','violet','Monte en un temps, reviens au suivant.','Glisse vers le haut en gardant le contact.');
add('slide','Slide vert','green','Au centre sur un temps, retour sur le suivant.','Suis les deux cibles vertes.');
add('free','Libre orange','orange','Dessine librement avec les pouces.','Garde le contact jusqu’à la fin.');
add('relay','Relais','green','Gauche, centre, droite.','Passe la bille au centre, puis reviens sans lever le pouce droit.',16);
add('echo','Écho','tap','Tape trois fois du même côté.','Relève le pouce entre les coups.',10);
add('bounce','Bounce','tap','Tape à chaque rebond.','Alterne les côtés à la réception.',12);
add('sliceb','Slice Bounce','cut','Coupe vers le haut à chaque rebond.','Alterne les deux pouces.',12);
add('mixed','Chaîne mixte','cut','Bleu, tape. Rouge, coupe vers le haut.','Alterne les deux pouces.',12);
add('holdtap','Hold + frappes','hold','Tiens le doré, tape avec l’autre pouce.','Ne relâche le doré qu’à la fin.');
group='Flow et figures';
add('pulseflow','Flow Pulse','violet','Passe les losanges sans lâcher.','Les deux pouces suivent les accents.',16,1);
add('orbit','Flow orbital','violet','Décris des cercles dans les deux zones.','Les pouces montent vers le centre puis reviennent.');
add('vibrato','Flow vibrato','violet','Fais de petits allers-retours.','Suis les oscillations du rail.',12,1);
add('link','Flow libre','orange','Relie les points dans l’ordre.','Choisis ton chemin entre les cibles.',4);
add('magnet','Flow magnétique','violet','Rapproche puis écarte les pouces.','Les filaments te guident vers le rail.',12,1);
add('wave','Flow Wave','violet','Un pouce monte quand l’autre descend.','Inverse les mouvements en suivant les vagues.');
add('ribbon','Ruban en S','violet','Dessine un S, puis reviens.','Un S par pouce, à ta taille.');
add('infinity','Huit','violet','Dessine un huit couché.','Chaque pouce reste de son côté.',12);
add('spiral','Spirale','violet','Enroule deux spirales.','Resserre progressivement les boucles.',12);

const lesson=()=>items[chosen],id=()=>lesson().id,isRail=()=>lesson().group==='Rails violets'||lesson().rail>0;
const isPath=()=>['vertical','slide','free','relay','orbit','link','wave','ribbon','infinity','spiral' ].includes(id());
function sequence(){
 let a=[],addN=(i,b,k='tap',d=0,end=b,pair=0)=>a.push({i,b,k,d,end,pair,down:false,done:false,good:false,hitAt:-1,held:0});
 switch(id()){
 case 'tap':case 'slice':for(let j=0;j<8;j++)addN(j%2,2+j,id()==='tap'?'tap':'cut',[0,0,1,-1][j%4]);break;
 case 'hold':for(let j=0;j<3;j++)addN(j%2,1+3*j,'hold',0,3+3*j);break;
 case 'holdtap':addN(0,1,'hold',0,4);[2,3,4].forEach(b=>addN(1,b));addN(1,5,'hold',0,7);[6,7].forEach(b=>addN(0,b));break;
 case 'echo':for(let j=0;j<6;j++)addN(+(j>=3),2+j+2*(j>=3));break;
 case 'bounce':case 'mixed':case 'sliceb':for(let j=0;j<10;j++)addN(j%2,2+j,id()==='sliceb'||id()==='mixed'&&j%2?'cut':'tap');break;

 }
 return a
}
function inputY(i,t){
 const p=touch[i];return p?lineY+(p.y||0):lineY
}
function twoD(i,b){
 const s=i?-1:1, u=clamp(b/total()),A=W*(land?.083:.117),B=Math.min(H*.124,100),mid=center(i);
 let x=0,y=0;
 switch(id()){
 case 'vertical':y=-1.02*(1-cos(Math.PI*b))/2;break;
 case 'slide':x=1.12*(1-cos(Math.PI*b))/2;break;
 case 'free':x=.85*sin(tau*b/4);y=-.4+.4*cos(Math.PI*b);break;
 case 'orbit':case 'spiral':{let f=id()==='spiral'?1-u*.76:1,angle=b*tau/4;x=.81*f*sin(angle);y=.59*(f*cos(angle)-1);break}
 case 'wave':y=-.34*ease(b)*ease(total()-b)+s*.54*sin(tau*b/4);break;
 case 'ribbon':x=.85*sin(tau*b/4);y=-.68*(1-cos(tau*b/8));break;
 case 'infinity':x=.84*sin(tau*b/4);y=.37*sin(tau*b/2)-.18*ease(b);break;
 case 'link':{
 const pt=[[0,0],[.88,-.75],[-.65,-1.15],[-.8,-.25],[.52,-.65]],j=Math.min(3,Math.floor(b)),f=ease(b-j);
 x=pt[j][0]*(1-f)+pt[j+1][0]*f;y=pt[j][1]*(1-f)+pt[j+1][1]*f;break}
 }
 return {x:mid+s*x*A,y:lineY+B*y}
}
function goodPath(i,b){
 const p=touch[i];if(!p||id()==='relay'&&i===1)return false;
 if(id()==='free'||isFigure())return true;
 const q=twoD(i,b);
 return Math.hypot((q.x-p.x)/tol,(q.y-inputY(i,b))/(R*1.53))<=1.05
}
function ring(x,y,r,col,l=2,p=1){
 c.beginPath();c.arc(x,y,r,-tau/4,tau*(p-.25));c.lineWidth=l;c.strokeStyle=col;c.stroke()
}
function textAt(s,x,y,col='#fff',sz=14){
 c.save();c.fillStyle=col;c.font='bold '+sz+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.shadowColor='#08041f';c.shadowBlur=5;c.fillText(s,x,y);c.restore()
}
function arrow(x,y,d,u,alpha=1){
 c.save();c.translate(x,y);c.rotate(d*tau/4);c.globalAlpha*=alpha;
 const a=[{x:-u*.5,y:u*.17},{x:0,y:-u*.3},{x:u*.5,y:u*.17}];
 pathStroke(a,'#26112c',u*.30);pathStroke(a,'#fff',u*.16);c.restore();
}
function extraRails(b){
 if(id()==='pulseflow')for(let t=Math.ceil(b);t<=Math.min(b+4,total());t++)for(let i=0;i<2;i++){
   let p=stage(i,b,t-b);c.save();c.translate(p.x,p.y);c.rotate(Math.PI/4);c.fillStyle='#ffdc87';c.fillRect(-p.w*.44,-p.w*.44,p.w*.88,p.w*.88);c.restore()
 }
 if(id()==='magnet'&&touch.every(Boolean)){
   let a=targetX(0,b),z=targetX(1,b);
   for(let j=0;j<4;j++){
    c.beginPath();c.moveTo(a,yAt(0));c.quadraticCurveTo(W*.5,(yAt(0)+yAt(1))*.5+R*sin(clock*3+j*2),z,yAt(1));c.lineWidth=1.3;c.strokeStyle='#e49bff9a';c.stroke()
   }
 }
}
function drawPath(i,b){
 if(id()==='relay'&&i===1)return;
 let q=twoD(i,b),p=touch[i],color=inks[lesson().kind],good=goodPath(i,b);
 let start=isFigure()?Math.min(total()-4,4*Math.floor(b/4)):id()==='free'?0:clamp(b,0,total()),route=[];
 for(let j=0;j<=96;j++)route.push(twoD(i,start+Math.min(isFigure()?4:3.88,total()-start)*j/96));
 if(id()!=='free'&&id()!=='link'){
   pathStroke(route,color+'17',R*.65);pathStroke(route,color+'78',1.8);
   c.save();c.setLineDash([2,9]);pathStroke(route,'#fff7ff',2.2);c.restore();
   if(b+.58<total()){
     const f=twoD(i,b+.58),f0=twoD(i,b+.54);
     if(Math.hypot(f.x-f0.x,f.y-f0.y)>.03)arrow(f.x,f.y,Math.atan2(f.x-f0.x,f0.y-f.y)*4/tau,R*.76)
   }
 }
 for(let j=0;j<6;j++){
   let a=traces[i],prev;
   for(let k=0;k<a.length;k++){
     let z=a[k],age=(clock-z.time)/1.72,w=R*(.1+.28*age),pos={x:z.x+cos(z.time*7+j)*w,y:z.y+sin(z.time*5+j*.75)*w};
     if(prev&&z.good&&a[k-1].good){
       c.globalAlpha=clamp((1-age)*.59);pathStroke([prev,pos],j===2?'#fff':color,j===0?R*.53:1.55)
     }
     prev=pos
   }
   c.globalAlpha=1
 }
 if(id()==='link'){
  for(let j=4;j>=1;j--){
   if(b>j+.31)continue;
   const dest=twoD(i,j);ring(dest.x,dest.y,R*.82,j===Math.floor(b)+1?'#fff':color+'b0',2);
   textAt(j,dest.x,dest.y,'#ffdea6',R*.72)
  }
  q=twoD(i,Math.min(4,Math.ceil(b)))
 }
 if(id()==='free'&&p)q={x:p.x,y:inputY(i,b)};
 if(id()==='free'&&!show&&p)return;
 if(isFigure()){halo(q.x,q.y,1.3*R,color,.47);ring(q.x,q.y,.22*R,'#eddbffcc',1.5)}else ring(q.x,q.y,R*1.22,good?'#96ffe8':color,2);
 if(!isFigure()&&(!p||id()!=='free')){halo(q.x,q.y,2*R,color,.47);ring(q.x,q.y,R*.39,'#fff9',1.8)}
 if(show){
    let x=p?p.x:q.x,y=p?inputY(i,b):q.y;
    if(!good&&p&&id()!=='link'){c.save();c.setLineDash([3,5]);pathStroke([{x,y},q],'#ffbc99',1.6);c.restore()}
    artist.orb(x,y,R*(isFigure()?.61:.84),clock,lesson().kind);
 }
}
function drawOther(b){
 const family=id(),bounce=['bounce','sliceb','mixed'].includes(family);
 if(isPath()){

   drawPath(0,b);drawPath(1,b)
 }
 const prev=script.findIndex(n=>!n.done&&b<=n.b+.48);

 for(let i=0;i<2;i++){
   if(isPath()&&!(family==='relay'&&i===1))continue;
   let n=script.find(n=>n.i===i&&!n.done);
   const x=center(i),y=lineY,color=n?inks[n.k]:'#7d7698';
   ring(x,y,R*1.57,color+'98',2.3);ring(x,y,R*1.19,'#ddddff54',1);
   if(n&&n.b>b&&n.b-b<2.1)ring(x,y,R*(1.15+.93*(n.b-b)),color,2);
   if(show&&touch[i])ring(touch[i].x,lineY+touch[i].y,Math.min(R*.88,23),'#fff',2);
 }
 let displayed=[0,0];
 for(let j=script.length-1;j>=0;j--){
   let n=script[j],dt=n.b-b,color=inks[n.k],x=center(n.i),y=lineY;
   if(n.done||dt>2.65||b>n.end+.5)continue;
   if(bounce&&j>0&&b<script[j-1].b)continue;
   let p=clamp(1-dt/2.65),r=R*(.24+.77*p);
   if(bounce&&j>0){
     let from=center(script[j-1].i),to=x,up=Math.min(W*.25,(lineY-skyY)*.63);
     let curve=t=>({x:from+(to-from)*t,y:lineY-up*4*t*(1-t)});
     c.save();c.setLineDash([3,8]);pathStroke(Array.from({length:44},(_,k)=>curve(k/43)),color+'99',2);c.restore();
     let pt=curve(clamp(1-dt));x=pt.x;y=pt.y;
   }else{
     let z=Math.pow(p,1.58);x=W*.5+(x-W*.5)*z;y=skyY+(lineY-skyY)*z
   }
   c.save();c.globalAlpha=clamp(p*3);
   if(dt>0){
     let off=R*.32*p;

     for(let m=0;m<13;m++){
       const tail=[];let phase=m*2.39;
       for(let s=0;s<26;s++){
         let f=s/25,l=f*.44;
         let flutter=off*(1.17*sin(phase+f*6.6-clock*3)+.53*cos(phase*1.5+f*12-clock*4))*(1-.5*f);
         if(bounce&&j>0){
          let v=clamp(1-dt-l),from=center(script[j-1].i);
          tail.push({x:from+(center(n.i)-from)*v,y:lineY-Math.min(W*.25,(lineY-skyY)*.63)*4*v*(1-v)+flutter})
         }else tail.push({x:x+(W*.5-x)*l+flutter,y:y+(skyY-y)*l})
       }
       let first=tail[0],last=tail.at(-1),v=c.createLinearGradient(first.x,first.y,last.x,last.y);
       v.addColorStop(0,color+(m<4?'64':'b3'));v.addColorStop(.5,color+(m<4?'39':'70'));v.addColorStop(1,color+'00');
       pathStroke(tail,v,m<4?Math.max(1,r*.48):1.1)
     }
   }
   artist.orb(x,y,r,clock,n.k);
   if(n.k==='cut')arrow(x,y,n.d,r*1.1);
   if(n.k==='hold'){
    let f=clamp((b-n.b)/(n.end-n.b));ring(x,y,r*1.28,'#ffdb725e',5);
    ring(x,y,r*1.28,'#ffedab',5,f);
    textAt(n.down?'Ⅱ':'◆',x,y,'white',r*.79)
   }

   c.restore()
 }
 for(let e of effects){
   let a=clamp((clock-e.t)/.5);
   if(e.swipe){
     c.globalAlpha=1-a;const src=center(e.i),dest=src+e.d*3.2*R*ease(a*2.2),yy=lineY-(e.d?0:3.2*R*ease(a*2.2));
     pathStroke([{x:src,y:lineY},{x:dest,y:yy}],'#ed216b56',R*.53);
     pathStroke([{x:src,y:lineY},{x:dest,y:yy}],'#ffe5f5',2);
     arrow(dest,yy,e.d,R*.72);c.globalAlpha=1;continue
   }
   c.globalAlpha=1-a;ring(center(e.i),lineY,R*(1+a*1.6),e.good?'#8bffe3':'#ffa57d',2);
   textAt(e.good?'✓':'×',center(e.i),lineY-R*(1.72+a),e.good?'#8bffe3':'#ffb492',19);c.globalAlpha=1
 }
}
function setState(s){
 if(s!=='run')stopGrid();state=s;noHands=0;last=performance.now();if(s==='run')startGrid();ui(true)
}
function releaseAll(){touch[0]=touch[1]=null;keys.clear();holdAt=0}
function reset(demo=false){
 stopGrid();handoffs=newHand();forms=shapeState();
 placement();
 releaseAll();beat=0;clock=0;gradeTime=0;values.fill(0);traces.forEach(t=>t.length=0);
 auto=demo;result='';resultEnd=-1;nextTap=-1;script=sequence();effects=[];extraData={points:[0,0],been:[false,false],marks:[],link:[0,0],beg:[false,false],tension:[false,false],ends:[-1,-1]};
 $('catalog').hidden=$('panel').hidden=true;
 $('counter').innerHTML='<span></span>'.repeat(id()==='whole'?4:Math.ceil(total()/4));
 setState(demo?'run':'ready');if(demo)robots()
}
function gesturePick(n){chosen=n;mode=lesson().rail;reset()}
function setCursor(){
 
 if(isRail()){
   railCursor=!railCursor;try{localStorage.setItem('rift.phrases.offset',railCursor?'yes':'no')}catch{}
 }else classicCursor=!classicCursor;
 placement();save();ui(true)
}
function robots(){
 if(relay()){autoPass();return}
 for(let i=0;i<2;i++){
  touch[i]=null;
  if(isRail())touch[i]={x:targetX(i,beat),y:0};
  if(isPath()&&!(id()==='relay'&&i===1)){
    const p=twoD(i,beat);touch[i]={x:p.x,y:p.y-lineY}
  }
 }
 for(const n of script){
   if(n.done)continue;
   if(beat>=n.b&&n.k==='hold')n.down=true;
   if(beat>=n.b-.06&&beat<=n.end+.12){
     const f=clamp((beat-n.b+.06)/.18);
     touch[n.i]={x:center(n.i)+(n.k==='cut'?n.d*R*1.35*f:0),y:0}
   }
   if(beat>=n.end)resolve(n,true)
 }
}
function flash(i,good){effects.push({i,t:clock,good});result=good?'Bien joué':'Raté';resultEnd=clock+.34}
function resolve(n,ok){
 if(n.done)return;
 n.done=true;n.hitAt=beat;n.good=ok;if(ok&&n.k==='cut')effects.push({i:n.i,t:clock,swipe:true,d:n.d});
 if(n.pair&&!auto){
   const other=script.find(z=>z!==n&&z.pair===n.pair);
   if(other.done){
     const both=other.good&&ok&&Math.abs(beat-other.hitAt)*period()<.21;
     other.good=n.good=both;flash(other.i,both);flash(n.i,both)
   }
 }else flash(n.i,ok)
}
const timing=()=>Math.min(.42,.184/period());
function strike(i,move=false){
 if(state!=='run'||auto)return;
 const p=touch[i],n=script.find(n=>n.i===i&&!n.done&&Math.abs(n.b-beat)<timing());
 if(!n||!p)return;
 if(n.k==='tap'&&!move)resolve(n,true);
 if(n.k==='hold'&&!move){n.down=true;n.owner=p.id}
 if(n.k==='cut'&&move&&clock-p.startTime<.58){
    let dx=p.x-p.sx,dy=p.rawY-p.sy;
    let length=n.d?dx*n.d:-dy,other=n.d?dy:dx;
    if(length>Math.min(27,V*.045)&&length>Math.abs(other)*.72)resolve(n,true)
 }
}
function grade(dt){
 if(relay()){gradeRelay(dt);return}
 if(auto)robots();
 if(isFigure())scoreShapes();
 const which=id(),duet=isRail()||isPath();
 if(duet){
  gradeTime+=dt;
  for(let i=0;i<2;i++){
   let ok=isRail()?!!success(i,beat):goodPath(i,beat);
   const p=touch[i];
   if(which==='link'){
     const key=Math.round(beat);
     if(key>=1&&key<=4&&Math.abs(beat-key)<.31&&p){
       let q=twoD(i,key);
       if(Math.hypot((q.x-p.x)/tol,(q.y-inputY(i,beat))/(R*1.65))<1.12&&extraData.link[i]===key-1)extraData.link[i]=key
     }
     ok=!!p
   }
   if(which==='pulseflow'){
    const k=Math.round(beat);if(ok&&k>0&&Math.abs(beat-k)<.19&&!extraData.marks.includes(i*100+k)){
      extraData.marks.push(i*100+k);result='◆';resultEnd=clock+.17
    }
   }

   if(ok)values[i]+=dt;
   let a=traces[i];
   if(!a.length||clock-a.at(-1).time>.013){
    const showPath=which!=='free'||show;
    a.push({x:isRail()?targetX(i,beat):p?.x||center(i),y:inputY(i,beat),time:clock,good:ok&&showPath})
   }
   while(a.length&&clock-a[0].time>1.72)a.shift();
  }
 }
 for(let n of script){
   if(n.done)continue;
   if(n.k==='hold'&&n.down){
     if(touch[n.i]?.id===n.owner)n.held+=dt;
     if(beat>=n.end)resolve(n,n.held>=(n.end-n.b)*.8);
   }else if(beat>n.b+timing())resolve(n,false)
 }
 effects=effects.filter(e=>clock-e.t<.51)
}
function pct(){
 if(isFigure())return forms.checked?Math.round(50*(forms.passed[0]+forms.passed[1])/forms.checked):0;
 if(relay())return relayScore();if(!beat)return 0;
 let count=script.filter(n=>n.done),hits=count.filter(n=>n.good).length;
 let fraction=(values[0]+values[1])/Math.max(.0001,2*gradeTime);
 
 if(id()==='link')fraction=(extraData.link[0]+extraData.link[1])/8*.75+.25*fraction;
 if(id()==='pulseflow')fraction=.75*fraction+.25*extraData.marks.length/32;
 if(!isRail()&&!isPath())fraction=hits/Math.max(1,count.length);
 return Math.round(clamp(fraction)*100)
}
function end(){
 let observer=auto;
 releaseAll();setState('end');panel('end');
 $('score').textContent=observer?'':pct()+' %';
 $('report').textContent=observer?lesson().action+' À toi de jouer.':((isRail()||isPath())&&id()!=='relay'?('Temps sur le tracé par pouce · Gauche '+Math.round(values[0]/gradeTime*100)+' % · Droite '+Math.round(values[1]/gradeTime*100)+' %'):script.filter(n=>n.good).length+' sur '+script.length+' actions réussies.')+(id()==='link'?' Cibles reliées · '+(extraData.link[0]+extraData.link[1])+'/8.':'');
 if(isFigure()&&!observer)$('report').textContent='Figures reconnues · Gauche '+forms.passed[0]+'/'+forms.checked+' · Droite '+forms.passed[1]+'/'+forms.checked+'. La forme compte davantage que la position exacte.';
 if(relay())$('report').textContent=observer?'Au centre, le deuxième pouce prend la bille. À droite, il repart sans lâcher.':handoffs.ok+' / 8 passages de relais · '+Math.round(100*handoffs.follow/Math.max(.001,gradeTime))+' % du trajet suivi.';
 $('heading').textContent=observer?'Geste terminé':'Ton essai';
 $('go').textContent=observer?'Essayer':'Suivant'
}
function stopNote(i,p){
 if(!auto&&state==='run'){
   const n=script.find(n=>n.i===i&&!n.done&&n.down&&n.owner===p.id);
   if(n)resolve(n,Math.abs(beat-n.end)<=timing()&&n.held>=(n.end-n.b)*.8);
 }
}
function grab(i,key,x,y){
 if(auto||touch[i]||!['ready','count','run'].includes(state))return;
 touch[i]={id:key,x,sx:x,y:0,sy:y,rawY:y,startTime:clock};if(direct())anchor[i]=clamp(y,padTop,H-12);
 if(relay()){
  if(state==='ready'){
    let lead=relaySide(beat);
    if(i!==lead||Math.abs(x-relayX(beat))>relayTolerance()*1.7){touch[i]=null;return}
    setState('run');
  }
  senseRelay();ui(true);return;
 }
 if(state==='ready'){
   if(!isRail()&&!isPath()){holdAt=performance.now();setState('count')}
   else if(touch.every(Boolean)){holdAt=performance.now();setState('count')}
 }else if(state==='run')strike(i);
 ui(true)
}
function move(i,x,y){
 const p=touch[i];if(!p)return;
 p.x=clamp(x,W*(i*.5+(relay()?.005:.052)),W*(i*.5+(relay()?.495:.448)));
 p.rawY=y;
 const dy=(y-p.sy)*1.34;
 if(isFigure()){p.drawX=x;p.drawY=dy}
 p.y=clamp(dy,-Math.min(H*.25,185),R*1.44);if(id()==="vertical")p.x=center(i);
 if(relay())senseRelay();else strike(i,true)
}
function letGo(i){
 const p=touch[i];if(!p)return;
 if(relay())senseRelay();else stopNote(i,p);
 touch[i]=null;
 if(state==='count'&&(isRail()||isPath()))setState('ready');
 ui(true)
}
const xy=e=>{let b=box.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
pads.forEach((pad,i)=>{
 pad.addEventListener('pointerdown',e=>{
   if(e.button!==0||auto||touch[i])return;e.preventDefault();
   pad.setPointerCapture(e.pointerId);grab(i,e.pointerId,...xy(e))
 });
 pad.addEventListener('pointermove',e=>{if(touch[i]?.id===e.pointerId)move(i,...xy(e))});
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(ev,e=>{
   if(touch[i]?.id===e.pointerId){if(ev==='pointerup')move(i,...xy(e));letGo(i)}
 })
});
function audioOn(){
 try{
  if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();return true
 }catch{return false}
}
function clickSound(strong,at=audio?.currentTime){
 if(!audio||!met)return;
 let osc=audio.createOscillator(),gain=audio.createGain();
 osc.frequency.value=strong?1060:720;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.078,at+.002);gain.gain.exponentialRampToValueAtTime(.0001,at+.047);
 osc.connect(gain);gain.connect(audio.destination);osc.start(at);osc.stop(at+.055);queued.add(osc);osc.onended=()=>queued.delete(osc)
}
function panel(type='pause'){
 if(state==='panel'||state==='catalog')return;
 previous=state;releaseAll();$('panel').hidden=false;setState('panel');
 $('report').textContent=direct()?'Suis chaque rail au point de contact. Le turquoise confirme le geste. Si le rail devient orange, recentre ton pouce.':lesson().action+' '+lesson().description;
 $('heading').textContent=type==='pause'?'Pause':'Réglages';$('score').textContent=beat>0&&!auto?pct()+' %':'';
 $('go').textContent='Continuer';
 if(relay())$('report').textContent='1 · Appuie à gauche. 2 · Passe la bille au pouce droit au centre. 3 · Arrive à droite et repars en sens inverse.';
 if(isFigure())$('report').textContent='Dessine la forme avec chaque pouce, à ta taille. Tu peux être un peu en avance ou en retard. Chaque main est évaluée séparément.';
 if(previous!=='end'&&script.some(n=>n.down&&!n.done))$('report').textContent+=' Repose le pouce pour reprendre la tenue.'
}
function resume(){
 $('panel').hidden=true;$('catalog').hidden=true;
 if(previous==='end'){if(auto)reset();else gesturePick((chosen+1)%items.length);return}
 if(auto)setState('run');else setState('ready')
}
function openList(){
 if(state!=='panel'){previous=state;releaseAll()}
 $('panel').hidden=true;$('catalog').hidden=false;setState('catalog');
 $('count').textContent=items.length+' exercices. Choisis un geste, puis touche « Voir » pour la démonstration.';
 for(let [i,b] of [...$('entries').children].filter(e=>e.tagName==='BUTTON').entries())b.setAttribute('aria-pressed',chosen===i);
 $('catalog').querySelector('.sheet').scrollTop=0
}
let cur='';
items.forEach((item,i)=>{
 if(cur!==item.group){cur=item.group;let title=document.createElement('h3');title.textContent=cur;$('entries').append(title)}
 const b=document.createElement('button');b.textContent=item.name;b.style.setProperty('--dot',inks[item.kind]);b.onclick=()=>gesturePick(i);$('entries').append(b)
});
$('pause').onclick=()=>panel();$('pick').onclick=$('explore').onclick=openList;
$('close').onclick=()=>{if(previous==='end')reset();else resume()};
$('playback').onclick=()=>reset(!auto);
$('go').onclick=resume;$('restart').onclick=()=>reset();$('watch').onclick=()=>reset(true);
$('cursors').onclick=$('mirr').onclick=setCursor;
$('music').onclick=()=>{met=!met&&audioOn();if(met&&state!=='run')clickSound(true);if(!met)muteFuture();ui(true)};
const speeds=[...$('tempo').children];
speeds.forEach((b,j)=>b.onclick=()=>{rate=j;save();ui(true)});
function write(e,v){if(e.textContent!==v)e.textContent=v}
function ui(force=false){
 const l=lesson(),title=id()==='whole'?names[idx(beat)]:l.name;
 if(force){
   $('cursors').hidden=relay();$('mirr').parentElement.hidden=relay();
   $('mirr').parentElement.firstChild.textContent=isRail()?'Curseurs déportés':'Curseurs au-dessus des pouces';
   $('mirr').setAttribute('aria-pressed',show);$('cursors').setAttribute('aria-pressed',show);
   $('music').setAttribute('aria-pressed',met);write($('playback'),auto?'Jouer':'▷ Voir');
   speeds.forEach((b,j)=>b.setAttribute('aria-pressed',!track&&rate===j));
 }
 write($('section'),(auto?'DÉMO · ':relay()?'RELAIS · ':'')+tempo()+' BPM'+(half?' · × ½':''));
 write($('pattern'),title);
 let count=$('counter').children.length;
 for(let j=0;j<count;j++){
  const el=$('counter').children[j];el.style.setProperty('--p',clamp(beat/total()*count-j)*100+'%');el.classList.toggle('now',j===Math.floor(beat/total()*count))
 }
 let label=l.action,sub=l.description,duet=isRail()||isPath();
 if(state==='ready'){
   label=duet?(touch.some(Boolean)?'Pose le deuxième pouce':beat?'Repose les deux pouces':'Pose tes deux pouces'):(beat?'Touche une zone pour reprendre':'Touche une zone pour lancer');
   sub=l.action
 }else if(state==='count'){
  label=duet?'Garde le contact':'Relâche et prépare-toi';sub=l.action
 }else if(state==='run'){
   if(id()==='whole')label=items[idx(beat)].action;
   sub=auto?'Observe le geste, puis touche « Jouer ».':(resultEnd>clock?result+'   ·   ':'')+pct()+' %   ·   '+tempo()+' BPM';
   if(!auto&&duet&&touch.some(p=>!p)&&id()!=='relay')label='Repose le pouce pour continuer'
 }
 
 if(direct()){
   if(state==='ready'){label=touch.some(Boolean)?'Pose le deuxième pouce':beat?'Reprends sur les empreintes':'Pose les pouces sur les empreintes';sub=l.action}
   if(state==='count')label='Suis la courbe sous chaque pouce';
   if(state==='run'&&touch.every(Boolean)){
     label=auto?'Suis les courbes jusqu’en bas':(resultEnd>clock?result+'   ·   ':'')+pct()+' %   ·   '+tempo()+' BPM';
     sub=auto?'Touche « Jouer » pour essayer.':id()==='whole'?items[idx(beat)].action:l.action
   }
 }
 if(isFigure()&&!auto&&state==='run'){
   sub=forms.until>clock?'Gauche '+(forms.last[0]?'✓':'·')+'     Droite '+(forms.last[1]?'✓':'·'):'Dessine à ta taille, en rythme.';
   if(forms.until>clock&&forms.last.every(Boolean))label='Figure reconnue ✓'
 }
 if(relay()){relayUI();return}write($('tip'),label);write($('sub'),sub);
 for(let i=0;i<2;i++){
   let p=touch[i],pad=pads[i],x=p?p.x:center(i);
   const paired=duet&&!(i===1&&id()==='relay');
   const good=isRail()?success(i,beat):isPath()?goodPath(i,beat):true;
   pad.classList.toggle('on',!!p);pad.classList.toggle('miss',!!p&&paired&&!good&&state==='run'&&id()!=='link');
   pad.style.setProperty('--p',clamp(x/W*2-i,.16,.84)*100+'%');
   pad.lastElementChild.style.marginTop=auto&&p&&paired?clamp(p.y*.38,-R*1.12,R*.48)+'px':'0px';
   let lab=i?'DROITE':'GAUCHE';
   if(!duet&&state==='run'){
    let n=script.find(z=>!z.done&&z.i===i);
    if(n&&n.b-beat<1.6)lab=n.k==='cut'?(n.d===0?'↑ COUPE':n.d===1?'→ COUPE':'← COUPE'):n.k==='hold'?'TIENS':'TAPE'
   }
   write(pad.firstElementChild,lab)
 }
}
const queued=new Set();let timer=null,started=0,baseBeat=0,half=false,track=null,songNode=null,hasClock=false,loading=0;
const tempo=()=>track?clamp(parseFloat($('sbpm').value)||120,50,200):bpm[rate];
const offset=()=>Math.min(Math.max(0,parseFloat($('startat').value)||0),Math.max(0,(track?.duration||1)-.05));
const period=()=>60/tempo()*(half?2:1);
const timeNow=()=>hasClock?audio.currentTime:performance.now()/1000;
const accent=()=>state==='run'?Math.exp(-((beat*(half?2:1))%1)*5):0;
function beatGlow(){
 const top=H<640||land?null:skyY+R*1.6;
 if(!top||id()==='relay')return;
 c.save();
 const k=Math.floor(beat*(half?2:1))%4;
 for(let j=0;j<4;j++){
    c.beginPath();c.arc(W*.5+(j-1.5)*15,top,2.4+(j===k?1:0),0,tau);
    c.fillStyle=j===k?'#92ffe4':'#8578b8';c.fill()
 }
 c.restore()
}
function muteFuture(){for(let o of queued)try{o.stop()}catch{}queued.clear()}
function stopGrid(){
 clearInterval(timer);timer=null;muteFuture();
 if(songNode){try{songNode.stop()}catch{}songNode=null}
}
function pump(){
 if(!hasClock||state!=='run')return;
 const time=audio.currentTime;
 const p=60/tempo();
 while(nextTap<=total()*(half?2:1)){
   const at=started+(nextTap-baseBeat*(half?2:1))*p;
   if(at>time+.132)break;
   if(at>=time-.032&&met)clickSound(nextTap%4===0,Math.max(at,time));
   nextTap++;
 }
}
function startGrid(){
 stopGrid();baseBeat=beat;
 hasClock=!!audio&&audio.state!=='closed'&&(audio.state==='running'||!!track||met);
 started=timeNow()+(track?.035:.005);nextTap=Math.ceil(baseBeat*(half?2:1)-.00001);
 if(track&&hasClock){
   let pos=offset()+beat*period();
   if(pos<track.duration){
    songNode=audio.createBufferSource();songNode.buffer=track;
    songNode.connect(audio.destination);songNode.start(started,pos)
   }
 }
 pump();if(hasClock)timer=setInterval(pump,36);
}
function advance(){
 const t=baseBeat+(timeNow()-started)/period();
 return clamp(t-beat,0,total()-beat)
}
function updatePace(){
 $('half').setAttribute('aria-pressed',half);write($('half'),half?'Un déplacement tous les deux temps':'Un déplacement par temps');
 speeds.forEach((s,j)=>{s.disabled=!!track;s.setAttribute('aria-pressed',!track&&rate===j)});
 $('clearSong').disabled=!track
}
$('half').onclick=()=>{half=!half;updatePace()};
$('songfile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 const token=++loading;
 if(!audioOn())return write($('loadmsg'),'Son indisponible sur ce navigateur.');
 write($('loadmsg'),'Préparation du morceau…');
 try{
  let buffer=await audio.decodeAudioData(await f.arrayBuffer());
  if(token!==loading)return;
  if(state!=='panel')panel();track=buffer;met=false;write($('loadmsg'),f.name+' · '+Math.floor(track.duration)+' s. Touche Rejouer pour partir du début.');
  updatePace();ui(true)
 }catch{if(token===loading)write($('loadmsg'),'Fichier illisible. Essaie un MP3 ou un WAV.')}
};
$('clearSong').onclick=()=>{
 loading++;track=null;$('songfile').value='';met=true;write($('loadmsg'),'Métronome actif.');updatePace();ui(true)
};
function unlock(){
 if(met||track)audioOn()
}
document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
document.addEventListener('click',unlock,{capture:true});
updatePace();

// Les extrémités sont des changements de sens. La bille ne freine jamais au centre.
function newHand(){return {ok:0,judged:0,follow:0,marks:Array.from({length:8},()=>[null,null]),last:[-10,-10],lastId:[0,0],feedback:0,good:false,depart:[]}}
let handoffs=newHand(),serial=0;
function relaySide(b){return Math.cos(Math.PI*.5*(b+.00001))>0?0:1}
function relayX(b){return W*.5-Math.min(W*.267,V*.43)*cos(b*Math.PI*.5)}
function relayTolerance(){return Math.max(23,Math.min(W*.081,50))}
function slot(i){return W/2+(i?1:-1)*Math.min(22,W*.057)}
function ideal(i,b){return i?Math.max(slot(1),relayX(b)):Math.min(slot(0),relayX(b))}
function autoPass(){
 for(let i=0;i<2;i++){
   const active=i===relaySide(beat)||Math.abs(beat-(Math.round((beat-1)/2)*2+1))<.115;
   if(active){
     if(!touch[i])touch[i]={id:40+i,y:0,serial:++serial};
     touch[i].x=ideal(i,beat);touch[i].rawY=lineY
   }else touch[i]=null
 }
}
function senseRelay(){
 const h=handoffs,delta=Math.min(.36,.178/period());
 for(let i=0;i<2;i++){
  const p=touch[i];if(!p)continue;
  if(!p.serial)p.serial=++serial;
  if(Math.abs(p.x-ideal(i,beat))<=relayTolerance()){h.last[i]=beat;h.lastId[i]=p.serial}
  const launch=Math.round(beat*.5);
  if(i===launch%2&&Math.abs(beat-2*launch)<.40&&Math.abs(p.x-relayX(launch*2))<relayTolerance()*1.32)h.depart[launch]=p.serial;
  const j=Math.round((beat-1)/2),centerBeat=j*2+1;
  if(j<0||j>=8||Math.abs(beat-centerBeat)>delta||Math.abs(p.x-slot(i))>relayTolerance()*.97)continue;
  const prev=h.marks[j][i];
  if(!prev||Math.abs(beat-centerBeat)<Math.abs(prev.b-centerBeat))h.marks[j][i]={b:beat,serial:p.serial,id:p.id};
 }
}
function gradeRelay(dt){
 if(auto)autoPass();senseRelay();
 gradeTime+=dt;
 const h=handoffs,i=relaySide(beat);
 const near=Math.abs(cos(Math.PI*beat*.5))<.3;
 const valid=beat-h.last[i]<.08||(near&&beat-h.last[1-i]<.10);
 if(valid){h.follow+=dt;values[i]+=dt}
 const margin=Math.min(.36,.178/period());
 while(h.judged<8&&beat>=1+h.judged*2+margin){
  const j=h.judged++,out=j%2,inc=1-out;
  let a=h.marks[j][out],b=h.marks[j][inc];
  h.good=!!(a&&b&&a.serial!==b.serial&&h.depart[j]===a.serial&&Math.abs(a.b-b.b)*period()<=.205);
  if(h.good)h.ok++;
  h.feedback=clock+.32
 }
}
function relayScore(){
 const h=handoffs;
 if(!gradeTime)return 0;
 const ratio=h.follow/gradeTime;
 return Math.round(100*clamp(h.judged?.58*ratio+.42*h.ok/h.judged:ratio))
}
function relayUI(){
 const active=state==='run',j=Math.min(16,Math.floor(beat+.001)),toRight=(Math.floor(j/2)%2===0);
 const hand=relaySide(beat),idx=j%2===1?1:j===0?0:2;
 const dir=toRight?'droite':'gauche';
 write($('tip'),!active?(beat>0?'Reprends la bille':'Appuie à gauche et glisse au centre'):beat>=16?'Terminé':j%2?'Passe au pouce '+(toRight?'droit':'gauche'):'Glisse vers le centre');
 write($('sub'),!active?(beat>0?'Reprends le mouvement au point lumineux.':'Le pouce droit prend le relais au temps 2.'):auto?'Au bord, repars sans lâcher.':handoffs.ok+' / '+handoffs.judged+' relais   ·   '+relayScore()+' %');
 for(let i=0;i<2;i++){
   const pad=pads[i];pad.classList.toggle('on',active||i!==hand);
   if(!active&&i===hand){pad.style.setProperty('--restX',(ideal(i,beat)-W*.5*i)+'px');pad.style.setProperty('--rest',(lineY-padTop)+'px')}
 }
 const step=active?idx:0;
 for(let k=0;k<3;k++){
   let el=$('steps').children[k];el.classList.toggle('lit',k===step||active&&idx===2&&k===0);
   write(el.lastElementChild,k===1?'Passe':k===0?(j>=2?'Repars':'Appuie'):'Arrive');
 }
}
function drawRelay(b){
 let x=relayX(b),y=lineY,left=relayX(0),right=relayX(2),radius=R*.96,active=state==='run',receiving=relaySide(b);
 const good=beat-handoffs.last[receiving]<.15;
 let tint=(!active||good||auto)?'#63ffcc':'#ffb88a';
 const dir=sin((b+.001)*Math.PI*.5)>0?1:-1;
 c.save();
 let g=c.createLinearGradient(left,0,right,0);g.addColorStop(0,'#52d7ae5e');g.addColorStop(.5,'#c9adffb0');g.addColorStop(1,'#52d7ae5e');
 pathStroke([{x:left,y},{x:right,y}],g,4);
 for(let i=0;i<2;i++){
   let ex=i?right:left;
   let d=Math.abs(ex-x);
   const live=d<radius*1.6;
   halo(ex,y,radius*(live?3.2:2.6),'#4fffc3',live?.42:.14);
   ring(ex,y,radius*1.36,live?'#cdfff3':'#91ead687',2);
   ring(ex,y,radius*1.61,'#8bdcc847',1);
   const sx=slot(i),s=i?1:-1;
   ring(sx,y,radius*.73,'#dfceffb6',1.5);
   if(!touch[i]&&active&&Math.abs(x-W/2)<(right-left)*.21&&i===(dir>0?1:0)){
     ring(sx,y,radius*1.15,'#fff6',1.6);halo(sx,y,radius*2,'#ac7aff',.52)
   }
   const curve=[];
   for(let j=0;j<=32;j++){
    const u=j/32;
    curve.push({x:ex+(sx-ex)*u,y:y-radius*(2.2+.49*sin(u*Math.PI))});
   }
   pathStroke(curve,'#9166ff26',10);pathStroke(curve,'#d7c3ff80',1.5);
   arrow((sx+ex)/2,y-radius*2.7,dir,radius*.84,.98);
   if(active&&touch[i]){
    const p=touch[i],ok=Math.abs(p.x-ideal(i,b))<relayTolerance();
    if(ok)halo(p.x,y,radius*2.3,'#40ffc8',.22)
   }
 }
 if(active&&!reduce){
  for(let m=0;m<14;m++){
    const pts=[];
    for(let j=0;j<28;j++){
     let f=j/27,pos=b-f*.84;
     if(pos<0)break;
     pts.push({x:relayX(pos),y:y+radius*(.37*sin(m*2.39+pos*6+b*1.5)+.19*cos(pos*11+m))*(1-.44*f)})
    }
    if(pts.length>1){
      let e=pts.at(-1),g=c.createLinearGradient(x,y,e.x,y);
      g.addColorStop(0,m%3?'#3effc9bf':'#ecfff7d9');g.addColorStop(1,'#8452ff00');
      pathStroke(pts,g,m%4?1.3:radius*.34)
    }
  }
 }
 if(active||auto){
   artist.orb(x,y,radius,clock,'green');ring(x,y,radius*1.12,tint,2);
   const fast=clamp(1-Math.abs(x-W/2)/(radius*2.3));
   halo(W/2,y,radius*3.2,'#c399ff',fast*.43);
 }
 const topY=Math.max(skyY+R*1.35,lineY-H*(land?.30:.256)),gap=right-left;
 // Les trois prochains repères restent visibles quand les pouces cachent la piste.
 for(let k=0;k<3;k++){
   const xx=left+k*gap*.5;
   let bright=clamp(1-Math.abs(x-xx)/(gap*.44));
   let col=k===1?'#d4b0ff':'#8dffe1';
   halo(xx,topY,R*1.7,col,.1+.42*bright);
   ring(xx,topY,R*.83,col+(bright>.45?'ff':'55'),bright>.45?2:1.1);
   textAt(k===1?'2':k===0?(dir>0?'1':'3'):(dir>0?'3':'1'),xx,topY,bright>.45?'white':col,Math.min(19,R*.77));
   if(k<2)arrow(xx+gap*.25,topY,dir,R*.78,.87)
   if(!land&&H>600){
    const name=k===1?'PASSE':(k===0)===(dir>0)?(b<2?'APPUIE':'REPARS'):'ARRIVE';
    textAt(name,xx,topY-R*1.62,bright>.44?'#cefefa':'#b3afdb',Math.min(13,W*.031))
   }
 }
 if(handoffs.feedback>clock&&!land)textAt(handoffs.good?'RELAIS ✓':'À REPRENDRE',W*.5,topY+R*1.65,handoffs.good?'#74ffda':'#ffc189',12);
 if(H>540&&W/H<1.1){
  textAt('GAUCHE',left,y+R*2.6,'#a5e1dc',11);textAt('CENTRE',W/2,y+R*2.6,'#d2b8fa',11);textAt('DROITE',right,y+R*2.6,'#a5e1dc',11)
 }
 c.restore()
}

function frame(now){
 const dt=clamp((now-last)/1000,0,.15);last=now;
 if(state!=='panel'&&state!=='catalog'){
   clock+=dt;
   if(direct())for(let i=0;i<2;i++){
      const y=touch[i]?.rawY??restY;
      anchor[i]+=(clamp(y,padTop,H-12)-anchor[i])*(1-Math.exp(-dt*18))
   }
   if(state==='count'&&now-holdAt>period()*1000){
     for(let n of script)if(n.down&&!n.done&&touch[n.i])n.owner=touch[n.i].id;
     setState('run')
   }
   if(state==='run'){
     const d=advance(now);
     beat+=d;
     grade(d);
     if(!auto&&(isRail()||isPath())&&!touch.some(Boolean)){
       noHands+=dt;if(noHands>(relay()?.7:.34))setState('ready')
     }else noHands=0;
     if(beat>=total()-.000001)end()
   }
   draw();ui()
 }
 requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['run','count'].includes(state))panel()});
window.addEventListener('blur',()=>{if(['run','count'].includes(state))panel()});
window.addEventListener('resize',resize);
document.addEventListener('contextmenu',e=>e.preventDefault());
reset();ready.catch(()=>{}).finally(()=>{requestAnimationFrame(frame)});
