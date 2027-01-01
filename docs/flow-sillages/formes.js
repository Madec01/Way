// Un motif par fenêtre de quatre temps, jugé séparément pour chaque pouce.
// Les paramètres de tolérance restent locaux à cet atelier.
const figures=new Set(['ribbon','infinity','spiral','orbit','wave','vertical','slide']);
function isFigure(){return figures.has(id())}
function shapeState(){return {points:[[],[]],passed:[0,0],checked:0,last:[false,false],until:-1}}
let forms=shapeState();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function normalized(points){
 if(points.length<7)return null;
 // Lissage spatial léger et dédoublonnage des événements immobiles.
 let clean=[],len=0,lo=Infinity,hi=-Infinity,top=Infinity,bot=-Infinity;
 for(let j=0;j<points.length;j++){
  const p=points[j],q=points[j-1]||p,r=points[j+1]||p;
  const m={x:(p.x*2+q.x+r.x)/4,y:(p.y*2+q.y+r.y)/4};
  let d=clean.length?distance(clean.at(-1),m):0;
  if(clean.length&&d<1.6)continue;
  len+=d;m.u=len;clean.push(m);
  lo=Math.min(lo,m.x);hi=Math.max(hi,m.x);top=Math.min(top,m.y);bot=Math.max(bot,m.y)
 }
 if(len<18||clean.length<5)return null;
 const w=hi-lo,h=bot-top,samples=[];
 for(let j=0,k=1;j<=40;j++){
   const u=len*j/40;
   while(k<clean.length-1&&clean[k].u<u)k++;
   const a=clean[k-1],b=clean[k],f=(u-a.u)/(b.u-a.u);
   samples.push({x:(a.x+(b.x-a.x)*f-lo)/Math.max(w,1)-.5,y:(a.y+(b.y-a.y)*f-top)/Math.max(h,1)-.5});
 }
 return {samples,w,h,len}
}
function likeness(actual,ref,kind){
 if(!actual||!ref)return false;
 const p=actual.samples,r=ref.samples,linear=['vertical','slide','wave'].includes(kind),horiz=kind==='slide';
 const size=actual.len/ref.len;
 if(size<.30||size>3.1)return false;
 if(!linear&&(actual.w<Math.max(9,ref.w*.29)||actual.h<Math.max(10,ref.h*.28)))return false;
 if(linear){
   const major=horiz?'x':'y',amplitude=horiz?actual.w:actual.h;
   if(amplitude<(horiz?ref.w:ref.h)*.31||amplitude<10)return false;
   let travel=0;for(let j=1;j<p.length;j++)travel+=Math.abs(p[j][major]-p[j-1][major]);
   if(travel<(kind==='wave'?1.32:2.55))return false;
   let diff=0;for(let j=0;j<p.length;j++)diff+=Math.abs(p[j][major]-r[j][major]);
   return diff/p.length<.315
 }
 const corners=kind==='infinity';
 // Un huit possède deux lobes de sens opposé. Une ligne ou un seul cercle ne suffit pas.
 const area=(lo,hi)=>{
   let a=0;
   for(let j=lo;j<hi;j++)a+=(p[j].x-p[lo].x)*(p[j+1].y-p[lo].y)-(p[j].y-p[lo].y)*(p[j+1].x-p[lo].x);
   return a/2
 };
 const yTravel=p.slice(1).reduce((sum,q,i)=>sum+Math.abs(q.y-p[i].y),0);
 const xTravel=p.slice(1).reduce((sum,q,i)=>sum+Math.abs(q.x-p[i].x),0);
 if(corners&&(yTravel<2.35||area(0,20)*area(20,40)>-.016||distance(p[0],p[20])>.56))return false;
 if((kind==='orbit'||kind==='spiral')&&Math.abs(area(0,40))<.32)return false;
 if(kind==='ribbon'&&(Math.abs(area(0,40))>.4||xTravel<1.38||yTravel>2.05||Math.abs(p[0].y-p[40].y)<.56||Math.abs(p[10].x-p[30].x)<.48))return false;
 // Comparaison après rééchantillonnage à longueur d'arc constante. L'échelle,
 // la vitesse du doigt et l'endroit où il s'est posé peuvent varier.
 for(const flip of [1,-1])for(const vs of [1,-1]){
   let err=0;
   for(let j=0;j<=40;j++)err+=Math.hypot(p[j].x*flip-r[j].x,p[j].y*vs-r[j].y);
   if(err/41<(corners?.295:.31))return true
 }
 return false
}
function matchGesture(points,i,at){
 const ref=normalized(Array.from({length:81},(_,k)=>twoD(i,at+k/20)));
 for(const shift of [0,.38,-.38,.74,-.74])for(const stretch of [0,-.47,.47,-.92]){
   const a=at+shift,z=a+4+stretch;
   let trace=points.filter(p=>p.b>=a-.03&&p.b<=z+.03);
   if(trace.length<7||trace.at(-1).b-trace[0].b<1.9)continue;
   if(trace.some((p,j)=>j>0&&p.b-trace[j-1].b>.65))continue;
   if(likeness(normalized(trace),ref,id()))return true;
 }
 return false
}
function scoreShapes(){
 for(let i=0;i<2;i++)if(touch[i]){
   let p=touch[i],list=forms.points[i];
   if(!list.length||beat>list.at(-1).b+.009)list.push({b:beat,x:p.drawX??p.x,y:p.drawY??p.y})
 }
 const at=forms.checked*4;
 if(at>=total()||beat<Math.min(at+4.74,total())-.00001)return;
 for(let i=0;i<2;i++){
    const ok=matchGesture(forms.points[i],i,at);
    forms.last[i]=ok;forms.passed[i]+=+ok;
    forms.points[i]=forms.points[i].filter(p=>p.b>=at+3.18)
 }
 forms.checked++;forms.until=clock+.68
}
