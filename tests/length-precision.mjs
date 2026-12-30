import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM } from 'jsdom';

async function openLength(t, hash='', path='length-converter') {
  const {window:w}=new JSDOM(readFileSync('out/'+path+'.html','utf8'), {
    url:'https://inchiscm.com/'+path+hash,runScripts:'outside-only'
  });
  t.after(()=>w.close());
  w.eval(readFileSync('static/app.js','utf8'));
  await once(w,'load');
  const $=s=>w.document.querySelector(s);
  const set=(selector,value)=>{
    const element=$(selector);
    element.value=value;
    element.dispatchEvent(new w.Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}));
  };
  return {w,$,set};
}

test('Reverse length edits survive destination changes at full precision', async t=>{
  const {$,set}=await openLength(t);
  set('#fromUnit','m');set('#toUnit','in');
  set('#toVal','1/16');
  assert.equal($('#fromVal').value,'0.0015875');
  set('#toUnit','mm');
  assert.equal($('#toVal').value,'1.5875');
  set('#toUnit','in');
  assert.equal($('#toVal').value,'0.0625');

  // This conversion cannot be recovered from any finite decimal display.
  set('#toVal','1/3');
  for(const unit of ['mi','cm','ft','mm','in'])set('#toUnit',unit);
  assert.equal($('#toVal').value,'0.333333');
  set('#toUnit','mm');
  assert.equal($('#toVal').value,'8.466667');
  set('#fromUnit','km');
  assert.equal($('#toVal').value,'8466.666667');
  set('#fromVal','1/2');
  assert.equal($('#toVal').value,'500000');
});

test('Length swaps keep mixed fractions, tiny values and URL presets', async t=>{
  const {w,$,set}=await openLength(t,'#from=m&to=in&result=1%2F3');
  set('#toUnit','mm');
  for(let i=0;i<8;i++)$('.swap').click();
  set('#toUnit','in');
  assert.equal($('#toVal').value,'0.333333');
  set('#toVal','2 1/7');
  $('.swap').click();
  assert.equal($('#fromVal').value,'2 1/7');
  $('.swap').click();
  assert.equal($('#toVal').value,'2 1/7');
  set('#toVal','0.000000000000123456789');
  set('#toUnit','mi');set('#toUnit','in');
  assert.equal(Number($('#toVal').value),1.23456789e-13);
  set('#toVal','1/0');
  set('#toUnit','mm');
  assert.equal($('#fromVal').value,'');
  assert.ok($('.copy').disabled);
  $('.reset').click();
  assert.equal($('#answer').textContent,'2.5 cm ≈ 0.984252 in');
  const changed=once(w,'hashchange');
  w.location.hash='#from=ft&to=in&value=2';
  await changed;
  assert.equal($('#toVal').value,'24');
  set('#toUnit','mm');
  assert.equal($('#toVal').value,'609.6');
});

test('A valid reverse length can produce a source above the direct input limit',async t=>{
  const {$,set}=await openLength(t,'#from=mm&to=km');
  set('#toVal','10000000');
  set('#toUnit','m');
  assert.equal($('#toVal').value,'10000000000');
  set('#fromVal','10000000000000');
  assert.ok($('.copy').disabled);
  set('#toVal','0');
  set('#toUnit','in');
  assert.equal($('#toVal').value,'0');
});
