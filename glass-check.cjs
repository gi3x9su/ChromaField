const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const dir=__dirname,html=fs.readFileSync(path.join(dir,'glass-studio.html'),'utf8');
const refs=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
for(const f of refs)if(!fs.existsSync(path.join(dir,f)))throw Error('Missing '+f);
for(const f of fs.readdirSync(dir).filter(f=>/^glass-.*\.js$/.test(f))){
  cp.execFileSync(process.execPath,['--check',path.join(dir,f)],{stdio:'inherit'});
}
console.log('Studio scripts and asset references checked.');
