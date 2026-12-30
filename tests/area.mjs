import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM } from 'jsdom';

const load = name => readFileSync('out/'+name, 'utf8');
async function openArea(t, path='area-converter', hash='') {
  const {window:w} = new JSDOM(load(path+'.html'), {
    url:'https://inchiscm.com/'+path+hash, runScripts:'outside-only'
  });
  t.after(()=>w.close());
  const $=s=>w.document.querySelector(s);
  const before=$('#answer').textContent;
  w.eval(load('assets/area.js'));
  w.eval(load('assets/app.js'));
  await once(w,'load');
  if(!hash)assert.equal($('#answer').textContent,before);
  function set(id,value){
    const el=$('#'+id);
    el.value=value;
    el.dispatchEvent(new w.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
  }
  return {w,$,set};
}

test('Area tool handles fractional inputs, reverse edits, swaps and reset without rounding drift',async t=>{
  const {$,set}=await openArea(t);
  assert.equal($('#answer').textContent,'100 ft² = 9.290304 m²');
  assert.equal($('[data-side-from]').textContent,'10 ft');
  assert.equal($('[data-side-to]').textContent,'3.048 m');
  set('fromVal','1 1/2');
  assert.equal($('#toVal').value,'0.13935456');
  set('toVal','1.12345678901234');
  for(let i=0;i<4;i++)$('.swap').click();
  assert.equal($('#toVal').value,'1.12345678901234');
  set('toVal','1/0');
  assert.equal($('#fromVal').value,'');
  assert.ok($('.area-figure').hidden && $('.copy').disabled);
  set('toVal','0');
  assert.equal($('#fromVal').value,'0');
  assert.equal($('.copy').disabled,false);
  $('.reset').click();
  assert.equal($('#answer').textContent,'100 ft² = 9.290304 m²');
});

test('Area accepts grouped US values in both fields and preserves them across swaps',async t=>{
  const {$,set}=await openArea(t,'square-feet-to-acres','#value=43%2C560');
  assert.equal($('#fromVal').value,'43,560');
  assert.equal($('#answer').textContent,'43560 ft² = 1 ac');
  $('.swap').click();
  assert.equal($('#toVal').value,'43,560');
  set('toVal','21,780');
  assert.equal($('#fromVal').value,'0.5');
  $('.swap').click();
  assert.equal($('#fromVal').value,'21,780');
  set('fromVal','1,000');
  assert.equal($('[data-value="1000"]').getAttribute('aria-pressed'),'true');
  set('fromUnit','m2');set('toUnit','ha');
  for(const [input,value] of [
    ['1,234.56','0.123456'],['1,000,000','100'],['1,000 1/2','0.10005'],
    ['1,000.5e-1','0.010005'],['1/2','0.00005'],['1e4','1']
  ]){
    set('fromVal',input);
    assert.equal($('#fromVal').value,input);
    assert.equal($('#toVal').value,value,input);
    assert.ok(!$('.copy').disabled);
  }
  $('.reset').click();
  assert.equal($('#fromVal').value,'1');
  assert.equal($('#fromUnit').value,'ft2');
  assert.equal($('#toUnit').value,'ac');
});

test('Area rejects malformed grouping and clears stale results until corrected',async t=>{
  const {$,set}=await openArea(t);
  for(const input of ['4,3,560','1,00','1000,000','00,001','1,2345','1,234,',',500','1,,000','1.2,345','1e2,000']){
    set('toVal',input);
    assert.equal($('#toVal').getAttribute('aria-invalid'),'true',input);
    assert.equal($('#fromVal').value,'');
    assert.ok($('.copy').disabled && $('.area-figure').hidden);
  }
  set('toVal','9,290.304');
  assert.equal($('#fromVal').value,'100000');
  assert.equal($('#toVal').getAttribute('aria-invalid'),'false');
  assert.ok(!$('.copy').disabled && !$('.area-figure').hidden);
});

test('Area conversions use squared factors, land units and minute areas',async t=>{
  const {$,set}=await openArea(t,'1-acre-to-square-feet');
  assert.equal($('#answer').textContent,'1 ac = 43560 ft²');
  for(const [src,dst,result] of [
    ['ha','m2','10000'],['mi2','ac','640'],['ft2','in2','144'],['in2','cm2','6.4516'],
    ['usac','usft2','43560'],['nmi2','m2','3429904'],['barn','km2','1e-34'],['km2','barn','1e+34']
  ]){
    set('fromUnit',src);set('toUnit',dst);
    assert.equal($('#toVal').value,result,src+' to '+dst);
  }
  $('.reset').click();
  $('[data-value="1/2"]').click();
  assert.equal($('#answer').textContent,'0.5 ac = 21780 ft²');
});

test('Area example links prefill values and all 756 directory links open matching tools',async t=>{
  const {$,set}=await openArea(t,'square-feet-to-hectares','#value=500');
  assert.equal($('#fromVal').value,'500');
  assert.equal($('#toVal').value,'0.004645152');
  const units=Array.from($('#fromUnit').options);
  assert.equal(units.length,28);
  for(const a of units){
    set('fromUnit',a.value);
    const links=Array.from($('[data-area-others]').querySelectorAll('a'),x=>x.pathname);
    assert.equal(links.length,27);
    for(const b of units){
      if(a===b)continue;
      const path='/'+a.dataset.slug+'-to-'+b.dataset.slug;
      assert.ok(links.includes(path) && existsSync('out'+path+'.html'),path);
    }
  }
});
