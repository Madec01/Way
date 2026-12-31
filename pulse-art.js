// The First Pulse — all transforms are evaluated from the master transport.
// One bounded view, three reusable textures. No timers or private render loop.
(()=>{
  const {sin,cos,PI,exp,max,min}=Math;
  const tau=PI*2, mix=(a,b,u)=>a+(b-a)*u;
  const ease=(a,b,t)=>{
    const u=min(1,max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const attack=(t,start,length)=>t<start?0:exp((start-t)/length);
  const letters=[
    'M0 126V0H72Q114 0 114 40Q114 69 88 78L115 126H71L49 84H38V126ZM38 30V55H62Q76 55 76 42Q76 30 62 30Z',
    'M125 0H163V126H125Z','M176 126V0H268V33H214V52H262V83H214V126Z',
    'M276 0H382V33H348V126H310V33H276Z'
  ].map(p=>new Path2D(p));
  let c,W,H,shine;
  const gradient=(ctx,x,y,X,Y,...colors)=>{
    const g=ctx.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  };
  function glow(x,y,w,h,color,alpha){
    if(alpha<.005)return;
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=min(alpha,1);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(.52,color+'55');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function arc(ctx,r,a,b,width,color){
    ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function flare(x,y,w,power,color){
    glow(x,y,w*.18,w*.12,color,power*.85);
    glow(x,y,w,1.3,color,power);
    glow(x,y,3,6,'#efffff',power);
  }
  // Rasterise the deck, trim, circuitry and engravings once per crown family.
  const plates=[];
  function crown(k){
    if(plates[k])return plates[k];
    const image=document.createElement('canvas');
    image.width=image.height=880;
    const g=image.getContext('2d');
    g.translate(440,440);
    const metal=gradient(g,-330,-260,300,330,'#557cac','#132449','#070c20','#5776a6','#292f54','#0c1132','#705081','#121530');
    const strip=gradient(g,-340,100,326,-148,'#8effff','#219aff','#5468dc','#b57afa','#ff98ff');
    const n=[12,18,8][k];
    for(let i=0;i<n;i++){
      const a=i*tau/n+.01,b=(i+1)*tau/n-.01;
      const paint=(r,w,color,inset=0)=>arc(g,r,a+inset,b-inset,w,color);
      paint(353,48,'#060c23');paint(360,33,metal);
      paint(377,2,'#acccff90');paint(329,2,'#85aaff9c');
      paint(339,5,strip,.012);paint(344,2,'#dafcffbb',.012);
      paint(360,6,'#070d25',.028);paint(359,1,'#93bafea6',.028);
      if(i%2===0)paint(401,2,strip,.023);
      if(k!==1){
        paint(390,7,'#080f27',.07);
        paint(390,2,metal,.07);
        paint(414,1,'#92d0ffe5',.093);
      }
      arc(g,368,a+.019,a+.045,6,'#ddffff');
      for(let j=0;j<5;j++)arc(g,323,a+.018*j,a+.018*j+.005,5,'#89bfff');
    }
    plates[k]=image;
    return image;
  }
  const stars=Array.from({length:175},(_,i)=>[cos(i*13.7),sin(i*13.7),i*.617%1]);
  function tunnel(t,skip){
    const flight=skip?0:ease(11.36,16,t)*(1-ease(18.64,19.5,t));
    const rush=skip?0:ease(17.79,18.75,t)*(1-ease(18.98,19.62,t));
    const lock=skip?0:attack(t,7.55,.42);
    const slam=skip?0:attack(t,18.98,.58);
    const unveil=skip?1:ease(0,7.55,t)*.35+.65*ease(11.36,15.95,t);
    const calm=motion===0;
    const speed=motion*(flight+.9*rush);
    const clock=motion*t;
    const travel=motion*(t*.126+7*ease(12.1,19.91,t)+2.2*ease(17.8,19.55,t)+.12*max(0,t-49.44));
    c.fillStyle='#020419';c.fillRect(-W/2,-H/2,W,H);
    glow(-159,-92,440,440,'#005f9e',.23+unveil*.45+low*.17);
    glow(145,107,455,380,'#7c18af',.19+unveil*.45+mid*.17);
    glow(0,-12,158,144,'#819dff',.26+flight*.55+low*.15);
    c.lineWidth=.85;
    for(let i=0;i<(lite?54:stars.length);i++){
      const [x,y,p]=stars[i],r=24+((p+travel*.053)%1)*510;
      const len=r*(.003+speed*.046);
      c.strokeStyle=i%2?'#b4fcff83':'#ffb9ffa1';
      c.beginPath();c.moveTo(r*x,r*y);c.lineTo((r+len)*x,(r+len)*y);c.stroke();
    }
    const emerge=skip?1:ease(2,11,t);
    const build=ease(41.83,49.44,t);
    const drive=build*(1-ease(49.44,56,t));
    const radius=(515-175*emerge+62*(1-ease(5.53,7.41,t))+motion*(-18*drive+46*attack(t,49.44,.55)+91*lock+21*body+14*lowRise-70*slam+60*rush));
    const count=lite?6:10;
    for(let k=count-1;k>=0;k--){
      const n=k+Math.floor(travel),z=k+.46+1-travel%1;
      const scale=radius/z;
      const x=flight*motion*sin(clock*.86+z*.55)*42,y=flight*motion*cos(clock+z*.4)*27;
      const angle=n*.32+clock*(n%2?.15:-.16)+motion*high*.035;
      c.save();c.translate(x,y);
      const alpha=ease(count+.29,count-2,z)*ease(.46,.93,z)*(.22+.78*unveil);
      c.globalAlpha=alpha;
      c.rotate(angle);
      // The visible interior wall is deeper on nearer rings.
      const size=scale*1.315;
      const inner=radius/(z+.27);
      arc(c,(scale+inner)*.494,0,tau,scale-inner+.3,'#0b112d');
      arc(c,inner,0,tau,.62,'#526ca6');
      c.drawImage(crown(n%3),-size,-size,size*2,size*2);
      const a=motion*(clock*.4+n+high*.07+build*2.35);
      arc(c,scale*.98,a,a+.63,.95+bright,'#9bfcff');
      arc(c,scale*.98,a+PI,a+.72+PI,.95+bright,'#ffbaff');
      if(!lite&&k<4){
        const q=scale*.98;
        flare(q*cos(a),q*sin(a),44,.24+bright,'#60edff');
        flare(-q*cos(a),-q*sin(a),47,.28+bright,'#f578ff');
      }
      c.restore();
    }
    glow(-161,0,154,236,'#00cbff',.16+flight*.25);
    glow(161,0,154,236,'#ce3aff',.16+flight*.25);
    glow(0,0,288,265,'#05071e',.98-.95*flight);
    glow(0,0,118,116,'#75eaff',flight*(.66+low*.21));
    flare(0,0,148,flight,'#ddffff');
    if(!calm&&slam>.01){
      for(let i=0;i<3;i++)arc(c,40+(1-slam)*(480-i*123),0,tau,2.4-i*.62,'rgba(148,249,255,'+slam*.55+')');
    }
  }

  // Each pair describes corresponding vertices on the outside and inside
  // of the M. Preserve the same strip topology all the way to a bent portal.
  const strips=[
    [[2,80,26,80],[46,7,55,33]],
    [[46,7,55,33],[66,7,61,49],[78,39,70,73],[112,7,105,40]],
    [[112,7,105,40],[135,7,100.6,56],[116,80,94,80]]
  ];
  const pieces=strips.map(rows=>Array.from({length:19},(_,i)=>{
    const f=i/18*(rows.length-1),j=min(rows.length-2,Math.floor(f));
    return rows[j].map((x,k)=>mix(x,rows[j+1][k],f-j));
  }));
  function polygon(points,dx,dy,color,edge){
    c.beginPath();
    for(const p of points)c.lineTo(p[0]+dx,p[1]+dy);
    c.closePath();
    if(color){c.fillStyle=color;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=.8;c.stroke()}
  }
  function studio(t){
    if(t>17.9)return;
    const lock=attack(t,7.55,.34),after=attack(t,7.68,.22)+attack(t,7.79,.16);
    const held=t>=7.55&&t<11.36;
    const world=min(1.38,W/350);
    const arrive=ease(0,2.56,t);
    const contract=ease(5.53,7.39,t);
    const highlight=.28+shine*(lock*.63+after*.18+bright*.3);
    const exit=ease(11.36,14.4,t);
    c.save();c.scale(world,world);
    glow(0,-29,150,119,'#2388ec',.19+.44*contract+highlight*.3);
    if(held)for(const when of [7.55,7.68,7.79]){
      const power=attack(t,when,.42);
      if(power>.01){
        c.globalAlpha=power*(when===7.55?.89:.39)*shine;
        c.translate(0,-33);
        arc(c,30+(1-power)*(motion?301:40),0,tau,1+power,'#79efff');
        c.translate(0,33);
      }
    }
    for(let j=0;j<3;j++){
      const side=j-1,delta=t-11.36-[0,.36,.19][j];
      const morph=ease(.3,3.83,delta);
      const separate=ease(0,1.5,delta);
      const turn=ease(2.56+j*.25,5.53+j*.15,t);
      const gap=(1-contract)*19+(1-ease(7.46,7.55,t))*3.8;
      const air=(1-turn)*motion;
      const lean=air*(.56+.31*j+.18*sin(t*1.53+j));
      const yaw=air*(1.32+.35*turn+.24*sin(t*1.46+j))*(side||1);
      const spread=(side===0?-1:1);
      const bounce=motion*lock*sin((t-7.55)*35)*3;
      const X=side*(gap+air*(46+9*arrive)+bounce+separate*48);
      const Y=-38+spread*(gap*.51+air*(23+j*16)+separate*44+bounce);
      const zoom=1+.1*contract+.12*exit+air*(.28-j*.24);
      const radius=106+65*ease(2,4.7,delta)+motion*410*ease(4.5,6.51,t-11.36);
      const fade=1-ease(16.67,17.90,t);
      const outer=[],inner=[];
      for(let i=0;i<=18;i++){
        const pair=pieces[j][i],a=PI*.5+j*tau/3+.021+i/18*(tau/3-.042);
        for(let l=0;l<=1;l++){
          const x=pair[l*2]-68-side*42,y=pair[l*2+1]-43.5;
          const depth=275/(275-x*sin(yaw));
          const u=(x*cos(yaw)*cos(lean)-y*sin(lean))*depth+side*42;
          const v=(x*cos(yaw)*sin(lean)+y*cos(lean))*depth;
          const r=radius+(1-l)*23;
          (l?inner:outer).push([mix(X+zoom*u,r*cos(a),morph),mix(Y+zoom*v,r*sin(a),morph)]);
        }
      }
      const border=outer.concat(inner.reverse());
      c.globalAlpha=fade;
      const edge=j===2?'#e98fff':'#58ebff';
      const glintX=outer[9][0],glintY=outer[9][1];
      glow(glintX,glintY,73,71,edge,.16+bright*.23);
      polygon(border,2+air*7,6,'#122044',edge);
      polygon(border,.7,2.4,'#385176','#6384b2');
      const light=ease(.07,2.8,t)*.58+turn*.42;
      c.globalAlpha=fade*(.04+light*.96);
      const chrome=gradient(c,-42,-88,2,10,'#81b5ff','#eaffff','#e2f8ff','#8daddd','#c2d6ff','#faffff');
      polygon(border,0,0,chrome);
      if(morph>0){
        c.globalAlpha=fade*morph;
        polygon(border,0,0,gradient(c,-131,-115,144,177,'#1b2b4b','#799ece','#16234b','#9e9aec','#4f456e'));
      }
      c.globalAlpha=fade;
      polygon(border,0,0,null,'#ddf8ff');
      c.save();c.clip();
      const sweep=((motion*t*.58+j*.32)%1-.5)*410;
      glow(sweep,glintY,30,162,'#ffffff',.62+bright*.32);
      c.restore();
      if(morph>.9){
        c.globalAlpha=fade*ease(.9,1,morph);
        const a=PI*.5+j*tau/3+.046;
        arc(c,radius+6,a,a+tau/3-.09,2.1,edge);
        arc(c,radius+15,a,a+tau/3-.09,3,'#0e2453');
        for(let l=0;l<3;l++)arc(c,radius+14,a+.11+l*.63,a+.174+l*.63,4,'#dbfeff');
      }
      if(!held){
        const tip=outer[Math.floor((t*.84*motion+j*.28)%1*18)];
        flare(tip[0],tip[1],54,.19+shine*.31+high*.26+bright*(.5+.5*cos(j*PI+t*6.6)),edge);
      }
    }
    if(t>=7.55){
      c.globalAlpha=1-ease(11.36,12.12,t);
      c.textAlign='center';c.font='900 34px sans-serif';c.letterSpacing='5px';
      c.fillStyle='#f7fcff';c.fillText('MADEC',3,45);
      c.font='600 13px sans-serif';c.letterSpacing='9px';c.fillStyle='#84f6ff';c.fillText('GAMES',5,73);
      flare((t-7.55)*60*motion,5,145,(.31+highlight)*(1-ease(8.33,9.87,t)),'#ccffff');
    }
    c.restore();
  }
  function title(t,skip){
    const hit=skip?0:attack(t,18.98,.52),reveal=skip?1:ease(17.91,18.91,t);
    c.save();c.translate(0,-14);
    const s=min(W*.78/413,1.12);
    c.scale(s,s);c.globalAlpha=reveal;
    glow(0,0,370,152,'#01041b',1);
    glow(0,0,270,115,'#070d2c',1);
    glow(-48,0,170,169,'#0eb4ee',.06+low*.2+hit*.33);
    const chrome=gradient(c,-12,-12,10,140,'#5395e2','#f9ffff','#ebfaff','#b5bfea','#f9ffff','#8f9cdd');
    for(let j=0;j<4;j++){
      const when=[18.63,18.75,18.86,18.98][j];
      const p=skip?1:ease(when-.57,when,t);
      if(!p)continue;
      c.save();c.globalAlpha=p;
      const fly=motion*(1-p);
      c.scale(1-fly*.52,1-fly*.52);
      c.translate(-182,(j%2?1:-1)*145*fly-61);
      c.transform(1,0,-.17,1,0,0);
      for(let i=7;i>=1;i-=3){
        c.fillStyle=i===7?(j<2?'#00ceff':'#bc50ff'):'#203975';
        c.save();c.translate(0,i);c.fill(letters[j]);c.restore();
      }
      c.fillStyle=j===1?'#68faff':chrome;c.fill(letters[j]);
      c.clip(letters[j]);
      const beam=motion*(t%5-1)*355;
      if(beam>0&&beam<550)glow(beam-64,55,64,200,'#ffffff',.87);
      if(hit>.01)glow(149,66,119,149,'#61ffff',hit);
      c.restore();
    }
    c.globalAlpha=skip?1:ease(18.9,19.22,t);
    flare(-54,70,94,.6+bright*.39,'#47eeff');
    flare(127,-61,103,.6+high*.28,'#ffbaff');
    for(let i=-35;i<=35;i++){
      const u=Math.abs(i);
      const amp=u<6?low:u<12?body:u<22?mid:high;
      const h=1+(.5+.5*cos(i*.64+motion*t*4))*(2+amp*18)*(1-u/38);
      c.fillStyle=i<0?'#62faff':'#ffc5ff';
      c.fillRect(i*4,100-h*.5,1.8,h);
    }
    c.restore();
  }
  let motion,lite,low,body,mid,high,lowRise,bright;
  window.paintPulse=(canvas,t,phase,channels,calm,light,quality,skipped=false)=>{
    c=canvas.getContext('2d',{alpha:false});
    if(!c)return;
    motion=calm?0:1;lite=quality;shine=light*(calm?.22:1);
    [low,body,mid,high,lowRise,bright]=channels;
    low*=shine;high*=shine;mid*=shine;bright*=shine;lowRise*=shine;body*=shine;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const scale=min(devicePixelRatio,lite?1:1.55,(lite?700:1340)/max(w,h));
    const a=Math.round(w*scale),b=Math.round(h*scale);
    if(canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b}
    const unit=min(a,b)/400;W=a/unit;H=b/unit;
    c.setTransform(unit,0,0,unit,a/2,b/2);
    const skip=phase==='title'&&(skipped||t<18.98);
    tunnel(t,skip);
    if(!skip&&t<17.91)studio(t);
    if(skip||t>17.91)title(t,skip);
    const shade=gradient(c,0,.26*H,0,.5*H,'#02041c00','#02041ca8','#02041cef');
    c.fillStyle=shade;c.fillRect(-W/2,.26*H,W,.25*H);
  };
})();
