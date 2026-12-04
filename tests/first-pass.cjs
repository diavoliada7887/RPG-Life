const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const html = fs.readFileSync('first-pass.html','utf8');
const URL = 'https://test.invalid/RPG-Life/first-pass.html';
const key = 'rpg-life-world:first-pass:1';
const liveKey = 'rpg-life-v4';
const sentinel = '{"wallet":{"gold":501},"practiceLogs":[{"id":"untouched"}]}';
for (const mode of ['forge','study']) {
  let snapshot, dom;
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(e.message));
  const open = () => {
    dom = new JSDOM(html,{url:URL,runScripts:'dangerously',virtualConsole:vc,beforeParse(w) {
      w.localStorage.setItem(liveKey,sentinel);
      if (snapshot) w.localStorage.setItem(key,snapshot);
      w.HTMLDialogElement.prototype.showModal = function(){this.setAttribute('open','')};
      w.HTMLDialogElement.prototype.close = function(value){this.returnValue=value;this.removeAttribute('open');this.dispatchEvent(new w.Event('close'))};
    }});
  };
  const pick = selector => dom.window.document.querySelector(selector);
  const node = id => pick('[data-node='+id+']').click();
  const action = id => pick('[data-action='+id+']');
  const storage = () => dom.window.localStorage;
  const read = () => JSON.parse(storage().getItem(key));
  const wallet = () => pick('#wallet').textContent;
  try {
    open();
    assert.match(wallet(),/60 золота/);
    node('pass'); assert.equal(action('finish'),null);
    node(mode); assert.ok(action('build-'+mode).disabled);
    node('camp'); action('task-body').click(); assert.equal(action('task-body'),null);
    assert.equal(read().gold,100);
    node(mode); action('build-'+mode).click();
    assert.equal(read().gold,mode==='forge'?0:20);
    assert.ok(pick('[data-node='+mode+'].built'));
    node(mode==='forge'?'study':'forge'); assert.ok(action('locked').disabled);
    node(mode);
    if (mode==='study') {action('west').click(); assert.equal(read().got,false);}
    action(mode==='forge'?'bridge':'east').click();
    assert.equal(read().got,true);
    action('go-pass').click(); action('finish').click(); assert.equal(action('finish'),null);
    assert.ok(pick('[data-node=pass].victory'));
    const balance=mode==='forge'?50:70;
    assert.equal(read().gold,balance);
    assert.equal(storage().getItem(liveKey),sentinel);
    snapshot=storage().getItem(key); dom.window.close(); open();
    assert.match(wallet(),new RegExp(balance+' золота'));
    pick('#restart').click(); pick('#reset').close('cancel');
    assert.equal(read().gold,balance);
    pick('#restart').click(); pick('#reset').close('yes');
    assert.match(wallet(),/60 золота/);
    assert.equal(storage().getItem(liveKey),sentinel);
    assert.equal(pick('a.backlink').getAttribute('href'),'./#branches');
    assert.deepEqual(errors,[]);
  } finally {dom.window.close();}
}
console.log('PASS: both First Pass routes, one-time costs and rewards, reload and reset, original save unaffected.');
