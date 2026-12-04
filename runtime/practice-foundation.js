// Секции сохранены в исходном порядке выполнения. См. ARCHITECTURE.md.

/* Источник: gameplay-v13.js */
// RPG Life v13 — quiet practices + resource effects
(function(){
  const resourceMeta13={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  const signed13=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));

  // One-time migration for the practice already created as "Макияж · Узнавание +1".
  (state.practices||[]).forEach(p=>{
    p.resourceEffects=p.resourceEffects||{};
    if(/^макияж$/i.test(String(p.name||'').trim()) && p.resourceEffects.recognition===undefined){
      const legacy=Number(p.branches?.presence||0);
      p.resourceEffects.recognition=legacy>0&&legacy<=5?legacy:1;
    }
    if(p.hideFromTimeline===undefined) p.hideFromTimeline=false;
  });
  save();

  const visiblePractice=p=>!p?.hideFromTimeline;
  logsForDate=function(date){return (state.practiceLogs||[]).filter(x=>x.date===date&&visiblePractice(state.practices.find(p=>p.id===x.practiceId)))};

  function practiceDelta(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0};
    (state.practiceLogs||[]).filter(l=>l.date===date).forEach(l=>{
      const p=state.practices.find(x=>x.id===l.practiceId);
      if(!p)return;
      Object.keys(out).forEach(k=>out[k]+=Number(p.resourceEffects?.[k]||0));
    });
    return out;
  }

  // Existing resource renderer already knows buffs. Temporarily feed it practice deltas while rendering.
  const todayBeforeV13=todayView;
  todayView=function(){
    state.resources=state.resources||{};
    const original={};Object.keys(resourceMeta13).forEach(k=>original[k]=Number(state.resources[k]||0));
    const delta=practiceDelta(selectedDate);
    Object.keys(resourceMeta13).forEach(k=>state.resources[k]=signed13(original[k]+delta[k]));
    let html;
    try{html=todayBeforeV13()}finally{Object.keys(resourceMeta13).forEach(k=>state.resources[k]=original[k])}
    return html;
  };

  // Hidden practices do not occupy the weekly rhythm card.
  const rhythmBeforeV13=rhythmCard;
  rhythmCard=function(){
    const hidden=(state.practices||[]).filter(p=>p.hideFromTimeline);
    if(!hidden.length)return rhythmBeforeV13();
    const saved=hidden.map(p=>[p,p.rhythm]);
    hidden.forEach(p=>p.rhythm={type:'soft'});
    let html=rhythmBeforeV13();
    saved.forEach(([p,r])=>p.rhythm=r);
    // soft practices are excluded by the original renderer; defensive cleanup not needed.
    return html;
  };






  // Show quiet status in practice menus so it is obvious why it disappears from history.
  const menuBeforeV13=practiceMenus;
  practiceMenus=function(){
    let html=menuBeforeV13();
    (state.practices||[]).filter(p=>p.hideFromTimeline).forEach(p=>{
      const safe=esc(p.name);
      html=html.replace(`<b>${safe}</b><small>${rhythmLabel(p.rhythm)}</small>`,`<b>${safe}</b><small>тихая практика · ${rhythmLabel(p.rhythm)}</small>`);
    });
    return html;
  };

  render();
})();
;

