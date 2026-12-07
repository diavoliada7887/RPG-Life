(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports){module.exports=api;return;}
  root.RPGDailySteps=api;

  const goalLabel='50 000';
  const picture='assets/rpg/buff-creatures/01-moss-hare.png';
  const fmtSteps=n=>n.toLocaleString('ru-RU');
  function weekLine(date){
    const summary=api.report(state,date,today());
    const earned=api.claimed(state,summary.start);
    return `<div class="steps-week"><img src="${picture}" alt=""><div><strong>Семимильный след</strong><small>${fmtSteps(summary.total)} / ${goalLabel} шагов за неделю</small><progress max="${api.goal}" value="${Math.min(api.goal,summary.total)}" aria-label="Шаги за неделю"></progress><small>${earned?'+10 золота уже получено за эту неделю':summary.total>=api.goal?'Цель достигнута':'Цель недели: +10 золота'}</small></div></div>`;
  }
  function dayCard(){
    const row=api.daily(state,selectedDate),future=selectedDate>today();
    return `<article class="v2-card v2-span-12 steps-card" id="dailySteps">
      <div class="v2-kicker">Дом Тела</div><h2 class="v2-title">Шаги за день</h2>
      <form class="steps-form" data-step-form><label>Пройдено ${esc(fmt(selectedDate))}<input name="steps" type="number" min="0" max="${api.max}" step="1" inputmode="numeric" placeholder="Например, 8500" value="${row?api.value(row):''}" required ${future?'disabled':''}></label>
      <button class="primary" ${future?'disabled':''}>${row?'Сохранить изменения':'Записать шаги'}</button><small>Вводи общий итог дня, не прибавку.</small><p data-step-message role="status">${future?'За будущие даты шаги не записываются.':''}</p></form>
      ${weekLine(selectedDate)}</article>`;
  }
  function saveForm(form,date){
    form.onsubmit=event=>{
      event.preventDefault();
      const raw=form.elements.namedItem('steps').value;
      if(raw==='')return;
      try{
        const result=api.plan(state,{date,today:today(),steps:Number(raw),uid,kcal:practiceKcal,at:new Date().toISOString()});
        writeRpgSnapshot(result.next);
        if(form.closest('dialog'))document.querySelector('#modal').close();
        render();
        toast(result.reward?'Семимильный след · +10 золота':'Шаги сохранены');
      }catch(error){form.querySelector('[data-step-message]').textContent=error.message||'Не удалось сохранить шаги.';}
    };
  }
  const lastRender=render;
  render=function(){
    const result=lastRender();
    const app=document.querySelector('#app');
    if(view==='today'){
      const grid=app.querySelector('.v2-grid');
      if(!grid)return result;
      grid.querySelector(':scope > .states-top')?.remove();
      const bank=grid.querySelector('#foodToday')?.closest('article');
      if(bank?.parentElement===grid){
        const pair=document.createElement('div');
        pair.className='day-health-pair v2-span-12';
        bank.before(pair);
        pair.append(bank);
        pair.insertAdjacentHTML('beforeend',dayCard());
      }else{
        grid.querySelector(':scope > article')?.insertAdjacentHTML('afterend',dayCard());
      }
      const rhythm=grid.querySelector(':scope > .rhythm-card23');
      if(rhythm){
        rhythm.classList.replace('v2-span-7','v2-span-12');
        grid.append(rhythm);
      }
      const form=grid.querySelector('#dailySteps [data-step-form]');
      if(form)saveForm(form,selectedDate);
    }else if(view==='buffs'){
      const grid=app.querySelector('.buff-page-grid23');
      grid?.insertAdjacentHTML('beforebegin',`<section class="v2-card steps-buff"><div class="v2-kicker">Недельный баф</div>${weekLine(today())}<p class="v2-sub">Считаем с понедельника по воскресенье. Записывай дневной итог в «Дне». Пропуски не штрафуются.</p></section>`);
    }
    return result;
  };
  const lastLog=logPractice;
  logPractice=function(id,logId){
    if(id!=='steps')return lastLog(id,logId);
    const date=logId?(state.practiceLogs.find(l=>l.id===logId)?.date||selectedDate):selectedDate;
    const row=api.daily(state,date);
    openModal(`<div class="modal-head"><div><div class="v2-kicker">${esc(fmt(date))}</div><h2>Шаги за день</h2></div><button class="close" type="button" aria-label="Закрыть">×</button></div><form data-step-form><label>Общий итог дня<input name="steps" type="number" min="0" max="${api.max}" inputmode="numeric" value="${row?api.value(row):''}" required></label><p data-step-message role="status"></p><button class="primary">Сохранить</button></form>`);
    saveForm(document.querySelector('#modal [data-step-form]'),date);
  };
  render();
})(globalThis,function(){
  'use strict';
  const goal=50000,max=1000000,buffId='buff-seven-mile-trail';
  const metric='Шагов';
  function dayDate(value){
    const d=new Date(String(value)+'T12:00:00Z');
    return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(+d)&&d.toISOString().slice(0,10)===value?d:null;
  }
  const iso=d=>d.toISOString().slice(0,10);
  function offset(date,days){const d=dayDate(date);d.setUTCDate(d.getUTCDate()+days);return iso(d);}
  function monday(date){const d=dayDate(date);return offset(date,-((d.getUTCDay()+6)%7));}
  function value(row){
    const raw=row?.metrics?.[metric]??row?.metrics?.['Шаги']??row?.amount;
    if(raw==null||raw==='')return null;
    const n=Number(raw);
    return Number.isSafeInteger(n)&&n>=0&&n<=max?n:null;
  }
  function daily(snapshot,date){
    const rows=(snapshot.practiceLogs||[]).filter(l=>l.practiceId==='steps'&&l.date===date&&value(l)!==null);
    return rows.findLast(l=>l.stepDaily===true)||rows.at(-1)||null;
  }
  function week(snapshot,through){
    const start=monday(through),end=offset(start,6);
    let total=0,thresholdDate=null;
    for(let i=0;i<7;i++){
      const d=offset(start,i);if(d>through)break;
      total+=value(daily(snapshot,d))||0;
      if(total>=goal&&!thresholdDate)thresholdDate=d;
    }
    return {start,end,total,thresholdDate};
  }
  function report(snapshot,date,today){
    const from=monday(date),until=offset(from,6);
    return today<from?{start:from,end:until,total:0,thresholdDate:null}:week(snapshot,today<until?today:until);
  }
  const claimKey=start=>'weekly:'+buffId+':'+start;
  function claimed(s,start){const key=claimKey(start);return (s.buffClaims||[]).some(c=>c.key===key||c.rewardKey===key);}
  function plan(snapshot,{date,today,steps,uid,kcal,at}){
    if(!dayDate(date)||!dayDate(today)||date>today)throw new Error('Выбери сегодняшнюю или прошедшую дату.');
    if(!Number.isSafeInteger(steps)||steps<0||steps>max)throw new Error('Введи целое число шагов от 0 до 1 000 000.');
    const next=JSON.parse(JSON.stringify(snapshot));
    const prior=daily(next,date);
    let practice=next.practices.find(p=>p.id==='steps');
    if(!practice){practice={id:'steps',name:'Шаги',practiceType:'standard',housePrimary:'health',branches:{health:10},rhythm:{type:'soft'},metrics:[metric],variants:[],rewardGold:0};next.practices.push(practice);}
    const row=prior||{id:uid(),practiceId:'steps',date,options:[],checks:[],note:'',rewardGoldGranted:0};
    const oldKcal=row.kcal||0;
    row.metrics={...row.metrics,[metric]:steps};
    if(practice.rhythm?.type==='weeklyAmount'||Object.hasOwn(row,'amount'))row.amount=steps;
    row.stepDaily=true;
    row.kcal=practice.calorieRule?.amount?Math.max(0,Number(kcal(practice,row))||0):oldKcal;
    if(!prior)next.practiceLogs.push(row);
    const bank=next.campaigns.find(c=>c.id==='calbank');
    if(bank&&(!prior||row.kcal!==oldKcal)){
      bank.transactions=bank.transactions.filter(t=>!(t.source==='practice'&&t.refId===row.id));
      if(row.kcal)bank.transactions.push({id:uid(),refId:row.id,date,source:'practice',delta:row.kcal,note:'Шаги: расход'});
    }
    const summary=report(next,date,today);
    let reward=0;
    if(summary.thresholdDate&&!claimed(next,summary.start)){
      const key=claimKey(summary.start),id=uid();reward=10;
      (next.buffClaims||=[]).push({id,key,rewardKey:key,buffId,date:summary.thresholdDate,at,gold:reward,diamonds:0,signature:'week:'+summary.start});
      next.wallet.gold=Number(next.wallet.gold||0)+reward;
      (next.currencyLedger||=[]).push({id:uid(),ledgerKey:'claim:'+id,date:summary.thresholdDate,at,kind:'buff',sourceId:buffId,title:'Баф · Семимильный след',gold:reward,diamonds:0});
    }
    return {next,reward};
  }
  return {goal,max,buffId,daily,value,week,report,claimed,plan};
});
