(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./catalog.js'));
  else root.RPGResourceTrade=factory(root.RPGWorldCatalog);
})(globalThis,function(catalog){
  'use strict';
  const fee=Object.freeze({material:4,gold:5,output:1});
  const sourcePattern=/^[A-Za-z0-9_-]{1,100}$/u, prefix='world:trade:';
  const kind='world-trade';
  const own=(obj,key)=>Object.hasOwn(obj,key);
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  const safe=value=>Number.isSafeInteger(value)&&value>=0;
  const amount=value=>typeof value==='string'&&/^\d+$/.test(value)?Number(value):value;
  const exact=(value,keys)=>object(value)&&Object.keys(value).length===keys.length&&keys.every(k=>own(value,k));
  const isHouse=id=>typeof id==='string'&&own(catalog.houses,id);
  const pair=(from,to)=>isHouse(from)&&isHouse(to)&&from!==to;
  const time=at=>typeof at==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(at)&&
    Number.isFinite(Date.parse(at))&&new Date(at).toISOString().replace('.000Z','Z')===at.replace('.000Z','Z');
  function validateTradeReceipt(op,receipt,hasTower,priorCorrection){
    return hasTower&&safe(priorCorrection)&&exact(op,['id','type','from','to','at','paid'])&&
      op.type==='trade'&&typeof op.id==='string'&&op.id.startsWith(prefix)&&sourcePattern.test(op.id.slice(prefix.length))&&
      pair(op.from,op.to)&&time(op.at)&&op.paid===Math.min(priorCorrection,fee.output)&&
      object(receipt)&&receipt.kind===kind&&receipt.id===op.id&&receipt.ledgerKey===op.id&&
      receipt.sourceId===op.from&&receipt.at===op.at&&receipt.gold===-fee.gold&&receipt.diamonds===0&&
      exact(receipt.materialCharges,[op.from])&&receipt.materialCharges[op.from]===fee.material&&
      exact(receipt.materialCredits,[op.to])&&receipt.materialCredits[op.to]===fee.output-op.paid;
  }
  const rejected=reason=>({ok:false,reason});
  // Called with a world that has already replayed through the economy validator.
  function planTrade(snapshot,command,w){
    if(!object(command)||typeof command.id!=='string'||!sourcePattern.test(command.id)||!pair(command.from,command.to)||!time(command.at))
      return rejected('invalid-command');
    if(!object(snapshot)||!object(w)||!object(snapshot.wallet)||!object(snapshot.houseResources)||!Array.isArray(snapshot.currencyLedger))
      return rejected('invalid-save');
    const {id,from,to,at}=command, key=prefix+id;
    if(w.operations.some(op=>op.id===key)||snapshot.currencyLedger.some(op=>op?.ledgerKey===key))
      return rejected('already-traded');
    if(!own(w.buildings,'signalTower'))return rejected('prerequisite');
    const fromAmount=amount(snapshot.houseResources[from]??0),toAmount=amount(snapshot.houseResources[to]??0);
    const gold=amount(snapshot.wallet.gold),debt=w.corrections[to]||0;
    if(!safe(fromAmount)||!safe(toAmount)||!safe(gold)||!safe(debt))return rejected('invalid-balance');
    if(fromAmount<fee.material||gold<fee.gold)return rejected('insufficient-resources');
    const paid=Math.min(debt,fee.output), gained=fee.output-paid, after=toAmount+gained;
    if(!safe(after))return rejected('invalid-balance');
    const operation={id:key,type:'trade',from,to,at,paid};
    const corrections={...w.corrections};
    if(paid){const remaining=debt-paid;if(remaining)corrections[to]=remaining;else delete corrections[to];}
    return {ok:true,operation,next:{...snapshot,
      wallet:{...snapshot.wallet,gold:gold-fee.gold},
      houseResources:{...snapshot.houseResources,[from]:fromAmount-fee.material,[to]:after},
      currencyLedger:[...snapshot.currencyLedger,{
        id:key,ledgerKey:key,kind,sourceId:from,title:'Обмен в Маяке · '+catalog.materials[from].name+' → '+catalog.materials[to].name,
        date:at.slice(0,10),at,gold:-fee.gold,diamonds:0,materialCharges:{[from]:fee.material},materialCredits:{[to]:gained}
      }],
      world:{...w,corrections,operations:[...w.operations,operation]}
    }};
  }
  return Object.freeze({fee,planTrade,validateTradeReceipt});
});
