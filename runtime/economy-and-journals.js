// Секции сохранены в исходном порядке выполнения. См. ARCHITECTURE.md.

/* Источник: gameplay-v30.js */
// RPG Life v30 — three-set metrics for Hof breathing and cold exposure
(function(){
  const originals={hof:['Задержка, сек','Отжимания'],cold:['Холод, сек']};

  function ensureThreeSetMetrics30(){
    let changed=false;
    const hof=(state.practices||[]).find(p=>p.id==='hof');
    if(hof){
      const wanted=['Задержка 1, сек','Задержка 2, сек','Задержка 3, сек','Отжимания'];
      if(JSON.stringify(hof.metrics||[])!==JSON.stringify(wanted)){hof.metrics=wanted;changed=true}
    }
    const cold=(state.practices||[]).find(p=>p.id==='cold');
    if(cold){
      const wanted=['Подход 1, сек','Подход 2, сек','Подход 3, сек'];
      if(JSON.stringify(cold.metrics||[])!==JSON.stringify(wanted)){cold.metrics=wanted;changed=true}
    }
    return changed;
  }

  // Preserve old single-value logs by copying the old value into the first set only.
  function migrateOldLogs30(){
    let changed=false;
    (state.practiceLogs||[]).forEach(l=>{
      if(!l.metrics)return;
      if(l.practiceId==='hof'&&l.metrics['Задержка, сек']!==undefined){
        if(l.metrics['Задержка 1, сек']===undefined)l.metrics['Задержка 1, сек']=l.metrics['Задержка, сек'];
        delete l.metrics['Задержка, сек'];changed=true;
      }
      if(l.practiceId==='cold'&&l.metrics['Холод, сек']!==undefined){
        if(l.metrics['Подход 1, сек']===undefined)l.metrics['Подход 1, сек']=l.metrics['Холод, сек'];
        delete l.metrics['Холод, сек'];changed=true;
      }
    });
    return changed;
  }

  function decorateThreeSetForm30(){
    const form=document.querySelector('#logForm');
    if(!form)return;
    const title=document.querySelector('#modal h2')?.textContent||'';
    const isHof=title.includes('Хоф');
    const isCold=title.includes('Закаливание');
    if(!isHof&&!isCold)return;
    const labels=[...form.querySelectorAll(':scope > label')];
    const targetNames=isHof?['Задержка 1, сек','Задержка 2, сек','Задержка 3, сек']:['Подход 1, сек','Подход 2, сек','Подход 3, сек'];
    const targets=labels.filter(l=>targetNames.some(n=>l.firstChild?.textContent?.trim()===n));
    if(targets.length!==3)return;
    const wrap=document.createElement('div');
    wrap.className='three-set-metrics30';
    const legend=document.createElement('div');legend.className='three-set-title30';legend.textContent=isHof?'Задержки дыхания':'Холодные подходы';
    wrap.appendChild(legend);
    const grid=document.createElement('div');grid.className='three-set-grid30';
    targets.forEach((label,i)=>{
      label.classList.add('three-set-field30');
      const input=label.querySelector('input');
      label.childNodes[0].textContent=`${i+1}`;
      if(input)input.placeholder='сек';
      grid.appendChild(label);
    });
    wrap.appendChild(grid);
    form.insertBefore(wrap,form.firstChild);
  }

  const logPracticeBefore30=logPractice;
  logPractice=function(id,logId=null){
    logPracticeBefore30(id,logId);
    requestAnimationFrame(decorateThreeSetForm30);
  };

  let changed=ensureThreeSetMetrics30();
  if(migrateOldLogs30())changed=true;
  if(changed)save();
  render();
})();

;

