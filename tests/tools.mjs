// Offline DOM tests. Run with Node 22+ and jsdom installed.
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { JSDOM }=createRequire(import.meta.url)('jsdom');
const root=fileURLToPath(new URL('../',import.meta.url));
const tools=readFileSync(root+'static/tools.js','utf8');
const app=readFileSync(root+'static/app.js','utf8');
function mount(t, kind, path, state='', portable=false) {
  const markup=execFileSync(process.env.PYTHON || 'python3',['-c',
    'import sys,tools;print(tools.tool_markup(sys.argv[1],sys.argv[2]))',kind,path],
    {cwd:root,encoding:'utf8'});
  const url=portable?'file:///preview.html#'+path+state:'https://example.test'+path+state;
  const {window}=new JSDOM('<!doctype html><main>'+markup+'</main>',{url,runScripts:'outside-only'});
  t.after(()=>window.close());
  const $=s=>window.document.querySelector(s);
  const type=(name,value)=>{
    const el=name.startsWith('.')?$(name):$('[name="'+name+'"]');
    el.value=value;
    el.dispatchEvent(new window.Event('input',{bubbles:true}));
  };
  window.eval(app);
  window.eval(tools);
  window.initExtraTools(window.document);
  window.initExtraTools($('main'));
  return {$,type,window,result:()=>$('.tb-output strong').textContent,details:()=>$('.tb-equation').textContent,mode:m=>$('[data-mode="'+m+'"]').click()};
}

