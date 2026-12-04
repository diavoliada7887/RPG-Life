(() => {
  'use strict';
  const restore=globalThis.RPGOfflineRestore;
  const migration=globalThis.RPGCharacterMigration;
  const q=id=>document.getElementById(id);
  const input=q('backup'), status=q('file-status'), report=q('report'), download=q('download'), counts=q('counts');
  const exported=q('export-status'), sections={
    practices:'Настройки практик',practiceLogs:'Записи практик',creativeLogs:'Записи творчества',creativeLines:'Творческие направления',
    creativePractices:'Творческие практики',projects:'Проекты',bosses:'Боссы и контракты',bossHitLog:'История действий на арене',
    buffDefinitions:'Настройки бафов',buffClaims:'Начисления бафов',states:'Бафы и дебафы персонажа',
    achievements:'Достижения',currencyLedger:'Валютный журнал',houseResourceLedger:'Журнал материалов',
    rewards:'Награды',rewardPurchases:'Покупки наград',calorieTransactions:'Операции банка калорий',
    periodReports47:'Отчёты',dayMemories:'Дни с записями в календаре'
  };
  const nfmt=new Intl.NumberFormat('ru-RU');
  const count=(s,key)=>{
    if(key==='calorieTransactions')return s.campaigns.find(row=>row.id==='calbank')?.transactions.length??0;
    if(key==='dayMemories')return Object.keys(s.dayMemories||{}).length;
    return Array.isArray(s[key])?s[key].length:0;
  };
  const date=d=>d?d.split('-').reverse().join('.'):'архив без датированных записей';
  function row(name,before,after){
    const tr=document.createElement('tr'),label=document.createElement('th');
    label.scope='row';label.textContent=name;tr.append(label);
    for(const value of [before,after]){
      const cell=document.createElement('td');
      cell.textContent=typeof value==='number'?nfmt.format(value):'—';
      tr.append(cell);
    }
    counts.append(tr);
  }

  let sequence=0, output=null;
  input.addEventListener('change',async()=>{
    const token=++sequence, file=input.files[0];
    output=null;download.disabled=true;report.hidden=true;exported.textContent='';status.removeAttribute('data-error');
    status.textContent=file?'Проверяю файл на этом устройстве…':'Пока файл не выбран.';
    if(!file)return;
    try{
      if(file.size===0||file.size>restore.MAX)throw new Error('Допустим непустой JSON размером до 4 МБ.');
      let raw;
      try{raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
      catch{throw new Error('Не удалось прочитать файл как UTF-8. Используй оригинальный JSON из RPG Life.');}
      if(token!==sequence)return;
      const decoded=restore.decode(raw);
      const source=decoded.snapshot, plan=migration.plan(source);
      const prepared=JSON.stringify({kind:'rpg-life-local-backup',version:1,
        ...(decoded.exportedAt?{exportedAt:decoded.exportedAt}:{}),state:plan.candidate},null,2)+'\n';
      // Verify the exact JSON offered for download, after a fresh decode.
      const candidate=restore.decode(prepared).snapshot;
      if(!migration.verify(source,candidate).ok)throw new Error('Сравнение обнаружило расхождение. Новый JSON не создан.');
      counts.replaceChildren();
      row('Золото',source.wallet.gold,candidate.wallet.gold);
      row('Алмазы',source.wallet.diamonds,candidate.wallet.diamonds);
      for(const [key,meta] of Object.entries(RPGWorldCatalog.materials)){
        row(meta.name,source.houseResources?.[key],candidate.houseResources?.[key]);
      }
      for(const [key,name] of Object.entries(sections))row(name,count(source,key),count(candidate,key));
      const first=plan.report.firstRecordDate;
      q('timeline').textContent=first?'Основатель · первая сохранённая запись '+date(first)+'.':'Основатель · в архиве нет датированной первой записи.';
      q('safety').textContent='Сравнение прошло. Существующие записи, настройки, балансы, идентификаторы и даты сохранены.';
      q('changes').textContent=plan.alreadyMigrated?
        'Этот персонаж уже подготовлен. Повторная проверка не добавила записей и не начислила награды.':
        'Добавлены только данные летописи и совместимые настройки для будущих начислений ('+
        nfmt.format(plan.report.practicesConverted)+' практик). Исторические награды не пересчитаны.';
      status.textContent=decoded.exportedAt?'Копия от '+date(decoded.exportedAt.slice(0,10))+'.':'Сохранение прочитано.';
      output=prepared;report.hidden=false;download.disabled=false;
    } catch (error){
      if(token!==sequence)return;
      status.textContent=(error?.message||'Проверку не удалось завершить.')+' Исходный файл не изменён.';
      status.dataset.error='true';
    }
  });

  download.addEventListener('click',()=>{
    if(!output)return;
    let url;
    try{
      url=URL.createObjectURL(new Blob([output],{type:'application/json;charset=utf-8'}));
      const a=document.createElement('a');
      a.href=url;
      a.download='RPG-Life-character-migrated.json';
      document.body.append(a);
      a.click();
      a.remove();
      exported.textContent='Скачивание запущено. Сохрани этот файл отдельно от исходного.';
    }catch{
      exported.textContent='Не удалось начать скачивание. Исходный файл не изменён.';
    }finally{
      if(url)setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
  });
})();
