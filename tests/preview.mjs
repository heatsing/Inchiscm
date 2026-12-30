import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
const {JSDOM,VirtualConsole}=createRequire(import.meta.url)('jsdom');
const portable=readFileSync(new URL('../review/Inchiscm-V4-Preview.html',import.meta.url),'utf8');
test('The full offline bundle navigates, calculates and resolves old URLs',async t=>{
  const problems=[], vc=new VirtualConsole();
  vc.on('jsdomError',err=>problems.push('jsdom '+err));
  vc.on('error',err=>problems.push('page '+err));
  const {window:w}=new JSDOM(portable,{url:'file:///local-preview.html',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(win){
      win.scrollTo=()=>{};
      win.HTMLElement.prototype.scrollIntoView=function(){};
    }});
  t.after(()=>w.close());
  await once(w,'load');
  const $=s=>w.document.querySelector(s);
  const navigate=async path=>{
    const done=once(w,'hashchange');
    w.location.hash='#'+path;
    await done;
  };
  const fill=(s,v)=>{
    $(s).value=v;$(s).dispatchEvent(new w.Event('input',{bubbles:true}));
  };
  const urls=new Set(Object.keys(w.INCH_PREVIEW.pages).filter(path=>path!=='/404'));
  assert.equal(urls.size,2526);
  assert.equal($('#find, #finder, input[type=search]'),null);
  assert.equal(Object.keys(w.INCH_PREVIEW.redirects).length,4181);
  for(const path of urls) {
    const pg=w.INCH_PREVIEW.pages[path];
    assert.ok(pg,path);
    assert.ok(!pg[1].includes('href="/'),path);
    for(const [,link] of pg[1].matchAll(/href="#(\/[^"#]+)[^"]*"/g))assert.ok(urls.has(link),path+' -> '+link);
  }
  assert.equal(w.document.querySelectorAll('.home-links a').length,7);
  const exampleTable=$('.notes details[data-original]');
  assert.equal(exampleTable.open,true);
  exampleTable.querySelector('summary').click();assert.equal(exampleTable.open,false);
  exampleTable.querySelector('summary').click();assert.equal(exampleTable.open,true);
  $('.mobile').open=true;
  w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert.equal($('.mobile').open,false);
  $('.mobile').open=true;$('h1').click();
  assert.equal($('.mobile').open,false);
  for(const menu of ['.nav','.mobile nav']){
    for(const [label,input] of [['Length','#fromVal'],['Height','[name="feet"]'],['Screen','[name="diag"]'],['Dimensions','[name="side0"]'],['Fractions','[name="fraction"]'],['Area','.area-convert #fromVal']]){
      const hit=Array.from(w.document.querySelectorAll(menu+' a')).find(a=>a.textContent===label);
      if(menu!=='.nav')$('.mobile').open=true;
      const selected=once(w,'hashchange');hit.click();await selected;
      assert.ok($(input) && !$(input).closest('[hidden]'),label);
      assert.equal($('.nav .active').textContent,label);
      assert.equal($('.mobile').open,false);
    }
  }
  for(const path of ['/inches-to-cm','/cm-to-inches','/feet-to-cm','/ppi-calculator','/screen-aspect-ratio-calculator','/']){
    await navigate(path);
    const schema=JSON.parse($('script[type="application/ld+json"]').textContent)['@graph'][0];
    assert.equal(schema.url,'https://inchiscm.com'+path);
    assert.equal($('link[rel="canonical"]').href,schema.url);
    assert.equal($('meta[property="og:url"]').content,schema.url);
    assert.equal($('meta[property="og:title"]').content,w.document.title);
    assert.equal($('meta[name="description"]').content,schema.description);
    assert.equal($('meta[property="og:description"]').content,schema.description);
    assert.equal($('h1').textContent,schema.name);
    assert.ok($('.notes .rule'));
    if(path==='/feet-to-cm')assert.equal($('.tb-output strong').textContent,'173.736 cm');
    if(path==='/inches-to-cm')assert.equal($('#answer').textContent,'12.375 in = 31.4325 cm');
    if(path==='/cm-to-inches')assert.equal($('#fraction').textContent,'Nearest 1/16 in: 15 3/4″');
  }
  assert.equal($('#answer').textContent,'10 in = 25.4 cm');
  fill('#fromVal','12 1/2');assert.equal($('#toVal').value,'31.75');
  fill('#toVal','30.48');assert.equal($('#fromVal').value,'12');
  fill('#fromVal','3/0');assert.equal($('#toVal').value,'');assert.ok($('.copy').disabled);
  $('.reset').click(); $('.swap').click();
  assert.equal($('#answer').textContent,'25.4 cm = 10 in');
  $('.reset').click();$('#refbody [data-pick="24"] button').click();
  assert.equal($('#toVal').value,'60.96');
  assert.equal($('#chartLink').getAttribute('href'),'#/inch-to-cm-chart');
  const chart=once(w,'hashchange');$('#chartLink').click();await chart;
  assert.equal($('h1').textContent,'Inches to centimeters chart');
  const value=once(w,'hashchange');$('a[href="#/10-inches-in-cm"]').click();await value;
  fill('#fromVal','12');assert.equal($('#answer').textContent,'12 in = 30.48 cm');
  await navigate('/length-converter#from=mi&to=km&value=1');
  assert.equal($('h1').textContent,'Length converter');
  assert.equal($('#toVal').value,'1.609344');
  await navigate('/inches-to-cm-dimensions#size=22x14x9-in');
  assert.equal($('.tb-output strong').textContent,'55.88 × 35.56 × 22.86 cm');
  await navigate('/5-7-in-cm');
  assert.equal($('.tb-output strong').textContent,'170.18 cm');
  fill('[name=inches]','8');assert.equal($('.tb-output strong').textContent,'172.72 cm');
  fill('[name=inches]','12');assert.equal($('.tb-output strong').textContent,'—');
  $('.toolbox [data-reset]').click();
  assert.equal($('[name=inches]').value,'7');
  const height=once(w,'hashchange');$('a[href="#/height-converter#height=5ft7in"]').click();await height;
  assert.equal($('.tb-output strong').textContent,'170.18 cm');
  await navigate('/5.7-feet-in-cm');await once(w,'hashchange');
  assert.equal($('.tb-output strong').textContent,'173.736 cm');
  await navigate('/fraction-inch-to-mm-chart#frac-3-8');
  assert.equal($('tr.jumpto').getAttribute('id'),'frac-3-8');
  await navigate('/cm-to-inches');
  assert.equal(w.document.querySelectorAll('.picks a').length,25);
  const featured=once(w,'hashchange');$('.picks a[href="#/170-cm-in-inches"]').click();await featured;
  assert.equal($('#fromVal').value,'170');
  assert.equal($('#toVal').value,'66.929134');
  assert.equal($('#answer').textContent,'170 cm ≈ 66.929134 in');
  assert.equal(w.document.querySelectorAll('.nearby a').length,20);
  const nearby=once(w,'hashchange');$('.nearby a[href="#/171-cm-in-inches"]').click();await nearby;
  assert.equal($('#answer').textContent,'171 cm ≈ 67.322835 in');
  const reverse=once(w,'hashchange');$('a[href="#/inches-to-cm#result=171"]').click();await reverse;
  assert.equal($('#fromVal').value,'67.322835');
  assert.equal($('#toVal').value,'171');
  await navigate('/cm-to-inches#value=16.94&marks=1');
  assert.equal($('.live-ruler').open,true);
  assert.deepEqual(Array.from(w.document.querySelectorAll('.live-ruler tr td:last-child'),e=>e.textContent),['−1.13 mm','+0.46 mm','−0.33 mm','+0.07 mm']);
  await navigate('/0-25-inch-in-cm');await once(w,'hashchange');
  assert.equal(w.location.hash,'#/fraction-1-4-inch-to-cm');
  assert.equal($('.tb-output strong').textContent,'0.635 cm');
  fill('[name=fraction]','1/2');assert.equal($('.tb-output strong').textContent,'1.27 cm');
  $('[data-reset]').click();assert.equal($('.tb-output strong').textContent,'0.635 cm');
  for(const [path,expected] of [
    ['/dimensions/22x14x9-inches-to-cm','55.88 × 35.56 × 22.86 cm'],
    ['/55-inch-tv-dimensions','121.76 × 68.49 cm'],
    ['/27-inch-monitor-dimensions','59.77 × 33.62 cm'],
    ['/5-6-in-cm','167.64 cm'],['/5-9-in-cm','175.26 cm']
  ]){
    await navigate(path);
    assert.equal($('.tb-output strong').textContent,expected,path);
    assert.ok($('[data-copy]')&&$('[data-reset]')&&$('.tb-figure svg'),path);
  }
  const nearbyHeights='table[aria-label="Nearby heights"] a';
  const quickLinks=Array.from(w.document.querySelectorAll('.common-measurements a'),a=>a.getAttribute('href'));
  assert.ok(quickLinks.includes('#/5-6-in-cm') && quickLinks.includes('#/6-feet-in-cm'));
  const adjacent=Array.from(w.document.querySelectorAll(nearbyHeights),a=>a.getAttribute('href'));
  assert.deepEqual(adjacent,['#/5-7-in-cm','#/5-8-in-cm','#/5-10-in-cm','#/5-11-in-cm']);
  assert.ok(adjacent.every(href=>!quickLinks.includes(href)));
  const related=once(w,'hashchange');$(nearbyHeights+'[href="#/5-8-in-cm"]').click();await related;
  assert.equal($('.tb-output strong').textContent,'172.72 cm');
  await navigate('/definitely-not-a-real-path');
  assert.equal($('h1').textContent,'Page not found');
  assert.deepEqual(problems,[]);
});