/* Источник: gameplay-v31.js */
// RPG Life v31 — restore resources + creative practice rewards + practice reward ledger
(function(){
  const DAY=86400000;
  const resources31={inspiration:{name:'Вдохновение',icon:'✦'},calm:{name:'Спокойствие',icon:'☾'},energy:{name:'Энергия',icon:'⚡'},recognition:{name:'Узнавание',icon:'◈'}};
  const parse31=d=>new Date(d+'T12:00:00');
  const age31=(date,start)=>Math.floor((parse31(date)-parse31(start))/DAY);
  const shift31=(date,n)=>{const d=parse31(date);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const signed31=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));

  state.currencyLedger=state.currencyLedger||[];
  state.wallet=state.wallet||{gold:0,diamonds:0};

  function latest31(pid,date,days){return [...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=date&&age31(date,l.date)>=0&&age31(date,l.date)<days).sort((a,b)=>b.date.localeCompare(a.date))[0]||null}
  function buffActive31(b,date){
    if(b.customRule==='slimWeek')return false; // displayed by its own v27 rule; don't fake it here
    const offset=Math.max(0,Number(b.startOffsetDays||0)),trigger=shift31(date,-offset);
    if(b.customRule==='mealPrepStock'){
      const log=[...(state.practiceLogs||[])].filter(l=>l.practiceId===((b.practiceIds||[])[0]||'meal-prep')&&l.date<=trigger).sort((a,z)=>z.date.localeCompare(a.date))[0];
      if(!log)return false;const days=Math.max(0,Number(log.metrics?.['Дней запаса']||0)),a=age31(trigger,log.date);return days>0&&a>=0&&a<days;
    }
    if(b.customRule==='clothesWeek'){
      const log=latest31((b.practiceIds||[])[0]||'clothes-week',trigger,7);if(!log)return false;const opts=new Set(log.options||[]);return ['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x));
    }
    if(b.mode==='manual')return (state.states||[]).some(s=>s.type==='buff'&&(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()));
    const ids=b.practiceIds||[];if(!ids.length)return false;const days=Math.max(1,Number(b.windowDays||1)),hit=id=>!!latest31(id,trigger,days);return b.mode==='any'?ids.some(hit):ids.every(hit);
  }
  function resourceTotals31(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0};
    (state.practices||[]).forEach(p=>{
      if(p.rewardRecipe)return;
      const days=Math.max(1,Number(p.resourceEffectDays||1));
      if(!latest31(p.id,date,days))return;
      Object.keys(out).forEach(k=>out[k]+=Number(p.resourceEffects?.[k]||0));
    });
    const savedEffects=globalThis.RPGPracticeRecipes?.activeEffects(state.practiceLogs,date)||{};
    Object.keys(out).forEach(k=>out[k]+=Number(savedEffects[k]||0));
    (state.buffDefinitions||[]).filter(b=>buffActive31(b,date)).forEach(b=>Object.keys(out).forEach(k=>out[k]+=Number(b.resourceEffects?.[k]||0)));
    Object.keys(out).forEach(k=>out[k]=signed31(out[k]));return out;
  }
  function resourceCard31(date){
    const vals=resourceTotals31(date);
    return `<article class="v2-card v2-span-12 state-now23 resources31"><div class="v2-row"><div><div class="v2-kicker">Состояние</div><h3 class="v2-title">Ресурсы персонажа</h3></div><small class="v2-sub">0 — обычная точка</small></div><div class="resource-grid23">${Object.entries(resources31).map(([k,m])=>{const v=vals[k],pos=((v+20)/40)*100;return `<div class="resource23 resource-${k}"><div><span>${m.icon} ${m.name}</span><b>${v>0?'+':''}${v}</b></div><div class="resource-track23"><span></span><i style="left:${pos}%"></i></div></div>`}).join('')}</div></article>`;
  }

  const todayBefore31=todayView;
  todayView=function(){
    let html=todayBefore31();
    if(html.includes('resources31'))return html;
    const needle='<article class="v2-card v2-span-8 quick-card23">';
    return html.includes(needle)?html.replace(needle,resourceCard31(selectedDate)+needle):html.replace('</section></div>',resourceCard31(selectedDate)+'</section></div>');
  };

  function creativeLine31(id){return (state.creativeLines||[]).find(x=>x.id===id)}
  function creativeEditor31(lineId,id=null){
    const line=creativeLine31(lineId);if(!line)return;
    const p=id?(state.practices||[]).find(x=>x.id===id):null,r=p?.rhythm||{type:'timesWeek',value:1};
    const variants=(p?.variants||[]).map(v=>v.name).join(', ');
    openModal(`<div class="modal-head"><div><div class="v2-kicker">${esc(line.title)}</div><h2>${p?'Изменить практику':'Новая практика'}</h2></div><button class="close">×</button></div><form id="creativePracticeForm31"><label>Название<input name="name" required value="${esc(p?.name||'')}"></label><div class="form-section"><b>Награда за выполнение</b><label><span>G Золото</span><input name="rewardGold" type="number" min="0" step="1" value="${Math.max(0,Number(p?.rewardGold||0))}"></label><small>Сумма записывается в само выполненное событие. Будущая смена экономики старые награды не пересчитает.</small></div><label>Мягкий минимум<select name="rhythmType"><option value="timesWeek" ${r.type==='timesWeek'?'selected':''}>раз в неделю</option><option value="weeklyAmount" ${r.type==='weeklyAmount'?'selected':''}>объём за неделю</option><option value="daily" ${r.type==='daily'?'selected':''}>ежедневно</option><option value="soft" ${r.type==='soft'?'selected':''}>без минимума</option></select></label><div class="form-grid"><label>Минимум<input name="rhythmValue" type="number" min="1" value="${Math.max(1,Number(r.value||1))}"></label><label>Единица для объёма<input name="rhythmUnit" value="${esc(r.unit||'')}"></label></div><label>Варианты через запятую<input name="variants" value="${esc(variants)}"></label><label>Метрики через запятую<input name="metrics" value="${esc((p?.metrics||['Минут']).join(', '))}"></label><div class="form-grid"><label>Вдохновение<input name="inspiration" type="number" min="0" max="20" value="${Number(p?.resourceEffects?.inspiration||2)}"></label><label>Вес в Творчестве<input name="weight" type="number" min="1" max="100" value="${Number(p?.branches?.creative||15)}"></label></div><div class="modal-actions">${p?'<button type="button" class="danger-soft" id="deleteCreativePractice31">Удалить</button>':''}<button class="primary">Сохранить</button></div></form>`);
    const form=document.querySelector('#creativePracticeForm31');
    form.onsubmit=e=>{e.preventDefault();const f=new FormData(form),type=f.get('rhythmType')||'timesWeek',rhythm=type==='soft'?{type:'soft'}:type==='daily'?{type:'daily'}:{type,value:Math.max(1,Number(f.get('rhythmValue'))||1),...(type==='weeklyAmount'?{unit:String(f.get('rhythmUnit')||'').trim()}: {})},target=p||{id:uid()};Object.assign(target,{creativeLineId:lineId,name:String(f.get('name')||'').trim(),rewardGold:Math.max(0,Math.round(Number(f.get('rewardGold'))||0)),branches:{...(target.branches||{}),creative:Math.max(1,Number(f.get('weight'))||15)},rhythm,metrics:String(f.get('metrics')||'').split(',').map(x=>x.trim()).filter(Boolean),variants:String(f.get('variants')||'').split(',').map(x=>x.trim()).filter(Boolean).map(name=>({name,kcal:0})),resourceEffects:{...(target.resourceEffects||{}),inspiration:Math.max(0,Number(f.get('inspiration'))||0)},resourceEffectDays:1});if(!p)state.practices.push(target);save();document.querySelector('#modal').close();render()};
    document.querySelector('#deleteCreativePractice31')?.addEventListener('click',()=>{if(confirm('Удалить эту практику? Старые записи останутся в истории.')){state.practices=state.practices.filter(x=>x.id!==p.id);save();document.querySelector('#modal').close();render()}});
  }

  // Practice rewards already change the wallet in v17. Here we make every granted reward auditable in the common ledger.
  function backfillPracticeLedger31(){
    let changed=false;
    (state.practiceLogs||[]).forEach(l=>{
      const gold=Math.max(0,Number(l.rewardGoldGranted||0));if(!gold)return;
      const key=`practice:${l.id}`;if(state.currencyLedger.some(x=>x.ledgerKey===key))return;
      const p=(state.practices||[]).find(x=>x.id===l.practiceId);
      state.currencyLedger.push({id:uid(),ledgerKey:key,date:l.date,at:`${l.date}T12:00:00`,kind:'practice',sourceId:l.practiceId,title:`Практика · ${p?.name||'выполнение'}`,gold,diamonds:0,backfilled:true});changed=true;
    });return changed;
  }

  const logBefore31=logPractice;
  logPractice=function(id,logId=null){
    logBefore31(id,logId);
    const form=document.querySelector('#logFormV17')||document.querySelector('#logForm');if(!form)return;
    const beforeIds=new Set((state.practiceLogs||[]).map(x=>x.id));
    form.addEventListener('submit',()=>setTimeout(()=>{
      let changed=false;
      const candidates=(state.practiceLogs||[]).filter(l=>l.practiceId===id&&l.date===selectedDate);
      candidates.forEach(l=>{if(!beforeIds.has(l.id)){const gold=Math.max(0,Number(l.rewardGoldGranted||0)),key=`practice:${l.id}`;if(gold&&!state.currencyLedger.some(x=>x.ledgerKey===key)){const p=(state.practices||[]).find(x=>x.id===id);state.currencyLedger.push({id:uid(),ledgerKey:key,date:l.date,at:new Date().toISOString(),kind:'practice',sourceId:id,title:`Практика · ${p?.name||'выполнение'}`,gold,diamonds:0});changed=true}}});
      if(changed)save();
    },0),{once:true});
  };

  const bindBefore31=bind;
  bind=function(){
    bindBefore31();
    document.querySelectorAll('[data-add-creative-practice24]').forEach(x=>x.onclick=()=>creativeEditor31(x.dataset.addCreativePractice24));
    document.querySelectorAll('[data-edit-creative-practice24]').forEach(x=>x.onclick=()=>creativeEditor31(x.dataset.line24,x.dataset.editCreativePractice24));
  };

  let changed=backfillPracticeLedger31();if(changed)save();
  render();
})();

