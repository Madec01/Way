// Final Battle Drop • instrumentation by master time, shared by every difficulty.
// Session.notes is a playable copy. Never mutate the chart or its path.
const colors=new Map([
  [14240,'violet'],[29000,'green'],[38950,'orange'],[49550,'orange'],
  [55730,'violet'],[78650,'violet'],[93190,'green'],[115730,'orange'],
  [128970,'green'],[131335,'green'],[142220,'violet'],[150150,'orange'],
  [162470,'green'],[165890,'green'],[173080,'green'],[202120,'violet'],
  [211030,'green'],[230440,'orange']
]);
export const instructions={violet:'Violet · Monte doucement',green:'Vert · Glisse vers le centre',orange:'Orange · Dessine librement'};
export function arrangeSilk(notes){
  for(const n of notes){
    if(n.kind!=='flow'||!n.path?.length)continue;
    n.sillage=colors.get(Math.round(n.time*1000))??'violet';
    n.flowAxis=n.sillage==='green'?(n.side<0?'right':'left'):'up';
  }
}
