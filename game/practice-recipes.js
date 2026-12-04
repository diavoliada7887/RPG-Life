(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./catalog.js'));
  else root.RPGPracticeRecipes=factory(root.RPGWorldCatalog);
})(globalThis,function(C){
  'use strict';
  const HOUSE=Object.keys(C.houses);
  const FX=['inspiration','calm','energy','recognition'];
  const dailyGroup=x=>typeof x==='string'&&/^[a-z0-9-]{1,48}$/.test(x)?x:'';
  const MODES=['fixed','minutes','volume','checklist','once','goal'];
  const validObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const num=(x,min,max,fallback=0)=>Number.isFinite(Number(x))?Math.max(min,Math.min(max,Math.floor(Number(x)))):fallback;
  const dict=(input,keys,min,max)=>Object.fromEntries(keys.map(k=>[k,num(input?.[k],min,max)]).filter(([,n])=>n));
  function normalize(r){
    if(!validObject(r)||r.version!==1||!MODES.includes(r.mode))return null;
    return {
      version:1,mode:r.mode,metric:String(r.metric||'Минут').slice(0,80),unitSize:num(r.unitSize,1,100000,1),
      gold:num(r.gold,0,99999),materials:dict(r.materials,HOUSE,0,999),effects:dict(r.effects,FX,-20,20),
      experience:dict(r.experience,HOUSE,0,100),effectDays:num(r.effectDays,1,365,1),
      maxUnitsPerDay:num(r.maxUnitsPerDay,0,1000),sensitive:!!r.sensitive,dailyGroup:dailyGroup(r.dailyGroup)
    };
  }
  function evaluate(recipe,practice,log,history){
    const same=history.filter(x=>x.practiceId===practice.id&&x.recipeAward);
    const measure=/^(minutes|volume|goal)$/.test(recipe.mode)?num(log.metrics?.[recipe.metric]??log.amount,0,1000000):0;
    let proposed=1, progress=0;
    if(recipe.mode==='minutes'||recipe.mode==='volume')proposed=Math.floor(measure/recipe.unitSize);
    if(recipe.mode==='checklist'){
      const items=(practice.checkItems||[]).filter(Boolean);
      proposed=items.length&&items.every(k=>(log.checks||[]).includes(k))?1:0;
    }
    if(recipe.mode==='once'&&same.some(x=>x.recipeAward.units>0))proposed=0;
    if(recipe.mode==='goal'){
      // Group cumulative progress by the current criterion; already recorded payouts never recalculate.
      const key=recipe.metric+':'+recipe.unitSize;
      const previousMeasure=same.filter(x=>x.recipeAward.mode==='goal'&&x.recipeAward.measureKey===key)
        .reduce((n,x)=>n+(x.recipeAward.measure||0),0);
      progress=(previousMeasure+measure)%recipe.unitSize;
      proposed=Math.floor((previousMeasure+measure)/recipe.unitSize)-Math.floor(previousMeasure/recipe.unitSize);
    }
    let limit=recipe.maxUnitsPerDay||1000;
    const group=dailyGroup(recipe.dailyGroup);
    if(recipe.sensitive||group)limit=Math.min(limit,1);
    const used=(group?history.filter(x=>x.recipeAward&&(x.practiceId===practice.id||x.recipeAward.dailyGroup===group)):same)
      .filter(x=>x.date===log.date).reduce((n,x)=>n+x.recipeAward.units,0);
    const units=Math.min(proposed,Math.max(0,limit-used),1000);
    const scaled=map=>Object.fromEntries(Object.entries(map).filter(()=>units>0).map(([k,v])=>[k,v*units]));
    const primary=HOUSE.includes(practice.housePrimary)?practice.housePrimary:
      Object.entries(practice.branches||{}).filter(([k,n])=>HOUSE.includes(k)&&Number(n)>0)
        .sort((a,b)=>Number(b[1])-Number(a[1]))[0]?.[0]||'health';
    const experience=units&&!same.some(x=>x.date===log.date&&x.recipeAward.units)?{[primary]:10}:{};
    return {
      version:1,mode:recipe.mode,units,measure,measureKey:recipe.metric+':'+recipe.unitSize,progress,
      gold:recipe.gold*units,materials:scaled(recipe.materials),experience,
      // Prior receipts and recipe metadata are left intact; new receipts have no numerical states.
      ...(group?{dailyGroup:group}:{}),
      reason:units<proposed?'reward-cap':proposed===0?'incomplete':'earned'
    };
  }
  function applyNewLogs(before,next,at){
    if(!validObject(next)||!Array.isArray(next.practices)||!Array.isArray(next.practiceLogs)||
       !next.practices.some(x=>x.rewardRecipe))return next;
    const known=new Set((before?.practiceLogs||[]).map(x=>x.id));
    const recipes=new Map(next.practices.map(p=>[p.id,p]));
    const targets=next.practiceLogs.filter(log=>!known.has(log.id)&&!log.recipeAward&&recipes.get(log.practiceId)?.rewardRecipe);
    if(!targets.length)return next;
    const wallet={...next.wallet}, houseResources={...next.houseResources};
    const currencyLedger=[...(next.currencyLedger||[])],houseResourceLedger=[...(next.houseResourceLedger||[])];
    const byId=new Map(),history=next.practiceLogs.filter(log=>!targets.includes(log));
    for(const log of targets){
      if(byId.has(log.id))continue;
      const practice=recipes.get(log.practiceId),r=normalize(practice.rewardRecipe);
      if(!r)continue;
      const key='practice:'+log.id;
      if(currencyLedger.some(x=>x.ledgerKey===key)||houseResourceLedger.some(x=>x.sourceLogId===log.id))continue;
      const result=evaluate(r,practice,log,history);
      const frozen={...log,recipeAward:result,rewardGoldGranted:result.gold,houseResourceGranted:{...result.materials}};
      byId.set(log.id,frozen);history.push(frozen);
      if(result.gold){
        wallet.gold=Number(wallet.gold||0)+result.gold;
        currencyLedger.push({id:key,ledgerKey:key,date:log.date,at,kind:'practice',sourceId:practice.id,
          sourceLogId:log.id,title:'Практика · '+practice.name,gold:result.gold,diamonds:0});
      }
      if(Object.keys(result.materials).length){
        for(const [k,q] of Object.entries(result.materials))houseResources[k]=Number(houseResources[k]||0)+q;
        houseResourceLedger.push({id:'material:'+log.id,sourceLogId:log.id,practiceId:practice.id,
          date:log.date,at,granted:{...result.materials}});
      }
    }
    if(!byId.size)return next;
    return {...next,wallet,houseResources,currencyLedger,houseResourceLedger,practiceLogs:next.practiceLogs.map(l=>byId.get(l.id)||l)};
  }
  function activeEffects(logs,date){
    const out={}, day=Date.parse(date+'T00:00:00Z');
    for(const log of logs||[]){
      const a=log.recipeAward;
      if(!a?.units)continue;
      const age=(day-Date.parse(log.date+'T00:00:00Z'))/86400000;
      if(age>=0&&age<a.effectDays){
        for(const k of FX)out[k]=(out[k]||0)+num(a.effects?.[k],-20,20);
      }
    }
    return out;
  }
  return Object.freeze({normalize,evaluate,applyNewLogs,activeEffects});
});
