(function(){
  'use strict';
  const catalog=Object.freeze({
    'easy-stride':Object.freeze({title:'Лёгкий шаг',house:'health',description:'Немного движения в своём темпе.',example:'прогулка или лёгкая разминка',template:'walk',days:3,gold:5}),
    'quiet-harbor':Object.freeze({title:'Тихая гавань',house:'presence',description:'Своя пауза посреди недели.',example:'медитация или тихая пауза',template:'meditation',days:3,gold:5}),
    'curious-mind':Object.freeze({title:'Любопытный ум',house:'study',description:'Два повода узнать что-то новое.',example:'английский, чтение или обучение',template:'skill',days:2,gold:5}),
    'workshop-spark':Object.freeze({title:'Искра мастерской',house:'creative',description:'Творчество, даже если работа ещё не закончена.',example:'писать, рисовать или играть музыку',template:'creative-practice',days:2,gold:5}),
    'home-base':Object.freeze({title:'Тёплый очаг',house:'infrastructure',description:'Небольшие дела, от которых дома лучше.',example:'готовка или домашние дела',template:'housework',days:2,gold:5})
  });
  const creatures=Object.freeze({
    '01-moss-hare':'Моховой зайка',
    '02-pond-spirit':'Дух пруда',
    '03-curious-owl':'Совёнок с моноклем',
    '04-painter-salamander':'Саламандра-художница',
    '05-lantern-hedgehog':'Ёж с фонарём',
    '06-workshop-mole':'Крот-мастер',
    '07-bell-bat':'Летучая мышка с колокольчиком',
    '08-moon-moth':'Лунная мотылька'
  });
  const skins=Object.freeze({
    'easy-stride':'01-moss-hare','quiet-harbor':'02-pond-spirit','curious-mind':'03-curious-owl',
    'workshop-spark':'04-painter-salamander','home-base':'05-lantern-hedgehog'
  });
  const creaturePath=key=>Object.hasOwn(creatures,key)?'assets/rpg/buff-creatures/'+key+'.png':'';
  const picture=key=>creaturePath(skins[key]);
  const prefix='buff-template-';
  const id=key=>prefix+key;
  function countsOn(buff,date){
    const value=String(buff?.id||'');
    return !value.startsWith(prefix)||!Object.hasOwn(catalog,value.slice(prefix.length))||!buff.startDate||date>=buff.startDate;
  }
  function imageFor(buff){
    const value=String(buff?.id||''),current=buff?.imageData||'';
    const key=value.startsWith(prefix)?value.slice(prefix.length):'';
    if(Object.hasOwn(catalog,key)&&(!current||current==='assets/rpg/resource-icons/'+catalog[key].house+'.png'))return picture(key);
    return current;
  }
  globalThis.RPGBuffTemplates=Object.freeze({catalog,id,countsOn,creatures,creaturePath,picture,imageFor});
})();