/* Источник: gameplay-v14.js */
// RPG Life v14 — stable resource calculation; practice effects never overwrite base state
(function(){
  const meta={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  const signed=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  state.resources=state.resources||{};
  Object.keys(meta).forEach(k=>{if(!Number.isFinite(Number(state.resources[k])))state.resources[k]=0});
  save();

  const parseDate=d=>new Date(d+'T12:00:00');
  const dayDiff=(a,b)=>Math.round((parseDate(a)-parseDate(b))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;

  function practiceEffects(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0};
    (state.practiceLogs||[]).filter(l=>l.date===date).forEach(l=>{
      const p=state.practices.find(x=>x.id===l.practiceId);if(!p)return;
      Object.keys(out).forEach(k=>out[k]+=Number(p.resourceEffects?.[k]||0));
    });
    return out;
  }

  function buffEffects(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0},logs=(state.practiceLogs||[]).filter(l=>l.date<=date),todayLogs=logs.filter(l=>l.date===date);
    if(['train','hof','cold'].every(id=>todayLogs.some(l=>l.practiceId===id))) out.energy+=5;
    if(todayLogs.some(l=>l.practiceId==='kitchen-morning')) out.inspiration+=4;
    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&dayDiff(date,l.date)>=0&&dayDiff(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){const opts=new Set(clothes.options||[]);if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x)))out.calm+=5}
    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&dayDiff(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0)),age=dayDiff(date,prep.date);if(days>0&&age<days)out.calm+=4}
    if((state.states||[]).some(s=>s.type==='buff'&&String(s.title||'').trim().toLowerCase()==='красотка'))out.recognition+=4;
    return out;
  }

  function values(date){
    const p=practiceEffects(date),b=buffEffects(date),out={};
    Object.keys(meta).forEach(k=>out[k]=signed(Number(state.resources[k]||0)+p[k]+b[k]));
    return out;
  }
  const pos=n=>((signed(n)+20)/40)*100;
  const klass=v=>v>6?'high':v<-6?'low':'mid';
  function card(date){
    const v=values(date),p=practiceEffects(date),b=buffEffects(date);
    return `<article class="v2-card v2-span-12 resources-card signed-resources" id="stableResourcesCard"><div class="v2-row"><div><div class="v2-kicker">Ресурсы</div><h3 class="v2-title">Состояние сейчас</h3></div><button class="ghost" id="editResourcesV14">⚙ шкалы</button></div><div class="resource-grid resource-grid-v7">${Object.entries(meta).map(([k,m])=>`<div class="resource-item"><div class="resource-line"><span>${m.icon} ${m.name}</span><b class="resource-number ${klass(v[k])}">${v[k]>0?'+':''}${v[k]}</b></div><div class="signed-bar"><span class="zero-mark"></span><i class="resource-dot" style="left:${pos(v[k])}%"></i></div><small>−20 <em>0</em> +20</small>${p[k]||b[k]?`<div class="resource-delta">${p[k]?`практики ${p[k]>0?'+':''}${p[k]}`:''}${p[k]&&b[k]?' · ':''}${b[k]?`бафы ${b[k]>0?'+':''}${b[k]}`:''}</div>`:''}</div>`).join('')}</div></article>`;
  }

  function editor(){
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Базовое состояние</div><h2>Ресурсы</h2></div><button class="close">×</button></div><form id="resourcesFormV14"><div class="v2-sub">Это только база. Практики и бафы считаются отдельно и не могут её перезаписать.</div>${Object.entries(meta).map(([k,m])=>`<label>${m.icon} ${m.name}<div class="signed-input-row"><input name="${k}" type="range" min="-20" max="20" step="1" value="${signed(state.resources[k])}"><output id="v14_${k}">${signed(state.resources[k])>0?'+':''}${signed(state.resources[k])}</output></div></label>`).join('')}<button class="primary">Сохранить</button></form>`);
    Object.keys(meta).forEach(k=>{const i=document.querySelector(`[name="${k}"]`),o=document.querySelector(`#v14_${k}`);if(i&&o)i.oninput=()=>o.textContent=(Number(i.value)>0?'+':'')+i.value});
    document.querySelector('#resourcesFormV14').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);Object.keys(meta).forEach(k=>state.resources[k]=signed(f.get(k)));save();document.querySelector('#modal').close();render()};
  }

  const prevToday=todayView;
  todayView=function(){
    let html=prevToday();
    html=html.replace(/<article class="v2-card v2-span-12 resources-card[\s\S]*?<\/article>/,card(selectedDate));
    return html;
  };

  const prevBind=bind;
  bind=function(){prevBind();document.querySelector('#editResourcesV14')?.addEventListener('click',editor)};
  render();
})();
;

