// The loaded app owns one origin/profile-scoped writer from before boot until pagehide.
(function () {
  'use strict';
  const name='rpg-life-v4:session-writer';
  const gate=document.querySelector('#rpgWriterGate');
  const message=document.querySelector('#rpgWriterStatus');
  const shell=document.querySelector('.app-shell');
  const waiting=new AbortController();
  let active=false,departed=false,release;
  const assertActive=()=>{
    if(!active)throw new Error('В этой вкладке запись RPG Life заблокирована.');
  };
  Object.defineProperty(globalThis,'RPGSaveLease',{value:Object.freeze({assertActive,active:()=>active})});
  function holdUI(text){
    shell.hidden=true;shell.inert=true;gate.hidden=false;message.textContent=text;
  }
  async function boot(){
    for(const entry of document.querySelectorAll('script[type="application/x-rpg-bootstrap"]')){
      assertActive();
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.onload=resolve;
        script.onerror=()=>reject(new Error('Не удалось загрузить '+entry.getAttribute('src')));
        script.src=entry.src;
        document.head.append(script);
      });
    }
  }
  function leave(){
    departed=true;active=false;
    waiting.abort();
    release?.();
  }
  window.addEventListener('pagehide',leave);
  window.addEventListener('pageshow', event=>{if(event.persisted&&departed)location.reload();});
  if(typeof navigator.locks?.request!=='function'){
    holdUI('Браузер не поддерживает защиту сохранений. Откройте RPG Life в другом браузере. Данные не изменены.');
    return;
  }
  holdUI('Если RPG Life уже открыт, закройте другую вкладку. Эта откроется автоматически.');
  const hold=new Promise(resolve=>{release=resolve;});
  navigator.locks.request(name,{mode:'exclusive',signal:waiting.signal},async()=>{
    if(departed)return;
    active=true;
    holdUI('Открываю последнюю сохранённую версию…');
    try{
      await Promise.race([boot(),hold]);
      if(departed)return;
      shell.hidden=false;shell.inert=false;gate.hidden=true;
      document.dispatchEvent(new Event('rpg-writer-ready'));
      await hold;
    }finally{active=false;}
  }).catch(error=>{
    if(departed)return;
    holdUI('Не удалось открыть приложение для записи. Обновите страницу. Данные не заменены.');
    console.warn('RPG Life: writer boot failed',error);
  });
})();
