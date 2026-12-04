#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname,'../..');
const read = file => fs.readFileSync(path.join(root,file),'utf8').trim();
const here = file => read('tools/character-migration/'+file);
const hash = source => "'sha256-"+createHash('sha256').update(source,'utf8').digest('base64')+"'";
const htmlSafe = (text,tag) => {
  // A raw HTML closing tag inside inline trusted JS/CSS would terminate its CSP-hashed block.
  if(new RegExp('</'+tag,'i').test(text))throw new Error('Invalid inline '+tag+' content');
  return text;
};
function build() {
  const localRestore=read('runtime/local-restore.js');
  const dbOrigin=localRestore.match(/https:\/\/[a-z0-9]+\.supabase\.co/u)?.[0];
  if(!dbOrigin)throw new Error('Could not resolve legacy image origin.');
  const decodeBridge=`(() => {
  const module={exports:{}};
  const require=id=>{
    if(id!=='../game/economy.js')throw new Error('Unexpected offline module');
    return globalThis.RPGWorldEconomy;
  };
  ${localRestore}
  globalThis.RPGOfflineRestore=Object.freeze({
    decode:raw=>module.exports.decode(raw,[${JSON.stringify(dbOrigin)}]),
    MAX:module.exports.MAX,
  });
})();`;
  const scripts=['game/catalog.js','game/practice-recipes.js','game/resource-trade.js','game/economy.js','game/character-migration.js']
    .map(read).concat(decodeBridge,here('report.js')).map(s=>htmlSafe(s,'script'));
  const css=htmlSafe(here('report.css'),'style');
  return here('report.html.in').replace(/__SCRIPTS__|__STYLES__|__CSS__|__INLINE_SCRIPTS__/g,token=>({
    __SCRIPTS__:scripts.map(hash).join(' '),__STYLES__:hash(css),__CSS__:css,
    __INLINE_SCRIPTS__:scripts.map(script=>'<script>'+script+'</script>').join('\n')
  }[token]))+'\n';
}
if(require.main===module){
  if(process.argv.length!==3)throw new Error('Usage: node tools/character-migration/build.cjs OUTPUT.html');
  fs.writeFileSync(path.resolve(process.argv[2]),build(),'utf8');
}
module.exports=build;
