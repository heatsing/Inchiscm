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
  const read=path=>readFileSync(new URL('../out'+path,import.meta.url));
  const manifest=JSON.parse(read('/manifest.webmanifest'));
  assert.equal(manifest.id,'/');
  assert.equal(manifest.start_url,'/');
  assert.equal(manifest.scope,'/');
  assert.equal(manifest.display,'standalone');
  const png=manifest.icons.filter(icon=>icon.type==='image/png');
  const production=/^Allow: \/$/m.test(read('/robots.txt').toString());
  assert.deepEqual(png.map(icon=>icon.sizes).sort(),production?['192x192','512x512']:[]);
  for(const icon of png){
    const data=read(icon.src);
    assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(data.readUInt32BE(16)+'x'+data.readUInt32BE(20),icon.sizes);
  }
  assert.equal(items.size,6+manifest.icons.length);
  assert.ok(!items.has('/cm-to-inches'));
  async function hit(path){
    let result,storage;
    handlers.fetch({request:new Request(origin+path),respondWith(p){result=p},waitUntil(p){storage=p}});
    await storage;return result;
  }
  await hit('/height-converter?x=1');assert.ok(!items.has('/height-converter'));
  assert.equal(await hit('/privacy-policy'),undefined);
  const examples=['/171-cm-in-inches','/height-tools','/5-6-in-cm','/dimensions/22x14x9-inches-to-cm','/27-inch-monitor-dimensions','/fraction-1-4-inch-to-cm'];
  for(const u of examples)await hit(u);
  await hit('/170-cm-in-inches');
  assert.equal(await (await hit('/cm-to-inches')).text(),'/cm-to-inches');
  online=false;
  for(const u of examples)assert.equal(await (await hit(u)).text(),u);
  assert.equal(await (await hit('/170-cm-in-inches')).text(),'/170-cm-in-inches');
  for(const path of ['/manifest.webmanifest',...manifest.icons.map(icon=>icon.src)]){
    assert.ok(read(path).length);
    assert.equal(await (await hit(path)).text(),path);
  }
  assert.equal(await (await hit('/cm-to-inches')).text(),'/cm-to-inches');
  assert.equal(await (await hit('/')).text(),'/');
  assert.equal((await hit('/height-converter')).type,'error');
});
