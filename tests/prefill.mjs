// Exercise the shipped script order. Calling initExtraTools by hand masks a broken first load.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM, VirtualConsole } from 'jsdom';
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const redirects = new Map(JSON.parse(read('cloudflare/.generated/redirects.json')).map(r=>[r.from, r.to]));
// From the merge review: eight dimensions, one decimal-feet tool and four screen ratios.
const merged = [
  ["/dimensions/13x18-cm-to-inches", "/cm-to-inches-dimensions#size=13x18-cm", "5.11811 × 7.08661 in"],
  ["/dimensions/20x30-cm-to-inches", "/cm-to-inches-dimensions#size=20x30-cm", "7.87402 × 11.81102 in"],
  ["/dimensions/80x120-cm-to-inches", "/cm-to-inches-dimensions#size=80x120-cm", "31.49606 × 47.24409 in"],
  ["/dimensions/18x14x8-inches-to-cm", "/inches-to-cm-dimensions#size=18x14x8-in", "45.72 × 35.56 × 20.32 cm"],
  ["/dimensions/24x16x10-inches-to-cm", "/inches-to-cm-dimensions#size=24x16x10-in", "60.96 × 40.64 × 25.4 cm"],
  ["/dimensions/28x22x14-inches-to-cm", "/inches-to-cm-dimensions#size=28x22x14-in", "71.12 × 55.88 × 35.56 cm"],
  ["/dimensions/45x36x20-cm-to-inches", "/cm-to-inches-dimensions#size=45x36x20-cm", "17.71654 × 14.17323 × 7.87402 in"],
  ["/dimensions/56x36x23-cm-to-inches", "/cm-to-inches-dimensions#size=56x36x23-cm", "22.04724 × 14.17323 × 9.05512 in"],
  ["/24-feet-to-cm", "/feet-to-cm#ft-24", "731.52 cm"],
  ["/16-9-screen-size-calculator", "/screen-size-converter#screen=27,16:9", "59.77 × 33.62 cm"],
  ["/16-10-screen-size-calculator", "/screen-size-converter#screen=16,16:10", "34.46 × 21.54 cm"],
  ["/21-9-screen-size-calculator", "/screen-size-converter#screen=34,21:9", "79.38 × 34.02 cm"],
  ["/4-3-screen-size-calculator", "/screen-size-converter#screen=27,4:3", "54.86 × 41.15 cm"],
];
// Other presets using the same controls, including tools linked from restored pages.
const additional = [
  ["/dimensions/40x60-cm-to-inches", "/cm-to-inches-dimensions#size=40x60-cm", "15.74803 × 23.62205 in"],
  ["/dimensions/70x100-cm-to-inches", "/cm-to-inches-dimensions#size=70x100-cm", "27.55906 × 39.37008 in"],
  ["/dimensions/22x18x10-inches-to-cm", "/inches-to-cm-dimensions#size=22x18x10-in", "55.88 × 45.72 × 25.4 cm"],
  ["/dimensions/40x30x15-cm-to-inches", "/cm-to-inches-dimensions#size=40x30x15-cm", "15.74803 × 11.81102 × 5.90551 in"],
  ["/dimensions/55x40x23-cm-to-inches", "/cm-to-inches-dimensions#size=55x40x23-cm", "21.65354 × 15.74803 × 9.05512 in"],
  ["/1-foot-to-cm", "/feet-to-cm#ft-1", "30.48 cm"],
  ["/2-feet-to-cm", "/feet-to-cm#ft-2", "60.96 cm"],
  ["/9-feet-to-cm", "/feet-to-cm#ft-9", "274.32 cm"],
  ["/10-feet-to-cm", "/feet-to-cm#ft-10", "304.8 cm"],
  ["/12-feet-to-cm", "/feet-to-cm#ft-12", "365.76 cm"],
  ["/15-feet-to-cm", "/feet-to-cm#ft-15", "457.2 cm"],
  ["/16-feet-to-cm", "/feet-to-cm#ft-16", "487.68 cm"],
  ["/20-feet-to-cm", "/feet-to-cm#ft-20", "609.6 cm"],
  ["/30-feet-to-cm", "/feet-to-cm#ft-30", "914.4 cm"],
  ["/50-feet-to-cm", "/feet-to-cm#ft-50", "1524 cm"],
  ["/100-feet-to-cm", "/feet-to-cm#ft-100", "3048 cm"],
];
const presets=[...merged,...additional];
function check(w,target,expected){
  const el=w.document.querySelector('.toolbox');
  const val=name=>el.querySelector('[name="'+name+'"]').value;
  const hash=target.split('#')[1];
  if(hash.startsWith('ft-')){
    assert.equal(val('feet'),hash.slice(3),target);
    assert.equal(val('inches'),'0',target);
  }else if(hash.startsWith('size=')){
    const [xyz,unit]=hash.slice(5).split('-');
    assert.equal(val('direction'),unit,target);
    const sides=xyz.split('x');
    assert.equal(el.querySelector('[data-mode][aria-pressed=true]').dataset.mode,String(sides.length),target);
    sides.forEach((v,i)=>assert.equal(val('side'+i),v,target));
  }else{
    const [diag,ratio]=hash.slice(7).split(',');
    assert.equal(val('diag'),diag,target);
    assert.equal(val('ratio'),ratio,target);
  }
  assert.equal(el.querySelector('.tb-output strong').textContent,expected,target);
  // 16:9 has the same numeric result as the default. Generated art proves JS was initialized.
  assert.ok(el.querySelector('.tb-figure svg'),target);
}
function open(target){
  const page=target.split('#')[0];
  const {window:w}=new JSDOM(read('out'+page+'.html'), {url:'https://offline.invalid'+target,runScripts:'outside-only'});
  // Deferred scripts run after parsing and before DOMContentLoaded.
  Object.defineProperty(w.document,'readyState',{get:()=>'interactive'});
  for(const script of w.document.querySelectorAll('script[defer][src]')){
    const src=script.getAttribute('src');
    assert.match(src,/^\/assets\//);
    w.eval(read('out'+src));
  }
  return w;
}
async function navigate(w,hash){
  const changed=once(w,'hashchange');
  w.location.hash=hash;
  await changed;
}
test('All 29 standalone presets work on first load, including all 13 merge targets',()=>{
  assert.equal(merged.length,13);
  assert.deepEqual(merged.map(([path])=>path),JSON.parse(read('data/restore.json')).checkPresets);
  assert.equal(presets.length,29);
  for(const [old,target] of merged)assert.equal(redirects.get(old),target,old);
  for(const [,target,result] of presets){
    const w=open(target);
    try {check(w,target,result)} finally {w.close()}
  }
});
test('Changing the fragment without a reload keeps the controls interactive',async t=>{
  const w=open('/screen-size-converter#screen=34,21:9');
  t.after(()=>w.close());
  await navigate(w,'#screen=27,4:3');
  check(w,'/screen-size-converter#screen=27,4:3','54.86 × 41.15 cm');
  await navigate(w,'#ratio=3440x1440');
  const input=w.document.querySelector('[name=pxw]');
  const answer=()=>w.document.querySelector('.tb-output strong').textContent;
  assert.equal(answer(),'43:18');
  input.value='2560';
  input.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(answer(),'16:9');
  await navigate(w,'#compare=24,16:9;27,16:9');
  assert.equal(answer(),'26.56% larger');
});
test('All standalone presets and legacy redirects also work in the offline preview',async t=>{
  const errors=[],vc=new VirtualConsole();
  vc.on('jsdomError',e=>errors.push(String(e)));
  const {window:w}=new JSDOM(read('review/Inchiscm-V4-Preview.html'),{
    url:'file:///preview.html',runScripts:'dangerously',virtualConsole:vc,
    beforeParse(win){
      win.scrollTo=()=>{};
      win.HTMLElement.prototype.scrollIntoView=()=>{};
      win.HTMLDialogElement.prototype.showModal=function(){this.open=true};
    }
  });
  t.after(()=>w.close());
  await once(w,'load');
  for(const [,target,result] of presets){
    await navigate(w,'#'+target);
    check(w,target,result);
  }
  for(const [old,target,result] of merged){
    await navigate(w,'#'+old);
    await once(w,'hashchange'); // preview redirects via location.replace()
    assert.equal(w.location.hash,'#'+target);
    check(w,target,result);
  }
  w.document.querySelector('#find').click();
  const field=w.document.querySelector('#finder input');
  for(const [q,dest] of [
    ['1/8 inch to cm','/fraction-1-8-inch-to-cm'],
    ['5 / 64 in to mm','/fraction-5-64-inch-to-mm'],
    ['1.25 inches in mm','/1-25-inches-in-mm'],
    ['1 mm to inches','/1-mm-in-inches'],
    ['1 foot to cm','/1-foot-to-cm'],
    ['2.5 meters to feet','/2-5-meters-in-feet'],
    ['55 × 40 × 23 cm to inches','/dimensions/55x40x23-cm-to-inches'],
    ['24 vs 27 inch monitor','/24-vs-27-inch-monitor-dimensions'],
    ['3440 × 1440 aspect ratio','/3440x1440-aspect-ratio-explained'],
    ['https://inchiscm.com/screen-size-converter#screen=27,4:3','/screen-size-converter#screen=27,4:3']
  ]){
    field.value=q;
    field.dispatchEvent(new w.Event('input'));
    assert.equal(w.document.querySelector('#matches a')?.getAttribute('href'),'#'+dest,q);
  }
  assert.deepEqual(errors,[]);
});
