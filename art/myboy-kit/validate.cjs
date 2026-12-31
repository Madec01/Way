const fs=require('fs'),v=require('gltf-validator');
(async()=>{for(const n of fs.readdirSync('models')){
 const r=await v.validateBytes(new Uint8Array(fs.readFileSync('models/'+n)),{maxIssues:200});
 console.log(n,JSON.stringify([r.issues.numErrors,r.issues.numWarnings,r.info.totalTriangleCount,r.info.animationCount]),JSON.stringify(r.issues.messages.filter(z=>z.severity<2).slice(0,3)));
}})()
