(function(){
  'use strict';
  const catalog=Object.freeze({
    'easy-stride':Object.freeze({title:'Лёгкий шаг',house:'health',description:'Немного движения в своём темпе.',example:'прогулка или лёгкая разминка',template:'walk',days:3,gold:5}),
    'quiet-harbor':Object.freeze({title:'Тихая гавань',house:'presence',description:'Своя пауза посреди недели.',example:'медитация или тихая пауза',template:'meditation',days:3,gold:5}),
    'curious-mind':Object.freeze({title:'Любопытный ум',house:'study',description:'Два повода узнать что-то новое.',example:'английский, чтение или обучение',template:'skill',days:2,gold:5}),
    'workshop-spark':Object.freeze({title:'Искра мастерской',house:'creative',description:'Творчество, даже если работа ещё не закончена.',example:'писать, рисовать или играть музыку',template:'creative-practice',days:2,gold:5}),
    'home-base':Object.freeze({title:'Тёплый очаг',house:'infrastructure',description:'Небольшие дела, от которых дома лучше.',example:'готовка или домашние дела',template:'housework',days:2,gold:5})
  });
  const prefix='buff-template-';
  const id=key=>prefix+key;
  function countsOn(buff,date){
    const value=String(buff?.id||'');
    return !value.startsWith(prefix)||!Object.hasOwn(catalog,value.slice(prefix.length))||!buff.startDate||date>=buff.startDate;
  }
  globalThis.RPGBuffTemplates=Object.freeze({catalog,id,countsOn});
})();
