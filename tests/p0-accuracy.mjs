import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM } from 'jsdom';

function page(t, path) {
  const {window} = new JSDOM(readFileSync('out/'+path+'.html','utf8'), {
    url:'https://inchiscm.com/'+path, runScripts:'outside-only'
  });
  t.after(()=>window.close());
  return window;
}

test('Rotated monitor labels match the portrait width and height', t=>{
  const {document}=page(t,'dual-monitor-desk-space');
  const rows=document.querySelectorAll('#portrait-monitor-dimensions tbody tr');
  assert.equal(rows.length,2);
  for(const row of rows){
    const [label,width,height]=Array.from(row.cells,c=>c.textContent);
    assert.match(label,/after rotation/);
    const cm=parseFloat(label)*2.54/Math.hypot(16,9);
    assert.equal(width,(cm*9).toFixed(2)+' cm');
    assert.equal(height,(cm*16).toFixed(2)+' cm');
  }
});

test('Monitor reference tables isolate shape and size as separate comparisons', t=>{
  const {document}=page(t,'monitor-size-comparison-chart');
  const labels=axis=>Array.from(document.querySelectorAll('#monitor-'+axis+'-by-screen-size tbody tr'),r=>r.cells[0].textContent);
  const widths=labels('width'),heights=labels('height');
  assert.deepEqual(widths,['24-inch 16:9','27-inch 16:9','32-inch 16:9']);
  assert.deepEqual(heights,['27-inch 16:9','27-inch 16:10','27-inch 3:2']);
  const tables=Array.from(document.querySelectorAll('main table'),table=>table.textContent.trim());
  assert.equal(tables.length,new Set(tables).size);
});

test('5/64-inch reference shows the exact half on standard and AMP pages', t=>{
  for (const prefix of ['', 'amp/']){
    const {document}=page(t,prefix+'fraction-5-64-inch-to-mm');
    const rows=document.querySelectorAll('.conversion-sample tbody tr');
    assert.equal(rows.length,3);
    for(const [i,row] of rows.entries()){
      const x=5/128*2**i;
      assert.equal(row.cells[0].textContent,x+' in');
      assert.equal(row.cells[1].textContent,x*25.4+' mm');
    }
  }
});

test('The compact ruler rounds exact midpoints upward in both edit directions',async t=>{
  for(const path of ['inches-to-mm','inch-to-micron','inches-to-cm']){
    const w=page(t,path);
    w.eval(readFileSync('out/assets/ruler.js','utf8'));
    w.eval(readFileSync('out/assets/app.js','utf8'));
    await once(w,'load');
    const select=s=>w.document.querySelector(s);
    const check=(input,value,expected)=>{
      const box=select(input);
      box.value=value;
      box.dispatchEvent(new w.Event('input',{bubbles:true}));
      assert.equal(select('#fraction').textContent,'Nearest 1/16 in: '+expected+'″',path+' '+value);
      const panel=select('.live-ruler');
      if(panel&&!panel.hidden)assert.ok(panel.querySelector('summary').textContent.includes('· '+expected+'″'));
    };
    check('#fromVal','0.093749999','1/16');
    check('#fromVal','3/32','1/8');
    check('#fromVal','0.093750001','1/8');
    check('#fromVal','31/32','1');
    select('.swap').click();
    check('#toVal','1 3/32','1 1/8');
    check('#toVal','3/32','1/8');
  }
});
