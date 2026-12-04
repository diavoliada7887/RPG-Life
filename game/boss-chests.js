(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./catalog.js'));
  else root.RPGBossChests=factory(root.RPGWorldCatalog);
})(globalThis,function(catalog){
  'use strict';
  const tiers=Object.freeze({
    gray:Object.freeze({min:1,max:2,slots:1}),
    green:Object.freeze({min:2,max:3,slots:2}),
    blue:Object.freeze({min:3,max:4,slots:2}),
    purple:Object.freeze({min:4,max:6,slots:2}),
    gold:Object.freeze({min:6,max:8,slots:3})
  });
  const rarePool=Object.freeze(['study','creative','publicity']);
  const keys=Object.keys(catalog.materials), standard=keys.filter(key=>!rarePool.includes(key));
  const rankOf=rank=>rank==='epic'?'purple':Object.hasOwn(tiers,rank)?rank:'gray';
  const runOf=b=>Number(b?.run||1);
  function randomUnit(){
    return typeof globalThis.crypto?.getRandomValues==='function'
      ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/0x100000000
      : Math.random();
  }
  function draw(rank,random=randomUnit){
    rank=rankOf(rank);
    const tier=tiers[rank];
    const index=n=>{
      const r=random();
      if(typeof r!=='number'||!Number.isFinite(r)||r<0||r>=1)throw new RangeError('Random sample must be in [0, 1).');
      return Math.floor(r*n);
    };
    const rare=rarePool[index(rarePool.length)], total=tier.min+index(tier.max-tier.min+1);
    const selected=[rare], pool=[...standard];
    while(selected.length<tier.slots)selected.push(pool.splice(index(pool.length),1)[0]);
    const materials=Object.fromEntries(selected.map(key=>[key,1]));
    for(let i=selected.length;i<total;i++)materials[selected[index(selected.length)]]++;
    return {version:1,rank,rare,materials};
  }
  function recent(boss){
    return (Array.isArray(boss?.victoryHistory)?boss.victoryHistory:[]).filter(row=>row?.chest?.version===1).slice().reverse();
  }
  function receiptItems(receipt){
    if(receipt?.version!==1||!receipt.materials)return [];
    return keys.filter(key=>Number.isSafeInteger(receipt.materials[key])&&receipt.materials[key]>0&&receipt.materials[key]<=8)
      .map(key=>({key,label:catalog.materials[key].name,quantity:receipt.materials[key],rare:rarePool.includes(key)&&key===receipt.rare}));
  }
  function ready(b){
    const stages=b.stages||[], micro=b.microtasks||[], finals=b.final||[];
    return Boolean(stages.length||micro.length||finals.length)&&stages.every(s=>s.total===null||Number(s.done||0)>=Number(s.total||0))&&
      micro.every(x=>x.done)&&finals.every(x=>x.done);
  }
  function victoryLabel(run){return ['','I','II','III','IV','V','VI','VII','VIII','IX','X'][run]||String(run);}
  function planVictory(snapshot,id,run,date,achievementId,random=randomUnit){
    const boss=(snapshot?.bosses||[]).find(x=>x.id===id);
    if(!boss||runOf(boss)!==run||!ready(boss)||boss.status==='sleeping')return {ok:false,reason:'not-ready'};
    const history=Array.isArray(boss.victoryHistory)?boss.victoryHistory:[], achievements=snapshot.achievements||[];
    if(boss.victoryConfirmed||history.some(v=>Number(v?.run||1)===run)||achievements.some(a=>a?.type==='bossVictory'&&a.bossId===id&&Number(a.bossRun||1)===run))return {ok:false,reason:'already-claimed'};
    const award=!boss.victoryRewardClaimed, chest=award?draw(boss.rank,random):null;
    const g=Number(boss.rewardGold||0), d=Number(boss.rewardDiamonds||0);
    const wallet={...snapshot.wallet};
    const houseResources={...snapshot.houseResources};
    if(award){
      wallet.gold=Number(wallet.gold||0)+g;
      wallet.diamonds=Number(wallet.diamonds||0)+d;
      for(const [key,quantity] of Object.entries(chest.materials))houseResources[key]=Number(houseResources[key]||0)+quantity;
    }
    const victory={run,date,rank:boss.rank,rewardGold:g,rewardDiamonds:d,goldenPrize:boss.goldenPrize||'',outcome:boss.victoryOutcome||'',...(chest?{chest}:{})};
    const defeated={...boss,victoryConfirmed:true,victoryRewardClaimed:true,victoryDate:date,status:'defeated',victoryHistory:[...history,victory]};
    const achievement={id:achievementId,date,title:`Победа над боссом: ${boss.title} · ${victoryLabel(run)}`,tier:boss.rank==='gold'?'legendary':'epic',type:'bossVictory',bossId:id,bossRun:run,note:boss.victoryOutcome||''};
    let next={...snapshot,bosses:snapshot.bosses.map(x=>x===boss?defeated:x),achievements:[...achievements,achievement]};
    if(award)next={...next,wallet,houseResources};
    return {ok:true,snapshot:next,chest,gold:award?g:0,diamonds:award?d:0};
  }
  return Object.freeze({tiers,rarePool,draw,planVictory,recent,receiptItems});
});
