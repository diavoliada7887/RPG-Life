// Секции сохранены в исходном порядке выполнения. См. ARCHITECTURE.md.

/* Источник: gameplay-v44.js */
// RPG Life v44 — Houses: cumulative life architecture instead of meaningless branch weights.
(function(){
  const houseMeta44={
    health:{name:'Дом Тела',short:'Тело',icon:'✚',element:'Земля',art:'assets/rpg/bar_body_earth_01.png',note:'Сила, выносливость, восстановление и телесная опора.'},
    presence:{name:'Дом Присутствия',short:'Присутствие',icon:'✦',element:'Сияние',art:'',note:'Уход, внешний облик и ощущение собранного персонажа.'},
    work:{name:'Кузница Дела',short:'Работа',icon:'⚒',element:'Огонь',art:'assets/rpg/bar_work_fire_01.png',note:'Работа, производство, большие законченные вещи и удары по боссам.'},
    creative:{name:'Башня Творчества',short:'Творчество',icon:'✒',element:'Воздух',art:'assets/rpg/bar_creative_air_01.png',note:'Письмо, музыка, живопись и всё, чего раньше не существовало.'},
    study:{name:'Обсерватория Знания',short:'Обучение',icon:'⌁',element:'Аркана',art:'assets/rpg/bar_study_arcane_01.png',note:'Учёба, исследование, освоение нового и расширение карты мира.'},
    publicity:{name:'Маяк',short:'Публичность',icon:'◉',element:'Вода',art:'assets/rpg/bar_publicity_water_01.png',note:'Выход в мир: публикации, выступления, релизы и видимость.'},
    infrastructure:{name:'Усадьба',short:'Инфраструктура',icon:'⌂',element:'Очаг',art:'assets/rpg/bar_infrastructure_home_01.png',note:'Быт, порядок, подготовленная среда и невидимая работа, на которой всё стоит.'}
  };
  const thresholds44=[0,80,200,420,750,1200,1800,2600,3600,4800,6300,8200,10500];
  const stageNames44=['Пустырь','Фундамент','Первые стены','Дом','Обжитый дом','Усадьба','Квартал','Поселение','Малый город','Город','Большой город','Столица','Легендарное владение'];
  const RESOURCE_META44={inspiration:{name:'Вдохновение',icon:'✦'},calm:{name:'Спокойствие',icon:'☾'},energy:{name:'Энергия',icon:'⚡'},recognition:{name:'Узнавание',icon:'◈'}};
  const DAY=86400000;
  const parse44=d=>new Date(String(d)+'T12:00:00');
  const localDate44=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const clamp44=(n,a,b)=>Math.max(a,Math.min(b,n));

  function branchOrder44(p){
    return Object.entries(p?.branches||{}).filter(([k,v])=>houseMeta44[k]&&Number(v)>0).sort((a,b)=>Number(b[1])-Number(a[1])).map(([k])=>k);
  }
  function primary44(p){return p?.housePrimary&&houseMeta44[p.housePrimary]?p.housePrimary:branchOrder44(p)[0]||'health'}
  function secondary44(p){
    if(p?.houseSecondary&&houseMeta44[p.houseSecondary]&&p.houseSecondary!==primary44(p))return p.houseSecondary;
    return branchOrder44(p).find(k=>k!==primary44(p))||'';
  }


  function buildLedger44(){
    const perDay={};
    const add=(date,key,n,source)=>{
      if(!date||!houseMeta44[key]||!n)return;
      const bucket=perDay[date]||(perDay[date]={});
      const h=bucket[key]||(bucket[key]={raw:0,bonus:0,sources:[]});
      h.raw+=n;h.sources.push(source);
    };

    const uniquePractice=new Set();
    (state.practiceLogs||[]).forEach(log=>{
      if(log.recipeAward){
        const p=(state.practices||[]).find(x=>x.id===log.practiceId);
        for(const [house,n] of Object.entries(log.recipeAward.experience||{}))add(log.date,house,Number(n)||0,p?.name||'Практика');
        return;
      }
      const token=`${log.date}:${log.practiceId}`;if(uniquePractice.has(token))return;uniquePractice.add(token);
      const p=(state.practices||[]).find(x=>x.id===log.practiceId);if(!p)return;
      const pk=primary44(p),sk=secondary44(p);
      add(log.date,pk,10,p.name||'Практика');
      if(sk)add(log.date,sk,4,p.name||'Практика');
    });

    const uniqueCreative=new Set();
    (state.creativeLogs||[]).forEach(log=>{
      const token=`${log.date}:${log.lineId||'creative'}`;if(uniqueCreative.has(token))return;uniqueCreative.add(token);
      const line=(state.creativeLines||[]).find(x=>x.id===log.lineId);
      add(log.date,'creative',10,line?.title||'Творчество');
    });

    const uniqueBoss=new Set();
    (state.bossHitLog||[]).forEach(hit=>{
      const token=`${hit.date}:${hit.bossId}`;if(uniqueBoss.has(token))return;uniqueBoss.add(token);
      const boss=(state.bosses||[]).find(x=>x.id===hit.bossId);
      add(hit.date,'work',10,boss?.title||'Босс');
    });

    (state.achievements||[]).filter(a=>a.type==='bossVictory'&&a.date).forEach(a=>{
      const bucket=perDay[a.date]||(perDay[a.date]={}),h=bucket.work||(bucket.work={raw:0,bonus:0,sources:[]});
      h.bonus+=100;h.sources.push(a.title||'Победа над боссом');
    });

    const houses={};Object.keys(houseMeta44).forEach(k=>houses[k]={xp:0,days:0,last:'',lastGain:0});
    Object.entries(perDay).forEach(([date,buckets])=>{
      Object.entries(buckets).forEach(([key,data])=>{
        // Ordinary construction is capped per House per day. Boss victories are landmarks and sit outside the cap.
        const normal=Math.min(20,Math.max(0,data.raw||0));
        const finalGain=normal+Math.max(0,data.bonus||0);
        houses[key].xp+=finalGain;
        if(finalGain>0){houses[key].days++;if(!houses[key].last||date>houses[key].last){houses[key].last=date;houses[key].lastGain=finalGain}}
      });
    });
    return houses;
  }

  function level44(xp){let l=0;for(let i=0;i<thresholds44.length;i++)if(xp>=thresholds44[i])l=i;return l}
  function stats44(key,ledger){
    const x=ledger[key]||{xp:0,days:0,last:'',lastGain:0},level=level44(x.xp),start=thresholds44[level]||0,next=thresholds44[level+1]??null;
    const pct=next===null?100:clamp44(Math.round((x.xp-start)/(next-start)*100),0,100);
    return {...x,level,start,next,pct,stage:stageNames44[level]||`Уровень ${level}`};
  }
  function formatLast44(date){if(!date)return'ещё не строился';const age=Math.floor((parse44(localDate44())-parse44(date))/DAY);if(age===0)return'сегодня';if(age===1)return'вчера';return fmt(date)}
  function practicesFor44(key){return (state.practices||[]).filter(p=>primary44(p)===key||secondary44(p)===key)}

  function houseCard44(key,ledger){
    const m=houseMeta44[key],s=stats44(key,ledger),ps=practicesFor44(key),art=m.art?`<img src="${m.art}" alt="" draggable="false">`:'';
    const nextText=s.next===null?'Максимальная стадия':`До следующей стадии ${(s.next-s.xp).toLocaleString('ru-RU')} строительства`;
    const practiceTags=key==='creative'
      ? (state.creativeLines||[]).map(l=>`<button class="house-practice44" data-edit-line="${l.id}">${esc(l.title)}</button>`).join('')
      : key==='work'
        ? (state.projects||[]).filter(p=>p.status==='active').map(p=>`<span class="house-practice44 static">${esc(p.title)}</span>`).join('')
        : ps.map(p=>`<button class="house-practice44" data-edit-practice="${p.id}">${esc(p.name)}${primary44(p)===key?'':' · +4'}</button>`).join('');
    const addButton=!['work','creative'].includes(key)?`<button class="soft house-add44" data-add-practice="${key}">＋ практика</button>`:'';
    return `<article class="house-card44 house-${key}44">
      <div class="house-art44">${art}<span class="house-icon44">${m.icon}</span></div>
      <div class="house-body44">
        <div class="house-title44"><div><div class="v2-kicker">${esc(m.element)} · стадия ${s.level}/${thresholds44.length-1}</div><h2>${esc(m.name)}</h2></div><strong>${s.xp.toLocaleString('ru-RU')}</strong></div>
        <p>${esc(m.note)}</p>
        <div class="house-stage44"><span>${esc(s.stage)}</span><small>${nextText}</small></div>
        <div class="house-progress44"><i style="width:${s.pct}%"></i></div>
        <div class="house-facts44"><span><b>${s.days}</b><small>дней строительства</small></span><span><b>${formatLast44(s.last)}</b><small>последний вклад</small></span></div>
        <details class="house-details44"><summary>Что строит это владение <span>▾</span></summary><div class="house-practices44">${practiceTags||'<span class="v2-sub">Пока ничто.</span>'}${addButton}</div></details>
      </div>
    </article>`;
  }

  function economyLegend44(){return `<article class="house-rules44">
    <div><div class="v2-kicker">Как строится мир</div><h2>Действие становится кирпичом</h2></div>
    <div class="house-rule-grid44">
      <div><b>+10</b><span>основному Дому за выполненную практику</span></div>
      <div><b>+4</b><span>дополнительному Дому, если он указан</span></div>
      <div><b>20</b><span>максимум строительства одного Дома за день — фарм не нужен</span></div>
      <div><b>+100</b><span>Кузнице за настоящую победу над боссом</span></div>
    </div>
    <p>Ничего не сгорает. Неделя тишины не отнимает ни стену, ни этаж, ни уже прожитую историю.</p>
  </article>`}

  branchesView=function(){
    const ledger=buildLedger44();
    return `<div class="v2-wrap houses-page44">
      <div class="houses-hero44"><div><div class="v2-kicker">Владения персонажа</div><h1 class="v2-title">То, что уже построено жизнью</h1><p>Домики — накопленная часть персонажа. Ресурсы на экране дня — погода сейчас. Одно не заменяет другое.</p></div></div>
      ${economyLegend44()}
      <div class="houses-grid44">${Object.keys(houseMeta44).map(k=>houseCard44(k,ledger)).join('')}</div>
    </div>`;
  };






  // Replace the old engineering-style branch weights with one main House + optional secondary House.


  // One-time normalization: preserve existing meaning but make future editing explicit.
  let changed44=false;
  (state.practices||[]).forEach(p=>{
    const main=primary44(p),second=secondary44(p);
    if(!p.housePrimary){p.housePrimary=main;changed44=true}
    if(p.houseSecondary===undefined){p.houseSecondary=second;changed44=true}
  });
  if(changed44)save();

  function patchNav44(){
    const memory=document.querySelector('[data-nav="memory"]');if(memory)memory.remove();
    const branches=document.querySelector('[data-nav="branches"] small');if(branches)branches.textContent='Владения';
  }
  patchNav44();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',patchNav44,{once:true});
  render();
})();

