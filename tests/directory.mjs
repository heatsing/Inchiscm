// Local regression tests for the length tools, including the offline router.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const data = JSON.parse(read('data/length_directory.json'));
function harness(t, portable, hash='') {
  const errors = [], console = new VirtualConsole();
  console.on('jsdomError',e=>errors.push(e));
  const source = portable ? 'review/Inchiscm-V4-Preview.html' : 'out/length-converter.html';
  const url = (portable ? 'file:///preview.html#/length-converter' : 'https://offline.invalid/length-converter')+hash;
  const {window:w} = new JSDOM(read(source), {
    url, runScripts:portable ? 'dangerously' : 'outside-only', virtualConsole:console,
    beforeParse(win){
      win.scrollTo=()=>{};
      win.HTMLElement.prototype.scrollIntoView=function(){};
      win.HTMLDialogElement.prototype.showModal=function(){this.open=true};
      win.HTMLDialogElement.prototype.close=function(){
        this.open=false; this.dispatchEvent(new win.Event('close'));
      };
    }
  });
  t.after(()=>{w.close();assert.deepEqual(errors,[])});
  if (!portable) {
    for (const script of w.document.querySelectorAll('script[defer][src]')) {
      w.eval(read('out'+script.getAttribute('src')));
    }
  }
  return w;
}

for (const portable of [false,true]) {
  const mode = portable ? 'offline preview' : 'standalone page';
  test(mode+' has 129 links and 124 targets, and the 85 extended directions work in both directions',async t=>{
    const w = harness(t,portable);
    await once(w,'load');
    const $=selector=>w.document.querySelector(selector);
    const all=selector=>Array.from(w.document.querySelectorAll(selector));
    const fill=(input,value)=>{input.value=value;input.dispatchEvent(new w.Event('input'))};
    assert.deepEqual(all('#popular-length a').map(a=>a.textContent),data.popular);
    assert.deepEqual(all('#inch-units a').map(a=>a.textContent),Object.keys(data.inch));
    const urls=all('.length-directory a').map(a=>a.getAttribute('href'));
    assert.equal(urls.length,129);
    assert.equal(new Set(urls).size,124);
    assert.equal(all('[data-inch]').length,85);
    assert.equal(all('[data-directory-jump]').length,2);
    fill($('#fromVal'),'4 1/2');
    const initial = w.location.href;
    for (const link of all('[data-directory-jump]')) {
      link.click();
      assert.equal(w.document.activeElement,$('#'+link.dataset.directoryJump+' h2'));
    }
    const dialog=$('#inch-unit');
    const [a,b]=all('#inch-unit input');
    for (const link of all('[data-inch]')) {
      const item = data.inch[link.textContent];
      const factor = Number(item.factor);
      link.click();
      assert.ok(dialog.open,link.textContent);
      assert.equal($('#inch-title').textContent,link.textContent);
      assert.equal($('#inch-unit a').href,item.source);
      assert.equal($('.inch-note').textContent,item.note);
      assert.ok(Math.abs(Number(b.value)/factor-1)<1e-10);
      fill(a,'3 1/4'); assert.ok(Math.abs(Number(b.value)/factor-3.25)<1e-10);
      fill(b,'2'); assert.ok(Math.abs(Number(a.value)*factor-2)<1e-10);
      $('#inch-unit [data-swap]').click();
      fill(a,'1/2'); assert.ok(Math.abs(Number(b.value)*factor-0.5)<1e-10);
      fill(a,'1/0'); assert.equal(b.value,''); assert.ok(!$('#inch-unit [role=status]').hidden);
      $('#inch-unit [data-reset]').click();
      assert.equal(a.value,'1'); assert.ok($('#inch-unit [role=status]').hidden);
      $('#inch-unit [data-close]').click();
      assert.ok(!dialog.open);
    }
    assert.equal($('#fromVal').value,'4 1/2');
    assert.equal(w.location.href,initial);
    const direct = $('[data-inch=twip]').getAttribute('href');
    const changed = once(w,'hashchange');
    w.location.hash = portable ? direct : '#inch=twip';
    await changed;
    assert.ok($('#inch-unit').open);
    assert.equal(all('#inch-unit input')[1].value,'1440');
    $('#inch-unit [data-close]').click();
    assert.equal(w.location.href,initial);
    const km = all('#popular-length a').find(a=>a.textContent==='km to miles');
    // A file: browser may still have the hash change for closing the dialog queued.
    const updated = new Promise(resolve => {
      function onChange(event) {
        if (event.newURL !== km.href) return;
        w.removeEventListener('hashchange',onChange);
        resolve();
      }
      w.addEventListener('hashchange',onChange);
    });
    km.click();await updated;
    assert.match($('#answer').textContent,/^1 km ≈ 0\.621371 mi$/);
  });
  test(mode+' opens a shared link directly into the requested conversion',async t=>{
    const w=harness(t,portable,'#inch=nanometer');
    await once(w,'load');
    const dialog=w.document.querySelector('#inch-unit');
    assert.ok(dialog.open);
    assert.equal(dialog.querySelectorAll('input')[1].value,'25400000');
  });
}
