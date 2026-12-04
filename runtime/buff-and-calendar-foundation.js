// Секции сохранены в исходном порядке выполнения. См. ARCHITECTURE.md.

/* Источник: gameplay-v18.js */
// RPG Life v18 — visible active buffs block
(function(){
  const parseDate=d=>new Date(d+'T12:00:00');
  const ageDays=(date,start)=>Math.floor((parseDate(date)-parseDate(start))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;

  function activeBuffs(date){
    const buffs=[];
    const logs=(state.practiceLogs||[]).filter(l=>l.date<=date);
    const todayLogs=logs.filter(l=>l.date===date);

    // Explicit buffs the user created.
    (state.states||[]).filter(s=>s.type==='buff').forEach(s=>{
      const title=String(s.title||'').trim();
      if(!title)return;
      const known=title.toLowerCase()==='красотка';
      buffs.push({title,note:s.note||'',effect:known?'Узнавание +4':'',kind:'explicit'});
    });

    // Automatic buffs from current game rules.
    if(['train','hof','cold'].every(id=>todayLogs.some(l=>l.practiceId===id)))
      buffs.push({title:'Утренний разгон',effect:'Энергия +5',note:'Тренировка + Хоф + закаливание сегодня',kind:'auto'});

    if(todayLogs.some(l=>l.practiceId==='kitchen-morning'))
      buffs.push({title:'Чистый старт',effect:'Вдохновение +4',note:'Утренняя кухня закрыта',kind:'auto'});

    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&ageDays(date,l.date)>=0&&ageDays(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){
      const opts=new Set(clothes.options||[]);
      if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x)))
        buffs.push({title:'Спокойная неделя',effect:'Спокойствие +5',note:'Одежда на неделю готова',kind:'auto'});
    }

    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&ageDays(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){
      const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0)),age=ageDays(date,prep.date);
      if(days>0&&age<days) buffs.push({title:'Кладовая полна, милорд',effect:'Спокойствие +4',note:`Запаса ещё примерно на ${Math.max(1,days-age)} дн.`,kind:'auto'});
    }
    return buffs;
  }

  function buffsCard(date){
    const buffs=activeBuffs(date);
    return `<article class="v2-card v2-span-12 active-buffs-card">
      <div class="v2-row"><div><div class="v2-kicker">Бафы</div><h3 class="v2-title">Что сейчас усиливает персонажа</h3></div><span class="buff-count">${buffs.length}</span></div>
      ${buffs.length?`<div class="active-buffs-grid">${buffs.map(b=>`<div class="active-buff ${b.kind}"><span class="buff-sigil">✦</span><div><b>${esc(b.title)}</b>${b.effect?`<strong>${esc(b.effect)}</strong>`:''}${b.note?`<small>${esc(b.note)}</small>`:''}</div></div>`).join('')}</div>`:`<div class="empty-buffs">Сейчас активных бафов нет. И это не минус — просто ничего дополнительного не действует.</div>`}
    </article>`;
  }

  const prevToday=todayView;
  todayView=function(){
    let html=prevToday();
    const card=buffsCard(selectedDate);
    if(html.includes('</section></div>')) html=html.replace('</section></div>',card+'</section></div>');
    else html+=card;
    return html;
  };

  render();
})();

;

/* Источник: gameplay-v19.js */
// RPG Life v19 — active effects vs buff compendium + wallet in treasury
(function(){
  const parseDate=d=>new Date(d+'T12:00:00');
  const ageDays=(date,start)=>Math.floor((parseDate(date)-parseDate(start))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;
  const coin=()=>'<span class="currency-icon coin-icon" aria-hidden="true">G</span>';
  const gem=()=>'<span class="currency-icon diamond-icon" aria-hidden="true">D</span>';

  function automaticStatus(date){
    const active=new Set();
    const logs=(state.practiceLogs||[]).filter(l=>l.date<=date);
    const todayLogs=logs.filter(l=>l.date===date);
    if(['train','hof','cold'].every(id=>todayLogs.some(l=>l.practiceId===id)))active.add('morning-boost');
    if(todayLogs.some(l=>l.practiceId==='kitchen-morning'))active.add('clean-start');
    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&ageDays(date,l.date)>=0&&ageDays(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){const opts=new Set(clothes.options||[]);if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x)))active.add('calm-week')}
    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&ageDays(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0)),age=ageDays(date,prep.date);if(days>0&&age<days)active.add('pantry-full')}
    return active;
  }

  const builtins=[
    {id:'morning-boost',title:'Утренний разгон',description:'Тело и нервная система получили полный утренний запуск. Это не обязательная серия — просто сильное сочетание, когда оно случилось.',condition:'В один день отмечены тренировка, Хоф и закаливание.',effect:'Энергия +5'},
    {id:'clean-start',title:'Чистый старт',description:'Быт не висит фоновым хвостом с самого утра, поэтому голове легче переключиться на своё.',condition:'Отмечена практика «Уборка кухни утром».',effect:'Вдохновение +4'},
    {id:'calm-week',title:'Спокойная неделя',description:'Одежда на ближайшие дни уже подготовлена, и одна регулярная бытовая забота временно снята с головы.',condition:'Комплект одежды на неделю выстиран, поглажен и развешен.',effect:'Спокойствие +5'},
    {id:'pantry-full',title:'Кладовая полна, милорд',description:'Еда на несколько дней уже существует. Меньше фоновых решений и меньше риска внезапно обнаружить голодного персонажа у пустого холодильника.',condition:'Есть действующий запас заготовленных обедов.',effect:'Спокойствие +4'},
    {id:'pretty',title:'Красотка',description:'Внешний образ сейчас особенно хорошо совпадает с ощущением себя. Это усилитель Узнавания, а не оценка внешности.',condition:'Баф «Красотка» активирован в состояниях персонажа.',effect:'Узнавание +4'}
  ];

  function compendium(date){
    const auto=automaticStatus(date);
    const explicit=(state.states||[]).filter(s=>s.type==='buff');
    const explicitNames=new Set(explicit.map(s=>String(s.title||'').trim().toLowerCase()));
    const cards=builtins.map(b=>({...b,active:b.id==='pretty'?explicitNames.has('красотка'):auto.has(b.id)}));
    explicit.filter(s=>String(s.title||'').trim()&&String(s.title||'').trim().toLowerCase()!=='красотка').forEach(s=>{
      cards.push({id:'state-'+s.id,title:s.title,description:s.note||'Пользовательский комплексный баф.',condition:'Активирован вручную в состояниях персонажа.',effect:s.strength?String(s.strength):'',active:true,user:true});
    });
    return cards;
  }

  function buffCompendiumCard(date){
    const cards=compendium(date);
    return `<article class="v2-card v2-span-12 buff-compendium-card">
      <div class="v2-row"><div><div class="v2-kicker">Бафы</div><h3 class="v2-title">Комплексные состояния</h3><div class="v2-sub">Не список обязанностей, а известные персонажу сочетания и состояния.</div></div><span class="buff-count">${cards.filter(x=>x.active).length} актив.</span></div>
      <div class="buff-compendium-grid">${cards.map(b=>`<div class="buff-book-card ${b.active?'active':'inactive'}"><div class="buff-book-head"><span class="buff-sigil">✦</span><div><b>${esc(b.title)}</b><small>${b.active?'Сейчас активно':'Сейчас не действует'}</small></div></div><p>${esc(b.description)}</p><div class="buff-book-rule"><small>Условие</small><span>${esc(b.condition)}</span></div>${b.effect?`<div class="buff-book-effect"><small>Эффект</small><strong>${esc(b.effect)}</strong></div>`:''}</div>`).join('')}</div>
    </article>`;
  }

  // The previous v18 card is useful, but it is an effect ledger, not the buff catalogue.
  const prevToday=todayView;
  todayView=function(){
    let html=prevToday();
    html=html.replace('<div class="v2-kicker">Бафы</div><h3 class="v2-title">Что сейчас усиливает персонажа</h3>','<div class="v2-kicker">Активные эффекты</div><h3 class="v2-title">Что сейчас действует на персонажа</h3>');
    const catalogue=buffCompendiumCard(selectedDate);
    if(html.includes('</section></div>'))html=html.replace('</section></div>',catalogue+'</section></div>');
    else html+=catalogue;
    return html;
  };

  // Treasury must show what can actually be spent before showing prices.
  const prevRewards=rewardsView;
  rewardsView=function(){
    let html=prevRewards();
    const wallet=`<section class="treasury-wallet"><div><div class="v2-kicker">Кошелёк</div><h2>На руках</h2></div><div class="treasury-wallet-values"><div>${coin()}<span><b>${Number(state.wallet?.gold||0).toLocaleString('ru-RU')}</b><small>золото</small></span></div><div>${gem()}<span><b>${Number(state.wallet?.diamonds||0).toLocaleString('ru-RU')}</b><small>алмазы</small></span></div></div></section>`;
    const anchor='<h1 class="v2-title">Сокровищница</h1>';
    if(html.includes(anchor))html=html.replace(anchor,anchor+wallet);else html=wallet+html;
    return html;
  };

  render();
})();
;

