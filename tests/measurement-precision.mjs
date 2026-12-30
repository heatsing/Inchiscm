import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = name => readFileSync(new URL('../out/'+name,import.meta.url),'utf8');
const body = path => JSDOM.fragment(read(path+'.html')).querySelector('main .content');
const clean = element => element.textContent.replace(/\s+/g, ' ').trim();
function checkCopy(path) {
  const original = body(path);
  assert.equal(clean(body('amp/'+path)),clean(original),path);
  return original;
}

test('Height forms use the original measurement at each precision across all 61 pairs of pages', () => {
  for (let n = 36; n <= 96; n++) {
    const inches = n % 12;
    const path = Math.floor(n/12)+'-'+(inches||'feet')+'-in-cm';
    const article = checkCopy(path);
    const text = clean(article);
    // Calculate from integer hundredths of a cm, independent of the generator.
    const cm100 = n * 254;
    const whole = Math.floor((cm100+50)/100);
    const half = Math.floor((cm100+25)/50)/2;
    const tenth = Math.floor((cm100+5)/10)/10;
    const line = article.querySelector('p > strong');
    assert.equal(line.textContent,whole+' cm',path);
    const form = clean(line.parentElement);
    assert.ok(form.includes(half+' cm'),path);
    assert.ok(form.includes(tenth.toFixed(1)+' cm'),path);
    assert.equal(form.includes('up again'),Math.round(half)!==whole,path);
    if (!inches) continue;
    const ft10 = Math.floor((n*10+6)/12);
    assert.ok(text.includes((ft10/10).toFixed(1)+' ft'),path);
    const gap = ft10*12-n*10;
    if (!gap) assert.ok(text.includes('half foot exactly'),path);
    else assert.ok(text.includes((gap>0?'adds ':'loses ')+Math.abs(gap)/10+' inches'),path);
  }
});

test('All 23 ruler results match the closest mm and independently rounded metric entries', () => {
  const routes = [...read('sitemap-fractions.xml').matchAll(/<loc>https:\/\/inchiscm\.com\/(fraction-(\d+)-(\d+)-inch-to-(cm|mm))<\/loc>/g)];
  assert.equal(routes.length,23);
  for (const [,path,top,bottom,unit] of routes) {
    const article = checkCopy(path);
    const precision = clean(article.querySelector('.metric-reading'));
    const position = clean(article.querySelector('.fraction-position'));
    // Every reviewed denominator divides 64. A millionth of a mm holds all values exactly.
    const exact = Number(top)*25400000/Number(bottom);
    const nearest = Math.round(exact/1e6);
    const gap = nearest*1e6-exact;
    const scale = unit === 'cm'?1e7:1e6;
    const hundredths = Math.round(exact/(scale/100));
    const delta = hundredths*(scale/100)-exact;
    assert.ok(precision.includes(nearest+' mm, '+Math.abs(gap)/1e6+' mm '+(gap>0?'past':'short of')),path);
    assert.ok(precision.includes((hundredths/100).toFixed(2)+' '+unit),path);
    if (!delta) assert.ok(precision.includes('exactly'),path);
    else if (delta === scale/200) assert.ok(precision.includes('adds '+delta/1e6+' mm'),path);
    else assert.ok(precision.includes(Math.abs(delta)/1e6+' mm '+(delta>0?'over':'under')),path);
    if (top==='5' && bottom==='64') assert.ok(position.includes('between 1/16″ and 3/32″'));
  }
});
