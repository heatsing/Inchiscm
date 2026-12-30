import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('Only core files install, and visited tools work offline without caching query strings',async()=>{
  const origin='https://example.test', handlers={},items=new Map();
  const cache={
    addAll:async files=>files.forEach(path=>items.set(path,new Response(path))),
    match:async path=>items.get(path)?.clone(),
    put:async(path,body)=>items.set(path,body)
  };
  let online=true;
  const context={self:{location:{origin},addEventListener:(name,fn)=>{handlers[name]=fn}},
    caches:{open:async()=>cache},URL,Response,fetch:async req=>{
      if(!online)throw new TypeError('Offline');
      const reply=new Response(new URL(req.url).pathname);
      Object.defineProperty(reply,'type',{value:'basic'});
      return reply;
    }};
  runInNewContext(readFileSync(new URL('../out/sw.js',import.meta.url),'utf8'),context);
  let install;
  handlers.install({waitUntil(p){install=p}});await install;
  assert.equal(items.size,7);
  assert.ok(!items.has('/cm-to-inches'));
  async function hit(path){
    let result,storage;
    handlers.fetch({request:new Request(origin+path),respondWith(p){result=p},waitUntil(p){storage=p}});
    await storage;return result;
  }
  await hit('/height-converter?x=1');assert.ok(!items.has('/height-converter'));
  assert.equal(await hit('/170-cm-in-inches'),undefined);
  assert.equal(await (await hit('/cm-to-inches')).text(),'/cm-to-inches');
  online=false;
  assert.equal(await (await hit('/cm-to-inches')).text(),'/cm-to-inches');
  assert.equal(await (await hit('/')).text(),'/');
  assert.equal((await hit('/height-converter')).type,'error');
});