test('Height handles decimal feet separately from foot-inch notation', t=>{
  assert.equal(mount(t,'height','/feet-to-cm','#ft-5-7').result(),'173.736 cm');
  assert.equal(mount(t,'height','/feet-to-cm','#ft-5').result(),'152.4 cm');
  assert.equal(mount(t,'height','/height-converter','#height=5ft7in').result(),'170.18 cm');
  assert.equal(mount(t,'height','/height-converter','#m=1.7018').result(),'5 ft 7 in');
  const h=mount(t,'height','/cm-to-feet-and-inches','#cm=182.88',true);
  assert.equal(h.result(),'6 ft 0 in');
  h.mode('ft');
  h.type('inches','1 1/2');
  assert.equal(h.result(),'186.69 cm');
  h.type('inches','12');
  assert.equal(h.result(),'—');
  assert.ok(h.$('[data-copy]').disabled);
  h.$('[data-reset]').click();
  assert.equal(h.result(),'5 ft 8 in');
});
test('Height mode changes preserve the entered value until an edit replaces it', t=>{
  const h=mount(t,'height','/height-converter');
  h.mode('cm');
  for(const cm of ['170','170.123456']){
    h.type('cm',cm);
    assert.match(h.$('.tb-hint').textContent,/centimeters/);
    for(let i=0;i<3;i++){
      h.mode('ft');
      assert.equal(h.result(),cm+' cm');
      h.mode('cm');
      assert.equal(h.$('[name=cm]').value,cm);
    }
  }
  h.mode('ft');
  h.type('inches','7');
  assert.equal(h.result(),'170.18 cm');
  h.mode('cm');
  assert.equal(h.$('[name=cm]').value,'170.18');
});
test('Invalid height stays visible and focused until corrected in either mode',t=>{
  const h=mount(t,'height','/height-converter');
  for (const [field,value,next,valid] of [
    ['feet','-1','cm','6'],['inches','12','cm','0'],['cm','','ft','170.123456']
  ]){
    const input=h.$('[name='+field+']');
    h.type(field,value);
    h.mode(next);
    assert.equal(input.closest('[data-modes]').hidden,false);
    assert.equal(h.window.document.activeElement,input);
    assert.equal(input.getAttribute('aria-invalid'),'true');
    assert.equal(h.result(),'—');
    assert.ok(h.$('[data-copy]').disabled);
    h.type(field,valid);
    assert.equal(h.$('[aria-invalid=true]'),null);
    if(field==='feet')continue;
    h.mode(next);
    assert.equal(h.$('[data-mode][aria-pressed=true]').dataset.mode,next);
    if(field==='inches')assert.equal(h.$('[name=cm]').value,'182.88');
  }
  assert.equal(h.result(),'170.123456 cm');
});
test('Switching units does not rewrite decimal feet as separate feet and inches', t=>{
  const h=mount(t,'height','/feet-to-cm','#ft-5-7');
  for(let i=0;i<3;i++){
    h.mode('cm');
    assert.equal(h.$('[name=cm]').value,'173.736');
    h.mode('ft');
    assert.equal(h.$('[name=feet]').value,'5.7');
    assert.equal(h.$('[name=inches]').value,'0');
  }
});
test('Dimensions preserve order and mixed unit input cannot return a stale answer', t=>{
  const d=mount(t,'dimensions','/inches-to-cm-dimensions','#size=22x14x9-in',true);
  assert.equal(d.result(),'55.88 × 35.56 × 22.86 cm');
  assert.match(d.details(),/45\.4249 L/);
  d.type('pasted','8 in x 10 cm');
  assert.equal(d.result(),'—');
  d.type('pasted','8 in × 10 inches');
  assert.equal(d.result(),'20.32 × 25.4 cm');
  assert.match(d.details(),/4:5/);
  d.type('direction','cm');
  assert.equal(d.result(),'8 × 10 in');
  d.mode('3');
  assert.equal(d.result(),'8 × 10 × 9 in');
  d.type('side2','0');
  assert.equal(d.result(),'—');
  assert.equal(mount(t,'dimensions','/cm-to-inches-dimensions','#size=55x35x25-cm').result(),'21.65354 × 13.77953 × 9.84252 in');
  assert.equal(mount(t,'dimensions','/inches-to-cm-dimensions','#2d').result(),'20.32 × 25.4 cm');
});
test('Dimension modes retain pasted sides, direction, and the hidden third side',t=>{
  const d=mount(t,'dimensions','/inches-to-cm-dimensions');
  const text='18 3/4 × 12 1/2 × 9';
  d.type('pasted',text);
  d.mode('2');
  assert.equal(d.result(),'47.625 × 31.75 cm');
  assert.equal(d.$('[name=pasted]').value,'');
  d.mode('3');
  assert.equal(d.result(),'47.625 × 31.75 × 22.86 cm');
  assert.equal(d.$('[name=pasted]').value,text);
  d.type('side2','2 1/3');
  d.mode('2');
  d.type('direction','cm');
  d.type('side0','50.8');
  d.mode('3');
  assert.equal(d.result(),'20 × 12.5 × 2.33333 in');
  d.type('direction','in');
  assert.equal(d.$('[name=side2]').value,'2 1/3');
  d.$('[data-reset]').click();
  assert.equal(d.result(),'55.88 × 35.56 × 22.86 cm');
});
test('Flat presets expand without replacing the entered first two sides',t=>{
  const d=mount(t,'dimensions','/cm-to-inches-dimensions','#size=50.8x25.4-cm');
  d.type('direction','in');
  d.mode('3');
  assert.equal(d.result(),'50.8 × 25.4 × 22.86 cm');
  d.mode('2');
  d.type('direction','cm');
  assert.equal(d.result(),'20 × 10 in');
  d.type('pasted','4 x 5 in');
  d.mode('3');
  assert.equal(d.result(),'—');
  assert.equal(d.$('[name=pasted]').value,'4 x 5 in');
  d.type('direction','in');
  d.mode('3');
  assert.equal(d.result(),'10.16 × 12.7 × 22.86 cm');
});
test('Changing direction applies a pending full-size paste once, in either unit', t=>{
  const d=mount(t,'dimensions','/inches-to-cm-dimensions');
  function select(unit){
    d.type('direction',unit);
    d.$('[name=direction]').dispatchEvent(new d.window.Event('change',{bubbles:true}));
  }
  for(const [text,unit,sides,expected] of [
    ['20 cm × 30 cm','cm',[20,30],'7.87402 × 11.81102 in'],
    ['8 x 10 x 4 inches','in',[8,10,4],'20.32 × 25.4 × 10.16 cm']
  ]){
    d.type('pasted',text);
    assert.equal(d.result(),'—');
    select(unit);
    assert.equal(d.result(),expected);
    assert.equal(d.$('[name=pasted]').value,text);
    assert.ok(d.$('.tb-hint').textContent.endsWith(' '+unit+'.'));
    assert.equal(d.$('[data-mode][aria-pressed=true]').dataset.mode,String(sides.length));
    sides.forEach((value,i)=>assert.equal(Number(d.$('[name=side'+i+']').value),value));
    assert.ok(!d.$('[data-copy]').disabled);
  }
  d.type('pasted','8 in × 10 cm');
  select('cm');
  assert.equal(d.result(),'—');
  assert.ok(d.$('[data-copy]').disabled);
});
test('Fractional dimensions use the ratio of the original sides', t=>{
  const d=mount(t,'dimensions','/inches-to-cm-dimensions');
  d.type('pasted','1/2 × 1/3');
  assert.match(d.details(),/Ratio 3:2\b/);
});
test('Screen modes switch cleanly, including prefilled comparisons',t=>{
  const s=mount(t,'screen','/screen-size-converter','#compare=27,16:9;32,16:9',true);
  assert.equal(s.result(),'40.47% larger');
  s.mode('diagonal');assert.equal(s.result(),'50 cm');
  s.mode('ratio');assert.equal(s.result(),'16:9');
  s.mode('ppi');s.type('diag','24');
  assert.equal(s.result(),'91.79 PPI');
  s.type('pxw','1920.5'); assert.equal(s.result(),'—');
  s.mode('size');s.type('diag','55');
  assert.equal(s.result(),'121.76 × 68.49 cm');
  assert.equal(mount(t,'screen','/resolution-to-ppi-calculator').result(),'91.79 PPI');
  assert.equal(mount(t,'screen','/diagonal-screen-calculator').result(),'50 cm');
});
test('Screen detail links honor valid diagonals, ratios, and escaped fragments only', t=>{
  const path='/screen-size-converter';
  const defaultSize=mount(t,'screen',path).result();
  for(const hash of ['#screen=55,16:9','#screen=55%2C16%3A9','#screen%3D55%2C16%3A9']) {
    assert.equal(mount(t,'screen',path,hash,true).result(),'121.76 × 68.49 cm');
  }
  assert.equal(mount(t,'screen',path,'#screen=13.3,16:10').$('input[name=diag]').value,'13.3');
  for(const hash of ['#screen=0,16:9','#screen=-55,16:9','#screen=55,9:0','#screen=oops,16:9','#screen=2,16:9%']) {
    assert.equal(mount(t,'screen',path,hash).result(),defaultSize);
  }
});
test('Ruler updates values without moving focus or dropping pointer interaction', t=>{
  const r=mount(t,'fraction','/decimal-inches-to-fractions');
  assert.equal(r.result(),'1 3/8 in');
  r.type('fraction','0.0625');
  assert.equal(r.result(),'1/16 in');
  r.type('denominator',32);
  const slider=r.$('.tb-ruler input');
  r.type('.tb-ruler input',16);
  assert.equal(r.result(),'1/2 in');
  assert.equal(slider,r.$('.tb-ruler input'));
  r.type('fraction','1/0');assert.equal(r.result(),'—');
  assert.equal(mount(t,'fraction','/fractions-to-decimal-inches','#in=7/8').result(),'0.875 in');
});
test('All quiz levels yield 10 rounds with unique answer choices and review', t=>{
  for (const difficulty of ['easy','medium','hard']){
    const {$,window}=mount(t,'game','/game');
    $('[value="'+difficulty+'"]').checked=true;
    $('[data-start]').click();
    let total=0;
    for(let i=0;i<10;i++){
      const options=[...window.document.querySelectorAll('[data-choice]')];
      assert.equal(new Set(options.map(b=>b.textContent)).size,4);
      assert.ok(!options.some(b=>b.textContent.includes('NaN')));
      options[0].click();
      assert.equal(window.document.querySelectorAll('[data-check=yes]').length,1);
      if(options[0].dataset.check==='yes')total+=100;
      $('[data-next]').click();
    }
    assert.match($('.tb-final').textContent,new RegExp('^'+total+' /'));
    if(total<1000)assert.ok($('details'));
    $('[data-restart]').click();
    assert.ok($('[data-choice]'));
    $('[data-leave]').click();
    assert.ok($('[data-start]'));
  }
});
