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
  const resource=(name,example,color,icon)=>Object.freeze({name,example,color,icon});
  const materials=Object.freeze({
    health:resource('Живокамень','Движение и телесные практики','#f7a94b','<path fill="currentColor" d="M12 2l7 6 1 7-8 7-8-7 1-7z"/><path fill="#fff0b0" d="M12 4l4 5-4 9-4-9z"/>'),
    presence:resource('Тихостекло','Пауза, внимание и восстановление','#77e4df','<path fill="currentColor" d="M12 2C8 8 4 11 4 15a8 7 0 0016 0c0-4-4-7-8-13z"/><path fill="#e2fffc" d="M8 16c-1-2 0-5 3-7-2 4-2 6 0 8-1 1-2 1-3-1z"/>'),
    work:resource('Горновая руда','Завершённый рабочий шаг или ремесло','#ff805e','<path fill="currentColor" d="M6 6h12l4 10-4 3H4l-2-3z"/><path fill="#ffd7a3" d="M6 7h12l2 5H4z"/><path fill="#8f302b" d="M4 13h16l-2 4H6z"/>'),
    creative:resource('Искронить','Этюд, музыка, текст или другое творчество','#ed8be5','<path fill="currentColor" d="M12 2l8 5-1 10-7 5-7-5-1-10z"/><path fill="#fde2a7" d="M12 4l6 4-6 4-6-4z"/><path fill="#ba79e8" d="M12 12l6-4-1 8-5 4z"/>'),
    study:resource('Мнемокристалл','Английский, чтение, исследование или учёба','#9fa7ff','<path fill="currentColor" d="M8 2h8v4l-2 2 5 5v6l-2 3H7l-2-3v-6l5-5-2-2z"/><path fill="#eef1ff" d="M12 10l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>'),
    publicity:resource('Эхоянтарь','Публикации, встречи и обмен опытом','#9ddc86','<path fill="currentColor" d="M5 3h14v4h-3v10h3v4H5v-4h3V7H5z"/><path stroke="#e9ffd4" stroke-width="1.5" d="M8 11l8-2m-8 5 8-2m-8 5 8-2m0 1 4 2" fill="none"/>'),
    infrastructure:resource('Древесина','Готовка на неделю, порядок и забота о доме','#e8a062','<path fill="currentColor" d="M4 9l12-5c3-1 6 2 6 5s-1 5-3 6L7 20C3 21 1 17 2 13c0-2 1-3 2-4z"/><ellipse fill="#ffd5a1" cx="6" cy="15" rx="3.3" ry="4"/><path stroke="#aa643a" stroke-width="1.4" d="M5 13c4-2 4 5 0 4m5-4 8-4m-7 7 8-4" fill="none"/>')
  });
  const project=(title,gold,cost,requires,site,description)=>Object.freeze({title,gold,cost:Object.freeze(cost),requires:Object.freeze(requires),site,description});
  const projects=Object.freeze({
    'garden-of-inventions':project('Сад открытий',40,{infrastructure:3,study:4,creative:3},['greenhouse','cartography','atelier'],'invention-garden','Усадьба выращивает, Знание собирает каталог, Творчество устраивает выставку.'),
    'quiet-span':project('Тропа рассвета',65,{health:3,presence:3,work:4},['courtyard','quietTemple','smithy'],'dawn-crossing','Дом Тела разведал подъём, Храм тишины нашёл безопасный путь, Кузница поставила настил.'),
    'coastal-fair':project('Береговая ярмарка',75,{publicity:4,infrastructure:3,creative:3},['signalTower','pantry','atelier'],'fair-seafront','Маяк зовёт гостей, Усадьба готовит угощение, Творчество оформляет берег.')
  });
  const building=(house,title,effect,cost,experience=0,requires=null,requiresSite=null)=>Object.freeze({
    house,title,effect,cost:Object.freeze(cost.other?{...cost,other:Object.freeze(cost.other)}:cost),experience,requires,requiresSite
  });
  // Fixture values for engine and future balance simulation; not tuned release prices.
  const buildings=Object.freeze({
    courtyard:building('health','Тренировочный двор','mountain-passage',{gold:25,material:2}),
    quietTemple:building('presence','Храм тишины','meet-chronicler',{gold:25,material:2}),
    smithy:building('work','Кузница','bridge-tools',{gold:40,material:3}),
    atelier:building('creative','Художественная мастерская','estate-decoration',{gold:25,material:2}),
    library:building('study','Библиотека','study-archive',{gold:20,material:8}),
    cartography:building('study','Картографическая мастерская','hidden-trail',{gold:40,material:3}),
    signalTower:building('publicity','Сигнальная башня','coastal-trader',{gold:30,material:2}),
    homestead:building('infrastructure','Жилой дом','estate-foundation',{gold:60,material:12}),
    pantry:building('infrastructure','Кладовая','collection-display',{gold:100,material:24},0,'homestead'),
    greenhouse:building('infrastructure','Оранжерея','rare-seeds',{gold:250,material:40,other:{work:15,study:10}},0,'homestead'),
    workshop:building('infrastructure','Ремесленная мастерская','estate-crafting',{gold:35,material:3},0,'homestead'),
    pond:building('infrastructure','Пруд','pond-expedition',{gold:30,material:2},0,'homestead'),
    seasonGarden:building('infrastructure','Сад семи сезонов','rare-collection',{gold:600,material:80,other:{creative:30,presence:25,health:20}},0,'greenhouse','glass-orchard')
  });
  const upgrade=(title,cost,requiresSite,sprite,description)=>Object.freeze({title,cost:Object.freeze(cost.other?{...cost,other:Object.freeze(cost.other)}:cost),requiresSite,sprite,description});
  const upgrades=Object.freeze({
    greenhouse:upgrade('Зимний сад',{gold:95,material:7,other:{study:6}},'glass-orchard','glass-grand','Открывает дорогу в Сад инея.'),
    smithy:upgrade('Мастерская переправ',{gold:110,material:8,other:{infrastructure:7}},'old-road','smith-grand','Открывает осмотр старого шлюза.'),
    signalTower:upgrade('Большой маяк',{gold:125,material:9,other:{creative:7}},'lantern-inlet','beacon-grand','На карте появится путь к Острову туманов.')
  });
  const site=(title,artifact,icon,rarity,buildings,description,hint,map,person=null,minimumLevel=1,requiresProject=null)=>Object.freeze({
    title,artifact,icon,rarity,buildings:Object.freeze(buildings),description,hint,map:map&&Object.freeze(map),person,minimumLevel,requiresProject
  });
  const sites=Object.freeze({
    'library-archive':site('Зал открытых книг','Атлас читателя','▤','Редкий',['library'],'Библиотека собрала первые рукописи. На раскрытой странице — карта старых читальных залов.','Построй Библиотеку Обсерватории Знания.',null),
    'seven-seasons-garden':site('Аллея семи сезонов','Семя семилистника','❋','Уникальный',['seasonGarden'],'В одном саду встретились семь оттенков времени года. У хранителя есть последнее семя семилистника.','Построй Сад семи сезонов на Усадьбе.',null),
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
    'mist-isle':site('Остров туманов','Компас приливов','✥','Редкий',['signalTower'],'Дальний огонь маяка проводит лодку к острову. В домике на пристани лежит старый компас.','Улучши Сигнальную башню до Большого маяка.',[91,25],null,2),
    'invention-garden':site('Выставка в Саду открытий','Иллюстрированный гербарий','❋','Редкий',['greenhouse'],'Первый общий гербарий подписан тремя Домами.','Собери совместный проект «Сад открытий».',[15,88],null,1,'garden-of-inventions'),
    'dawn-crossing':site('Перевал рассвета','Камень трёх Домов','◆','Редкий',['courtyard'],'Тропа вывела к месту, где впервые виден рассвет над обеими долинами.','Собери совместный проект «Тропа рассвета».',[29,18],null,1,'quiet-span'),
    'fair-seafront':site('Площадь у причала','Лента первого праздника','⚑','Редкая',['signalTower'],'На площади объявили начало ярмарки. Первую ленту бережно свернули для летописи.','Собери совместный проект «Береговая ярмарка».',[83,58],null,1,'coastal-fair')
  });
  const people=Object.freeze({
    gardener:Object.freeze({name:'Лида, садовник',icon:'❀',hint:'Встречается у заводи Усадьбы.',description:'Умеет хранить редкие семена. Отметила заводь в летописи Усадьбы.'}),
    cartographer:Object.freeze({name:'Мирон, картограф',icon:'✧',hint:'Ведёт записи у старой переправы.',description:'Подтверждает пути на обоих берегах. Его карту можно посмотреть в Сокровищнице.'}),
    keeper:Object.freeze({name:'Лев, смотритель',icon:'☀',hint:'Выходит на сигнал башни в бухте.',description:'Хранит подзорную трубу и знает историю бухты.'})
  });
  // House companions are optional purchases. Existing encounters still unlock
  // their artifacts and never charge for or automatically recruit a companion.
  const keeper=(house,name,role,building,site,quote,position)=>Object.freeze({
    house,name,role,building,site,quote,position:Object.freeze(position),
    cost:Object.freeze({gold:55,material:6})
  });
  const keepers=Object.freeze({
    ranger:keeper('health','Рада','проводница','courtyard','high-pass','Склон никуда не денется. Сегодня можно пройти чуть дальше, чем вчера.',[41,62]),
    herbalist:keeper('presence','Тая','травница','quietTemple','silent-grove','Оставь калитку открытой. Пусть в сад зайдёт ветер.',[39,60]),
    artisan:keeper('work','Марта','кузнец','smithy','old-road','Крепкая вещь начинается с первого удара. Остальные подождут.',[42,62]),
    artisan_glass:keeper('creative','Ника','витражница','atelier','mosaic-grove','Не выкидывай мелкие осколки. Им тоже найдётся место.',[41,62]),
    cartographer:keeper('study','Мирон','картограф','library','old-road','Не все короткие пути стоит отмечать. Некоторые лучше оставить для прогулок.',[23,65]),
    keeper:keeper('publicity','Лев','смотритель маяка','signalTower','lantern-inlet','Когда над водой пусто, фонарь всё равно горит.',[42,64]),
    gardener:keeper('infrastructure','Лида','садовник','pond','pond-shore','Яблони уже принялись. Завтра покажу, где поставить скамью.',[16,55])
  });
  return Object.freeze({houses,materials,projects,buildings,upgrades,sites,people,keepers});
});