/* Источник: gameplay-v15.js */
// RPG Life v15 — resources are sums of active effects; zero is the natural baseline
(function(){
  const meta={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  const signed=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  const parseDate=d=>new Date(d+'T12:00:00');
  const ageDays=(date,start)=>Math.floor((parseDate(date)-parseDate(start))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;

  // Every practice effect has a lifetime. Existing practices default to one day.
  (state.practices||[]).forEach(p=>{
    if(p.resourceEffectDays===undefined) p.resourceEffectDays=1;
    if(/^макияж$/i.test(String(p.name||'').trim())){
      p.resourceEffects=p.resourceEffects||{};
      if(p.resourceEffects.recognition===undefined) p.resourceEffects.recognition=1;
      if(!p.resourceEffectDays) p.resourceEffectDays=1;
    }
  });
  // Old manual resource baselines are intentionally retired; resources now start from zero.
  state.resources={inspiration:0,calm:0,energy:0,recognition:0};
  save();

  function activePracticeEffects(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0};
    const sources=[];
    (state.practiceLogs||[]).forEach(l=>{
      if(l.date>date)return;
      const p=state.practices.find(x=>x.id===l.practiceId);if(!p)return;
      const days=Math.max(1,Number(p.resourceEffectDays||1));
      const age=ageDays(date,l.date);
      if(age<0||age>=days)return;
      const fx=p.resourceEffects||{};
      let used=false;
      Object.keys(out).forEach(k=>{const n=Number(fx[k]||0);if(n){out[k]+=n;used=true}});
      if(used)sources.push({name:p.name,date:l.date,days,effects:fx,remaining:Math.max(1,days-age)});
    });
    return {out,sources};
  }

  function buffEffects(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0},sources=[];
    const logs=(state.practiceLogs||[]).filter(l=>l.date<=date),todayLogs=logs.filter(l=>l.date===date);
    if(['train','hof','cold'].every(id=>todayLogs.some(l=>l.practiceId===id))){out.energy+=5;sources.push({name:'Утренний разгон',key:'energy',value:5})}
    if(todayLogs.some(l=>l.practiceId==='kitchen-morning')){out.inspiration+=4;sources.push({name:'Чистый старт',key:'inspiration',value:4})}
    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&ageDays(date,l.date)>=0&&ageDays(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){const opts=new Set(clothes.options||[]);if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x))){out.calm+=5;sources.push({name:'Спокойная неделя',key:'calm',value:5})}}
    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&ageDays(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0)),age=ageDays(date,prep.date);if(days>0&&age<days){out.calm+=4;sources.push({name:'Кладовая полна, милорд',key:'calm',value:4})}}
    if((state.states||[]).some(s=>s.type==='buff'&&String(s.title||'').trim().toLowerCase()==='красотка')){out.recognition+=4;sources.push({name:'Красотка',key:'recognition',value:4})}
    return {out,sources};
  }

  function values(date){
    const p=activePracticeEffects(date),b=buffEffects(date),out={};
    Object.keys(meta).forEach(k=>out[k]=signed(p.out[k]+b.out[k]));
    return {out,p,b};
  }
  const pos=n=>((signed(n)+20)/40)*100;
  const klass=v=>v>6?'high':v<-6?'low':'mid';
  function card(date){
    const x=values(date);
    return `<article class="v2-card v2-span-12 resources-card signed-resources" id="derivedResourcesCard"><div class="v2-row"><div><div class="v2-kicker">Ресурсы</div><h3 class="v2-title">Состояние сейчас</h3></div><small class="v2-sub">складывается автоматически</small></div><div class="resource-grid resource-grid-v7">${Object.entries(meta).map(([k,m])=>{const v=x.out[k],p=x.p.out[k],b=x.b.out[k];return `<div class="resource-item"><div class="resource-line"><span>${m.icon} ${m.name}</span><b class="resource-number ${klass(v)}">${v>0?'+':''}${v}</b></div><div class="signed-bar"><span class="zero-mark"></span><i class="resource-dot" style="left:${pos(v)}%"></i></div><small>−20 <em>0</em> +20</small>${p||b?`<div class="resource-delta">${p?`практики ${p>0?'+':''}${p}`:''}${p&&b?' · ':''}${b?`бафы ${b>0?'+':''}${b}`:''}</div>`:''}</div>`}).join('')}</div>${x.p.sources.length?`<div class="resource-buffs active-effect-list">${x.p.sources.map(s=>`<span>${esc(s.name)} · ещё ${s.remaining} дн.</span>`).join('')}</div>`:''}</article>`;
  }

  // Extend the current practice editor with effect duration without bringing back manual resource baselines.



  const prevToday=todayView;
  todayView=function(){
    let html=prevToday();
    html=html.replace(/<article class="v2-card v2-span-12 resources-card[\s\S]*?<\/article>/,card(selectedDate));
    return html;
  };

  render();
})();
;