;

/* Источник: gameplay-v32.js */
// RPG Life v32 — visible currency, auditable corrections, sleeping bosses, Gryzliki and quick boss hits
(function(){
  state.wallet=state.wallet||{gold:0,diamonds:0};
  state.currencyLedger=state.currencyLedger||[];
  state.bosses=state.bosses||[];
  state.gryzliki=state.gryzliki||[];
  state.bosses.forEach(b=>{if(!b.status)b.status='active'});

  const coin32=()=>'<span class="currency-symbol32 gold32" aria-label="золото">🪙</span>';
  const gem32=()=>'<span class="currency-symbol32 diamond32" aria-label="алмазы">💎</span>';
  const fmtMoney32=n=>Number(n||0).toLocaleString('ru-RU');
  const rankLabel32=r=>({gray:'Серый',green:'Зелёный',blue:'Синий',purple:'Фиолетовый',gold:'Золотой',epic:'Фиолетовый'})[r]||r||'Без ранга';

  function currencyHistory32(){
    const rows=[...(state.currencyLedger||[])].sort((a,b)=>String(b.at||b.date||'').localeCompare(String(a.at||a.date||''))).slice(0,40);
    return `<div class="ledger32">${rows.map(x=>`<div class="ledger-row32"><span><b>${esc(x.title||'Начисление')}</b><small>${x.date?fmt(x.date):''}${x.note?` · ${esc(x.note)}`:''}</small></span><span class="ledger-values32">${Number(x.gold||0)?`${coin32()} <b>${Number(x.gold)>0?'+':''}${Number(x.gold)}</b>`:''}${Number(x.diamonds||0)?`${gem32()} <b>${Number(x.diamonds)>0?'+':''}${Number(x.diamonds)}</b>`:''}</span></div>`).join('')||'<div class="v2-sub">История пока пуста.</div>'}</div>`;
  }

  function correction32(){
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Экономика</div><h2>Исправить баланс</h2></div><button class="close">×</button></div><form id="currencyCorrection32"><div class="form-grid"><label>${coin32()} Золото<input name="gold" type="number" step="1" value="0" placeholder="-20 или 20"></label><label>${gem32()} Алмазы<input name="diamonds" type="number" step="1" value="0" placeholder="-1 или 1"></label></div><label>Почему<input name="note" required placeholder="лишнее начисление за баф"></label><small>Исправление не стирает старую запись: в истории остаётся и начисление, и корректировка.</small><button class="primary">Применить</button></form>`);
    document.querySelector('#currencyCorrection32').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),gold=Math.round(Number(f.get('gold'))||0),diamonds=Math.round(Number(f.get('diamonds'))||0),note=String(f.get('note')||'').trim();if(!gold&&!diamonds)return;state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)+gold);state.wallet.diamonds=Math.max(0,Number(state.wallet.diamonds||0)+diamonds);state.currencyLedger.push({id:uid(),ledgerKey:`adjustment:${uid()}`,date:today(),at:new Date().toISOString(),kind:'adjustment',sourceId:'manual',title:'Корректировка баланса',note,gold,diamonds});save();document.querySelector('#modal').close();render()};
  }

  rewardsView=function(){
    return `<div class="v2-wrap"><div class="v2-row"><div><div class="v2-kicker">Сокровищница</div><h1 class="v2-title">Награды</h1></div><button class="soft" id="correctCurrency32">± баланс</button></div><section class="treasury-wallet treasury-wallet32"><div><h2>На руках</h2></div><div class="treasury-wallet-values"><div>${coin32()}<span><b>${fmtMoney32(state.wallet.gold)}</b><small>золото</small></span></div><div>${gem32()}<span><b>${fmtMoney32(state.wallet.diamonds)}</b><small>алмазы</small></span></div></div></section><div class="v2-card"><div class="reward-grid">${(state.rewards||[]).map(r=>`<div class="reward"><b>${esc(r.title)}</b><span>${r.currency==='gold'?coin32():gem32()} ${r.price}</span></div>`).join('')}</div></div><article class="v2-card ledger-card32"><div class="v2-row"><div><div class="v2-kicker">Экономика</div><h3 class="v2-title">История начислений</h3></div><button class="soft" id="correctCurrency32b">± исправить</button></div>${currencyHistory32()}</article></div>`;
  };

  function activeBosses32(){return state.bosses.filter(b=>!b.victoryConfirmed&&b.status!=='sleeping')}
  function sleepingBosses32(){return state.bosses.filter(b=>!b.victoryConfirmed&&b.status==='sleeping')}
  function defeatedBosses32(){return state.bosses.filter(b=>b.victoryConfirmed)}
  function bossPortrait32(b){return b.imageData?`<img class="boss-portrait" src="${b.imageData}" alt="">`:'<div class="boss-portrait boss-portrait-empty">⚔</div>'}
  function pct32(a,b){return b?Math.max(0,Math.min(100,Number(a||0)/Number(b)*100)):0}
  function victoryReady32(b){const stages=(b.stages||[]).every(s=>s.total===null||Number(s.done||0)>=Number(s.total||0)),micro=!(b.microtasks||[]).length||(b.microtasks||[]).every(x=>x.done),fin=!(b.final||[]).length||(b.final||[]).every(x=>x.done),work=(b.stages||[]).length||(b.microtasks||[]).length||(b.final||[]).length;return !!work&&stages&&micro&&fin&&!b.victoryConfirmed}

  function bossProgress32(b){return `<div class="boss-section"><div class="v2-kicker">Численный прогресс</div>${(b.stages||[]).map(s=>{const done=Number(s.done||0),total=s.total===null?null:Number(s.total||0);return `<div class="boss-progress-row22"><div class="boss-progress-head22"><b>${esc(s.name)}</b><span>${done.toLocaleString('ru-RU')}${total===null?'':` / ${total.toLocaleString('ru-RU')}`} ${esc(s.unit||'')}</span></div>${total!==null?`<div class="bar"><i style="width:${pct32(done,total)}%"></i></div>`:''}<div class="boss-hit32"><button class="soft" data-hit32="${b.id}:${s.id}">＋ добавить сделанное</button><button class="ghost" data-set32="${b.id}:${s.id}">✎ итог</button></div></div>`}).join('')}</div>`}
  function checks32(title,arr,attr,b){if(!(arr||[]).length)return'';const done=arr.filter(x=>x.done).length;return `<details class="boss-collapse22"><summary>${title}<span>${done}/${arr.length} ▾</span></summary><div class="microtask-list">${arr.map(x=>`<label><input type="checkbox" ${attr}="${b.id}:${x.id}" ${x.done?'checked':''}><span>${esc(x.label)}</span></label>`).join('')}</div></details>`}
  function bossCard32(b){const rank=b.rank==='epic'?'purple':b.rank,ready=victoryReady32(b),rew=[];if(Number(b.rewardGold||0))rew.push(`${coin32()} ${Number(b.rewardGold)}`);if(Number(b.rewardDiamonds||0))rew.push(`${gem32()} ${Number(b.rewardDiamonds)}`);return `<article class="v2-card boss-card boss-card22 ${rank||''}"><div class="boss-title-line">${bossPortrait32(b)}<div class="boss-title-copy"><div class="v2-kicker">${rankLabel32(rank)} босс</div><h2 class="v2-title">${esc(b.title)}</h2>${b.note?`<div class="v2-sub">${esc(b.note)}</div>`:''}</div><div class="boss-actions"><button class="soft" data-sleep32="${b.id}">💤 усыпить</button><button class="soft" data-edit-v12="${b.id}">⚙</button></div></div><div class="boss-meta">${b.deadline?`<span>Дедлайн ${fmt(b.deadline)}</span>`:''}<span>На арене</span>${rew.length?`<span>${rew.join(' · ')}</span>`:''}</div>${bossProgress32(b)}${checks32('Микрозадачи',b.microtasks,'data-micro-v12',b)}${checks32('Фаталити',b.final,'data-final-v12',b)}${ready?`<button class="boss-victory-button" data-win-v12="${b.id}"><span>✦</span><b>ПОБЕДА!</b><small>Получить награду</small></button>`:''}</article>`}
  function sleeping32(b){return `<div class="sleeping-boss32">${bossPortrait32(b)}<span><b>💤 ${esc(b.title)}</b><small>${b.deadline?`Дедлайн ${fmt(b.deadline)} · `:''}${rankLabel32(b.rank==='epic'?'purple':b.rank)}</small></span><button class="soft" data-wake32="${b.id}">Разбудить</button></div>`}
  function defeated32(b){return `<div class="sleeping-boss32 defeated32">${bossPortrait32(b)}<span><b>${esc(b.title)}</b><small>${b.victoryDate?`Победа ${fmt(b.victoryDate)}`:'Побеждён'}</small></span></div>`}

  function gryzlikCard32(g){return `<div class="gryzlik32 ${g.done?'done':''}"><label><input type="checkbox" data-gryzlik-done32="${g.id}" ${g.done?'checked':''}><span><b>🦷 ${esc(g.title)}</b>${g.note?`<small>${esc(g.note)}</small>`:''}</span></label><button data-gryzlik-del32="${g.id}">×</button></div>`}
  function addGryzlik32(){openModal(`<div class="modal-head"><div><div class="v2-kicker">Мелкая нечисть</div><h2>Новый Грызлик</h2></div><button class="close">×</button></div><form id="gryzlikForm32"><label>Что грызёт?<input name="title" required placeholder="Дослать акт"></label><label>Комментарий<input name="note" placeholder="неприятно, но на 20 минут"></label><button class="primary">Выпустить Грызлика</button></form>`);document.querySelector('#gryzlikForm32').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);state.gryzliki.push({id:uid(),title:String(f.get('title')||'').trim(),note:String(f.get('note')||'').trim(),done:false,createdAt:new Date().toISOString()});save();document.querySelector('#modal').close();render()}}

  battlesView=function(){const active=activeBosses32(),sleep=sleepingBosses32(),dead=defeatedBosses32(),gryz=(state.gryzliki||[]).filter(g=>!g.done),grdead=(state.gryzliki||[]).filter(g=>g.done);return `<div class="v2-wrap"><div class="v2-row battles-title-row"><div><div class="v2-kicker">Арена</div><h1 class="v2-title">Боссы</h1><div class="v2-sub">На арене максимум 3. Остальные могут спать.</div></div><button class="primary" id="addBossV12">＋ Босс</button></div>${active.length?`<div class="arena-active-grid22">${active.map(bossCard32).join('')}</div>`:'<div class="v2-card empty-v2">Арена свободна.</div>'}${sleep.length?`<article class="v2-card sleeping-section32"><div class="v2-kicker">Спящие боссы</div><h2>💤 Пока не трогаем</h2><div>${sleep.map(sleeping32).join('')}</div></article>`:''}<article class="v2-card gryz-section32"><div class="v2-row"><div><div class="v2-kicker">Мелкая нечисть</div><h2>Грызлики</h2><div class="v2-sub">Мелкие противные дела. Их может быть сколько угодно.</div></div><button class="primary" id="addGryzlik32">＋ Грызлик</button></div><div class="gryz-list32">${gryz.map(gryzlikCard32).join('')||'<div class="v2-sub">Никто сейчас не грызёт.</div>'}</div>${grdead.length?`<details><summary>Прибитые Грызлики · ${grdead.length}</summary><div class="gryz-list32">${grdead.slice(-20).reverse().map(gryzlikCard32).join('')}</div></details>`:''}</article>${dead.length?`<article class="v2-card sleeping-section32"><div class="v2-kicker">История побед</div><h2>Побеждённые</h2><div>${dead.map(defeated32).join('')}</div></article>`:''}</div>`};
  bossHTML=bossCard32;

  function hitStage32(token){const [bid,sid]=token.split(':'),b=state.bosses.find(x=>x.id===bid),s=b?.stages?.find(x=>x.id===sid);if(!s)return;openModal(`<div class="modal-head"><div><div class="v2-kicker">Удар по боссу</div><h2>${esc(s.name)}</h2></div><button class="close">×</button></div><form id="hitStageForm32"><label>Сколько сделано сейчас<input name="delta" type="number" min="0" required autofocus></label><small>Было: ${Number(s.done||0).toLocaleString('ru-RU')} ${esc(s.unit||'')}${s.total!==null?` · всего ${Number(s.total).toLocaleString('ru-RU')}`:''}</small><button class="primary">Добавить к прогрессу</button></form>`);document.querySelector('#hitStageForm32').onsubmit=e=>{e.preventDefault();const add=Math.max(0,Number(new FormData(e.currentTarget).get('delta'))||0),next=Number(s.done||0)+add;s.done=s.total===null?next:Math.min(Number(s.total),next);save();document.querySelector('#modal').close();render()}}
  function setStage32(token){const [bid,sid]=token.split(':'),b=state.bosses.find(x=>x.id===bid),s=b?.stages?.find(x=>x.id===sid);if(!s)return;openModal(`<div class="modal-head"><h2>${esc(s.name)}</h2><button class="close">×</button></div><form id="setStageForm32"><label>Итог сделано<input name="done" type="number" min="0" value="${Number(s.done||0)}"></label><button class="primary">Сохранить</button></form>`);document.querySelector('#setStageForm32').onsubmit=e=>{e.preventDefault();const n=Math.max(0,Number(new FormData(e.currentTarget).get('done'))||0);s.done=s.total===null?n:Math.min(Number(s.total),n);save();document.querySelector('#modal').close();render()}}

  function sleepBoss32(id){const b=state.bosses.find(x=>x.id===id);if(!b)return;b.status='sleeping';save();render()}
  function wakeBoss32(id){const b=state.bosses.find(x=>x.id===id);if(!b)return;if(activeBosses32().length>=3){toast('На арене уже три босса. Сначала усыпи кого-нибудь 😈');return}b.status='active';save();render()}

  const bindBefore32=bind;
  bind=function(){bindBefore32();document.querySelector('#correctCurrency32')?.addEventListener('click',correction32);document.querySelector('#correctCurrency32b')?.addEventListener('click',correction32);document.querySelector('#addGryzlik32')?.addEventListener('click',addGryzlik32);document.querySelectorAll('[data-hit32]').forEach(x=>x.onclick=()=>hitStage32(x.dataset.hit32));document.querySelectorAll('[data-set32]').forEach(x=>x.onclick=()=>setStage32(x.dataset.set32));document.querySelectorAll('[data-sleep32]').forEach(x=>x.onclick=()=>sleepBoss32(x.dataset.sleep32));document.querySelectorAll('[data-wake32]').forEach(x=>x.onclick=()=>wakeBoss32(x.dataset.wake32));document.querySelectorAll('[data-gryzlik-done32]').forEach(x=>x.onchange=()=>{const g=state.gryzliki.find(v=>v.id===x.dataset.gryzlikDone32);if(g){g.done=x.checked;g.doneAt=x.checked?new Date().toISOString():null;save();render()}});document.querySelectorAll('[data-gryzlik-del32]').forEach(x=>x.onclick=()=>{state.gryzliki=state.gryzliki.filter(g=>g.id!==x.dataset.gryzlikDel32);save();render()})};

  // If old data already has more than three live bosses, keep first three awake and put the rest to sleep.
  const live=state.bosses.filter(b=>!b.victoryConfirmed&&b.status!=='sleeping');
  if(live.length>3){live.slice(3).forEach(b=>b.status='sleeping');save()}
  render();
})();

;

/* Источник: gameplay-v33.js */
// RPG Life v33 — Gryzlik PNG portraits + true award deletion + currency icons everywhere
(function(){
  state.currencyLedger=state.currencyLedger||[];
  state.currencyDeletedKeys=state.currencyDeletedKeys||[];
  state.gryzliki=state.gryzliki||[];
  state.wallet=state.wallet||{gold:0,diamonds:0};

  const coin33=()=>'<span class="currency-symbol32 gold32" aria-label="золото"></span>';
  const gem33=()=>'<span class="currency-symbol32 diamond32" aria-label="алмазы"></span>';

  function patchCurrencyHtml33(html){
    return String(html||'')
      .replace(/<span class="currency-symbol32 gold32"[^>]*>[\s\S]*?<\/span>/g,coin33())
      .replace(/<span class="currency-symbol32 diamond32"[^>]*>[\s\S]*?<\/span>/g,gem33())
      .replace(/<span class="currency-icon coin-icon"[^>]*>G<\/span>/g,coin33())
      .replace(/<span class="currency-icon diamond-icon"[^>]*>D<\/span>/g,gem33())
      .replace(/<strong class="ledger-gold26">([+-]?\d+) G<\/strong>/g,`<strong class="ledger-gold26 currency-ledger-value33">${coin33()} <span>$1</span></strong>`)
      .replace(/<strong class="ledger-diamond26">([+-]?\d+) D<\/strong>/g,`<strong class="ledger-diamond26 currency-ledger-value33">${gem33()} <span>$1</span></strong>`);
  }

  const todayBefore33=todayView;
  todayView=function(){return patchCurrencyHtml33(todayBefore33())};

  function deleted33(key){return key&&state.currencyDeletedKeys.includes(key)}
  function ledgerRows33(){return [...state.currencyLedger].filter(x=>!deleted33(x.ledgerKey)).sort((a,b)=>String(b.at||b.date||'').localeCompare(String(a.at||a.date||''))).slice(0,80)}
  function awardValues33(x){return `${Number(x.gold||0)?`${coin33()} <b>${Number(x.gold)>0?'+':''}${Number(x.gold)}</b>`:''}${Number(x.diamonds||0)?`${gem33()} <b>${Number(x.diamonds)>0?'+':''}${Number(x.diamonds)}</b>`:''}`}
  function currencyHistory33(){const rows=ledgerRows33();return `<div class="ledger32">${rows.map(x=>`<div class="ledger-row32"><span><b>${esc(x.title||'Начисление')}</b><small>${x.date?fmt(x.date):''}${x.note?` · ${esc(x.note)}`:''}</small></span><span class="ledger-actions33"><span class="ledger-values32">${awardValues33(x)}</span><button class="ledger-delete33" data-delete-ledger33="${x.id}" title="Удалить начисление">×</button></span></div>`).join('')||'<div class="v2-sub">История пока пуста.</div>'}</div>`}

  function deleteLedger33(id){
    const x=state.currencyLedger.find(r=>r.id===id);if(!x)return;
    if(['world-build','world-upgrade','world-project','world-trade'].includes(x.kind)){toast('Расход строительства нельзя отменить через журнал начислений.');return;}
    const gold=Number(x.gold||0),diamonds=Number(x.diamonds||0);
    if(!confirm(`Удалить начисление${gold?` ${gold>0?'+':''}${gold} золота`:''}${diamonds?` ${diamonds>0?'+':''}${diamonds} алмазов`:''}? Баланс изменится обратно.`))return;
    state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)-gold);
    state.wallet.diamonds=Math.max(0,Number(state.wallet.diamonds||0)-diamonds);
    if(x.ledgerKey&&!state.currencyDeletedKeys.includes(x.ledgerKey))state.currencyDeletedKeys.push(x.ledgerKey);
    if(x.kind==='practice'){
      const log=(state.practiceLogs||[]).find(l=>`practice:${l.id}`===x.ledgerKey || l.id===x.sourceLogId);
      if(log)log.rewardGoldGranted=0;
    }
    if(x.kind==='buff'){
      const claim=(state.buffClaims||[]).find(c=>`claim:${c.id}`===x.ledgerKey || c.id===x.claimId);
      if(claim)claim.voided=true;
    }
    state.currencyLedger=state.currencyLedger.filter(r=>r.id!==id);
    save();render();
  }

  rewardsView=function(){return `<div class="v2-wrap"><div class="v2-row"><div><div class="v2-kicker">Сокровищница</div><h1 class="v2-title">Награды</h1></div></div><section class="treasury-wallet treasury-wallet32"><div><h2>На руках</h2></div><div class="treasury-wallet-values"><div>${coin33()}<span><b>${Number(state.wallet.gold||0).toLocaleString('ru-RU')}</b><small>золото</small></span></div><div>${gem33()}<span><b>${Number(state.wallet.diamonds||0).toLocaleString('ru-RU')}</b><small>алмазы</small></span></div></div></section><div class="v2-card"><div class="reward-grid">${(state.rewards||[]).map(r=>`<div class="reward"><b>${esc(r.title)}</b><span>${r.currency==='gold'?coin33():gem33()} ${Number(r.price||0)}</span></div>`).join('')}</div></div><article class="v2-card ledger-card32"><div class="v2-row"><div><div class="v2-kicker">Экономика</div><h3 class="v2-title">История начислений</h3><div class="v2-sub">Ошибочное начисление можно удалить целиком — баланс откатится автоматически.</div></div></div>${currencyHistory33()}</article></div>`};

  function resizePng33(file){return new Promise((resolve,reject)=>{if(!file||file.type!=='image/png')return reject(new Error('Нужен PNG'));const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const max=256,s=Math.min(1,max/img.width,max/img.height),w=Math.max(1,Math.round(img.width*s)),h=Math.max(1,Math.round(img.height*s)),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);resolve(c.toDataURL('image/png'))};img.onerror=reject;img.src=fr.result};fr.onerror=reject;fr.readAsDataURL(file)})}
  function gryzPortrait33(g){return g.imageData?`<img class="gryz-portrait33" src="${g.imageData}" alt="">`:'<div class="gryz-portrait33 empty">?</div>'}
  function gryzlikCard33(g){return `<div class="gryzlik32 gryzlik33 ${g.done?'done':''}">${gryzPortrait33(g)}<label><input type="checkbox" data-gryzlik-done32="${g.id}" ${g.done?'checked':''}><span><b>${esc(g.title)}</b>${g.note?`<small>${esc(g.note)}</small>`:''}</span></label><button class="gryz-edit33" data-gryz-edit33="${g.id}" title="Изменить">✎</button><button data-gryzlik-del32="${g.id}">×</button></div>`}
  function editGryzlik33(id=null){const g=id?state.gryzliki.find(x=>x.id===id):null;let imageData=g?.imageData||'';openModal(`<div class="modal-head"><div><div class="v2-kicker">Мелкая нечисть</div><h2>${g?'Поймать Грызлика за хвост':'Новый Грызлик'}</h2></div><button class="close">×</button></div><form id="gryzlikForm33"><div class="gryz-image-editor33"><div id="gryzPreview33">${gryzPortrait33(g||{})}</div><label class="soft file-button23">PNG<input id="gryzImage33" type="file" accept="image/png"></label>${imageData?'<button type="button" class="ghost" id="removeGryzImage33">Убрать</button>':''}</div><label>Что грызёт?<input name="title" required value="${esc(g?.title||'')}" placeholder="Дослать акт"></label><label>Комментарий<input name="note" value="${esc(g?.note||'')}" placeholder="неприятно, но на 20 минут"></label><button class="primary">${g?'Сохранить Грызлика':'Выпустить Грызлика'}</button></form>`);document.querySelector('#gryzImage33').onchange=async e=>{try{imageData=await resizePng33(e.target.files[0]);document.querySelector('#gryzPreview33').innerHTML=`<img class="gryz-portrait33" src="${imageData}" alt="">`}catch{toast('Нужен PNG')}};document.querySelector('#removeGryzImage33')?.addEventListener('click',()=>{imageData='';document.querySelector('#gryzPreview33').innerHTML='<div class="gryz-portrait33 empty">?</div>'});document.querySelector('#gryzlikForm33').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=g||{id:uid(),done:false,createdAt:new Date().toISOString()};Object.assign(target,{title:String(f.get('title')||'').trim(),note:String(f.get('note')||'').trim(),imageData});if(!g)state.gryzliki.push(target);save();document.querySelector('#modal').close();render()}}

  const battlesBefore33=battlesView;
  battlesView=function(){let html=battlesBefore33();(state.gryzliki||[]).forEach(g=>{const old=new RegExp(`<div class=\\"gryzlik32 ${g.done?'done':''}\\"[\\s\\S]*?data-gryzlik-del32=\\"${g.id}\\"[\\s\\S]*?<\\/div>`);if(old.test(html))html=html.replace(old,gryzlikCard33(g))});return html};

  const bindBefore33=bind;
  bind=function(){bindBefore33();document.querySelectorAll('[data-delete-ledger33]').forEach(b=>b.onclick=()=>deleteLedger33(b.dataset.deleteLedger33));document.querySelectorAll('[data-gryz-edit33]').forEach(b=>b.onclick=()=>editGryzlik33(b.dataset.gryzEdit33));const add=document.querySelector('#addGryzlik32');if(add)add.onclick=()=>editGryzlik33()};

  render();
})();

;

/* Источник: gameplay-v34.js */
// RPG Life v34 — boss hit history / production journal
(function(){
  state.bossHitLog=state.bossHitLog||[];

  function localDate34(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
  function getBoss34(id){return (state.bosses||[]).find(b=>b.id===id)}
  function getStage34(b,id){return (b?.stages||[]).find(s=>s.id===id)}
  function hitRows34(bid){return (state.bossHitLog||[]).filter(h=>h.bossId===bid).sort((a,b)=>String(b.at||b.date||'').localeCompare(String(a.at||a.date||'')))}

  function history34(b){
    const rows=hitRows34(b.id),sum=rows.reduce((n,h)=>n+Number(h.amount||0),0);
    return `<details class="boss-hit-history34"><summary><span>История ударов</span><b>${rows.length?`${rows.length} · ${sum.toLocaleString('ru-RU')}`:'0'} ▾</b></summary>${rows.length?`<div class="boss-hit-list34">${rows.map(h=>{const s=getStage34(b,h.stageId);return `<div class="boss-hit-row34"><div><b>+${Number(h.amount||0).toLocaleString('ru-RU')} ${esc(h.unit||s?.unit||'')}</b><small>${esc(s?.name||h.stageName||'Этап')} · ${h.date?fmt(h.date):''}${h.note?` · ${esc(h.note)}`:''}</small></div><button class="icon-button23 danger" data-del-hit34="${h.id}" title="Удалить удар">×</button></div>`}).join('')}</div>`:'<div class="v2-sub boss-hit-empty34">Пока ударов нет.</div>'}</details>`;
  }

  function decorate34(){
    document.querySelectorAll('.boss-card22').forEach(card=>{
      if(card.querySelector('.boss-hit-history34'))return;
      const id=card.querySelector('[data-edit-v12]')?.dataset.editV12,b=getBoss34(id);if(!b)return;
      card.insertAdjacentHTML('beforeend',history34(b));
    });
    document.querySelectorAll('[data-del-hit34]').forEach(x=>x.onclick=()=>deleteHit34(x.dataset.delHit34));
  }

  function addHit34(token){
    const [bid,sid]=token.split(':'),b=getBoss34(bid),s=getStage34(b,sid);if(!b||!s)return;
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Удар по боссу</div><h2>${esc(s.name)}</h2></div><button class="close">×</button></div><form id="hitStageForm34"><label>Сколько сделано сейчас<input name="delta" type="number" min="0.01" step="0.01" required autofocus></label><label>Дата<input name="date" type="date" value="${selectedDate||localDate34()}"></label><label>Заметка<input name="note" placeholder="например: партия 3, тома 41–57"></label><small>Было: ${Number(s.done||0).toLocaleString('ru-RU')} ${esc(s.unit||'')}${s.total!==null?` · всего ${Number(s.total).toLocaleString('ru-RU')}`:''}</small><button class="primary">Добавить удар</button></form>`);
    document.querySelector('#hitStageForm34').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),requested=Math.max(0,Number(f.get('delta'))||0),before=Number(s.done||0),next=s.total===null?before+requested:Math.min(Number(s.total),before+requested),actual=Math.max(0,next-before);if(!actual)return;s.done=next;state.bossHitLog.push({id:uid(),bossId:bid,stageId:sid,stageName:s.name||'',unit:s.unit||'',amount:actual,date:String(f.get('date')||localDate34()),note:String(f.get('note')||'').trim(),at:new Date().toISOString()});save();document.querySelector('#modal').close();render()};
  }

  function deleteHit34(id){
    const h=(state.bossHitLog||[]).find(x=>x.id===id);if(!h)return;
    if(!confirm(`Удалить удар +${Number(h.amount||0).toLocaleString('ru-RU')}? Прогресс этапа откатится.`))return;
    const b=getBoss34(h.bossId),s=getStage34(b,h.stageId);if(s)s.done=Math.max(0,Number(s.done||0)-Number(h.amount||0));
    state.bossHitLog=state.bossHitLog.filter(x=>x.id!==id);save();render();
  }

  const bindBefore34=bind;
  bind=function(){
    bindBefore34();
    document.querySelectorAll('[data-hit32]').forEach(x=>x.onclick=()=>addHit34(x.dataset.hit32));
    decorate34();
  };

  render();
})();

