import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM, VirtualConsole } from 'jsdom';

test('Definitions and examples follow all 56 directions without making new pages',async t=>{
  const errors=[],vc=new VirtualConsole();
  vc.on('jsdomError',e=>errors.push(String(e)));
  const file=readFileSync(new URL('../review/Inchiscm-V4-Preview.html',import.meta.url),'utf8');
  const {window:w}=new JSDOM(file,{url:'file:///unit-preview.html',runScripts:'dangerously',
    virtualConsole:vc,beforeParse(win){win.scrollTo=()=>{};win.HTMLElement.prototype.scrollIntoView=function(){}}});
  t.after(()=>w.close());
  await once(w,'load');
  const $=s=>w.document.querySelector(s),all=s=>Array.from(w.document.querySelectorAll(s));
  const go=async href=>{const done=once(w,'hashchange');w.location.hash=href;await done;};
  const common=all('.common-measurements a');
  assert.equal(common.length,15);
  assert.equal(new Set(common.map(a=>a.getAttribute('href'))).size,15);
  for(const a of common){
    await go(a.getAttribute('href'));
    assert.equal($('main h1').textContent.trim(),a.textContent.trim());
    assert.ok($('.single-calc input'));
  }
  await go('#/length-converter#from=in&to=km&value=15');
  assert.equal($('#answer').textContent,'15 in = 0.000381 km');
  assert.equal($('#ref-heading').textContent,'Inch to Kilometer Conversion Table');
  assert.equal($('#ref-forward').textContent,'1 in = 0.0000254 km');
  assert.equal($('#alt-example .rule').textContent,'15 in = 15 × 0.0000254 = 0.000381 km');
  assert.equal($('#ref-reverse').textContent,'1 km ≈ 39370.0787401575 in');
  assert.equal($('#unit-2 h2').textContent,'Kilometer');
  assert.match($('#unit-1 p').textContent,/0.0000254 km/);
  const factors={in:25.4,cm:10,mm:1,ft:304.8,m:1000,yd:914.4,km:1e6,mi:1609344};
  for(const a of Object.keys(factors)) for(const b of Object.keys(factors)){
    if(a===b)continue;
    $('#fromUnit').value=a;$('#toUnit').value=b;$('#fromUnit').dispatchEvent(new w.Event('change'));
    assert.equal($('#refbody').dataset.pair,a+'-'+b);
    assert.equal(all('#refbody tr').length,12);
    for(const tr of all('#refbody tr')){
      const val=tr.querySelector('td').textContent.replace('≈ ','').split(' ');
      assert.equal(val[1],b);
      assert.ok(Math.abs(Number(val[0])-Number(tr.dataset.pick)*factors[a]/factors[b])<1e-7);
    }
    const links=all('.conversion-index a').map(n=>n.getAttribute('href'));
    assert.equal(new Set(links).size,124);
    assert.equal(links.length,129);
    assert.equal(all('[data-others] a').length,91);
    for(const href of links)assert.ok(w.INCH_PREVIEW.pages[href.slice(1).split('#')[0]],href);
  }
  $('.reset').click();assert.equal($('#unit-1 h2').textContent,'Yard');
  assert.ok($('#alt-example').hidden);assert.ok(!$('.explain [data-original]').hidden);
  await go('#/170-cm-in-inches');
  assert.equal($('.conversion-sample tr.current td').textContent,'≈ 66.9291338583 in');
  await go($('.unit-jump a').getAttribute('href'));
  assert.equal($('.unit-profile.jumpto h2').textContent,'Centimeter');
  assert.deepEqual(errors,[]);
});