/* Источник: gameplay-v20.js */
// RPG Life v20 — editable complex buffs + buff page + calendar cleanup
(function(){
  const resourceMeta20={inspiration:{name:'Вдохновение',icon:'✦'},calm:{name:'Спокойствие',icon:'☾'},energy:{name:'Энергия',icon:'⚡'},recognition:{name:'Узнавание',icon:'◈'}};
  const coin20=()=>'<span class="currency-icon coin-icon" aria-hidden="true">G</span>';
  const gem20=()=>'<span class="currency-icon diamond-icon" aria-hidden="true">D</span>';
  const parse20=d=>new Date(d+'T12:00:00');
  const age20=(date,start)=>Math.floor((parse20(date)-parse20(start))/86400000);
  const clamp20=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));

  state.buffDefinitions=state.buffDefinitions||[];
  state.buffClaims=state.buffClaims||[];
  const builtinSeed=[
    {id:'buff-morning-boost',title:'Утренний разгон',description:'Полный телесный запуск утра.',mode:'all',practiceIds:['train','hof','cold'],windowDays:1,resourceEffects:{energy:5},rewardGold:0,rewardDiamonds:0,manual:false},
    {id:'buff-clean-start',title:'Чистый старт',description:'Бытовой хвост снят с утра.',mode:'all',practiceIds:['kitchen-morning'],windowDays:1,resourceEffects:{inspiration:4},rewardGold:0,rewardDiamonds:0,manual:false},
    {id:'buff-pretty',title:'Красотка',description:'Внешний образ особенно хорошо совпадает с ощущением себя.',mode:'manual',practiceIds:[],windowDays:1,resourceEffects:{recognition:4},rewardGold:0,rewardDiamonds:0,manual:true},
    {id:'buff-clean-line',title:'Чистая полоса',description:'Длинный период без алкоголя. Награда может быть редкой и системной.',mode:'manual',practiceIds:[],windowDays:14,resourceEffects:{},rewardGold:0,rewardDiamonds:1,manual:true}
  ];
  builtinSeed.forEach(seed=>{if(!state.buffDefinitions.some(b=>b.id===seed.id))state.buffDefinitions.push(seed)});
  (state.buffDefinitions||[]).forEach(b=>{b.practiceIds=b.practiceIds||[];b.resourceEffects=b.resourceEffects||{};if(b.windowDays===undefined)b.windowDays=1;if(b.rewardGold===undefined)b.rewardGold=0;if(b.rewardDiamonds===undefined)b.rewardDiamonds=0;if(!b.mode)b.mode='all'});
  save();


  function buffActive(b,date){
    if(b.mode==='manual')return (state.states||[]).some(s=>s.type==='buff'&&(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()));
    const ids=b.practiceIds||[];if(!ids.length)return false;
    const days=Math.max(1,Number(b.windowDays||1));
    const active=id=>(state.practiceLogs||[]).some(l=>l.practiceId===id&&l.date<=date&&age20(date,l.date)>=0&&age20(date,l.date)<days);
    return b.mode==='any'?ids.some(active):ids.every(active);
  }
  function buffEffectText(b){const bits=[];Object.entries(resourceMeta20).forEach(([k,m])=>{const n=Number(b.resourceEffects?.[k]||0);if(n)bits.push(`${m.name} ${n>0?'+':''}${n}`)});if(Number(b.rewardGold||0))bits.push(`${Number(b.rewardGold)} золота`);if(Number(b.rewardDiamonds||0))bits.push(`${Number(b.rewardDiamonds)} алм.`);return bits.join(' · ')||'без численного эффекта'}
  function conditionText(b){if(b.mode==='manual')return'Ручная активация';const names=(b.practiceIds||[]).map(id=>state.practices.find(p=>p.id===id)?.name||'удалённая практика');return `${b.mode==='any'?'Любая':'Все'}: ${names.join(', ')||'практики не выбраны'} · окно ${Math.max(1,Number(b.windowDays||1))} дн.`}

  function buffsView20(){
    const rows=(state.buffDefinitions||[]).map(b=>{const active=buffActive(b,selectedDate);return `<article class="buff-editor-card ${active?'active':''}"><div class="buff-editor-head"><div><span class="buff-status">${active?'✦ АКТИВЕН':'○ не активен'}</span><h3>${esc(b.title)}</h3></div><button class="soft" data-edit-buff20="${b.id}">⚙</button></div><p>${esc(b.description||'')}</p><div class="buff-facts"><div><small>Условие</small><span>${esc(conditionText(b))}</span></div><div><small>Эффект / награда</small><strong>${esc(buffEffectText(b))}</strong></div></div></article>`}).join('');
    return `<div class="v2-wrap"><div class="v2-row"><div><div class="v2-kicker">Конструктор</div><h1 class="v2-title">Бафы</h1><div class="v2-sub">Многокомпонентные состояния, которые ты собираешь сама из практик и условий.</div></div><button class="primary" id="addBuff20">＋ Баф</button></div><div class="buff-page-grid">${rows||'<div class="v2-card">Пока бафов нет.</div>'}</div></div>`;
  }

  function buffForm20(b={}){
    const fx=b.resourceEffects||{},selected=new Set(b.practiceIds||[]);
    return `<div class="modal-head"><div><div class="v2-kicker">Конструктор бафа</div><h2>${b.id?'Изменить':'Новый баф'}</h2></div><button class="close">×</button></div><form id="buffForm20"><label>Название<input name="title" required value="${esc(b.title||'')}"></label><label>Описание<textarea name="description">${esc(b.description||'')}</textarea></label><label>Как активируется<select name="mode"><option value="all" ${b.mode==='all'?'selected':''}>Все связанные практики</option><option value="any" ${b.mode==='any'?'selected':''}>Любая из связанных практик</option><option value="manual" ${b.mode==='manual'?'selected':''}>Вручную</option></select></label><label>Окно условия, дней<input name="windowDays" type="number" min="1" max="365" value="${Math.max(1,Number(b.windowDays||1))}"><small>1 = в один день; 7 = достаточно, чтобы условия случились за последние 7 дней.</small></label><fieldset class="buff-practice-picker"><legend>Связанные практики</legend>${(state.practices||[]).map(p=>`<label><input type="checkbox" name="practiceId" value="${p.id}" ${selected.has(p.id)?'checked':''}><span>${esc(p.name)}</span></label>`).join('')||'<small>Сначала создай практики.</small>'}</fieldset><div class="form-section"><b>Влияние на ресурсы</b>${Object.entries(resourceMeta20).map(([k,m])=>`<div class="weight-row"><span>${m.icon} ${m.name}</span><input name="resource_${k}" type="number" min="-20" max="20" value="${Number(fx[k]||0)}"></div>`).join('')}</div><div class="form-section"><b>Награда при срабатывании</b><div class="form-grid"><label>${coin20()} Золото<input name="rewardGold" type="number" min="0" value="${Number(b.rewardGold||0)}"></label><label>${gem20()} Алмазы<input name="rewardDiamonds" type="number" min="0" value="${Number(b.rewardDiamonds||0)}"></label></div><small>Награда выдаётся один раз на дату активации, не при каждой перерисовке страницы.</small></div><div class="modal-actions"><button class="primary">Сохранить</button>${b.id?`<button type="button" class="danger-soft" id="deleteBuff20">Удалить</button>`:''}</div></form>`;
  }
  function openBuff20(id=null){
    const b=id?state.buffDefinitions.find(x=>x.id===id):null;openModal(buffForm20(b||{}));
    document.querySelector('#buffForm20').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=b||{id:uid()},fx={};Object.keys(resourceMeta20).forEach(k=>{const n=clamp20(f.get('resource_'+k));if(n)fx[k]=n});Object.assign(target,{title:String(f.get('title')||'').trim(),description:f.get('description')||'',mode:f.get('mode'),windowDays:Math.max(1,Math.min(365,Number(f.get('windowDays'))||1)),practiceIds:f.getAll('practiceId'),resourceEffects:fx,rewardGold:Math.max(0,Math.round(Number(f.get('rewardGold'))||0)),rewardDiamonds:Math.max(0,Math.round(Number(f.get('rewardDiamonds'))||0))});if(!b)state.buffDefinitions.push(target);save();document.querySelector('#modal').close();render()};
    document.querySelector('#deleteBuff20')?.addEventListener('click',()=>{if(confirm('Удалить баф?')){state.buffDefinitions=state.buffDefinitions.filter(x=>x.id!==b.id);state.states=(state.states||[]).filter(s=>s.buffId!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  // Add reverse links to the latest practice editor without replacing its save logic.



  // Calendar detail: explicit cleanup controls for mistakes during testing and later use.
  function calendarCleanup20(date){
    const pl=(state.practiceLogs||[]).filter(l=>l.date===date),cl=(state.creativeLogs||[]).filter(l=>l.date===date),al=(state.achievements||[]).filter(a=>a.date===date);
    if(!pl.length&&!cl.length&&!al.length)return'';
    return `<div class="calendar-cleanup"><div class="v2-row"><div><div class="v2-kicker">Правка дня</div><b>Удалить ошибочную запись</b></div>${pl.length+cl.length>1?`<button class="danger-soft" data-clear-day20="${date}">Очистить события дня</button>`:''}</div>${pl.map(l=>{const p=state.practices.find(x=>x.id===l.practiceId);return `<div><span>${esc(p?.name||'Практика')}</span><button data-del-practice-cal20="${l.id}">×</button></div>`}).join('')}${cl.map(l=>{const line=state.creativeLines.find(x=>x.id===l.lineId);return `<div><span>${esc(line?.title||'Творчество')} · ${esc(l.type||'')}</span><button data-del-creative-cal20="${l.id}">×</button></div>`}).join('')}${al.map(a=>`<div><span>✦ ${esc(a.title)}</span><button data-del-ach20="${a.id}">×</button></div>`).join('')}</div>`;
  }
  const prevYear20=yearView;
  yearView=function(){let html=prevYear20();const add=calendarCleanup20(selectedDate);if(add)html=html.replace('</div></div>',add+'</div></div>');return html};

  // Move complex buff catalogue off the home page; keep only active-effects ledger there.
  const prevToday20=todayView;
  todayView=function(){let html=prevToday20();html=html.replace(/<article class="v2-card v2-span-12 buff-compendium-card">[\s\S]*?<\/article>/,'');return html};

  // Full render map with Buffs as a real page.
  render=function(){document.querySelectorAll('[data-nav]').forEach(x=>x.classList.toggle('active',x.dataset.nav===view));document.querySelector('#app').innerHTML=({today:todayView,branches:branchesView,battles:battlesView,rewards:rewardsView,buffs:buffsView20,memory:memoryView,year:yearView}[view]||todayView)();bind()};
  const prevBind20=bind;
  bind=function(){prevBind20();document.querySelector('#addBuff20')?.addEventListener('click',()=>openBuff20());document.querySelectorAll('[data-edit-buff20]').forEach(b=>b.onclick=()=>openBuff20(b.dataset.editBuff20));document.querySelectorAll('[data-del-practice-cal20]').forEach(b=>b.onclick=()=>deleteLog(b.dataset.delPracticeCal20));document.querySelectorAll('[data-del-creative-cal20]').forEach(b=>b.onclick=()=>{if(confirm('Удалить запись?')){state.creativeLogs=state.creativeLogs.filter(x=>x.id!==b.dataset.delCreativeCal20);save();render()}});document.querySelectorAll('[data-del-ach20]').forEach(b=>b.onclick=()=>{if(confirm('Удалить отметку из Памяти и календаря?')){state.achievements=state.achievements.filter(x=>x.id!==b.dataset.delAch20);save();render()}});document.querySelectorAll('[data-clear-day20]').forEach(b=>b.onclick=()=>{if(!confirm('Удалить все обычные и творческие записи этого дня?'))return;const d=b.dataset.clearDay20;(state.practiceLogs||[]).filter(l=>l.date===d).forEach(l=>{const reward=Math.max(0,Number(l.rewardGoldGranted||0));if(reward)state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)-reward);bankRemoveByRef(l.id)});state.practiceLogs=state.practiceLogs.filter(l=>l.date!==d);state.creativeLogs=state.creativeLogs.filter(l=>l.date!==d);save();render()})};
  render();
})();

