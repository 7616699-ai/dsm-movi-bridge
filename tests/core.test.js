import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeNasOrigin, hostPattern, validFilePath, parsePlayerLaunch,
        buildStreamUrl, sanitizeOrigins, PLAYER_APP} from '../extension/core.js';

const origin='https://nas.example.com:5001';
const path='/media/Тест & é #1.mkv';
function makeLaunch(o=origin,p=path) {
  const u=new URL(o+'/');
  u.searchParams.set('launchApp',PLAYER_APP);
  u.searchParams.set('launchParam',new URLSearchParams({path:p}).toString());
  u.searchParams.set('SynoToken','test-only-unused-token');
  return u;
}
test('normalizes HTTPS hosts, ports, default ports and localhost/IP',()=>{
  assert.equal(normalizeNasOrigin(' HTTPS://NAS.Example.COM:5001/ '),origin);
  assert.equal(normalizeNasOrigin('https://nas.example.com:443/'),'https://nas.example.com');
  assert.equal(normalizeNasOrigin('https://192.0.2.10:5001/'),'https://192.0.2.10:5001');
  assert.equal(normalizeNasOrigin('https://localhost:5001'),'https://localhost:5001');
  assert.equal(hostPattern(origin),'https://nas.example.com/*');
});
test('rejects HTTP, non-HTTPS, wildcards, login data and non-origin URLs',()=>{
  for(const x of ['http://nas.example.com','file:///tmp/file','javascript:alert(1)','https://*.example.com',
    'https://user:pass@nas.example.com','https://nas.example.com/file','https://nas.example.com/?x',
    'https://nas.example.com/#hash','https:example.com','https://example.com/?','https://example.com/#',
    'https://na s.example.com','https://','',null,'https://example.com/a/..']) {
    assert.throws(()=>normalizeNasOrigin(x),String(x));
  }
});
test('round-trips selected unicode path and never forwards DSM token',()=>{
  const launch=parsePlayerLaunch(makeLaunch().href);
  assert.deepEqual(launch,{origin,path});
  const stream=new URL(buildStreamUrl(launch.origin,launch.path));
  assert.equal(stream.origin,origin);
  assert.equal(stream.pathname,'/webapi/entry.cgi');
  assert.equal(stream.searchParams.get('api'),'SYNO.FileStation.Download');
  assert.equal(stream.searchParams.get('version'),'2');
  assert.equal(stream.searchParams.get('method'),'download');
  assert.equal(stream.searchParams.get('mode'),'"open"');
  assert.deepEqual(JSON.parse(stream.searchParams.get('path')),[path]);
  assert.equal(stream.searchParams.has('SynoToken'),false);
  assert.equal(stream.href.includes('test-only-unused-token'),false);
});
test('rejects malformed or ambiguous player launch',()=>{
  const wrong=makeLaunch();wrong.searchParams.set('launchApp','SYNO.SDS.FileStation');
  const duplicate=makeLaunch();duplicate.searchParams.append('launchApp',PLAYER_APP);
  const missing=makeLaunch();missing.searchParams.delete('launchParam');
  const dupPath=makeLaunch();dupPath.searchParams.set('launchParam','path=%2Fa.mkv&path=%2Fb.mkv');
  const dupParam=makeLaunch();dupParam.searchParams.append('launchParam','path=%2Fb.mkv');
  for(const u of [wrong,duplicate,missing,dupPath,dupParam, makeLaunch('http://nas.example.com'),
    makeLaunch(origin,'../video.mkv'),makeLaunch(origin,'/media/../video.mkv'),
    makeLaunch(origin,'/media/./video.mkv'),makeLaunch(origin,'/media/'),
    makeLaunch(origin,'/media/a\x00.mkv')]) assert.equal(parsePlayerLaunch(u.href),null,u.href);
});
test('normalizes, deduplicates and bounds stored origins',()=>{
  assert.deepEqual(sanitizeOrigins([origin+'/',origin,42,'http://nas.example.com','https://nas2.example.com']),
    ['https://nas.example.com:5001','https://nas2.example.com'].sort());
  assert.equal(sanitizeOrigins(Array.from({length:50},(_,i)=>'https://n'+i+'.example.com')).length,32);
  assert.equal(validFilePath('/media/a.mkv'),true);
  assert.equal(validFilePath('/'),false);
});
