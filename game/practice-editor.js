(function(root){
  'use strict';
  const HOUSE_KEYS=['health','presence','work','creative','study','publicity','infrastructure'];
  const MATERIAL_NAMES={health:'Живокамень',presence:'Тихостекло',work:'Горновая руда',creative:'Искронить',study:'Мнемокристалл',publicity:'Эхоянтарь',infrastructure:'Древесина'};
  const MODES=[['fixed','Фиксированная награда'],['minutes','По времени'],['volume','По объёму'],['checklist','Чек-лист'],['once','Разовое достижение'],['goal','Накопительная цель']];
  const RHYTHMS=[['soft','Без расписания'],['timesWeek','Несколько раз в неделю'],['daily','Ежедневно'],['everyDays','Раз в несколько дней'],['weeklyAmount','Объём за неделю']];
  const modeKeys=new Set(MODES.map(([code])=>code));
  const measured=mode=>['minutes','volume','goal'].includes(mode);
  const number=(x,max=99999,min=0)=>Math.max(min,Math.min(max,Math.floor(Number(x)||0)));
  const clean=(x,max)=>String(x??'').trim().slice(0,max);
  const list=x=>String(x||'').split(/[;,]/).map(y=>y.trim()).filter(Boolean);
  const find=(form,key)=>form.elements.namedItem(key);
  const field=(form,key)=>find(form,key)?.value;
  const set=(form,key,value)=>{const el=find(form,key);if(el)el.value=value??'';};
  const checked=(form,key)=>!!find(form,key)?.checked;
  const fmtNumber=n=>new Intl.NumberFormat('ru-RU').format(n);
  const make=(tag,value,className)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(className)n.className=className;return n;};
  const catalog=()=>root.RPGWorldCatalog||{};
  function fillOptions(select,items){select.replaceChildren(...items.map(([id,text])=>{const option=make('option',text);option.value=id;return option;}));}
  function markup(existing){
    return `<form id="practiceFormV45" class="rpg-practice-form">
      <label>Название<input name="name" required maxlength="250"></label>
      <label>Что считается выполнением<textarea name="recipeCompletion" rows="2" maxlength="600" placeholder="Например, прочитать главу или 20 минут книги"></textarea></label>
      <div class="rpg-practice-fields">
        <label>Желаемое количество <small>(объём, раз в неделю, раз в 10 дней)</small><select name="rhythmType"></select></label>
        <label data-rhythm-number hidden><span>Число</span><input name="rhythmValue" type="number" min="1" max="100000" value="1"></label>
        <label data-rhythm-unit hidden>Единица измерения<input name="unit" maxlength="80"></label>
      </div>
      <section class="rpg-practice-variants" aria-label="Варианты с галочками">
        <strong>Варианты выполнения</strong>
        <small>У каждой практики свои варианты. Например, у тренировки: ноги, пресс, спина. У рисунка: карандашом, маслом, диджитал. При записи эти варианты появятся с галочками. Можно выбрать несколько.</small>
        <div class="rpg-variant-bulk"><label>Список через запятую<input type="text" name="variantBulk" maxlength="4000" placeholder="Ноги, пресс, спина"></label><button type="button" class="soft" data-variant-bulk-add>Добавить список</button></div>
        <div data-variant-list></div>
        <button type="button" class="soft" data-variant-add>＋ Добавить вариант</button>
        <label data-check-items hidden>Обязательные пункты чек-листа<input name="checkItems" maxlength="1000" placeholder="Пункт 1; пункт 2; пункт 3"><small>Нужны только для режима «Чек-лист», когда для награды важно выполнить все пункты.</small></label>
      </section>
      <section class="rpg-practice-rewards" aria-label="Награда за выполнение">
        <div class="rpg-practice-rewards-head"><div class="context-help-title"><strong>Награда за выполнение</strong>${root.RPGHelp?.button('practice')||''}</div><label class="rpg-practice-gold"><span><img src="assets/currency-gold.png" alt=""> Золото</span><input name="rewardGold" type="number" min="0" max="99999" value="0" inputmode="numeric"></label></div>
        <div class="rpg-practice-materials"></div>
        <div class="rpg-practice-add"><button type="button" class="soft" data-material-add>Добавить ресурс</button><label data-material-picker hidden>Ресурс<select name="materialToAdd"></select></label></div>
        <p class="rpg-recipe-guidance" role="status" hidden></p>
      </section>
      <details class="rpg-practice-details" data-practice-forecast>
        <summary>Прогноз накоплений за неделю</summary>
        <p class="rpg-recipe-week"></p><small>За одну награждаемую единицу за выполнение, без учёта трат.</small>
      </details>
      <details class="rpg-practice-details" data-practice-advanced>
        <summary>Дополнительные настройки</summary>
        <div class="rpg-practice-advanced">
          <div class="rpg-practice-fields">
            <label>Основное Владение<select name="housePrimary" id="housePrimary45"></select></label>
            <label>Как начислять<select name="recipeMode"></select></label>
          </div>
          <div class="rpg-practice-fields" data-recipe-measured hidden>
            <label>Название показателя<input name="recipeMetric" maxlength="80" placeholder="Например, страницы"></label>
            <label><span data-recipe-unit-label>Объём награждаемой единицы</span><input name="recipeUnitSize" type="number" min="1" max="100000" value="30"></label>
          </div>
          <div class="rpg-practice-fields">
            <label>Лимит награждаемых единиц в день<input name="recipeMaxUnits" type="number" min="0" max="1000" value="0"><small>0 = без своего лимита. После лимита записи сохраняются.</small></label>
            <label>Дополнительные показатели записи<input name="metrics" placeholder="Через точку с запятой" maxlength="1000"></label>
          </div>
          <label class="rpg-practice-check"><input type="checkbox" name="recipeSensitive"><span>Не больше одной награды в день<small>Подходит для питания, сна, восстановления и тренировок.</small></span></label>
          <label class="rpg-practice-check"><input type="checkbox" name="hideFromTimeline"><span>Не отмечать в общем календаре и неделе<small>Практика по-прежнему даёт награду.</small></span></label>
          <label>Описание для истории<textarea name="recipeDescription" rows="2" maxlength="600"></textarea></label>
          <div class="rpg-practice-fields" data-legacy-steps hidden>
            <label>Шагов в правиле<input name="stepAmount" type="number" min="1" value="10000"></label>
            <label>ккал за это количество<input name="stepKcal" type="number" value="0"></label>
          </div>
        </div>
      </details>
      <div class="modal-actions"><button class="primary">Сохранить</button>${existing?'<button type="button" class="soft" id="archivePracticeV45">Архивировать</button>':''}</div>
    </form>`;
  }
  function materialRow(key,value){
    const row=make('div',null,'rpg-practice-material');
    const label=make('label'), icon=make('img'), qty=make('input'), remove=make('button','×','soft');
    icon.src='assets/rpg/resource-icons/'+key+'.png';icon.alt='';icon.width=28;icon.height=28;
    qty.name='recipeMaterial_'+key;qty.type='number';qty.min='0';qty.max='999';qty.step='1';qty.value=String(value);qty.inputMode='numeric';
    qty.setAttribute('aria-label',MATERIAL_NAMES[key]+' — количество');
    label.append(icon,make('span',MATERIAL_NAMES[key]),qty);
    remove.type='button';remove.dataset.materialRemove=key;remove.setAttribute('aria-label','Убрать ресурс: '+MATERIAL_NAMES[key]);row.append(label,remove);
    return row;
  }

  const sourceVariant=new WeakMap();
  function variantRow(item,showKcal){
    const row=make('div',null,'rpg-variant-row');
    row.dataset.variantRow='';
    const name=make('input'),remove=make('button','×','soft');
    name.type='text';name.placeholder='Например, магний';name.maxLength=250;name.value=item?.name||'';
    name.dataset.variantName='';name.setAttribute('aria-label','Название варианта');
    row.append(name);
    if(showKcal){
      const kcal=make('input');kcal.type='number';kcal.step='any';kcal.value=String(item?.kcal||0);kcal.dataset.variantKcal='';
      kcal.setAttribute('aria-label','Расход, ккал');kcal.title='Расход, ккал';row.append(kcal);
    }
    remove.type='button';remove.dataset.variantRemove='';remove.setAttribute('aria-label','Удалить вариант');
    row.append(remove);sourceVariant.set(row,item);return row;
  }

  const bulkNames=value=>String(value||'').split(/[,;\n]/).map(s=>clean(s,250)).filter(Boolean);
  const variantKey=name=>name.toLocaleLowerCase('ru-RU');
  function variantsFrom(form){
    const seen=new Set(),variants=[];
    for(const row of form.querySelectorAll('[data-variant-row]')){
      const name=clean(row.querySelector('[data-variant-name]').value,250),key=variantKey(name);
      if(!name||seen.has(key))continue;
      const previous=sourceVariant.get(row),kcal=row.querySelector('[data-variant-kcal]');
      variants.push({...previous,name,kcal:kcal?(Number(kcal.value)||0):(previous?.kcal||0)});
      seen.add(key);
    }
    for(const name of bulkNames(field(form,'variantBulk'))){
      const key=variantKey(name);
      if(!seen.has(key)){variants.push({name,kcal:0});seen.add(key);}
    }
    return variants;
  }

  function recipeFor(form,prior){
    const mode=modeKeys.has(field(form,'recipeMode'))?field(form,'recipeMode'):'fixed';
    const rawPrimary=field(form,'housePrimary'),primary=HOUSE_KEYS.includes(rawPrimary)?rawPrimary:'health';
    const materials=Object.fromEntries(HOUSE_KEYS.map(k=>[k,number(field(form,'recipeMaterial_'+k),999)]).filter(([,n])=>n));
    const sensitive=checked(form,'recipeSensitive');
    const rhythm=readRhythm(form);
    const weeklyTarget=rhythm.type==='daily'?7:rhythm.type==='timesWeek'?rhythm.value:rhythm.type==='everyDays'?Math.floor(7/rhythm.value):0;
    return {...prior,version:1,mode,unitSize:measured(mode)?number(field(form,'recipeUnitSize'),100000,1):1,
      metric:measured(mode)?clean(field(form,'recipeMetric'),80)||(mode==='minutes'?'Минут':'Объём'):'',
      gold:number(field(form,'rewardGold')),materials,maxUnitsPerDay:number(field(form,'recipeMaxUnits'),1000),
      difficulty:prior?.difficulty||'ordinary',weeklyTarget,description:clean(field(form,'recipeDescription'),600),
      completion:clean(field(form,'recipeCompletion'),600),sensitive,houses:[primary]};
  }
  function readRhythm(form){
    const type=field(form,'rhythmType')||'soft';
    if(['timesWeek','everyDays','weeklyAmount'].includes(type)){
      return {type,value:number(field(form,'rhythmValue'),100000,1),...(type==='weeklyAmount'?{unit:clean(field(form,'unit'),80)||'ед.'}:{})};
    }
    return {type};
  }
  function collect(form,practice){
    const recipe=recipeFor(form,practice?.rewardRecipe),primary=recipe.houses[0];
    const samePrimary=practice?.housePrimary===primary;
    const branchMap=samePrimary&&Object.hasOwn(practice.branches||{},primary)?practice.branches:{[primary]:10};
    const metrics=list(field(form,'metrics'));
    if(measured(recipe.mode)&&!metrics.includes(recipe.metric))metrics.push(recipe.metric);
    const data={name:clean(field(form,'name'),250),housePrimary:primary,houseSecondary:samePrimary?practice.houseSecondary||'':'',
      rewardRecipe:recipe,rewardGold:recipe.gold,houseResourceRewards:{...recipe.materials},branches:branchMap,rhythm:readRhythm(form),
      practiceType:recipe.mode==='checklist'?'checklist':'standard',checkItems:list(field(form,'checkItems')),metrics,
      hideFromTimeline:checked(form,'hideFromTimeline')};
    data.variants=variantsFrom(form);
    if(practice?.id==='steps')data.calorieRule={amount:Number(field(form,'stepAmount'))||10000,kcal:Number(field(form,'stepKcal'))||0};
    return data;
  }

  function refresh(form,prior){
    const recipe=recipeFor(form,prior),mode=recipe.mode;
    const rhythm=readRhythm(form);
    form.querySelector('[data-rhythm-number]').hidden=!['timesWeek','everyDays','weeklyAmount'].includes(rhythm.type);
    form.querySelector('[data-rhythm-unit]').hidden=rhythm.type!=='weeklyAmount';
    form.querySelector('[data-rhythm-number] span').textContent=rhythm.type==='everyDays'?'Интервал, дней':rhythm.type==='weeklyAmount'?'Объём в неделю':'Раз в неделю';
    form.querySelector('[data-recipe-measured]').hidden=!measured(mode);
    form.querySelector('[data-recipe-unit-label]').textContent=mode==='goal'?'Целевой общий объём':mode==='minutes'?'Минут в полном блоке':'Размер блока';
    form.querySelector('[data-check-items]').hidden=mode!=='checklist';
    const checkItems=find(form,'checkItems');
    checkItems.required=mode==='checklist';
    checkItems.setCustomValidity(mode==='checklist'&&!list(checkItems.value).length?'Добавь хотя бы один пункт чек-листа.':'');
    const notes=[];
    const total=Object.values(recipe.materials).reduce((a,b)=>a+b,0);
    if(recipe.gold>Math.max(45,prior?.gold||0)||total>Math.max(16,Object.values(prior?.materials||{}).reduce((a,b)=>a+(Number(b)||0),0)))notes.push('Большая награда может заметно ускорить строительство.');
    const guide=form.querySelector('.rpg-recipe-guidance');guide.hidden=!notes.length;guide.textContent=notes.join(' ');
    const count=Math.min(recipe.weeklyTarget,mode==='once'?1:7*(recipe.sensitive||recipe.dailyGroup?1:recipe.maxUnitsPerDay||1000));
    form.querySelector('.rpg-recipe-week').textContent=count?['Золото: '+fmtNumber(recipe.gold*count),...Object.entries(recipe.materials).map(([k,n])=>MATERIAL_NAMES[k]+': '+fmtNumber(n*count))].join(' · '):'Чтобы увидеть прогноз, задай ритм в выполнениях.';
  }

  function mount(form,practice,options={}){
    const prior=practice?.rewardRecipe;
    const rhythm=practice?.rhythm||{type:'soft'};
    const primary=options.primary||practice?.housePrimary||'health';
    fillOptions(find(form,'recipeMode'),MODES);
    fillOptions(find(form,'rhythmType'),RHYTHMS);
    fillOptions(find(form,'housePrimary'),HOUSE_KEYS.map(k=>[k,catalog().houses?.[k]||MATERIAL_NAMES[k]]));
    set(form,'name',practice?.name);
    set(form,'rewardGold',prior?.gold??practice?.rewardGold??0);
    set(form,'recipeCompletion',prior?.completion||practice?.completion);
    set(form,'recipeDescription',prior?.description||practice?.description);
    set(form,'rhythmType',rhythm.type);
    if(!field(form,'rhythmType'))set(form,'rhythmType','soft');
    set(form,'rhythmValue',rhythm.value??1);
    set(form,'unit',rhythm.unit);
    set(form,'housePrimary',primary);
    set(form,'recipeMode',prior?.mode||(practice?.practiceType==='checklist'?'checklist':'fixed'));
    set(form,'recipeMetric',prior?.metric);
    set(form,'recipeUnitSize',prior?.unitSize??30);
    set(form,'recipeMaxUnits',prior?.maxUnitsPerDay??0);
    set(form,'checkItems',(practice?.checkItems||[]).join('; '));
    set(form,'metrics',(practice?.metrics||[]).map(x=>typeof x==='string'?x:x?.label).filter(Boolean).join('; '));
    const sensitive=find(form,'recipeSensitive');
    sensitive.checked=!!prior?.dailyGroup||(prior?.sensitive??(!practice&&primary==='health'));
    if(prior?.dailyGroup){
      sensitive.disabled=true;
      sensitive.closest('label').querySelector('small').textContent='Лимит общий для вариантов этого шаблона. Фактические записи сохраняются.';
    }
    find(form,'hideFromTimeline').checked=!!practice?.hideFromTimeline;
    const variantList=form.querySelector('[data-variant-list]'),addVariant=form.querySelector('[data-variant-add]');
    const showKcal=(practice?.variants||[]).some(v=>Number(v.kcal)!==0);
    variantList.replaceChildren(...(practice?.variants||[]).map(v=>variantRow(v,showKcal)));
    if(showKcal)variantList.insertAdjacentHTML('beforebegin','<small>«Расход, ккал» относится только к варианту, который отметишь.</small>');
    addVariant.onclick=()=>{
      const row=variantRow(null,showKcal);variantList.append(row);row.querySelector('[data-variant-name]').focus();
    };
    const bulk=find(form,'variantBulk');
    const addBulk=()=>{
      const seen=new Set([...variantList.querySelectorAll('[data-variant-name]')].map(e=>variantKey(clean(e.value,250))));
      for(const name of bulkNames(bulk.value)){
        const key=variantKey(name);
        if(!seen.has(key)){variantList.append(variantRow({name,kcal:0},showKcal));seen.add(key);}
      }
      bulk.value='';bulk.focus();
    };
    form.querySelector('[data-variant-bulk-add]').onclick=addBulk;
    bulk.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();addBulk();}});
    variantList.onclick=event=>{
      const remove=event.target.closest('[data-variant-remove]');
      if(remove){remove.closest('[data-variant-row]').remove();addVariant.focus();}
    };
    if(practice?.id==='steps'){
      form.querySelector('[data-legacy-steps]').hidden=false;
      set(form,'stepAmount',practice.calorieRule?.amount||10000);
      set(form,'stepKcal',practice.calorieRule?.kcal||0);
    }
    const rewards=prior?.materials||options.materials||{};
    const container=form.querySelector('.rpg-practice-materials');
    const add=form.querySelector('[data-material-add]'),picker=form.querySelector('[data-material-picker]'),select=find(form,'materialToAdd');
    const choices=()=>HOUSE_KEYS.filter(k=>!find(form,'recipeMaterial_'+k));
    for(const key of HOUSE_KEYS)if(Number(rewards[key])>0)container.append(materialRow(key,rewards[key]));
    function updateChoices(){
      fillOptions(select,[['','Выбрать материал'],...choices().map(k=>[k,MATERIAL_NAMES[k]])]);
      add.hidden=!choices().length;
      if(add.hidden)picker.hidden=true;
    }
    updateChoices();
    add.onclick=()=>{picker.hidden=!picker.hidden;if(!picker.hidden)select.focus();};
    select.onchange=()=>{
      const key=select.value;
      if(!choices().includes(key))return;
      container.append(materialRow(key,1));picker.hidden=true;updateChoices();
      find(form,'recipeMaterial_'+key).focus();refresh(form,prior);
    };
    container.onclick=e=>{
      const button=e.target.closest('[data-material-remove]');
      if(!button)return;
      button.parentElement.remove();updateChoices();add.focus();refresh(form,prior);
    };
    form.addEventListener('input',()=>refresh(form,prior));
    form.addEventListener('change',()=>refresh(form,prior));
    refresh(form,prior);
  }
  root.RPGPracticeEditor=Object.freeze({markup,mount,collect});
})(globalThis);
