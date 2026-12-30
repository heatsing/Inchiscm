import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';

const route = /^(\d+(?:-\d+)?)-(cm-in-inches|inch(?:es)?-in-cm|mm-in-inches|inch(?:es)?-in-mm|meters?-in-feet|(?:feet|foot)-to-cm)\.html$/;
const files = readdirSync('out').filter(name => name.endsWith('.html'));
const examples = html => [...html.matchAll(/<p class="length-example">([^<]+)<\/p>/g)].map(m=>m[1]);
const read = name => readFileSync('out/'+name,'utf8');
const example = slug => examples(read(slug+'.html'))[0];
const decimal = value => String(+value.toFixed(7));

test('Every length reading has one distinct static example, also present on AMP', () => {
  const unique = new Set();
  let count = 0, followups = 0;
  for (const file of files) {
    const html = read(file);
    const cases = examples(html);
    if (!route.test(file)) {
      assert.equal(cases.length, 0, file);
      continue;
    }
    assert.equal(cases.length, 1, file);
    assert.doesNotMatch(cases[0], /NaN|Infinity|undefined|\{[^}]*\}/, file);
    assert.deepEqual(examples(read('amp/'+file)), cases, file);
    if (html.includes('<h2>Checking the fit</h2>')) {
      assert.match(html, /<h2>Checking the fit<\/h2><p>.*?<\/p><p class="length-example">/, file);
      followups++;
    }
    unique.add(cases[0]);
    count++;
  }
  assert.equal(count, 434);
  assert.equal(unique.size, count);
  assert.equal(followups, 19);
});

test('Print resolution, edge allowances and repeat gaps account for the full span', () => {
  assert.ok(example('1-cm-in-inches').includes(Math.ceil(300/2.54)+' pixels'));
  const strip = example('1-inch-in-cm');
  assert.ok(strip.includes('11 pieces use 279.4 mm'));
  assert.ok(strip.includes(decimal(300-11*25.4-10)+' mm at the end'));
  assert.ok(example('170-cm-in-inches').includes(decimal((170-64*2.54-3)/2)+' cm per side'));
  assert.match(example('182-88-cm-in-inches'), /meet exactly in the middle/);
  assert.match(example('86-36-cm-in-inches'), /1\.8 mm into each channel.*2\.2 mm/);
});

test('Hole positions account for the direction of cumulative rounding error', () => {
  assert.match(example('1-inch-in-mm'), /12\.7 mm.*0\.6 mm too wide/);
  assert.match(example('10-mm-in-inches'), /100 mm apart.*0\.394 in.*0\.076 mm past/);
  assert.match(example('100-mm-in-inches'), /0\.002 mm short of/);
  assert.match(example('12-7-mm-in-inches'), /exactly 5 inches, or 127 mm/);
});

test('A whole-foot order covers the requested length and each scale drawing fits the usable paper', () => {
  for (const file of files) {
    const match = route.exec(file);
    if (!match) continue;
    const amount = Number(match[1].replace('-', '.'));
    if (/^meters?-/.test(match[2])) {
      const feet = Math.ceil(amount*100/30.48);
      const excess = decimal(feet*30.48-amount*100);
      assert.ok(examples(read(file))[0].includes(feet+' ft. That leaves '+excess+' cm'), file);
    }
    if (match[2].endsWith('-to-cm')) {
      const mm = amount * 304.8;
      const scale = [5,10,20,25,50,100].find(s => mm/s <= 297-2*10);
      const text = examples(read(file))[0];
      assert.ok(text.includes('At 1:'+scale+','), file);
      assert.ok(text.includes('= '+decimal(mm/scale)+' mm'), file);
      assert.ok(text.includes(decimal(277-mm/scale)+' mm of drawing space'), file);
    }
  }
});
