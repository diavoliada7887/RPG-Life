(function (root, factory) {
  if (typeof module==='object' && module.exports) module.exports=factory(require('./catalog.js'),require('./resource-trade.js'));
  else root.RPGWorldEconomy=factory(root.RPGWorldCatalog,root.RPGResourceTrade);
})(globalThis, function (catalog,trade) {
  'use strict';
  const own=(obj,key)=>Object.hasOwn(obj,key);
  const object=value=>value!==null && typeof value==='object' && !Array.isArray(value);
  const nonnegative=value=>Number.isSafeInteger(value) && value>=0;
  const amount=value=>typeof value==='string' && /^\d+$/.test(value) ? Number(value) : value;
  const blank=()=>({version:1,buildings:{},territories:[],sites:[],inventory:{},characters:[],trophies:[],operations:[],corrections:{}});
  const buckets=['gold',...Object.keys(catalog.houses)];
  const isAmountMap=value=>object(value)&&Object.entries(value).every(([key,v])=>buckets.includes(key)&&nonnegative(v));
  const exact=(value,keys)=>object(value)&&Object.keys(value).length===keys.length&&keys.every(k=>own(value,k));
  const isTime=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)&&
    Number.isFinite(Date.parse(value))&&new Date(value).toISOString().replace('.000Z','Z')===value.replace('.000Z','Z');
  const buildKey=id=>'world:build:'+id+':1';
  const projectKey=id=>'world:project:'+id;
  const upgradeKey=id=>'world:upgrade:'+id+':2';
  const keeperKey=id=>'world:keeper:'+id;
  const recruited=(w,id)=>w.operations.some(o=>o.id===keeperKey(id)&&o.type==='recruit');
  const materialBill=(house,cost)=>({[house]:cost.material,...(cost.other||{})});
  // Old saves only charged the home material. Accept those exact released
  // receipts for buildings which acquired a cross-house bill in this version.
  const legacySolo={
    'build:greenhouse':[40,3],
    'upgrade:greenhouse':[95,7], 'upgrade:smithy':[110,8], 'upgrade:signalTower':[125,9]
  };
  function validBuildCost(cost,house,allowedOther,legacy){
    if(exact(cost,['gold','material']))return nonnegative(cost.gold)&&nonnegative(cost.material)&&
      (!allowedOther||(legacy&&cost.gold===legacy[0]&&cost.material===legacy[1]));
    return exact(cost,['gold','material','other'])&&nonnegative(cost.gold)&&nonnegative(cost.material)&&
      exact(cost.other,Object.keys(allowedOther||{}))&&Object.keys(cost.other).length>0&&
      Object.entries(cost.other).every(([key,v])=>own(catalog.houses,key)&&key!==house&&nonnegative(v)&&v>0);
  }
  function chargeBuilding(snapshot,house,cost){
    const bill=materialBill(house,cost), balances={...snapshot.houseResources}, gold=amount(snapshot.wallet.gold);
    if(!nonnegative(gold)||Object.keys(bill).some(k=>!nonnegative(amount(balances[k]??0))))return {reason:'invalid-balance'};
    if(gold<cost.gold||Object.entries(bill).some(([k,q])=>amount(balances[k]??0)<q))return {reason:'insufficient-resources'};
    for(const [k,q] of Object.entries(bill))balances[k]=amount(balances[k]??0)-q;
    return {wallet:{...snapshot.wallet,gold:gold-cost.gold},houseResources:balances};
  }
  function readWorld(snapshot) {
    if (!object(snapshot)) return null;
    if (!own(snapshot,'world')) return blank();
    const w=snapshot.world;
    if (!exact(w,Object.keys(blank()))||w.version!==1||!object(w.buildings)||!isAmountMap(w.corrections)||
        !Array.isArray(w.operations)||w.operations.length>50000) return null;
    if (!object(w.inventory)||!['territories','sites','characters','trophies'].every(k=>Array.isArray(w[k]))||w.trophies.length>1)return null;
    const discovered=new Map(), people=new Set();
    let exhibit=null, workshopTool=null;
    function sameSet(values,expected){return values.length===expected.size&&new Set(values).size===values.length&&values.every(x=>expected.has(x));}
    const built=new Map(), upgraded=new Set(), projects=new Set(), trades=new Set(), companions=new Set();
    const ids=new Set();
    const worldRows=(Array.isArray(snapshot.currencyLedger)?snapshot.currencyLedger:[]).filter(r=>r?.kind==='world-build'||r?.kind==='world-upgrade'||r?.kind==='world-project'||r?.kind==='world-trade'||r?.kind==='world-keeper');
    const ledger=new Map(worldRows.map(r=>[r.ledgerKey,r]));
    if(ledger.size!==worldRows.length)return null;
    const running={};
    for (const op of w.operations) {
      if (!object(op)||typeof op.id!=='string'||ids.has(op.id)||!isTime(op.at)) return null;
      ids.add(op.id);
      if (op.type==='build'||op.type==='upgrade') {
        const upgrade=op.type==='upgrade',level=upgrade?2:1,kind=upgrade?'world-upgrade':'world-build';
        if (!exact(op,['type','id','building','house','level','at','cost'])||!own(catalog.buildings,op.building)||
            op.id!==(upgrade?upgradeKey(op.building):buildKey(op.building))||
            op.level!==level) return null;
        const spec=catalog.buildings[op.building], receipt=ledger.get(op.id), current=upgrade?catalog.upgrades[op.building]?.cost:spec.cost;
        if (!current||!validBuildCost(op.cost,spec.house,current.other,legacySolo[op.type+':'+op.building])||
            (!upgrade&&spec.requiresSite&&!discovered.has(spec.requiresSite))||
            (op.cost.other&&(!object(receipt?.materialCharges)||!exact(receipt.materialCharges,Object.keys(materialBill(spec.house,op.cost)))||!Object.entries(materialBill(spec.house,op.cost)).every(([k,n])=>receipt.materialCharges[k]===n)))||
            op.house!==spec.house||(spec.requires&&!built.has(spec.requires))||
            !receipt||receipt.kind!==kind||receipt.id!==op.id||receipt.sourceId!==op.building||receipt.gold!==-op.cost.gold||receipt.at!==op.at) return null;
        if(upgrade){
          if(!own(catalog.upgrades,op.building)||built.get(op.building)?.level!==1||
             !discovered.has(catalog.upgrades[op.building].requiresSite))return null;
          upgraded.add(op.building);
        }else if(built.has(op.building))return null;
        built.set(op.building,op);
      } else if(op.type==='project'){
        if(!exact(op,['type','id','project','at','cost'])||!own(catalog.projects,op.project)||
           op.id!==projectKey(op.project)||projects.has(op.project)||!isAmountMap(op.cost))return null;
        const spec=catalog.projects[op.project], receipt=ledger.get(op.id);
        if(!exact(op.cost,['gold',...Object.keys(spec.cost)])||!spec.requires.every(id=>built.has(id))||
           !receipt||receipt.kind!=='world-project'||receipt.id!==op.id||receipt.sourceId!==op.project||receipt.gold!==-op.cost.gold||receipt.at!==op.at)return null;
        projects.add(op.project);
      } else if(op.type==='recruit'){
        if(!exact(op,['id','type','keeper','at','cost'])||!own(catalog.keepers,op.keeper)||
           op.id!==keeperKey(op.keeper)||!exact(op.cost,['gold','material'])||
           !nonnegative(op.cost.gold)||op.cost.gold<1||!nonnegative(op.cost.material)||op.cost.material<1)return null;
        const spec=catalog.keepers[op.keeper],receipt=ledger.get(op.id);
        if(!built.has(spec.building)||!discovered.has(spec.site)||!receipt||receipt.kind!=='world-keeper'||
           receipt.id!==op.id||receipt.sourceId!==op.keeper||receipt.at!==op.at||receipt.gold!==-op.cost.gold||receipt.diamonds!==0||
           !exact(receipt.materialCharges,[spec.house])||receipt.materialCharges[spec.house]!==op.cost.material)return null;
        companions.add(op.keeper);
      } else if(op.type==='trade'){
        const current=typeof op.to==='string'&&own(running,op.to)?running[op.to]:0;
        if(!trade.validateTradeReceipt(op,ledger.get(op.id),built.has('signalTower'),current))return null;
        if(op.paid){const remaining=current-op.paid;if(remaining)running[op.to]=remaining;else delete running[op.to];}
        trades.add(op.id);
      } else if(op.type==='explore'){
        if(!exact(op,['id','type','site','path','at'])||!own(catalog.sites,op.site)||op.id!=='world:explore:'+op.site||
           !catalog.sites[op.site].buildings.includes(op.path)||!built.has(op.path)||built.get(op.path).level<catalog.sites[op.site].minimumLevel||discovered.has(op.site)||
           (catalog.sites[op.site].requiresProject&&!projects.has(catalog.sites[op.site].requiresProject)))return null;
        discovered.set(op.site,op);
        if(catalog.sites[op.site].person)people.add(catalog.sites[op.site].person);
      } else if(op.type==='craft'){
        if(!exact(op,['id','type','item','at'])||op.id!=='world:craft:workshop-tool'||op.item!=='workshop-tool'||!built.has('workshop')||workshopTool)return null;
        workshopTool=op;
      } else if(op.type==='exhibit'){
        if(!exact(op,['id','type','item','at'])||!/^world:exhibit:[1-9]\d{0,6}$/.test(op.id)||!built.has('pantry')||!discovered.has(op.item))return null;
        exhibit=op.item;
      } else if (op.type==='practice-adjustment') {
        if (!exact(op,['type','id','at','opened','paid','sources'])||!/^world:practice:[1-9]\d{0,6}$/.test(op.id)||
            !isAmountMap(op.opened)||!isAmountMap(op.paid)||!Array.isArray(op.sources)||op.sources.length>5000||
            !op.sources.every(id=>typeof id==='string'&&/^[-a-zA-Z0-9_:]{1,256}$/.test(id))) return null;
        for (const k of buckets) {
          const value=(running[k]||0)+(op.opened[k]||0)-(op.paid[k]||0);
          if (!Number.isSafeInteger(value)||value<0) return null;
          if(value)running[k]=value;else delete running[k];
        }
      } else return null;
    }
    if (ledger.size!==built.size+upgraded.size+projects.size+trades.size+companions.size||Object.keys(w.buildings).length!==built.size||
        !Object.entries(w.buildings).every(([id,b])=>built.has(id)&&exact(b,['level','at'])&&b.level===built.get(id).level&&b.at===built.get(id).at)||
        !buckets.every(k=>(w.corrections[k]||0)===(running[k]||0))) return null;
    if(!sameSet(w.sites,discovered)||!sameSet(w.territories,discovered)||!sameSet(w.characters,people)||
       !(exhibit?w.trophies.length===1&&w.trophies[0]===exhibit:!w.trophies.length)||Object.keys(w.inventory).length!==discovered.size+Number(!!workshopTool)||
       !Object.entries(w.inventory).every(([id,item])=>exact(item,['at'])&&isTime(item.at)&&
        item.at===(id==='workshop-tool'?workshopTool?.at:discovered.get(id)?.at)))return null;
    return w;
  }

  function grants(snapshot) {
    const rows=new Map();
    const add=(id,k,q)=>{
      if(typeof id!=='string'||!/^[-a-zA-Z0-9_:]{1,256}$/.test(id)||!buckets.includes(k)||!nonnegative(q)||!q)return;
      if(!rows.has(id)) rows.set(id,{});
      const chunk=rows.get(id);
      // One recorded award per practice and bucket; stale duplicate ledger rows do not mint debt.
      chunk[k]=Math.max(chunk[k]||0,q);
    };
    const ids=new Set();
    for(const log of snapshot.practiceLogs||[]) {
      ids.add(log.id); add(log.id,'gold',amount(log.rewardGoldGranted));
    }
    for(const row of snapshot.houseResourceLedger||[]) if(ids.has(row.sourceLogId)) {
      for(const [k,q] of Object.entries(row.granted||{})) if(k!=='gold') add(row.sourceLogId,k,amount(q));
    }
    return rows;
  }

  // Reconciles legacy grant writes by comparing acknowledged saved snapshots.
  function reconcilePractice(before,next,at) {
    if(!object(before)||!object(next)||!own(before,'world')||!own(next,'world')||!isTime(at))return next;
    const world=readWorld(before);
    if(!world||!readWorld(next)||JSON.stringify(before.world)!==JSON.stringify(next.world))return next;
    const old=grants(before), now=grants(next), removed={}, gained={}, sources=new Set();
    const present=new Set((next.practiceLogs||[]).map(row=>row.id));
    const revokedMaterialSources=new Set();
    for(const id of new Set([...old.keys(),...now.keys()])) for(const k of buckets) {
      const d=(now.get(id)?.[k]||0)-(old.get(id)?.[k]||0);
      if(d<0){removed[k]=(removed[k]||0)-d;sources.add(id);if(k!=='gold'&&!present.has(id))revokedMaterialSources.add(id);}
      if(d>0){gained[k]=(gained[k]||0)+d;sources.add(id);}
    }
    const spent={};
    for(const op of world.operations) if(op.type==='build'||op.type==='upgrade') {
      spent.gold=(spent.gold||0)+op.cost.gold;
      for(const [k,q] of Object.entries(materialBill(op.house,op.cost)))spent[k]=(spent[k]||0)+q;
    } else if(op.type==='project')for(const [k,q] of Object.entries(op.cost))spent[k]=(spent[k]||0)+q;
    else if(op.type==='recruit'){
      const house=catalog.keepers[op.keeper].house;
      spent.gold=(spent.gold||0)+op.cost.gold;spent[house]=(spent[house]||0)+op.cost.material;
    } else if(op.type==='trade'){
      spent.gold=(spent.gold||0)+trade.fee.gold;
      spent[op.from]=(spent[op.from]||0)+trade.fee.material;
    }
    else if(op.type==='practice-adjustment')for(const [k,q] of Object.entries(op.opened))spent[k]=Math.max(0,(spent[k]||0)-q);
    const wallet={...next.wallet}, houseResources={...next.houseResources}, corrections={...world.corrections}, opened={}, paid={};
    for(const k of buckets) {
      const a=amount(k==='gold'?before.wallet?.gold:before.houseResources?.[k]??0);
      const b=amount(k==='gold'?wallet.gold:houseResources[k]??0);
      if(!nonnegative(a)||!nonnegative(b))continue;
      const take=removed[k]||0, gain=gained[k]||0;
      // Some checklist paths leave old materials in their ledger and balance.
      // Deduct only the part legacy did not already reverse.
      const legacyBalance=Math.min(take,Math.max(0,a+gain-b));
      const extra=Math.min(b,take-legacyBalance);
      const debt=Math.min(Math.max(0,take-a-gain),spent[k]||0);
      const payment=Math.min(corrections[k]||0,gain,Math.max(0,b-extra));
      if(debt)opened[k]=debt;
      if(payment)paid[k]=payment;
      const remaining=(corrections[k]||0)+debt-payment;
      if(remaining)corrections[k]=remaining;else delete corrections[k];
      if(extra||payment) {
        if(k==='gold')wallet.gold=b-extra-payment;
        else houseResources[k]=b-extra-payment;
        if(!debt&&!payment)opened[k]=0; // Record an under-revoked checklist mutation even with no debt.
      }
    }
    if(!Object.keys(opened).length&&!Object.keys(paid).length&&!revokedMaterialSources.size)return next;
    const operation={id:'world:practice:'+(world.operations.length+1),type:'practice-adjustment',at,opened,paid,sources:[...sources]};
    const houseResourceLedger=(next.houseResourceLedger||[]).filter(row=>!revokedMaterialSources.has(row.sourceLogId));
    return {...next,wallet,houseResources,houseResourceLedger,world:{...world,corrections,operations:[...world.operations,operation]}};
  }
  const rejected=reason=>({ok:false,reason});

  // Plans exactly one complete, independent snapshot. Nothing calls the live application here.
  function planBuild(snapshot, command) {
    if (!object(snapshot) || !object(command) || !object(snapshot.wallet) ||
        !object(snapshot.houseResources) || !Array.isArray(snapshot.currencyLedger)) return rejected('invalid-save');
    const {id,at,experience=0}=command;
    if (typeof id!=='string' || !own(catalog.buildings,id) ||
        !isTime(at) || !nonnegative(experience)) return rejected('invalid-command');
    const world=readWorld(snapshot);
    if (!world) return rejected('unknown-world-save');
    const transactionId=buildKey(id);
    if (own(world.buildings,id) || world.operations.some(x=>x?.id===transactionId) ||
        snapshot.currencyLedger.some(x=>x?.ledgerKey===transactionId)) return rejected('already-built');
    const spec=catalog.buildings[id], {gold,material,other}=spec.cost;
    if ((spec.requires&&!own(world.buildings,spec.requires))||(spec.requiresSite&&!world.sites.includes(spec.requiresSite))) return rejected('prerequisite');
    if (experience<spec.experience) return rejected('experience');
    const charge=chargeBuilding(snapshot,spec.house,spec.cost);
    if(charge.reason)return rejected(charge.reason);
    const operation={id:transactionId,type:'build',building:id,house:spec.house,level:1,at,cost:{gold,material,...(other?{other:{...other}}:{})}};
    const next={
      ...snapshot,
      ...charge,
      currencyLedger:[...snapshot.currencyLedger,{
        id:transactionId,ledgerKey:transactionId,kind:'world-build',sourceId:id,
        title:'Строительство · '+spec.title,date:at.slice(0,10),at,gold:-gold,diamonds:0,...(other?{materialCharges:materialBill(spec.house,spec.cost)}:{})
      }],
      world:{
        ...world,
        buildings:{...world.buildings,[id]:{level:1,at}},
        operations:[...world.operations,operation]
      }
    };
    return {ok:true,next,operation};
  }
  function planUpgrade(snapshot,command){
    if(!object(snapshot)||!object(command)||!own(catalog.upgrades,command.id)||!isTime(command.at))return rejected('invalid-command');
    const {id,at}=command,world=readWorld(snapshot), spec=catalog.upgrades[id], house=catalog.buildings[id].house;
    if(!world||!object(snapshot.wallet)||!object(snapshot.houseResources)||!Array.isArray(snapshot.currencyLedger))return rejected('unknown-world-save');
    if(world.buildings[id]?.level===2)return rejected('already-upgraded');
    if(world.buildings[id]?.level!==1||!world.sites.includes(spec.requiresSite))return rejected('prerequisite');
    const {gold,material,other}=spec.cost;
    const charge=chargeBuilding(snapshot,house,spec.cost);
    if(charge.reason)return rejected(charge.reason);
    const transactionId=upgradeKey(id);
    if(snapshot.currencyLedger.some(x=>x?.ledgerKey===transactionId))return rejected('already-upgraded');
    const operation={id:transactionId,type:'upgrade',building:id,house,level:2,at,cost:{gold,material,...(other?{other:{...other}}:{})}};
    return {ok:true,operation,next:{
      ...snapshot,...charge,
      currencyLedger:[...snapshot.currencyLedger,{id:transactionId,ledgerKey:transactionId,kind:'world-upgrade',
        sourceId:id,title:'Улучшение · '+spec.title,date:at.slice(0,10),at,gold:-gold,diamonds:0,...(other?{materialCharges:materialBill(house,spec.cost)}:{})}],
      world:{...world,buildings:{...world.buildings,[id]:{level:2,at}},operations:[...world.operations,operation]}
    }};
  }
  function planProject(snapshot,command){
    if(!object(snapshot)||!object(command)||!own(catalog.projects,command.id)||!isTime(command.at))return rejected('invalid-command');
    const {id,at}=command, w=readWorld(snapshot), spec=catalog.projects[id], key=projectKey(id);
    if(!w||!object(snapshot.wallet)||!object(snapshot.houseResources)||!Array.isArray(snapshot.currencyLedger))return rejected('unknown-world-save');
    if(w.operations.some(op=>op.id===key)||snapshot.currencyLedger.some(op=>op?.ledgerKey===key))return rejected('already-project');
    if(!spec.requires.every(building=>own(w.buildings,building)))return rejected('prerequisite');
    const gold=amount(snapshot.wallet.gold), available={...snapshot.houseResources};
    if(!nonnegative(gold)||Object.keys(spec.cost).some(k=>!nonnegative(amount(available[k]??0))))return rejected('invalid-balance');
    if(gold<spec.gold||Object.entries(spec.cost).some(([k,q])=>amount(available[k]??0)<q))return rejected('insufficient-resources');
    for(const [k,q] of Object.entries(spec.cost))available[k]=amount(available[k])-q;
    const operation={id:key,type:'project',project:id,at,cost:{gold:spec.gold,...spec.cost}};
    return {ok:true,operation,next:{...snapshot,
      wallet:{...snapshot.wallet,gold:gold-spec.gold},houseResources:available,
      currencyLedger:[...snapshot.currencyLedger,{id:key,ledgerKey:key,kind:'world-project',sourceId:id,
        title:'Совместный проект · '+spec.title,date:at.slice(0,10),at,gold:-spec.gold,diamonds:0}],
      world:{...w,operations:[...w.operations,operation]}
    }};
  }
  function planRecruit(snapshot,command){
    if(!object(snapshot)||!object(snapshot.wallet)||!object(snapshot.houseResources)||!Array.isArray(snapshot.currencyLedger)||
       !object(command)||!own(catalog.keepers,command.id)||!isTime(command.at))return rejected('invalid-command');
    const {id,at}=command,w=readWorld(snapshot),spec=catalog.keepers[id],key=keeperKey(id);
    if(!w)return rejected('unknown-world-save');
    if(recruited(w,id))return rejected('already-recruited');
    if(!own(w.buildings,spec.building)||!w.sites.includes(spec.site))return rejected('prerequisite');
    const cost={...spec.cost},paid=chargeBuilding(snapshot,spec.house,cost);
    if(paid.reason)return rejected(paid.reason);
    const operation={id:key,type:'recruit',keeper:id,at,cost};
    const row={id:key,ledgerKey:key,sourceId:id,kind:'world-keeper',date:at.slice(0,10),at,
      title:'Хранитель · '+spec.name,gold:-cost.gold,diamonds:0,materialCharges:materialBill(spec.house,cost)};
    return {ok:true,operation,next:{...snapshot,...paid,
      currencyLedger:[...snapshot.currencyLedger,row],world:{...w,operations:[...w.operations,operation]}}};
  }
  function planTrade(snapshot,command){
    const w=readWorld(snapshot);
    if(!w)return rejected('unknown-world-save');
    return trade.planTrade(snapshot,command,w);
  }
  function planExplore(snapshot,command){
    if(!object(snapshot)||!object(command)||!own(catalog.sites,command.id)||!isTime(command.at))return rejected('invalid-command');
    const {id,path,at}=command, spec=catalog.sites[id], w=readWorld(snapshot);
    if(!w)return rejected('unknown-world-save');
    if(w.sites.includes(id))return rejected('already-explored');
    if(!spec.buildings.includes(path)||!own(w.buildings,path)||w.buildings[path].level<spec.minimumLevel)return rejected('prerequisite');
    if(spec.requiresProject&&!w.operations.some(op=>op.id===projectKey(spec.requiresProject)))return rejected('project-locked');
    if(id==='junction'&&!own(w.inventory,'workshop-tool'))return rejected('missing-tool');
    const operation={id:'world:explore:'+id,type:'explore',site:id,path,at};
    const characters=spec.person&&!w.characters.includes(spec.person)?[...w.characters,spec.person]:w.characters;
    return {ok:true,operation,next:{...snapshot,world:{...w,characters,sites:[...w.sites,id],territories:[...w.territories,id],
      inventory:{...w.inventory,[id]:{at}},operations:[...w.operations,operation]}}};
  }
  function planCraft(snapshot,at){
    const w=readWorld(snapshot);
    if(!w||!isTime(at))return rejected('invalid-command');
    if(!own(w.buildings,'workshop'))return rejected('prerequisite');
    if(own(w.inventory,'workshop-tool'))return rejected('already-crafted');
    const operation={id:'world:craft:workshop-tool',type:'craft',item:'workshop-tool',at};
    return {ok:true,operation,next:{...snapshot,world:{...w,inventory:{...w.inventory,'workshop-tool':{at}},operations:[...w.operations,operation]}}};
  }
  function planExhibit(snapshot,id,at){
    const w=readWorld(snapshot);
    if(!w||!isTime(at)||!own(catalog.sites,id))return rejected('invalid-command');
    if(!own(w.buildings,'pantry')||!w.sites.includes(id))return rejected('prerequisite');
    if(w.trophies.includes(id))return rejected('already-exhibited');
    const operation={id:'world:exhibit:'+(w.operations.length+1),type:'exhibit',item:id,at};
    return {ok:true,operation,next:{...snapshot,world:{...w,trophies:[id],operations:[...w.operations,operation]}}};
  }
  function commitBuild(storage,key,expectedRaw,command) {
    // Caller must hold a shared writer lock; getItem + setItem alone is not cross-tab CAS.
    try {
      if (typeof expectedRaw!=='string' || storage.getItem(key)!==expectedRaw) return rejected('stale-snapshot');
    } catch {return rejected('storage-error');}
    let snapshot;
    try {snapshot=JSON.parse(expectedRaw);} catch {return rejected('invalid-save');}
    const result=planBuild(snapshot,command);
    if (!result.ok) return result;
    try {storage.setItem(key,JSON.stringify(result.next));}
    catch {return rejected('storage-error');}
    return result;
  }
  return Object.freeze({materialBill,planBuild,planUpgrade,planProject,planRecruit,recruited,planTrade,planExplore,planCraft,planExhibit,commitBuild,readWorld,reconcilePractice});
});
