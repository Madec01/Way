// Exécuter avec Node depuis n'importe quel dossier. Les deux textures existent à la racine du jeu.
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const root=process.env.RIFT_ROOT||path.resolve(__dirname,'../..');
let page=read('index.html').replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>'<script>\n'+read(name)+'\n</script>');
for(const asset of ['orb.png','prism116.webp']){
 const data=fs.readFileSync(path.join(root,asset)).toString('base64');
 page=page.replace("'../../"+asset+"'",()=>"'data:image/"+asset.split('.')[1]+";base64,"+data+"'");
}
fs.writeFileSync(process.argv[2]||path.join(__dirname,'RIFT-Sillages.html'),page);