/* Источник: gameplay-v16.js */
// RPG Life v16 — robust practice editor + derived resources
(function(){
  const resourceMeta={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  const signed=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  const parseDate=d=>new Date(d+'T12:00:00');
  const ageDays=(date,start)=>Math.floor((parseDate(date)-parseDate(start))/86400000);
  const isSunday=d=>parseDate(d).getDay()===0;

  state.resources={inspiration:0,calm:0,energy:0,recognition:0};
  (state.practices||[]).forEach(p=>{
    p.resourceEffects=p.resourceEffects||{};
    if(p.resourceEffectDays===undefined)p.resourceEffectDays=1;
    if(p.hideFromTimeline===undefined)p.hideFromTimeline=false;
    if(/^макияж$/i.test(String(p.name||'').trim())&&p.resourceEffects.recognition===undefined)p.resourceEffects.recognition=1;
  });
  save();

  function activePracticeEffects(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0},sources=[];
    (state.practiceLogs||[]).forEach(l=>{
      if(l.date>date)return;
      const p=state.practices.find(x=>x.id===l.practiceId);if(!p)return;
      const days=Math.max(1,Number(p.resourceEffectDays||1));
      const age=ageDays(date,l.date);
      if(age<0||age>=days)return;
      let used=false;
      Object.keys(out).forEach(k=>{const n=Number(p.resourceEffects?.[k]||0);if(n){out[k]+=n;used=true}});
      if(used)sources.push({name:p.name,remaining:Math.max(1,days-age)});
    });
    return {out,sources};
  }

  function buffEffects(date){
    const out={inspiration:0,calm:0,energy:0,recognition:0},logs=(state.practiceLogs||[]).filter(l=>l.date<=date),todayLogs=logs.filter(l=>l.date===date);
    if(['train','hof','cold'].every(id=>todayLogs.some(l=>l.practiceId===id)))out.energy+=5;
    if(todayLogs.some(l=>l.practiceId==='kitchen-morning'))out.inspiration+=4;
    const clothes=[...logs].filter(l=>l.practiceId==='clothes-week'&&isSunday(l.date)&&ageDays(date,l.date)>=0&&ageDays(date,l.date)<=6).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(clothes){const opts=new Set(clothes.options||[]);if(['Выстирана','Поглажена','Развешена'].every(x=>opts.has(x)))out.calm+=5}
    const prep=[...logs].filter(l=>l.practiceId==='meal-prep'&&ageDays(date,l.date)>=0).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(prep){const days=Math.max(0,Number(prep.metrics?.['Дней запаса']||0)),age=ageDays(date,prep.date);if(days>0&&age<days)out.calm+=4}
    if((state.states||[]).some(s=>s.type==='buff'&&String(s.title||'').trim().toLowerCase()==='красотка'))out.recognition+=4;
    return out;
  }

  function derivedValues(date){
    const p=activePracticeEffects(date),b=buffEffects(date),out={};
    Object.keys(resourceMeta).forEach(k=>out[k]=signed(p.out[k]+b[k]));
    return {out,p,b};
  }
  const pos=n=>((signed(n)+20)/40)*100;
  const klass=v=>v>6?'high':v<-6?'low':'mid';
  function resourcesCardV16(date){
    const x=derivedValues(date);
    return `<article class="v2-card v2-span-12 resources-card signed-resources"><div class="v2-row"><div><div class="v2-kicker">Ресурсы</div><h3 class="v2-title">Состояние сейчас</h3></div><small class="v2-sub">сумма действующих эффектов</small></div><div class="resource-grid resource-grid-v7">${Object.entries(resourceMeta).map(([k,m])=>{const v=x.out[k],p=x.p.out[k],b=x.b[k];return `<div class="resource-item"><div class="resource-line"><span>${m.icon} ${m.name}</span><b class="resource-number ${klass(v)}">${v>0?'+':''}${v}</b></div><div class="signed-bar"><span class="zero-mark"></span><i class="resource-dot" style="left:${pos(v)}%"></i></div><small>−20 <em>0</em> +20</small>${p||b?`<div class="resource-delta">${p?`практики ${p>0?'+':''}${p}`:''}${p&&b?' · ':''}${b?`бафы ${b>0?'+':''}${b}`:''}</div>`:''}</div>`}).join('')}</div>${x.p.sources.length?`<div class="resource-buffs active-effect-list">${x.p.sources.map(s=>`<span>${esc(s.name)} · ещё ${s.remaining} дн.</span>`).join('')}</div>`:''}</article>`;
  }

  function variantsText(p){return (p.variants||[]).map(v=>`${v.name}|${v.kcal||0}`).join('; ')}




  const prevToday=todayView;
  todayView=function(){
    let html=prevToday();
    html=html.replace(/<article class="v2-card v2-span-12 resources-card[\s\S]*?<\/article>/,resourcesCardV16(selectedDate));
    return html;
  };

  render();
})();
;

/* Источник: gameplay-v17.js */
// RPG Life v17 — quiet practices stay visible in the day log + gold reward per completion
(function(){
  const resourceMeta={
    inspiration:{name:'Вдохновение',icon:'✦'},
    calm:{name:'Спокойствие',icon:'☾'},
    energy:{name:'Энергия',icon:'⚡'},
    recognition:{name:'Узнавание',icon:'◈'}
  };
  const signed=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  const coin=()=>'<span class="currency-icon coin-icon" aria-label="золото">G</span>';

  (state.practices||[]).forEach(p=>{if(p.rewardGold===undefined)p.rewardGold=0});
  (state.practiceLogs||[]).forEach(l=>{if(l.rewardGoldGranted===undefined)l.rewardGoldGranted=0});
  save();






  // Keep Hof's text-series metric behavior while adding gold rewards.
  logPractice=function(id,logId=null){
    const p=state.practices.find(x=>x.id===id),existing=logId?state.practiceLogs.find(x=>x.id===logId):null;if(!p)return;
    openModal(`<div class="modal-head"><div><div class="v2-kicker">${fmt(selectedDate)}</div><h2>${esc(p.name)}</h2>${Number(p.rewardGold||0)?`<div class="practice-log-reward">За выполнение: ${coin()} <b>${Number(p.rewardGold)}</b></div>`:''}</div><button class="close">×</button></div><form id="logFormV17">${(p.variants||[]).length?`<fieldset class="option-field"><legend>Что именно?</legend><div class="option-grid">${p.variants.map(v=>`<label><input type="checkbox" name="opt" value="${esc(v.name)}" ${(existing?.options||[]).includes(v.name)?'checked':''}><span>${esc(v.name)}${v.kcal?` · ${v.kcal} ккал`:''}</span></label>`).join('')}</div></fieldset>`:''}${(p.metrics||[]).map((m,i)=>{const type=p.metricTypes?.[m]==='text'?'text':'number';return `<label>${esc(m)}<input type="${type}" ${type==='number'?'step="0.1"':''} name="m${i}" value="${esc(existing?.metrics?.[m]??'')}" ${type==='text'?'placeholder="например 60,90,90"':''}></label>`}).join('')}<label>Заметка<input name="note" value="${esc(existing?.note||'')}"></label><button class="primary">Сохранить</button></form>`);
    document.querySelector('#logFormV17').onsubmit=e=>{
      e.preventDefault();const f=new FormData(e.currentTarget),metrics={};
      (p.metrics||[]).forEach((m,i)=>{const raw=f.get('m'+i);if(raw!=='')metrics[m]=p.metricTypes?.[m]==='text'?String(raw).trim():Number(raw)});
      const data={practiceId:id,date:selectedDate,metrics,options:f.getAll('opt'),note:f.get('note')||''};
      data.amount=p.rhythm?.type==='weeklyAmount'?Number(Object.values(metrics)[0]||0):null;data.kcal=practiceKcal(p,data);
      if(existing){
        bankRemoveByRef(existing.id);Object.assign(existing,data);if(data.kcal)bankAdd(data.kcal,`${p.name}: расход`,data.date,'practice',existing.id);
      }else{
        const reward=p.rewardRecipe?0:Math.max(0,Math.round(Number(p.rewardGold||0))),row={id:uid(),...data,rewardGoldGranted:reward};
        state.practiceLogs.push(row);if(data.kcal)bankAdd(data.kcal,`${p.name}: расход`,data.date,'practice',row.id);
        if(reward)state.wallet.gold=Number(state.wallet.gold||0)+reward;
      }
      save();document.querySelector('#modal').close();render();
    };
  };

  // "Зафиксировано" must show every practice done on the selected day, including quiet ones.
  todayLog=function(){
    const pLogs=(state.practiceLogs||[]).filter(l=>l.date===selectedDate).map(l=>{
      const p=state.practices.find(x=>x.id===l.practiceId),quiet=!!p?.hideFromTimeline,reward=Number(l.rewardGoldGranted||0);
      return `<div class="today-event ${quiet?'quiet-today-event':''}"><span>${branchMeta[Object.keys(p?.branches||{})[0]]?.icon||'•'}</span><div class="today-event-main"><b>${esc(p?.name||'Практика')}${quiet?' <em class="quiet-mark">тихо</em>':''}</b><small>${esc(logDetails(l))}${reward?` · +${reward} золота`:''}${l.recipeAward?.reason==='reward-cap'?' · лимит игровой награды; запись сохранена':l.recipeAward?.reason==='incomplete'?' · критерий награды пока не выполнен':''}</small></div><div class="event-actions"><button data-edit-log="${l.id}">✎</button><button data-delete-log="${l.id}">×</button></div></div>`;
    });
    const cLogs=creativeForDate(selectedDate).map(l=>{const line=state.creativeLines.find(x=>x.id===l.lineId);return `<div class="today-event creative-event"><span>✒</span><div class="today-event-main"><b>${esc(line?.title||'Творчество')} · ${esc(l.type)}</b><small>${esc([l.amount?`${l.amount} ${l.unit||''}`:'',l.significance==='breakthrough'?'ПРОРЫВ':'',l.note||''].filter(Boolean).join(' · '))}</small></div><div class="event-actions"><button data-edit-creative="${l.id}">✎</button><button data-delete-creative="${l.id}">×</button></div></div>`});
    return [...pLogs,...cLogs].join('')||'<div class="empty-v2">Этот день пока не описан.</div>';
  };

  deleteLog=function(id){
    if(!confirm('Удалить запись?'))return;
    const l=state.practiceLogs.find(x=>x.id===id);if(!l)return;
    const reward=Math.max(0,Number(l.rewardGoldGranted||0));
    if(reward)state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)-reward);
    bankRemoveByRef(id);state.practiceLogs=state.practiceLogs.filter(x=>x.id!==id);save();render();
  };

  // Add reward amount to the practice menu for quick visibility.
  const prevMenus=practiceMenus;
  practiceMenus=function(){
    let html=prevMenus();
    (state.practices||[]).forEach(p=>{
      const reward=Number(p.rewardGold||0);if(!reward)return;
      const safe=esc(p.name),needle=`<b>${safe}</b>`;
      html=html.replace(needle,`<b>${safe}</b><span class="practice-menu-reward">${coin()} ${reward}</span>`);
    });
    return html;
  };

  render();
})();
;
