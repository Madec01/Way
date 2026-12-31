// Rue inversée, chambre des soupapes et retour du sceau. Distances en mètres.
const ease=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
export function rues({u,t,s,d,low,rig}){
  function show(name,z,pose=s,x=0,y=0,size=1,yaw=0,pass=11,reach=12){
    const r=z-d;
    if(r < -reach || r>108+reach)return;
    rig.place(x,y,r,size,yaw,1,ease(r,108+reach,78+reach));
    rig.draw(u,name+(low||r>46?'Low':''),pose,pass);
  }
  // Repeated static blocks share a pose. Flush at the uniform array limit
  // and at each LOD boundary without sorting translucent silhouettes.
  let pending='',count=0;
  function flush(pose,pass){
    if(count)rig.draw(u,pending,pose,pass);
    count=0;
  }
  function block(name,z,pose,x,y,size,yaw,pass,reach=12){
    const r=z-d;
    if(r < -reach || r>108+reach)return;
    const mesh=name+(low||r>46?'Low':'');
    if(count===14||mesh!==pending)flush(pose,pass);
    pending=mesh;
    rig.place(x,y,r,size,yaw,1,ease(r,108+reach,78+reach));
    count++;
  }
  // Stagger the skyline without ever respawning towers inside the frustum.
  for(const k of [-1,1]){
    const pitch=low?32:22;
    const first=Math.floor(d/pitch);
    for(let i=first;i<first+7;i++){
      const z=i*pitch+k*6;
      block('belvedere',z,s,k*(30+7*Math.sin(i*17)),(i%4)*4-13,1.3+.3*Math.cos(i*13+k),k*.48,5,21);
    }
  }
  flush(s,5);
  for(let i=0;i<14;i++)rig.place(0,0,(Math.floor(d/4)+i)*4-d,1,0,1,ease(i,13,9));
  rig.draw(u,low?'brideLow':'bride',s,10);
  const tower={punch0:s.coil,punch1:s.bass,punch2:s.impact};
  for(const [a,b] of [[0,185],[856,1100],[1210,1365]]){
    for(let z=a;z<b;z+=16){
      if(z<d-26||z>d+135)continue;
      for(const k of [-1,1]){
        const row=(z-a)/16;
        const x=(a>1200?14+(z-1210)*.14:a?12:8.6)+2*Math.cos(row);
        block('facade',z+4*k,tower,k*x,(row%3-1)*3-(a>1200?13:0),1,k*.84,1);
      }
    }
  }
  flush(tower,1);
  for(let i=0;i<16;i++){
    const wake=4.4685+i*.67;
    show('rue',6+i*12,{roll:ease(t,wake+3,wake+5),page0:ease(t,wake+.6,wake+2),page1:ease(t,wake+.3,wake+1.7),page2:ease(t,wake,wake+1.4)});
  }
  show('rame',114-13*(t-4.4685),s,-1.47,4.14);
  for(const z of [48,53]){
    const a=4.4685+(z-48)*.018;
    const pluck=x=>Math.max(0,Math.min(1,.44+(t-a-x)/1.44));
    show('pince',z,{pluck0:pluck(0),pluck1:pluck(.04),pluck2:pluck(.08),jaw:Math.min(1,Math.max(0,.56+(t-a)/1.13))});
  }
  show('machine',9,{jack:ease(t,0,.3646)*ease(t,.86,.3646),echo:ease(t,.25,.49)*ease(t,.93,.49)});
  show('conduit',203);
  show('pavillon',196,{bell:s.brass},-6,1,1,-.42,2);
  show('pavillon',202,{bell:s.slide},6,1,1,.42,2);
  for(let z=865;z<1100;z+=12){
    if(z<d-10||z>d+108)continue;
    const bay=Math.floor((z-865)/60);
    const start=[92.5832,96.3066,99.9944,104.0725][bay]+((z-865)%60)*.014;
    const phase=ease(t,start,start+2.86);
    for(let j=0;j<4;j++)show('rue',z,{quadrant:j/4,roll:bay%2?1-phase:phase,page0:s.bass*.25,page1:s.strings*.28,page2:s.synth*.24});
  }
  for(const [z,k] of [[1021,-1],[1039,1]]){
    const delay=k===1?.38:0;
    const answer=ease(t,107.3539+delay,109.1981+delay)*ease(t,111.0474+delay,109.64+delay);
    show('machine',z-6,{jack:answer,echo:s.brass},0,0,.82);
    show('pavillon',z,{bell:answer},k*3.86,.22,.59,k*.44,2);
  }
  for(const [z,start] of [[888,92.5832],[918,96.3066],[952,99.99],[990,104.0725],[1025,109.1981],[1069,111.0724],[1118,114.77],[1142,118.4579],[1159,120.2969]]){
    const open=delay=>ease(t,start+delay,start+delay+1.32);
    show('rotor',z,{release0:open(0),release1:open(.17),release2:open(.35)},0,0,.66,0,4);
  }
  // Three sectors of a single engraved dial. Reverse the fracture at the coda.
  const part=(a,b)=>ease(t,a,b)*.56+ease(t,b+1.4,b+3.46)*.44;
  show('cadran',122+40*ease(t,8,11.8),{part0:part(6,8),part1:part(6.7,8.7),part2:part(7.4,9.4)},0,.35,1.15,0,12);
  show('cadran',1368,{part0:.56+ease(t,140.6035,142.11)*.44,part1:.56+ease(t,140.6092,143)*.44,part2:.56+ease(t,141,144.033)*.44,edge:ease(t,144.437,147.44)},0,.35,2.1,0,12,32);
}
