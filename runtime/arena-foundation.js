// Секции сохранены в исходном порядке выполнения. См. ARCHITECTURE.md.

/* Источник: gameplay-v5.js */
// RPG Life v5 — bosses, automatic infrastructure buffs, usage-driven patch
(function(){
  const ensurePractice=(p)=>{ if(!state.practices.some(x=>x.id===p.id)) state.practices.push(p); };
  ensurePractice({id:'kitchen-morning',name:'Уборка кухни утром',branches:{infrastructure:20},rhythm:{type:'daily'},metrics:[],variants:[]});
  ensurePractice({id:'clothes-week',name:'Одежда на неделю',branches:{infrastructure:35},rhythm:{type:'timesWeek',value:1},metrics:[],variants:[{name:'Выстирана',kcal:0},{name:'Поглажена',kcal:0},{name:'Развешена',kcal:0}]});
  ensurePractice({id:'meal-prep',name:'Заготовка обедов',branches:{infrastructure:35},rhythm:{type:'soft'},metrics:['Дней запаса'],variants:[]});

  if(!state.bosses.some(b=>b.id==='newspaper-processing-program')){
    state.bosses.push({
      id:'newspaper-processing-program',
      title:'Программа по обработке газет',
      rank:'purple',
      status:'defeated_pending_fatality',
      deadline:null,
      targetDate:null,
      price:0,
      stages:[],
      final:[
        {id:'fatality',label:'Фаталити',done:false},
        {id:'polish',label:'Причесать оставшееся',done:false}
      ],
      reward:'',
      note:'Основная часть босса повержена. Остались финальные действия.'
    });
  }
  save();

  const parseDate=d=>new Date(d+'T12:00:00');
  const dayDiff=(a,b)=>Math.round((parseDate(a)-parseDate(b))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;
  const practiceById=id=>state.practices.find(p=>p.id===id);

  function autoBuffs(date){
    const buffs=[];
    const logs=(state.practiceLogs||[]).filter(l=>l.date<=date);
    if(logs.some(l=>l.date===date&&l.practiceId==='kitchen-morning')){
      buffs.push({title:'Чистый старт',note:'Кухня убрана утром — бытовое сопротивление снято.'});
    }
    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&dayDiff(date,l.date)>=0&&dayDiff(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){
      const opts=new Set(clothes.options||[]);
      if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x))) buffs.push({title:'Спокойная неделя',note:'Одежда на неделю полностью подготовлена.'});
    }
    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&dayDiff(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){
      const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0));
      const age=dayDiff(date,prep.date);
      if(days>0&&age<days) buffs.push({title:'Кладовая полна, милорд',note:`Обеды заготовлены ещё примерно на ${Math.max(1,days-age)} дн.`});
    }
    return buffs;
  }

  function statesTopV5(){
    const auto=autoBuffs(selectedDate);
    const manual=(state.states||[]).filter(s=>s.title!=='Чистая полоса');
    const all=[...auto.map(x=>({...x,type:'buff',auto:true})),...manual];
    return `<article class="v2-card v2-span-12 states-top"><div class="v2-row"><div><div class="v2-kicker">Состояние персонажа</div><h3 class="v2-title">Бафы и дебафы</h3></div><button class="ghost" id="addState">＋ состояние</button></div><div class="state-stack state-stack-top">${all.map(s=>`<div class="state-chip ${s.type||'buff'} ${s.auto?'auto-buff':''}"><b>${s.type==='debuff'?'⚠':'✦'} ${esc(s.title)}</b><small>${esc(s.note||'')}${s.auto?' · автоматически':''}</small></div>`).join('')||'<div class="empty-v2">Сейчас ничего активного.</div>'}</div></article>`;
  }

  function bossRankLabel(rank){return ({gray:'Серый',green:'Зелёный',blue:'Синий',purple:'Фиолетовый',gold:'Золотой',epic:'Фиолетовый'})[rank]||rank||'Без ранга'}
  function bossStatusLabel(b){
    if(b.status==='defeated_pending_fatality') return '☠ HP снято · ждёт фаталити';
    if(b.status==='defeated') return '🏆 побеждён';
    return b.deadline?`⚔ ${bossThreat(b)}`:'⚔ активен';
  }
  function stageText(s){
    if(s.kind==='unknown') return `<div class="unknown"><b>🌫 ${esc(s.name)}</b><div class="v2-sub">Объём пока неизвестен · сделано ${Number(s.done||0).toLocaleString('ru-RU')} ${esc(s.unit||'')}</div></div>`;
    const total=Number(s.total||0),done=Number(s.done||0);
    return `<div class="stage-line"><b>${esc(s.name)}</b><span>${done.toLocaleString('ru-RU')} / ${total.toLocaleString('ru-RU')} ${esc(s.unit||'')}</span></div><div class="bar"><i style="width:${pct(done,total)}%"></i></div>`;
  }
  bossHTML=function(b){
    const rank=b.rank==='epic'?'purple':b.rank;
    return `<article class="v2-card v2-span-12 boss-card ${rank||''}">
      <div class="boss-head"><div><div class="v2-kicker">${bossRankLabel(rank)} босс</div><h2 class="v2-title">${esc(b.title)}</h2>${b.note?`<div class="v2-sub">${esc(b.note)}</div>`:''}</div><div class="boss-actions"><span class="rank">${esc(bossRankLabel(rank))}</span><button class="soft" data-edit-boss="${b.id}">⚙</button></div></div>
      <div class="boss-meta">${b.deadline?`<span>☠ ${fmt(b.deadline)}</span>`:''}<span>${bossStatusLabel(b)}</span>${b.reward?`<span>🎁 ${esc(b.reward)}</span>`:''}</div>
      ${(b.stages||[]).map(s=>`<div class="stage">${stageText(s)}</div>`).join('')}
      ${(b.final||[]).length?`<div class="stage"><div class="v2-kicker">Фаталити</div><div class="final-list">${b.final.map(x=>`<label><input type="checkbox" data-final="${b.id}:${x.id}" ${x.done?'checked':''}> ${esc(x.label)}</label>`).join('')}</div></div>`:''}
    </article>`;
  };

  battlesView=function(){return `<div class="v2-wrap"><div class="v2-row battles-title-row"><div><div class="v2-kicker">Арена</div><h1 class="v2-title">Боссы</h1></div><button class="primary" id="addBoss">＋ Босс</button></div><div class="v2-grid">${state.bosses.map(b=>bossHTML(b)).join('')}</div></div>`};

  function bossForm(b={}){
    const stages=(b.stages||[]).map(s=>`${s.name}|${s.done??0}|${s.total??''}|${s.unit||''}${s.kind==='unknown'?'|unknown':''}`).join('\n');
    const finals=(b.final||[]).map(x=>x.label).join('; ');
    return `<div class="modal-head"><div><div class="v2-kicker">Босс</div><h2>${b.id?'Редактировать':'Добавить'}</h2></div><button class="close">×</button></div><form id="bossForm">
      <label>Название<input name="title" required value="${esc(b.title||'')}"></label>
      <div class="form-grid"><label>Ранг<select name="rank">${['gray','green','blue','purple','gold'].map(r=>`<option value="${r}" ${(b.rank==='epic'?'purple':b.rank)===r?'selected':''}>${bossRankLabel(r)}</option>`).join('')}</select></label><label>Статус<select name="status"><option value="active" ${!b.status||b.status==='active'?'selected':''}>Активен</option><option value="defeated_pending_fatality" ${b.status==='defeated_pending_fatality'?'selected':''}>HP снято, ждёт фаталити</option><option value="defeated" ${b.status==='defeated'?'selected':''}>Побеждён</option></select></label></div>
      <label>Дедлайн<input name="deadline" type="date" value="${b.deadline||''}"></label>
      <label>Награда<input name="reward" value="${esc(b.reward||'')}"></label>
      <label>Этапы <small>строка: название | сделано | всего | единица. Для неизвестного объёма добавь | unknown</small><textarea name="stages">${esc(stages)}</textarea></label>
      <label>Фаталити <small>задачи через ;</small><textarea name="finals">${esc(finals)}</textarea></label>
      <label>Заметка<textarea name="note">${esc(b.note||'')}</textarea></label>
      <div class="modal-actions"><button class="primary">Сохранить</button>${b.id?`<button type="button" class="danger-soft" id="deleteBoss">Удалить босса</button>`:''}</div>
    </form>`;
  }
  function editBoss(id=null){
    const b=id?state.bosses.find(x=>x.id===id):null;
    openModal(bossForm(b||{}));
    document.querySelector('#bossForm').onsubmit=e=>{
      e.preventDefault();const f=new FormData(e.currentTarget),old=b||{id:uid()};
      const stages=String(f.get('stages')||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(line=>{const [name,done,total,unit,kind]=line.split('|').map(x=>x.trim());return {id:uid(),name,done:Number(done)||0,total:kind==='unknown'||!total?null:Number(total),unit:unit||'',kind:kind==='unknown'?'unknown':'fixed'}});
      const final=String(f.get('finals')||'').split(';').map(x=>x.trim()).filter(Boolean).map((label,i)=>({id:b?.final?.[i]?.id||uid(),label,done:b?.final?.[i]?.label===label?!!b.final[i].done:false}));
      Object.assign(old,{title:f.get('title'),rank:f.get('rank'),status:f.get('status'),deadline:f.get('deadline')||null,reward:f.get('reward')||'',note:f.get('note')||'',stages,final,price:Number(old.price||0)});
      if(!b)state.bosses.push(old);save();document.querySelector('#modal').close();render();
    };
    document.querySelector('#deleteBoss')?.addEventListener('click',()=>{if(confirm('Удалить босса?')){state.bosses=state.bosses.filter(x=>x.id!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  todayView=function(){return `<div class="v2-wrap"><section class="v2-grid">
    <article class="v2-card v2-span-12"><div class="v2-row"><div><div class="v2-kicker">День персонажа</div><h1 class="v2-title">${fmt(selectedDate)}</h1></div><div class="currency-bar"><div class="currency-pill gold">🪙 <b>${state.wallet.gold}</b></div><div class="currency-pill diamond">💎 <b>${state.wallet.diamonds}</b></div></div></div>${dayStrip()}</article>
    ${statesTopV5()}
    <article class="v2-card v2-span-8"><div class="v2-kicker">Быстрая фиксация</div><h2 class="v2-title">Что произошло?</h2><div class="v2-sub">Область → практика или творческая линия → конкретное событие.</div>${practiceMenus()}</article>
    <article class="v2-card v2-span-4"><div class="v2-kicker">Зафиксировано</div><h3 class="v2-title">Этот день</h3><div class="today-log">${todayLog()}</div></article>
    <article class="v2-card v2-span-12">${workSummary()}</article>
    <article class="v2-card v2-span-7"><div class="v2-kicker">Ритм</div><h3 class="v2-title">Неделя вокруг выбранного дня</h3>${rhythmCard()}</article>
    <article class="v2-card v2-span-5">${bankCard()}</article>
    <article class="v2-card v2-span-7"><div class="v2-row"><div><div class="v2-kicker">Битвы</div><h3 class="v2-title">Активные противники</h3></div><button class="soft" data-go="battles">Арена →</button></div>${state.bosses.map(b=>`<div class="arch-note"><b>${esc(b.title)}</b> · ${bossStatusLabel(b)}</div>`).join('')}</article>
  </section></div>`};

  const oldBindV5=bind;
  bind=function(){
    oldBindV5();
    document.querySelector('#addBoss')?.addEventListener('click',()=>editBoss());
    document.querySelectorAll('[data-edit-boss]').forEach(b=>b.onclick=()=>editBoss(b.dataset.editBoss));
  };
  render();
})();
;

/* Источник: gameplay-v6.js */
// RPG Life v6 — resources, Recognition of Self branch, refined daily HUD
(function(){
  // Rename the branch without changing stored keys/data.
  if(branchMeta?.presence) branchMeta.presence.name='Узнавание себя';
  if(practiceBranches?.presence) practiceBranches.presence.name='Узнавание себя';

  state.resources=state.resources||{inspiration:50,calm:50,energy:50};
  save();

  const parseDate=d=>new Date(d+'T12:00:00');
  const dayDiff=(a,b)=>Math.round((parseDate(a)-parseDate(b))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;
  const clamp100=n=>Math.max(0,Math.min(100,Math.round(Number(n)||0)));

  function autoBuffsV6(date){
    const buffs=[];
    const logs=(state.practiceLogs||[]).filter(l=>l.date<=date);
    const todayLogs=logs.filter(l=>l.date===date);

    const morningIds=['train','hof','cold'];
    if(morningIds.every(id=>todayLogs.some(l=>l.practiceId===id))){
      buffs.push({id:'morning-boost',title:'Утренний разгон',note:'Тренировка, Хоф и холод собраны в утренний комплекс.',effects:{energy:20}});
    }

    if(todayLogs.some(l=>l.practiceId==='kitchen-morning')){
      buffs.push({id:'clean-start',title:'Чистый старт',note:'Утро не пришлось отдавать бытовому хвосту.',effects:{inspiration:15}});
    }

    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&dayDiff(date,l.date)>=0&&dayDiff(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){
      const opts=new Set(clothes.options||[]);
      if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x))){
        buffs.push({id:'calm-week',title:'Спокойная неделя',note:'Одежда на неделю полностью подготовлена.',effects:{calm:20}});
      }
    }

    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&dayDiff(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){
      const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0));
      const age=dayDiff(date,prep.date);
      if(days>0&&age<days){
        buffs.push({id:'full-pantry',title:'Кладовая полна, милорд',note:`Обеды заготовлены ещё примерно на ${Math.max(1,days-age)} дн.`,effects:{calm:15}});
      }
    }
    return buffs;
  }

  function resourceValues(date){
    const values={
      inspiration:clamp100(state.resources.inspiration),
      calm:clamp100(state.resources.calm),
      energy:clamp100(state.resources.energy)
    };
    autoBuffsV6(date).forEach(b=>Object.entries(b.effects||{}).forEach(([k,v])=>values[k]=clamp100(values[k]+Number(v||0))));
    return values;
  }

  const resourceMeta={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'}
  };

  function resourcesCard(date){
    const vals=resourceValues(date),buffs=autoBuffsV6(date);
    return `<article class="v2-card v2-span-12 resources-card">
      <div class="v2-row"><div><div class="v2-kicker">Ресурсы</div><h3 class="v2-title">Состояние сейчас</h3></div><button class="ghost" id="editResources">⚙ шкалы</button></div>
      <div class="resource-grid">${Object.entries(resourceMeta).map(([k,m])=>`<div class="resource-item"><div class="resource-line"><span>${m.icon} ${m.name}</span><b>${vals[k]}</b></div><div class="resource-bar"><i style="width:${vals[k]}%"></i></div></div>`).join('')}</div>
      ${buffs.length?`<div class="resource-buffs">${buffs.map(b=>`<span title="${esc(b.note)}">${esc(b.title)}</span>`).join('')}</div>`:''}
    </article>`;
  }

  function statesTopV6(){
    const auto=autoBuffsV6(selectedDate);
    const manual=(state.states||[]).filter(s=>s.title!=='Чистая полоса');
    const all=[...auto.map(x=>({...x,type:'buff',auto:true})),...manual];
    return `<article class="v2-card v2-span-12 states-top"><div class="v2-row"><div><div class="v2-kicker">Бафы и дебафы</div><h3 class="v2-title">Что сейчас действует</h3></div><button class="ghost" id="addState">＋ состояние</button></div><div class="state-stack state-stack-top">${all.map(s=>`<div class="state-chip ${s.type||'buff'} ${s.auto?'auto-buff':''}"><b>${s.type==='debuff'?'⚠':'✦'} ${esc(s.title)}</b><small>${esc(s.note||'')}${s.auto?' · автоматически':''}</small></div>`).join('')||'<div class="empty-v2">Сейчас ничего активного.</div>'}</div></article>`;
  }

  function editResources(){
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Базовое состояние</div><h2>Настроить шкалы</h2></div><button class="close">×</button></div><form id="resourcesForm">
      <div class="v2-sub">Это твоя базовая оценка. Активные бафы временно прибавляются сверху.</div>
      ${Object.entries(resourceMeta).map(([k,m])=>`<label>${m.icon} ${m.name}<input name="${k}" type="range" min="0" max="100" value="${clamp100(state.resources[k])}"><output id="out_${k}">${clamp100(state.resources[k])}</output></label>`).join('')}
      <button class="primary">Сохранить</button>
    </form>`);
    Object.keys(resourceMeta).forEach(k=>{const i=document.querySelector(`[name="${k}"]`),o=document.querySelector(`#out_${k}`);if(i&&o)i.oninput=()=>o.textContent=i.value});
    document.querySelector('#resourcesForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);Object.keys(resourceMeta).forEach(k=>state.resources[k]=clamp100(f.get(k)));save();document.querySelector('#modal').close();render()};
  }

  todayView=function(){return `<div class="v2-wrap"><section class="v2-grid">
    <article class="v2-card v2-span-12 day-head-card"><div class="v2-row"><div><div class="v2-kicker">День персонажа</div><h1 class="v2-title">${fmt(selectedDate)}</h1></div><div class="currency-bar"><div class="currency-pill gold">🪙 <b>${state.wallet.gold}</b></div><div class="currency-pill diamond">💎 <b>${state.wallet.diamonds}</b></div></div></div>${dayStrip()}</article>
    ${resourcesCard(selectedDate)}
    ${statesTopV6()}
    <article class="v2-card v2-span-8"><div class="v2-kicker">Быстрая фиксация</div><h2 class="v2-title">Что произошло?</h2><div class="v2-sub">Область → практика или творческая линия → конкретное событие.</div>${practiceMenus()}</article>
    <article class="v2-card v2-span-4"><div class="v2-kicker">Зафиксировано</div><h3 class="v2-title">Этот день</h3><div class="today-log">${todayLog()}</div></article>
    <article class="v2-card v2-span-12">${workSummary()}</article>
    <article class="v2-card v2-span-7"><div class="v2-kicker">Ритм</div><h3 class="v2-title">Неделя вокруг выбранного дня</h3>${rhythmCard()}</article>
    <article class="v2-card v2-span-5">${bankCard()}</article>
    <article class="v2-card v2-span-7"><div class="v2-row"><div><div class="v2-kicker">Битвы</div><h3 class="v2-title">Активные противники</h3></div><button class="soft" data-go="battles">Арена →</button></div>${state.bosses.map(b=>`<div class="arch-note"><b>${esc(b.title)}</b></div>`).join('')}</article>
  </section></div>`};

  // Make the branch screen language match the new meaning.
  const oldBranchesView=branchesView;
  branchesView=function(){return oldBranchesView().replaceAll('Присутствие','Узнавание себя')};

  const oldBindV6=bind;
  bind=function(){
    oldBindV6();
    document.querySelector('#editResources')?.addEventListener('click',editResources);
  };
  render();
})();
;

/* Источник: gameplay-v7.js */
// RPG Life v7 — signed resources, Recognition, Hof series, boss victory
(function(){
  if(branchMeta?.presence) branchMeta.presence.name='Узнавание';
  if(practiceBranches?.presence) practiceBranches.presence.name='Узнавание';

  state.resources=state.resources||{};
  const legacyToSigned=v=>{
    const n=Number(v);
    if(!Number.isFinite(n)) return 0;
    if(n>=0&&n<=100) return Math.round((n-50)/2.5);
    return Math.max(-20,Math.min(20,Math.round(n)));
  };
  if(!state.resourcesV7Migrated){
    state.resources.inspiration=legacyToSigned(state.resources.inspiration);
    state.resources.calm=legacyToSigned(state.resources.calm);
    state.resources.energy=legacyToSigned(state.resources.energy);
    state.resources.recognition=0;
    state.resourcesV7Migrated=true;
  }
  if(state.resources.recognition===undefined) state.resources.recognition=0;

  const hof=state.practices.find(p=>p.id==='hof');
  if(hof){
    hof.metrics=['Задержки, сек','Отжимания'];
    hof.metricTypes={...(hof.metricTypes||{}),'Задержки, сек':'text','Отжимания':'number'};
  }
  save();

  const signed=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  const parseDate=d=>new Date(d+'T12:00:00');
  const dayDiff=(a,b)=>Math.round((parseDate(a)-parseDate(b))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;

  function buffsV7(date){
    const buffs=[];
    const logs=(state.practiceLogs||[]).filter(l=>l.date<=date),todayLogs=logs.filter(l=>l.date===date);
    if(['train','hof','cold'].every(id=>todayLogs.some(l=>l.practiceId===id))) buffs.push({id:'morning-boost',title:'Утренний разгон',note:'Тренировка, Хоф и холод собраны вместе.',effects:{energy:5}});
    if(todayLogs.some(l=>l.practiceId==='kitchen-morning')) buffs.push({id:'clean-start',title:'Чистый старт',note:'Утреннее окно не съедено бытовой вознёй.',effects:{inspiration:4}});
    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&dayDiff(date,l.date)>=0&&dayDiff(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){const opts=new Set(clothes.options||[]);if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x))) buffs.push({id:'calm-week',title:'Спокойная неделя',note:'Одежда на неделю полностью подготовлена.',effects:{calm:5}})}
    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&dayDiff(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0)),age=dayDiff(date,prep.date);if(days>0&&age<days) buffs.push({id:'full-pantry',title:'Кладовая полна, милорд',note:`Обеды заготовлены ещё примерно на ${Math.max(1,days-age)} дн.`,effects:{calm:4}})}
    const beauty=(state.states||[]).find(s=>s.type==='buff'&&String(s.title||'').trim().toLowerCase()==='красотка');
    if(beauty) buffs.push({id:'beauty',title:'Красотка',note:beauty.note||'Внешний образ совпадает с собой.',effects:{recognition:4},fromState:true});
    return buffs;
  }

  const resourceMetaV7={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  function resourceValuesV7(date){
    const v={};Object.keys(resourceMetaV7).forEach(k=>v[k]=signed(state.resources[k]));
    buffsV7(date).forEach(b=>Object.entries(b.effects||{}).forEach(([k,x])=>v[k]=signed((v[k]||0)+Number(x||0))));
    return v;
  }
  const pos=n=>((signed(n)+20)/40)*100;
  function resourceClass(v){return v>6?'high':v<-6?'low':'mid'}
  function resourcesCardV7(date){
    const vals=resourceValuesV7(date),buffs=buffsV7(date);
    return `<article class="v2-card v2-span-12 resources-card signed-resources"><div class="v2-row"><div><div class="v2-kicker">Ресурсы</div><h3 class="v2-title">Состояние сейчас</h3></div><button class="ghost" id="editResources">⚙ шкалы</button></div><div class="resource-grid resource-grid-v7">${Object.entries(resourceMetaV7).map(([k,m])=>`<div class="resource-item"><div class="resource-line"><span>${m.icon} ${m.name}</span><b class="resource-number ${resourceClass(vals[k])}">${vals[k]>0?'+':''}${vals[k]}</b></div><div class="signed-bar"><span class="zero-mark"></span><i class="resource-dot" style="left:${pos(vals[k])}%"></i></div><small>−20 <em>0</em> +20</small></div>`).join('')}</div>${buffs.length?`<div class="resource-buffs">${buffs.map(b=>`<span title="${esc(b.note)}">${esc(b.title)}</span>`).join('')}</div>`:''}</article>`;
  }
  function editResourcesV7(){
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Базовое состояние</div><h2>Ресурсы</h2></div><button class="close">×</button></div><form id="resourcesForm"><div class="v2-sub">Ноль — нейтрально. Ресурс может уходить до −20 и подниматься до +20. Бафы прибавляются временно.</div>${Object.entries(resourceMetaV7).map(([k,m])=>`<label>${m.icon} ${m.name}<div class="signed-input-row"><input name="${k}" type="range" min="-20" max="20" step="1" value="${signed(state.resources[k])}"><output id="out_${k}">${signed(state.resources[k])>0?'+':''}${signed(state.resources[k])}</output></div></label>`).join('')}<button class="primary">Сохранить</button></form>`);
    Object.keys(resourceMetaV7).forEach(k=>{const i=document.querySelector(`[name="${k}"]`),o=document.querySelector(`#out_${k}`);if(i&&o)i.oninput=()=>o.textContent=(Number(i.value)>0?'+':'')+i.value});
    document.querySelector('#resourcesForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);Object.keys(resourceMetaV7).forEach(k=>state.resources[k]=signed(f.get(k)));save();document.querySelector('#modal').close();render()};
  }

  // Daily practice editor: some metrics are text series rather than a single number.
  logPractice=function(id,logId=null){
    const p=state.practices.find(x=>x.id===id),existing=logId?state.practiceLogs.find(x=>x.id===logId):null;if(!p)return;
    openModal(`<div class="modal-head"><div><div class="v2-kicker">${fmt(selectedDate)}</div><h2>${esc(p.name)}</h2></div><button class="close">×</button></div><form id="logForm">${(p.variants||[]).length?`<fieldset class="option-field"><legend>Что именно?</legend><div class="option-grid">${p.variants.map(v=>`<label><input type="checkbox" name="opt" value="${esc(v.name)}" ${(existing?.options||[]).includes(v.name)?'checked':''}><span>${esc(v.name)}${v.kcal?` · ${v.kcal} ккал`:''}</span></label>`).join('')}</div></fieldset>`:''}${(p.metrics||[]).map((m,i)=>{const type=p.metricTypes?.[m]==='text'?'text':'number';return `<label>${esc(m)}<input type="${type}" ${type==='number'?'step="0.1"':''} name="m${i}" value="${esc(existing?.metrics?.[m]??'')}" ${type==='text'?'placeholder="например 60,90,90"':''}></label>`}).join('')}<label>Заметка<input name="note" value="${esc(existing?.note||'')}"></label><button class="primary">Сохранить</button></form>`);
    document.querySelector('#logForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),metrics={};(p.metrics||[]).forEach((m,i)=>{const raw=f.get('m'+i);if(raw!=='')metrics[m]=p.metricTypes?.[m]==='text'?String(raw).trim():Number(raw)});const data={practiceId:id,date:selectedDate,metrics,options:f.getAll('opt'),note:f.get('note')||''};data.amount=p.rhythm?.type==='weeklyAmount'?Number(Object.values(metrics)[0]||0):null;data.kcal=practiceKcal(p,data);if(existing){bankRemoveByRef(existing.id);Object.assign(existing,data);if(data.kcal)bankAdd(data.kcal,`${p.name}: расход`,data.date,'practice',existing.id)}else{const row={id:uid(),...data};state.practiceLogs.push(row);if(data.kcal)bankAdd(data.kcal,`${p.name}: расход`,data.date,'practice',row.id)}save();document.querySelector('#modal').close();render()};
  };

  const baseBossHTML=bossHTML;
  bossHTML=function(b){
    let html=baseBossHTML(b);
    if(b.status==='defeated') html=html.replace('</article>',`<div class="boss-victory"><span>✦</span><b>ПОБЕДА!</b><small>Босс повержен. Эта победа остаётся в истории персонажа.</small></div></article>`);
    return html;
  };
  const oldBattlesView=battlesView;
  battlesView=function(){return oldBattlesView()};

  const oldTodayV7=todayView;
  todayView=function(){
    let html=oldTodayV7();
    html=html.replace(/<article class="v2-card v2-span-12 resources-card[\s\S]*?<\/article>/,resourcesCardV7(selectedDate));
    return html.replaceAll('Узнавание себя','Узнавание');
  };
  const oldBranchesV7=branchesView;
  branchesView=function(){return oldBranchesV7().replaceAll('Узнавание себя','Узнавание').replaceAll('Присутствие','Узнавание')};

  const oldBindV7=bind;
  bind=function(){
    oldBindV7();
    document.querySelector('#editResources')?.addEventListener('click',editResourcesV7);
    document.querySelectorAll('[data-final]').forEach(input=>input.addEventListener('change',()=>{
      const [bid]=input.dataset.final.split(':'),b=state.bosses.find(x=>x.id===bid);if(!b)return;
      if((b.final||[]).length&&(b.final||[]).every(x=>x.done)){b.status='defeated';save();render()}
    }));
  };
  render();
})();
;

/* Источник: gameplay-v8.js */
// RPG Life v8 — deliberate boss victory ritual + calendar trophy mark
(function(){
  const localISO=()=>{const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`};

  // Seed a meaningful post-victory outcome for the newspaper-processing software boss.
  const newspaperBoss=state.bosses.find(b=>b.id==='newspaper-processing-program');
  if(newspaperBoss && !newspaperBoss.victoryOutcome){
    newspaperBoss.victoryOutcome='Минус несколько часов обработки в день; можно смотреть кинчики, пока всё автоматизировано; новый софт в копилку интеллектуальной мощности фирмы.';
  }
  // If an older patch auto-marked a boss defeated just because all fatality boxes were checked,
  // return it to "ready" until the user explicitly presses Victory.
  (state.bosses||[]).forEach(b=>{
    if(b.status==='defeated'&&!b.victoryConfirmed){
      b.status='defeated_pending_fatality';
    }
  });
  save();

  function rankLabelV8(rank){return ({gray:'Серый',green:'Зелёный',blue:'Синий',purple:'Фиолетовый',gold:'Золотой',epic:'Фиолетовый'})[rank]||rank||'Без ранга'}
  function finalReady(b){return (b.final||[]).length>0&&(b.final||[]).every(x=>x.done)}
  function stageReady(b){return (b.stages||[]).every(s=>s.kind==='unknown'||s.total===null||Number(s.done||0)>=Number(s.total||0))}
  function victoryReady(b){return finalReady(b)&&stageReady(b)&&!b.victoryConfirmed}

  function bossCardV8(b){
    const rank=b.rank==='epic'?'purple':b.rank;
    const status=b.victoryConfirmed?'🏆 Побеждён':victoryReady(b)?'✦ Всё готово к победе':b.status==='defeated_pending_fatality'?'☠ Осталось фаталити':b.deadline?`⚔ ${bossThreat(b)}`:'⚔ Активен';
    const stages=(b.stages||[]).map(s=>{
      if(s.kind==='unknown') return `<div class="stage"><div class="unknown"><b>🌫 ${esc(s.name)}</b><div class="v2-sub">Объём пока неизвестен · сделано ${Number(s.done||0).toLocaleString('ru-RU')} ${esc(s.unit||'')}</div></div></div>`;
      const total=Number(s.total||0),done=Number(s.done||0);
      return `<div class="stage"><div class="stage-line"><b>${esc(s.name)}</b><span>${done.toLocaleString('ru-RU')} / ${total.toLocaleString('ru-RU')} ${esc(s.unit||'')}</span></div><div class="bar"><i style="width:${pct(done,total)}%"></i></div></div>`;
    }).join('');
    const finals=(b.final||[]).length?`<div class="stage"><div class="v2-kicker">Фаталити</div><div class="final-list">${b.final.map(x=>`<label><input type="checkbox" data-final="${b.id}:${x.id}" ${x.done?'checked':''} ${b.victoryConfirmed?'disabled':''}> ${esc(x.label)}</label>`).join('')}</div></div>`:'';
    const outcome=b.victoryOutcome?`<div class="victory-outcome"><div class="v2-kicker">Что изменится после победы</div><p>${esc(b.victoryOutcome)}</p></div>`:'';
    const action=b.victoryConfirmed
      ? `<div class="boss-victory boss-victory-confirmed"><span>✦</span><b>ПОБЕДА!</b><small>${b.victoryDate?fmt(b.victoryDate):''}</small></div>`
      : victoryReady(b)
        ? `<button class="boss-victory-button" data-claim-victory="${b.id}"><span>✦</span><b>ПОБЕДА!</b><small>Нажать и зафиксировать</small></button>`
        : `<div class="victory-locked"><span>⚔</span><small>Кнопка Победы откроется, когда босс будет добит.</small></div>`;
    return `<article class="v2-card v2-span-12 boss-card ${rank||''}">
      <div class="boss-head"><div><div class="v2-kicker">${rankLabelV8(rank)} босс</div><h2 class="v2-title">${esc(b.title)}</h2>${b.note?`<div class="v2-sub">${esc(b.note)}</div>`:''}</div><div class="boss-actions"><span class="rank">${esc(rankLabelV8(rank))}</span><button class="soft" data-edit-boss="${b.id}">⚙</button></div></div>
      <div class="boss-meta">${b.deadline?`<span>☠ ${fmt(b.deadline)}</span>`:''}<span>${status}</span>${b.reward?`<span>🎁 ${esc(b.reward)}</span>`:''}</div>
      ${stages}${finals}${outcome}${action}
    </article>`;
  }
  bossHTML=bossCardV8;
  battlesView=function(){return `<div class="v2-wrap"><div class="v2-row battles-title-row"><div><div class="v2-kicker">Арена</div><h1 class="v2-title">Боссы</h1></div><button class="primary" id="addBoss">＋ Босс</button></div><div class="v2-grid">${state.bosses.map(b=>bossCardV8(b)).join('')}</div></div>`};

  function bossFormV8(b={}){
    const stages=(b.stages||[]).map(s=>`${s.name}|${s.done??0}|${s.total??''}|${s.unit||''}${s.kind==='unknown'?'|unknown':''}`).join('\n');
    const finals=(b.final||[]).map(x=>x.label).join('; ');
    return `<div class="modal-head"><div><div class="v2-kicker">Настройки босса</div><h2>${b.id?'Редактировать':'Добавить босса'}</h2></div><button class="close">×</button></div><form id="bossFormV8">
      <label>Название<input name="title" required value="${esc(b.title||'')}"></label>
      <div class="form-grid"><label>Ранг<select name="rank">${['gray','green','blue','purple','gold'].map(r=>`<option value="${r}" ${(b.rank==='epic'?'purple':b.rank)===r?'selected':''}>${rankLabelV8(r)}</option>`).join('')}</select></label><label>Дедлайн<input name="deadline" type="date" value="${b.deadline||''}"></label></div>
      <label>Награда себе<input name="reward" value="${esc(b.reward||'')}" placeholder="например видеокарта / гитара / поездка"></label>
      <label>Что изменится после победы<textarea name="victoryOutcome" placeholder="Что эта победа реально даст жизни, работе, свободе, возможностям...">${esc(b.victoryOutcome||'')}</textarea></label>
      <label>Этапы <small>каждая строка: название | сделано | всего | единица; для неизвестного объёма добавь | unknown</small><textarea name="stages">${esc(stages)}</textarea></label>
      <label>Фаталити <small>задачи через ;</small><textarea name="finals">${esc(finals)}</textarea></label>
      <label>Заметка<textarea name="note">${esc(b.note||'')}</textarea></label>
      <div class="modal-actions"><button class="primary">Сохранить</button>${b.id?`<button type="button" class="danger-soft" id="deleteBossV8">Удалить босса</button>`:''}</div>
    </form>`;
  }
  function editBossV8(id=null){
    const b=id?state.bosses.find(x=>x.id===id):null;
    openModal(bossFormV8(b||{}));
    document.querySelector('#bossFormV8').onsubmit=e=>{
      e.preventDefault();const f=new FormData(e.currentTarget),old=b||{id:uid(),status:'active',victoryConfirmed:false};
      const oldStages=new Map((b?.stages||[]).map(s=>[s.name,s]));
      const stages=String(f.get('stages')||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(line=>{const [name,done,total,unit,kind]=line.split('|').map(x=>x.trim()),prev=oldStages.get(name);return {id:prev?.id||uid(),name,done:Number(done)||0,total:kind==='unknown'||!total?null:Number(total),unit:unit||'',kind:kind==='unknown'?'unknown':'fixed'}});
      const oldFinal=new Map((b?.final||[]).map(x=>[x.label,x]));
      const final=String(f.get('finals')||'').split(';').map(x=>x.trim()).filter(Boolean).map(label=>({id:oldFinal.get(label)?.id||uid(),label,done:!!oldFinal.get(label)?.done}));
      Object.assign(old,{title:f.get('title'),rank:f.get('rank'),deadline:f.get('deadline')||null,reward:f.get('reward')||'',victoryOutcome:f.get('victoryOutcome')||'',note:f.get('note')||'',stages,final});
      if(!b)state.bosses.push(old);save();document.querySelector('#modal').close();render();
    };
    document.querySelector('#deleteBossV8')?.addEventListener('click',()=>{if(confirm('Удалить босса?')){state.bosses=state.bosses.filter(x=>x.id!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  function victoryModal(b){
    openModal(`<div class="victory-modal"><button class="close victory-close">×</button><div class="victory-sigil">✦</div><div class="v2-kicker">${rankLabelV8(b.rank==='epic'?'purple':b.rank)} босс повержен</div><h2>ПОБЕДА!</h2><h3>${esc(b.title)}</h3>${b.victoryOutcome?`<div class="victory-modal-outcome"><small>После этой победы:</small><p>${esc(b.victoryOutcome)}</p></div>`:''}${b.reward?`<div class="victory-modal-reward">🎁 ${esc(b.reward)}</div>`:''}<button class="primary victory-confirm" id="confirmVictory">Зафиксировать победу</button></div>`);
    document.querySelector('#confirmVictory').onclick=()=>{
      const date=localISO();
      b.victoryConfirmed=true;b.victoryDate=date;b.status='defeated';
      const existing=(state.achievements||[]).find(a=>a.bossId===b.id&&a.type==='bossVictory');
      if(!existing){state.achievements=state.achievements||[];state.achievements.push({id:uid(),date,title:`Победа над боссом: ${b.title}`,tier:b.rank==='gold'?'legendary':'epic',type:'bossVictory',bossId:b.id,note:b.victoryOutcome||''})}
      save();document.querySelector('#modal').close();render();
    };
  }

  // Calendar: boss victories get their own unmistakable frame.
  monthHTML=function(year,month){
    const first=new Date(year,month,1),days=new Date(year,month+1,0).getDate(),offset=(first.getDay()+6)%7,names=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
    let cells='<div class="month-weekdays">'+names.map(x=>`<small>${x}</small>`).join('')+'</div><div class="month-days">'+Array.from({length:offset},()=>'<span></span>').join('');
    for(let d=1;d<=days;d++){
      const date=`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,
        achievements=(state.achievements||[]).filter(a=>a.date===date),
        bossWin=achievements.find(a=>a.type==='bossVictory'),
        tier=achievements.find(a=>a.tier)?.tier||'',n=logsForDate(date).length+creativeForDate(date).length;
      cells+=`<button data-calendar-date="${date}" class="calendar-day ${tier} ${bossWin?'boss-win-day':''} ${date===selectedDate?'selected':''}" ${bossWin?`title="${esc(bossWin.title)}"`:''}><b>${d}</b>${bossWin?'<strong class="boss-win-mark">⚔</strong>':''}${n?`<i>${n}</i>`:''}</button>`;
    }
    return `<article class="month-card"><h3>${new Intl.DateTimeFormat('ru-RU',{month:'long'}).format(first)}</h3>${cells}</div></article>`;
  };
  memoryView=function(){return `<div class="v2-wrap"><h1 class="v2-title">Память персонажа</h1><div class="v2-card">${(state.achievements||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).map(a=>`<div class="legendary-note ${a.type==='bossVictory'?'boss-memory':''}"><b>${a.type==='bossVictory'?'⚔ ':''}${fmt(a.date)} · ${esc(a.title)}</b>${a.note?`<small>${esc(a.note)}</small>`:''}</div>`).join('')}</div></div>`};

  const oldBindV8=bind;
  bind=function(){
    oldBindV8();
    // Replace fatality inputs to remove the old v7 listener that auto-won the boss.
    document.querySelectorAll('[data-final]').forEach(input=>{
      const clone=input.cloneNode(true);input.replaceWith(clone);
      clone.addEventListener('change',()=>{
        const [bid,fid]=clone.dataset.final.split(':'),b=state.bosses.find(x=>x.id===bid),f=b?.final.find(x=>x.id===fid);if(!f)return;
        f.done=clone.checked;
        if(!b.victoryConfirmed)b.status=finalReady(b)?'defeated_pending_fatality':'active';
        save();render();
      });
    });
    document.querySelector('#addBoss')?.addEventListener('click',()=>editBossV8());
    document.querySelectorAll('[data-edit-boss]').forEach(btn=>btn.onclick=()=>editBossV8(btn.dataset.editBoss));
    document.querySelectorAll('[data-claim-victory]').forEach(btn=>btn.onclick=()=>{const b=state.bosses.find(x=>x.id===btn.dataset.claimVictory);if(b&&victoryReady(b))victoryModal(b)});
  };
  render();
})();
;

/* Источник: gameplay-v10.js */
// RPG Life v10 — boss microtasks, currency rewards, golden prize, robust currency icons
(function(){
  const localISO=()=>{const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`};
  const rankLabel=r=>({gray:'Серый',green:'Зелёный',blue:'Синий',purple:'Фиолетовый',gold:'Золотой',epic:'Фиолетовый'})[r]||r||'Без ранга';
  (state.bosses||[]).forEach(b=>{b.microtasks=b.microtasks||[];b.rewardGold=Number(b.rewardGold||0);b.rewardDiamonds=Number(b.rewardDiamonds||0);b.goldenPrize=b.goldenPrize||'';});
  save();

  const coinIcon=()=>'<span class="currency-icon coin-icon" aria-label="золото">G</span>';
  const diamondIcon=()=>'<span class="currency-icon diamond-icon" aria-label="алмазы">D</span>';
  const rewardSummary=b=>{const p=[];if(Number(b.rewardGold||0))p.push(`${Number(b.rewardGold)} золота`);if(Number(b.rewardDiamonds||0))p.push(`${Number(b.rewardDiamonds)} алмазов`);return p.join(' + ')};
  const numericReady=b=>(b.stages||[]).every(s=>s.kind==='unknown'||s.total===null||Number(s.done||0)>=Number(s.total||0));
  const microReady=b=>!(b.microtasks||[]).length||(b.microtasks||[]).every(x=>x.done);
  const finalReady=b=>!(b.final||[]).length||(b.final||[]).every(x=>x.done);
  const hasWork=b=>(b.stages||[]).length||(b.microtasks||[]).length||(b.final||[]).length;
  const victoryReady=b=>!!hasWork(b)&&numericReady(b)&&microReady(b)&&finalReady(b)&&!b.victoryConfirmed;

  function numericHTML(b){if(!(b.stages||[]).length)return'';return `<div class="boss-section"><div class="v2-kicker">Численный прогресс</div>${b.stages.map(s=>{if(s.kind==='unknown')return `<div class="numeric-stage unknown"><div class="stage-line"><b>Неизведанный объём · ${esc(s.name)}</b><span>${Number(s.done||0).toLocaleString('ru-RU')} ${esc(s.unit||'')}</span></div><div class="stage-input"><input type="number" min="0" value="${Number(s.done||0)}" data-boss-stage="${b.id}:${s.id}"></div></div>`;const total=Number(s.total||0),done=Number(s.done||0);return `<div class="numeric-stage"><div class="stage-line"><b>${esc(s.name)}</b><span>${done.toLocaleString('ru-RU')} / ${total.toLocaleString('ru-RU')} ${esc(s.unit||'')}</span></div><div class="bar"><i style="width:${pct(done,total)}%"></i></div><div class="stage-input"><input type="number" min="0" max="${total}" value="${done}" data-boss-stage="${b.id}:${s.id}"></div></div>`}).join('')}</div>`}
  function microHTML(b){if(!(b.microtasks||[]).length)return'';return `<div class="boss-section microtasks-section"><div class="v2-kicker">Микрозадачи</div><div class="microtask-list">${b.microtasks.map(x=>`<label><input type="checkbox" data-microtask-v10="${b.id}:${x.id}" ${x.done?'checked':''} ${b.victoryConfirmed?'disabled':''}><span>${esc(x.label)}</span></label>`).join('')}</div></div>`}
  function finalHTML(b){if(!(b.final||[]).length)return'';return `<div class="boss-section fatality-section"><div class="v2-kicker">Фаталити</div><div class="final-list">${b.final.map(x=>`<label><input type="checkbox" data-final-v10="${b.id}:${x.id}" ${x.done?'checked':''} ${b.victoryConfirmed?'disabled':''}> ${esc(x.label)}</label>`).join('')}</div></div>`}

  function bossCard(b){const rank=b.rank==='epic'?'purple':b.rank,reward=rewardSummary(b),status=b.victoryConfirmed?'Побеждён':victoryReady(b)?'Всё готово к победе':b.deadline?bossThreat(b):'Активен';const rewardBadges=`<div class="boss-currency-reward">${Number(b.rewardGold||0)?`<span>${coinIcon()}<b>${Number(b.rewardGold)}</b></span>`:''}${Number(b.rewardDiamonds||0)?`<span>${diamondIcon()}<b>${Number(b.rewardDiamonds)}</b></span>`:''}</div>`;const action=b.victoryConfirmed?`<div class="boss-victory boss-victory-confirmed"><span>✦</span><b>ПОБЕДА!</b><small>${b.victoryDate?fmt(b.victoryDate):''}${reward?' · '+esc(reward):''}</small></div>`:victoryReady(b)?`<button class="boss-victory-button" data-claim-victory-v10="${b.id}"><span>✦</span><b>ПОБЕДА!</b><small>${reward?'Получить '+esc(reward):'Зафиксировать победу'}</small></button>`:`<div class="victory-locked"><small>Кнопка Победы откроется, когда обязательная работа будет закрыта.</small></div>`;return `<article class="v2-card v2-span-12 boss-card ${rank||''}"><div class="boss-head"><div><div class="v2-kicker">${rankLabel(rank)} босс</div><h2 class="v2-title">${esc(b.title)}</h2>${b.note?`<div class="v2-sub">${esc(b.note)}</div>`:''}</div><div class="boss-actions"><span class="rank">${esc(rankLabel(rank))}</span><button class="soft" data-edit-boss-v10="${b.id}">⚙</button></div></div><div class="boss-meta">${b.deadline?`<span>Дедлайн ${fmt(b.deadline)}</span>`:''}<span>${esc(status)}</span></div>${rewardBadges}${numericHTML(b)}${microHTML(b)}${finalHTML(b)}${b.victoryOutcome?`<div class="victory-outcome"><div class="v2-kicker">После победы</div><p>${esc(b.victoryOutcome)}</p></div>`:''}${b.goldenPrize?`<div class="golden-prize"><div class="v2-kicker">Золотой приз</div><b>★ ${esc(b.goldenPrize)}</b></div>`:''}${action}</article>`}
  bossHTML=bossCard;
  battlesView=function(){return `<div class="v2-wrap"><div class="v2-row battles-title-row"><div><div class="v2-kicker">Арена</div><h1 class="v2-title">Боссы</h1></div><button class="primary" id="addBossV10">＋ Босс</button></div><div class="v2-grid">${state.bosses.map(b=>bossCard(b)).join('')}</div></div>`};

  function makeTasks(text,oldArr){const old=new Map((oldArr||[]).map(x=>[x.label,x]));return String(text||'').split(';').map(x=>x.trim()).filter(Boolean).map(label=>({id:old.get(label)?.id||uid(),label,done:!!old.get(label)?.done}))}
  function bossForm(b={}){const stages=(b.stages||[]).map(s=>`${s.name}|${s.done??0}|${s.total??''}|${s.unit||''}${s.kind==='unknown'?'|unknown':''}`).join('\n'),micro=(b.microtasks||[]).map(x=>x.label).join('; '),finals=(b.final||[]).map(x=>x.label).join('; ');return `<div class="modal-head"><div><div class="v2-kicker">Настройки босса</div><h2>${b.id?'Редактировать':'Добавить босса'}</h2></div><button class="close">×</button></div><form id="bossFormV10"><label>Название<input name="title" required value="${esc(b.title||'')}"></label><div class="form-grid"><label>Ранг<select name="rank">${['gray','green','blue','purple','gold'].map(r=>`<option value="${r}" ${(b.rank==='epic'?'purple':b.rank)===r?'selected':''}>${rankLabel(r)}</option>`).join('')}</select></label><label>Дедлайн<input name="deadline" type="date" value="${b.deadline||''}"></label></div><div class="form-section"><b>Награда за победу</b><div class="form-grid"><label>Золото<input name="rewardGold" type="number" min="0" step="1" value="${Number(b.rewardGold||0)}"></label><label>Алмазы<input name="rewardDiamonds" type="number" min="0" step="1" value="${Number(b.rewardDiamonds||0)}"></label></div></div><label>Золотой приз <small>необязательно; реальная большая награда вне Сокровищницы</small><input name="goldenPrize" value="${esc(b.goldenPrize||'')}" placeholder="например видеокарта / гитара / поездка"></label><label>Что изменится после победы<textarea name="victoryOutcome" placeholder="Что эта победа реально изменит...">${esc(b.victoryOutcome||'')}</textarea></label><label>Численный прогресс <small>каждая строка: название | сделано | всего | единица</small><textarea name="stages" placeholder="Сканирование | 2000 | 28888 | листов">${esc(stages)}</textarea></label><label>Микрозадачи <small>через ; — обычные действия без полос прогресса</small><textarea name="microtasks" placeholder="Сменить обложку; Выложить пост; Ответить рекламщику">${esc(micro)}</textarea></label><label>Фаталити <small>последние обязательные действия перед Победой</small><textarea name="finals">${esc(finals)}</textarea></label><label>Заметка<textarea name="note">${esc(b.note||'')}</textarea></label><div class="modal-actions"><button class="primary">Сохранить</button>${b.id?`<button type="button" class="danger-soft" id="deleteBossV10">Удалить босса</button>`:''}</div></form>`}
  function editBoss(id=null){const b=id?state.bosses.find(x=>x.id===id):null;openModal(bossForm(b||{}));document.querySelector('#bossFormV10').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),old=b||{id:uid(),status:'active',victoryConfirmed:false},oldStages=new Map((b?.stages||[]).map(s=>[s.name,s]));const stages=String(f.get('stages')||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(line=>{const [name,done,total,unit,kind]=line.split('|').map(x=>x.trim()),prev=oldStages.get(name);return{id:prev?.id||uid(),name,done:Number(done)||0,total:kind==='unknown'||!total?null:Number(total),unit:unit||'',kind:kind==='unknown'?'unknown':'fixed'}});Object.assign(old,{title:f.get('title'),rank:f.get('rank'),deadline:f.get('deadline')||null,rewardGold:Math.max(0,Number(f.get('rewardGold'))||0),rewardDiamonds:Math.max(0,Number(f.get('rewardDiamonds'))||0),goldenPrize:f.get('goldenPrize')||'',victoryOutcome:f.get('victoryOutcome')||'',note:f.get('note')||'',stages,microtasks:makeTasks(f.get('microtasks'),b?.microtasks),final:makeTasks(f.get('finals'),b?.final)});if(!b)state.bosses.push(old);save();document.querySelector('#modal').close();render()};document.querySelector('#deleteBossV10')?.addEventListener('click',()=>{if(confirm('Удалить босса?')){state.bosses=state.bosses.filter(x=>x.id!==b.id);save();document.querySelector('#modal').close();render()}})}

  function victoryModal(b){const g=Number(b.rewardGold||0),d=Number(b.rewardDiamonds||0);openModal(`<div class="victory-modal"><button class="close victory-close">×</button><div class="victory-sigil">✦</div><div class="v2-kicker">${rankLabel(b.rank==='epic'?'purple':b.rank)} босс повержен</div><h2>ПОБЕДА!</h2><h3>${esc(b.title)}</h3>${b.victoryOutcome?`<div class="victory-modal-outcome"><small>Мир изменился:</small><p>${esc(b.victoryOutcome)}</p></div>`:''}<div class="victory-currency"><span>${coinIcon()}<b>+${g}</b><small>золото</small></span><span>${diamondIcon()}<b>+${d}</b><small>алмазы</small></span></div>${b.goldenPrize?`<div class="victory-golden-prize"><small>Золотой приз</small><b>★ ${esc(b.goldenPrize)}</b></div>`:''}<button class="primary victory-confirm" id="confirmVictoryV10">Забрать победу</button></div>`);document.querySelector('#confirmVictoryV10').onclick=()=>{const date=localISO();if(!b.victoryRewardClaimed){state.wallet.gold=Number(state.wallet.gold||0)+g;state.wallet.diamonds=Number(state.wallet.diamonds||0)+d;b.victoryRewardClaimed=true}b.victoryConfirmed=true;b.victoryDate=date;b.status='defeated';const existing=(state.achievements||[]).find(a=>a.bossId===b.id&&a.type==='bossVictory');if(!existing){state.achievements=state.achievements||[];state.achievements.push({id:uid(),date,title:`Победа над боссом: ${b.title}`,tier:b.rank==='gold'?'legendary':'epic',type:'bossVictory',bossId:b.id,note:b.victoryOutcome||'',rewardGold:g,rewardDiamonds:d,goldenPrize:b.goldenPrize||''})}save();document.querySelector('#modal').close();render()}}

  const oldToday=todayView;todayView=function(){let html=oldToday();html=html.replace(/🪙\s*<b>([^<]*)<\/b>/g,`${coinIcon()} <b>$1</b>`).replace(/💎\s*<b>([^<]*)<\/b>/g,`${diamondIcon()} <b>$1</b>`);return html};
  const oldRewards=rewardsView;rewardsView=function(){let html=oldRewards();html=html.replace(/🪙/g,coinIcon()).replace(/💎/g,diamondIcon());return html};

  const oldBind=bind;bind=function(){oldBind();document.querySelector('#addBossV10')?.addEventListener('click',()=>editBoss());document.querySelectorAll('[data-edit-boss-v10]').forEach(btn=>btn.onclick=()=>editBoss(btn.dataset.editBossV10));document.querySelectorAll('[data-microtask-v10]').forEach(input=>input.onchange=()=>{const[bid,tid]=input.dataset.microtaskV10.split(':'),b=state.bosses.find(x=>x.id===bid),t=b?.microtasks.find(x=>x.id===tid);if(t){t.done=input.checked;save();render()}});document.querySelectorAll('[data-final-v10]').forEach(input=>input.onchange=()=>{const[bid,fid]=input.dataset.finalV10.split(':'),b=state.bosses.find(x=>x.id===bid),t=b?.final.find(x=>x.id===fid);if(t){t.done=input.checked;save();render()}});document.querySelectorAll('[data-claim-victory-v10]').forEach(btn=>btn.onclick=()=>{const b=state.bosses.find(x=>x.id===btn.dataset.claimVictoryV10);if(b&&victoryReady(b))victoryModal(b)})};
  render();
})();
;

/* Источник: gameplay-v11.js */
// RPG Life v11 — human-friendly boss editor
(function(){
  const rankLabel=r=>({gray:'Серый',green:'Зелёный',blue:'Синий',purple:'Фиолетовый',gold:'Золотой',epic:'Фиолетовый'})[r]||r||'Без ранга';

  function splitTaskText(text){
    return String(text||'').split(/(?:\r?\n|;)+/).map(x=>x.trim()).filter(Boolean);
  }
  function migrateTaskArray(arr=[]){
    const out=[];
    (arr||[]).forEach(item=>{
      const parts=splitTaskText(item.label);
      if(parts.length<=1){out.push(item);return;}
      parts.forEach((label,i)=>out.push({id:i===0?item.id:uid(),label,done:!!item.done}));
    });
    return out;
  }
  (state.bosses||[]).forEach(b=>{
    b.microtasks=migrateTaskArray(b.microtasks||[]);
    b.final=migrateTaskArray(b.final||[]);
  });
  save();

  function rowsHTML(stages=[]){
    return (stages||[]).map(s=>progressRow({id:s.id,name:s.name,done:s.done,total:s.total})).join('');
  }
  function progressRow(s={}){
    return `<div class="simple-progress-row" data-stage-id="${s.id||''}">
      <label>Что делаем<input class="sp-name" value="${esc(s.name||'')}" placeholder="Сканирование"></label>
      <label>Сколько надо<input class="sp-total" type="number" min="0" step="1" value="${s.total??''}" placeholder="28888"></label>
      <label>Сколько сделано<input class="sp-done" type="number" min="0" step="1" value="${Number(s.done||0)}" placeholder="2000"></label>
      <button type="button" class="ghost sp-remove" aria-label="Удалить этап">×</button>
    </div>`;
  }
  const lines=a=>(a||[]).map(x=>x.label).join('\n');

  function bossFormSimple(b={}){
    return `<div class="modal-head"><div><div class="v2-kicker">Настройки босса</div><h2>${b.id?'Редактировать':'Добавить босса'}</h2></div><button class="close">×</button></div>
      <form id="bossFormV11">
        <label>Название<input name="title" required value="${esc(b.title||'')}"></label>
        <div class="form-grid">
          <label>Ранг<select name="rank">${['gray','green','blue','purple','gold'].map(r=>`<option value="${r}" ${(b.rank==='epic'?'purple':b.rank)===r?'selected':''}>${rankLabel(r)}</option>`).join('')}</select></label>
          <label>Дедлайн<input name="deadline" type="date" value="${b.deadline||''}"></label>
        </div>
        <div class="form-section"><b>Награда за победу</b><div class="form-grid"><label>Золото<input name="rewardGold" type="number" min="0" step="1" value="${Number(b.rewardGold||0)}"></label><label>Алмазы<input name="rewardDiamonds" type="number" min="0" step="1" value="${Number(b.rewardDiamonds||0)}"></label></div></div>
        <label>Золотой приз <small>необязательно — большая реальная награда себе</small><input name="goldenPrize" value="${esc(b.goldenPrize||'')}"></label>
        <label>Что изменится после победы<textarea name="victoryOutcome" placeholder="Что эта победа реально даст...">${esc(b.victoryOutcome||'')}</textarea></label>

        <div class="simple-progress-editor">
          <div class="simple-section-head"><div><b>Численный прогресс</b><small>Если работу можно посчитать.</small></div><button type="button" class="soft" id="addProgressRow">＋ численный этап</button></div>
          <div id="progressRows">${rowsHTML(b.stages||[])}</div>
          <div class="empty-progress-hint ${(b.stages||[]).length?'hidden':''}" id="emptyProgressHint">Например: Сканирование · надо 28 888 · сделано 2 000</div>
        </div>

        <label>Микрозадачи <small>каждая новая строка = отдельная галочка</small><textarea name="microtasks" placeholder="Поменять обложку\nВыложить пост с новой песней\nОтветить рекламщику">${esc(lines(b.microtasks))}</textarea></label>
        <label>Фаталити <small>каждая новая строка = отдельная галочка</small><textarea name="finals">${esc(lines(b.final))}</textarea></label>
        <label>Заметка<textarea name="note">${esc(b.note||'')}</textarea></label>
        <div class="modal-actions"><button class="primary">Сохранить</button>${b.id?'<button type="button" class="danger-soft" id="deleteBossV11">Удалить босса</button>':''}</div>
      </form>`;
  }

  function makeTasks(text,oldArr){
    const old=new Map();
    (oldArr||[]).forEach(x=>splitTaskText(x.label).forEach(label=>old.set(label,x)));
    return splitTaskText(text).map(label=>({id:old.get(label)?.id||uid(),label,done:!!old.get(label)?.done}));
  }

  function editBossSimple(id=null){
    const b=id?state.bosses.find(x=>x.id===id):null;
    openModal(bossFormSimple(b||{}));
    const rows=document.querySelector('#progressRows'),hint=document.querySelector('#emptyProgressHint');
    const refreshHint=()=>hint?.classList.toggle('hidden',!!rows?.children.length);
    document.querySelector('#addProgressRow')?.addEventListener('click',()=>{rows.insertAdjacentHTML('beforeend',progressRow());refreshHint();rows.lastElementChild?.querySelector('.sp-name')?.focus()});
    rows?.addEventListener('click',e=>{const btn=e.target.closest('.sp-remove');if(!btn)return;btn.closest('.simple-progress-row')?.remove();refreshHint()});

    document.querySelector('#bossFormV11').onsubmit=e=>{
      e.preventDefault();
      const f=new FormData(e.currentTarget),oldBoss=b||{id:uid(),status:'active',victoryConfirmed:false};
      const oldStages=new Map((b?.stages||[]).map(s=>[s.id,s]));
      const stages=[...document.querySelectorAll('.simple-progress-row')].map(row=>{
        const name=row.querySelector('.sp-name').value.trim();
        if(!name)return null;
        const totalRaw=row.querySelector('.sp-total').value.trim();
        const done=Number(row.querySelector('.sp-done').value)||0;
        const id=row.dataset.stageId||uid(),prev=oldStages.get(id);
        return {id,name,done,total:totalRaw===''?null:Number(totalRaw),unit:prev?.unit||'',kind:totalRaw===''?'unknown':'fixed'};
      }).filter(Boolean);
      Object.assign(oldBoss,{
        title:f.get('title'),rank:f.get('rank'),deadline:f.get('deadline')||null,
        rewardGold:Math.max(0,Number(f.get('rewardGold'))||0),rewardDiamonds:Math.max(0,Number(f.get('rewardDiamonds'))||0),
        goldenPrize:f.get('goldenPrize')||'',victoryOutcome:f.get('victoryOutcome')||'',note:f.get('note')||'',stages,
        microtasks:makeTasks(f.get('microtasks'),b?.microtasks),final:makeTasks(f.get('finals'),b?.final)
      });
      if(!b)state.bosses.push(oldBoss);
      save();document.querySelector('#modal').close();render();
    };
    document.querySelector('#deleteBossV11')?.addEventListener('click',()=>{if(confirm('Удалить босса?')){state.bosses=state.bosses.filter(x=>x.id!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  battlesView=function(){return `<div class="v2-wrap"><div class="v2-row battles-title-row"><div><div class="v2-kicker">Арена</div><h1 class="v2-title">Боссы</h1></div><button class="primary" id="addBossV11">＋ Босс</button></div><div class="v2-grid">${state.bosses.map(b=>bossHTML(b)).join('')}</div></div>`};

  const oldBind=bind;
  bind=function(){
    oldBind();
    document.querySelector('#addBossV11')?.addEventListener('click',()=>editBossSimple());
    document.querySelectorAll('[data-edit-boss-v10]').forEach(btn=>btn.onclick=()=>editBossSimple(btn.dataset.editBossV10));
  };
  render();
})();
;

/* Источник: gameplay-v12.js */
// RPG Life v12 — boss portraits + Second Coming
(function(){
  const localISO=()=>{const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`};
  const rankLabel=r=>({gray:'Серый',green:'Зелёный',blue:'Синий',purple:'Фиолетовый',gold:'Золотой',epic:'Фиолетовый'})[r]||r||'Без ранга';
  const rankOrder=['gray','green','blue','purple','gold'];
  const lowerRank=r=>{r=r==='epic'?'purple':r;const i=rankOrder.indexOf(r);return i>0?rankOrder[i-1]:'gray'};
  const coin=()=>'<span class="currency-icon coin-icon">G</span>';
  const gem=()=>'<span class="currency-icon diamond-icon">D</span>';

  // Migrate old multiline tasks that were accidentally stored as one item.
  (state.bosses||[]).forEach(b=>{
    b.run=Number(b.run||1);b.victoryHistory=b.victoryHistory||[];b.microtasks=b.microtasks||[];b.final=b.final||[];
    const splitTasks=arr=>(arr||[]).flatMap(x=>String(x.label||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).map(label=>({id:label===x.label?x.id:uid(),label,done:!!x.done})));
    b.microtasks=splitTasks(b.microtasks);b.final=splitTasks(b.final);
    if(b.victoryConfirmed&&b.victoryDate&&!b.victoryHistory.some(v=>v.run===b.run)) b.victoryHistory.push({run:b.run,date:b.victoryDate,rank:b.rank,rewardGold:Number(b.rewardGold||0),rewardDiamonds:Number(b.rewardDiamonds||0),goldenPrize:b.goldenPrize||'',outcome:b.victoryOutcome||''});
  });
  save();

  const numericReady=b=>(b.stages||[]).every(s=>s.total===null||Number(s.done||0)>=Number(s.total||0));
  const tasksReady=a=>!(a||[]).length||(a||[]).every(x=>x.done);
  const hasWork=b=>(b.stages||[]).length||(b.microtasks||[]).length||(b.final||[]).length;
  const victoryReady=b=>!!hasWork(b)&&numericReady(b)&&tasksReady(b.microtasks)&&tasksReady(b.final)&&!b.victoryConfirmed;
  const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n]||String(n);

  function portrait(b){return b.imageData?`<img class="boss-portrait" src="${b.imageData}" alt="">`:`<div class="boss-portrait boss-portrait-empty">⚔</div>`}
  function numericHTML(b){if(!(b.stages||[]).length)return'';return `<div class="boss-section"><div class="v2-kicker">Численный прогресс</div>${b.stages.map(s=>{const done=Number(s.done||0);if(s.total===null)return `<div class="numeric-stage"><div class="stage-line"><b>${esc(s.name)}</b><span>${done.toLocaleString('ru-RU')}</span></div><input type="number" min="0" value="${done}" data-stage-v12="${b.id}:${s.id}"></div>`;const total=Number(s.total||0);return `<div class="numeric-stage"><div class="stage-line"><b>${esc(s.name)}</b><span>${done.toLocaleString('ru-RU')} / ${total.toLocaleString('ru-RU')}</span></div><div class="bar"><i style="width:${pct(done,total)}%"></i></div><input type="number" min="0" max="${total}" value="${done}" data-stage-v12="${b.id}:${s.id}"></div>`}).join('')}</div>`}
  function checks(title,arr,attr,b){if(!(arr||[]).length)return'';return `<div class="boss-section"><div class="v2-kicker">${title}</div><div class="microtask-list">${arr.map(x=>`<label><input type="checkbox" ${attr}="${b.id}:${x.id}" ${x.done?'checked':''} ${b.victoryConfirmed?'disabled':''}><span>${esc(x.label)}</span></label>`).join('')}</div></div>`}
  function bossCard(b){
    const rank=b.rank==='epic'?'purple':b.rank,rew=[];if(Number(b.rewardGold||0))rew.push(`${coin()} <b>${Number(b.rewardGold)}</b>`);if(Number(b.rewardDiamonds||0))rew.push(`${gem()} <b>${Number(b.rewardDiamonds)}</b>`);
    const status=b.victoryConfirmed?'Побеждён':victoryReady(b)?'Всё готово к победе':b.deadline?bossThreat(b):'Активен';
    return `<article class="v2-card v2-span-12 boss-card ${rank||''}">
      <div class="boss-title-line">${portrait(b)}<div class="boss-title-copy"><div class="v2-kicker">${rankLabel(rank)} босс${b.run>1?` · Пришествие ${roman(b.run)}`:''}</div><h2 class="v2-title">${esc(b.title)}</h2>${b.note?`<div class="v2-sub">${esc(b.note)}</div>`:''}</div><div class="boss-actions"><button class="soft" data-edit-v12="${b.id}">⚙</button></div></div>
      <div class="boss-meta">${b.deadline?`<span>Дедлайн ${fmt(b.deadline)}</span>`:''}<span>${esc(status)}</span>${rew.length?`<span class="boss-reward-mini">${rew.join(' ')}</span>`:''}</div>
      ${numericHTML(b)}${checks('Микрозадачи',b.microtasks,'data-micro-v12',b)}${checks('Фаталити',b.final,'data-final-v12',b)}
      ${b.victoryOutcome?`<div class="victory-outcome"><div class="v2-kicker">После победы</div><p>${esc(b.victoryOutcome)}</p></div>`:''}
      ${b.goldenPrize?`<div class="golden-prize"><div class="v2-kicker">Золотой приз</div><b>★ ${esc(b.goldenPrize)}</b></div>`:''}
      ${b.victoryConfirmed?`<div class="boss-after-victory"><div class="boss-victory boss-victory-confirmed"><span>✦</span><b>ПОБЕДА!</b><small>${fmt(b.victoryDate)}</small></div><button class="second-coming" data-second-coming="${b.id}">↻ 2 ПРИШЕСТВИЕ</button></div>`:victoryReady(b)?`<button class="boss-victory-button" data-win-v12="${b.id}"><span>✦</span><b>ПОБЕДА!</b><small>Получить награду</small></button>`:`<div class="victory-locked"><small>Победа откроется, когда обязательная работа будет закрыта.</small></div>`}
    </article>`;
  }
  bossHTML=bossCard;
  battlesView=function(){return `<div class="v2-wrap"><div class="v2-row battles-title-row"><div><div class="v2-kicker">Арена</div><h1 class="v2-title">Боссы</h1></div><button class="primary" id="addBossV12">＋ Босс</button></div><div class="v2-grid">${state.bosses.map(b=>bossCard(b)).join('')}</div></div>`};

  function progressRow(s={}){return `<div class="simple-progress-row" data-stage-id="${s.id||''}"><label>Что делаем<input class="sp-name" value="${esc(s.name||'')}"></label><label>Сколько надо<input class="sp-total" type="number" min="0" value="${s.total??''}"></label><label>Сколько сделано<input class="sp-done" type="number" min="0" value="${Number(s.done||0)}"></label><button type="button" class="ghost sp-remove">×</button></div>`}
  const taskLines=a=>(a||[]).map(x=>x.label).join('\n');
  function makeTasks(text,oldArr){const old=new Map((oldArr||[]).map(x=>[x.label,x]));return String(text||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).map(label=>({id:old.get(label)?.id||uid(),label,done:!!old.get(label)?.done}))}

  function editorHTML(b={},second=false){
    const rank=second?lowerRank(b.rank):b.rank;
    const stages=second?[]:(b.stages||[]),micro=second?[]:(b.microtasks||[]),finals=second?[]:(b.final||[]);
    return `<div class="modal-head"><div><div class="v2-kicker">${second?'2 пришествие':'Настройки босса'}</div><h2>${second?esc(b.title):(b.id?'Редактировать':'Добавить босса')}</h2></div><button class="close">×</button></div><form id="bossFormV12">
      ${second?'<div class="second-coming-note">Первая победа остаётся в истории. Здесь настраивается новая, ослабленная или просто надоедливая версия босса 😈</div>':''}
      <label>Название<input name="title" required value="${esc(b.title||'')}"></label>
      <div class="boss-image-editor"><div id="bossImagePreview">${b.imageData?`<img src="${b.imageData}" alt="">`:'<span>PNG</span>'}</div><label>Картинка босса <small>PNG, будет автоматически уменьшена</small><input id="bossImageInput" type="file" accept="image/png"></label><button type="button" class="ghost" id="removeBossImage">Убрать</button></div>
      <div class="form-grid"><label>Ранг<select name="rank">${rankOrder.map(r=>`<option value="${r}" ${(rank==='epic'?'purple':rank)===r?'selected':''}>${rankLabel(r)}</option>`).join('')}</select></label><label>Дедлайн<input name="deadline" type="date" value="${second?'':(b.deadline||'')}"></label></div>
      <div class="form-section"><b>Награда за победу</b><div class="form-grid"><label>Золото<input name="rewardGold" type="number" min="0" value="${second?0:Number(b.rewardGold||0)}"></label><label>Алмазы<input name="rewardDiamonds" type="number" min="0" value="${second?0:Number(b.rewardDiamonds||0)}"></label></div></div>
      <label>Золотой приз <small>необязательно</small><input name="goldenPrize" value="${second?'':esc(b.goldenPrize||'')}"></label>
      <label>Что изменится после победы<textarea name="victoryOutcome">${second?'':esc(b.victoryOutcome||'')}</textarea></label>
      <div class="simple-progress-editor"><div class="simple-section-head"><div><b>Численный прогресс</b><small>Если работу можно посчитать.</small></div><button type="button" class="soft" id="addProgressV12">＋ численный этап</button></div><div id="progressRowsV12">${stages.map(progressRow).join('')}</div></div>
      <label>Микрозадачи <small>по одной на строку</small><textarea name="microtasks">${esc(taskLines(micro))}</textarea></label>
      <label>Фаталити <small>по одной на строку</small><textarea name="finals">${esc(taskLines(finals))}</textarea></label>
      <label>Заметка<textarea name="note">${second?'':esc(b.note||'')}</textarea></label>
      <div class="modal-actions"><button class="primary">${second?'ВОЗВРАТИТЬ ЭТУ СВОЛОЧЬ':'Сохранить'}</button>${b.id&&!second?'<button type="button" class="danger-soft" id="deleteBossV12">Удалить босса</button>':''}</div>
    </form>`;
  }

  function resizePng(file){return new Promise((resolve,reject)=>{if(!file||file.type!=='image/png')return reject(new Error('Нужен PNG'));const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const max=96,scale=Math.min(1,max/img.width,max/img.height),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale)),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);resolve(c.toDataURL('image/png'))};img.onerror=reject;img.src=fr.result};fr.onerror=reject;fr.readAsDataURL(file)});}

  function openEditor(id=null,second=false){
    const b=id?state.bosses.find(x=>x.id===id):null,base=b||{};openModal(editorHTML(base,second));let imageData=base.imageData||'';
    const rows=document.querySelector('#progressRowsV12');document.querySelector('#addProgressV12')?.addEventListener('click',()=>{rows.insertAdjacentHTML('beforeend',progressRow());rows.lastElementChild.querySelector('.sp-name').focus()});rows?.addEventListener('click',e=>{const x=e.target.closest('.sp-remove');if(x)x.closest('.simple-progress-row').remove()});
    document.querySelector('#bossImageInput')?.addEventListener('change',async e=>{try{imageData=await resizePng(e.target.files[0]);document.querySelector('#bossImagePreview').innerHTML=`<img src="${imageData}" alt="">`}catch{toast('Нужен небольшой PNG')}});
    document.querySelector('#removeBossImage')?.addEventListener('click',()=>{imageData='';document.querySelector('#bossImagePreview').innerHTML='<span>PNG</span>'});
    document.querySelector('#bossFormV12').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=b||{id:uid(),run:1,victoryHistory:[]};
      if(second){if(target.victoryConfirmed&&target.victoryDate&&!target.victoryHistory.some(v=>v.run===target.run))target.victoryHistory.push({run:target.run,date:target.victoryDate,rank:target.rank,rewardGold:Number(target.rewardGold||0),rewardDiamonds:Number(target.rewardDiamonds||0),goldenPrize:target.goldenPrize||'',outcome:target.victoryOutcome||''});target.run=Number(target.run||1)+1;target.victoryConfirmed=false;target.victoryRewardClaimed=false;target.victoryDate=null;target.status='active';}
      const oldStages=new Map((second?[]:(b?.stages||[])).map(s=>[s.id,s]));const stages=[...document.querySelectorAll('.simple-progress-row')].map(r=>{const name=r.querySelector('.sp-name').value.trim();if(!name)return null;const totalRaw=r.querySelector('.sp-total').value.trim(),id=r.dataset.stageId||uid(),prev=oldStages.get(id);return{id,name,total:totalRaw===''?null:Number(totalRaw),done:Number(r.querySelector('.sp-done').value)||0,unit:prev?.unit||'',kind:totalRaw===''?'unknown':'fixed'}}).filter(Boolean);
      Object.assign(target,{title:f.get('title'),imageData,rank:f.get('rank'),deadline:f.get('deadline')||null,rewardGold:Math.max(0,Number(f.get('rewardGold'))||0),rewardDiamonds:Math.max(0,Number(f.get('rewardDiamonds'))||0),goldenPrize:f.get('goldenPrize')||'',victoryOutcome:f.get('victoryOutcome')||'',note:f.get('note')||'',stages,microtasks:makeTasks(f.get('microtasks'),second?[]:b?.microtasks),final:makeTasks(f.get('finals'),second?[]:b?.final)});if(!b)state.bosses.push(target);save();document.querySelector('#modal').close();render();};
    document.querySelector('#deleteBossV12')?.addEventListener('click',()=>{if(confirm('Удалить босса?')){state.bosses=state.bosses.filter(x=>x.id!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  function win(b){const g=Number(b.rewardGold||0),d=Number(b.rewardDiamonds||0);openModal(`<div class="victory-modal"><button class="close">×</button><div class="victory-sigil">✦</div><div class="v2-kicker">Пришествие ${roman(b.run)} завершено</div><h2>ПОБЕДА!</h2><h3>${esc(b.title)}</h3>${b.victoryOutcome?`<div class="victory-modal-outcome"><p>${esc(b.victoryOutcome)}</p></div>`:''}<div class="victory-currency"><span>${coin()}<b>+${g}</b><small>золото</small></span><span>${gem()}<b>+${d}</b><small>алмазы</small></span></div>${b.goldenPrize?`<div class="victory-golden-prize"><small>Золотой приз</small><b>★ ${esc(b.goldenPrize)}</b></div>`:''}<button class="primary" id="confirmWinV12">Зафиксировать победу</button></div>`);document.querySelector('#confirmWinV12').onclick=()=>{const date=localISO();if(!b.victoryRewardClaimed){state.wallet.gold=Number(state.wallet.gold||0)+g;state.wallet.diamonds=Number(state.wallet.diamonds||0)+d;b.victoryRewardClaimed=true}b.victoryConfirmed=true;b.victoryDate=date;b.status='defeated';b.victoryHistory=b.victoryHistory||[];b.victoryHistory.push({run:b.run,date,rank:b.rank,rewardGold:g,rewardDiamonds:d,goldenPrize:b.goldenPrize||'',outcome:b.victoryOutcome||''});state.achievements=state.achievements||[];state.achievements.push({id:uid(),date,title:`Победа над боссом: ${b.title} · ${roman(b.run)}`,tier:b.rank==='gold'?'legendary':'epic',type:'bossVictory',bossId:b.id,bossRun:b.run,note:b.victoryOutcome||''});save();document.querySelector('#modal').close();render()};}

  const oldBind=bind;bind=function(){oldBind();document.querySelector('#addBossV12')?.addEventListener('click',()=>openEditor());document.querySelectorAll('[data-edit-v12]').forEach(x=>x.onclick=()=>openEditor(x.dataset.editV12));document.querySelectorAll('[data-second-coming]').forEach(x=>x.onclick=()=>openEditor(x.dataset.secondComing,true));document.querySelectorAll('[data-win-v12]').forEach(x=>x.onclick=()=>{const b=state.bosses.find(y=>y.id===x.dataset.winV12);if(b&&victoryReady(b))win(b)});document.querySelectorAll('[data-micro-v12]').forEach(x=>x.onchange=()=>{const[bid,id]=x.dataset.microV12.split(':'),b=state.bosses.find(y=>y.id===bid),t=b?.microtasks.find(y=>y.id===id);if(t){t.done=x.checked;save();render()}});document.querySelectorAll('[data-final-v12]').forEach(x=>x.onchange=()=>{const[bid,id]=x.dataset.finalV12.split(':'),b=state.bosses.find(y=>y.id===bid),t=b?.final.find(y=>y.id===id);if(t){t.done=x.checked;save();render()}});document.querySelectorAll('[data-stage-v12]').forEach(x=>x.onchange=()=>{const[bid,id]=x.dataset.stageV12.split(':'),b=state.bosses.find(y=>y.id===bid),s=b?.stages.find(y=>y.id===id);if(s){s.done=Math.max(0,Number(x.value)||0);save();render()}})};
  render();
})();
;
