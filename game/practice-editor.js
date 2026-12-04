(function(root){
  'use strict';
  const HOUSE_KEYS=['health','presence','work','creative','study','publicity','infrastructure'];
  const EFFECT_KEYS=['inspiration','calm','energy','recognition'];
  const MATERIAL_NAMES={health:'Живокамень',presence:'Тихостекло',work:'Горновая руда',creative:'Искронить',study:'Мнемокристалл',publicity:'Эхоянтарь',infrastructure:'Древесина'};
  const MODES=[['fixed','Фиксированная награда за выполненную запись'],['minutes','По полным отрезкам времени'],['volume','По полным порциям заданного объёма'],['checklist','Чек-лист: всё выполнено'],['once','Разовое достижение'],['goal','Накопительная цель']];
  const LEVELS={
    small:{label:'Малое действие',gold:[0,12],materials:[0,5]},
    ordinary:{label:'Обычная практика',gold:[8,32],materials:[2,14]},
    significant:{label:'Значительное усилие',gold:[18,60],materials:[5,27]},
    major:{label:'Крупный результат',gold:[30,120],materials:[8,50]},
    legendary:{label:'Легендарное достижение',gold:[50,250],materials:[12,100]}
  };
  const MODE_CODES=new Set(MODES.map(([code])=>code));
  const measured=mode=>['minutes','volume','goal'].includes(mode);
  const number=(x,max=99999,min=0)=>Math.max(min,Math.min(max,Math.floor(Number(x)||0)));
  const clean=(x,max)=>String(x??'').trim().slice(0,max);
  const find=(form,key)=>form.elements.namedItem(key);
  const field=(form,key)=>find(form,key)?.value;
  const set=(form,key,value)=>{const el=find(form,key);if(el)el.value=value??'';};
  const enabled=form=>!!find(form,'recipeEnabled')?.checked;
  const catalog=()=>root.RPGWorldCatalog||{};
  const labels=()=>catalog().houses||{};
  const isSensitive=form=>field(form,'housePrimary')==='health'||!!find(form,'recipeSensitive')?.checked;
  const metricDefault=mode=>mode==='minutes'?'Минут':'';
  const fmtNumber=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n);
  const make=(tag,text,className)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(className)n.className=className;return n;};
  const guardWord='Предупреждение';
  const maxGrantLabel='Лимит оплачиваемых единиц за день';
  function optMarkup(items){return items.map(([id,text])=>'<option value="'+id+'">'+text+'</option>').join('');}
  function markup(){
    return `<fieldset class="rpg-recipe" aria-label="Конструктор награды за практику">
      <legend>Рецепт практики</legend>
      <label class="rpg-recipe-toggle"><input type="checkbox" name="recipeEnabled"><span><strong>Настроить свой рецепт награды</strong><small>Любые материалы, условия выполнения и прогноз. Если не включать, действует обычная настройка практики.</small></span></label>
      <div class="rpg-recipe-content" hidden>
        <div class="rpg-recipe-fields">
          <label>Описание<textarea name="recipeDescription" rows="2" maxlength="600" placeholder="Например, повторить слова и поговорить вслух"></textarea></label>
          <label>Что считается выполнением<textarea name="recipeCompletion" rows="2" maxlength="600" placeholder="Например, 30 минут осознанной практики"></textarea></label>
        </div>
        <div class="rpg-recipe-fields">
          <label>Как начислять<select name="recipeMode">${optMarkup(MODES)}</select></label>
          <label>Масштаб действия<select name="recipeDifficulty">${optMarkup(Object.entries(LEVELS).map(([id,v])=>[id,v.label]))}</select></label>
          <label>Обычная длительность (мин)<input name="recipeSuggestedMinutes" type="number" min="0" max="1440" step="1" value="0"></label>
          <label>Полноценных выполнений в неделю для прогноза<input name="recipeWeeklyTarget" type="number" min="0" max="1000" step="1" value="1"></label>
        </div>
        <div class="rpg-recipe-fields rpg-recipe-measured" hidden>
          <label>Название показателя в записи<input name="recipeMetric" maxlength="80" placeholder="Минут, Слов, Страниц"></label>
          <label><span class="rpg-recipe-unit-label">Размер оплачиваемой порции</span><input name="recipeUnitSize" type="number" min="1" max="100000" step="1" value="30"></label>
        </div>
        <div class="rpg-recipe-fields">
          <label>${maxGrantLabel}<input name="recipeMaxUnits" type="number" min="0" max="24" step="1" value="0"><small>0 = без своего лимита. Фактические записи сохраняются даже после лимита.</small></label>
          <label class="rpg-recipe-toggle"><input type="checkbox" name="recipeSensitive"><span>Чувствительная практика<small>Дом Тела защищён автоматически. Отметь здесь также чувствительные пищевые и другие практики: не более одной оплаченной единицы в день.</small></span></label>
        </div>
        <div class="rpg-recipe-heading"><div><strong>Материалы за одно выполнение</strong><small>Поставь нужное количество рядом с любым материалом. Связь с Домом и его опыт настраиваются отдельно. Основной Дом уже учтён.</small></div></div>
        <div class="rpg-recipe-materials"></div>
        <section class="rpg-recipe-forecast" aria-label="Прогноз накоплений">
          <div class="rpg-recipe-stats"><strong class="rpg-recipe-sum"></strong><p class="rpg-recipe-guidance" role="status"></p></div>
          <div class="rpg-recipe-periods"><div><h3>За неделю</h3><ul class="rpg-recipe-week"></ul></div><div><h3>За 30 дней</h3><ul class="rpg-recipe-month"></ul></div></div>
          <p class="rpg-recipe-affordable"></p>
          <small>Прогноз предполагает одну оплачиваемую единицу за выполнение, выбранный ритм и отсутствие других трат. Состояния не тратятся на стройку.</small>
        </section>
        <div class="rpg-recipe-tools"><button type="button" class="soft" data-recipe-copy>Копировать конфигурацию практики</button><small class="rpg-recipe-copy-status" role="status"></small></div>
        <label class="rpg-recipe-json" hidden>Конфигурация для копирования<textarea rows="5" readonly></textarea></label>
      </div>
    </fieldset>`;
  }
  function materialRow(key){
    const row=make('div',null,'rpg-recipe-row'), heading=make('div',null,'rpg-recipe-material-label');
    const icon=make('img');icon.src='assets/rpg/resource-icons/'+key+'.png';icon.alt='';icon.width=30;icon.height=30;heading.append(icon);
    const label=make('span');label.append(make('strong',MATERIAL_NAMES[key]),make('small',labels()[key]||''));heading.append(label);
    row.append(heading);
    const inputs=make('div',null,'rpg-recipe-row-inputs');
    function input(suffix,text,kind,max){
      const label=make('label'), el=make('input');
      label.append(make('span',text));el.name='recipe'+suffix+'_'+key;el.type=kind;
      if(kind==='number'){el.min='0';el.max=String(max);el.step='1';el.value='0';el.inputMode='numeric';}
      else label.className='rpg-recipe-link';
      el.setAttribute('aria-label',MATERIAL_NAMES[key]+' — '+text);
      label.append(el);inputs.append(label);
    }
    input('Material','Количество','number',999);
    input('XP','Опыт Дома','number',100);
    input('House','Связать с Домом','checkbox');
    row.append(inputs);
    return row;
  }

  function recipeFor(form){
    if(!enabled(form))return null;
    const mode=MODE_CODES.has(field(form,'recipeMode'))?field(form,'recipeMode'):'fixed';
    const experience={},materials={},effects={};
    const rawPrimary=field(form,'housePrimary');
    const primary=HOUSE_KEYS.includes(rawPrimary)?rawPrimary:'health';
    const houses=[primary];
    for(const key of HOUSE_KEYS){
      const material=number(field(form,'recipeMaterial_'+key),999);
      if(material)materials[key]=material;
      const xp=number(field(form,'recipeXP_'+key),100);
      if(xp)experience[key]=xp;
      if(key!==primary&&(find(form,'recipeHouse_'+key)?.checked||xp))houses.push(key);
    }
    for(const key of EFFECT_KEYS){
      const value=Number(field(form,'resource_'+key));
      if(Number.isFinite(value)&&value)effects[key]=Math.max(-20,Math.min(20,Math.round(value)));
    }
    const difficulty=Object.hasOwn(LEVELS,field(form,'recipeDifficulty'))?field(form,'recipeDifficulty'):'ordinary';
    const sensitive=isSensitive(form);
    const customCap=number(field(form,'recipeMaxUnits'),24);
    return {version:1,mode,unitSize:measured(mode)?Math.max(1,number(field(form,'recipeUnitSize'),100000)):1,
      metric:measured(mode)?clean(field(form,'recipeMetric'),80)||metricDefault(mode)||'Объём':'',
      gold:number(field(form,'rewardGold')),materials,effects,effectDays:Math.max(1,number(field(form,'resourceEffectDays'),365)),
      maxUnitsPerDay:sensitive?1:customCap,difficulty,suggestedMinutes:number(field(form,'recipeSuggestedMinutes'),1440),
      weeklyTarget:number(field(form,'recipeWeeklyTarget'),1000),description:clean(field(form,'recipeDescription'),600),
      completion:clean(field(form,'recipeCompletion'),600),sensitive,houses,experience};
  }

  function collect(form,target){
    if(!form||!target||!find(form,'recipeEnabled'))return target;
    const recipe=recipeFor(form);
    if(!recipe){delete target.rewardRecipe;return target;}
    target.rewardRecipe=recipe;
    const fields=Array.isArray(target.metrics)?target.metrics:[];
    if(measured(recipe.mode)&&!fields.some(v=>(typeof v==='string'?v:v?.label)===recipe.metric))target.metrics=[...fields,recipe.metric];
    target.practiceType=recipe.mode==='checklist'?'checklist':'standard';
    target.branches=Object.fromEntries(recipe.houses.map(k=>[k,Math.max(1,recipe.experience[k]||0)]));
    return target;
  }

  function amountsList(host,recipe,count){
    host.replaceChildren();
    host.append(make('li','Золото: '+fmtNumber(recipe.gold*count)));
    for(const key of HOUSE_KEYS){
      const qty=recipe.materials[key];
      if(qty)host.append(make('li',MATERIAL_NAMES[key]+': +'+fmtNumber(qty*count)));
    }
  }
  function projectedCount(recipe,days,form){
    const count=Math.floor(recipe.weeklyTarget*days/7);
    if(recipe.mode==='once'){
      const id=form.dataset.recipePracticeId;
      const used=id&&typeof state==='object'&&state.practiceLogs?.some(log=>log.practiceId===id&&log.recipeAward?.units>0);
      return count&&!used?1:0;
    }
    return recipe.maxUnitsPerDay?Math.min(count,recipe.maxUnitsPerDay*days):count;
  }
  function budgetHint(recipe,count){
    const data=typeof state==='object'?state:null;
    if(!data)return '';
    const built=data.world?.buildings||{};
    const buildings=catalog().buildings||{};
    const futureGold=(Number(data.wallet?.gold)||0)+recipe.gold*count;
    const futureGoods=(k)=>(Number(data.houseResources?.[k])||0)+(recipe.materials[k]||0)*count;
    const entries=Object.entries(buildings).filter(([id,b])=>{
      if(built[id]||b.experience>0||b.requires&&!built[b.requires]||b.requiresSite&&!data.world?.sites?.includes(b.requiresSite))return false;
      const c=b.cost||{};
      const extras=c.extra||c.other||c.materials||{};
      return Number(c.gold||0)<=futureGold&&Number(c.material||0)<=futureGoods(b.house)&&
        Object.entries(extras).every(([k,n])=>Number(n||0)<=futureGoods(k));
    }).slice(0,3).map(([,b])=>b.title);
    return entries.length?'Хватит ресурсов (из уже открытых чертежей): '+entries.join(', ')+'.':
      'С таким ритмом пока не хватает ресурсов на открытые чертежи. Можно копить дальше: ресурсы не исчезают.';
  }

  function refresh(form,box,sections){
    const active=enabled(form);
    box.querySelector('.rpg-recipe-content').hidden=!active;
    for(const [section,marker] of sections){
      if(active){if(section.parentElement!==box.querySelector('.rpg-recipe-content'))box.querySelector('.rpg-recipe-forecast').before(section);}
      else if(section.previousSibling!==marker)marker.after(section);
    }
    const legacySection=form.querySelector('.house-resource-editor45');
    if(legacySection)legacySection.hidden=active;
    const originalType=find(form,'practiceType');
    const legacyTypeLabel=originalType?.closest('label');
    if(legacyTypeLabel)legacyTypeLabel.hidden=active;
    if(!active)return;
    const recipe=recipeFor(form), useMetric=measured(recipe.mode);
    box.querySelector('.rpg-recipe-measured').hidden=!useMetric;
    box.querySelector('.rpg-recipe-unit-label').textContent=recipe.mode==='goal'?'Целевой общий объём':recipe.mode==='minutes'?'Минут в одном полноценном блоке':'Размер оплачиваемой порции';
    const itemLabel=form.querySelector('.check-items-setting45');
    if(originalType){
      const value=recipe.mode==='checklist'?'checklist':'standard';
      if(originalType.value!==value){originalType.value=value;originalType.dispatchEvent(new Event('change',{bubbles:false}));}
    }
    if(itemLabel){
      itemLabel.hidden=recipe.mode!=='checklist';
      if(recipe.mode==='checklist')itemLabel.style.removeProperty('display');
    }
    const total=Object.values(recipe.materials).reduce((a,b)=>a+b,0);
    const level=LEVELS[recipe.difficulty], notes=[];
    if(recipe.gold>level.gold[1]||total>level.materials[1])notes.push(guardWord+': при таком рецепте мир может развиваться заметно быстрее.');
    if(recipe.suggestedMinutes>0&&recipe.suggestedMinutes<=10&&recipe.difficulty!=='small')notes.push('Короткое действие: при желании сравни с ориентиром «Малое действие».');
    if(recipe.sensitive)notes.push('Чувствительная практика: оплачивается не больше одной единицы в день, а продолжительность в журнале сохраняется полностью.');
    if(recipe.mode==='checklist'&&!String(field(form,'checkItems')||'').split(/[;,]/).some(s=>s.trim()))notes.push('Добавь пункты чек-листа: без них нельзя получить награду за полный набор.');
    const guide=box.querySelector('.rpg-recipe-guidance');
    guide.textContent='Ориентир «'+level.label+'»: '+level.gold.join('–')+' золота и '+level.materials.join('–')+' материала суммарно. '+notes.join(' ');
    guide.classList.toggle('rpg-recipe-warning',notes.length>0);
    box.querySelector('.rpg-recipe-sum').textContent='Суммарная награда материалами: '+fmtNumber(total);
    amountsList(box.querySelector('.rpg-recipe-week'),recipe,projectedCount(recipe,7,form));
    amountsList(box.querySelector('.rpg-recipe-month'),recipe,projectedCount(recipe,30,form));
    box.querySelector('.rpg-recipe-affordable').textContent=budgetHint(recipe,projectedCount(recipe,7,form));
  }

  function mount(form,practice){
    if(!form||form.querySelector('.rpg-recipe'))return;
    if(practice?.id)form.dataset.recipePracticeId=practice.id;
    const wrapper=make('div');wrapper.innerHTML=markup();
    const box=wrapper.firstElementChild;
    const originalType=find(form,'practiceType');
    const actualType=originalType?.value||'standard';
    const anchor=form.querySelector('.reward-editor45')||form.querySelector('label');
    if(anchor)anchor.before(box);else form.prepend(box);
    const sections=['.reward-editor45','.resource-editor44'].flatMap(selector=>{
      const section=form.querySelector(selector);
      if(!section)return [];
      const marker=document.createComment('rpg-recipe-section');
      section.before(marker);return [[section,marker]];
    });
    const recipe=practice?.rewardRecipe;
    const list=box.querySelector('.rpg-recipe-materials');
    for(const key of HOUSE_KEYS)list.append(materialRow(key));
    find(form,'recipeEnabled').checked=!!recipe;
    find(form,'recipeSensitive').checked=!!recipe?.sensitive;
    const legacyRhythm=practice?.rhythm||{};
    const defaultWeekly=legacyRhythm.type==='daily'?7:legacyRhythm.type==='everyDays'?Math.floor(7/(Number(legacyRhythm.value)||1)):legacyRhythm.type==='timesWeek'?Number(legacyRhythm.value)||1:1;
    set(form,'recipeWeeklyTarget',recipe?.weeklyTarget??defaultWeekly);
    set(form,'recipeMode',recipe?.mode||((practice?.practiceType||actualType)==='checklist'?'checklist':'fixed'));
    set(form,'recipeDifficulty',recipe?.difficulty||'ordinary');
    set(form,'recipeSuggestedMinutes',recipe?.suggestedMinutes??0);
    set(form,'recipeUnitSize',recipe?.unitSize??30);
    set(form,'recipeMetric',recipe?.metric||'');
    set(form,'recipeMaxUnits',recipe?.maxUnitsPerDay??0);
    set(form,'recipeDescription',recipe?.description||'');
    set(form,'recipeCompletion',recipe?.completion||'');
    for(const key of HOUSE_KEYS){
      set(form,'recipeMaterial_'+key,recipe?.materials?.[key]??field(form,'houseResource_'+key)??0);
      set(form,'recipeXP_'+key,recipe?recipe.experience?.[key]??0:practice?.branches?.[key]??0);
      find(form,'recipeHouse_'+key).checked=recipe?!!recipe.houses?.includes(key):!!practice?.branches?.[key];
    }
    if(recipe){
      set(form,'rewardGold',recipe.gold);
      set(form,'resourceEffectDays',recipe.effectDays??1);
      for(const key of EFFECT_KEYS)set(form,'resource_'+key,recipe.effects?.[key]??0);
    }
    const typeBeforeCustom={value:actualType};
    form.addEventListener('input',e=>{if(e.target!==find(form,'recipeEnabled'))refresh(form,box,sections);});
    form.addEventListener('change',e=>{
      if(e.target===find(form,'recipeEnabled')&&originalType){
        if(!enabled(form)){
          originalType.value=typeBeforeCustom.value;
          const itemLabel=form.querySelector('.check-items-setting45');
          if(itemLabel)itemLabel.hidden=false;
          originalType.dispatchEvent(new Event('change',{bubbles:false}));
        }else typeBeforeCustom.value=originalType.value;
      }
      refresh(form,box,sections);
    });
    box.querySelector('[data-recipe-copy]').addEventListener('click',async()=>{
      const recipe=recipeFor(form);
      if(!recipe)return;
      const split=x=>String(x||'').split(/[;,]/).map(y=>y.trim()).filter(Boolean);
      const measuredFields=split(field(form,'metrics'));
      if(measured(recipe.mode)&&!measuredFields.includes(recipe.metric))measuredFields.push(recipe.metric);
      const config=JSON.stringify({name:clean(field(form,'name'),250),primaryHouse:field(form,'housePrimary'),
        rhythm:{type:field(form,'rhythmType')||'soft',value:number(field(form,'rhythmValue'),100000),unit:clean(field(form,'unit'),80)},
        metrics:measuredFields,checkItems:split(field(form,'checkItems')),rewardRecipe:recipe},null,2);
      const note=box.querySelector('.rpg-recipe-copy-status');
      try{
        if(!root.navigator?.clipboard?.writeText)throw Error('clipboard unavailable');
        await root.navigator.clipboard.writeText(config);
        note.textContent='Конфигурация скопирована.';
      }catch{
        const fallback=box.querySelector('.rpg-recipe-json');
        fallback.hidden=false;fallback.querySelector('textarea').value=config;fallback.querySelector('textarea').select();
        note.textContent='Выделил конфигурацию для ручного копирования.';
      }
    });
    refresh(form,box,sections);
  }
  root.RPGPracticeEditor=Object.freeze({mount,collect});
})(globalThis);