;

/* Источник: gameplay-v45.js */
// RPG Life v45 — mobile Year repair + practice gold restored + seven House resources.
(function(){
  const HOUSE45={
    health:{name:'Дом Тела',short:'Тело',icon:'◆'},
    presence:{name:'Дом Присутствия',short:'Присутствие',icon:'✧'},
    work:{name:'Кузница Дела',short:'Дело',icon:'⚙'},
    creative:{name:'Башня Творчества',short:'Творчество',icon:'✦'},
    study:{name:'Обсерватория Знания',short:'Знание',icon:'◇'},
    publicity:{name:'Маяк',short:'Публичность',icon:'◉'},
    infrastructure:{name:'Усадьба',short:'Усадьба',icon:'▣'}
  };
  const TEMP45={inspiration:{name:'Вдохновение',icon:'✦'},calm:{name:'Спокойствие',icon:'☾'},energy:{name:'Энергия',icon:'⚡'},recognition:{name:'Узнавание',icon:'◈'}};

  state.wallet=state.wallet||{gold:0,diamonds:0};
  state.houseResources=state.houseResources&&typeof state.houseResources==='object'&&!Array.isArray(state.houseResources)?state.houseResources:{};
  state.houseResourceLedger=Array.isArray(state.houseResourceLedger)?state.houseResourceLedger:[];
  Object.keys(HOUSE45).forEach(k=>{if(!Number.isFinite(Number(state.houseResources[k])))state.houseResources[k]=0});

  const safeNum45=(n,min=0,max=9999)=>Math.max(min,Math.min(max,Math.round(Number(n)||0)));
  const split45=v=>String(v||'').split(/[;,]/).map(x=>x.trim()).filter(Boolean);
  const signed45=n=>Math.max(-20,Math.min(20,Math.round(Number(n)||0)));
  const gold45=()=>'<img class="currency-img35 currency-gold35" src="assets/currency-gold.png" alt="золото">';

  function order45(p){
    return Object.entries(p?.branches||{}).filter(([k,v])=>HOUSE45[k]&&Number(v)>0).sort((a,b)=>Number(b[1])-Number(a[1])).map(([k])=>k);
  }
  function primary45(p){return p?.housePrimary&&HOUSE45[p.housePrimary]?p.housePrimary:order45(p)[0]||'health'}
  function secondary45(p){
    if(p?.houseSecondary&&HOUSE45[p.houseSecondary]&&p.houseSecondary!==primary45(p))return p.houseSecondary;
    return order45(p).find(k=>k!==primary45(p))||'';
  }
  function houseOptions45(selected='',empty=false){
    return (empty?'<option value="">Нет</option>':'')+Object.entries(HOUSE45).map(([k,m])=>`<option value="${k}" ${selected===k?'selected':''}>${esc(m.name)}</option>`).join('');
  }
  function variantsText45(p){return (p?.variants||[]).map(v=>`${v.name}|${v.kcal||0}`).join('; ')}
  function configuredRewardMap45(p){
    const main=primary45(p),second=secondary45(p);
    if(p?.houseResourceRewards&&typeof p.houseResourceRewards==='object'&&!Array.isArray(p.houseResourceRewards)){
      const out={};
      [main,second].filter(Boolean).forEach(k=>{out[k]=safeNum45(p.houseResourceRewards[k],0,999)});
      return out;
    }
    const out={[main]:1};if(second)out[second]=1;return out;
  }

  openPracticeEditor=function(id,branch){
    const p=id?(state.practices||[]).find(x=>x.id===id):null;
    const main=p?primary45(p):(HOUSE45[branch]?branch:'health'),second=p?secondary45(p):'';
    const r=p?.rhythm||{type:'timesWeek',value:1},fx=p?.resourceEffects||{},type=p?.practiceType||'standard',houseRewards=configuredRewardMap45(p||{housePrimary:main,houseSecondary:second});
    openModal(`<div class="modal-head"><div><div class="v2-kicker">Практика</div><h2>${p?'Изменить':'Добавить'}</h2></div><button class="close">×</button></div><form id="practiceFormV45">
      <label>Название<input name="name" required value="${esc(p?.name||'')}"></label>
      <label>Тип практики<select name="practiceType"><option value="standard" ${type!=='checklist'?'selected':''}>Обычная</option><option value="checklist" ${type==='checklist'?'selected':''}>Составная · галочки</option></select></label>
      <label class="check-items-setting45">Пункты составной практики<input name="checkItems" value="${esc((p?.checkItems||[]).join('; '))}" placeholder="пункт 1; пункт 2; пункт 3"></label>

      <section class="house-editor44 reward-editor45"><div><b>Награда за выполнение</b><small>Обычное золото Сокровищницы. Старые записи не пересчитываются.</small></div><label class="practice-gold-field45"><span>${gold45()} Золото</span><input name="rewardGold" type="number" min="0" step="1" value="${Math.max(0,Number(p?.rewardGold||0))}"></label></section>

      <section class="house-editor44"><div><b>Что это строит</b><small>Практика принадлежит основному Дому и, при желании, ещё одному.</small></div><label>Основной Дом<select name="housePrimary" id="housePrimary45">${houseOptions45(main)}</select></label><label>Дополнительный Дом <small>необязательно</small><select name="houseSecondary" id="houseSecondary45">${houseOptions45(second,true)}</select></label></section>

      <section class="house-editor44 house-resource-editor45"><div><b>Материалы за выполненную практику</b><small>Выбери основной Дом, затем укажи награду за полноценное выполнение. Доступны только ресурсы Домов, к которым относится практика.</small></div>${Object.entries(HOUSE45).map(([k,m])=>`<label class="house-resource-row45" data-house-resource-row45="${k}"><span><b>${m.icon}</b> ${esc(globalThis.RPGWorldCatalog?.materials?.[k]?.name||m.name)} · ${esc(m.name)}</span><input name="houseResource_${k}" type="number" min="0" max="999" step="1" value="${safeNum45(houseRewards[k],0,999)}"></label>`).join('')}</section>

      <section class="house-editor44 resource-editor44"><div><b>Состояние после действия</b><small>Это временная погода персонажа, отдельно от строительных ресурсов.</small></div>${Object.entries(TEMP45).map(([k,m])=>`<div class="weight-row"><span>${m.icon} ${m.name}</span><input name="resource_${k}" type="number" min="-20" max="20" step="1" value="${Number(fx[k]||0)}"></div>`).join('')}<label>Эффект действует, дней<input name="resourceEffectDays" type="number" min="1" max="365" value="${Math.max(1,Number(p?.resourceEffectDays||1))}"></label></section>

      <label>Желательный ритм<select name="rhythmType"><option value="timesWeek" ${r.type==='timesWeek'?'selected':''}>N раз в неделю</option><option value="weeklyAmount" ${r.type==='weeklyAmount'?'selected':''}>Количество за неделю</option><option value="daily" ${r.type==='daily'?'selected':''}>Ежедневно</option><option value="everyDays" ${r.type==='everyDays'?'selected':''}>Раз в N дней</option><option value="soft" ${r.type==='soft'?'selected':''}>Без жёсткой частоты</option></select></label>
      <div class="form-grid"><label>Число<input name="rhythmValue" type="number" min="0" value="${r.value??''}"></label><label>Единица<input name="unit" value="${esc(r.unit||'')}"></label></div>
      <label>Показатели<input name="metrics" value="${esc((p?.metrics||[]).join('; '))}"></label>
      <label>Варианты дневной записи и расход<input name="variants" value="${esc(variantsText45(p))}" placeholder="Интервалка|200; Ноги|150"></label>
      ${p?.id==='steps'?`<div class="form-grid"><label>Шагов в правиле<input name="stepAmount" type="number" value="${p.calorieRule?.amount||10000}"></label><label>ккал за это количество<input name="stepKcal" type="number" value="${p.calorieRule?.kcal||0}"></label></div>`:''}
      <label class="quiet-practice-toggle"><input type="checkbox" name="hideFromTimeline" ${p?.hideFromTimeline?'checked':''}><span><b>Не отмечать в глобальном календаре и неделе</b><small>Практика всё равно даёт ресурс и строит Дом.</small></span></label>
      <div class="modal-actions"><button class="primary">Сохранить</button>${p?`<button type="button" class="danger-soft" id="deletePracticeV45">Удалить</button>`:''}</div>
    </form>`);

    const form=document.querySelector('#practiceFormV45'),mainSel=document.querySelector('#housePrimary45'),secondSel=document.querySelector('#houseSecondary45');
    const refreshResourceRows=()=>{
      const a=String(mainSel?.value||'health'),b=String(secondSel?.value||'');
      document.querySelectorAll('[data-house-resource-row45]').forEach(row=>{const k=row.dataset.houseResourceRow45;row.hidden=!(k===a||(b&&b!==a&&k===b))});
    };
    mainSel?.addEventListener('change',refreshResourceRows);secondSel?.addEventListener('change',refreshResourceRows);refreshResourceRows();
    globalThis.RPGPracticeEditor?.mount(form,p);

    form.onsubmit=e=>{
      e.preventDefault();
      const f=new FormData(form),target=p||{id:uid()},main=String(f.get('housePrimary')||'health'),secondRaw=String(f.get('houseSecondary')||''),second=secondRaw&&secondRaw!==main?secondRaw:'';
      const branches={[main]:10};if(second)branches[second]=4;
      const effects={};Object.keys(TEMP45).forEach(k=>{const v=signed45(f.get('resource_'+k));if(v)effects[k]=v});
      const houseResourceRewards={[main]:safeNum45(f.get('houseResource_'+main),0,999)};if(second)houseResourceRewards[second]=safeNum45(f.get('houseResource_'+second),0,999);
      const rhythmType=String(f.get('rhythmType')||'soft'),val=Number(f.get('rhythmValue'))||null,rhythm={type:rhythmType};
      if(['timesWeek','everyDays'].includes(rhythmType))rhythm.value=val||1;
      if(rhythmType==='weeklyAmount'){rhythm.value=val||1;rhythm.unit=String(f.get('unit')||'ед.')}
      const variants=split45(f.get('variants')).map(x=>{const [name,kcal]=x.split('|');return{name:String(name||'').trim(),kcal:Number(kcal)||0}}).filter(x=>x.name);
      Object.assign(target,{
        name:String(f.get('name')||'').trim(),
        practiceType:f.get('practiceType')==='checklist'?'checklist':'standard',
        checkItems:split45(f.get('checkItems')),
        rewardGold:safeNum45(f.get('rewardGold'),0,99999),
        housePrimary:main,houseSecondary:second,houseResourceRewards,
        branches,rhythm,metrics:split45(f.get('metrics')),variants,
        resourceEffects:effects,resourceEffectDays:Math.max(1,Math.min(365,Number(f.get('resourceEffectDays'))||1)),
        hideFromTimeline:f.get('hideFromTimeline')==='on'
      });
      globalThis.RPGPracticeEditor?.collect(form,target);
      if(target.id==='steps')target.calorieRule={amount:Number(f.get('stepAmount'))||10000,kcal:Number(f.get('stepKcal'))||0};
      if(!p)state.practices.push(target);
      save();document.querySelector('#modal')?.close();render();
    };
    document.querySelector('#deletePracticeV45')?.addEventListener('click',()=>{if(confirm('Удалить практику? Старые записи останутся в истории.')){state.practices=state.practices.filter(x=>x.id!==p.id);save();document.querySelector('#modal')?.close();render()}});
  };

  function grantMap45(p){return configuredRewardMap45(p)}
  function grantLog45(log,p){
    if(!log||!p||p.rewardRecipe||state.houseResourceLedger.some(x=>x.sourceLogId===log.id))return false;
    const rewards=grantMap45(p),granted={};
    Object.entries(rewards).forEach(([k,v])=>{const amount=safeNum45(v,0,999);if(!HOUSE45[k]||!amount)return;state.houseResources[k]=Number(state.houseResources[k]||0)+amount;granted[k]=amount});
    if(!Object.keys(granted).length){log.houseResourceGranted={};return false}
    log.houseResourceGranted=granted;
    state.houseResourceLedger.push({id:uid(),sourceLogId:log.id,practiceId:p.id,date:log.date,at:new Date().toISOString(),granted:{...granted}});
    return true;
  }

  const logBefore45=logPractice;
  logPractice=function(id,logId=null){
    const before=new Set((state.practiceLogs||[]).map(x=>x.id)),dateAtOpen=selectedDate;
    logBefore45(id,logId);
    const form=document.querySelector('#logFormV17')||document.querySelector('#logForm')||document.querySelector('#checkPracticeForm37')||document.querySelector('#checkPracticeForm36');
    if(!form||logId)return;
    const p=(state.practices||[]).find(x=>x.id===id),map=p?(p.rewardRecipe?.materials||grantMap45(p)):{},bits=Object.entries(map).filter(([k,v])=>HOUSE45[k]&&Number(v)>0).map(([k,v])=>`${HOUSE45[k].icon} +${Number(v)}`);
    if(bits.length){
      const head=document.querySelector('#modal .modal-head > div');
      if(head&&!head.querySelector('.practice-house-reward45'))head.insertAdjacentHTML('beforeend',`<div class="practice-house-reward45">Ресурс: ${bits.join(' · ')}</div>`);
    }
    form.addEventListener('submit',()=>setTimeout(()=>{
      const practice=(state.practices||[]).find(x=>x.id===id);if(!practice)return;
      let changed=false;
      (state.practiceLogs||[]).filter(l=>l.practiceId===id&&l.date===dateAtOpen&&!before.has(l.id)).forEach(l=>{if(grantLog45(l,practice))changed=true});
      if(changed){save();render();if(typeof toast==='function')toast('Ресурс владения получен')}
    },0),{once:true});
  };

  function revokeHouseGrant45(logId){
    const rows=(state.houseResourceLedger||[]).filter(x=>x.sourceLogId===logId);
    rows.forEach(row=>Object.entries(row.granted||{}).forEach(([k,v])=>{if(HOUSE45[k])state.houseResources[k]=Math.max(0,Number(state.houseResources[k]||0)-Math.max(0,Number(v)||0))}));
    state.houseResourceLedger=(state.houseResourceLedger||[]).filter(x=>x.sourceLogId!==logId);
  }

  deleteLog=function(id){
    const l=(state.practiceLogs||[]).find(x=>x.id===id);if(!l)return;
    if(!confirm('Удалить запись?'))return;
    const reward=Math.max(0,Number(l.rewardGoldGranted||0));
    if(reward)state.wallet.gold=Math.max(0,Number(state.wallet.gold||0)-reward);
    if(Array.isArray(state.currencyLedger))state.currencyLedger=state.currencyLedger.filter(x=>!(x.sourceLogId===id||x.ledgerKey===`practice:${id}`));
    revokeHouseGrant45(id);
    if(typeof bankRemoveByRef==='function')bankRemoveByRef(id);
    state.practiceLogs=state.practiceLogs.filter(x=>x.id!==id);
    save();render();
  };

  function resourceStrip45(){
    return `<section class="house-resource-strip45"><div class="house-resource-strip-head45"><div><div class="v2-kicker">Ресурсы владений</div><b>Материалы мира</b></div><small>Пока символами — экономику прикрутим позже.</small></div><div class="house-resource-grid45">${Object.entries(HOUSE45).map(([k,m])=>`<div class="house-resource-chip45 house-resource-${k}45" title="${esc(m.name)}"><span>${m.icon}</span><b>${Number(state.houseResources[k]||0).toLocaleString('ru-RU')}</b><small>${esc(m.short)}</small></div>`).join('')}</div></section>`;
  }
  const branchesBefore45=branchesView;
  branchesView=function(){
    let html=branchesBefore45();
    const marker='<article class="house-rules44">';
    return html.includes(marker)?html.replace(marker,resourceStrip45()+marker):resourceStrip45()+html;
  };

  yearView=function(){
    const y=new Date().getFullYear(),memory=state.dayMemories?.[selectedDate]||'';
    return `<div class="v2-wrap year-page45"><h1 class="v2-title">Карта года · ${y}</h1><div class="months-grid">${Array.from({length:12},(_,m)=>monthHTML(y,m)).join('')}</div><div class="v2-card calendar-detail year-detail45"><h3>${fmt(selectedDate)}</h3><div class="year-day-events45">${todayLog()}</div>${memory?`<div class="calendar-memory36 year-memory45"><div class="v2-kicker">Чем запомнился день</div><p>${esc(memory)}</p></div>`:''}</div></div>`;
  };

  save();
  render();
})();

