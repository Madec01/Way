// Negative phase prepares the action. Zero is strike / release, not peak compression.
// A loaded grip can rest at phase zero as long as its gallery is in transit.
const limit=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const f=limit(x);return f*f*(3-2*f)};
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
const names={key:'clavier',lock:'verrou',string:'pince',fist:'tension',grip:'salon',curtain:'salon'};
export function handPose(kind,phase,variant=0){
 const t=Math.max(-1,Math.min(1,phase));
 const grip=kind==='grip'||kind==='curtain',spring=kind==='key'&&variant%4===3,fist=kind==='fist'||spring,pluck=kind==='string';
 const idle=grip||pluck?.23:.14;
 const apex=pluck?-.72:-.38, touch=pluck?-.43:0;
 const raise=ramp(t,-1,apex)*(1-ramp(t,apex,touch));
 const returnAt=grip||pluck?0:fist?.25:.36;
 const release=ramp(t,returnAt,pluck?.35:.79);
 const arm=idle*(1-ramp(t,-1,apex))+raise*(grip?.26:pluck?.37:fist?1:.53+variant%4*.11)+release*(.67-(.67-idle)*ramp(t,.79,1));
 const press=grip||pluck?0:ramp(t,0,.117)*(1-ramp(t,.117,returnAt));
 const clampGrip=ramp(t,-.55,0)*(1-ramp(t,.12,.58));
 const pull=ramp(t,touch,0);
 const channels={
   arm,press,thumb:grip?1-clampGrip:.08+.27*raise,
   reach:pluck?1-pull*(1-ramp(t,.22,.93)):grip?.43*(1-clampGrip):0,
   deflect:pluck?.5+.5*(t<0?pull:Math.exp(-5*t)*Math.cos(28*t)*(1-ramp(t,.8,1))):.5,
   curtain:kind==='curtain'?1:0,
   hammer:variant%4===2?ramp(t,0,.22)*(1-ramp(t,.27,.87)):0,
   slide:ramp(t,0,.41)*(kind==='lock'?1:1-ramp(t,.43,.84))
 };
 for(let i=0;i<4;i++){
   const lift=.11+.045*((variant+i)%3);
   const relax=1-ramp(t,-.68+.086*i,touch)+ramp(t,returnAt+.044*i,.77+.045*i);
   if(grip||fist){
     if(grip&&i<3)channels['span'+i]=kind==='curtain'?0:((variant+i)%4)/3;
     channels['raise'+i]=(.41+.045*((variant+i)%4))*relax;
     channels['curl'+i]=.18*relax;
   }else if(!i||kind==='key'&&i===1){
     channels['raise'+i]=arm*.25+(i&&variant%4!==1?.64:0);
     channels['curl'+i]=pluck?.37*ramp(t,0,.29)*(1-ramp(t,.32,.71)):0;
   }else{
     channels['raise'+i]=lift*(1-clampGrip*.6)+raise*i*.042;
     channels['curl'+i]=.29*ramp(t,-.72+.1*i,-.37+.1*i)*(1-ramp(t,.18+.05*i,.66+.06*i));
   }
 }
 for(let i=0;i<7;i++){
   channels['lock'+i]=kind==='lock'?(i===variant?ramp(t,0,.24):0):ramp(t,.044*i,.2+.044*i)*(1-ramp(t,.32+.04*i,.74+.04*i));
   if(i<5)channels['wave'+i]=ramp(t,i*.091,.136+i*.091)*(1-ramp(t,.155+i*.091,.6+i*.091));
 }
 return {name:spring?'ressort':names[kind],channels};
}
