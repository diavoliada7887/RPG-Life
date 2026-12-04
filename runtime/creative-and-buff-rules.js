// Секции сохранены в исходном порядке выполнения. См. ARCHITECTURE.md.

/* Источник: gameplay-v24.js */
// RPG Life v24 — creativity uses the same Practice engine as the rest of life
(function(){
  state.practices=state.practices||[];
  state.creativeLines=state.creativeLines||[];

  const lineById24=id=>state.creativeLines.find(x=>x.id===id);
  const creativePractices24=lineId=>(state.practices||[]).filter(p=>p.creativeLineId===lineId);
  const allCreativePractices24=()=>(state.practices||[]).filter(p=>p.creativeLineId);

  // Seed a small, deliberately low-pressure starting set. These are floors, not obligations.
  const seeds24=[
    {id:'creative-sentir-morning',creativeLineId:'sentir',name:'Утреннее письмо',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Слов','Минут'],variants:[],resourceEffects:{inspiration:3},resourceEffectDays:1},
    {id:'creative-sentir-world',creativeLineId:'sentir',name:'Разработка Сентира',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Обдумывание',kcal:0},{name:'Миростроение',kcal:0},{name:'Структура',kcal:0},{name:'Сцена',kcal:0},{name:'Исследование',kcal:0}],resourceEffects:{inspiration:3},resourceEffectDays:1},
    {id:'creative-sentir-material',creativeLineId:'sentir',name:'Сбор материала',branches:{creative:15},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Чтение',kcal:0},{name:'Исследование',kcal:0},{name:'Референсы',kcal:0},{name:'Заметки',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1},
    {id:'creative-music-practice',creativeLineId:'music',name:'Музыкальная практика',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Вокал',kcal:0},{name:'Гитара',kcal:0},{name:'Слух',kcal:0},{name:'Техника',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1},
    {id:'creative-music-making',creativeLineId:'music',name:'Создание музыки',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Текст',kcal:0},{name:'Мелодия',kcal:0},{name:'Аранжировка',kcal:0},{name:'Запись',kcal:0}],resourceEffects:{inspiration:4},resourceEffectDays:1},
    {id:'creative-painting-practice',creativeLineId:'painting',name:'Живописная практика',branches:{creative:15},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Практика',kcal:0},{name:'Этюд',kcal:0},{name:'Картина',kcal:0},{name:'Исследование',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1},
    {id:'creative-calligraphy-practice',creativeLineId:'calligraphy',name:'Каллиграфическая практика',branches:{creative:15},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Практика',kcal:0},{name:'Композиция',kcal:0},{name:'Эксперимент',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1}
  ];
  seeds24.forEach(seed=>{
    if(!(state.practices||[]).some(p=>p.id===seed.id || (p.creativeLineId===seed.creativeLineId&&String(p.name||'').trim().toLowerCase()===seed.name.toLowerCase()))) state.practices.push(seed);
  });
  // Old creativePractices remain only as legacy data; the UI no longer creates or reads them as a separate system.
  save();

  function creativePracticeEditor24(lineId,id=null){
    const line=lineById24(lineId);if(!line)return;
    const p=id?state.practices.find(x=>x.id===id):null;
    const r=p?.rhythm||{type:'timesWeek',value:1};
    const variants=(p?.variants||[]).map(v=>v.name).join(', ');
    openModal(`<div class="modal-head"><div><div class="v2-kicker">${esc(line.title)}</div><h2>${p?'Изменить практику':'Новая практика'}</h2></div><button class="close">×</button></div><form id="creativePracticeForm24"><label>Название<input name="name" required value="${esc(p?.name||'')}"></label><label>Мягкий минимум<select name="rhythmType"><option value="timesWeek" ${r.type==='timesWeek'?'selected':''}>раз в неделю</option><option value="weeklyAmount" ${r.type==='weeklyAmount'?'selected':''}>объём за неделю</option><option value="daily" ${r.type==='daily'?'selected':''}>ежедневно</option><option value="soft" ${r.type==='soft'?'selected':''}>без минимума</option></select></label><div class="form-grid"><label>Минимум<input name="rhythmValue" type="number" min="1" value="${Math.max(1,Number(r.value||1))}"></label><label>Единица для объёма<input name="rhythmUnit" value="${esc(r.unit||'')}"></label></div><label>Варианты через запятую<input name="variants" value="${esc(variants)}" placeholder="Практика, исследование, набросок"></label><label>Метрики через запятую<input name="metrics" value="${esc((p?.metrics||['Минут']).join(', '))}" placeholder="Минут, Слов"></label><div class="form-grid"><label>Вдохновение<input name="inspiration" type="number" min="0" max="20" value="${Number(p?.resourceEffects?.inspiration||2)}"></label><label>Вес в Творчестве<input name="weight" type="number" min="1" max="100" value="${Number(p?.branches?.creative||15)}"></label></div><div class="modal-actions">${p?'<button type="button" class="danger-soft" id="deleteCreativePractice24">Удалить</button>':''}<button class="primary">Сохранить</button></div></form>`);
    const form=document.querySelector('#creativePracticeForm24');
    form.onsubmit=e=>{e.preventDefault();const f=new FormData(form),type=f.get('rhythmType')||'timesWeek';const rhythm=type==='soft'?{type:'soft'}:type==='daily'?{type:'daily'}:{type,value:Math.max(1,Number(f.get('rhythmValue'))||1),...(type==='weeklyAmount'?{unit:String(f.get('rhythmUnit')||'').trim()}: {})};const target=p||{id:uid()};Object.assign(target,{creativeLineId:lineId,name:String(f.get('name')||'').trim(),branches:{...(target.branches||{}),creative:Math.max(1,Number(f.get('weight'))||15)},rhythm,metrics:String(f.get('metrics')||'').split(',').map(x=>x.trim()).filter(Boolean),variants:String(f.get('variants')||'').split(',').map(x=>x.trim()).filter(Boolean).map(name=>({name,kcal:0})),resourceEffects:{...(target.resourceEffects||{}),inspiration:Math.max(0,Number(f.get('inspiration'))||0)},resourceEffectDays:1});if(!p)state.practices.push(target);save();document.querySelector('#modal').close();render()};
    document.querySelector('#deleteCreativePractice24')?.addEventListener('click',()=>{if(confirm('Удалить эту практику? Старые записи останутся в истории.')){state.practices=state.practices.filter(x=>x.id!==p.id);save();document.querySelector('#modal').close();render()}});
  }

  practiceMenus=function(){
    const normal=Object.entries(practiceBranches).map(([k,m])=>{const ps=branchPractices(k);return `<details class="activity-menu"><summary><span>${m.icon}</span><b>${m.name}</b><small>${ps.length} практик</small></summary><div class="activity-menu-body">${ps.map(p=>`<div class="activity-option"><button class="activity-log" data-practice="${p.id}"><b>${esc(p.name)}</b><small>${rhythmLabel(p.rhythm)}</small></button><button class="activity-edit" data-edit-practice="${p.id}">⚙</button></div>`).join('')||'<div class="empty-v2">Пока пусто.</div>'}<button class="add-inside" data-add-practice="${k}">＋ добавить практику</button></div></details>`}).join('');
    const creative=`<details class="activity-menu creative-menu creative-practices24"><summary><span>✒</span><b>Творчество</b><small>${allCreativePractices24().length} практик</small></summary><div class="activity-menu-body creative-lines24">${state.creativeLines.map(line=>{const ps=creativePractices24(line.id);return `<details class="creative-line24"><summary><b>${esc(line.title)}</b><small>${ps.length} практик</small><span>▾</span></summary><div>${ps.map(p=>`<div class="activity-option"><button class="activity-log" data-practice="${p.id}"><b>${esc(p.name)}</b><small>${rhythmLabel(p.rhythm)}</small></button><button class="activity-edit" data-edit-creative-practice24="${p.id}" data-line24="${line.id}">⚙</button></div>`).join('')||'<div class="empty-v2">Пока пусто.</div>'}<button class="add-inside" data-add-creative-practice24="${line.id}">＋ добавить практику</button></div></details>`}).join('')}<button class="add-inside" id="addCreativeLine">＋ добавить линию</button></div></details>`;
    return `<div class="activity-menus">${normal}${creative}</div>`;
  };

  rhythmCard=function(){
    const dates=weekDates(selectedDate);
    const rows=(state.practices||[]).filter(p=>p.rhythm?.type!=='soft').map(p=>{const logs=(state.practiceLogs||[]).filter(l=>dates.includes(l.date)&&l.practiceId===p.id);let value='';if(p.rhythm.type==='weeklyAmount'){const metric=p.metrics?.[0];const sum=logs.reduce((n,l)=>n+Number((metric&&l.metrics?.[metric])||l.amount||0),0);value=`${sum.toLocaleString('ru-RU')} / ${Number(p.rhythm.value).toLocaleString('ru-RU')} ${p.rhythm.unit||''}`}else if(p.rhythm.type==='timesWeek')value=`${new Set(logs.map(l=>l.date)).size} / ${p.rhythm.value}`;else if(p.rhythm.type==='daily')value=`${new Set(logs.map(l=>l.date)).size} / 7`;else{const last=[...(state.practiceLogs||[])].filter(l=>l.practiceId===p.id&&l.date<=selectedDate).sort((a,b)=>b.date.localeCompare(a.date))[0];value=last?`последний раз ${fmt(last.date)}`:'ещё не отмечено'}const line=p.creativeLineId?lineById24(p.creativeLineId):null;return `<div class="rhythm-row"><div><b>${line?`${esc(line.title)} · `:''}${esc(p.name)}</b><small>${rhythmLabel(p.rhythm)}</small></div><strong>${value}</strong></div>`}).join('');
    return rows||'<div class="empty-v2">Пока нет ритмов.</div>';
  };

  const oldTodayLog24=todayLog;
  todayLog=function(){
    // Generic practice logs already include new creative practices. Keep old creativeLogs visible for backwards compatibility.
    return oldTodayLog24();
  };

  branchesView=function(){
    return `<div class="v2-wrap"><div class="v2-kicker">Ветки жизни</div><h1 class="v2-title">Настройки мира персонажа</h1><div class="branch-list">${Object.entries(branchMeta).map(([k,m])=>{
      if(k==='work')return `<article class="branch-tile"><h3>${m.icon} ${m.name}</h3><div class="project-tags">${state.projects.map(p=>`<span>${esc(p.title)}</span>`).join('')}</div></article>`;
      if(k==='creative')return `<article class="branch-tile creative-branch24"><header><div><h3>${m.icon} ${m.name}</h3><small>Линии → обычные практики</small></div><button class="soft" id="addCreativeLine2">＋ линия</button></header><div class="creative-settings24">${state.creativeLines.map(line=>{const ps=creativePractices24(line.id);return `<section><div class="creative-settings-head24"><button class="practice-tag editable" data-edit-line="${line.id}">${esc(line.title)}</button><button class="soft" data-add-creative-practice24="${line.id}">＋ практика</button></div><div class="practice-tags">${ps.map(p=>`<button class="practice-tag editable" data-edit-creative-practice24="${p.id}" data-line24="${line.id}">${esc(p.name)} · ${rhythmLabel(p.rhythm)}</button>`).join('')||'<span class="practice-tag">пока пусто</span>'}</div></section>`}).join('')}</div></article>`;
      return `<article class="branch-tile"><header><div><h3>${m.icon} ${m.name}</h3></div><button class="soft" data-add-practice="${k}">＋</button></header><div class="practice-tags">${branchPractices(k).map(p=>`<button class="practice-tag editable" data-edit-practice="${p.id}">${esc(p.name)} · ${p.branches[k]} · ${rhythmLabel(p.rhythm)}</button>`).join('')||'<span class="practice-tag">пока пусто</span>'}</div></article>`;
    }).join('')}</div></div>`;
  };

  const bind24=bind;
  bind=function(){
    bind24();
    document.querySelectorAll('[data-add-creative-practice24]').forEach(x=>x.onclick=()=>creativePracticeEditor24(x.dataset.addCreativePractice24));
    document.querySelectorAll('[data-edit-creative-practice24]').forEach(x=>x.onclick=()=>creativePracticeEditor24(x.dataset.line24,x.dataset.editCreativePractice24));
  };

  render();
})();
;

/* Источник: gameplay-v25.js */
// RPG Life v25 — make creative practice defaults survive cloud state hydration
(function(){
  const defaults25=[
    {id:'creative-sentir-morning',creativeLineId:'sentir',name:'Утреннее письмо',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Слов','Минут'],variants:[],resourceEffects:{inspiration:3},resourceEffectDays:1},
    {id:'creative-sentir-world',creativeLineId:'sentir',name:'Разработка Сентира',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Обдумывание',kcal:0},{name:'Миростроение',kcal:0},{name:'Структура',kcal:0},{name:'Сцена',kcal:0},{name:'Исследование',kcal:0}],resourceEffects:{inspiration:3},resourceEffectDays:1},
    {id:'creative-sentir-material',creativeLineId:'sentir',name:'Сбор материала',branches:{creative:15},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Чтение',kcal:0},{name:'Исследование',kcal:0},{name:'Референсы',kcal:0},{name:'Заметки',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1},
    {id:'creative-music-practice',creativeLineId:'music',name:'Музыкальная практика',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Вокал',kcal:0},{name:'Гитара',kcal:0},{name:'Слух',kcal:0},{name:'Техника',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1},
    {id:'creative-music-making',creativeLineId:'music',name:'Создание музыки',branches:{creative:20},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Текст',kcal:0},{name:'Мелодия',kcal:0},{name:'Аранжировка',kcal:0},{name:'Запись',kcal:0}],resourceEffects:{inspiration:4},resourceEffectDays:1},
    {id:'creative-painting-practice',creativeLineId:'painting',name:'Живописная практика',branches:{creative:15},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Практика',kcal:0},{name:'Этюд',kcal:0},{name:'Картина',kcal:0},{name:'Исследование',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1},
    {id:'creative-calligraphy-practice',creativeLineId:'calligraphy',name:'Каллиграфическая практика',branches:{creative:15},rhythm:{type:'timesWeek',value:1},metrics:['Минут'],variants:[{name:'Практика',kcal:0},{name:'Композиция',kcal:0},{name:'Эксперимент',kcal:0}],resourceEffects:{inspiration:2},resourceEffectDays:1}
  ];
  function ensure25(){
    state.practices=state.practices||[];
    let changed=false;
    defaults25.forEach(seed=>{if(!state.practices.some(p=>p.id===seed.id||(p.creativeLineId===seed.creativeLineId&&String(p.name||'').trim().toLowerCase()===seed.name.toLowerCase()))){state.practices.push(JSON.parse(JSON.stringify(seed)));changed=true}});
    return changed;
  }
  const previousRender25=render;
  render=function(){if(ensure25())save();return previousRender25()};
  if(ensure25())save();
  render();
})();
;

/* Источник: gameplay-v27.js */
// RPG Life v27 — buff timing, rolling Slim buff, currency milestones, calmer home flow
(function(){
  const DAY=86400000;
  const localDate27=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const parse27=d=>new Date(d+'T12:00:00');
  const iso27=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const shift27=(date,n)=>{const d=parse27(date);d.setDate(d.getDate()+n);return iso27(d)};
  const age27=(date,start)=>Math.floor((parse27(date)-parse27(start))/DAY);
  const resources27={inspiration:{name:'Вдохновение',icon:'✦'},calm:{name:'Спокойствие',icon:'☾'},energy:{name:'Энергия',icon:'⚡'},recognition:{name:'Узнавание',icon:'◈'}};

  state.buffDefinitions=state.buffDefinitions||[];
  state.currencyLedger=state.currencyLedger||[];
  state.currencyMilestones=state.currencyMilestones||{};

  function ensureRules27(){
    let changed=false;
    const clean=state.buffDefinitions.find(b=>b.id==='buff-clean-start'||String(b.title||'').trim().toLowerCase()==='чистый старт');
    if(clean&&Number(clean.startOffsetDays)!==1){clean.startOffsetDays=1;changed=true}
    const pretty=state.buffDefinitions.find(b=>b.id==='buff-pretty'||String(b.title||'').trim().toLowerCase()==='красотка');
    if(pretty&&pretty.startOffsetDays===undefined){pretty.startOffsetDays=0;changed=true}
    state.buffDefinitions.forEach(b=>{if(b.startOffsetDays===undefined){b.startOffsetDays=0;changed=true}});
    if(!state.buffDefinitions.some(b=>b.id==='buff-slim'||String(b.title||'').trim().toLowerCase()==='стройняшка')){
      state.buffDefinitions.push({id:'buff-slim',title:'Стройняшка',description:'За последние 7 дней накоплен дефицит не меньше 1200 ккал. Баф скользит вместе с окном недели и держится до четырёх дней после последнего подходящего окна.',mode:'auto',customRule:'slimWeek',practiceIds:[],windowDays:7,startOffsetDays:0,durationDays:4,resourceEffects:{},rewardGold:0,rewardDiamonds:0,imageData:''});changed=true;
    }
    return changed;
  }

  function rollingDeficit27(date){
    let sum=0;
    for(let i=0;i<7;i++){
      const d=shift27(date,-i),delta=typeof dayBankDelta==='function'?dayBankDelta(d):null;
      if(delta!==null&&Number.isFinite(Number(delta)))sum+=Number(delta);
    }
    return Math.round(sum);
  }
  function slimAnchor27(date){
    for(let back=0;back<4;back++){
      const d=shift27(date,-back);
      if(rollingDeficit27(d)>=1200)return d;
    }
    return null;
  }

  function latest27(pid,date,days){return [...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=date&&age27(date,l.date)>=0&&age27(date,l.date)<days).sort((a,b)=>b.date.localeCompare(a.date))[0]||null}
  function buffActive27(b,date){
    if(b.customRule==='slimWeek')return !!slimAnchor27(date);
    const offset=Math.max(0,Number(b.startOffsetDays||0)),triggerDate=shift27(date,-offset);
    if(b.customRule==='mealPrepStock'){
      const pid=(b.practiceIds||[])[0]||'meal-prep',log=[...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=triggerDate).sort((a,z)=>z.date.localeCompare(a.date))[0];if(!log)return false;
      const days=Math.max(0,Number(log.metrics?.['Дней запаса']||0)),age=age27(triggerDate,log.date);return days>0&&age>=0&&age<days;
    }
    if(b.customRule==='clothesWeek'){
      const pid=(b.practiceIds||[])[0]||'clothes-week',log=[...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=triggerDate&&age27(triggerDate,l.date)>=0&&age27(triggerDate,l.date)<7).sort((a,z)=>z.date.localeCompare(a.date))[0];if(!log)return false;
      const opts=new Set(log.options||[]);return ['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x));
    }
    if(b.mode==='manual'){
      const s=[...(state.states||[])].reverse().find(x=>x.type==='buff'&&(x.buffId===b.id||String(x.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()));if(!s)return false;
      const started=s.date||localDate27();return age27(date,started)>=offset;
    }
    const ids=b.practiceIds||[];if(!ids.length)return false;
    const days=Math.max(1,Number(b.windowDays||1)),hit=id=>!!latest27(id,triggerDate,days);
    return b.mode==='any'?ids.some(hit):ids.every(hit);
  }
  function effect27(b){const bits=[];Object.entries(resources27).forEach(([k,m])=>{const n=Number(b.resourceEffects?.[k]||0);if(n)bits.push(`${m.icon} ${m.name} ${n>0?'+':''}${n}`)});if(Number(b.rewardGold||0))bits.push(`+${Number(b.rewardGold)} G`);if(Number(b.rewardDiamonds||0))bits.push(`+${Number(b.rewardDiamonds)} D`);return bits.join(' · ')}
  function thumb27(b){return `<span class="active-buff-thumb27">${b.imageData?`<img src="${b.imageData}" alt="">`:'✦'}</span>`}

  function ledgerPush27(key,title,gold,diamonds,date=localDate27()){
    if(state.currencyLedger.some(x=>x.ledgerKey===key))return false;
    state.wallet=state.wallet||{gold:0,diamonds:0};
    state.wallet.gold=Number(state.wallet.gold||0)+Number(gold||0);state.wallet.diamonds=Number(state.wallet.diamonds||0)+Number(diamonds||0);
    state.currencyLedger.push({id:uid(),ledgerKey:key,date,at:new Date().toISOString(),kind:'deficit',sourceId:'calbank',title,gold:Number(gold||0),diamonds:Number(diamonds||0)});return true;
  }
  function settleDeficitMilestones27(){
    if(typeof bankBurned!=='function')return false;
    const total=Math.max(0,Math.floor(bankBurned())),goldLevel=Math.floor(total/1000),diamondLevel=Math.floor(total/7000);let changed=false;
    let g=Math.max(0,Number(state.currencyMilestones.deficitGold1000||0));
    while(g<goldLevel){g++;changed=ledgerPush27(`deficit-gold:${g}`,`Дефицит · ${g*1000} ккал`,50,0)||changed}state.currencyMilestones.deficitGold1000=Math.max(g,goldLevel);
    let d=Math.max(0,Number(state.currencyMilestones.deficitDiamond7000||0));
    while(d<diamondLevel){d++;changed=ledgerPush27(`deficit-diamond:${d}`,`Дефицит · ${d*7000} ккал`,0,1)||changed}state.currencyMilestones.deficitDiamond7000=Math.max(d,diamondLevel);
    return changed;
  }

  function historyWeek27(){
    const cutoff=shift27(localDate27(),-6),rows=[...(state.currencyLedger||[])].filter(x=>(x.date||'')>=cutoff&&(x.date||'')<=localDate27()).sort((a,b)=>String(b.at||b.date||'').localeCompare(String(a.at||a.date||'')));
    return `<details class="currency-history26 currency-history27"><summary><span>🪙 История начислений · 7 дней</span><small>${rows.length?`${rows.length} записей`:'пока пусто'}</small><i>▾</i></summary><div class="currency-ledger26">${rows.map(x=>`<div class="currency-ledger-row26"><span><b>${esc(x.title||'Начисление')}</b><small>${x.date?fmt(x.date):''}</small></span><span>${Number(x.gold||0)?`<strong class="ledger-gold26">+${Number(x.gold)} G</strong>`:''}${Number(x.diamonds||0)?` <strong class="ledger-diamond26">+${Number(x.diamonds)} D</strong>`:''}</span></div>`).join('')||'<div class="v2-sub">За последнюю неделю начислений не было.</div>'}</div></details>`;
  }
  function ledgerForDay27(date){
    const rows=[...(state.currencyLedger||[])].filter(x=>x.date===date).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));if(!rows.length)return'';
    return `<div class="calendar-ledger27"><small>Начисления</small>${rows.map(x=>`<div><span>🪙 ${esc(x.title||'Начисление')}</span><b>${Number(x.gold||0)?`+${Number(x.gold)} G`:''}${Number(x.diamonds||0)?`${Number(x.gold||0)?' · ':''}+${Number(x.diamonds)} D`:''}</b></div>`).join('')}</div>`;
  }

  function states27(){return `<article class="v2-card v2-span-12 states-top"><div class="v2-row"><div><div class="v2-kicker">Состояния</div><h3 class="v2-title">Состояние персонажа</h3></div><button class="ghost" id="addState">＋ состояние</button></div><div class="state-stack state-stack-top">${(state.states||[]).map(s=>`<div class="state-chip ${s.type}"><b>${s.type==='buff'?'✦':'⚠'} ${esc(s.title)}</b><small>${esc(s.note||'')}</small></div>`).join('')||'<div class="empty-v2">Сейчас ничего дополнительного.</div>'}</div></article>`}
  function activeBuffs27(date){
    const active=(state.buffDefinitions||[]).filter(b=>buffActive27(b,date));
    return `<article class="v2-card v2-span-12 active-buffs27"><div class="v2-row"><div><div class="v2-kicker">Действующие бафы</div><h3 class="v2-title">Что сейчас помогает</h3></div><button class="icon-button23" data-go="buffs">✦</button></div><div class="active-buffs-grid27">${active.map(b=>`<button data-go="buffs">${thumb27(b)}<span><b>${esc(b.title)}</b><small>${b.customRule==='slimWeek'?`7 дней: ${rollingDeficit27(date).toLocaleString('ru-RU')} ккал${slimAnchor27(date)!==date?' · держится хвост бафа':''}`:esc(effect27(b)||((Number(b.startOffsetDays)||0)?'действует со следующего дня':'действует сегодня'))}</small></span></button>`).join('')||'<div class="v2-sub">Сейчас ни один баф не активен.</div>'}</div></article>`;
  }
  function work27(){const bosses=(state.bosses||[]).filter(b=>!b.victoryConfirmed);return `<article class="v2-card v2-span-12 work-card23"><div class="v2-row"><div><div class="v2-kicker">Работа</div><h3 class="v2-title">Проекты и боссы</h3></div><button class="icon-button23" data-go="battles">⚔</button></div><div class="work-boss-strip23">${bosses.length?bosses.map(b=>`<button data-go="battles">${b.imageData?`<img src="${b.imageData}" alt="">`:'<span class="work-boss-empty23">⚔</span>'}<b>${esc(b.title)}</b></button>`).join(''):'<span class="v2-sub">Сейчас активных битв нет.</span>'}</div></article>`}

  // Home: money/history -> calendar -> states -> active buffs -> practices -> work -> rhythm + calorie bank.
  todayView=function(){return `<div class="v2-wrap"><section class="v2-grid">
    <article class="v2-card v2-span-12 money-head27"><div class="v2-row"><div><div class="v2-kicker">Ресурсы персонажа</div><h1 class="v2-title">Сегодня</h1></div><div class="currency-bar"><div class="currency-pill gold"><span class="currency-icon coin-icon">G</span><b>${Number(state.wallet?.gold||0)}</b></div><div class="currency-pill diamond"><span class="currency-icon diamond-icon">D</span><b>${Number(state.wallet?.diamonds||0)}</b></div></div></div>${historyWeek27()}</article>
    <article class="v2-card v2-span-12 calendar-head27"><div class="v2-kicker">Календарь</div><h3 class="v2-title">${fmt(selectedDate)}</h3>${dayStrip()}</article>
    ${states27()}${activeBuffs27(selectedDate)}
    <article class="v2-card v2-span-8 quick-card23"><h2 class="v2-title">Быстрая фиксация</h2>${practiceMenus()}</article>
    <article class="v2-card v2-span-4"><div class="v2-kicker">Зафиксировано</div><h3 class="v2-title">Этот день</h3><div class="today-log">${todayLog()}</div>${ledgerForDay27(selectedDate)}</article>
    ${work27()}
    <article class="v2-card v2-span-7 rhythm-card23"><details><summary><div><div class="v2-kicker">Ритм</div><h3 class="v2-title">Неделя вокруг выбранного дня</h3></div><span>▾</span></summary><div class="rhythm-body23">${rhythmCard()}</div></details></article>
    <article class="v2-card v2-span-5">${bankCard()}</article>
  </section></div>`};

  // Add currency events to the selected calendar day.
  const yearBefore27=yearView;
  yearView=function(){let html=yearBefore27();const ledger=ledgerForDay27(selectedDate);if(!ledger)return html;const needle='<div class="today-log">'+todayLog()+'</div>';return html.includes(needle)?html.replace(needle,needle+ledger):html};

  // Extend the existing buff editor without forking it again.
  let editor27={id:null,before:new Set()};
  function decorateEditor27(id){
    const form=document.querySelector('#buffForm23');if(!form||form.querySelector('#buffTiming27'))return;
    editor27={id:id||null,before:new Set((state.buffDefinitions||[]).map(b=>b.id))};
    const b=id?state.buffDefinitions.find(x=>x.id===id):null,offset=Math.max(0,Number(b?.startOffsetDays||0));
    const target=form.querySelector('input[name="windowDays"]')?.closest('label');if(!target)return;
    const label=document.createElement('label');label.id='buffTiming27';label.innerHTML=`Когда начинает действовать<select name="startOffsetDays"><option value="0" ${offset===0?'selected':''}>В этот же день</option><option value="1" ${offset===1?'selected':''}>Со следующего дня</option></select><small>Например: «Красотка» — сегодня, «Чистый старт» — завтра.</small>`;target.before(label);
    form.addEventListener('submit',()=>{
      const value=Math.max(0,Math.min(1,Number(new FormData(form).get('startOffsetDays'))||0));
      if(editor27.id){const x=state.buffDefinitions.find(z=>z.id===editor27.id);if(x)x.startOffsetDays=value}
      setTimeout(()=>{if(!editor27.id){const x=[...(state.buffDefinitions||[])].reverse().find(z=>!editor27.before.has(z.id));if(x)x.startOffsetDays=value}save();},0);
    },true);
  }
  document.addEventListener('click',e=>{
    const edit=e.target.closest('[data-edit-buff23]');if(edit)setTimeout(()=>decorateEditor27(edit.dataset.editBuff23),0);
    if(e.target.closest('#addBuff23'))setTimeout(()=>decorateEditor27(null),0);
  });

  function decorateBuffPage27(){
    document.querySelectorAll('[data-edit-buff23]').forEach(btn=>{const b=state.buffDefinitions.find(x=>x.id===btn.dataset.editBuff23);if(!b)return;const card=btn.closest('.buff-card23'),p=card?.querySelector('.buff-rule-details23 p');if(p&&!p.dataset.timing27){p.dataset.timing27='1';p.textContent+=Number(b.startOffsetDays||0)===1?' · начинает действовать на следующий день':' · действует с этого дня'}});
  }

  const renderBefore27=render;
  render=function(){let changed=ensureRules27();changed=settleDeficitMilestones27()||changed;if(changed)save();const out=renderBefore27();decorateBuffPage27();return out};

  if(ensureRules27()|settleDeficitMilestones27())save();
  render();
})();
;

/* Источник: gameplay-v28.js */
// RPG Life v28 — rewards follow the same-day / next-day buff timing rule
(function(){
  const DAY=86400000;
  const localDate28=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const parse28=d=>new Date(d+'T12:00:00');
  const iso28=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const shift28=(date,n)=>{const d=parse28(date);d.setDate(d.getDate()+n);return iso28(d)};
  const age28=(date,start)=>Math.floor((parse28(date)-parse28(start))/DAY);

  state.wallet=state.wallet||{gold:0,diamonds:0};
  state.buffClaims=state.buffClaims||[];
  state.currencyLedger=state.currencyLedger||[];

  function backfill28(){let changed=false;(state.buffClaims||[]).forEach(c=>{const gold=Math.max(0,Number(c.gold||0)),diamonds=Math.max(0,Number(c.diamonds||0));if(!gold&&!diamonds)return;const key=`legacy-claim:${c.id||c.key}`;if(state.currencyLedger.some(x=>x.ledgerKey===key||x.ledgerKey===`claim:${c.id}`))return;const b=(state.buffDefinitions||[]).find(x=>x.id===c.buffId);state.currencyLedger.push({id:uid(),ledgerKey:key,date:c.date||localDate28(),at:c.at||`${c.date||localDate28()}T12:00:00`,kind:'buff',sourceId:c.buffId||'',title:`Баф · ${b?.title||'награда'}`,gold,diamonds,backfilled:true});changed=true});return changed}
  function latest28(pid,date,days){return [...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=date&&age28(date,l.date)>=0&&age28(date,l.date)<days).sort((a,b)=>b.date.localeCompare(a.date))[0]||null}
  function activation28(b,date){
    if(b.customRule==='slimWeek')return null;
    const offset=Math.max(0,Number(b.startOffsetDays||0)),triggerDate=shift28(date,-offset);
    if(b.customRule==='mealPrepStock'){
      const pid=(b.practiceIds||[])[0]||'meal-prep',log=[...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=triggerDate).sort((a,z)=>z.date.localeCompare(a.date))[0];if(!log)return null;const days=Math.max(0,Number(log.metrics?.['Дней запаса']||0)),age=age28(triggerDate,log.date);if(!(days>0&&age>=0&&age<days))return null;return {signature:`mealPrepStock:${log.id||log.date}`,date};
    }
    if(b.customRule==='clothesWeek'){
      const pid=(b.practiceIds||[])[0]||'clothes-week',log=[...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=triggerDate&&age28(triggerDate,l.date)>=0&&age28(triggerDate,l.date)<7).sort((a,z)=>z.date.localeCompare(a.date))[0];if(!log)return null;const opts=new Set(log.options||[]);if(!['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x)))return null;return {signature:`clothesWeek:${log.id||log.date}`,date};
    }
    if(b.mode==='manual'){
      const s=[...(state.states||[])].reverse().find(x=>x.type==='buff'&&(x.buffId===b.id||String(x.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()));if(!s)return null;const started=s.date||date;if(age28(date,started)<offset)return null;return {signature:`manual:${s.id||b.id}`,date};
    }
    const ids=b.practiceIds||[];if(!ids.length)return null;const days=Math.max(1,Number(b.windowDays||1));
    if(b.mode==='any'){const hits=ids.map(id=>latest28(id,triggerDate,days)).filter(Boolean).sort((a,z)=>z.date.localeCompare(a.date));const log=hits[0];return log?{signature:`any:${log.id||`${log.practiceId}:${log.date}`}`,date}:null}
    const hits=ids.map(id=>latest28(id,triggerDate,days));if(hits.some(x=>!x))return null;return {signature:`all:${hits.map(x=>x.id||`${x.practiceId}:${x.date}`).sort().join('|')}`,date};
  }
  function award28(b,a){const gold=Math.max(0,Math.round(Number(b.rewardGold||0))),diamonds=Math.max(0,Math.round(Number(b.rewardDiamonds||0)));if(!gold&&!diamonds)return false;const key=`reward:${b.id}:${a.signature}`;if(state.buffClaims.some(x=>x.key===key||x.rewardKey===key))return false;state.wallet.gold=Number(state.wallet.gold||0)+gold;state.wallet.diamonds=Number(state.wallet.diamonds||0)+diamonds;const at=new Date().toISOString(),claim={id:uid(),key,rewardKey:key,buffId:b.id,date:a.date||localDate28(),at,gold,diamonds,signature:a.signature};state.buffClaims.push(claim);state.currencyLedger.push({id:uid(),ledgerKey:`claim:${claim.id}`,date:claim.date,at,kind:'buff',sourceId:b.id,title:`Баф · ${b.title}`,gold,diamonds});return true}
  function settle28(){const date=localDate28();let changed=backfill28();(state.buffDefinitions||[]).forEach(b=>{const a=activation28(b,date);if(a&&award28(b,a))changed=true});return changed}
  const renderBefore28=render;
  render=function(){if(settle28())save();return renderBefore28()};
  if(settle28())save();
  render();
})();
;

/* Источник: gameplay-v29.js */
// RPG Life v29 — writer buff tiers + move character states to the bottom
(function(){
  const DAY=86400000;
  const localDate29=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const parse29=d=>new Date(d+'T12:00:00');
  const iso29=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const shift29=(date,n)=>{const d=parse29(date);d.setDate(d.getDate()+n);return iso29(d)};

  state.buffDefinitions=state.buffDefinitions||[];
  state.states=state.states||[];

  const writerSeed29={id:'buff-writer',title:'Ты — писатель!',description:'Сентир был живой работой как минимум в пяти разных днях за последние семь дней. Любая работа над линией считается.',mode:'manual',practiceIds:[],windowDays:7,startOffsetDays:0,resourceEffects:{},rewardGold:0,rewardDiamonds:0,imageData:''};
  const writerStrongSeed29={id:'buff-writer-strong',title:'Голос набрал силу',description:'Писательская неделя усилена объёмом: работа над Сентиром шла минимум пять дней, а за последние семь дней написано не меньше 5000 слов.',mode:'manual',practiceIds:[],windowDays:7,startOffsetDays:0,resourceEffects:{},rewardGold:0,rewardDiamonds:0,imageData:''};

  function ensureWriterBuffs29(){
    let changed=false;
    [writerSeed29,writerStrongSeed29].forEach(seed=>{
      if(!state.buffDefinitions.some(b=>b.id===seed.id)){
        state.buffDefinitions.push(JSON.parse(JSON.stringify(seed)));changed=true;
      }
    });
    return changed;
  }

  function sentirStats29(date=localDate29()){
    const from=shift29(date,-6),days=new Set();let words=0;
    const sentirPracticeIds=new Set((state.practices||[]).filter(p=>p.creativeLineId==='sentir').map(p=>p.id));
    (state.practiceLogs||[]).forEach(l=>{
      if(!sentirPracticeIds.has(l.practiceId)||l.date<from||l.date>date)return;
      days.add(l.date);
      Object.entries(l.metrics||{}).forEach(([k,v])=>{if(String(k).toLowerCase().includes('слов'))words+=Math.max(0,Number(v)||0)});
    });
    (state.creativeLogs||[]).forEach(l=>{
      if(l.lineId!=='sentir'||l.date<from||l.date>date)return;
      days.add(l.date);
      if(String(l.unit||'').toLowerCase().includes('слов'))words+=Math.max(0,Number(l.amount)||0);
    });
    return {days:days.size,words:Math.round(words)};
  }

  function syncWriterState29(){
    const stats=sentirStats29(),strong=stats.days>=5&&stats.words>=5000,basic=stats.days>=5;
    const before=JSON.stringify((state.states||[]).filter(s=>s.buffId==='buff-writer'||s.buffId==='buff-writer-strong'));
    state.states=(state.states||[]).filter(s=>s.buffId!=='buff-writer'&&s.buffId!=='buff-writer-strong');
    if(strong){
      state.states.push({id:'auto-buff-writer-strong',type:'buff',buffId:'buff-writer-strong',title:'Голос набрал силу',note:`${stats.days} дней работы над Сентиром · ${stats.words.toLocaleString('ru-RU')} слов за 7 дней`,date:localDate29(),auto:true});
    }else if(basic){
      state.states.push({id:'auto-buff-writer',type:'buff',buffId:'buff-writer',title:'Ты — писатель!',note:`${stats.days} дней работы над Сентиром за последние 7 дней`,date:localDate29(),auto:true});
    }
    const after=JSON.stringify((state.states||[]).filter(s=>s.buffId==='buff-writer'||s.buffId==='buff-writer-strong'));
    return before!==after;
  }

  function moveStatesBottom29(html){
    const re=/<article class="v2-card v2-span-12 states-top">[\s\S]*?<\/article>/;
    const m=html.match(re);if(!m)return html;
    const without=html.replace(re,'');
    return without.replace('</section></div>',`${m[0]}</section></div>`);
  }

  const todayBefore29=todayView;
  todayView=function(){return moveStatesBottom29(todayBefore29())};

  const renderBefore29=render;
  render=function(){
    let changed=ensureWriterBuffs29();
    if(syncWriterState29())changed=true;
    if(changed)save();
    return renderBefore29();
  };

  let changed=ensureWriterBuffs29();if(syncWriterState29())changed=true;if(changed)save();
  render();
})();
;
