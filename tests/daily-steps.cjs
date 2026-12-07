const assert=require('node:assert/strict');
const S=require('../game/daily-steps.js');
const {decode}=require('../runtime/local-restore.js');
const fixture={wallet:{gold:20,diamonds:2},practices:[{id:'steps',name:'Шаги',calorieRule:{amount:10000,kcal:200}}],practiceLogs:[
 {id:'duplicate-old',practiceId:'steps',date:'2026-12-07',metrics:{Шагов:10000}},
 {id:'preserved',practiceId:'steps',date:'2026-12-07',metrics:{Шагов:12000},note:'old note',kcal:240,rewardGoldGranted:8},
 {id:'sun-prev-week',practiceId:'steps',date:'2026-12-06',metrics:{Шагов:30000}}
],campaigns:[{id:'calbank',total:70000,baseDone:0,transactions:[{id:'old-kcal',refId:'preserved',source:'practice',delta:240}]}],buffClaims:[],currencyLedger:[],creativeLines:[],creativeLogs:[],creativePractices:[],projects:[],states:[],bosses:[],rewards:[],achievements:[]};
let seq=0;const ops={uid:()=>String(++seq),kcal:(p,l)=>l.metrics.Шагов/50,today:'2026-12-13',at:'2026-12-13T10:00:00Z'};
const save=(f,date,steps,options={})=>S.plan(f,{...ops,...options,date,steps});
assert.equal(S.week(fixture,'2026-12-07').total,12000);
const first=save(fixture,'2026-12-07',25000);
assert.equal(first.reward,0);assert.equal(first.next.practiceLogs.length,3);
assert.deepEqual(first.next.practiceLogs[0],fixture.practiceLogs[0]);
assert.equal(first.next.practiceLogs[1].id,'preserved');
assert.equal(first.next.practiceLogs[1].rewardGoldGranted,8);
assert.equal(first.next.practiceLogs[1].note,'old note');
assert.equal(first.next.campaigns[0].transactions.length,1);
assert.equal(first.next.campaigns[0].transactions[0].delta,500);
assert.equal(fixture.practiceLogs[1].metrics.Шагов,12000);
const second=save(first.next,'2026-12-13',25000);
assert.equal(second.reward,10);assert.equal(second.next.wallet.gold,30);
assert.equal(second.next.buffClaims.length,1);assert.equal(second.next.currencyLedger.length,1);
assert.equal(S.week(second.next,'2026-12-13').total,50000);
assert.equal(S.week(second.next,'2026-12-14').total,0);
const third=save(second.next,'2026-12-13',27000);
assert.equal(third.reward,0);assert.deepEqual(third.next.wallet,second.next.wallet);
assert.equal(save(third.next,'2026-12-13',0).next.practiceLogs.at(-1).metrics.Шагов,0);
assert.throws(()=>save(second.next,'2026-12-14',10000),/дату/);
assert.throws(()=>save(second.next,'2026-12-09',-1),/целое/);
assert.throws(()=>save(second.next,'2026-12-09',0.5),/целое/);
assert.equal(decode(JSON.stringify(third.next)).snapshot.practiceLogs.at(-1).metrics.Шагов,27000);
console.log('PASS steps: legacy correction, prior records intact, one day total, calorie transaction replacement, weekly boundary, exactly-once reward');
