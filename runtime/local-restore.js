// Local restore only. This module never uploads a file or writes to Supabase.
(function (root) {
  'use strict';
  const STATE = 'rpg-life-v4';
  const SAFETY = 'rpg-life-local-before-import';
  const DIRTY = 'rpg-life-unsynced';
  const DIRTY_AT = 'rpg-life-unsynced-at';
  const MAX = 4 * 1024 * 1024;
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const own = (x,k) => Object.prototype.hasOwnProperty.call(x,k);
  const bad = text => { throw new Error(text); };
  const collections = [
    'practices','practiceLogs','creativeLines','creativeLogs','creativePractices',
    'projects','states','bosses','campaigns','rewards','achievements'
  ];
  const laterArrays = [
    'bossHitLog','buffClaims','buffDefinitions','currencyDeletedKeys','currencyLedger',
    'gryzliki','houseResourceLedger','rewardPurchases','periodReports47'
  ];
  const laterObjects = ['resources','houseResources','dayMemories','practiceChecklistDrafts','assetMigrations','currencyMilestones'];
  const dateFields = new Set(['date','deadline','targetDate','victoryDate','startDate','endDate','createdAt','updatedAt','at','day','localDate']);
  const machineFields = /^(?:id|[a-z][A-Za-z]*Id|rank|type|kind|tier|currency|status|significance)$/;
  const numericFields = new Set(['gold','diamonds','price','amount','total','baseDone','kcal','value','count','hours','minutes','rewardGold','rewardDiamonds','done','strength','run','progress','delta','dailyTarget']);
  const listFields = new Set(['stages','microtasks','final','transactions','options','checks','variants','checkItems','practiceIds','types','entries']);
  const blockedKeys = new Set(['__proto__','prototype','constructor','toString','valueOf','hasOwnProperty','isPrototypeOf','propertyIsEnumerable','toLocaleString','__defineGetter__','__defineSetter__','__lookupGetter__','__lookupSetter__']);
  const maxNumber=Number.MAX_SAFE_INTEGER;
  const numericString = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
  function nonnegative(x){ return typeof x==='number' && Number.isFinite(x) && x>=0 && x<=maxNumber; }
  function validDay(s){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d=new Date(s+'T00:00:00Z');
    return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
  }
  function validDate(s) {
    if(validDay(s)) return true;
    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(s)&&validDay(s.slice(0,10))&&Number.isFinite(Date.parse(s));
  }
  function safePicture(s, allowedOrigins) {
    if(s==='') return true;
    if(/^data:image\/(?:png|jpe?g|gif|webp|avif|bmp|x-icon);base64,[A-Za-z0-9+/]+={0,2}$/i.test(s))return true;
    if(/^assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:png|jpg|jpeg|gif|webp|avif|bmp|svg)$/i.test(s))return true;
    if(/[\s<>"'\x60\\]/u.test(s))return false;
    try{
      const u=new URL(s);
      return u.protocol==='https:' && !u.username && !u.password && !u.hash &&
        allowedOrigins.includes(u.origin) &&
        /^\/storage\/v1\/object\/(?:sign|public)\/rpg-assets\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+$/.test(u.pathname) &&
        [...u.searchParams.keys()].every(k=>k==='token');
    }catch{ return false; }
  }
  function scan(value, allowedOrigins) {
    let count=0;
    function walk(v, k, depth) {
      if(++count>250000 || depth>26)bad('Слишком много данных или уровней вложенности.');
      if(v===null){
        if(listFields.has(k))bad('Неверный формат списка в JSON.');
        return;
      }
      if(listFields.has(k)&&!Array.isArray(v))bad('Неверный формат списка в JSON.');
      if(v===undefined||typeof v==='function')bad('Неподдерживаемые данные JSON.');
      if(k==='imageData') {
        if(typeof v!=='string'||!safePicture(v,allowedOrigins))bad('Неподдерживаемая картинка или внешний адрес в JSON.');
        return;
      }
      if(k==='imagePath') {
        if(typeof v!=='string'||(v!==''&&!/^(?:[A-Za-z0-9_-]+\/)+[A-Za-z0-9_.-]+$/u.test(v)))bad('Недопустимый путь к картинке.');
        return;
      }
      // Earlier ledger backfills wrote local noon without a time-zone suffix.
      const legacyLocalAt=k==='at'&&typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(v)&&validDay(v.slice(0,10));
      if(dateFields.has(k)&&(v!==''&&(typeof v!=='string'||(!validDate(v)&&!legacyLocalAt))))bad('Некорректная дата в JSON.');
      if(machineFields.test(k)&&(typeof v!=='string'||!/^[-\p{L}\p{N}:_.|/ ]*$/u.test(v)||v.length>300))bad('Недопустимый идентификатор или служебное значение.');
      if(numericFields.has(k)&&typeof v!=='number'&&typeof v!=='boolean'&&
         !(typeof v==='string'&&(v===''||(numericString.test(v)&&Math.abs(Number(v))<=maxNumber))))bad('Некорректное числовое значение в JSON.');
      if(typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>maxNumber))bad('Слишком большое числовое значение в JSON.');
      if(typeof v==='string'){
        // Legacy templates interpolate several raw fields into HTML. Never accept tags,
        // control characters or quote-plus-attribute syntax in imported saved data.
        if(v.length>65536||/[<>\u0000-\u0008\u000B\u000C\u000E-\u001F]/u.test(v)||/["'\x60][\s"'\x60]*[A-Za-z_:\-][^\s=]{0,80}(?:\s*=|\s*\/?>)/u.test(v))bad('В JSON есть неподдерживаемая разметка или слишком длинное текстовое поле.');
        // These values are used in inputs or computed templates without HTML escaping.
        if(['unit','color','icon','style','className'].includes(k)&&/["'\x60]/u.test(v))bad('В служебном поле JSON обнаружены кавычки.');
        return;
      }
      if(Array.isArray(v)) {
        if(v.length>50000)bad('Один из списков JSON слишком велик.');
        for(const item of v)walk(item,'',depth+1);
      }else if(object(v)){
        for(const [key,item] of Object.entries(v)){
          if(key.length>300||blockedKeys.has(key)||/[<>"'\x60\x00-\x1f]/u.test(key))bad('Недопустимое имя поля JSON.');
          walk(item,key,depth+1);
        }
      }
    }
    walk(value,'',0);
  }
  function decode(raw, allowedOrigins = []) {
    if(typeof raw!=='string'||raw.length===0||raw.length>MAX||
        new TextEncoder().encode(raw).byteLength>MAX)bad('Допустим JSON размером до 4 МБ.');
    if(raw.charCodeAt(0)===0xfeff)raw=raw.slice(1);
    let parsed;
    try{parsed=JSON.parse(raw);}catch{bad('Не удалось прочитать JSON. Проверьте, что файл целый.');}
    if(!object(parsed))bad('В файле нет сохранения RPG Life.');
    let snapshot=parsed, label='Локальный снимок RPG Life', exportedAt='';
    if(own(parsed,'state')){
      if(parsed.kind==='rpg-life-local-backup'&&parsed.version===1){
        label='Локальная копия RPG Life';
        exportedAt=parsed.exportedAt;
      }else if(parsed.kind==='daily-safety-backup'&&parsed.version===1){
        label='Ежедневная копия RPG Life';
        exportedAt=parsed.createdAt;
      }else if(!own(parsed,'kind')&&!own(parsed,'version')&&typeof parsed.at==='string'&&validDate(parsed.at)){
        label='Историческая страховочная копия';
        exportedAt=parsed.at;
      }else bad('Версия или формат резервной копии не поддерживается.');
      snapshot=parsed.state;
    }
    if(!object(snapshot)||!object(snapshot.wallet)||
       !nonnegative(snapshot.wallet.gold)||!nonnegative(snapshot.wallet.diamonds))bad('В сохранении отсутствует корректный баланс.');
    for(const key of collections){
      if(!Array.isArray(snapshot[key])||
         snapshot[key].some(row=>!object(row)||typeof row.id!=='string'||!row.id))bad('В файле нет полного набора данных RPG Life.');
    }
    for(const key of laterArrays)if(own(snapshot,key)&&!Array.isArray(snapshot[key]))bad('Неверная структура дополнительного журнала.');
    for(const key of laterObjects)if(own(snapshot,key)&&!object(snapshot[key]))bad('Неверная структура дополнительных настроек.');
    const bank=snapshot.campaigns.find(row=>row.id==='calbank');
    if(!bank||!nonnegative(bank.baseDone)||!nonnegative(bank.total)||bank.total===0||
       !Array.isArray(bank.transactions)||bank.transactions.some(row=>!object(row)))bad('В копии нет полноценного банка калорий.');
    for(const key of ['practiceLogs','creativeLogs']){
      if(snapshot[key].some(row=>!validDay(row.date)||
          (key==='practiceLogs'&&(typeof row.practiceId!=='string'||!row.practiceId))||
          (key==='creativeLogs'&&(typeof row.lineId!=='string'||!row.lineId))))bad('Одна из записей журнала имеет неверную дату или идентификатор.');
    }
    for(const p of snapshot.practices){
      if(typeof p.name!=='string'||(p.rhythm!=null&&!object(p.rhythm))||
         (p.branches!=null&&!object(p.branches))||(p.metrics!=null&&(!Array.isArray(p.metrics)||p.metrics.some(x=>typeof x!=='string'&&!object(x))))||
         (p.variants!=null&&(!Array.isArray(p.variants)||p.variants.some(x=>!object(x)))))bad('Неверная структура одной из практик.');
    }
    for(const b of snapshot.bosses){
      if(typeof b.title!=='string'||(b.stages!=null&&(!Array.isArray(b.stages)||b.stages.some(x=>!object(x)))))bad('Неверная структура одного из боссов.');
    }
    const economy=typeof module==='object'&&module.exports?require('../game/economy.js'):root.RPGWorldEconomy;
    if(own(snapshot,'world')&&!economy?.readWorld(snapshot))bad('Неверная или неподдерживаемая структура игрового мира.');
    scan(snapshot,allowedOrigins);
    return {snapshot,label,exportedAt:typeof exportedAt==='string'&&validDate(exportedAt)?exportedAt:''};
  }
  function replace(storage, candidate, expected, now = new Date().toISOString()) {
    if(storage.getItem(STATE)!==expected)bad('Данные на устройстве изменились после предпросмотра. Выберите файл заново.');
    const previousDirty=storage.getItem(DIRTY);
    const previousDirtyAt=storage.getItem(DIRTY_AT);
    const raw=JSON.stringify(candidate);
    function write(key,value){
      // A Storage named-property write is atomic and bypasses the project's
      // patched setItem(), which otherwise touches metadata after writing state.
      if(!Reflect.set(storage,key,value) || storage.getItem(key)!==value)throw new Error('Storage write failed');
    }
    let metadataStarted=false;
    try{
      if(expected!==null)write(SAFETY,expected);
      if(storage.getItem(STATE)!==expected)bad('Данные изменились во время создания страховочной копии.');
      metadataStarted=true;
      write(DIRTY,'1');
      write(DIRTY_AT,now);
      if(storage.getItem(STATE)!==expected)bad('Данные на устройстве изменились во время восстановления.');
      if(!Reflect.set(storage,STATE,raw))throw new Error('Storage write failed');
    }catch(err){
      if(metadataStarted){
        for(const [key,value] of [[DIRTY,previousDirty],[DIRTY_AT,previousDirtyAt]]){
          try{if(value===null)storage.removeItem(key);else write(key,value);}catch{}
        }
      }
      bad('Не удалось сохранить данные на устройстве. Текущий прогресс не заменён.');
    }
  }
  function mount(win) {
    const doc=win.document;
    if(!doc.getElementById('app'))return;
    const origins=win.RPG_LIFE_RESTORE_IMAGE_ORIGINS || ['https://yujryxybceihzqerhjqk.supabase.co'];
    function node(tag,text){const e=doc.createElement(tag);if(text)e.textContent=text;return e;}
    function download(raw) {
      const url=win.URL.createObjectURL(new win.Blob([raw],{type:'application/json;charset=utf-8'}));
      const link=node('a');link.download='RPG-Life-before-import.json';link.href=url;
      doc.body.append(link);link.click();link.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),1500);
    }
    function button(text,classes='soft'){const e=node('button',text);e.type='button';e.className=classes;return e;}
    function open(migrate=false) {
      const headingText=migrate?'Перенос существующего персонажа':'Восстановление из JSON';
      const dialog=node('dialog');dialog.className='modal';
      dialog.setAttribute('aria-label',headingText);
      const heading=node('h2',headingText);
      const help=node('p',migrate?'Выберите неизменённую копию RPG Life. Проверка сравнит записи и баланс; новая история мира появится поверх старого персонажа. Никаких загрузок в облако.':'Выберите копию RPG Life до 4 МБ. Файл читается только на этом устройстве. Сначала проверьте содержимое, затем подтвердите замену.');
      const file=node('input');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Файл резервной копии JSON');
      const status=node('p');status.setAttribute('role','status');
      const preview=node('div');preview.hidden=true;
      const title=node('p');const contents=node('ul');const actions=node('div');actions.className='modal-actions';
      const check=node('input');check.type='checkbox';
      const label=node('label');label.append(check,doc.createTextNode(' Заменить текущий локальный прогресс этой копией'));
      const submit=button(migrate?'Перенести персонажа':'Заменить локальный прогресс','primary');submit.disabled=true;
      const close=button('Отмена');close.addEventListener('click',()=>dialog.close());
      const safety=button('Скачать страховку до последнего импорта');
      safety.hidden=true;
      try{safety.hidden=win.localStorage.getItem(SAFETY)===null;}catch{}
      safety.addEventListener('click',()=>{
        try{const raw=win.localStorage.getItem(SAFETY);if(raw!==null)download(raw);}catch{status.textContent='Не удалось скачать страховочную копию.';}
      });
      actions.append(close,submit);
      preview.append(title,contents,label);
      dialog.append(heading,help,file,status,preview,safety,actions);
      let staged=null, seq=0, committing=false;
      check.addEventListener('change',()=>{submit.disabled=!staged||!check.checked;});
      file.addEventListener('change',async()=>{
        const selection=++seq;staged=null;check.checked=false;submit.disabled=true;preview.hidden=true;contents.replaceChildren();
        const pick=file.files?.[0];if(!pick){status.textContent='';return;}
        status.textContent='Проверяю структуру файла…';
        try{
          if(pick.size<=0||pick.size>MAX)bad('Допустим JSON размером до 4 МБ.');
          const raw=await pick.text();
          if(selection!==seq||!dialog.open)return;
          const result=decode(raw,origins), s=result.snapshot;
          const expected=win.localStorage.getItem(STATE);
          const engine=root.RPGCharacterMigration;
          if(migrate&&!engine)bad('Модуль переноса не загрузился. Восстановление не выполнялось.');
          const plan=migrate?engine.plan(s):null;
          if(plan&&!engine.verify(s,plan.candidate).ok)bad('Не удалось подтвердить сохранность всех исходных данных.');
          if(plan)decode(JSON.stringify(plan.candidate),origins);
          staged={s:plan?.candidate||s,source:migrate?s:null,expected};
          const rows=[
            'Золото: '+s.wallet.gold.toLocaleString('ru-RU')+'; алмазы: '+s.wallet.diamonds.toLocaleString('ru-RU')+'.',
            'Практик: '+s.practices.length+'; записей практик: '+s.practiceLogs.length+'; творческих записей: '+s.creativeLogs.length+'.',
            'Боссов: '+s.bosses.length+'; достижений: '+s.achievements.length+'; наград: '+s.rewards.length+'.',
          ];
          if(plan){
            const r=plan.report;
            rows.push(r.firstRecordDate?'Дата первой записи: '+r.firstRecordDate+'. Титул: Основатель.':'В копии нет датированных записей.');
            rows.push('Настройки обновятся для '+r.practicesConverted+' практик; валюты, материалы, журналы и исторические награды совпадают с исходной копией.');
            rows.push(r.hadWorld?'Уже освоенный мир сохраняется.':'Новый мир откроется без построек, но с прежним персонажем и балансом.');
          }
          const recent=[...s.practiceLogs,...s.creativeLogs].map(x=>x.date).sort().at(-1);
          if(recent)rows.push('Последняя дата в журналах: '+recent+'.');
          if(s.practices.length)rows.push('Примеры практик: '+s.practices.slice(0,5).map(x=>x.name).join(', ')+'.');
          if(s.bosses.length)rows.push('Примеры боссов: '+s.bosses.slice(0,4).map(x=>x.title).join(', ')+'.');
          for(const row of rows)contents.append(node('li',row));
          title.textContent=result.label+(result.exportedAt?' · '+result.exportedAt:'');
          status.textContent='Проверка пройдена. Текущий прогресс ещё не изменён.';
          preview.hidden=false;
        }catch(error){if(selection===seq)status.textContent=error?.message||'Не удалось проверить файл.';}
      });
      submit.addEventListener('click',()=>{
        if(!staged||!check.checked||committing)return;
        committing=true;submit.disabled=true;file.disabled=true;check.disabled=true;close.disabled=true;
        try{
          win.RPGSaveLease.assertActive();
          if(staged.source&&!root.RPGCharacterMigration.verify(staged.source,staged.s).ok)bad('Сравнение с оригиналом не пройдено.');
          replace(win.localStorage,staged.s,staged.expected);
          if(staged.source){
            const saved=JSON.parse(win.localStorage.getItem(STATE));
            if(!root.RPGCharacterMigration.verify(staged.source,saved).ok)bad('Записанное состояние не совпало с проверенной копией. Используйте страховку до импорта.');
          }
        }catch(error){
          committing=false;staged=null;check.checked=false;file.value='';file.disabled=false;check.disabled=false;close.disabled=false;preview.hidden=true;
          status.textContent=error.message;return;
        }
        status.textContent=migrate?'Перенос и повторное сравнение прошли. Облачная копия не изменена.':'Локальный прогресс восстановлен. Облачная копия не изменена.';
        win.location.reload();
      });
      dialog.addEventListener('close',()=>{seq++;staged=null;dialog.remove();},{once:true});
      doc.body.append(dialog);dialog.showModal();
    }
    function addEntry(){
      const card=doc.getElementById('localBackupCardV1');
      if(!card||card.querySelector('#localRestoreBtn'))return;
      const e=button('Восстановить из JSON');e.id='localRestoreBtn';
      e.addEventListener('click',()=>open());
      const legacy=button('Перенос существующего персонажа');legacy.id='characterMigrationBtn';
      legacy.addEventListener('click',()=>open(true));
      (card.querySelector('.v2-row')||card).append(e,legacy);
    }
    let queued=false;
    function queue(){if(queued)return;queued=true;win.requestAnimationFrame(()=>{queued=false;addEntry();});}
    new win.MutationObserver(queue).observe(doc.getElementById('app'),{childList:true,subtree:true});
    queue();
  }
  const api=Object.freeze({decode,replace,keys:{STATE,SAFETY,DIRTY,DIRTY_AT},MAX});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else{root.RPGLocalRestore=api;mount(root);}
})(typeof window==='object'?window:globalThis);
