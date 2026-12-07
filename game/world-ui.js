(function(){
  'use strict';
  const C=RPGWorldCatalog,E=RPGWorldEconomy;
  const sprites={library:'tower',seasonGarden:'glass-grand',courtyard:'manor',quietTemple:'tower',smithy:'smith',atelier:'manor',cartography:'tower',signalTower:'beacon-small',homestead:'manor',pantry:'barn',greenhouse:'glass',workshop:'smith',pond:'pond'};
  const region={
    health:[13,36,'Каменный пояс','Тропа в горы начинается среди сосен и каменных уступов.'],
    presence:[42,19,'Тихие воды','Лес у мшистого озера хранит тишину.'],
    work:[32,45,'Медный брод','У переправы пахнет дымом и мокрым железом.'],
    creative:[73,77,'Лиловая роща','В сумерках ветви похожи на цветные витражи.'],
    study:[67,25,'Край звёзд','С высокой гряды видны и река, и побережье.'],
    publicity:[84,46,'Мыс фонарей','С моря доносится гул прибоя.'],
    infrastructure:[19,75,'Яблочная долина','Вольная земля между речкой, садом и лесом. Начни с одного дома.']
  };
  const labels={library:'Открывает архив Обсерватории и первую находку Знания.',seasonGarden:'Открывает коллекцию растений Сада семи сезонов.',
    courtyard:'Открывает подъём к горному камню.',
    quietTemple:'Открывает тропу к Тихой роще.',
    smithy:'Открывает дорогу к старой переправе по мосту.',
    atelier:'Открывает поиски цветной мозаики в Лиловой роще.',
    cartography:'Открывает обходную тропу к старой переправе.',
    signalTower:'Открывает плавание в бухту фонарей.',
    homestead:'Открывает остальные четыре участка Усадьбы.',
    pantry:'Открывает витрину находок в Усадьбе.',
    greenhouse:'Открывает поиски семян у яблонь.',
    workshop:'Открывает поиски старого ключа у разъезда.',
    pond:'Открывает поиски у заводи и знакомство с садовником.'
  };
  const asset=name=>'assets/world/'+name+'-v1.webp';
  const photo=(name, cls='')=>'<img class="'+cls+'" src="'+asset(name)+'" alt="" draggable="false">';
  const estateSpots=[[42,40],[65,38],[77,55],[49,67],[70,77],[29,68]];
  let section='map',house=null,selected=null,zoom=100,message='',collection='artifacts',purchase=null;
  const page=()=>document.querySelector('#app');
  const current=()=>E.readWorld(state);
  const known=id=>Object.hasOwn(C.buildings,id);
  const built=(w,id)=>Object.hasOwn(w.buildings,id);
  const level=(w,id)=>w.buildings[id]?.level||0;
  const siteOpen=(w,site,id)=>level(w,id)>=site.minimumLevel;
  const spriteFor=(w,id)=>level(w,id)===2?C.upgrades[id].sprite:sprites[id];
  function bill(cost){
    return Object.entries(E.materialBill(house,cost)).map(([k,n])=>materialChip(k,state.houseResources?.[k]??0,n)).join('');
  }
  function confirmation(cost){
    return '<div class="w-purchase" role="group" aria-label="Подтверждение стройки"><p>Списать '+cost.gold+' золотых и указанные материалы?</p><button class="w-action" data-world-confirm>Подтвердить стройку</button><button class="w-action w-quiet" data-world-cancel>Отмена</button></div>';
  }
  const projectDone=(w,id)=>w.operations.some(o=>o.type==='project'&&o.project===id);
  function materialChip(k,count,required){
    const m=C.materials[k];
    if(!m)return '';
    return '<span class="w-material '+(required!==undefined&&count<required?'w-short':'')+'" title="'+m.example+'"><img width="22" height="22" src="assets/rpg/resource-icons/'+k+'.png" alt=""><span>'+m.name+'</span><b>'+esc(count)+(required!==undefined?' / '+esc(required):'')+'</b></span>';
  }
  function wallet(){
    return '<div class="w-wallet"><span>◈ <b>'+esc(state.wallet?.gold??0)+'</b> золота</span><span>◇ <b>'+esc(state.wallet?.diamonds??0)+'</b> алмазов</span>'+
     (house?materialChip(house,state.houseResources?.[house]??0):'')+'</div>';
  }
  function materialLedger(){
    return '<div class="w-materials" aria-label="Материалы Домов">'+Object.keys(C.materials).map(k=>materialChip(k,state.houseResources?.[k]??0)).join('')+'</div>';
  }
  function projectsPage(w){
    return '<p class="w-project-intro">Базовые здания берут материал своего Дома. Совместные проекты соединяют разные занятия: выбери тот, который тебе сейчас интересен.</p>'+materialLedger()+
      '<div class="w-items w-projects">'+Object.entries(C.projects).map(([id,p])=>{
        const ready=projectDone(w,id);
        const missing=p.requires.filter(x=>!built(w,x));
        const affordable=Number(state.wallet?.gold??0)>=p.gold&&Object.entries(p.cost).every(([k,n])=>Number(state.houseResources?.[k]??0)>=n);
        return '<article class="w-item w-project" data-project-card="'+id+'"><div class="w-kicker">'+(ready?'Проект завершён':'Совместный проект')+'</div><h2>'+p.title+'</h2><p>'+p.description+'</p>'+
          (ready?'<button class="w-action" data-world-project-site="'+p.site+'">Открыть на карте</button>':
            '<p class="w-price">◈ '+esc(state.wallet?.gold??0)+' / '+p.gold+' золота</p><div class="w-materials">'+Object.entries(p.cost).map(([k,n])=>materialChip(k,state.houseResources?.[k]??0,n)).join('')+'</div>'+
            (missing.length?'<p class="w-note">Сначала: '+missing.map(x=>C.houses[C.buildings[x].house]+' · '+C.buildings[x].title).join('; ')+'.</p>':'')+
            (purchase?.kind==='project'&&purchase.id===id?'<div class="w-purchase" role="group" aria-label="Подтверждение проекта"><p>Списать '+p.gold+' золота и материалы, указанные выше?</p><button class="w-action" data-world-confirm>Подтвердить проект</button><button class="w-action w-quiet" data-world-cancel>Отмена</button></div>':
              '<button class="w-action" data-world-project="'+id+'" '+(missing.length||!affordable?'disabled':'')+'>Собрать проект</button>'))+'</article>';
      }).join('')+'</div>';
  }
  let tradeFrom='work',tradeTo='study',tradePending=null;
  function market(w){
    if(!built(w,'signalTower'))return '<div class="w-item"><h2>Причал Маяка</h2><p>Построй Сигнальную башню, и у Маяка появится обмен. Это необязательный путь.</p></div>';
    const opts=key=>Object.entries(C.materials).map(([k,r])=>'<option value="'+k+'" '+(k===key?'selected':'')+'>'+r.name+'</option>').join('');
    return '<div class="w-item"><h2>Обмен у Маяка</h2><p>Отдай 4 единицы одного материала и 5 золота. Получишь 1 единицу другого. Если по нему есть непокрытая корректировка, обмен сначала погасит её.</p>'+materialLedger()+
      '<label>Отдаю <select data-world-trade-from>'+opts(tradeFrom)+'</select></label> <label>Получаю <select data-world-trade-to>'+opts(tradeTo)+'</select></label><p>'+
      (tradePending?'<button class="w-action" data-world-trade-confirm>Подтвердить обмен</button><button class="w-action w-quiet" data-world-trade-cancel>Отмена</button>':
        '<button class="w-action" data-world-trade '+(tradeFrom===tradeTo||Number(state.wallet?.gold??0)<5||Number(state.houseResources?.[tradeFrom]??0)<4?'disabled':'')+'>Подготовить обмен</button>')+'</p></div>';
  }
  function globe(w){
    const pins=Object.entries(region).map(([id,[x,y,,]])=>{
      const first=Object.keys(C.buildings).find(key=>C.buildings[key].house===id);
      return '<button class="w-pin" data-world-house="'+id+'" style="--x:'+x+'%;--y:'+y+'%">'+photo(spriteFor(w,first))+'<span>'+C.houses[id]+'</span></button>';
    }).join('');
    const sites=Object.entries(C.sites).filter(([,v])=>v.map).map(([id,v])=>{
      const visited=w.sites.includes(id),visible=visited||((!v.requiresProject||projectDone(w,v.requiresProject))&&v.buildings.some(k=>siteOpen(w,v,k)));
      return '<button class="w-pin w-site '+(visible?'w-known':'w-fog')+'" data-world-site="'+id+'" style="--x:'+v.map[0]+'%;--y:'+v.map[1]+'%" aria-label="'+(visible?v.title:'Неизведанная точка: '+v.hint)+'">'+(visited?'✦':visible?'◆':'?')+'<span>'+(visible?v.title:'Туман')+'</span></button>';
    }).join('');
    const bridge=built(w,'smithy'), trail=built(w,'cartography');
    return '<div class="w-scroll" aria-label="Прокручиваемая карта" tabindex="0"><div class="w-canvas w-atlas" style="--zoom:'+zoom+'%">'+photo('atlas','w-land')+
      '<svg class="w-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
      (bridge?'<path class="bridge" d="M32 46 Q42 58 51 51 T57 47"/>':'')+
      (trail?'<path class="trail" d="M67 26 Q56 35 53 39 T57 47"/>':'')+'</svg>'+pins+sites+'</div></div>';
  }
  const keeperForHouse=id=>Object.entries(C.keepers).find(([,k])=>k.house===id);
  function keeperPanel(w,id,k){
    const hired=E.recruited(w,id),ready=built(w,k.building)&&w.sites.includes(k.site);
    const enough=Number(state.wallet?.gold??0)>=k.cost.gold&&Number(state.houseResources?.[k.house]??0)>=k.cost.material;
    return '<div class="w-keeper-card" data-keeper-card="'+id+'"><div class="w-kicker">'+(hired?'Поселился в Доме':'Особое улучшение')+'</div><h2>'+esc(k.name)+', '+esc(k.role)+'</h2>'+
      '<div class="w-keeper-line">'+photo('keeper-'+id,'w-keeper-preview')+
      '<p>'+(hired?'«'+esc(k.quote)+'»':ready?'Пригласи сюда. Хранитель останется на сцене Дома.':'Чтобы познакомиться, открой '+esc(C.buildings[k.building].title)+' и исследуй место «'+esc(C.sites[k.site].title)+'».')+'</p></div>'+
      (hired?'':('<p class="w-price">◈ '+k.cost.gold+' золота</p>'+bill(k.cost)+
      (purchase?.kind==='keeper'&&purchase.id===id?'<div class="w-purchase" role="group" aria-label="Подтверждение приглашения"><p>Пригласить хранителя за указанную цену?</p><button class="w-action" data-world-confirm>Подтвердить приглашение</button><button class="w-action w-quiet" data-world-cancel>Отмена</button></div>':
       '<button class="w-action" data-world-recruit="'+id+'" '+(ready&&enough?'':'disabled')+'>Пригласить хранителя</button>')+
       (ready&&!enough?'<p class="w-note">Пока не хватает золота или материала Дома.</p>':'')))+'</div>';
  }

  function settlement(w){
    const list=Object.keys(C.buildings).filter(key=>C.buildings[key].house===house);
    const pins=list.map((id,i)=>{
      const [x,y]=house==='infrastructure'?estateSpots[i]:house==='study'?[39+i*28,62]:[58,62],there=built(w,id),great=level(w,id)===2;
      return '<button class="w-pin w-building '+(there?'w-built':'w-slot')+(great?' w-upgraded':'')+'" data-world-building="'+id+'" style="--x:'+x+'%;--y:'+y+'%" aria-label="'+(great?'Улучшено: ':there?'Построено: ':'Участок: ')+(great?C.upgrades[id].title:C.buildings[id].title)+'" aria-pressed="'+(selected===id)+'">'+(there?photo(spriteFor(w,id)):'<i aria-hidden="true">＋</i>')+'<span>'+(great?C.upgrades[id].title:C.buildings[id].title)+'</span></button>';
    }).join('');
    const background=house==='infrastructure'?photo('estate','w-land'):photo('region-'+house,'w-land w-region-scene');
    const exhibit=house==='infrastructure'&&w.trophies.length?'<div class="w-exhibit" title="'+C.sites[w.trophies[0]].artifact+'" aria-label="На витрине: '+C.sites[w.trophies[0]].artifact+'">'+C.sites[w.trophies[0]].icon+'</div>':'';
    const [keeperId,keeper]=keeperForHouse(house);
    const companion=E.recruited(w,keeperId)?'<button class="w-pin w-keeper-token" data-world-keeper="'+keeperId+'" style="--x:'+keeper.position[0]+'%;--y:'+keeper.position[1]+'%" aria-label="Поговорить: '+esc(keeper.name)+'">'+photo('keeper-'+keeperId,'w-keeper-sprite')+'<span>'+esc(keeper.name)+'</span></button>':'';
    return '<div class="w-scroll w-town-scroll"><div class="w-canvas w-town">'+background+pins+exhibit+companion+'</div></div>';
  }
  function sitePanel(w,id){
    const site=C.sites[id];
    if(!site)return '';
    let options='';
    if(!w.sites.includes(id)){
      if(id==='junction'&&!Object.hasOwn(w.inventory,'workshop-tool'))
        return '<div class="w-kicker">Запертый разъезд</div><h2>'+site.title+'</h2><p>Чтобы открыть старый замок, сначала собери инструмент в мастерской.</p>';
      const possible=site.requiresProject&&!projectDone(w,site.requiresProject)?[]:site.buildings.filter(k=>siteOpen(w,site,k));
      options=possible.length?possible.map(k=>'<button class="w-action" data-world-explore="'+id+'" data-world-path="'+k+'">'+(id==='old-road'?'Идти: '+(k==='smithy'?'по мосту':'по тропе'):'Исследовать')+'</button>').join(''):'<p class="w-note">'+site.hint+'</p>';
    }
    return '<div class="w-kicker">Исследование</div><h2>'+site.title+'</h2><p>'+site.description+'</p>'+options+
      (w.sites.includes(id)?'<p class="w-note">Уже отмечено на карте. Находка: '+site.artifact+'.</p>':'');
  }
  function sidebar(w){
    if(section==='map'){
      if(selected&&Object.hasOwn(C.sites,selected))return sitePanel(w,selected);
      return '<div class="w-kicker">Обзор мира</div><h2>Семь Владений</h2><p>Заработанное в «Дне» превращается в здания и новые дороги. Выбери поселение прямо на карте.</p><div class="w-buttons"><button class="w-action" data-world-house="infrastructure">В Усадьбу →</button><button class="w-action w-quiet" data-nav="today">К практикам</button></div><p class="w-note">Панорамируй прокруткой или свайпом. Знаки вопроса отмечают неизведанные места.</p>';
    }
    const [keeperId,keeper]=keeperForHouse(house),keeperUI=keeperPanel(w,keeperId,keeper);
    if(selected==='keeper:'+keeperId)return keeperUI;
    if(!known(selected))return '<div class="w-kicker">'+region[house][2]+'</div><h2>'+C.houses[house]+'</h2><p>'+region[house][3]+'</p><p class="w-note">Выбери участок на сцене. После покупки здание появится на его месте.</p>'+keeperUI;
    const id=selected,spec=C.buildings[id],done=built(w,id);
    const missing=spec.requires&&!built(w,spec.requires),missingSite=spec.requiresSite&&!w.sites.includes(spec.requiresSite);
    const noGold=Number(state.wallet?.gold||0)<spec.cost.gold;
    const noMaterial=Object.entries(E.materialBill(house,spec.cost)).some(([k,n])=>Number(state.houseResources?.[k]||0)<n);
    const actions=Object.entries(C.sites).filter(([,site])=>site.buildings.includes(id)&&siteOpen(w,site,id));
    const upgrade=C.upgrades[id], great=level(w,id)===2;
    const canUpgrade=upgrade&&w.sites.includes(upgrade.requiresSite)&&Number(state.wallet?.gold||0)>=upgrade.cost.gold&&Object.entries(E.materialBill(house,upgrade.cost)).every(([k,n])=>Number(state.houseResources?.[k]||0)>=n);
    const improvement=done&&upgrade&&!great?
      '<div class="w-improvement"><div class="w-kicker">Уровень II</div><h2>'+upgrade.title+'</h2><p>'+upgrade.description+'</p><p class="w-price">◈ '+upgrade.cost.gold+' золотых</p>'+bill(upgrade.cost)+
      (purchase?.kind==='upgrade'&&purchase.id===id?confirmation(upgrade.cost):
        '<button class="w-action" data-world-upgrade="'+id+'" '+(canUpgrade?'':'disabled')+'>Улучшить</button>')+
      (!w.sites.includes(upgrade.requiresSite)?'<p class="w-note">Сначала исследуй: '+C.sites[upgrade.requiresSite].title+'.</p>':canUpgrade?'':'<p class="w-note">Пока не хватает золота или материалов.</p>')+'</div>':'';

    const extra=id==='pantry'?(w.sites.length?'<div class="w-kicker">Витрина</div><p>Выбери находку, которая будет стоять у кладовой:</p>'+
      w.sites.map(item=>'<button class="w-action w-quiet" data-world-exhibit="'+item+'" '+(w.trophies.includes(item)?'disabled':'')+'>'+C.sites[item].artifact+'</button>').join(''):
      '<p class="w-note">Когда найдёшь артефакт, сможешь поставить его у кладовой.</p>'):
      id==='workshop'?(Object.hasOwn(w.inventory,'workshop-tool')?'<p class="w-note">Латунная отмычка готова и хранится в Сокровищнице.</p>':
      '<button class="w-action" data-world-craft>Собрать латунную отмычку</button>'):'';

    return '<div class="w-kicker">'+(great?'Уровень II · построено':done?'Уровень I · построено':'Участок')+'</div><h2>'+(great?upgrade.title:spec.title)+'</h2><div class="w-blueprint">'+photo(spriteFor(w,id))+'</div><p>'+(great?upgrade.description:labels[id])+'</p>'+
      (done?extra+actions.map(([key])=>sitePanel(w,key)).join('')+improvement:
        '<div class="w-price">◈ '+spec.cost.gold+' золотых '+bill(spec.cost)+'</div>'+
        (purchase?.id===id?confirmation(spec.cost):
        '<button class="w-action" data-world-buy="'+id+'" '+(missing||missingSite||noGold||noMaterial?'disabled':'')+'>Построить</button>')+
        (missing?'<p class="w-note">Сначала: '+C.buildings[spec.requires].title+'.</p>':missingSite?'<p class="w-note">Сначала исследуй: '+C.sites[spec.requiresSite].title+'.</p>':noGold||noMaterial?'<p class="w-note">Не хватает '+[noGold?'золота':'',noMaterial?'материалов':''].filter(Boolean).join(' и ')+'. Проверь требования по каждому материалу; разные практики могут давать несколько.</p>':''))+(id===keeper.building?keeperUI:'');
  }
  function finds(w){
    if(collection==='people'){
      return '<div class="w-items">'+Object.entries(C.keepers).map(([id,k])=>{
        const active=E.recruited(w,id),met=w.sites.includes(k.site);
        return '<article class="w-item">'+photo('keeper-'+id,'w-keeper-preview')+'<h2>'+esc(k.name)+', '+esc(k.role)+'</h2><p>'+esc(C.houses[k.house])+' · '+esc(active?'Живёт в Доме':met?'Место исследовано':'Знакомство впереди')+'</p><button class="w-action w-quiet" data-world-roster-keeper="'+id+'">Перейти в Дом</button></article>';
      }).join('')+'</div>';
    }
    const tool=Object.hasOwn(w.inventory,'workshop-tool')?'<article class="w-item"><span aria-hidden="true">⚿</span><h2>Латунная отмычка</h2><p>Собрана в мастерской. Открывает замок на заброшенном разъезде.</p></article>':'';
    return '<div class="w-items">'+tool+Object.entries(C.sites).map(([id,p])=>'<article class="w-item">'+(w.sites.includes(id)&&['frost-garden','mist-isle'].includes(id)?photo(id==='frost-garden'?'frost-flower':'tide-compass','w-find-photo'):'<span aria-hidden="true">'+(w.sites.includes(id)?p.icon:'◈')+'</span>')+'<h2>'+p.artifact+'</h2><p>'+(w.sites.includes(id)?p.title+' · '+fmt(w.inventory[id].at.slice(0,10)):p.hint)+'</p><small>'+(w.sites.includes(id)?p.rarity:'Не найдено')+'</small></article>').join('')+'</div>';
  }
  function draw(){
    const w=current();
    if(!w){page().textContent='Версия мира не поддерживается.';return;}
    const title=section==='town'?C.houses[house]:section==='collection'?'Сокровищница':section==='journal'?'Журнал мира':section==='projects'?'Совместные проекты':section==='market'?'Обмен материалов':'Земли семи Домов';
    const nav='<div class="w-nav"><button data-world-page="map">Карта</button><button data-world-page="projects">Проекты Домов</button><button data-world-page="market">Обмен</button><button data-world-page="collection">Сокровищница</button><button data-world-page="journal">Журнал</button></div>';
    const log=w.operations.slice().reverse().slice(0,50).map(op=>'<li>'+
      (op.type==='build'?'Построено: '+C.buildings[op.building].title:op.type==='upgrade'?'Улучшено: '+C.upgrades[op.building].title:op.type==='project'?'Совместный проект: '+C.projects[op.project].title:op.type==='trade'?'Обмен материалов у Маяка':op.type==='recruit'?'Приглашён хранитель: '+C.keepers[op.keeper].name:op.type==='explore'?'Исследовано: '+C.sites[op.site].title:op.type==='craft'?'Собрана латунная отмычка':op.type==='exhibit'?'На витрине: '+C.sites[op.item].artifact:'Исправлено начисление за практику')+
      ' <small>'+fmt(op.at.slice(0,10))+'</small></li>').join('');
    page().innerHTML='<section class="world"><header class="w-header"><div><div class="w-kicker">RPG LIFE · постоянный мир</div><h1>'+title+'</h1></div>'+wallet()+'</header>'+nav+
      '<p class="w-status" role="status">'+esc(message)+'</p>'+
      (section==='collection'?'<div class="w-nav"><button data-world-collection="artifacts">Артефакты</button><button data-world-collection="people">Обитатели</button></div>'+finds(w):
       section==='journal'?'<ol class="w-log">'+(log||'<li>Мир ещё не менялся.</li>')+'</ol>':section==='projects'?projectsPage(w):section==='market'?market(w):
       '<div class="w-layout"><div class="w-visual">'+(section==='map'?globe(w)+'<div class="w-zoom"><button data-world-zoom="-25" aria-label="Уменьшить">−</button><output>'+zoom+'%</output><button data-world-zoom="25" aria-label="Увеличить">＋</button></div>':settlement(w))+'</div><aside class="w-side">'+sidebar(w)+'</aside></div>')+'</section>';
    RPGHelp.screen(section==='collection'?(collection==='people'?'people':'artifacts'):section,page());
    bind();
    page().querySelectorAll('[data-world-house]').forEach(button=>button.onclick=()=>{
      purchase=null;house=button.dataset.worldHouse;section='town';selected=null;message='';draw();
    });
    page().querySelectorAll('[data-world-building]').forEach(button=>button.onclick=()=>{
      purchase=null;selected=button.dataset.worldBuilding;message='';draw();
      if(innerWidth<680)page().querySelector('.w-side').scrollIntoView?.({block:'nearest'});
      else page().querySelector('[data-world-building="'+selected+'"]')?.focus();
    });
    page().querySelectorAll('[data-world-site]').forEach(button=>button.onclick=()=>{
      purchase=null;selected=button.dataset.worldSite;message='';draw();
      if(innerWidth<680)page().querySelector('.w-side').scrollIntoView?.({block:'nearest'});
    });
    page().querySelectorAll('[data-world-page]').forEach(button=>button.onclick=()=>{purchase=null;tradePending=null;section=button.dataset.worldPage;house=null;selected=null;message='';draw();});
    page().querySelectorAll('[data-world-collection]').forEach(button=>button.onclick=()=>{collection=button.dataset.worldCollection;draw();});
    page().querySelectorAll('[data-world-zoom]').forEach(button=>button.onclick=()=>{
      zoom=Math.min(175,Math.max(100,zoom+Number(button.dataset.worldZoom)));
      page().querySelector('.w-atlas').style.setProperty('--zoom',zoom+'%');
      page().querySelector('.w-zoom output').textContent=zoom+'%';
    });
    page().querySelectorAll('[data-world-buy]').forEach(button=>button.onclick=()=>{
      const id=button.dataset.worldBuy;
      if(!known(id))return;
      purchase={id,kind:'build',raw:localStorage.getItem(KEY)};message='';draw();
      page().querySelector('[data-world-confirm]')?.focus();
    });
    page().querySelectorAll('[data-world-upgrade]').forEach(button=>button.onclick=()=>{
      purchase={id:button.dataset.worldUpgrade,kind:'upgrade',raw:localStorage.getItem(KEY)};
      message='';draw();page().querySelector('[data-world-confirm]')?.focus();
    });
    const from=page().querySelector('[data-world-trade-from]'),to=page().querySelector('[data-world-trade-to]');
    if(from)from.onchange=()=>{tradeFrom=from.value;tradePending=null;draw();};
    if(to)to.onchange=()=>{tradeTo=to.value;tradePending=null;draw();};
    const prepareTrade=page().querySelector('[data-world-trade]');
    if(prepareTrade)prepareTrade.onclick=()=>{
      tradePending={id:uid(),from:tradeFrom,to:tradeTo,raw:localStorage.getItem(KEY)};draw();
    };
    const stopTrade=page().querySelector('[data-world-trade-cancel]');
    if(stopTrade)stopTrade.onclick=()=>{tradePending=null;draw();};
    const acceptTrade=page().querySelector('[data-world-trade-confirm]');
    if(acceptTrade)acceptTrade.onclick=()=>{
      const next=tradePending;tradePending=null;
      doAction(()=>{
        if(!next||next.raw!==localStorage.getItem(KEY))return {ok:false,reason:'stale-snapshot'};
        const result=E.planTrade(JSON.parse(next.raw),{id:next.id,from:next.from,to:next.to,at:new Date().toISOString()});
        if(result.ok)writeRpgSnapshot(result.next,next.raw);
        return result;
      },'Обмен принят: '+C.materials[next.to].name+'.');
    };
    page().querySelectorAll('[data-world-project]').forEach(button=>button.onclick=()=>{
      purchase={id:button.dataset.worldProject,kind:'project',raw:localStorage.getItem(KEY)};
      message='';draw();page().querySelector('[data-world-confirm]')?.focus();
    });
    page().querySelectorAll('[data-world-project-site]').forEach(button=>button.onclick=()=>{
      purchase=null;section='map';house=null;selected=button.dataset.worldProjectSite;message='';draw();
    });
    page().querySelectorAll('[data-world-recruit]').forEach(button=>button.onclick=()=>{
      purchase={id:button.dataset.worldRecruit,kind:'keeper',raw:localStorage.getItem(KEY)};
      message='';draw();page().querySelector('[data-world-confirm]')?.focus();
    });
    page().querySelectorAll('[data-world-keeper],[data-world-roster-keeper]').forEach(button=>button.onclick=()=>{
      const id=button.dataset.worldKeeper||button.dataset.worldRosterKeeper;
      if(!Object.hasOwn(C.keepers,id))return;
      house=C.keepers[id].house;section='town';selected='keeper:'+id;purchase=null;message='';draw();
      page().querySelector('[data-keeper-card]')?.scrollIntoView?.({block:'nearest'});
    });
    const cancel=page().querySelector('[data-world-cancel]');
    if(cancel)cancel.onclick=()=>{
      purchase=null;draw();page().querySelector('[data-world-buy],[data-world-upgrade],[data-world-recruit]')?.focus();
    };
    const confirmButton=page().querySelector('[data-world-confirm]');
    if(confirmButton)confirmButton.onclick=()=>{
      if(!purchase)return;
      const {id,kind,raw}=purchase;purchase=null;
      if(kind==='keeper'){
        selected='keeper:'+id;
        doAction(()=>{
          if(raw!==localStorage.getItem(KEY))return {ok:false,reason:'stale-snapshot'};
          const result=E.planRecruit(JSON.parse(raw),{id,at:new Date().toISOString()});
          if(result.ok)writeRpgSnapshot(result.next,raw);
          return result;
        },C.keepers[id].name+' теперь живёт здесь.');
      }else if(kind==='project'){
        doAction(()=>{
          if(raw!==localStorage.getItem(KEY))return {ok:false,reason:'stale-snapshot'};
          const result=E.planProject(JSON.parse(raw),{id,at:new Date().toISOString()});
          if(result.ok)writeRpgSnapshot(result.next,raw);
          return result;
        },'Открыто на карте: '+C.sites[C.projects[id].site].title+'.');
      }else if(kind==='upgrade'){
        doAction(()=>{
          if(raw!==localStorage.getItem(KEY))return {ok:false,reason:'stale-snapshot'};
          const result=E.planUpgrade(JSON.parse(raw),{id,at:new Date().toISOString()});
          if(result.ok)writeRpgSnapshot(result.next,raw);
          return result;
        },'Улучшено: '+C.upgrades[id].title+'.');
      }else doAction(()=>commitRpgConstruction({id,at:new Date().toISOString()},raw),'Построено: '+C.buildings[id].title+'.');
    };
    page().querySelectorAll('[data-world-craft]').forEach(button=>button.onclick=()=>{
      doAction(()=>applyWorldPlan((snapshot,at)=>E.planCraft(snapshot,at)),'Собрана латунная отмычка.');
    });
    page().querySelectorAll('[data-world-exhibit]').forEach(button=>button.onclick=()=>{
      const id=button.dataset.worldExhibit;
      doAction(()=>applyWorldPlan((snapshot,at)=>E.planExhibit(snapshot,id,at)),'На витрине: '+C.sites[id].artifact+'.');
    });
    page().querySelectorAll('[data-world-explore]').forEach(button=>button.onclick=()=>{
      const id=button.dataset.worldExplore,path=button.dataset.worldPath;
      doAction(()=>{
        const raw=localStorage.getItem(KEY);
        const result=E.planExplore(JSON.parse(raw),{id,path,at:new Date().toISOString()});
        if(result.ok)writeRpgSnapshot(result.next,raw);
        return result;
      },'Найдена реликвия: '+C.sites[id].artifact+'.');
    });
  }
  function applyWorldPlan(plan){
    const raw=localStorage.getItem(KEY);
    const result=plan(JSON.parse(raw),new Date().toISOString());
    if(result.ok)writeRpgSnapshot(result.next,raw);
    return result;
  }
  function doAction(action,success){
    try{
      const result=action();
      message=result.ok?success:({['stale-snapshot']:'Сохранение изменилось. Повтори действие.', ['already-built']:'Постройка уже стоит.', ['already-explored']:'Место уже исследовано.'}[result.reason]||'Действие пока недоступно.');
    }catch(error){message=error.message||'Не удалось сохранить действие.';}
    draw();
  }
  const oldRender=render;
  render=function(){
    if(view!=='world'){purchase=null;tradePending=null;const result=oldRender();RPGHelp.screen(view,page());return result;}
    document.querySelectorAll('[data-nav]').forEach(x=>x.classList.toggle('active',x.dataset.nav==='world'));
    draw();
  };
})();
