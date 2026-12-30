import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const inch = 0.0254, foot = 0.3048;
const fromMeters = {inch, centimeter:0.01, millimeter:0.001, meter:1, foot, yard:0.9144, kilometer:1000, mile:1609.344};
// Independent reference lengths in meters, including the two explicitly
// table-only scales. Check actual output, not just the generator's input JSON.
const scales = {
  break:1e31, league:4828.032, 'league-statute':15840*1200/3937,
  'nautical-mile-uk':6080*foot, 'nautical-league-uk':3*6080*foot,
  'nautical-league-international':5556, 'mile-roman':1480, kiloyard:914.4,
  rope:20*foot, ell:1.143, 'cubit-uk':18*inch, hand:4*inch, 'span-cloth':9*inch,
  'finger-cloth':4.5*inch, 'nail-cloth':2.25*inch, 'inch-us-survey':100/3937,
  barleycorn:inch/3, 'x-unit':1.00207697e-13, arpent:192*foot,
  aln:10688/18000, famn:10688/6000, caliber:inch/100, centiinch:inch/100,
  ken:60/33, 'russian-archin':0.7112, 'roman-actus':35.52,
  'vara-de-tarea':98.64*inch, 'vara-conuquera':2.5077, 'vara-castellana':0.835905,
  'cubit-greek':0.462, 'long-reed':126*inch, reed:108*inch, 'long-cubit':21*inch,
  handbreadth:3*inch, fingerbreadth:0.75*inch,
};
function near(value,expected,path){
  assert.ok(Math.abs(value/expected-1)<6e-12,path+' '+value+' vs '+expected);
}

test('All 280 special directions retain usable controls and identify their source and scale',()=>{
  let count=0;
  for(const [name,meters] of Object.entries(scales)){
    const tableOnly=['break','vara-de-tarea'].includes(name);
    for(const [src,length] of Object.entries(fromMeters)){
      const path=src+'-to-'+name;
      const page=read('out/'+path+'.html');
      assert.ok(page.includes('href="https://inchiscm.com/'+path+'"'),path);
      assert.match(page,/id="fromVal"/);
      assert.match(page,/id="toVal"/);
      const perInch=page.match(/data-per-inch="([^"]+)"/)?.[1];
      near(Number(perInch),inch/meters,path);
      const result=page.match(/id="answer">1 \w+ ([=≈]) ([^ ]+) /);
      near(Number(result?.[2]),length/meters,path);
      const ref=page.match(/<div class="reference"><a href="(https:[^"]+)">([^<]+)<\/a>/);
      assert.ok(ref && ref[2].length>12,path);
      assert.equal(new URL(ref[1]).hostname==='www.unitconverters.net',tableOnly,path);
      if(tableOnly){
        assert.match(page,/<meta name="description" content="[^"]*third-party/i);
        assert.match(page,/Third-party comparison only/);
      }
      if(tableOnly||['ken','mile-roman','roman-actus','cubit-greek','x-unit','aln','famn','arpent','reed','long-reed','vara-conuquera','vara-castellana'].includes(name)){
        assert.equal(result[1],'≈',path);
        assert.match(page,/data-approximate/);
        assert.doesNotMatch(page.match(/<div class="unit-factors">.*?<\/div>/)?.[0]??'',/ = /);
      }
      count++;
    }
  }
  assert.equal(count,280);
});

test('Historical and table-only scales keep the same approximate convention in both directions',async t=>{
  for(const name of ['break','ken','roman-actus','x-unit','vara-de-tarea']){
    const path='meter-to-'+name;
    const {window:w}=new JSDOM(read('out/'+path+'.html'),{url:'https://inchiscm.com/'+path,runScripts:'outside-only'});
    t.after(()=>w.close());
    w.eval(read('out/assets/app.js'));
    await once(w,'load');
    const q=s=>w.document.querySelector(s);
    q('#toVal').value='1';
    q('#toVal').dispatchEvent(new w.Event('input',{bubbles:true}));
    near(Number(q('#fromVal').value),scales[name],path);
    assert.match(q('#answer').textContent,/ ≈ /);
    q('.swap').click();
    near(Number(q('#toVal').value),scales[name],path);
    assert.match(q('#answer').textContent,/ ≈ /);
  }
});
