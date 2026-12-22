import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {startMovi} from '../extension/player.js';
import {PLAYER_APP,buildStreamUrl} from '../extension/core.js';

const origin='https://nas.example.com:5001', path='/media/Film & #1.mkv';
function launch(o=origin,p=path) {
  const u=new URL(o+'/');
  u.searchParams.set('launchApp',PLAYER_APP);
  u.searchParams.set('launchParam',new URLSearchParams({path:p}).toString());
  return u.href;
}
async function run(opts={}) {
  let player=null, count=0, warnings=0;
  const window={isSecureContext:!opts.insecure};
  window.top=opts.frame?{}:window;
  const document={
    body:{appendChild(p){player=p;count++}},
    getElementById:()=>opts.duplicate?{}:null,
    querySelector:()=>opts.existing?{}:null,
    createElement:()=>({attrs:{},style:{},setAttribute(k,v){this.attrs[k]=v},remove(){player=null;count--}})
  };
  const context=vm.createContext({URL,URLSearchParams,window,document,
    location:{href:opts.href||launch()},customElements:{get:()=>opts.missing?undefined:function Movi(){}},
    console:{info(){},warn(){warnings++}}});
  const fn=new vm.Script('('+startMovi.toString()+')',{
    importModuleDynamically:async()=>{throw new Error('Missing dependency')}
  }).runInContext(context);
  const status=await fn(opts.expectedOrigin||origin,opts.expectedPath||path);
  return {status,player,count,warnings};
}
test('MAIN-world function attaches player with exact URL and controls',async()=>{
  const a=await run();
  assert.equal(a.status,'initialized');
  assert.equal(a.count,1);
  assert.equal(a.player.src,buildStreamUrl(origin,path));
  assert.equal(a.player.attrs.controls,'');
  assert.equal(a.player.attrs.autoplay,'');
  assert.equal(a.player.attrs.wasmurl,'chrome-extension://ckleeigcopjnpehkjokijokjegknfgej/dist/movi.wasm');
});
test('MAIN-world function fails closed on untrusted origin or changed path',async()=>{
  for(const opts of [{href:launch('https://other.example.com')},
    {href:launch('https://nas.example.com:8443')},{expectedPath:'/media/other.mkv'},
    {insecure:true},{frame:true}]) {
    const a=await run(opts);assert.equal(a.status,'skipped');assert.equal(a.count,0);
  }
});
test('duplicate launch and missing Movi preserve the original DSM page',async()=>{
  for(const opts of [{duplicate:true},{existing:true}]) {
    const a=await run(opts);assert.equal(a.status,'already-running');assert.equal(a.count,0);
  }
  const b=await run({missing:true});
  assert.equal(b.status,'unavailable');assert.equal(b.count,0);assert.equal(b.warnings,1);
});
