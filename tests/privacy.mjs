import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import worker from '../cloudflare/worker.mjs';

const file=name=>readFileSync(new URL('../out/'+name,import.meta.url),'utf8');

test('Footer and policy link to current AdSense disclosures without serving ads',()=>{
  const page=file('privacy-policy.html');
  for(const path of ['about-us','terms-of-service','privacy-policy','site-map']){
    const html=file(path+'.html');
    assert.ok(html.includes('©2026 inchiscm.com'));
    assert.doesNotMatch(html,/adsbygoogle|pagead2\.googlesyndication\.com|ca-pub-/i);
  }
  if(!page.includes('G-M2SG4928RK'))return;
  for(const part of ['web beacons','myadcenter.google.com','optout.aboutads.info','partner-sites','Google AdSense','Global Privacy Control']){
    assert.ok(page.includes(part),part);
  }
});

test('Worker omits optional Google tags on EEA, UK, Swiss and GPC visits in both formats',async t=>{
  const saved=globalThis.HTMLRewriter;
  t.after(()=>{if(saved)globalThis.HTMLRewriter=saved;else delete globalThis.HTMLRewriter});
  globalThis.HTMLRewriter=class {
    rules=[];
    on(selector,handler){this.rules.push([selector,handler]);return this}
    async transform(response){
      const dom=new JSDOM(await response.text()),doc=dom.window.document;
      for(const [selector,handler] of this.rules){
        for(const elem of doc.querySelectorAll(selector))handler.element(elem);
      }
      const result=new Response(dom.serialize(),{headers:response.headers});
      dom.window.close();
      return result;
    }
  };
  for(const path of ['index.html','amp.html']){
    const html=file(path);
    const env={ASSETS:{fetch:async r=>new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8',ETag:'initial'}})}};
    for(const [country,gpc] of [['US',false],['FR',false],['GB',false],['CH',false],['IS',false],['US',true]]){
      const req=new Request('https://inchiscm.com/'+(path==='amp.html'?'amp':''),{headers:gpc?{'Sec-GPC':'1'}:{}});
      req.cf={country};
      const res=await worker.fetch(req,env),data=await res.text();
      if(country==='US'&&!gpc)assert.equal(data,html);
      else{
        assert.doesNotMatch(data,/amp-analytics|G-M2SG4928RK|googletagmanager\.com|\/assets\/analytics\.js/);
        assert.match(data,/id="fromVal"/);
        assert.equal(res.headers.get('ETag'),null);
        assert.match(res.headers.get('Cache-Control'),/no-store/);
      }
    }
  }
});