;

/* Источник: gameplay-v47.js */
// RPG Life v47 — calendar focus, positive period reports, home reorder, buff start dates, deficit history.
(function(){
  const REPORTS_KEY47='periodReports47';
  const FOCUS_KEY47='rpg-life-calendar-focus-v47';
  let calendarFocus47=localStorage.getItem(FOCUS_KEY47)||'all';

  const HOUSE47={
    health:{name:'Дом Тела',short:'Тело'},
    presence:{name:'Дом Присутствия',short:'Присутствие'},
    work:{name:'Кузница Дела',short:'Дело'},
    creative:{name:'Башня Творчества',short:'Творчество'},
    study:{name:'Обсерватория Знания',short:'Знание'},
    publicity:{name:'Маяк',short:'Публичность'},
    infrastructure:{name:'Усадьба',short:'Усадьба'}
  };

  const pad47=n=>String(n).padStart(2,'0');
  const localISO47=(d=new Date())=>`${d.getFullYear()}-${pad47(d.getMonth()+1)}-${pad47(d.getDate())}`;
  const parse47=s=>new Date(`${s}T12:00:00`);
  const iso47=d=>`${d.getFullYear()}-${pad47(d.getMonth()+1)}-${pad47(d.getDate())}`;
  const shift47=(date,n)=>{const d=parse47(date);d.setDate(d.getDate()+n);return iso47(d)};
  const startWeek47=date=>{const d=parse47(date),n=(d.getDay()+6)%7;d.setDate(d.getDate()-n);return iso47(d)};
  const endWeek47=date=>shift47(startWeek47(date),6);
  const endMonth47=date=>{const d=parse47(date);return iso47(new Date(d.getFullYear(),d.getMonth()+1,0))};
  const startMonth47=date=>{const d=parse47(date);return `${d.getFullYear()}-${pad47(d.getMonth()+1)}-01`};
  const quarter47=date=>Math.floor(parse47(date).getMonth()/3);
  const startQuarter47=date=>{const d=parse47(date),m=quarter47(date)*3;return iso47(new Date(d.getFullYear(),m,1))};
  const endQuarter47=date=>{const d=parse47(date),m=quarter47(date)*3;return iso47(new Date(d.getFullYear(),m+3,0))};
  const inRange47=(date,start,end)=>date>=start&&date<=end;
  const num47=v=>{const n=Number(String(v??'').replace(',','.'));return Number.isFinite(n)?n:0};
  const fmtNum47=n=>Number(n||0).toLocaleString('ru-RU',{maximumFractionDigits:1});
  const esc47=s=>typeof esc==='function'?esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtShort47=date=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(parse47(date));
  const fmtMonth47=date=>new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(parse47(date));
  const fmtFull47=date=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(parse47(date));

  state[REPORTS_KEY47]=Array.isArray(state[REPORTS_KEY47])?state[REPORTS_KEY47]:[];

  function houseKey47(p){
    if(p?.housePrimary&&HOUSE47[p.housePrimary])return p.housePrimary;
    return Object.entries(p?.branches||{}).filter(([k,v])=>HOUSE47[k]&&Number(v)>0).sort((a,b)=>Number(b[1])-Number(a[1]))[0]?.[0]||'health';
  }
  function visiblePractices47(){return (state.practices||[]).filter(p=>!p.hideFromTimeline)}
  function visiblePracticeIds47(){return new Set(visiblePractices47().map(p=>p.id))}
  function practice47(id){return (state.practices||[]).find(p=>p.id===id)}
  function line47(id){return (state.creativeLines||[]).find(l=>l.id===id)}

  function bossVictories47(date=null){
    const rows=[];
    (state.achievements||[]).filter(a=>a.type==='bossVictory'&&(!date||a.date===date)).forEach(a=>rows.push({key:`a:${a.id}`,date:a.date,title:String(a.title||'Победа над боссом').replace(/^Победа над боссом:\s*/,'')}));
    (state.bosses||[]).forEach(b=>(b.victoryHistory||[]).forEach(v=>{
      if(date&&v.date!==date)return;
      const key=`b:${b.id}:${v.run||1}:${v.date}`;
      if(rows.some(x=>x.date===v.date&&x.title.startsWith(b.title)))return;
      rows.push({key,date:v.date,title:`${b.title}${v.run&&v.run>1?` · ${v.run} пришествие`:''}`});
    }));
    return rows.filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date));
  }

  function metricSummary47(p,logs){
    const minutes=new Set(),seconds=new Set(),steps=new Set(),others=new Set();
    logs.forEach(l=>Object.keys(l.metrics||{}).forEach(k=>{
      if(/мин/i.test(k))minutes.add(k);
      else if(/сек/i.test(k))seconds.add(k);
      else if(/шаг/i.test(k))steps.add(k);
      else others.add(k);
    }));
    const out=[];
    const sumKeys=keys=>logs.reduce((n,l)=>n+[...keys].reduce((m,k)=>m+num47(l.metrics?.[k]),0),0);
    const min=sumKeys(minutes);if(min)out.push(`${fmtNum47(min)} мин`);
    const sec=sumKeys(seconds);if(sec)out.push(`${fmtNum47(sec)} сек`);
    const st=sumKeys(steps);if(st)out.push(`${fmtNum47(st)} шагов`);
    [...others].forEach(k=>{const n=logs.reduce((s,l)=>s+num47(l.metrics?.[k]),0);if(n)out.push(`${fmtNum47(n)} ${k.toLowerCase()}`)});
    return out.slice(0,4);
  }

  function collectPeriod47(start,end){
    const allowed=visiblePracticeIds47(),items=[];
    visiblePractices47().forEach(p=>{
      const logs=(state.practiceLogs||[]).filter(l=>l.practiceId===p.id&&inRange47(l.date,start,end));
      if(!logs.length)return;
      items.push({type:'practice',id:p.id,name:p.name||'Практика',count:logs.length,house:houseKey47(p),details:metricSummary47(p,logs)});
    });
    (state.creativeLines||[]).forEach(line=>{
      const logs=(state.creativeLogs||[]).filter(l=>l.lineId===line.id&&inRange47(l.date,start,end));
      if(!logs.length)return;
      const byUnit=new Map();
      logs.forEach(l=>{if(l.amount==null)return;const unit=String(l.unit||'ед.').trim()||'ед.',key=unit.toLowerCase();byUnit.set(key,{unit,total:(byUnit.get(key)?.total||0)+num47(l.amount)})});
      const details=[...byUnit.values()].filter(x=>x.total).map(x=>`${fmtNum47(x.total)} ${x.unit}`).slice(0,4);
      items.push({type:'creative',id:line.id,name:line.title||'Творчество',count:logs.length,house:'creative',details});
    });
    const victories=bossVictories47().filter(v=>inRange47(v.date,start,end));
    const bosses=victories.map(v=>v.title);
    const dates=new Set();
    (state.practiceLogs||[]).filter(l=>allowed.has(l.practiceId)&&inRange47(l.date,start,end)).forEach(l=>dates.add(l.date));
    (state.creativeLogs||[]).filter(l=>inRange47(l.date,start,end)).forEach(l=>dates.add(l.date));
    victories.forEach(v=>dates.add(v.date));
    const actionCount=items.reduce((n,x)=>n+x.count,0)+bosses.length;
    return {items,bosses,days:dates.size,actionCount,directions:items.length+(bosses.length?1:0)};
  }

  function reportTitle47(type,end){
    if(type==='week')return `Итоги недели · ${fmtShort47(shift47(end,-6))} — ${fmtShort47(end)}`;
    if(type==='month')return `Итоги месяца · ${fmtMonth47(end)}`;
    const q=quarter47(end)+1;return `Итоги ${q} квартала · ${parse47(end).getFullYear()}`;
  }
  function praise47(type,data){
    const span=type==='week'?'За эту неделю':type==='month'?'За этот месяц':'За этот квартал';
    const noun=data.actionCount===1?'зафиксированное действие':'зафиксированных действий';
    const dirs=data.directions===1?'направлении':'направлениях';
    return `${span} ты накопила ${data.actionCount} ${noun} в ${Math.max(1,data.directions)} ${dirs}. Это уже не намерение и не список дел — это прожитая масса. Хорошая, настоящая работа.`;
  }
  function buildReport47(type,start,end){
    const data=collectPeriod47(start,end);if(!data.actionCount)return null;
    return {id:`report:${type}:${end}`,type,date:end,start,end,title:reportTitle47(type,end),praise:praise47(type,data),...data,generatedAt:new Date().toISOString()};
  }
  function sameReport47(a,b){
    if(!a||!b)return false;
    const pick=x=>({type:x.type,date:x.date,start:x.start,end:x.end,title:x.title,praise:x.praise,items:x.items,bosses:x.bosses,days:x.days,actionCount:x.actionCount,directions:x.directions});
    return JSON.stringify(pick(a))===JSON.stringify(pick(b));
  }

  function earliestActivity47(){
    const allowed=visiblePracticeIds47(),dates=[];
    (state.practiceLogs||[]).forEach(l=>{if(allowed.has(l.practiceId)&&l.date)dates.push(l.date)});
    (state.creativeLogs||[]).forEach(l=>{if(l.date)dates.push(l.date)});
    bossVictories47().forEach(v=>dates.push(v.date));
    dates.sort();return dates[0]||localISO47();
  }
  function ensureReports47(){
    const today47=localISO47(),first=earliestActivity47(),reports=state[REPORTS_KEY47];let changed=false;
    const upsert=(type,start,end)=>{
      if(end>today47)return;
      const next=buildReport47(type,start,end),i=reports.findIndex(r=>r.id===`report:${type}:${end}`);
      if(!next){if(i>=0&&end===today47){reports.splice(i,1);changed=true}return}
      if(i<0){reports.push(next);changed=true}
      else if(end===today47&&!sameReport47(reports[i],next)){reports[i]=next;changed=true}
    };

    let ws=startWeek47(first),we=endWeek47(ws),guard=0;
    while(we<=today47&&guard++<800){upsert('week',ws,we);ws=shift47(ws,7);we=shift47(we,7)}

    let md=parse47(startMonth47(first));guard=0;
    while(guard++<300){const ms=iso47(md),me=endMonth47(ms);if(me>today47)break;upsert('month',ms,me);md=new Date(md.getFullYear(),md.getMonth()+1,1)}

    let qd=parse47(startQuarter47(first));guard=0;
    while(guard++<100){const qs=iso47(qd),qe=endQuarter47(qs);if(qe>today47)break;upsert('quarter',qs,qe);qd=new Date(qd.getFullYear(),qd.getMonth()+3,1)}

    if(changed){reports.sort((a,b)=>a.date.localeCompare(b.date)||a.type.localeCompare(b.type));save()}
    return changed;
  }

  function reportTypeLabel47(type){return type==='week'?'Неделя':type==='month'?'Месяц':'Квартал'}
  function reportCard47(r,compact=false){
    const rows=(r.items||[]).map(x=>`<div class="report-row47 house-${esc47(x.house)}47"><span><b>${esc47(x.name)}</b><small>${x.count} ${x.type==='creative'?'сесс.':'раз'}</small></span><strong>${esc47((x.details||[]).join(' · ')||'сделано')}</strong></div>`).join('');
    const bosses=(r.bosses||[]).length?`<div class="report-bosses47"><small>⚔ Победы</small>${r.bosses.map(x=>`<b>${esc47(x)}</b>`).join('')}</div>`:'';
    if(compact)return `<button class="report-mini47" type="button" data-report-date47="${r.date}"><span>${reportTypeLabel47(r.type)}</span><b>${esc47(r.title.replace(/^Итоги (?:недели|месяца|\d квартала) · /,''))}</b><small>${r.actionCount} действий · ${r.days} дней</small></button>`;
    return `<article class="period-report47 report-${r.type}47"><div class="report-top47"><div><div class="v2-kicker">${reportTypeLabel47(r.type)} · только сделанное</div><h3>${esc47(r.title)}</h3></div><span>✦</span></div><p class="report-praise47">${esc47(r.praise)}</p><div class="report-numbers47"><span><b>${r.days}</b><small>дней с жизнью</small></span><span><b>${r.actionCount}</b><small>действий</small></span><span><b>${r.directions}</b><small>направлений</small></span></div>${rows?`<div class="report-rows47">${rows}</div>`:''}${bosses}</article>`;
  }
  function reportsOnDate47(date){return (state[REPORTS_KEY47]||[]).filter(r=>r.date===date).sort((a,b)=>({week:1,month:2,quarter:3}[a.type]-({week:1,month:2,quarter:3}[b.type])))}

  function sourceOptions47(){
    const practices=visiblePractices47().map(p=>`<option value="p:${esc47(p.id)}" ${calendarFocus47===`p:${p.id}`?'selected':''}>${esc47(p.name)}</option>`).join('');
    const creative=(state.creativeLines||[]).map(l=>`<option value="c:${esc47(l.id)}" ${calendarFocus47===`c:${l.id}`?'selected':''}>${esc47(l.title)}</option>`).join('');
    return `<option value="all" ${calendarFocus47==='all'?'selected':''}>Все события</option><option value="reports" ${calendarFocus47==='reports'?'selected':''}>📜 Отчёты</option><option value="bosses" ${calendarFocus47==='bosses'?'selected':''}>⚔ Победы над боссами</option>${practices?`<optgroup label="Практики">${practices}</optgroup>`:''}${creative?`<optgroup label="Творческие линии">${creative}</optgroup>`:''}`;
  }

  function compact47(n){n=Number(n)||0;if(Math.abs(n)>=1000000)return`${(n/1000000).toFixed(n>=10000000?0:1)}м`;if(Math.abs(n)>=1000)return`${(n/1000).toFixed(n>=10000?0:1)}к`;return fmtNum47(n)}
  function preferredMetric47(p,logs){
    const keys=[];logs.forEach(l=>Object.keys(l.metrics||{}).forEach(k=>{if(!keys.includes(k))keys.push(k)}));
    const mins=keys.filter(k=>/мин/i.test(k)),secs=keys.filter(k=>/сек/i.test(k)),steps=keys.filter(k=>/шаг/i.test(k));
    const sum=arr=>logs.reduce((n,l)=>n+arr.reduce((m,k)=>m+num47(l.metrics?.[k]),0),0);
    let v=sum(mins);if(v)return{value:v,label:`${fmtNum47(v)} мин`,short:`${compact47(v)}м`};
    v=sum(secs);if(v)return{value:v,label:`${fmtNum47(v)} сек`,short:`${compact47(v)}с`};
    v=sum(steps);if(v)return{value:v,label:`${fmtNum47(v)} шагов`,short:compact47(v)};
    for(const k of keys){v=logs.reduce((n,l)=>n+num47(l.metrics?.[k]),0);if(v)return{value:v,label:`${fmtNum47(v)} ${k}`,short:compact47(v)}}
    return{value:logs.length,label:`${logs.length} раз`,short:`${logs.length}×`};
  }

  function dayFocus47(date){
    if(calendarFocus47==='reports'){
      const rs=reportsOnDate47(date);return{count:rs.length,short:rs.length?'📜':'',label:rs.map(r=>r.title).join(' · '),house:'reports'};
    }
    if(calendarFocus47==='bosses'){
      const bs=bossVictories47(date);return{count:bs.length,short:bs.length?'⚔':'',label:bs.map(x=>x.title).join(' · '),house:'bosses'};
    }
    if(calendarFocus47.startsWith('p:')){
      const id=calendarFocus47.slice(2),p=practice47(id);if(!p||p.hideFromTimeline)return{count:0,short:'',label:'',house:'all'};
      const logs=(state.practiceLogs||[]).filter(l=>l.practiceId===id&&l.date===date);if(!logs.length)return{count:0,short:'',label:'',house:houseKey47(p)};
      const m=preferredMetric47(p,logs);return{count:logs.length,short:m.short,label:`${p.name}: ${m.label}`,house:houseKey47(p),metric:m};
    }
    if(calendarFocus47.startsWith('c:')){
      const id=calendarFocus47.slice(2),line=line47(id),logs=(state.creativeLogs||[]).filter(l=>l.lineId===id&&l.date===date);if(!line||!logs.length)return{count:0,short:'',label:'',house:'creative'};
      const units=new Map();logs.forEach(l=>{if(l.amount!=null){const u=String(l.unit||'ед.').trim()||'ед.';units.set(u,(units.get(u)||0)+num47(l.amount))}});
      const first=[...units.entries()][0];const metric=first?{value:first[1],label:`${fmtNum47(first[1])} ${first[0]}`,short:/мин/i.test(first[0])?`${compact47(first[1])}м`:compact47(first[1])}:{value:logs.length,label:`${logs.length} сесс.`,short:`${logs.length}×`};
      return{count:logs.length,short:metric.short,label:`${line.title}: ${metric.label}`,house:'creative',metric};
    }
    const allowed=visiblePracticeIds47();
    const n=(state.practiceLogs||[]).filter(l=>allowed.has(l.practiceId)&&l.date===date).length+(state.creativeLogs||[]).filter(l=>l.date===date).length;
    return{count:n,short:n?String(n):'',label:n?`${n} событий`:'',house:'all'};
  }

  function monthHTML47(year,month){
    const first=new Date(year,month,1),days=new Date(year,month+1,0).getDate(),offset=(first.getDay()+6)%7,names=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
    let cells=`<div class="month-weekdays">${names.map(x=>`<small>${x}</small>`).join('')}</div><div class="month-days">${Array.from({length:offset},()=>'<span></span>').join('')}`;
    for(let d=1;d<=days;d++){
      const date=`${year}-${pad47(month+1)}-${pad47(d)}`,ach=(state.achievements||[]).find(a=>a.date===date),focus=dayFocus47(date),reportN=reportsOnDate47(date).length,bossN=bossVictories47(date).length;
      const heat=Math.min(3,focus.count||0),title=focus.label?` title="${esc47(focus.label)}"`:'';
      cells+=`<button data-calendar-date="${date}" class="calendar-day calendar-day47 ${ach?.tier||''} ${date===selectedDate?'selected':''} ${focus.count?'focus-hit47':''} heat-${heat}47 house-${focus.house}47 ${reportN?'has-report47':''} ${bossN?'has-boss47':''}"${title}><b>${d}</b>${focus.short?`<em>${esc47(focus.short)}</em>`:''}${calendarFocus47==='all'&&reportN?'<i class="special47">📜</i>':''}${calendarFocus47==='all'&&bossN?'<i class="boss-special47">⚔</i>':''}</button>`;
    }
    return `<article class="month-card"><h3>${new Intl.DateTimeFormat('ru-RU',{month:'long'}).format(first)}</h3>${cells}</div></article>`;
  }

  function focusDetail47(date){
    if(calendarFocus47==='all')return'';
    const f=dayFocus47(date);if(!f.count)return '<div class="calendar-focus-detail47"><small>По выбранному фильтру</small><b>В этот день записей нет.</b></div>';
    return `<div class="calendar-focus-detail47 house-${esc47(f.house)}47"><small>По выбранному фильтру</small><b>${esc47(f.label)}</b></div>`;
  }
  function bossCardsForDate47(date){const rows=bossVictories47(date);return rows.map(x=>`<div class="calendar-boss-win47"><span>⚔</span><div><small>Победа над боссом</small><b>${esc47(x.title)}</b></div></div>`).join('')}

  yearView=function(){
    ensureReports47();
    const y=new Date().getFullYear(),memory=state.dayMemories?.[selectedDate]||'',reports=reportsOnDate47(selectedDate);
    return `<div class="v2-wrap year-page45 year-page47"><div class="year-title47"><div><div class="v2-kicker">История персонажа</div><h1 class="v2-title">Карта года · ${y}</h1></div></div><article class="v2-card calendar-filter47"><label><span>Что подсветить в календаре</span><select id="calendarFocus47">${sourceOptions47()}</select></label><small>Цвет показывает Дом практики, число внутри дня — фактический объём или количество.</small></article><div class="months-grid">${Array.from({length:12},(_,m)=>monthHTML47(y,m)).join('')}</div><div class="v2-card calendar-detail year-detail45 year-detail47"><h3>${fmt(selectedDate)}</h3>${focusDetail47(selectedDate)}<div class="year-day-events45">${todayLog()}</div>${bossCardsForDate47(selectedDate)}${reports.map(r=>reportCard47(r)).join('')}${memory?`<div class="calendar-memory36 year-memory45"><div class="v2-kicker">Чем запомнился день</div><p>${esc47(memory)}</p></div>`:''}</div></div>`;
  };

  function recentReportsCard47(){
    const rows=[...(state[REPORTS_KEY47]||[])].sort((a,b)=>b.date.localeCompare(a.date)||({quarter:3,month:2,week:1}[b.type]-({quarter:3,month:2,week:1}[a.type]))).slice(0,8);
    if(!rows.length)return'';
    return `<article class="v2-card v2-span-12 reports-home47"><details><summary><div><div class="v2-kicker">Отчёты</div><h3 class="v2-title">Что уже прожито</h3></div><span>Последние ${rows.length} ▾</span></summary><div class="report-mini-grid47">${rows.map(r=>reportCard47(r,true)).join('')}</div></details></article>`;
  }
  function reorderHome47(html){
    const quick=html.match(/<article class="v2-card v2-span-8 quick-card23">[\s\S]*?<\/article>/)?.[0]||'';
    const logged=html.match(/<article class="v2-card v2-span-4"><div class="v2-kicker">Зафиксировано<\/div>[\s\S]*?<\/article>/)?.[0]||'';
    const calendar=html.match(/<article class="v2-card v2-span-12 calendar-head27">[\s\S]*?<\/article>/)?.[0]||'';
    if(!quick||!calendar)return html;
    html=html.replace(quick,'');if(logged)html=html.replace(logged,'');
    html=html.replace(calendar,calendar+quick+logged);
    const reports=recentReportsCard47();
    return reports?html.replace('</section></div>',reports+'</section></div>'):html;
  }

  function withBuffStart47(date,fn){
    const held=[];
    (state.buffDefinitions||[]).forEach(b=>{
      if(!b.startDate||date>=b.startDate)return;
      held.push([b,b.mode,b.practiceIds,b.customRule,b.conditionKind]);
      b.mode='all';b.practiceIds=[];b.customRule=null;b.conditionKind='recentWindow';
    });
    try{return fn()}finally{held.forEach(([b,mode,ids,custom,kind])=>{b.mode=mode;b.practiceIds=ids;b.customRule=custom;b.conditionKind=kind})}
  }

  const todayBefore47=todayView;
  todayView=function(){ensureReports47();return withBuffStart47(selectedDate,()=>reorderHome47(todayBefore47()))};

  function deficitHistory47(){
    if(typeof ensureCalorieBank!=='function')return'';
    const c=ensureCalorieBank(),tx=c.transactions||[];
    const food=tx.filter(t=>t.source==='food').reduce((n,t)=>n+Number(t.delta||0),0);
    const sport=tx.filter(t=>t.source==='practice').reduce((n,t)=>n+Number(t.delta||0),0);
    const other=tx.filter(t=>!['food','practice'].includes(t.source)).reduce((n,t)=>n+Number(t.delta||0),0);
    const byDate=new Map();tx.forEach(t=>{if(!t.date)return;const row=byDate.get(t.date)||{food:0,sport:0,other:0};if(t.source==='food')row.food+=Number(t.delta||0);else if(t.source==='practice')row.sport+=Number(t.delta||0);else row.other+=Number(t.delta||0);byDate.set(t.date,row)});
    const dates=[...byDate.keys()].sort().reverse().slice(0,14);
    const signed=n=>`${n>0?'+':''}${Math.round(n).toLocaleString('ru-RU')}`;
    return `<details class="deficit-history47"><summary><span>История дефицита</span><small>🍽 ${signed(food)} · 🔥 ${signed(sport)} ккал</small><i>▾</i></summary><div class="deficit-total47"><div><span>За счёт еды</span><b>${signed(food)} ккал</b></div><div><span>За счёт спорта</span><b>${signed(sport)} ккал</b></div>${Number(c.baseDone||0)?`<div><span>Стартовая база</span><b>${signed(Number(c.baseDone||0))} ккал</b></div>`:''}${other?`<div><span>Прочие корректировки</span><b>${signed(other)} ккал</b></div>`:''}</div><div class="deficit-days47">${dates.map(date=>{const r=byDate.get(date);return `<div><time>${fmtShort47(date)}</time><span>${r.food?`🍽 ${signed(r.food)}`:''}</span><span>${r.sport?`🔥 ${signed(r.sport)}`:''}</span>${r.other?`<span>± ${signed(r.other)}</span>`:''}</div>`}).join('')||'<small>Подробная история начнёт заполняться с новыми днями.</small>'}</div></details>`;
  }
  const bankCardBefore47=bankCard;
  bankCard=function(){return bankCardBefore47()+deficitHistory47()};

  const buffsBefore47=typeof buffsView==='function'?buffsView:null;
  if(buffsBefore47)buffsView=function(){return withBuffStart47(selectedDate,()=>buffsBefore47())};

  function addBuffStartBadge47(){
    document.querySelectorAll('[data-edit-buff38]').forEach(btn=>{
      const b=(state.buffDefinitions||[]).find(x=>x.id===btn.dataset.editBuff38);if(!b?.startDate)return;
      const main=btn.closest('.buff-card23')?.querySelector('.buff-main23');if(!main||main.querySelector('.buff-start-badge47'))return;
      const badge=document.createElement('div');badge.className='buff-start-badge47';badge.textContent=`С ${fmtFull47(b.startDate)}`;main.querySelector('.buff-head23')?.after(badge);
    });
  }
  function decorateBuffStart47(id=null){
    const form=document.querySelector('#buffForm38');if(!form||form.querySelector('#buffStartDate47'))return;
    const b=id?(state.buffDefinitions||[]).find(x=>x.id===id):null,before=new Set((state.buffDefinitions||[]).map(x=>x.id));
    const label=document.createElement('label');label.id='buffStartDate47';label.innerHTML=`Дата начала бафа<input name="startDate" type="date" value="${b?.startDate||''}"><small>До этой даты баф считается ещё не начавшимся.</small>`;
    const section=form.querySelector('.buff-section23');section?.before(label);
    form.addEventListener('submit',()=>{
      const value=String(form.querySelector('[name="startDate"]')?.value||'');
      if(b)b.startDate=value||null;
      setTimeout(()=>{
        const target=b||[...(state.buffDefinitions||[])].reverse().find(x=>!before.has(x.id));if(!target)return;
        target.startDate=value||null;save();render();
      },10);
    },{capture:true,once:true});
  }

  const bindBefore47=bind;
  bind=function(){
    bindBefore47();
    document.querySelector('#calendarFocus47')?.addEventListener('change',e=>{calendarFocus47=e.currentTarget.value;localStorage.setItem(FOCUS_KEY47,calendarFocus47);render()});
    document.querySelectorAll('[data-report-date47]').forEach(b=>b.onclick=()=>{selectedDate=b.dataset.reportDate47;view='year';render();setTimeout(()=>document.querySelector('.year-detail47')?.scrollIntoView({behavior:'smooth',block:'start'}),20)});
    document.querySelectorAll('[data-edit-buff38]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>decorateBuffStart47(b.dataset.editBuff38),0)));
    document.querySelector('#addBuff38')?.addEventListener('click',()=>setTimeout(()=>decorateBuffStart47(null),0));
    requestAnimationFrame(addBuffStartBadge47);
  };

  ensureReports47();
  render();
})();
;

