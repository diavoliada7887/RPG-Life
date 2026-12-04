(function (root, factory) {
  if (typeof module==='object' && module.exports) module.exports=factory(require('./catalog.js'));
  else root.RPGWorldEconomy=factory(root.RPGWorldCatalog);
})(globalThis, function (catalog) {
  'use strict';
  const own=(obj,key)=>Object.hasOwn(obj,key);
  const object=value=>value!==null && typeof value==='object' && !Array.isArray(value);
  const nonnegative=value=>Number.isSafeInteger(value) && value>=0;
  const amount=value=>typeof value==='string' && /^\d+$/.test(value) ? Number(value) : value;
  const blank=()=>({version:1,buildings:{},territories:[],sites:[],inventory:{},characters:[],trophies:[],operations:[],corrections:{}});
  function readWorld(snapshot) {
    if (!own(snapshot,'world')) return blank();
    const world=snapshot.world;
    if (!object(world) || world.version!==1 ||
        !['buildings','inventory','corrections'].every(k=>object(world[k])) ||
        !['territories','sites','characters','trophies','operations'].every(k=>Array.isArray(world[k]))) return null;
    return world;
  }
  const rejected=reason=>({ok:false,reason});

  // Plans exactly one complete, independent snapshot. Nothing calls the live application here.
  function planBuild(snapshot, command) {
    if (!object(snapshot) || !object(command) || !object(snapshot.wallet) ||
        !object(snapshot.houseResources) || !Array.isArray(snapshot.currencyLedger)) return rejected('invalid-save');
    const {id,at,experience=0}=command;
    if (typeof id!=='string' || !own(catalog.buildings,id) ||
        typeof at!=='string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(at) ||
        !Number.isFinite(Date.parse(at)) || !nonnegative(experience)) return rejected('invalid-command');
    const world=readWorld(snapshot);
    if (!world) return rejected('unknown-world-save');
    const transactionId='world:build:'+id+':1';
    if (own(world.buildings,id) || world.operations.some(x=>x?.id===transactionId) ||
        snapshot.currencyLedger.some(x=>x?.ledgerKey===transactionId)) return rejected('already-built');
    const spec=catalog.buildings[id], {gold,material}=spec.cost;
    if (spec.requires && !own(world.buildings,spec.requires)) return rejected('prerequisite');
    if (experience<spec.experience) return rejected('experience');
    const goldBalance=amount(snapshot.wallet.gold);
    const materialBalance=own(snapshot.houseResources,spec.house)?amount(snapshot.houseResources[spec.house]):0;
    if (!nonnegative(goldBalance) || !nonnegative(materialBalance)) return rejected('invalid-balance');
    if (goldBalance<gold || materialBalance<material) return rejected('insufficient-resources');
    const operation={id:transactionId,type:'build',building:id,house:spec.house,level:1,at,cost:{gold,material}};
    const next={
      ...snapshot,
      wallet:{...snapshot.wallet,gold:goldBalance-gold},
      houseResources:{...snapshot.houseResources,[spec.house]:materialBalance-material},
      currencyLedger:[...snapshot.currencyLedger,{
        id:transactionId,ledgerKey:transactionId,kind:'world-build',sourceId:id,
        title:'Строительство · '+spec.title,date:at.slice(0,10),at,gold:-gold,diamonds:0
      }],
      world:{
        ...world,
        buildings:{...world.buildings,[id]:{level:1,at}},
        operations:[...world.operations,operation]
      }
    };
    return {ok:true,next,operation};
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
  return Object.freeze({planBuild,commitBuild,readWorld});
});
