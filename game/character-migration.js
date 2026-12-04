(function(root,factory){
  if(typeof module==='object'&&module.exports){
    module.exports=factory(require('./catalog.js'),()=>require('../runtime/local-restore.js'));
  }else root.RPGCharacterMigration=factory(root.RPGWorldCatalog,()=>root.RPGLocalRestore);
})(globalThis,function(catalog,getRestore){
  'use strict';
  const HOUSE=new Set(Object.keys(catalog.houses));
  const own=(x,k)=>Object.hasOwn(x,k);
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const countFields=[
    'practices','practiceLogs','creativeLines','creativeLogs','creativePractices','projects','states',
    'bosses','bossHitLog','bossContracts','campaigns','rewards','rewardPurchases','achievements',
    'buffDefinitions','buffClaims','currencyLedger','houseResourceLedger','periodReports47'
  ];
  const loggedStreams={
    practiceLogs:['date'],creativeLogs:['date'],bossHitLog:['date','at'],buffClaims:['date','at','claimedAt'],
    currencyLedger:['date','at'],houseResourceLedger:['date','at'],rewardPurchases:['date','at'],
    achievements:['date','earnedAt','unlockedAt']
  };
  function day(value){
    const first=typeof value==='string'?value.slice(0,10):'';
    if(!/^\d{4}-\d{2}-\d{2}$/.test(first))return null;
    const d=new Date(first+'T00:00:00Z');
    return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===first?first:null;
  }
  function firstRecord(snapshot){
    let earliest=null;
    const add=v=>{const key=day(v);if(key&&(!earliest||key<earliest))earliest=key;};
    const recorded=(rows,fields)=>{
      for(const row of Array.isArray(rows)?rows:[]){
        for(const key of fields){if(day(row?.[key])){add(row[key]);break;}}
      }
    };
    for(const [key,fields] of Object.entries(loggedStreams))recorded(snapshot[key],fields);
    for(const campaign of snapshot.campaigns||[])recorded(campaign.transactions,['date','at']);
    for(const boss of snapshot.bosses||[]){
      if(boss.victoryConfirmed||boss.status==='defeated')add(boss.victoryDate);
      recorded(boss.victoryHistory,['date','at']);
    }
    for(const [date,value] of Object.entries(snapshot.dayMemories||{}))if(value)add(date);
    return earliest;
  }
  function amount(x,max){
    const n=Number(x);
    return Number.isFinite(n)?Math.min(max,Math.max(0,Math.round(n))):0;
  }
  function legacyPractice(p){
    if(own(p,'rewardRecipe'))return p;
    const ranked=Object.entries(p.branches||{}).filter(([k,n])=>HOUSE.has(k)&&Number(n)>0)
      .sort((a,b)=>Number(b[1])-Number(a[1])).map(([k])=>k);
    const primary=HOUSE.has(p.housePrimary)?p.housePrimary:ranked[0]||'health';
    const secondary=HOUSE.has(p.houseSecondary)&&p.houseSecondary!==primary?p.houseSecondary:ranked.find(k=>k!==primary);
    const materials={};
    for(const k of [primary,secondary].filter(Boolean)){
      const n=object(p.houseResourceRewards)?amount(p.houseResourceRewards[k],999):1;
      if(n)materials[k]=n;
    }
    return {...p,...(own(p,'housePrimary')?{}:{housePrimary:primary}),rewardRecipe:{
      version:1,mode:p.practiceType==='checklist'?'checklist':'fixed',
      gold:amount(p.rewardGold,99999),materials
    }};
  }
  function markerValid(marker){
    return object(marker)&&marker.version===1&&marker.title==='Основатель'&&
      (marker.firstRecordDate===null||(typeof marker.firstRecordDate==='string'&&day(marker.firstRecordDate)===marker.firstRecordDate))&&
      Object.keys(marker).length===3;
  }
  function transform(snapshot){
    if(!object(snapshot)||!Array.isArray(snapshot.practices)||!object(snapshot.wallet)){
      throw new Error('В файле нет полного снимка персонажа.');
    }
    const alreadyMigrated=own(snapshot,'characterLegacy');
    if(alreadyMigrated&&!markerValid(snapshot.characterLegacy))throw new Error('Версия летописи персонажа не поддерживается.');
    const candidate=clone(snapshot);
    if(!alreadyMigrated){
      candidate.practices=candidate.practices.map(legacyPractice);
      candidate.characterLegacy={version:1,title:'Основатель',firstRecordDate:firstRecord(snapshot)};
    }
    // A snapshot without a world already represents the same transient empty world
    // in economy.readWorld. No purchase, currency, ledger, or asset is created here.
    return {candidate,alreadyMigrated};
  }
  function equal(a,b){
    if(Object.is(a,b))return true;
    if(Array.isArray(a)||Array.isArray(b)){
      return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
    }
    return object(a)&&object(b)&&Object.keys(a).length===Object.keys(b).length&&
      Object.keys(a).every(k=>own(b,k)&&equal(a[k],b[k]));
  }
  function verify(source,candidate){
    const expected=transform(source).candidate,issues=[];
    if(!object(candidate))return {ok:false,issues:['snapshot']};
    // Report top-level locations only; journal values, identifiers, and text
    // stay in memory and are never echoed in errors or sent anywhere.
    for(const key of new Set([...Object.keys(expected),...Object.keys(candidate)])){
      if(!own(expected,key)||!own(candidate,key)||!equal(expected[key],candidate[key]))issues.push(key);
    }
    return {ok:issues.length===0,issues};
  }
  function plan(snapshot){
    const {candidate,alreadyMigrated}=transform(snapshot);
    const report={
      firstRecordDate:candidate.characterLegacy.firstRecordDate,
      counts:Object.fromEntries(countFields.map(key=>[key,snapshot[key]?.length||0])),
      wallet:{gold:snapshot.wallet.gold,diamonds:snapshot.wallet.diamonds},
      houseResources:clone(snapshot.houseResources||{}),
      practicesConverted:alreadyMigrated?0:snapshot.practices.filter(p=>!own(p,'rewardRecipe')).length,
      hadWorld:own(snapshot,'world'),
      alreadyMigrated
    };
    report.counts.calorieTransactions=(snapshot.campaigns||[]).find(c=>c.id==='calbank')?.transactions?.length||0;
    return {candidate,report,alreadyMigrated};
  }
  function inspect(raw,allowedOrigins=[]){
    const restore=getRestore();
    if(!restore?.decode)throw new Error('Проверка формата резервной копии недоступна.');
    const decoded=restore.decode(raw,allowedOrigins), result=plan(decoded.snapshot);
    const checked=verify(decoded.snapshot,result.candidate);
    if(!checked.ok)throw new Error('Не удалось подтвердить точность переноса.');
    return {...result,label:decoded.label,exportedAt:decoded.exportedAt};
  }
  return Object.freeze({plan,verify,inspect});
});
