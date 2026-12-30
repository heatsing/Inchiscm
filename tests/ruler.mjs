import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
function mount(t) {
  const html = '<main><span id="fraction">Fallback</span>' + read('templates/live-ruler.html') + '</main>';
  const {window} = new JSDOM(html, {runScripts:'outside-only', url:'https://example.test/#/cm-to-inches'});
  t.after(()=>window.close());
  window.eval(read('static/ruler.js'));
  const main = window.document.querySelector('main');
  const panel = main.querySelector('.live-ruler');
  const rows = () => Array.from(panel.querySelectorAll('tbody tr'), row =>
    Array.from(row.cells, cell=>cell.textContent));
  const show = (...args)=>window.updateRuler(main, ...args);
  return {panel, rows, show, fallback:main.querySelector('#fraction'), window};
}

test('Centimeter input produces signed errors, including exact hundredth ties', t => {
  const {panel,rows,show,fallback,window}=mount(t);
  assert.ok(panel.hidden);
  show('cm','in',16.94,16.94/2.54);
  assert.ok(!panel.hidden && !panel.open && fallback.hidden);
  assert.equal(fallback.textContent,'Fallback');
  assert.deepEqual(rows(),[
    ['1/8″','6 5/8″','−1.13 mm'],
    ['1/16″','6 11/16″','+0.46 mm'],
    ['1/32″','6 21/32″','−0.33 mm'],
    ['1/64″','6 43/64″','+0.07 mm']
  ]);
  assert.match(panel.querySelector('summary').textContent,/6 11\/16″ \(\+0.46 mm\)/);
  panel.open=true;
  show('in','cm',170/2.54,170,true);
  assert.deepEqual(rows()[1],['1/16″','66 15/16″','+0.21 mm']);
  assert.ok(panel.open);
  assert.equal(window.location.hash,'#/cm-to-inches');
});

test('Nearest ruler resolves halfway marks upward and simplifies fractions', t=>{
  const {rows,show}=mount(t);
  for (const d of [8,16,32,64]) {
    const cm=1.27/d;
    const index=Math.log2(d/8);
    show('cm','in',cm,cm/2.54);
    assert.equal(rows()[index][1],'1/'+d+'″');
    show('cm','in',cm-1e-9,(cm-1e-9)/2.54);
    assert.equal(rows()[index][1],'0″');
  }
  show('in','cm',1.375,3.4925);
  for (const [,mark,error] of rows()) assert.deepEqual([mark,error],['1 3/8″','Exact']);
  show('in','cm',1.96875,1.96875*2.54);
  assert.deepEqual(rows()[1],['1/16″','2″','+0.79 mm']);
  show('cm','in',0,0);
  for (const [,mark,error] of rows()) assert.deepEqual([mark,error],['0″','Exact']);
});

test('Tiny and large measurements, invalid values and alternate units', t=>{
  const {rows,show,panel,fallback}=mount(t);
  show('cm','in',0.0001,0.0001/2.54);
  assert.equal(rows()[0][2],'−0.001 mm');
  show('cm','in',1e-12,1e-12/2.54);
  assert.equal(rows()[0][2],'<0.000001 mm short');
  show('cm','in',2.53999999,2.53999999/2.54);
  assert.equal(rows()[0][2],'<0.000001 mm over');
  show('cm','in',2.54e12,1e12,true);
  assert.deepEqual(rows()[0],['1/8″','1000000000000″','Exact']);
  for(const v of [NaN,-1,Infinity,1e12+1]){
    show('in','cm',v,v*2.54);
    assert.ok(panel.hidden && !fallback.hidden);
  }
  show('cm','mm',10,100);
  assert.ok(panel.hidden && !fallback.hidden);
  show('cm','in',40,40/2.54);
  assert.deepEqual(rows()[1],['1/16″','15 3/4″','+0.05 mm']);
  assert.ok(!panel.hidden && fallback.hidden);
});