/* Источник: gameplay-v48.js */
// RPG Life v48 — pin buff artwork to repository assets, never expiring cloud URLs.
(function(){
  const MIGRATION='buff-local-assets-v48';

  function localBuffAsset48(buff){
    const text=`${buff?.id||''} ${buff?.title||''} ${buff?.description||''}`.toLowerCase();
    if(/кладов|запас|еда|припас|милорд/.test(text))return 'assets/rpg/dwarf_supplier_01.png';
    if(/искател|поиск|исслед|хроник|знан/.test(text))return 'assets/rpg/elf_chronist_01.png';
    if(/дебаф|устал|хаос|гремлин/.test(text))return 'assets/rpg/gremlin_debuff_01.png';
    return 'assets/rpg/spirit_buff_01.png';
  }

  function ensureLocalBuffAssets48(){
    state.assetMigrations=state.assetMigrations&&typeof state.assetMigrations==='object'?state.assetMigrations:{};
    if(state.assetMigrations[MIGRATION])return false;
    (state.buffDefinitions||[]).forEach(buff=>{
      buff.imageData=localBuffAsset48(buff);
      if('imagePath' in buff)delete buff.imagePath;
      if('imageUrl' in buff)delete buff.imageUrl;
    });
    state.assetMigrations[MIGRATION]=new Date().toISOString();
    save();
    return true;
  }

  ensureLocalBuffAssets48();

  function healBuffImages48(){
    document.querySelectorAll('.buff-card23 img,.active-buff-thumb27 img').forEach(img=>{
      if(img.dataset.localFallback48)return;
      img.addEventListener('error',()=>{
        if(img.dataset.localFallback48)return;
        img.dataset.localFallback48='1';
        const card=img.closest('.buff-card23');
        const title=card?.querySelector('h3')?.textContent||'';
        img.src=localBuffAsset48({title});
      },{once:true});
    });
  }

  const renderBefore48=render;
  render=function(){
    ensureLocalBuffAssets48();
    const out=renderBefore48();
    requestAnimationFrame(healBuffImages48);
    return out;
  };

  window.rpgLocalBuffAsset48=localBuffAsset48;
  requestAnimationFrame(healBuffImages48);
})();
;