;

/* Источник: gameplay-v22.js */
// RPG Life v22 — usability pass without changing core philosophy
(function(){
  const resourceMeta22={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  const branchNames22=()=>typeof practiceBranches!=='undefined'?practiceBranches:(typeof branchMeta!=='undefined'?branchMeta:{});
  const parse22=d=>new Date(d+'T12:00:00');
  const age22=(date,start)=>Math.floor((parse22(date)-parse22(start))/86400000);
  const signed22=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  const pct22=(a,b)=>b?Math.max(0,Math.min(100,Number(a||0)/Number(b)*100)):0;
  const rankLabel22=r=>({gray:'Серый',green:'Зелёный',blue:'Синий',purple:'Фиолетовый',gold:'Золотой',epic:'Фиолетовый'})[r]||r||'Без ранга';
  const coin22=()=>'<span class="currency-icon coin-icon" aria-hidden="true">G</span>';
  const gem22=()=>'<span class="currency-icon diamond-icon" aria-hidden="true">D</span>';

  state.buffDefinitions=state.buffDefinitions||[];
  state.buffClaims=state.buffClaims||[];
  state.wallet=state.wallet||{gold:0,diamonds:0};
  (state.buffDefinitions||[]).forEach(b=>{b.practiceIds=b.practiceIds||[];b.resourceEffects=b.resourceEffects||{};b.imageData=b.imageData||''});
  save();

  function buffActive22(b,date){
    if(b.mode==='manual')return (state.states||[]).some(s=>s.type==='buff'&&(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()));
    const ids=b.practiceIds||[];if(!ids.length)return false;
    const days=Math.max(1,Number(b.windowDays||1));
    const hit=id=>(state.practiceLogs||[]).some(l=>l.practiceId===id&&l.date<=date&&age22(date,l.date)>=0&&age22(date,l.date)<days);
    return b.mode==='any'?ids.some(hit):ids.every(hit);
  }
  function buffEffectText22(b){
    const bits=[];
    Object.entries(resourceMeta22).forEach(([k,m])=>{const n=Number(b.resourceEffects?.[k]||0);if(n)bits.push(`${m.name} ${n>0?'+':''}${n}`)});
    if(Number(b.rewardGold||0))bits.push(`${Number(b.rewardGold)} золота`);
    if(Number(b.rewardDiamonds||0))bits.push(`${Number(b.rewardDiamonds)} алм.`);
    return bits.join(' · ')||'без численного эффекта';
  }
  function conditionText22(b){
    if(b.mode==='manual')return 'Ручная активация';
    const names=(b.practiceIds||[]).map(id=>state.practices.find(p=>p.id===id)?.name).filter(Boolean);
    return `${b.mode==='any'?'Любая':'Все'}: ${names.join(', ')||'практики не выбраны'} · ${Math.max(1,Number(b.windowDays||1))} дн.`;
  }
  function buffThumb22(b){return `<div class="buff-thumb22">${b.imageData?`<img src="${b.imageData}" alt="">`:'✦'}</div>`}
  function localDate22(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
  function rewardManual22(b,date){
    const key=`${b.id}:${date}`;if(state.buffClaims.some(x=>x.key===key))return;
    const gold=Math.max(0,Number(b.rewardGold||0)),diamonds=Math.max(0,Number(b.rewardDiamonds||0));
    state.wallet.gold=Number(state.wallet.gold||0)+gold;state.wallet.diamonds=Number(state.wallet.diamonds||0)+diamonds;
    state.buffClaims.push({id:uid(),key,buffId:b.id,date,gold,diamonds});
  }

  function buffsView22(){
    const cards=(state.buffDefinitions||[]).map(b=>{
      const active=buffActive22(b,selectedDate);
      return `<article class="buff-card22 ${active?'active':''}">${buffThumb22(b)}<div class="buff-card-main22"><div class="buff-card-head22"><div><span class="buff-status22">${active?'✦ Активен':'○ Не активен'}</span><h3>${esc(b.title)}</h3></div><div class="buff-card-actions22">${b.mode==='manual'?`<button class="${active?'ghost':'primary'}" data-toggle-buff22="${b.id}">${active?'Снять':'Активировать'}</button>`:''}<button class="soft" data-edit-buff22="${b.id}" aria-label="Редактировать">⚙</button></div></div>${b.description?`<p>${esc(b.description)}</p>`:''}<div class="buff-rule22">${esc(conditionText22(b))}</div><div class="buff-effect22">${esc(buffEffectText22(b))}</div></div></article>`;
    }).join('');
    return `<div class="v2-wrap"><div class="v2-row"><div><div class="v2-kicker">Конструктор</div><h1 class="v2-title">Бафы</h1><div class="v2-sub">Собирай комплексные состояния из уже созданных практик — без простыни всех галочек.</div></div><button class="primary" id="addBuff22">＋ Баф</button></div><div class="buff-page-grid22">${cards||'<div class="v2-card">Пока бафов нет.</div>'}</div></div>`;
  }

  function practiceGroup22(p){
    const keys=Object.keys(p.branches||{}).filter(k=>Number(p.branches[k]||0)>0);
    if(!keys.length)return 'other';
    return keys.sort((a,b)=>Number(p.branches[b]||0)-Number(p.branches[a]||0))[0];
  }
  function practicePickerOptions22(selected){
    const meta=branchNames22(),groups={};
    (state.practices||[]).filter(p=>!selected.has(p.id)).forEach(p=>{const k=practiceGroup22(p);(groups[k] ||= []).push(p)});
    const ordered=Object.entries(groups).sort(([a],[b])=>(meta[a]?.name||a).localeCompare(meta[b]?.name||b,'ru'));
    return `<option value="">Выбрать практику…</option>${ordered.map(([k,ps])=>`<optgroup label="${esc(meta[k]?.name||'Другое')}">${ps.sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</optgroup>`).join('')}`;
  }
  function selectedChips22(ids){
    const rows=ids.map(id=>state.practices.find(p=>p.id===id)).filter(Boolean);
    return rows.length?rows.map(p=>`<span class="practice-chip22" data-chip22="${p.id}">${esc(p.name)} <button type="button" data-remove-practice22="${p.id}" aria-label="Убрать">×</button></span>`).join(''):'<span class="practice-chip22 empty">Пока ничего не выбрано</span>';
  }
  function resizeImage22(file){
    return new Promise((resolve,reject)=>{if(!file||file.type!=='image/png')return reject(new Error('Нужен PNG'));const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const max=160,scale=Math.min(1,max/img.width,max/img.height),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale)),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);resolve(c.toDataURL('image/png'))};img.onerror=reject;img.src=fr.result};fr.onerror=reject;fr.readAsDataURL(file)});
  }
  function buffForm22(b={}){
    const fx=b.resourceEffects||{},mode=b.mode||'all';
    return `<div class="modal-head"><div><div class="v2-kicker">Конструктор бафа</div><h2>${b.id?'Изменить':'Новый баф'}</h2></div><button class="close">×</button></div><form id="buffForm22">
      <label>Название<input name="title" required value="${esc(b.title||'')}"></label>
      <label>Описание<textarea name="description">${esc(b.description||'')}</textarea></label>
      <div class="buff-image-editor22"><div id="buffImagePreview22">${buffThumb22(b)}</div><div class="buff-image-actions22"><label class="soft">PNG<input id="buffImageInput22" type="file" accept="image/png"></label>${b.imageData?'<button type="button" class="ghost" id="removeBuffImage22">Убрать картинку</button>':''}<small>Маленький портрет бафа — как у босса.</small></div></div>
      <section class="buff-editor-section22"><header><div><h3>Когда срабатывает</h3><small>Выбери принцип и нужные практики.</small></div></header>
        <div class="buff-mode-switch"><label><input type="radio" name="mode" value="all" ${mode==='all'?'checked':''}><span>Все практики</span></label><label><input type="radio" name="mode" value="any" ${mode==='any'?'checked':''}><span>Любая практика</span></label><label><input type="radio" name="mode" value="manual" ${mode==='manual'?'checked':''}><span>Вручную</span></label></div>
        <label>Окно условия, дней<input name="windowDays" type="number" min="1" max="365" value="${Math.max(1,Number(b.windowDays||1))}"></label>
        <div id="selectedPractices22" class="selected-practices22"></div>
        <div class="practice-picker22"><select id="practiceSelect22"></select><button type="button" class="soft" id="addPracticeToBuff22">＋ Добавить</button></div>
      </section>
      <section class="buff-editor-section22"><header><div><h3>Что даёт</h3><small>Эффекты складываются с другими активными влияниями.</small></div></header>${Object.entries(resourceMeta22).map(([k,m])=>`<div class="weight-row"><span>${m.icon} ${m.name}</span><input name="resource_${k}" type="number" min="-20" max="20" value="${Number(fx[k]||0)}"></div>`).join('')}</section>
      <section class="buff-editor-section22"><header><div><h3>Награда</h3><small>Можно оставить нули.</small></div></header><div class="form-grid"><label>${coin22()} Золото<input name="rewardGold" type="number" min="0" value="${Number(b.rewardGold||0)}"></label><label>${gem22()} Алмазы<input name="rewardDiamonds" type="number" min="0" value="${Number(b.rewardDiamonds||0)}"></label></div></section>
      <div class="modal-actions">${b.id?'<button type="button" class="danger-soft" id="deleteBuff22">Удалить</button>':''}<button class="primary">Сохранить</button></div>
    </form>`;
  }
  function openBuff22(id=null){
    const b=id?state.buffDefinitions.find(x=>x.id===id):null,selected=new Set(b?.practiceIds||[]);let imageData=b?.imageData||'';
    openModal(buffForm22(b||{}));
    const chips=document.querySelector('#selectedPractices22'),select=document.querySelector('#practiceSelect22');
    const syncPicker=()=>{chips.innerHTML=selectedChips22([...selected]);select.innerHTML=practicePickerOptions22(selected)};syncPicker();
    document.querySelector('#addPracticeToBuff22').onclick=()=>{if(select.value){selected.add(select.value);syncPicker()}};
    chips.onclick=e=>{const x=e.target.closest('[data-remove-practice22]');if(x){selected.delete(x.dataset.removePractice22);syncPicker()}};
    document.querySelector('#buffImageInput22')?.addEventListener('change',async e=>{try{imageData=await resizeImage22(e.target.files[0]);document.querySelector('#buffImagePreview22').innerHTML=`<div class="buff-thumb22"><img src="${imageData}" alt=""></div>`}catch{toast('Нужен PNG')}});
    document.querySelector('#removeBuffImage22')?.addEventListener('click',()=>{imageData='';document.querySelector('#buffImagePreview22').innerHTML='<div class="buff-thumb22">✦</div>'});
    document.querySelector('#buffForm22').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=b||{id:uid()},fx={};Object.keys(resourceMeta22).forEach(k=>{const n=signed22(f.get('resource_'+k));if(n)fx[k]=n});Object.assign(target,{title:String(f.get('title')||'').trim(),description:f.get('description')||'',imageData,mode:f.get('mode')||'all',windowDays:Math.max(1,Math.min(365,Number(f.get('windowDays'))||1)),practiceIds:[...selected],resourceEffects:fx,rewardGold:Math.max(0,Math.round(Number(f.get('rewardGold'))||0)),rewardDiamonds:Math.max(0,Math.round(Number(f.get('rewardDiamonds'))||0))});if(!b)state.buffDefinitions.push(target);save();document.querySelector('#modal').close();render()};
    document.querySelector('#deleteBuff22')?.addEventListener('click',()=>{if(confirm('Удалить баф?')){state.buffDefinitions=state.buffDefinitions.filter(x=>x.id!==b.id);state.states=(state.states||[]).filter(s=>s.buffId!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  /* Resources: practice effects + active editable buffs, baseline zero. */
  function practiceEffects22(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0};
    (state.practices||[]).forEach(p=>{
      const days=Math.max(1,Number(p.resourceEffectDays||1));
      const hit=(state.practiceLogs||[]).some(l=>l.practiceId===p.id&&l.date<=date&&age22(date,l.date)>=0&&age22(date,l.date)<days);
      if(!hit)return;Object.keys(out).forEach(k=>out[k]+=Number(p.resourceEffects?.[k]||0));
    });
    return out;
  }
  function buffEffects22(date){const out={inspiration:0,calm:0,energy:0,recognition:0};(state.buffDefinitions||[]).filter(b=>buffActive22(b,date)).forEach(b=>Object.keys(out).forEach(k=>out[k]+=Number(b.resourceEffects?.[k]||0)));return out}
  function resourceCard22(date){
    const p=practiceEffects22(date),b=buffEffects22(date);
    return `<article class="v2-card v2-span-12 resources-card signed-resources"><div class="v2-row"><div><div class="v2-kicker">Ресурсы</div><h3 class="v2-title">Состояние сейчас</h3></div><small class="v2-sub">сумма действующих эффектов</small></div><div class="resource-grid resource-grid-v7">${Object.entries(resourceMeta22).map(([k,m])=>{const v=signed22(p[k]+b[k]),left=((v+20)/40)*100;return `<div class="resource-item resource-${k}"><div class="resource-line"><span>${m.icon} ${m.name}</span><b class="resource-number">${v>0?'+':''}${v}</b></div><div class="signed-bar"><span class="zero-mark"></span><i class="resource-dot" style="left:${left}%"></i></div><small>−20 <em>0</em> +20</small>${p[k]||b[k]?`<div class="resource-delta">${p[k]?`практики ${p[k]>0?'+':''}${p[k]}`:''}${p[k]&&b[k]?' · ':''}${b[k]?`бафы ${b[k]>0?'+':''}${b[k]}`:''}</div>`:''}</div>`}).join('')}</div></article>`;
  }
  function activeBuffShowcase22(date){
    const active=(state.buffDefinitions||[]).filter(b=>buffActive22(b,date));if(!active.length)return'';
    return `<article class="v2-card v2-span-12"><div class="v2-kicker">Активные бафы</div><div class="active-buff-showcase22">${active.map(b=>`<div class="active-buff-mini22">${buffThumb22(b)}<div><b>${esc(b.title)}</b><small>${esc(buffEffectText22(b))}</small></div></div>`).join('')}</div></article>`;
  }
  const todayBefore22=todayView;
  todayView=function(){let html=todayBefore22();html=html.replace(/<article class="v2-card v2-span-12 resources-card[\s\S]*?<\/article>/,resourceCard22(selectedDate));html=html.replace(/<article class="v2-card v2-span-12 buff-compendium-card">[\s\S]*?<\/article>/,'');const showcase=activeBuffShowcase22(selectedDate);if(showcase&&html.includes('</section></div>'))html=html.replace('</section></div>',showcase+'</section></div>');return html};

  /* Arena: compact cards, collapsible checklists, progress editing on demand. */
  function bossPortrait22(b){return b.imageData?`<img class="boss-portrait" src="${b.imageData}" alt="">`:'<div class="boss-portrait boss-portrait-empty">⚔</div>'}
  function numeric22(b){if(!(b.stages||[]).length)return'';return `<div class="boss-section"><div class="v2-kicker">Численный прогресс</div>${b.stages.map(s=>{const done=Number(s.done||0),total=s.total===null?null:Number(s.total||0);return `<div class="boss-progress-row22"><div class="boss-progress-head22"><b>${esc(s.name)}</b><button class="progress-edit22" data-stage-edit22="${b.id}:${s.id}">${done.toLocaleString('ru-RU')}${total===null?'':` / ${total.toLocaleString('ru-RU')}`}</button></div>${total!==null?`<div class="bar"><i style="width:${pct22(done,total)}%"></i></div>`:''}</div>`}).join('')}</div>`}
  function collapseChecks22(title,arr,attr,b,open=false){if(!(arr||[]).length)return'';const done=arr.filter(x=>x.done).length;return `<details class="boss-collapse22" ${open?'open':''}><summary>${title}<span>${done}/${arr.length} ▾</span></summary><div class="microtask-list">${arr.map(x=>`<label><input type="checkbox" ${attr}="${b.id}:${x.id}" ${x.done?'checked':''} ${b.victoryConfirmed?'disabled':''}><span>${esc(x.label)}</span></label>`).join('')}</div></details>`}
  function victoryReady22(b){const stages=(b.stages||[]).every(s=>s.total===null||Number(s.done||0)>=Number(s.total||0)),micro=!(b.microtasks||[]).length||(b.microtasks||[]).every(x=>x.done),fin=!(b.final||[]).length||(b.final||[]).every(x=>x.done),work=(b.stages||[]).length||(b.microtasks||[]).length||(b.final||[]).length;return !!work&&stages&&micro&&fin&&!b.victoryConfirmed}
  function bossCard22(b){
    const rank=b.rank==='epic'?'purple':b.rank,ready=victoryReady22(b),rew=[];if(Number(b.rewardGold||0))rew.push(`${coin22()} ${Number(b.rewardGold)}`);if(Number(b.rewardDiamonds||0))rew.push(`${gem22()} ${Number(b.rewardDiamonds)}`);
    return `<article class="v2-card boss-card boss-card22 ${rank||''}"><div class="boss-title-line">${bossPortrait22(b)}<div class="boss-title-copy"><div class="v2-kicker">${rankLabel22(rank)} босс${Number(b.run||1)>1?` · Пришествие ${Number(b.run)}`:''}</div><h2 class="v2-title">${esc(b.title)}</h2>${b.note?`<div class="v2-sub">${esc(b.note)}</div>`:''}</div><div class="boss-actions"><button class="soft" data-edit-v12="${b.id}">⚙</button></div></div><div class="boss-meta">${b.deadline?`<span>Дедлайн ${fmt(b.deadline)}</span>`:''}<span>${ready?'Всё готово к победе':'Активен'}</span>${rew.length?`<span>${rew.join(' · ')}</span>`:''}</div>${numeric22(b)}${collapseChecks22('Микрозадачи',b.microtasks,'data-micro-v12',b)}${collapseChecks22('Фаталити',b.final,'data-final-v12',b)}${b.victoryOutcome?`<details class="boss-collapse22 boss-outcome-collapse22"><summary>После победы <span>▾</span></summary><p>${esc(b.victoryOutcome)}</p></details>`:''}${b.goldenPrize?`<div class="golden-prize"><div class="v2-kicker">Золотой приз</div><b>★ ${esc(b.goldenPrize)}</b></div>`:''}${ready?`<button class="boss-victory-button" data-win-v12="${b.id}"><span>✦</span><b>ПОБЕДА!</b><small>Получить награду</small></button>`:'<div class="victory-locked"><small>Победа откроется, когда обязательная работа будет закрыта.</small></div>'}</article>`;
  }
  function defeatedRow22(b){return `<div class="defeated-boss-row22">${bossPortrait22(b)}<div><b>${esc(b.title)}</b><small>${b.victoryDate?`Победа ${fmt(b.victoryDate)}`:'Побеждён'} · ${rankLabel22(b.rank==='epic'?'purple':b.rank)}</small></div><button class="second-coming" data-second-coming="${b.id}">↻ ${Number(b.run||1)+1}</button></div>`}
  battlesView=function(){const active=(state.bosses||[]).filter(b=>!b.victoryConfirmed),dead=(state.bosses||[]).filter(b=>b.victoryConfirmed);return `<div class="v2-wrap"><div class="v2-row battles-title-row"><div><div class="v2-kicker">Арена</div><h1 class="v2-title">Боссы</h1></div><button class="primary" id="addBossV12">＋ Босс</button></div>${active.length?`<div class="arena-active-grid22">${active.map(b=>bossCard22(b)).join('')}</div>`:'<div class="v2-card empty-v2">Активных боссов сейчас нет.</div>'}${dead.length?`<div class="arena-section-head22"><div><div class="v2-kicker">История побед</div><h2>Побеждённые</h2></div><span>${dead.length}</span></div><div class="arena-defeated22">${dead.map(defeatedRow22).join('')}</div>`:''}</div>`};
  bossHTML=bossCard22;

  function editStage22(token){const [bid,sid]=token.split(':'),b=state.bosses.find(x=>x.id===bid),s=b?.stages?.find(x=>x.id===sid);if(!s)return;openModal(`<div class="modal-head"><div><div class="v2-kicker">Прогресс босса</div><h2>${esc(s.name)}</h2></div><button class="close">×</button></div><form id="stageEditForm22"><label>Сколько сделано<input name="done" type="number" min="0" ${s.total!==null?`max="${Number(s.total)}"`:''} value="${Number(s.done||0)}"></label>${s.total!==null?`<small>Всего: ${Number(s.total).toLocaleString('ru-RU')}</small>`:'<small>Итоговый объём пока неизвестен.</small>'}<div class="modal-actions"><button class="primary">Сохранить</button></div></form>`);document.querySelector('#stageEditForm22').onsubmit=e=>{e.preventDefault();const n=Math.max(0,Number(new FormData(e.currentTarget).get('done'))||0);s.done=s.total===null?n:Math.min(Number(s.total),n);save();document.querySelector('#modal').close();render()}}

  /* Rebuild final render so Buffs and the new Arena are first-class pages. */
  const bindBefore22=bind;
  bind=function(){
    bindBefore22();
    document.querySelector('#addBuff22')?.addEventListener('click',()=>openBuff22());
    document.querySelectorAll('[data-edit-buff22]').forEach(x=>x.onclick=()=>openBuff22(x.dataset.editBuff22));
    document.querySelectorAll('[data-toggle-buff22]').forEach(x=>x.onclick=()=>{const b=state.buffDefinitions.find(z=>z.id===x.dataset.toggleBuff22);if(!b)return;const active=buffActive22(b,selectedDate);if(active){state.states=(state.states||[]).filter(s=>!(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()))}else{state.states=state.states||[];state.states.push({id:uid(),type:'buff',buffId:b.id,title:b.title,note:b.description||''});rewardManual22(b,localDate22())}save();render()});
    document.querySelectorAll('[data-stage-edit22]').forEach(x=>x.onclick=()=>editStage22(x.dataset.stageEdit22));
  };
  render=function(){document.querySelectorAll('[data-nav]').forEach(x=>x.classList.toggle('active',x.dataset.nav===view));document.querySelector('#app').innerHTML=({today:todayView,branches:branchesView,battles:battlesView,buffs:buffsView22,rewards:rewardsView,memory:memoryView,year:yearView}[view]||todayView)();bind()};
  render();
})();

;

/* Источник: gameplay-v23.js */
// RPG Life v23 — calmer Today, complete buffs, compact calendar editing
(function(){
  const resources23={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  const parse23=d=>new Date(d+'T12:00:00');
  const age23=(date,start)=>Math.floor((parse23(date)-parse23(start))/86400000);
  const signed23=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  const thumb23=b=>`<div class="buff-thumb23">${b?.imageData?`<img src="${b.imageData}" alt="">`:'✦'}</div>`;

  state.buffDefinitions=state.buffDefinitions||[];
  const seeds23=[
    {id:'buff-pantry-full',title:'Кладовая полна, милорд',description:'Еда на несколько дней уже существует. Меньше фоновых решений и меньше внезапного голодного персонажа у пустого холодильника.',mode:'all',practiceIds:['meal-prep'],windowDays:1,customRule:'mealPrepStock',resourceEffects:{calm:4},rewardGold:0,rewardDiamonds:0,imageData:''},
    {id:'buff-calm-week',title:'Спокойная неделя',description:'Одежда на ближайшие дни уже подготовлена, и одна регулярная бытовая забота временно снята с головы.',mode:'all',practiceIds:['clothes-week'],windowDays:7,customRule:'clothesWeek',resourceEffects:{calm:5},rewardGold:0,rewardDiamonds:0,imageData:''}
  ];
  seeds23.forEach(seed=>{if(!state.buffDefinitions.some(b=>b.id===seed.id||String(b.title||'').trim().toLowerCase()===seed.title.toLowerCase()))state.buffDefinitions.push(seed)});
  save();

  function buffActive23(b,date){
    if(b.customRule==='mealPrepStock'){
      const pid=(b.practiceIds||[])[0]||'meal-prep';
      const log=[...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=date).sort((a,z)=>z.date.localeCompare(a.date))[0];
      if(!log)return false;
      const days=Math.max(0,Number(log.metrics?.['Дней запаса']||0));
      const age=age23(date,log.date);
      return days>0&&age>=0&&age<days;
    }
    if(b.customRule==='clothesWeek'){
      const pid=(b.practiceIds||[])[0]||'clothes-week';
      const logs=[...(state.practiceLogs||[])].filter(l=>l.practiceId===pid&&l.date<=date&&age23(date,l.date)>=0&&age23(date,l.date)<7).sort((a,z)=>z.date.localeCompare(a.date));
      const log=logs[0];if(!log)return false;
      const opts=new Set(log.options||[]);
      return ['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x));
    }
    if(b.mode==='manual')return (state.states||[]).some(s=>s.type==='buff'&&(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()));
    const ids=b.practiceIds||[];if(!ids.length)return false;
    const days=Math.max(1,Number(b.windowDays||1));
    const hit=id=>(state.practiceLogs||[]).some(l=>l.practiceId===id&&l.date<=date&&age23(date,l.date)>=0&&age23(date,l.date)<days);
    return b.mode==='any'?ids.some(hit):ids.every(hit);
  }
  function effectText23(b){const bits=[];Object.entries(resources23).forEach(([k,m])=>{const n=Number(b.resourceEffects?.[k]||0);if(n)bits.push(`${m.name} ${n>0?'+':''}${n}`)});if(Number(b.rewardGold||0))bits.push(`${Number(b.rewardGold)} золота`);if(Number(b.rewardDiamonds||0))bits.push(`${Number(b.rewardDiamonds)} алм.`);return bits.join(' · ')||'без численного эффекта'}
  function condition23(b){
    if(b.customRule==='mealPrepStock')return 'Действует, пока по последней заготовке еды остаются дни запаса.';
    if(b.customRule==='clothesWeek')return 'Действует после полной подготовки одежды: выстирана, поглажена и развешена.';
    if(b.mode==='manual')return 'Ручная активация.';
    const names=(b.practiceIds||[]).map(id=>state.practices.find(p=>p.id===id)?.name).filter(Boolean);
    return `${b.mode==='any'?'Любая':'Все'}: ${names.join(', ')||'практики не выбраны'} · окно ${Math.max(1,Number(b.windowDays||1))} дн.`;
  }

  // Buff page: cards stay compact; the rule is hidden until requested.
  function buffsView23(){
    const cards=(state.buffDefinitions||[]).map(b=>{const active=buffActive23(b,selectedDate);return `<article class="buff-card23 ${active?'active':''}">${thumb23(b)}<div class="buff-main23"><div class="buff-head23"><div><span class="buff-status23">${active?'✦ Активен':'○ Не активен'}</span><h3>${esc(b.title)}</h3></div><div class="buff-actions23">${b.mode==='manual'?`<button class="${active?'ghost':'primary'}" data-toggle-buff23="${b.id}">${active?'Снять':'Активировать'}</button>`:''}<button class="icon-button23" data-edit-buff23="${b.id}" title="Изменить">⚙</button></div></div>${b.description?`<p>${esc(b.description)}</p>`:''}<details class="buff-rule-details23"><summary>Условие и эффект <span>▾</span></summary><div><small>Условие</small><p>${esc(condition23(b))}</p><small>Эффект</small><strong>${esc(effectText23(b))}</strong></div></details></div></article>`}).join('');
    return `<div class="v2-wrap"><div class="v2-row"><div><div class="v2-kicker">Конструктор</div><h1 class="v2-title">Бафы</h1></div><button class="primary" id="addBuff23">＋ Баф</button></div><div class="buff-page-grid23">${cards||'<div class="v2-card">Пока бафов нет.</div>'}</div></div>`;
  }

  // Reuse the good v22 editor by opening it through the old page controls.
  // We keep a tiny bridge: render v22 page off-screen, trigger its editor, then restore view.


  // Standalone editor compatible with v22 data.
  function group23(p){const keys=Object.keys(p.branches||{}).filter(k=>Number(p.branches[k]||0)>0);return keys.sort((a,b)=>Number(p.branches[b]||0)-Number(p.branches[a]||0))[0]||'other'}
  function optionGroups23(selected){const groups={};(state.practices||[]).filter(p=>!selected.has(p.id)).forEach(p=>(groups[group23(p)]||=[]).push(p));return `<option value="">Выбрать практику…</option>${Object.entries(groups).map(([k,ps])=>`<optgroup label="${esc(practiceBranches?.[k]?.name||branchMeta?.[k]?.name||'Другое')}">${ps.sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</optgroup>`).join('')}`}
  function chips23(ids){const rows=ids.map(id=>state.practices.find(p=>p.id===id)).filter(Boolean);return rows.length?rows.map(p=>`<span class="practice-chip23">${esc(p.name)}<button type="button" data-remove-practice23="${p.id}">×</button></span>`).join(''):'<span class="practice-chip23 empty">Пока ничего не выбрано</span>'}
  function resizePng23(file){return new Promise((resolve,reject)=>{if(!file||file.type!=='image/png')return reject();const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const max=160,s=Math.min(1,max/img.width,max/img.height),w=Math.max(1,Math.round(img.width*s)),h=Math.max(1,Math.round(img.height*s)),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);resolve(c.toDataURL('image/png'))};img.onerror=reject;img.src=fr.result};fr.onerror=reject;fr.readAsDataURL(file)})}
  function editBuff23(id=null){
    const b=id?state.buffDefinitions.find(x=>x.id===id):null,selected=new Set(b?.practiceIds||[]);let imageData=b?.imageData||'',fx=b?.resourceEffects||{},mode=b?.mode||'all';
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Конструктор бафа</div><h2>${b?'Изменить':'Новый баф'}</h2></div><button class="close">×</button></div><form id="buffForm23"><label>Название<input name="title" required value="${esc(b?.title||'')}"></label><label>Описание<textarea name="description">${esc(b?.description||'')}</textarea></label><div class="buff-image-editor23"><div id="buffPreview23">${thumb23(b)}</div><div><label class="soft file-button23">PNG<input id="buffImage23" type="file" accept="image/png"></label>${imageData?'<button type="button" class="ghost" id="removeBuffImage23">Убрать картинку</button>':''}</div></div><section class="buff-section23"><h3>Когда срабатывает</h3><div class="buff-mode23"><label><input type="radio" name="mode" value="all" ${mode==='all'?'checked':''}><span>Все</span></label><label><input type="radio" name="mode" value="any" ${mode==='any'?'checked':''}><span>Любая</span></label><label><input type="radio" name="mode" value="manual" ${mode==='manual'?'checked':''}><span>Вручную</span></label></div><label>Окно, дней<input name="windowDays" type="number" min="1" max="365" value="${Math.max(1,Number(b?.windowDays||1))}"></label><div id="chips23" class="chips23"></div><div class="picker23"><select id="practiceSelect23"></select><button class="soft" type="button" id="addPractice23">＋ Добавить</button></div></section><section class="buff-section23"><h3>Что даёт</h3>${Object.entries(resources23).map(([k,m])=>`<div class="weight-row"><span>${m.icon} ${m.name}</span><input name="resource_${k}" type="number" min="-20" max="20" value="${Number(fx[k]||0)}"></div>`).join('')}</section><section class="buff-section23"><h3>Награда</h3><div class="form-grid"><label>Золото<input name="rewardGold" type="number" min="0" value="${Number(b?.rewardGold||0)}"></label><label>Алмазы<input name="rewardDiamonds" type="number" min="0" value="${Number(b?.rewardDiamonds||0)}"></label></div></section><div class="modal-actions">${b?'<button type="button" class="danger-soft" id="deleteBuff23">Удалить</button>':''}<button class="primary">Сохранить</button></div></form>`);
    const chips=document.querySelector('#chips23'),sel=document.querySelector('#practiceSelect23');const sync=()=>{chips.innerHTML=chips23([...selected]);sel.innerHTML=optionGroups23(selected)};sync();
    document.querySelector('#addPractice23').onclick=()=>{if(sel.value){selected.add(sel.value);sync()}};chips.onclick=e=>{const x=e.target.closest('[data-remove-practice23]');if(x){selected.delete(x.dataset.removePractice23);sync()}};
    document.querySelector('#buffImage23').onchange=async e=>{try{imageData=await resizePng23(e.target.files[0]);document.querySelector('#buffPreview23').innerHTML=`<div class="buff-thumb23"><img src="${imageData}" alt=""></div>`}catch{toast('Нужен PNG')}};
    document.querySelector('#removeBuffImage23')?.addEventListener('click',()=>{imageData='';document.querySelector('#buffPreview23').innerHTML='<div class="buff-thumb23">✦</div>'});
    document.querySelector('#buffForm23').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),target=b||{id:uid()},effects={};Object.keys(resources23).forEach(k=>{const n=signed23(f.get('resource_'+k));if(n)effects[k]=n});Object.assign(target,{title:String(f.get('title')||'').trim(),description:f.get('description')||'',imageData,mode:f.get('mode')||'all',windowDays:Math.max(1,Math.min(365,Number(f.get('windowDays'))||1)),practiceIds:[...selected],resourceEffects:effects,rewardGold:Math.max(0,Math.round(Number(f.get('rewardGold'))||0)),rewardDiamonds:Math.max(0,Math.round(Number(f.get('rewardDiamonds'))||0))});if(!b)state.buffDefinitions.push(target);save();document.querySelector('#modal').close();render()};
    document.querySelector('#deleteBuff23')?.addEventListener('click',()=>{if(confirm('Удалить баф?')){state.buffDefinitions=state.buffDefinitions.filter(x=>x.id!==b.id);state.states=(state.states||[]).filter(s=>s.buffId!==b.id);save();document.querySelector('#modal').close();render()}});
  }

  function practiceEffects23(date){const out={inspiration:0,calm:0,energy:0,recognition:0};(state.practices||[]).forEach(p=>{const days=Math.max(1,Number(p.resourceEffectDays||1)),hit=(state.practiceLogs||[]).some(l=>l.practiceId===p.id&&l.date<=date&&age23(date,l.date)>=0&&age23(date,l.date)<days);if(hit)Object.keys(out).forEach(k=>out[k]+=Number(p.resourceEffects?.[k]||0))});return out}
  function buffEffects23(date){const out={inspiration:0,calm:0,energy:0,recognition:0};(state.buffDefinitions||[]).filter(b=>buffActive23(b,date)).forEach(b=>Object.keys(out).forEach(k=>out[k]+=Number(b.resourceEffects?.[k]||0)));return out}
  function stateCard23(date){
    const p=practiceEffects23(date),bf=buffEffects23(date),active=(state.buffDefinitions||[]).filter(b=>buffActive23(b,date));
    return `<article class="v2-card v2-span-12 state-now23"><div class="v2-row"><div><div class="v2-kicker">Состояние</div><h3 class="v2-title">Сейчас</h3></div><small class="v2-sub">0 — нормальная точка, не провал</small></div><div class="resource-grid23">${Object.entries(resources23).map(([k,m])=>{const v=signed23(p[k]+bf[k]),pos=((v+20)/40)*100;return `<div class="resource23 resource-${k}"><div><span>${m.icon} ${m.name}</span><b>${v>0?'+':''}${v}</b></div><div class="resource-track23"><span></span><i style="left:${pos}%"></i></div></div>`}).join('')}</div>${active.length?`<div class="active-buffs-inline23"><small>Сейчас действуют</small><div>${active.map(b=>`<button data-go-buffs23="${b.id}">${thumb23(b)}<span><b>${esc(b.title)}</b><small>${esc(effectText23(b))}</small></span></button>`).join('')}</div></div>`:''}</article>`;
  }
  function workCard23(){const bosses=(state.bosses||[]).filter(b=>!b.victoryConfirmed);return `<article class="v2-card v2-span-12 work-card23"><div class="v2-row"><div><div class="v2-kicker">Работа</div><h3 class="v2-title">Проекты и боссы</h3></div><button class="icon-button23" data-go="battles" title="Открыть Арену">⚔</button></div><div class="work-boss-strip23">${bosses.length?bosses.map(b=>`<button data-go="battles">${b.imageData?`<img src="${b.imageData}" alt="">`:'<span class="work-boss-empty23">⚔</span>'}<b>${esc(b.title)}</b></button>`).join(''):'<span class="v2-sub">Сейчас активных битв нет.</span>'}</div></article>`}
  function rhythmDetails23(){return `<article class="v2-card v2-span-7 rhythm-card23"><details><summary><div><div class="v2-kicker">Ритм</div><h3 class="v2-title">Неделя вокруг выбранного дня</h3></div><span>▾</span></summary><div class="rhythm-body23">${rhythmCard()}</div></details></article>`}

  // One calm Today page: no duplicated “active buffs/effects” cards and no separate active-enemies slab.
  todayView=function(){return `<div class="v2-wrap"><section class="v2-grid"><article class="v2-card v2-span-12"><div class="v2-row"><div><div class="v2-kicker">День персонажа</div><h1 class="v2-title">${fmt(selectedDate)}</h1></div><div class="currency-bar"><div class="currency-pill gold"><span class="currency-icon coin-icon">G</span><b>${Number(state.wallet?.gold||0)}</b></div><div class="currency-pill diamond"><span class="currency-icon diamond-icon">D</span><b>${Number(state.wallet?.diamonds||0)}</b></div></div></div>${dayStrip()}</article><article class="v2-card v2-span-8 quick-card23"><h2 class="v2-title">Быстрая фиксация</h2>${practiceMenus()}</article><article class="v2-card v2-span-4"><div class="v2-kicker">Зафиксировано</div><h3 class="v2-title">Этот день</h3><div class="today-log">${todayLog()}</div></article>${workCard23()}${stateCard23(selectedDate)}${rhythmDetails23()}<article class="v2-card v2-span-5">${bankCard()}</article></section></div>`};

  // Calendar: only one pencil on the selected day card; destructive controls live in a modal.
  function calendarEditor23(){
    const p=(state.practiceLogs||[]).filter(l=>l.date===selectedDate),c=(state.creativeLogs||[]).filter(l=>l.date===selectedDate),a=(state.achievements||[]).filter(x=>x.date===selectedDate);
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Правка дня</div><h2>${fmt(selectedDate)}</h2></div><button class="close">×</button></div><div class="calendar-edit-list23">${p.map(l=>{const pr=state.practices.find(x=>x.id===l.practiceId);return `<div><span><b>${esc(pr?.name||'Практика')}</b><small>${esc(logDetails(l))}</small></span><span><button class="icon-button23" data-cal-edit-log23="${l.id}">✎</button><button class="icon-button23 danger" data-cal-del-log23="${l.id}">×</button></span></div>`}).join('')}${c.map(l=>{const line=state.creativeLines.find(x=>x.id===l.lineId);return `<div><span><b>${esc(line?.title||'Творчество')} · ${esc(l.type||'')}</b><small>${esc(l.note||'')}</small></span><span><button class="icon-button23" data-cal-edit-creative23="${l.id}">✎</button><button class="icon-button23 danger" data-cal-del-creative23="${l.id}">×</button></span></div>`}).join('')}${a.map(x=>`<div><span><b>✦ ${esc(x.title)}</b><small>Память</small></span><span><button class="icon-button23 danger" data-cal-del-ach23="${x.id}">×</button></span></div>`).join('')||'<div class="v2-sub">В этом дне пока нечего править.</div>'}</div>`);
    document.querySelectorAll('[data-cal-edit-log23]').forEach(x=>x.onclick=()=>{document.querySelector('#modal').close();editLog(x.dataset.calEditLog23)});
    document.querySelectorAll('[data-cal-del-log23]').forEach(x=>x.onclick=()=>{document.querySelector('#modal').close();deleteLog(x.dataset.calDelLog23)});
    document.querySelectorAll('[data-cal-edit-creative23]').forEach(x=>x.onclick=()=>{const l=state.creativeLogs.find(z=>z.id===x.dataset.calEditCreative23);if(l){document.querySelector('#modal').close();selectedDate=l.date;logCreative(l.lineId,l.id)}});
    document.querySelectorAll('[data-cal-del-creative23]').forEach(x=>x.onclick=()=>{if(confirm('Удалить запись?')){state.creativeLogs=state.creativeLogs.filter(z=>z.id!==x.dataset.calDelCreative23);save();document.querySelector('#modal').close();render()}});
    document.querySelectorAll('[data-cal-del-ach23]').forEach(x=>x.onclick=()=>{if(confirm('Удалить отметку из Памяти и календаря?')){state.achievements=state.achievements.filter(z=>z.id!==x.dataset.calDelAch23);save();document.querySelector('#modal').close();render()}});
  }
  yearView=function(){const y=new Date().getFullYear();return `<div class="v2-wrap"><h1 class="v2-title">Карта года · ${y}</h1><div class="months-grid">${Array.from({length:12},(_,m)=>monthHTML(y,m)).join('')}</div><div class="v2-card calendar-detail calendar-detail23"><div class="v2-row"><h3>${fmt(selectedDate)}</h3><button class="icon-button23" id="editCalendarDay23" title="Править день">✎</button></div><div class="today-log">${todayLog()}</div></div></div>`};

  const bind23=bind;
  bind=function(){
    bind23();
    document.querySelector('#addBuff23')?.addEventListener('click',()=>editBuff23());
    document.querySelectorAll('[data-edit-buff23]').forEach(x=>x.onclick=()=>editBuff23(x.dataset.editBuff23));
    document.querySelectorAll('[data-toggle-buff23]').forEach(x=>x.onclick=()=>{const b=state.buffDefinitions.find(z=>z.id===x.dataset.toggleBuff23);if(!b)return;const active=buffActive23(b,selectedDate);if(active)state.states=(state.states||[]).filter(s=>!(s.buffId===b.id||String(s.title||'').trim().toLowerCase()===String(b.title||'').trim().toLowerCase()));else{state.states=state.states||[];state.states.push({id:uid(),type:'buff',buffId:b.id,title:b.title,note:b.description||''})}save();render()});
    document.querySelectorAll('[data-go-buffs23]').forEach(x=>x.onclick=()=>{view='buffs';render();setTimeout(()=>document.querySelector(`[data-edit-buff23="${x.dataset.goBuffs23}"]`)?.closest('.buff-card23')?.scrollIntoView({behavior:'smooth',block:'center'}),20)});
    document.querySelector('#editCalendarDay23')?.addEventListener('click',calendarEditor23);
  };
  render=function(){document.querySelectorAll('[data-nav]').forEach(x=>x.classList.toggle('active',x.dataset.nav===view));document.querySelector('#app').innerHTML=({today:todayView,branches:branchesView,battles:battlesView,buffs:buffsView23,rewards:rewardsView,memory:memoryView,year:yearView}[view]||todayView)();bind()};
  render();
})();
;
