// Run from the repository root after changing any game file. Commit sw.js.
const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
const source=fs.readFileSync('sw.js','utf8');
const {files,optional}=vm.runInNewContext(source.split('// BEGIN GENERATED')[0]+'({files,optional})');
const digest=name=>crypto.createHash('sha256').update(fs.readFileSync(name)).digest('base64');
const entry=fs.readFileSync('pulse-cache.js','utf8');
const updated=entry.replace(/const hashes=.*?; \/\/ generated/,'const hashes='+JSON.stringify(Object.fromEntries(optional.map(n=>[n,digest(n)])))+'; // generated');
if(entry!==updated){
  if(process.argv.includes('--check'))throw Error('Run node offline/cache-index.cjs');
  fs.writeFileSync('pulse-cache.js',updated);
}
const tracks=require('node:child_process').execFileSync('git',['ls-files','-z','tracks'],{encoding:'utf8'}).split('\0').filter(Boolean);
// Historical production files stay in Git, outside the playable cache.
const archived=/^tracks\/myboy\/(?:models\/|phoenix(-lite)?\.bin|divas100|banks105|geology105|crust\.|magma\.|long-|.*-head\.)/;
const hashes={};
for(const name of [...new Set([...files,...tracks.filter(name=>!archived.test(name)),...optional])].sort()){
  hashes[name]=digest(name);
}
const release=fs.readFileSync('release.js','utf8').match(/release = 'V(\d+)'/)[1];
const next=source.replace(/way-run-\d+/,'way-run-'+release).replace(/\/\/ BEGIN GENERATED[^]*?\/\/ END GENERATED/,
  '// BEGIN GENERATED\nconst hashes='+JSON.stringify(hashes,null,2)+';\n// END GENERATED');
if(process.argv.includes('--check')){
  if(next!==source)throw Error('Run node offline/cache-index.cjs');
}else fs.writeFileSync('sw.js',next);