;

/* Источник: gameplay-v35.js */
// RPG Life v35 — one currency renderer everywhere
(function(){
  const gold35=()=>'<img class="currency-img35 currency-gold35" src="assets/currency-gold.png" alt="золото">';
  const diamond35=()=>'<img class="currency-img35 currency-diamond35" src="assets/currency-diamond.png" alt="алмазы">';

  function patchCurrency35(html){
    return String(html||'')
      .replace(/🪙/g,gold35())
      .replace(/💎/g,diamond35())
      .replace(/<span class="currency-symbol32 gold32"[^>]*>[\s\S]*?<\/span>/g,gold35())
      .replace(/<span class="currency-symbol32 diamond32"[^>]*>[\s\S]*?<\/span>/g,diamond35())
      .replace(/<span class="currency-icon coin-icon"[^>]*>[\s\S]*?<\/span>/g,gold35())
      .replace(/<span class="currency-icon diamond-icon"[^>]*>[\s\S]*?<\/span>/g,diamond35())
      .replace(/([+-]?\d[\d\s]*)\s*G(?=(?:<|\s|$))/g,`${gold35()} <span>$1</span>`)
      .replace(/([+-]?\d[\d\s]*)\s*D(?=(?:<|\s|$))/g,`${diamond35()} <span>$1</span>`);
  }

  if(typeof todayView==='function'){
    const before=todayView;
    todayView=function(){return patchCurrency35(before())};
  }
  if(typeof battlesView==='function'){
    const before=battlesView;
    battlesView=function(){return patchCurrency35(before())};
  }
  if(typeof rewardsView==='function'){
    const before=rewardsView;
    rewardsView=function(){return patchCurrency35(before())};
  }
  if(typeof buffsView==='function'){
    const before=buffsView;
    buffsView=function(){return patchCurrency35(before())};
  }
  render();
})();

;
