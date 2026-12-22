import test from 'node:test';
import assert from 'node:assert/strict';
import {syncRegistration,SCRIPT_ID} from '../extension/registration.js';

function apiMock() {
  const granted=new Set();
  let scripts=[];
  let calls=[];
  return {granted,calls,get scripts(){return scripts},api:{
    permissions:{contains:async({origins})=>origins.every(o=>granted.has(o))},
    scripting:{
      getRegisteredContentScripts:async()=>scripts,
      registerContentScripts:async specs=>{calls.push('register');scripts=structuredClone(specs)},
      updateContentScripts:async specs=>{calls.push('update');scripts=structuredClone(specs)},
      unregisterContentScripts:async()=>{calls.push('unregister');scripts=[]}
    }
  }};
}

test('no permission or empty config creates no launcher',async()=>{
  const m=apiMock();
  assert.deepEqual(await syncRegistration(m.api,['https://nas.example.com:5001']),[]);
  assert.equal(m.scripts.length,0);
  assert.deepEqual(m.calls,[]);
});
test('deduplicates hostname grants while preserving exact configured origins',async()=>{
  const m=apiMock();
  m.granted.add('https://nas.example.com/*');
  const a=['https://nas.example.com:5001','https://nas.example.com:8443','https://other.example.com'];
  assert.deepEqual(await syncRegistration(m.api,a),a.slice(0,2));
  assert.deepEqual(m.scripts[0].matches,['https://nas.example.com/*']);
  assert.equal(m.scripts[0].id,SCRIPT_ID);
  assert.equal(m.scripts[0].world,'ISOLATED');
  assert.equal(m.scripts[0].allFrames,false);
  m.granted.add('https://other.example.com/*');
  await syncRegistration(m.api,a);
  assert.deepEqual(m.scripts[0].matches,['https://nas.example.com/*','https://other.example.com/*']);
  assert.deepEqual(m.calls,['register','update']);
});
test('revocation and removal unregister the launcher',async()=>{
  const m=apiMock();
  m.granted.add('https://nas.example.com/*');
  await syncRegistration(m.api,['https://nas.example.com:5001']);
  m.granted.clear();
  await syncRegistration(m.api,['https://nas.example.com:5001']);
  assert.equal(m.scripts.length,0);
  assert.deepEqual(m.calls,['register','unregister']);
});
