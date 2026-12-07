const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
process.chdir(path.join(__dirname,'..'));
const hash = data => createHash('sha256').update(data).digest('hex').slice(0,10);
const read = file => fs.readFileSync(file,'utf8');
const assetPattern = /(<script src="|<link rel="stylesheet" href=")([^"?]+)(?:\?[^"]*)?(")/g;
const index = read('index.html');
const nextIndex = index.replace(assetPattern,(_,lead,file,end)=>lead+file+'?v='+hash(fs.readFileSync(file))+end);
const worldAssets=fs.existsSync('assets/world')?fs.readdirSync('assets/world').filter(f=>/\.webp$/.test(f)).sort().map(f=>'assets/world/'+f):[];
const iconDir='assets/rpg/resource-icons';
const resourceIcons=fs.existsSync(iconDir)?fs.readdirSync(iconDir).filter(f=>/\.png$/i.test(f)).sort().map(f=>iconDir+'/'+f):[];
const creatureDir='assets/rpg/buff-creatures';
const creatures=fs.existsSync(creatureDir)?fs.readdirSync(creatureDir).filter(f=>/\.png$/i.test(f)).sort().map(f=>creatureDir+'/'+f):[];
const entries = [...worldAssets,...resourceIcons,...creatures, ...[...nextIndex.matchAll(assetPattern)].map(m=>m[2]+'?v='+hash(fs.readFileSync(m[2])))];
const sw=read('sw.js');
const shellPattern=/(\/\/ BEGIN GENERATED SHELL\n)[\s\S]*?(\/\/ END GENERATED SHELL)/;
assert.match(sw,shellPattern);
const hashesPattern=/(\/\/ BEGIN GENERATED HASHES\n)[\s\S]*?(\/\/ END GENERATED HASHES)/;
assert.match(sw,hashesPattern);
const precache=['./','recovery.html','manifest.webmanifest?v=71','assets/app-icon-192.png?v=71','assets/app-icon-512.png?v=71',...entries];
const fullHash=data=>createHash('sha256').update(data).digest('hex');
const digestFor=url=>fullHash(url==='./'?nextIndex:fs.readFileSync(url.split('?')[0]));
const shell = sw.replace(shellPattern,(_,first,last)=>first+entries.map(url=>'  '+JSON.stringify(url)+',\n').join('')+last)
 .replace(hashesPattern,(_,first,last)=>first+precache.map(url=>'  '+JSON.stringify(url)+': '+JSON.stringify(digestFor(url))+',\n').join('')+last)
 .replace(/rpg-life-shell-[a-f0-9]+/, 'rpg-life-shell-REVISION');
const nextSW=shell.replace('rpg-life-shell-REVISION','rpg-life-shell-'+hash(nextIndex+shell));
if(process.argv.includes('--check')){
 assert.equal(index,nextIndex,'Update asset fingerprints: npm run shell');
 assert.equal(sw,nextSW,'Update offline shell manifest: npm run shell');
}else {fs.writeFileSync('index.html',nextIndex);fs.writeFileSync('sw.js',nextSW);}
