import test from 'node:test';
import assert from 'node:assert/strict';

test('worker handles settings, permissions, exact origins, and document-targeted playback',async()=>{
  const events={};
  const event=name=>({addListener(fn){events[name]=fn}});
  const id='test-bridge';
  const base='chrome-extension://'+id+'/';
  const origin='https://nas.example.com:5001';
  const second='https://nas.example.com:8443';
  const pattern='https://nas.example.com/*';
  const grants=new Set();
  const storage={};
  const executions=[];
  let scripts=[];
  let failRegistration=false;
  const register=async specs=>{
    if(failRegistration) throw new Error('registration rejected');
    scripts=structuredClone(specs);
  };
  globalThis.chrome={
    runtime:{id,getURL:path=>base+path,onInstalled:event('install'),onStartup:event('startup'),
      onMessage:event('message'),openOptionsPage:async()=>{}},
    action:{onClicked:event('action')},
    storage:{local:{get:async key=>({[key]:structuredClone(storage[key])}),
      set:async values=>Object.assign(storage,structuredClone(values))}},
    permissions:{contains:async ({origins})=>origins.every(v=>grants.has(v)),
      remove:async ({origins})=>{origins.forEach(v=>grants.delete(v));return true;},
      onRemoved:event('revoked'),onAdded:event('granted')},
    scripting:{getRegisteredContentScripts:async()=>scripts,
      registerContentScripts:register,updateContentScripts:register,
      unregisterContentScripts:async()=>{scripts=[]},
      executeScript:async options=>{executions.push(options);return [{result:'initialized'}]}}
  };
  try{
    await import('../extension/background.js');
    const options={id,url:base+'options.html'};
    const message=(data,sender=options)=>new Promise(resolve=>{
      if(events.message(data,sender,resolve)!==true) resolve(null);
    });
    assert.deepEqual((await message({type:'state'})).origins,[]);
    assert.equal((await message({type:'add',origin})).ok,false);
    grants.add(pattern);
    assert.equal(await message({type:'add',origin},{id,url:origin}),null);
    assert.equal((await message({type:'add',origin})).ok,true);
    assert.deepEqual(scripts[0].matches,[pattern]);
    const makeSender=(host=origin)=>({id,frameId:0,tab:{id:9},documentId:'doc-9',
      url:host+'/?'+new URLSearchParams({launchApp:'SYNO.SDS.VideoPlayer2.Application',
        launchParam:new URLSearchParams({path:'/media/Example.mkv'}).toString(),SynoToken:'test-token'})});
    for(const sender of [makeSender(second),makeSender('https://other.example.com:5001'),
      {...makeSender(),frameId:1},{...makeSender(),documentId:undefined}]){
      assert.equal((await message({type:'launch'},sender)).status,'skipped');
    }
    assert.equal(executions.length,0);
    assert.equal((await message({type:'launch'},makeSender())).status,'initialized');
    assert.deepEqual(executions[0].target,{tabId:9,documentIds:['doc-9']});
    assert.deepEqual(executions[0].args,[origin,'/media/Example.mkv']);
    assert.equal(executions[0].world,'MAIN');
    await message({type:'add',origin:second});
    await message({type:'remove',origin});
    assert.equal(grants.has(pattern),true);
    assert.equal((await message({type:'launch'},makeSender())).status,'skipped');
    grants.clear();events.revoked();
    assert.equal((await message({type:'state'})).origins[0].granted,false);
    assert.equal(scripts.length,0);
    assert.equal((await message({type:'launch'},makeSender(second))).status,'skipped');
    // A registration failure must roll back both the new setting and its grant.
    const other='https://other.example.com:5001';
    grants.add('https://other.example.com/*');failRegistration=true;
    assert.equal((await message({type:'add',origin:other})).ok,false);
    assert.equal(grants.has('https://other.example.com/*'),false);
    assert.deepEqual(storage.nasOrigins,[second]);
    failRegistration=false;
    await message({type:'remove',origin:second});
    assert.deepEqual((await message({type:'state'})).origins,[]);
  }finally{delete globalThis.chrome;}
});
