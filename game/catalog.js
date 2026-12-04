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
  return Object.freeze({houses,buildings});
});
