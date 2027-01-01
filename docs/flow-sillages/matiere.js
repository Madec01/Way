// Adaptation locale du rendu des billes et du tunnel de RIFT.
const colors={tap:'#23eaff',cut:'#ff3959',hold:'#ffb830',flow:'#b665ff'},textures={},prismRows={tap:0,flow:1,pearl:2,cut:3,hold:4},orb=new Image(),prism=new Image();
orb.src='../../orb.png';prism.src='../../prism116.webp';
const ready=Promise.all([prism.decode(),orb.decode()]).then(()=>{
  // Bake small textures once, keeping the white specular detail.
  for (const kind of Object.keys(colors)) {
    const a = document.createElement('canvas');
    a.width = a.height = 384;
    const g = a.getContext('2d');
    g.drawImage(orb, 55, 50, 1130, 1130, 0, 0, 384, 384);
    const pixels = g.getImageData(0, 0, 384, 384),
      data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const [r, b, u] = [data[i], data[i + 1], data[i + 2]];
      if (kind === 'cut') {
        data[i] = u;
        data[i + 1] = r;
        data[i + 2] = 0.23 * b + 0.77 * r;
      }
      if (kind === 'flow') {
        data[i] = 0.65 * u + 0.35 * r;
        data[i + 1] = 0.32 * b + 0.68 * r;
      }
      if (kind === 'pearl') {
        data[i] = 0.8 * b + 0.2 * r;
        data[i + 1] = 0.9 * u + 0.1 * r;
      }
      if (kind === 'hold') {
        data[i] = u;
        data[i + 1] = 0.59 * b + 0.41 * r;
        data[i + 2] = r;
      }
    }
    g.putImageData(pixels, 0, 0);
    textures[kind] = a;
  }
});
function practiceGlass(kind){
  if(!textures.tap)return null;
  if(kind==='violet')return textures.flow;
  if(!textures[kind] && (kind==='orange'||kind==='green')){
    const a=document.createElement('canvas');
    a.width=a.height=256;
    const g=a.getContext('2d');
    g.drawImage(textures.tap,0,0,256,256);
    const pixels=g.getImageData(0,0,256,256),data=pixels.data;
    for(let i=0;i<data.length;i+=4){
      const r=data[i],b=data[i+1],u=data[i+2];
      if(kind==='orange'){
        data[i]=u;data[i+1]=.49*b+.51*r;data[i+2]=r;
      }else{
        data[i+1]=u;data[i+2]=.72*b+.28*r;
      }
    }
    g.putImageData(pixels,0,0);
    textures[kind]=a;
  }
  return textures[kind];
}
function practiceEnamel(ctx,kind,t,r){
  if(!prism.complete||prism.naturalWidth!==2048)return;
  const row=prismRows[kind]??(kind==='violet'?1:2);
  ctx.drawImage(prism,(Math.floor(t*13)&15)*128,row*128,128,128,-r,-r,r*2,r*2);
}

function liquid(c,w,h,lite){
  const v=Math.min(w,h);
  const sky=c.createRadialGradient(w/2,h*.366,0,w/2,h*.366,Math.max(w,h)*.75);
  ['#7456ab','#271b55','#0c1130','#040816'].forEach((col,i)=>sky.addColorStop([0,.09,.43,1][i],col));
  function line(points,ink,size){
    c.beginPath();for(const p of points)c.lineTo(p.x,p.y);
    c.strokeStyle=ink;c.lineWidth=size;c.stroke();
  }
  function ring(x,y,r,ink,size=1,part=1){
    c.beginPath();c.arc(x,y,r,-tau/4,tau*(part-.25));
    c.strokeStyle=ink;c.lineWidth=size;c.stroke();
  }
  // Bake luminous cross sections once. The glow remains soft on low-end
  // devices without running a full-screen filter on every frame.
  const halos=new Map(),mist=new Map();
  function halo(x,y,r,ink,alpha){
    if(!halos.has(ink)){
      const a=document.createElement('canvas');a.width=a.height=128;
      const g=a.getContext('2d'),f=g.createRadialGradient(64,64,0,64,64,64);
      for(const [u,k] of [[0,'ff'],[.16,'bc'],[.37,'5e'],[.68,'14'],[1,'00']])f.addColorStop(u,ink+k);
      g.fillStyle=f;g.fillRect(0,0,128,128);halos.set(ink,a);
    }
    c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='screen';
    c.drawImage(halos.get(ink),x-r,y-r,2*r,2*r);c.restore();
  }
  let time=0;
  function ball(x,y,r,kind){
    const ink=inks[kind],glass=practiceGlass(kind);
    halo(x,y,r*2.35,ink,.98);
    c.save();c.translate(x,y);
    c.beginPath();
    if(kind==='cut'){
      for(const [u,v] of [[0,-1.16],[.83,-.44],[.83,.57],[0,1.08],[-.83,.57],[-.83,-.44]])c.lineTo(u*r,v*r);
      c.closePath();
    }else c.arc(0,0,r,0,tau);
    c.fillStyle='#050923';c.fill();
    c.strokeStyle=ink;c.lineWidth=r*.07;c.stroke();c.clip();
    if(glass){
      c.save();c.rotate(time*.54);
      c.drawImage(glass,-r,-r,r*2,r*2);c.restore();
    }
    c.globalCompositeOperation='screen';c.globalAlpha*=kind==='orange'||kind==='green'?.39:.76;
    practiceEnamel(c,kind,time,r);
    c.rotate(-time*.83);c.globalAlpha*=.48;
    if(glass)c.drawImage(glass,-r,-r,r*2,r*2);
    c.restore();
    c.save();c.translate(x,y+r*1.14);c.scale(1,.17);halo(0,0,r*1.55,ink,.8);c.restore();
  }
  function tunnel(t,beat,roll,thrust,open){
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.save();c.translate(w*.5,h*.366);c.rotate(roll);
    const layers=lite?11:18;
    const phase=t*2.35+thrust;
    for(let i=0;i<layers;i++){
      const z=(i+phase-Math.floor(phase))/layers;
      const r=v*.042*Math.pow(51,z)*(1+open*.34);
      c.save();c.translate(Math.sin(t*.57+z*3)*r*.16,0);
      c.rotate(.28*Math.sin(z*5+t*.45));
      c.globalAlpha=Math.min(1,z*3)*(.64+.25*beat);
      for(let j=0;j<8;j++){
        c.rotate(tau/8);
        c.beginPath();c.moveTo(r,-.38*r);c.lineTo(r,.38*r);c.lineTo(r*1.17,.29*r);c.lineTo(r*1.17,-.29*r);
        c.fillStyle=j%2?'#151332':'#242149';c.fill();
        line([{x:r,y:-.39*r},{x:r,y:.39*r}],j%2?'#6a51a8':'#3e5e9d',1+r*.013);
        line([{x:r,y:-.25*r},{x:r,y:.12*r}],j%2?'#e495ff':'#55e4ff',.7+r*.004);
        line([{x:r,y:.39*r},{x:r*1.26,y:.49*r}],'#6173cb',.8);
      }
      c.restore();
    }
    c.restore();
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#030517ee');shade.addColorStop(.35,'#05052022');shade.addColorStop(1,'#020417ed');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
  }
return {tunnel,orb(x,y,r,t){time=t;ball(x,y,r,arguments[4]||"violet")}}}
