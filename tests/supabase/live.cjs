'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');

function configuration() {
  const cmd = spawnSync(process.env.RPG_SUPABASE_CLI || 'supabase', ['status','-o','env'], {
    cwd: process.env.RPG_SUPABASE_DIR || process.cwd(), encoding:'utf8',
  });
  assert.equal(cmd.status, 0, 'Cannot read local CLI environment: start a disposable Supabase stack first');
  const vars = {};
  for (const line of cmd.stdout.split(/\r?\n/)){
    const match = /^(API_URL|SUPABASE_URL|ANON_KEY|PUBLISHABLE_KEY|SERVICE_ROLE_KEY|SECRET_KEY)=("[^"\r\n]*"|'[^'\r\n]*'|[^\s]+)$/.exec(line);
    if(match) vars[match[1]] = match[2].replace(/^(["'])(.*?)\1$/, '$2');
  }
  const endpoint = new URL(vars.SUPABASE_URL || vars.API_URL || 'http://missing.invalid');
  assert.equal(endpoint.protocol,'http:');
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(endpoint.hostname),'Non-loopback Supabase is forbidden');
  assert.ok(endpoint.port && endpoint.pathname==='/' && !endpoint.username && !endpoint.password && !endpoint.search && !endpoint.hash);
  // CLI stacks may advertise either legacy JWT key pairs or newer opaque keys.
  const key = vars.ANON_KEY || vars.PUBLISHABLE_KEY;
  const admin = vars.SERVICE_ROLE_KEY || vars.SECRET_KEY;
  assert.ok(key && admin, 'Local CLI did not expose a public and admin key');
  if(process.env.GITHUB_ACTIONS==='true') for(const secret of new Set([key,admin])) console.log('::add-mask::'+secret);
  return { origin:endpoint.origin,key,admin };
}

async function main(){
  const {origin,key,admin}=configuration();
  const api=async(path,{session,service=false,method='GET',body,headers={}}={})=>{
    const url=new URL(path,origin);
    assert.equal(url.origin,origin,'Refusing to send credentials off loopback');
    const apiKey=service?admin:key;
    const token=session?.access_token || (apiKey.split('.').length===3?apiKey:null);
    const response=await fetch(url,{
      redirect:'error', signal:AbortSignal.timeout(20000), method,
      headers:{apikey:apiKey,...(token?{Authorization:'Bearer '+token}:{}), ...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},
      ...(body!==undefined?{body:JSON.stringify(body)}:{}),
    });
    const text=await response.text();
    let data;try{data=JSON.parse(text)}catch{data=text;}
    return { status:response.status,ok:response.ok,data };
  };
  const ok=(result,label)=>assert.ok(result.ok,label+' (HTTP '+result.status+')');
  const denied=(result,label)=>assert.ok([400,401,403,404].includes(result.status),label+' (HTTP '+result.status+')');
  const suite=randomUUID();
  const accounts=[];
  async function account(side){
    const email='rpg-fixture-'+side+'-'+suite+'@example.com';
    const password=randomUUID()+'!aA9';
    const created=await api('/auth/v1/admin/users',{service:true,method:'POST',body:{email,password,email_confirm:true}});
    ok(created,'create synthetic '+side);
    const id=created.data.id || created.data.user?.id;
    assert.ok(id,'Admin create did not return user id');
    accounts.push(id);
    const login=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
    ok(login,'authenticate '+side);assert.equal(login.data.user?.id,id);
    if(process.env.GITHUB_ACTIONS==='true'){
      for(const token of [login.data.access_token,login.data.refresh_token]) if(token) console.log('::add-mask::'+token);
    }
    return { id,session:login.data };
  }
  const rowPath='/rest/v1/rpg_state';
  const restQuery=(target)=>rowPath+'?select=state,updated_at&user_id=eq.'+target.id;
  const state=(wallet)=>({wallet:{gold:wallet,diamonds:1},practiceLogs:[],currencyLedger:[]});
  const save=(actor,target,value)=>api(rowPath+'?on_conflict=user_id',{method:'POST',session:actor.session,headers:{Prefer:'resolution=merge-duplicates,return=minimal'}, body:{user_id:target.id,state:state(value),updated_at:'2026-01-02T03:04:05.000Z'}});
  const read=(actor,target)=>api(restQuery(target),{session:actor?.session});
  const {planBuild,planExplore,readWorld}=require('../../game/economy.js');
  const persistedWorld=value=>{
    const command={at:'2026-01-02T03:04:05.000Z'};
    const home=planBuild({...state(value+90),houseResources:{infrastructure:14}},{...command,id:'homestead'}).next;
    const pond=planBuild(home,{...command,id:'pond'}).next;
    const w=planExplore(pond,{...command,id:'pond-shore',path:'pond'}).next;
    assert.ok(readWorld(w));
    return w;
  };
  async function saveFromApp(actor, value, priorValue) {
    const expected=persistedWorld(value);
    // Execute the deployed application's save-button handler as-is.
    // The test SDK adapter routes its exact call to the disposable PostgREST instance.
    // No original URL/API key supplied by the code can open a network request.
    const {JSDOM}=require('jsdom');
    const {readFileSync}=require('node:fs');
    const {join}=require('node:path');
    const dom=new JSDOM('<button id="cloudSaveNowBtn">Сохранить</button><div id="toast"></div>',{
      url:'https://test.invalid/RPG-Life/',runScripts:'outside-only',
    });
    let requests=0;
    try {
      const w=dom.window;
      w.RPGSaveLease={assertActive(){},active:()=>true};
      const endpoint=async (data,options)=>{
        assert.equal(options?.onConflict,'user_id');
        assert.equal(data.user_id,actor.id);
        assert.deepEqual(JSON.parse(JSON.stringify(data.state)),expected);
        requests++;
        const result=await api(rowPath+'?on_conflict=user_id',{
          method:'POST',session:actor.session,
          headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:data,
        });
        return {error:result.ok?null:new Error('Explicit app save HTTP '+result.status)};
      };
      w.supabase={createClient:()=>({
        auth:{getSession:async()=>({data:{session:actor.session}})},
        from:table=>{assert.equal(table,'rpg_state');return {upsert:endpoint};},
      })};
      const app=readFileSync(join(__dirname,'../../runtime/cloud-save.js'),'utf8');
      w.eval(app);
      w.localStorage.setItem('rpg-life-v4',JSON.stringify(expected));
      w.localStorage.setItem('rpg-life-unsynced','1');
      const before=await read(actor,actor);ok(before,'inspect cloud before save button');
      assert.deepEqual(before.data.map(x=>x.state),[state(priorValue)]);
      assert.equal(requests,0,'local edit must not automatically write cloud');
      w.document.getElementById('cloudSaveNowBtn').click();
      for(let i=0;i<100 && w.localStorage.getItem('rpg-life-unsynced');i++){
        await new Promise(resolve=>setTimeout(resolve,30));
      }
      assert.equal(w.localStorage.getItem('rpg-life-unsynced'),null,'app did not acknowledge successful cloud save');
      assert.equal(requests,1);
      const after=await read(actor,actor);ok(after,'read after actual app save button');
      assert.deepEqual(after.data.map(x=>x.state),[expected]);
    }finally{
      dom.window.close();
    }
  }
  const prefix='/storage/v1/object';
  const path=(target)=>target.id+'/backups/'+suite+'.json';
  const object=(target)=>'/rpg-assets/'+path(target);
  const objectRoute=(target)=>prefix+object(target);
  const upload=(actor,target,value)=>api(objectRoute(target),{method:'POST',session:actor.session,body:state(value),headers:{'x-upsert':'true'}});
  const download=(actor,target)=>api(prefix+'/authenticated'+object(target),{session:actor?.session});
  const list=(actor,target)=>api(prefix+'/list/rpg-assets',{method:'POST',session:actor.session,body:{prefix:target.id+'/backups',limit:20,offset:0}});
  const signed=(actor,target)=>api(prefix+'/sign'+object(target),{method:'POST',session:actor.session,body:{expiresIn:60}});
  try {
    const a=await account('a'), b=await account('b');
    for (const [actor,value] of [[a,101],[b,202]]) {
      const empty=await read(actor,actor);ok(empty,'initial own read');assert.deepEqual(empty.data,[]);
      ok(await save(actor,actor,value),'initial own explicit cloud save');
      ok(await save(actor,actor,value+1),'second own explicit cloud save (update)');
      const own=await read(actor,actor);ok(own,'own read after save');assert.deepEqual(own.data.map(x=>x.state),[state(value+1)]);
      assert.equal(new Date(own.data[0].updated_at).toISOString(),'2026-01-02T03:04:05.000Z');
      ok(await upload(actor,actor,value),'own object insert');
      ok(await upload(actor,actor,value+1),'own object upsert');
      await saveFromApp(actor,value+2,value+1);
      const contents=await download(actor,actor);ok(contents,'own object download');assert.deepEqual(contents.data,state(value+1));
      const items=await list(actor,actor);ok(items,'own bucket list');assert.ok(items.data.some(x=>x.name===suite+'.json'));
      const link=await signed(actor,actor);ok(link,'own signed URL');assert.ok(link.data.signedURL || link.data.signedUrl);
      const linkData=link.data.signedURL || link.data.signedUrl;
      const linkPath=linkData.startsWith('/object/')?'/storage/v1'+linkData:linkData;
      const viaSignedUrl=await api(linkPath); ok(viaSignedUrl,'download via own signed URL');
      assert.deepEqual(viaSignedUrl.data,state(value+1));
    }
    for (const [attacker,owner,original,originalObject] of [[a,b,204,203],[b,a,103,102]]) {
      const hidden=await read(attacker,owner);ok(hidden,'other row read is filtered');assert.deepEqual(hidden.data,[]);
      const all=await api(rowPath+'?select=user_id',{session:attacker.session});ok(all,'unfiltered row select');assert.deepEqual(all.data.map(x=>x.user_id),[attacker.id]);
      denied(await save(attacker,owner,999),'other row upsert must fail');
      const patch=await api(rowPath+'?user_id=eq.'+owner.id,{method:'PATCH',session:attacker.session,headers:{Prefer:'return=representation'},body:{state:state(999)}});
      if(patch.ok)assert.deepEqual(patch.data,[]);else denied(patch,'other row patch');
      const move=await api(rowPath+'?user_id=eq.'+attacker.id,{method:'PATCH',session:attacker.session,headers:{Prefer:'return=representation'},body:{user_id:owner.id}});
      denied(move,'own row may not be reassigned to another owner');
      const unchanged=await read(owner,owner);ok(unchanged,'owner row remains accessible');assert.deepEqual(unchanged.data.map(x=>x.state),[persistedWorld(original)]);
      denied(await download(attacker,owner),'other object download');
      denied(await upload(attacker,owner,999),'other object upsert');
      denied(await api(prefix+'/rpg-assets/'+owner.id+'/backups/new-'+suite+'.json',{method:'POST',session:attacker.session,body:state(999)}),'other object insert');
      const listed=await list(attacker,owner);if(listed.ok)assert.ok(!listed.data.some(x=>x.name===suite+'.json'));else denied(listed,'other object list');
      const signedOther=await signed(attacker,owner);
      if(signedOther.ok)assert.ok(!signedOther.data.signedURL && !signedOther.data.signedUrl,'foreign signed URL leaked');else denied(signedOther,'other signed URL');
      const intact=await download(owner,owner);ok(intact,'owner object remains accessible');assert.deepEqual(intact.data,state(originalObject));
    }
    denied(await read(null,a),'anonymous row read');
    denied(await download(null,a),'anonymous private object read');
    console.log('PASS: authentic local Supabase Auth and PostgREST for two isolated accounts, explicit state upsert/read and real RPG Life save-button handler, two-way table and private Storage RLS, own signed URL and cross-account signed URL denial.');
  } finally {
    for(const id of accounts) await api('/auth/v1/admin/users/'+id,{service:true,method:'DELETE'}).catch(()=>{});
  }
}

main().catch(e=>{ console.error(e.message); process.exitCode=1; });
