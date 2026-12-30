import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const output = path => new URL('../out' + path, import.meta.url);
const read = path => readFileSync(output(path), 'utf8');
const page = path => JSDOM.fragment(read(path + '.html'));
const links = root => [...root.querySelectorAll('a')].map(a => a.getAttribute('href'));

test('Guides connect the example to another guide and a working converter on both editions', () => {
  const guides = new Set([...read('/sitemap-guides.xml').matchAll(/<loc>https:\/\/inchiscm\.com([^<]+)<\/loc>/g)].map(m => m[1]));
  guides.delete('/guides');
  assert.equal(guides.size, 32);
  const tips = new Set();
  const reached = new Set();
  for (const path of guides) {
    const doc = page(path);
    const note = doc.querySelector('article .context-note');
    assert.ok(note, path);
    tips.add(note.textContent.trim());
    const hrefs = links(note);
    assert.ok(hrefs.some(h => guides.has(h)), path);
    const mainLinks = links(doc.querySelector('main'));
    for (const target of hrefs) {
      if (guides.has(target)) reached.add(target);
      assert.equal(mainLinks.filter(h => h === target).length, 1, path);
    }
    assert.ok(hrefs.every(h => h !== path && existsSync(output(h + '.html'))), path);
    assert.equal(new Set(hrefs).size, hrefs.length, path);
    assert.ok(hrefs.some(h => !guides.has(h) && page(h).querySelector('main .convert, main [data-tool]')), path);
    assert.deepEqual(links(page('/amp' + path).querySelector('article .context-note')), hrefs, path);
    assert.ok(note.nextElementSibling.classList.contains('guide-faq'), path);
  }
  assert.equal(tips.size, guides.size);
  assert.deepEqual(reached, guides);
});

test('Each short route from a worked example appears once in the body', () => {
  const cases = [
    ['/120-inches-in-cm', '/240-inches-in-cm'],
    ['/how-to-measure-a-box-for-shipping', '/shipping-box-size-chart'],
    ['/inches-to-cm-dimensions', '/how-to-measure-product-dimensions'],
    ['/dimensions/22x14x9-inches-to-cm', '/length-width-height-order'],
    ['/dual-monitor-desk-space', '/desk-dimensions-in-cm-and-inches'],
    ['/dimensions/8x10-inches-to-cm', '/frame-opening-vs-photo-size'],
    ['/shipping-box-size-chart', '/how-to-measure-a-box-for-shipping'],
    ['/how-to-measure-a-box-for-shipping', '/box-interior-vs-exterior-dimensions'],
    ['/cm-to-inches-dimensions', '/a4-paper-size-in-inches-and-cm'],
    ['/how-to-measure-product-dimensions', '/common-product-dimensions-in-cm'],
    ['/a4-paper-size-in-inches-and-cm', '/cm-to-inches-dimensions'],
    ['/27-inch-monitor-dimensions', '/ppi-calculator'],
    ['/screen-size-converter', '/screen-aspect-ratio-calculator'],
  ];
  for (const [from, to] of cases) {
    for (const variant of [from, '/amp' + from]) {
      if (variant !== from && !existsSync(output(variant + '.html'))) continue;
      const main = page(variant).querySelector('main');
      assert.equal(links(main).filter(h => h === to).length, 1, variant);
      assert.ok(links(main.querySelector('.context-note')).includes(to), variant);
    }
  }
});
