// Секции сохранены в исходном порядке выполнения. См. ARCHITECTURE.md.

/* Источник: gameplay-v36.js */
// RPG Life v36 — rewards, collapsible ledgers, day memory, checklist practices
(function(){
  state.dayMemories=state.dayMemories||{};
  state.rewardPurchases=state.rewardPurchases||[];
  state.currencyLedger=state.currencyLedger||[];
  state.wallet=state.wallet||{gold:0,diamonds:0};
  (state.practices||[]).forEach(p=>{if(!p.practiceType)p.practiceType='standard';if(!Array.isArray(p.checkItems))p.checkItems=[]});

  const gold36=()=>'<img class="currency-img35 currency-gold35" src="assets/currency-gold.png" alt="золото">';
  const diamond36=()=>'<img class="currency-img35 currency-diamond35" src="assets/currency-diamond.png" alt="алмазы">';
  const currency36=c=>c==='diamonds'?diamond36():gold36();

  function ledgerForDate36(date){return [...(state.currencyLedger||[])].filter(x=>x.date===date).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')))}
  function ledgerRows36(rows,withDelete=false){return rows.map(x=>`<div class="ledger-row36"><div><b>${esc(x.title||'Начисление')}</b>${x.note?`<small>${esc(x.note)}</small>`:''}</div><div class="ledger-side36">${Number(x.gold||0)?`${gold36()} <strong>${Number(x.gold)>0?'+':''}${Number(x.gold)}</strong>`:''}${Number(x.diamonds||0)?`${diamond36()} <strong>${Number(x.diamonds)>0?'+':''}${Number(x.diamonds)}</strong>`:''}${withDelete&&x.kind!=='purchase'?`<button data-delete-ledger33="${x.id}" title="Удалить">×</button>`:''}</div></div>`).join('')||'<div class="v2-sub">Начислений нет.</div>'}

  function todayLedger36(){const rows=ledgerForDate36(selectedDate);return `<details class="day-ledger36"><summary><span>${gold36()} Начисления</span><b>${rows.length}</b></summary><div class="day-ledger-body36">${ledgerRows36(rows,false)}</div></details>`}

  const todayBefore36=todayView;
  todayView=function(){
    let html=todayBefore36();
    const needle='<div class="today-log">';
    if(html.includes(needle))html=html.replace(/<div class="today-log">([\s\S]*?)<\/div><\/article>/,m=>m.replace('</article>',todayLedger36()+'</article>'));
    const memory=state.dayMemories[selectedDate]||'';
    const block=`<article class="v2-card v2-span-12 day-memory36"><div class="v2-kicker">Память дня</div><h3 class="v2-title">Чем сегодня запомнился день?</h3><textarea id="dayMemory36" placeholder="Одна короткая вещь, которую хочется оставить в календаре">${esc(memory)}</textarea><div class="day-memory-actions36"><small>${memory?'Сохранено в календаре':'Можно оставить пустым'}</small><button class="soft" id="saveDayMemory36">Сохранить</button></div></article>`;
    return html.replace('</section></div>',block+'</section></div>');
  };

  const yearBefore36=yearView;
  yearView=function(){let html=yearBefore36();const memory=state.dayMemories[selectedDate]||'';if(!memory)return html;return html.replace('</div></div>',`<div class="calendar-memory36"><div class="v2-kicker">Чем запомнился день</div><p>${esc(memory)}</p></div></div></div>`)};

  function rewardEditor36(id=null){
    const r=id?(state.rewards||[]).find(x=>x.id===id):null;
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Сокровищница</div><h2>${r?'Изменить награду':'Новая награда'}</h2></div><button class="close">×</button></div><form id="rewardForm36"><label>Название<input name="title" required value="${esc(r?.title||'')}"></label><div class="form-grid"><label>Валюта<select name="currency"><option value="gold" ${r?.currency!=='diamonds'?'selected':''}>Золото</option><option value="diamonds" ${r?.currency==='diamonds'?'selected':''}>Алмазы</option></select></label><label>Цена<input name="price" type="number" min="0" step="1" required value="${Number(r?.price||0)}"></label></div><label>Комментарий<input name="note" value="${esc(r?.note||'')}"></label><div class="modal-actions"><button class="primary">Сохранить</button>${r?'<button type="button" class="danger-soft" id="deleteReward36">Удалить</button>':''}</div></form>`);
    document.querySelector('#rewardForm36').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=r||{id:uid()};Object.assign(target,{title:String(f.get('title')||'').trim(),currency:f.get('currency')==='diamonds'?'diamonds':'gold',price:Math.max(0,Math.round(Number(f.get('price'))||0)),note:String(f.get('note')||'').trim()});if(!r)state.rewards.push(target);save();document.querySelector('#modal').close();render()};
    document.querySelector('#deleteReward36')?.addEventListener('click',()=>{if(confirm('Удалить награду из Сокровищницы?')){state.rewards=state.rewards.filter(x=>x.id!==r.id);save();document.querySelector('#modal').close();render()}});
  }

  function buyReward36(id){
    const r=(state.rewards||[]).find(x=>x.id===id);if(!r)return;
    const price=Math.max(0,Number(r.price||0)),cur=r.currency==='diamonds'?'diamonds':'gold',have=Number(state.wallet[cur]||0);
    if(have<price){toast(`Не хватает ${cur==='gold'?'золота':'алмазов'}`);return}
    if(!confirm(`Купить «${r.title}» за ${price} ${cur==='gold'?'золота':'алмазов'}?`))return;
    state.wallet[cur]=Math.max(0,have-price);
    const row={id:uid(),rewardId:r.id,title:r.title,currency:cur,price,date:today(),at:new Date().toISOString()};state.rewardPurchases.push(row);
    state.currencyLedger.push({id:uid(),ledgerKey:`purchase:${row.id}`,date:row.date,at:row.at,kind:'purchase',sourceId:r.id,title:`Покупка · ${r.title}`,gold:cur==='gold'?-price:0,diamonds:cur==='diamonds'?-price:0});
    save();render();toast('Награда куплена ✦');
  }

  rewardsView=function(){
    const ledger=[...(state.currencyLedger||[])].sort((a,b)=>String(b.at||b.date||'').localeCompare(String(a.at||a.date||''))).slice(0,80);
    return `<div class="v2-wrap"><div class="v2-row"><div><div class="v2-kicker">Сокровищница</div><h1 class="v2-title">Награды</h1></div><button class="primary" id="addReward36">＋ Награда</button></div><section class="treasury-wallet treasury-wallet32"><div><h2>На руках</h2></div><div class="treasury-wallet-values"><div>${gold36()}<span><b>${Number(state.wallet.gold||0).toLocaleString('ru-RU')}</b><small>золото</small></span></div><div>${diamond36()}<span><b>${Number(state.wallet.diamonds||0).toLocaleString('ru-RU')}</b><small>алмазы</small></span></div></div></section><div class="reward-grid reward-grid36">${(state.rewards||[]).map(r=>`<article class="reward reward36"><div><b>${esc(r.title)}</b>${r.note?`<small>${esc(r.note)}</small>`:''}</div><strong>${currency36(r.currency)} ${Number(r.price||0)}</strong><div class="reward-actions36"><button class="primary" data-buy-reward36="${r.id}">Купить</button><button class="soft" data-edit-reward36="${r.id}">✎</button></div></article>`).join('')||'<div class="v2-card empty-v2">Наград пока нет.</div>'}</div><details class="v2-card treasury-ledger36"><summary><span>${gold36()} История начислений и покупок</span><b>${ledger.length}</b></summary><div class="treasury-ledger-body36">${ledgerRows36(ledger,true)}</div></details></div>`;
  };

  const standardLog36=logPractice;
  logPractice=function(id,logId=null){const p=state.practices.find(x=>x.id===id);if(!p||p.practiceType!=='checklist')return standardLog36(id,logId);const existing=logId?state.practiceLogs.find(x=>x.id===logId):null;openModal(`<div class="modal-head"><div><div class="v2-kicker">${fmt(selectedDate)}</div><h2>${esc(p.name)}</h2>${Number(p.rewardGold||0)?`<div class="practice-log-reward">За выполнение: ${gold36()} <b>${Number(p.rewardGold)}</b></div>`:''}</div><button class="close">×</button></div><form id="checkPracticeForm36"><fieldset class="option-field checklist-practice36"><legend>Что сделано?</legend><div class="option-grid">${(p.checkItems||[]).map(item=>`<label><input type="checkbox" name="check" value="${esc(item)}" ${(existing?.checks||[]).includes(item)?'checked':''}><span>${esc(item)}</span></label>`).join('')}</div></fieldset><label>Заметка<input name="note" value="${esc(existing?.note||'')}"></label><button class="primary">Сохранить</button></form>`);document.querySelector('#checkPracticeForm36').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),checks=f.getAll('check'),data={practiceId:id,date:selectedDate,metrics:{},options:[],checks,note:f.get('note')||'',kcal:0,amount:null};if(existing){Object.assign(existing,data)}else{const reward=p.rewardRecipe?0:Math.max(0,Math.round(Number(p.rewardGold||0))),row={id:uid(),...data,rewardGoldGranted:reward};state.practiceLogs.push(row);if(reward)state.wallet.gold=Number(state.wallet.gold||0)+reward;if(reward)state.currencyLedger.push({id:uid(),ledgerKey:`practice:${row.id}`,date:row.date,at:new Date().toISOString(),kind:'practice',sourceId:id,sourceLogId:row.id,title:`Практика · ${p.name}`,gold:reward,diamonds:0})}save();document.querySelector('#modal').close();render()}};

  const logDetailsBefore36=logDetails;
  logDetails=function(l){if(Array.isArray(l.checks)&&l.checks.length){const p=state.practices.find(x=>x.id===l.practiceId),all=p?.checkItems?.length||l.checks.length;return `${l.checks.join(', ')} · ${l.checks.length}/${all}${l.note?` · ${l.note}`:''}`}return logDetailsBefore36(l)};

  const bindBefore36=bind;
  bind=function(){bindBefore36();document.querySelector('#addReward36')?.addEventListener('click',()=>rewardEditor36());document.querySelectorAll('[data-edit-reward36]').forEach(b=>b.onclick=()=>rewardEditor36(b.dataset.editReward36));document.querySelectorAll('[data-buy-reward36]').forEach(b=>b.onclick=()=>buyReward36(b.dataset.buyReward36));document.querySelector('#saveDayMemory36')?.addEventListener('click',()=>{const v=String(document.querySelector('#dayMemory36')?.value||'').trim();if(v)state.dayMemories[selectedDate]=v;else delete state.dayMemories[selectedDate];save();render();toast('День сохранён в памяти')})};

  save();render();
})();
;

/* Источник: gameplay-v37.js */
// RPG Life v37 — checklist drafts count only when complete + Gryzlik rewards
(function(){
  state.practiceChecklistDrafts=state.practiceChecklistDrafts||{};
  state.currencyLedger=state.currencyLedger||[];
  state.wallet=state.wallet||{gold:0,diamonds:0};
  state.gryzliki=state.gryzliki||[];
  const gold37=()=>'<img class="currency-img35 currency-gold35" src="assets/currency-gold.png" alt="золото">';
  const draftKey37=(pid,date)=>`${date}:${pid}`;

  // Old incomplete checklist logs were treated as full completions in v36. Convert them to drafts and revoke any reward.
  function migrateIncomplete37(){
    let changed=false;
    const keep=[];
    (state.practiceLogs||[]).forEach(l=>{
      const p=(state.practices||[]).find(x=>x.id===l.practiceId);
      if(p?.practiceType==='checklist' && (p.checkItems||[]).length && (l.checks||[]).length<(p.checkItems||[]).length){
        state.practiceChecklistDrafts[draftKey37(l.practiceId,l.date)]={checks:[...(l.checks||[])],note:l.note||'',updatedAt:new Date().toISOString()};
        const reward=Math.max(0,Number(l.rewardGoldGranted||0));
        if(reward)state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)-reward);
        state.currencyLedger=state.currencyLedger.filter(x=>x.ledgerKey!==`practice:${l.id}` && x.sourceLogId!==l.id);
        changed=true;
      }else keep.push(l);
    });
    if(changed)state.practiceLogs=keep;
    return changed;
  }

  const standardLog37=logPractice;
  logPractice=function(id,logId=null){
    const p=(state.practices||[]).find(x=>x.id===id);
    if(!p||p.practiceType!=='checklist')return standardLog37(id,logId);
    const existing=logId?(state.practiceLogs||[]).find(x=>x.id===logId):null;
    const key=draftKey37(id,selectedDate),draft=!existing?state.practiceChecklistDrafts[key]:null;
    const selected=existing?.checks||draft?.checks||[],note=existing?.note??draft?.note??'';
    const total=(p.checkItems||[]).length;
    openModal(`<div class="modal-head"><div><div class="v2-kicker">${fmt(selectedDate)}</div><h2>${esc(p.name)}</h2><div class="check-status37">${selected.length}/${total} · ${selected.length===total&&total?'выполнено':'ещё не выполнено'}</div>${Number(p.rewardGold||0)?`<div class="practice-log-reward">Награда за полный комплект: ${gold37()} <b>${Number(p.rewardGold)}</b></div>`:''}</div><button class="close">×</button></div><form id="checkPracticeForm37"><fieldset class="option-field checklist-practice36"><legend>Что сделано?</legend><div class="option-grid">${(p.checkItems||[]).map(item=>`<label><input type="checkbox" name="check" value="${esc(item)}" ${selected.includes(item)?'checked':''}><span>${esc(item)}</span></label>`).join('')}</div></fieldset><label>Заметка<input name="note" value="${esc(note)}"></label><div class="check-hint37">Можно сохранить часть. В ритм и награды практика попадёт только при ${total}/${total}.</div><button class="primary">Сохранить</button></form>`);
    document.querySelector('#checkPracticeForm37').onsubmit=e=>{
      e.preventDefault();
      const f=new FormData(e.currentTarget),checks=f.getAll('check'),note=String(f.get('note')||''),complete=total>0&&checks.length===total;
      if(!complete){
        // If editing a previously complete log and making it incomplete, revoke completion and turn it into a draft.
        if(existing){
          const reward=Math.max(0,Number(existing.rewardGoldGranted||0));
          if(reward)state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)-reward);
          state.currencyLedger=state.currencyLedger.filter(x=>x.ledgerKey!==`practice:${existing.id}`&&x.sourceLogId!==existing.id);
          state.practiceLogs=state.practiceLogs.filter(x=>x.id!==existing.id);
        }
        state.practiceChecklistDrafts[key]={checks,note,updatedAt:new Date().toISOString()};
        save();document.querySelector('#modal').close();render();toast(`Сохранено ${checks.length}/${total} · практика ещё не засчитана`);return;
      }
      delete state.practiceChecklistDrafts[key];
      const data={practiceId:id,date:selectedDate,metrics:{},options:[],checks,note,kcal:0,amount:null};
      if(existing){Object.assign(existing,data)}else{
        const reward=p.rewardRecipe?0:Math.max(0,Math.round(Number(p.rewardGold||0))),row={id:uid(),...data,rewardGoldGranted:reward};
        state.practiceLogs.push(row);
        if(reward){state.wallet.gold=Number(state.wallet.gold||0)+reward;state.currencyLedger.push({id:uid(),ledgerKey:`practice:${row.id}`,date:row.date,at:new Date().toISOString(),kind:'practice',sourceId:id,sourceLogId:row.id,title:`Практика · ${p.name}`,gold:reward,diamonds:0})}
      }
      save();document.querySelector('#modal').close();render();toast(`Готово ${total}/${total} ✦`);
    };
  };

  // Show saved partial checklist progress in practice menus without counting it as completion.
  const menusBefore37=practiceMenus;
  practiceMenus=function(){
    let html=menusBefore37();
    (state.practices||[]).filter(p=>p.practiceType==='checklist').forEach(p=>{
      const d=state.practiceChecklistDrafts[draftKey37(p.id,selectedDate)];if(!d)return;
      const n=(d.checks||[]).length,total=(p.checkItems||[]).length;
      const needle=`<b>${esc(p.name)}</b>`;
      html=html.replace(needle,`${needle}<span class="check-progress37">${n}/${total}</span>`);
    });
    return html;
  };

  function gryzLedger37(g){return `gryzlik:${g.id}`}
  function grantGryz37(g){
    const reward=Math.max(0,Math.round(Number(g.rewardGold||0))),key=gryzLedger37(g);
    if(!reward||state.currencyLedger.some(x=>x.ledgerKey===key))return;
    state.wallet.gold=Number(state.wallet.gold||0)+reward;
    state.currencyLedger.push({id:uid(),ledgerKey:key,date:today(),at:new Date().toISOString(),kind:'gryzlik',sourceId:g.id,title:`Грызлик · ${g.title}`,gold:reward,diamonds:0});
  }
  function revokeGryz37(g){
    const key=gryzLedger37(g),row=state.currencyLedger.find(x=>x.ledgerKey===key);if(!row)return;
    state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)-Number(row.gold||0));
    state.currencyLedger=state.currencyLedger.filter(x=>x.ledgerKey!==key);
  }

  function resizePng37(file){return new Promise((resolve,reject)=>{if(!file||file.type!=='image/png')return reject(new Error('Нужен PNG'));const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const max=256,s=Math.min(1,max/img.width,max/img.height),w=Math.max(1,Math.round(img.width*s)),h=Math.max(1,Math.round(img.height*s)),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);resolve(c.toDataURL('image/png'))};img.onerror=reject;img.src=fr.result};fr.onerror=reject;fr.readAsDataURL(file)})}
  function gryzPortrait37(g){return g?.imageData?`<img class="gryz-portrait33" src="${g.imageData}" alt="">`:'<div class="gryz-portrait33 empty">?</div>'}
  function editGryz37(id=null){
    const g=id?state.gryzliki.find(x=>x.id===id):null;let imageData=g?.imageData||'';
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Мелкая нечисть</div><h2>${g?'Настроить Грызлика':'Новый Грызлик'}</h2></div><button class="close">×</button></div><form id="gryzForm37"><div class="gryz-image-editor33"><div id="gryzPreview37">${gryzPortrait37(g)}</div><label class="soft file-button23">PNG<input id="gryzImage37" type="file" accept="image/png"></label>${imageData?'<button type="button" class="ghost" id="removeGryzImage37">Убрать</button>':''}</div><label>Что грызёт?<input name="title" required value="${esc(g?.title||'')}" placeholder="Дослать акт"></label><label>Комментарий<input name="note" value="${esc(g?.note||'')}"></label><label>${gold37()} Награда за прибитого Грызлика<input name="rewardGold" type="number" min="0" step="1" value="${Math.max(0,Number(g?.rewardGold||0))}"></label><button class="primary">Сохранить</button></form>`);
    document.querySelector('#gryzImage37').onchange=async e=>{try{imageData=await resizePng37(e.target.files[0]);document.querySelector('#gryzPreview37').innerHTML=`<img class="gryz-portrait33" src="${imageData}" alt="">`}catch{toast('Нужен PNG')}};
    document.querySelector('#removeGryzImage37')?.addEventListener('click',()=>{imageData='';document.querySelector('#gryzPreview37').innerHTML='<div class="gryz-portrait33 empty">?</div>'});
    document.querySelector('#gryzForm37').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=g||{id:uid(),done:false,createdAt:new Date().toISOString()};Object.assign(target,{title:String(f.get('title')||'').trim(),note:String(f.get('note')||'').trim(),imageData,rewardGold:Math.max(0,Math.round(Number(f.get('rewardGold'))||0))});if(!g)state.gryzliki.push(target);save();document.querySelector('#modal').close();render()};
  }

  const battlesBefore37=battlesView;
  battlesView=function(){
    let html=battlesBefore37();
    (state.gryzliki||[]).forEach(g=>{const reward=Math.max(0,Number(g.rewardGold||0));if(!reward)return;const title=`<b>${esc(g.title)}</b>`;html=html.replace(title,`${title}<span class="gryz-reward37">${gold37()} ${reward}</span>`)});
    return html;
  };

  const bindBefore37=bind;
  bind=function(){
    bindBefore37();
    document.querySelectorAll('[data-gryzlik-done32]').forEach(x=>x.onchange=()=>{const g=state.gryzliki.find(v=>v.id===x.dataset.gryzlikDone32);if(!g)return;const was=!!g.done,gonna=!!x.checked;if(!was&&gonna)grantGryz37(g);if(was&&!gonna)revokeGryz37(g);g.done=gonna;g.doneAt=gonna?new Date().toISOString():null;save();render()});
    document.querySelector('#addGryzlik32')?.addEventListener('click',e=>{e.stopImmediatePropagation();editGryz37()},true);
    document.querySelectorAll('[data-gryz-edit33]').forEach(x=>x.addEventListener('click',e=>{e.stopImmediatePropagation();editGryz37(x.dataset.gryzEdit33)},true));
  };

  if(migrateIncomplete37())save();
  render();
})();

