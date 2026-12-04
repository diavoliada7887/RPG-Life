(function (root, factory) {
  const catalog=factory();
  if (typeof module==='object' && module.exports) module.exports=catalog;
  else root.RPGWorldCatalog=catalog;
})(globalThis, function () {
  'use strict';
  const houses=Object.freeze({
    health:'Дом Тела',presence:'Дом Присутствия',work:'Кузница Дела',
    creative:'Башня Творчества',study:'Обсерватория Знания',publicity:'Маяк',
    infrastructure:'Усадьба'
  });
  const building=(house,title,effect,cost,experience=0,requires=null)=>Object.freeze({
    house,title,effect,cost:Object.freeze(cost),experience,requires
  });
  // Fixture values for engine and future balance simulation; not tuned release prices.
  const buildings=Object.freeze({
    courtyard:building('health','Тренировочный двор','mountain-passage',{gold:25,material:2}),
    quietTemple:building('presence','Храм тишины','meet-chronicler',{gold:25,material:2}),
    smithy:building('work','Кузница','bridge-tools',{gold:40,material:3}),
    atelier:building('creative','Художественная мастерская','estate-decoration',{gold:25,material:2}),
    cartography:building('study','Картографическая мастерская','hidden-trail',{gold:40,material:3}),
    signalTower:building('publicity','Сигнальная башня','coastal-trader',{gold:30,material:2}),
    homestead:building('infrastructure','Жилой дом','estate-foundation',{gold:15,material:1}),
    pantry:building('infrastructure','Кладовая','collection-display',{gold:25,material:2},0,'homestead'),
    greenhouse:building('infrastructure','Оранжерея','rare-seeds',{gold:40,material:3},0,'homestead'),
    workshop:building('infrastructure','Ремесленная мастерская','estate-crafting',{gold:35,material:3},0,'homestead'),
    pond:building('infrastructure','Пруд','pond-expedition',{gold:30,material:2},0,'homestead')
  });
  const upgrade=(title,cost,requiresSite,sprite,description)=>Object.freeze({title,cost:Object.freeze(cost),requiresSite,sprite,description});
  const upgrades=Object.freeze({
    greenhouse:upgrade('Зимний сад',{gold:95,material:7},'glass-orchard','glass-grand','Открывает дорогу в Сад инея.'),
    smithy:upgrade('Мастерская переправ',{gold:110,material:8},'old-road','smith-grand','Открывает осмотр старого шлюза.'),
    signalTower:upgrade('Большой маяк',{gold:125,material:9},'lantern-inlet','beacon-grand','На карте появится путь к Острову туманов.')
  });
  const site=(title,artifact,icon,rarity,buildings,description,hint,map,person=null,minimumLevel=1)=>Object.freeze({
    title,artifact,icon,rarity,buildings:Object.freeze(buildings),description,hint,map:map&&Object.freeze(map),person,minimumLevel
  });
  const sites=Object.freeze({
    'pond-shore':site('Заводь Усадьбы','Серебряная кувшинка','✾','Редкая',['pond'],'Среди камышей блеснул белый цветок. У воды тебя ждёт садовник.','Построй пруд в Усадьбе.',null,'gardener'),
    'glass-orchard':site('Старые яблони','Семена янтарной яблони','❋','Редкие',['greenhouse'],'У ограды найден старый свёрток с семенами.','Для поисков открой оранжерею.',[28,82]),
    'junction':site('Заброшенный разъезд','Медный ключ','⚿','Обычный',['workshop'],'Ремесленные инструменты позволят разобрать заевший замок.','Нужна ремесленная мастерская Усадьбы и отмычка.',[37,73]),
    'old-road':site('Старая переправа','Карта речных дорог','▤','Редкая',['smithy','cartography'],'На противоположном берегу стоит путевой столб. К нему ведут два маршрута: мост или горная тропа.','Построй Кузницу или Картографическую мастерскую.',[57,47],'cartographer'),
    'lantern-inlet':site('Бухта фонарей','Латунная подзорная труба','☼','Редкая',['signalTower'],'Со стороны бухты ответили на огни сигнальной башни.','На Маяке нужна сигнальная башня.',[91,62],'keeper'),
    'silent-grove':site('Тихая роща','Зеркальный лист','❦','Обычный',['quietTemple'],'Тропа к святилищу скрыта пышным папоротником.','Начни с Храма тишины.',[51,29]),
    'high-pass':site('Горный карниз','Синий кварц','◆','Редкий',['courtyard'],'Тренировочный двор позволяет подготовиться к подъёму к каменной гряде.','Нужен тренировочный двор.',[20,18]),
    'mosaic-grove':site('Лиловая роща','Витражная мозаика','◈','Обычная',['atelier'],'Под ветвями скрыты осколки старого витража.','Нужна художественная мастерская.',[83,87]),
    'frost-garden':site('Сад инея','Хрустальный морозник','❉','Редкий',['greenhouse'],'За оранжереей снег не тает даже под вечерним солнцем. Под стеклом расцвёл первый морозник.','Улучши оранжерею до Зимнего сада.',[32,91],null,2),
    'floodgate':site('Старый шлюз','Жетон смотрителя шлюза','⚙','Редкий',['smithy'],'В механизме шлюза сохранилось клеймо мастера. Новый инструмент позволил открыть сухую нишу.','Улучши Кузницу до Мастерской переправ.',[43,55],null,2),
    'mist-isle':site('Остров туманов','Компас приливов','✥','Редкий',['signalTower'],'Дальний огонь маяка проводит лодку к острову. В домике на пристани лежит старый компас.','Улучши Сигнальную башню до Большого маяка.',[91,25],null,2)
  });
  const people=Object.freeze({
    gardener:Object.freeze({name:'Лида, садовник',icon:'❀',hint:'Встречается у заводи Усадьбы.',description:'Умеет хранить редкие семена. Отметила заводь в летописи Усадьбы.'}),
    cartographer:Object.freeze({name:'Мирон, картограф',icon:'✧',hint:'Ведёт записи у старой переправы.',description:'Подтверждает пути на обоих берегах. Его карту можно посмотреть в Сокровищнице.'}),
    keeper:Object.freeze({name:'Лев, смотритель',icon:'☀',hint:'Выходит на сигнал башни в бухте.',description:'Хранит подзорную трубу и знает историю бухты.'})
  });
  return Object.freeze({houses,buildings,upgrades,sites,people});
});
