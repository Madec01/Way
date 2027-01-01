// Le tracé mathématique reste celui de stage(). Les déformations concernent
// uniquement la lumière qui s'enroule autour de cette courbe.
function rail(i,b){
 const last=Math.min(4.2,total()-b);if(last<=.001)return;
 const n=72,S=[],t=reduce?0:clock,seed=1.57+i*2.39,y=yAt(i);
 for(let j=0;j<=n;j++){
   const a=j*last/n,p=stage(i,b,a);
   p.u=a+b;p.f=a/4.2;p.ph=p.u*3.1+seed;
   p.fade=last<4.2?ease((last-a)/.45):1;
   p.span=p.w*(.94+.17*sin(p.ph*1.83-t*1.31)+.16*cos(p.ph*.87+t*.75))*p.fade;
   S.push(p)
 }
 for(let j=0;j<=n;j++){
   const v=S[Math.max(0,j-1)],w=S[Math.min(n,j+1)],x=w.x-v.x,d=w.y-v.y,len=Math.hypot(x,d)||1;
   S[j].nx=-d/len;S[j].ny=x/len
 }
 const contact=direct()&&touch[i],good=success(i,b);
 function ink(base,hot){
   const g=c.createLinearGradient(0,y,0,skyY);
   g.addColorStop(0,contact?(good?'#83fbe8': '#ffbd8b'):hot);
   g.addColorStop(.21,base);g.addColorStop(.58,base+'ca');g.addColorStop(.87,base+'66');g.addColorStop(1,base+'00');
   return g
 }
 const hues=[ink('#a058ff','#c783ff'),ink('#c68aff','#e9caff'),ink('#eedcff','#f8efff')];
 c.save();c.globalCompositeOperation='screen';
 // Voile de diffusion, puis fibres plus vives, sans rebord solide.
 for(let k=0;k<32;k++){
   let z=k*2.39996,h=k<8,group=k%4;
   c.beginPath();
   for(let j=0;j<=n;j++){
     let p=S[j],q=p.ph+group*.84;
     const flow=.24*sin(q*1.12-.85*t)+.18*cos(p.ph*2.12+group+t*1.16);
     const twist=.56*sin(z+q*.69+t*.88)+.16*sin(z*1.2+q*1.65-t*.95);
     const drift=(flow+twist)*(h?.83:1)+.09*sin(z+p.ph*3.4+t*1.4);
     const d=p.span*drift;
     c.lineTo(p.x+p.nx*d,p.y+p.ny*d);
   }
   c.globalAlpha=h?.085:(k%7===0?.58:.33+.10*sin(z+t*.6));
   c.lineWidth=h?R*(.52+.22*cos(z)):Math.max(.57,R*(.044+.024*cos(z)));
   c.strokeStyle=h?hues[0]:hues[k%7===0?2:k%2];c.stroke()
 }
 // Des petits grains suivent la matière, sans pointe ni flèche de fin.
 for(let k=1;k<=28;k++){
    const u=(k*.618034+10-(reduce?0:b/4.2)%1)%1;
    if(u*4.2>=last)continue;
    const pos=u*4.2/last*n,j=Math.floor(pos),p=S[j],q=S[j+1];
    if(!q)continue;
    const v=p.span*(.9+.43*sin(k*2.87+t))*(k%2?1:-1);
    c.globalAlpha=p.z*.83*p.fade*ease(u*12);
    c.fillStyle=k%3?'#ddaaff':'#f9edff';c.beginPath();
    c.arc(p.x+(q.x-p.x)*(pos-j)+v*p.nx,p.y+(q.y-p.y)*(pos-j)+v*p.ny,.46+.84*p.z,0,tau);c.fill();
 }
 c.restore()
}
