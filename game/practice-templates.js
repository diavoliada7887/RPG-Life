(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.RPGPracticeTemplates=factory();
})(globalThis,function(){
  'use strict';
  // A starter template describes one freely chosen action, not an assignment.
  const rows=[
    ['training','health','Тренировка',20,{health:8,presence:2},'Закончить одну тренировку в комфортном темпе.',true],
    ['walk','health','Прогулка',10,{health:4},'Выйти на прогулку и пройти выбранный маршрут.',true],
    ['balanced-food','health','Сбалансированное питание',10,{health:4},'Позаботиться о разнообразном и достаточном питании за день.',true],
    ['recovery','health','Восстановление и сон',10,{health:3,presence:2},'Отметить полноценный сон или запланированное время восстановления.',true],
    ['meditation','presence','Медитация',10,{presence:4,creative:2},'Завершить одну выбранную практику медитации.'],
    ['self-care','presence','Уход за собой',10,{presence:4},'Выполнить один выбранный ритуал ухода за собой.'],
    ['work-task','work','Работа над задачей',20,{work:8},'Сделать один полноценный шаг в рабочей задаче.'],
    ['important-finish','work','Завершение важного дела',40,{work:12},'Довести одно важное дело до результата.'],
    ['creative-practice','creative','Творческая практика',20,{creative:8},'Завершить одно занятие творчеством.'],
    ['creative-work','creative','Создание произведения',35,{creative:12},'Довести самостоятельное произведение до готовности.'],
    ['skill','study','Развитие навыка',20,{study:8},'Завершить одно полноценное занятие выбранным навыком.'],
    ['reading','study','Чтение',10,{study:4,creative:1},'Прочитать выбранный отрывок или завершить сеанс чтения.'],
    ['learning','study','Изучение нового',15,{study:6},'Разобрать один новый вопрос и сформулировать, что стало понятно.'],
    ['communication','publicity','Общение',10,{publicity:4},'Уделить внимание одному важному разговору или встрече.'],
    ['public-work','publicity','Публичная деятельность',20,{publicity:6,creative:2},'Поделиться готовой работой, опытом или выступить.'],
    ['cooking','infrastructure','Приготовление еды',20,{infrastructure:6,health:2},'Приготовить еду за один сеанс. Заготовку на несколько дней отмечай отдельной практикой.',true],
    ['meal-prep','infrastructure','Заготовка еды на несколько дней',30,{infrastructure:10,health:3},'Приготовить запас еды на несколько дней. Укажи дни запаса, если хочешь активировать баф кладовой.',true,['Дней запаса']],
    ['housework','infrastructure','Домашние дела',10,{infrastructure:4},'Закончить одно выбранное домашнее дело.'],
    ['home-setup','infrastructure','Обустройство пространства',20,{infrastructure:6,presence:2},'Завершить одно полезное улучшение дома или рабочего места.']
  ];
  const starterIds=rows.map(([id])=>id);
  rows.push(['vitamins','health','Витамины',0,{},'Пример настройки: отметь галочками только то, что записываешь сегодня. Пункты можно заменить своими.']);
  const catalog=Object.freeze(Object.fromEntries(rows.map(([id,house,name,gold,materials,completion,sensitive=false,metrics=[]])=>[
    id,Object.freeze({id,house,name,gold,materials:Object.freeze(materials),completion,sensitive,metrics:Object.freeze(metrics)})
  ])));
  function create(templateId,id=templateId){
    if(!Object.hasOwn(catalog,templateId))return null;
    const t=catalog[templateId];
    const compound=templateId==='vitamins';
    return {id,templateId,name:t.name,practiceType:compound?'checklist':'standard',housePrimary:t.house,houseSecondary:'',
      branches:{[t.house]:10},rhythm:{type:'soft'},metrics:[...t.metrics],variants:(templateId==='training'?['Ноги','Пресс','Спина','Руки']:[]).map(name=>({name,kcal:0})),
      ...(compound?{checkItems:['Витамин А','Омега','Магний']}:{}),
      rewardGold:t.gold,rewardRecipe:{version:1,mode:compound?'checklist':'fixed',unitSize:1,gold:t.gold,materials:{...t.materials},completion:t.completion,
        maxUnitsPerDay:1,sensitive:t.sensitive,
        ...(t.sensitive?{dailyGroup:['cooking','meal-prep'].includes(templateId)?'cooking':templateId}:{})}};
  }
  const starter=()=>starterIds.map(id=>create(id));
  return Object.freeze({catalog,create,starter});
});