;

/* Источник: gameplay-v38.js */
// RPG Life v38 — compact Gryzliki + hidden day ledger + explicit N-days-per-week buff rules
(function(){
  const DAY=86400000;
  const localDate38=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const parse38=d=>new Date(d+'T12:00:00');
  const iso38=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const weekStart38=date=>{const d=parse38(date),n=(d.getDay()+6)%7;d.setDate(d.getDate()-n);return iso38(d)};
  const shift38=(date,n)=>{const d=parse38(date);d.setDate(d.getDate()+n);return iso38(d)};
  const gold38=()=>'<img class="currency-img35 currency-gold35" src="assets/currency-gold.png" alt="золото">';
  const diamond38=()=>'<img class="currency-img35 currency-diamond35" src="assets/currency-diamond.png" alt="алмазы">';
  state.buffDefinitions=state.buffDefinitions||[];
  state.buffClaims=state.buffClaims||[];
  state.currencyLedger=state.currencyLedger||[];
  state.wallet=state.wallet||{gold:0,diamonds:0};

  function completedLog38(pid,date){return (state.practiceLogs||[]).some(l=>l.practiceId===pid&&l.date===date)}
  function qualifyingDays38(b,date){
    const ids=b.practiceIds||[];if(!ids.length)return 0;
    const start=weekStart38(date);let count=0;
    for(let i=0;i<7;i++){
      const d=shift38(start,i);if(d>date)break;
      if(globalThis.RPGBuffTemplates&&!RPGBuffTemplates.countsOn(b,d))continue;
      const hit=b.mode==='any'?ids.some(id=>completedLog38(id,d)):ids.every(id=>completedLog38(id,d));
      if(hit)count++;
    }
    return count;
  }
  function age38(date,start){return Math.floor((parse38(date)-parse38(start))/DAY)}
  function genericActive38(b,date){
    const ids=b.practiceIds||[];if(!ids.length)return false;
    if(b.conditionKind==='daysPerWeek')return qualifyingDays38(b,date)>=Math.max(1,Math.min(7,Number(b.requiredDays||1)));
    const days=Math.max(1,Number(b.windowDays||1));
    const hit=id=>(state.practiceLogs||[]).some(l=>l.practiceId===id&&l.date<=date&&age38(date,l.date)>=0&&age38(date,l.date)<days);
    return b.mode==='any'?ids.some(hit):ids.every(hit);
  }
  function buffActive38(b,date){
    if(!b||!date||(b.startDate&&date<b.startDate))return false;
    if(globalThis.rpgBuffActiveForDate)return globalThis.rpgBuffActiveForDate(b,date);
    const offset=Math.max(0,Number(b.startOffsetDays||0)),triggerDate=shift38(date,-offset);
    if(b.customRule==='mealPrepStock'){
      const log=latestMealPrepLog(b,triggerDate);if(!log)return false;
      const days=Math.max(0,Number(log.metrics?.['Дней запаса']||0));return days>0&&age38(triggerDate,log.date)>=0&&age38(triggerDate,log.date)<days;
    }
    if(b.customRule==='clothesWeek'){
      const pid=(b.practiceIds||[])[0]||'clothes-week',log=[...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=triggerDate&&age38(triggerDate,l.date)>=0&&age38(triggerDate,l.date)<7).sort((a,z)=>z.date.localeCompare(a.date))[0];if(!log)return false;
      const opts=new Set(log.options||[]);return ['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x));
    }
    if(b.customRule==='slimWeek')return false;
    if(b.mode==='manual')return (state.states||[]).some(s=>s.type==='buff'&&(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase())&&triggerDate>=(s.date||s.startsOn||localDate38()));
    return genericActive38(b,triggerDate);
  }

  function weeklyReward38(b,date){
    if(b.conditionKind!=='daysPerWeek'||!buffActive38(b,date))return false;
    const ws=weekStart38(date),key=`weekly:${b.id}:${ws}`;
    if(state.buffClaims.some(c=>c.key===key||c.rewardKey===key))return false;
    const gold=Math.max(0,Math.round(Number(b.rewardGold||0))),diamonds=Math.max(0,Math.round(Number(b.rewardDiamonds||0)));if(!gold&&!diamonds)return false;
    state.wallet.gold=Number(state.wallet.gold||0)+gold;state.wallet.diamonds=Number(state.wallet.diamonds||0)+diamonds;
    const at=new Date().toISOString(),claim={id:uid(),key,rewardKey:key,buffId:b.id,date,at,gold,diamonds,signature:`week:${ws}`};state.buffClaims.push(claim);
    state.currencyLedger.push({id:uid(),ledgerKey:`claim:${claim.id}`,date,at,kind:'buff',sourceId:b.id,title:`Баф · ${b.title}`,gold,diamonds});return true;
  }

  function ruleText38(b,date=selectedDate){
    if(b.customRule==='mealPrepStock')return 'Действует, пока после заготовки еды остаются дни запаса.';
    if(b.customRule==='clothesWeek')return 'Действует после полной подготовки одежды: выстирана, поглажена и развешена.';
    if(b.customRule==='slimWeek')return 'Условия прежнего календарного бафа.';
    if(b.mode==='manual')return 'Ручная активация.';
    if(b.conditionKind==='daysPerWeek'){
      const n=Math.max(1,Math.min(7,Number(b.requiredDays||1))),done=qualifyingDays38(b,date);
      return `${b.mode==='any'?'Любая из выбранных практик засчитывает день':'Все выбранные практики должны быть выполнены в один день'} · нужно ${n} из 7 дней · сейчас ${done}/${n}`;
    }
    const names=(b.practiceIds||[]).map(id=>state.practices.find(p=>p.id===id)?.name).filter(Boolean);
    return `${b.mode==='any'?'Любая':'Все'}: ${names.join(', ')||'практики не выбраны'} · окно ${Math.max(1,Number(b.windowDays||1))} дн.`;
  }
  function effect38(b){
    const rewards=[];
    if(Number(b.rewardGold||0))rewards.push(`${gold38()} +${Number(b.rewardGold)}`);
    if(Number(b.rewardDiamonds||0))rewards.push(`${diamond38()} +${Number(b.rewardDiamonds)}`);
    return rewards.join(' · ')||'Без валютной награды';
  }
  function thumb38(b){const img=globalThis.RPGBuffTemplates?.imageFor(b)??b.imageData;return `<div class="buff-thumb23">${img?`<img src="${esc(img)}" alt="">`:'✦'}</div>`}

  function buffTemplates38(){
    const library=globalThis.RPGBuffTemplates;if(!library)return '';
    const cards=Object.entries(library.catalog).map(([key,b])=>{
      const added=state.buffDefinitions.some(x=>x.id===library.id(key));
      return `<article class="buff-template-card" data-buff-template-card="${key}">
        <h3><img src="${library.picture(key)}" alt="">${esc(b.title)}</h3>
        <p>${esc(b.description)}</p><p><small>${b.days} дня из 7 · +${b.gold} золота раз в неделю</small></p>
        ${added?'<span class="buff-template-added">Уже добавлен</span>':`<button class="soft" type="button" data-buff-template="${key}" aria-label="Настроить: ${esc(b.title)}">Настроить</button>`}
      </article>`;
    }).join('');
    return `<section class="v2-card buff-template-library"><h2 class="v2-title">Готовые бафы</h2><p class="v2-sub">Выбери только те, которые тебе нравятся, и привяжи к своим практикам. Пропуски не штрафуются.</p><div class="buff-template-grid">${cards}</div></section>`;
  }

  function addBuffTemplate38(key){
    const library=globalThis.RPGBuffTemplates;
    if(!library||!Object.hasOwn(library.catalog,key))return;
    const preset=library.catalog[key],id=library.id(key);
    if(state.buffDefinitions.some(x=>x.id===id))return;
    const practices=(state.practices||[]).filter(p=>!p.archived).slice().sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    const match=practices.find(p=>p.templateId===preset.template||p.id===preset.template);
    const options=practices.map(p=>`<option value="${esc(p.id)}" ${p.id===match?.id?'selected':''}>${esc(p.name)}</option>`).join('');
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Готовый баф</div><h2>${esc(preset.title)}</h2></div><button class="close" type="button" aria-label="Закрыть">×</button></div>
      <p>${esc(preset.description)} Например: ${esc(preset.example)}.</p>
      <p>${preset.days} разных дней за неделю (понедельник–воскресенье) принесут <strong>+${preset.gold} золота</strong> один раз за эту неделю. Считаются дни с даты добавления.</p>
      ${practices.length?`<form id="buffTemplateForm" class="buff-template-form"><label>Какая практика включает баф?<select name="practice" required><option value="">Выбери практику…</option>${options}</select></label><p data-buff-template-status role="status"></p><button class="primary">Добавить баф</button></form>`:'<p>Сначала добавь свою практику или возьми шаблон в разделе «День → Библиотека практик».</p>'}`);
    const form=document.querySelector('#buffTemplateForm');
    if(!form)return;
    form.onsubmit=e=>{
      e.preventDefault();
      const p=state.practices.find(x=>x.id===form.elements.namedItem('practice').value&&!x.archived);
      if(!p||state.buffDefinitions.some(x=>x.id===id))return;
      const buff={id,title:preset.title,description:preset.description,practiceIds:[p.id],mode:'any',conditionKind:'daysPerWeek',
        requiredDays:preset.days,windowDays:1,startDate:localDate38(),startOffsetDays:0,rewardGold:preset.gold,rewardDiamonds:0,
        imageData:library.picture(key)};
      state.buffDefinitions.push(buff);
      try{save()}catch(error){state.buffDefinitions=state.buffDefinitions.filter(b=>b!==buff);form.querySelector('[data-buff-template-status]').textContent=error.message||'Не удалось сохранить баф.';return;}
      document.querySelector('#modal').close();render();
    };
  }

  buffsView=function(){
    const cards=(state.buffDefinitions||[]).map(b=>{const active=buffActive38(b,selectedDate);return `<article class="buff-card23 ${active?'active':''}">${thumb38(b)}<div class="buff-main23"><div class="buff-head23"><div><span class="buff-status23">${active?'✦ Активен':'○ Не активен'}</span><h3>${esc(b.title)}</h3></div><div class="buff-actions23">${b.mode==='manual'?`<button class="${active?'ghost':'primary'}" data-toggle-buff38="${esc(b.id)}">${active?'Снять':'Активировать'}</button>`:''}<button class="icon-button23" data-edit-buff38="${b.id}" title="Изменить">⚙</button></div></div>${b.description?`<p>${esc(b.description)}</p>`:''}<details class="buff-rule-details23"><summary>Условие и награда <span>▾</span></summary><div><small>Условие</small><p>${esc(ruleText38(b))}</p><small>Награда</small><strong>${effect38(b)}</strong></div></details></div></article>`}).join('');
    return `<div class="v2-wrap"><div class="v2-row"><div><div class="v2-kicker">Конструктор</div><h1 class="v2-title">Бафы</h1></div><button class="primary" id="addBuff38">＋ Баф</button></div><div class="buff-page-grid23">${cards||'<div class="v2-card">Пока бафов нет.</div>'}</div>${buffTemplates38()}</div>`;
  };

  function editBuff38(id=null){
    const b=id?state.buffDefinitions.find(x=>x.id===id):null,selected=new Set(b?.practiceIds||[]);let imageData=(globalThis.RPGBuffTemplates?.imageFor(b)??b?.imageData)||'';let pickedCreature=false;
    const allPractices=()=>state.practices.filter(p=>!selected.has(p.id));
    const library=globalThis.RPGBuffTemplates;
    const wardrobe=library?`<div class="buff-creature-picker" role="group" aria-label="Сказочные существа">${Object.entries(library.creatures).map(([key,title])=>`<button class="soft" type="button" data-buff-creature="${key}" aria-label="${esc(title)}" aria-pressed="${imageData===library.creaturePath(key)}"><img src="${library.creaturePath(key)}" alt=""><span>${esc(title)}</span></button>`).join('')}</div>`:'';

    openModal(`<div class="modal-head"><div><div class="v2-kicker">Конструктор бафа</div><h2>${b?'Изменить':'Новый баф'}</h2></div><button class="close">×</button></div><form id="buffForm38"><label>Название<input name="title" required value="${esc(b?.title||'')}"></label><label>Описание<textarea name="description">${esc(b?.description||'')}</textarea></label><section class="buff-section23"><h3>Когда срабатывает</h3><div class="buff-mode23"><label><input type="radio" name="mode" value="all" ${(b?.mode||'all')==='all'?'checked':''}><span>Все</span></label><label><input type="radio" name="mode" value="any" ${b?.mode==='any'?'checked':''}><span>Любая</span></label><label><input type="radio" name="mode" value="manual" ${b?.mode==='manual'?'checked':''}><span>Вручную</span></label></div><label>Тип условия<select name="conditionKind"><option value="daysPerWeek" ${(b?.conditionKind||(b?'recentWindow':'daysPerWeek'))==='daysPerWeek'?'selected':''}>Ритм · N дней из недели</option><option value="recentWindow" ${(b?.conditionKind||(b?'recentWindow':'daysPerWeek'))==='recentWindow'?'selected':''}>Хотя бы раз за последние N дней</option></select></label><div class="form-grid"><label>Нужно дней из 7<input name="requiredDays" type="number" min="1" max="7" value="${Math.max(1,Math.min(7,Number(b?.requiredDays||1)))}"><small>Например 5 = баф включится только после пяти подходящих дней этой недели.</small></label><label>Окно для режима «хотя бы раз»<input name="windowDays" type="number" min="1" max="365" value="${Math.max(1,Number(b?.windowDays||1))}"></label></div><div id="chips38" class="chips23"></div><div class="picker23"><select id="practiceSelect38"></select><button class="soft" type="button" id="addPractice38">＋ Добавить</button></div></section><section class="buff-section23"><h3>Изображение</h3><div id="buffImagePreview38">${thumb38({imageData})}</div>${wardrobe}<label>Загрузить свой PNG<input id="buffImage38" type="file" accept="image/png"></label><small id="buffImageError38" role="status"></small></section><section class="buff-section23"><h3>Награда</h3><div class="form-grid"><label>${gold38()} Золото<input name="rewardGold" type="number" min="0" value="${Number(b?.rewardGold||0)}"></label><label>${diamond38()} Алмазы<input name="rewardDiamonds" type="number" min="0" value="${Number(b?.rewardDiamonds||0)}"></label></div></section><div class="modal-actions">${b?'<button type="button" class="danger-soft" id="deleteBuff38">Удалить</button>':''}<button class="primary">Сохранить</button></div></form>`);
    const chips=document.querySelector('#chips38'),sel=document.querySelector('#practiceSelect38');const sync=()=>{chips.innerHTML=[...selected].map(pid=>{const p=state.practices.find(x=>x.id===pid);return p?`<span class="practice-chip23">${esc(p.name)}<button type="button" data-remove38="${p.id}">×</button></span>`:''}).join('')||'<span class="practice-chip23 empty">Пока ничего не выбрано</span>';sel.innerHTML='<option value="">Выбрать практику…</option>'+allPractices().sort((a,z)=>a.name.localeCompare(z.name,'ru')).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')};sync();
    document.querySelector('#addPractice38').onclick=()=>{if(sel.value){selected.add(sel.value);sync()}};chips.onclick=e=>{const x=e.target.closest('[data-remove38]');if(x){selected.delete(x.dataset.remove38);sync()}};
    const form=document.querySelector('#buffForm38');
    const imageInput=form.querySelector('#buffImage38');
    const creatureButtons=[...form.querySelectorAll('[data-buff-creature]')];
    const preview=form.querySelector('#buffImagePreview38');
    const repaintArt=()=>{
      preview.innerHTML=thumb38({imageData});
      creatureButtons.forEach(button=>button.setAttribute('aria-pressed',String(imageData===library.creaturePath(button.dataset.buffCreature))));
    };
    creatureButtons.forEach(button=>button.onclick=()=>{
      imageData=library.creaturePath(button.dataset.buffCreature);pickedCreature=true;
      imageInput.value='';
      form.querySelector('#buffImageError38').textContent='';
      repaintArt();
    });
    imageInput.onchange=()=>{
      const file=imageInput.files[0];if(!file)return;
      const status=form.querySelector('#buffImageError38');
      const submit=form.querySelector('.modal-actions .primary');
      status.textContent='';
      if(file.type!=='image/png'||file.size>8*1024*1024){status.textContent='Выбери PNG не больше 8 МБ.';imageInput.value='';return}
      submit.disabled=true;creatureButtons.forEach(button=>button.disabled=true);
      const finish=message=>{status.textContent=message;submit.disabled=false;creatureButtons.forEach(button=>button.disabled=false);};
      const reader=new FileReader();
      reader.onerror=()=>finish('Не удалось прочитать изображение.');
      reader.onload=()=>{
        const img=new Image();
        img.onerror=()=>finish('Не удалось открыть PNG.');
        img.onload=()=>{
          const ratio=Math.min(1,256/Math.max(img.naturalWidth,img.naturalHeight));
          const canvas=document.createElement('canvas');
          canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));
          canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
          const ctx=canvas.getContext('2d');
          if(!ctx){finish('Не удалось подготовить изображение.');return}
          ctx.drawImage(img,0,0,canvas.width,canvas.height);
          imageData=canvas.toDataURL('image/png');pickedCreature=false;repaintArt();finish('');
        };
        img.src=reader.result;
      };
      reader.readAsDataURL(file);
    };
    form.onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=b||{id:uid()};Object.assign(target,{title:String(f.get('title')||'').trim(),description:String(f.get('description')||''),mode:f.get('mode')||'all',conditionKind:f.get('conditionKind')||'daysPerWeek',requiredDays:Math.max(1,Math.min(7,Number(f.get('requiredDays'))||1)),windowDays:Math.max(1,Math.min(365,Number(f.get('windowDays'))||1)),practiceIds:[...selected],rewardGold:Math.max(0,Math.round(Number(f.get('rewardGold'))||0)),rewardDiamonds:Math.max(0,Math.round(Number(f.get('rewardDiamonds'))||0)),imageData});if(pickedCreature){delete target.imagePath;delete target.imageUrl;}if(!b)state.buffDefinitions.push(target);save();document.querySelector('#modal').close();render()};
    document.querySelector('#deleteBuff38')?.addEventListener('click',()=>{if(confirm('Удалить баф?')){state.buffDefinitions=state.buffDefinitions.filter(x=>x.id!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  function correctActiveBuffBlock38(html){
    const active=(state.buffDefinitions||[]).filter(b=>buffActive38(b,selectedDate));
    const block=`<article class="v2-card v2-span-12 active-buffs27"><div class="v2-row"><div><div class="v2-kicker">Действующие бафы</div><h3 class="v2-title">Что сейчас помогает</h3></div><button class="icon-button23" data-go="buffs">✦</button></div><div class="active-buffs-grid27">${active.map(b=>`<button data-go="buffs">${b.imageData?`<span class="active-buff-thumb27"><img src="${esc(b.imageData)}" alt=""></span>`:'<span class="active-buff-thumb27">✦</span>'}<span><b>${esc(b.title)}</b><small>${esc(ruleText38(b))}</small></span></button>`).join('')||'<div class="v2-sub">Сейчас ни один баф не активен.</div>'}</div></article>`;
    return html.replace(/<article class="v2-card v2-span-12 active-buffs27">[\s\S]*?<\/article>/,block);
  }

  const todayBefore38=todayView;
  todayView=function(){return correctActiveBuffBlock38(todayBefore38())};

  const bindBefore38=bind;
  bind=function(){
    bindBefore38();
    document.querySelector('#addBuff38')?.addEventListener('click',()=>editBuff38());
    document.querySelectorAll('[data-buff-template]').forEach(button=>button.onclick=()=>addBuffTemplate38(button.dataset.buffTemplate));
    document.querySelectorAll('[data-edit-buff38]').forEach(x=>x.onclick=()=>editBuff38(x.dataset.editBuff38));
    document.querySelectorAll('[data-toggle-buff38]').forEach(button=>button.onclick=()=>{
      const b=state.buffDefinitions.find(x=>x.id===button.dataset.toggleBuff38);
      if(!b)return;
      const matches=s=>s.type==='buff'&&(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===b.title.trim().toLowerCase());
      if((state.states||[]).some(matches))state.states=state.states.filter(s=>!matches(s));
      else (state.states||=[]).push({id:uid(),type:'buff',buffId:b.id,title:b.title,note:b.description||'',date:localDate38()});
      save();render();
    });
  };

  // The legacy event-based settler skips weekly rules; this path pays them once per week.
  const renderBefore38=render;
  render=function(){
    let changed=false;
    (state.buffDefinitions||[]).filter(b=>b.conditionKind==='daysPerWeek').forEach(b=>{if(weeklyReward38(b,localDate38()))changed=true});
    if(changed)save();
    return renderBefore38();
  };
  render();
})();

;

/* Источник: gameplay-v39.js */
// RPG Life v39 — state shape guard after cloud snapshots
(function(){
  function ensureStateShape39(){
    if(!state||typeof state!=='object')state={};
    const arrays=['practices','practiceLogs','creativeLines','creativeLogs','creativePractices','projects','states','bosses','campaigns','rewards','achievements','rewardPurchases','currencyLedger','gryzliki','buffDefinitions','buffClaims'];
    arrays.forEach(k=>{if(!Array.isArray(state[k]))state[k]=[]});
    const objects=['dayMemories','practiceChecklistDrafts'];
    objects.forEach(k=>{if(!state[k]||typeof state[k]!=='object'||Array.isArray(state[k]))state[k]={}});
    if(!state.wallet||typeof state.wallet!=='object')state.wallet={gold:0,diamonds:0};
    if(!Number.isFinite(Number(state.wallet.gold)))state.wallet.gold=0;
    if(!Number.isFinite(Number(state.wallet.diamonds)))state.wallet.diamonds=0;
    (state.practices||[]).forEach(p=>{if(!p.practiceType)p.practiceType='standard';if(!Array.isArray(p.checkItems))p.checkItems=[]});
    return state;
  }

  const renderBefore39=render;
  render=function(){ensureStateShape39();return renderBefore39()};

  const todayBefore39=todayView;
  todayView=function(){ensureStateShape39();return todayBefore39()};

  const yearBefore39=yearView;
  yearView=function(){ensureStateShape39();return yearBefore39()};

  window.rpgEnsureStateShape=ensureStateShape39;
  ensureStateShape39();
})();

;

/* Источник: gameplay-v40.js */
// RPG Life v40 — explicit delete action on buff cards
(function(){
  function addBuffDeleteButtons40(){
    document.querySelectorAll('[data-edit-buff38]').forEach(editButton=>{
      const id=editButton.dataset.editBuff38;
      if(!id)return;
      const actions=editButton.closest('.buff-actions23');
      if(!actions||actions.querySelector(`[data-delete-buff40="${CSS.escape(id)}"]`))return;
      const button=document.createElement('button');
      button.type='button';
      button.className='icon-button23';
      button.dataset.deleteBuff40=id;
      button.title='Удалить баф';
      button.setAttribute('aria-label','Удалить баф');
      button.textContent='×';
      actions.appendChild(button);
    });
  }

  function deleteBuff40(id){
    const buff=(state.buffDefinitions||[]).find(x=>x.id===id);
    if(!buff)return;
    if(!confirm(`Удалить баф «${buff.title||'Без названия'}»?`))return;
    state.buffDefinitions=(state.buffDefinitions||[]).filter(x=>x.id!==id);
    state.states=(state.states||[]).filter(x=>x.buffId!==id);
    save();
    render();
    if(typeof toast==='function')toast('Баф удалён');
  }

  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-delete-buff40]');
    if(!button)return;
    e.preventDefault();
    e.stopPropagation();
    deleteBuff40(button.dataset.deleteBuff40);
  });

  const renderBefore40=render;
  render=function(){
    const result=renderBefore40();
    requestAnimationFrame(addBuffDeleteButtons40);
    return result;
  };

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(addBuffDeleteButtons40),{once:true});
  }else requestAnimationFrame(addBuffDeleteButtons40);
})();

;
