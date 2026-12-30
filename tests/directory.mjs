// Test the generated directory and the real converter scripts without network access.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const data = JSON.parse(read('data/length_directory.json'));
const origin = 'https://inchiscm.com';
const existing = new Set(['inches to cm','cm to inches','mm to inches','inches to mm',
  'meters to feet','feet to meters','inches to feet','feet to inches','cm to mm','mm to cm','m to cm','cm to m']);
const mm = {inches:25.4, Inch:25.4, cm:10, mm:1, m:1000, meters:1000, feet:304.8,
  yards:914.4, km:1e6, miles:1609344, Mile:1609344};

async function open(t, portable, path='/', fragment='', replace) {
  const errors = [], console = new VirtualConsole();
  console.on('jsdomError',e=>errors.push(e));
  const source = portable ? 'review/Inchiscm-V4-Preview.html' : 'out'+(path==='/'?'/index':path)+'.html';
  const url = (portable ? 'file:///preview.html#' : origin)+path+fragment;
  const {window:w} = new JSDOM(read(source), {
    url,runScripts:portable ? 'dangerously' : 'outside-only',virtualConsole:console,
    beforeParse(win){
      win.scrollTo=()=>{};
      win.HTMLElement.prototype.scrollIntoView=function(){};
    },
  });
  t.after(()=>{w.close();assert.deepEqual(errors,[])});
  if(!portable){
    for(const script of w.document.querySelectorAll('script[defer][src]')){
      const src=script.getAttribute('src');
      assert.match(src,/^\/assets\//);
      // jsdom cannot navigate to another document. Capture the redirect target instead.
      if(replace) w.Function('location',read('out'+src))(Object.assign(new URL(url),{replace}));
      else w.eval(read('out'+src));
    }
  }
  await once(w,'load');
  return w;
}

function homeDirectory(w,portable){
  const all=s=>Array.from(w.document.querySelectorAll(s));
  const popular=all('#popular-length [data-popular] a'),inch=all('#inch-units [data-others] a');
  assert.equal(w.document.querySelector('#inch-units h2').textContent.trim(),'Convert Inch to Other Length Units');
  assert.equal(popular.length,38);
  assert.equal(inch.length,91);
  assert.deepEqual(popular.map(a=>a.textContent),data.popular);
  assert.deepEqual(inch.map(a=>a.textContent),Object.keys(data.inch));
  assert.equal(w.document.querySelector('#inch-unit'),null);
  const targets=new Map(),byLabel=new Map();
  for(const a of [...popular,...inch]){
    const href=a.getAttribute('href');
    if(portable)assert.ok(href.startsWith('#/'),href);
    const path=portable?href.slice(1):href;
    assert.match(path,/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/);
    assert.notEqual(path,'/length-converter');
    assert.ok(!a.hasAttribute('aria-haspopup'));
    const label=a.textContent;
    if(byLabel.has(label))assert.equal(path,byLabel.get(label),label);
    if(targets.has(path))assert.equal(label,targets.get(path),path);
    targets.set(path,label);
    byLabel.set(label,path);
  }
  assert.equal(targets.size,124);
  assert.equal([...targets.values()].filter(label=>data.inch[label]).length,85);
  return targets;
}

function fill(w,el,value) {
  el.value=value;
  el.dispatchEvent(new w.Event('input',{bubbles:true}));
}

function checkJumps(w){
  const jumps=w.document.querySelectorAll('[data-directory-jump]');
  assert.equal(jumps.length,2);
  const field=w.document.querySelector('#fromVal');
  fill(w,field,'4 1/2');
  const initial=w.location.href;
  for (const link of jumps) {
    link.click();
    assert.equal(w.document.activeElement,w.document.querySelector('#'+link.dataset.directoryJump+' h2'));
    assert.equal(w.location.href,initial);
    assert.equal(field.value,'4 1/2');
  }
}

function near(field,expected,label){
  const actual=Number(field.value);
  // The regular converter rounds to six decimals, tiny values use significant digits.
  const tolerance=Math.max(1e-7*Math.abs(expected), Math.abs(expected)>=.001 ? 5.01e-7 : 0);
  assert.ok(Number.isFinite(actual)&&actual>0&&Math.abs(actual-expected)<=tolerance,
    label+' expected '+expected+', got '+field.value);
}

function exercise(w,label) {
  const $=s=>w.document.querySelector(s);
  assert.equal($('#inch-unit'),null);
  if($('.toolbox')){
    assert.ok(['cm to feet','feet to cm'].includes(label),label);
    assert.ok($('.toolbox input')&&$('.tb-output strong').textContent.trim(),label);
    return;
  }
  const x=$('.convert #fromVal'),y=$('.convert #toVal');
  const a=$('#fromUnit'),b=$('#toUnit');
  const spec=data.inch[label];
  const [from,to]=label.split(' to ');
  const factor=spec ? Number(spec.factor) : mm[from]/mm[to];
  assert.ok(x&&y&&$('#answer').textContent.trim(),label);
  if(!existing.has(label))assert.equal(x.value,'1',label);
  near(y,Number(x.value)*factor,label);
  assert.ok($('#ruler svg')&&!$('.measure-fig').hidden,label);
  assert.doesNotMatch($('#ruler').innerHTML,/NaN|Infinity/,label);
  fill(w,x,'3 1/4');near(y,3.25*factor,label);
  fill(w,y,'2.5');near(x,2.5/factor,label);
  if(!spec)return;
  for(const select of [a,b]){
    assert.equal(select.tagName,'SELECT',label);
    assert.ok(!select.disabled&&select.options.length>1&&select.value,label);
  }
  const units=[a.value,b.value];
  assert.notEqual(units[0],units[1],label);
  b.value='cm';
  b.dispatchEvent(new w.Event('change',{bubbles:true}));
  fill(w,x,'1/2');near(y,1.27,label);
  b.value=units[1];
  b.dispatchEvent(new w.Event('change',{bubbles:true}));
  near(y,.5*factor,label);
  $('.convert .swap').click();
  assert.deepEqual([a.value,b.value],[units[1],units[0]],label);
  fill(w,x,'1/2');near(y,.5/factor,label);
  fill(w,y,'1.25');near(x,1.25*factor,label);
  fill(w,x,'1/0');assert.equal(y.value,'',label);
  $('.convert .reset').click();
  assert.deepEqual([a.value,b.value],units,label);
  assert.equal(x.value,'1',label);
  near(y,factor,label);
}

test('The two homepage lists link to 124 standalone, self-canonical tool pages',async t=>{
  const w=await open(t,false);
  checkJumps(w);
  for(const [path] of homeDirectory(w,false)){
    const html=read('out'+path+'.html');
    assert.ok(html.includes('<link rel="canonical" href="'+origin+path+'">'),path);
    assert.ok(!html.includes('id="inch-unit"'),path);
    assert.match(html,/id="fromVal"|class="toolbox\b/,path);
    assert.match(html,/id="toVal"|class="tb-output\b/,path);
  }
});

test('Kilometer and meter pages render the correct source directory before JavaScript',()=>{
  const examples=[
    ['/kilometer-to-centimeter','Kilometer',[
      'km to m','Kilometer to Decimeter','km to cm','Kilometer to Millimeter',
      'Kilometer to Micrometer','Kilometer to Nanometer','Kilometer to Yard','Kilometer to Foot','Kilometer to Inch']],
    ['/meters-to-cm','Meter',[
      'm to km','Meter to Decimeter','m to mm','Meter to Micrometer','Meter to Nanometer',
      'meters to miles','meters to yards','meters to feet','meters to inches']],
  ];
  for(const [path,name,first] of examples){
    const {window:w}=new JSDOM(read('out'+path+'.html'));
    try{
      const section=w.document.querySelector('#inch-units');
      assert.equal(section.querySelector('h2').textContent.trim(),'Convert '+name+' to Other Length Units',path);
      const entries=Array.from(section.querySelectorAll('[data-others] > *'));
      const labels=entries.map(a=>a.textContent.trim());
      assert.equal(entries.length,91,path);
      assert.deepEqual(labels.slice(0,9),first,path);
      assert.equal(labels.at(-1),name+" to Sun's Radius",path);
      const active=entries.filter(node=>node.matches('span[aria-current="page"]:not([href])'));
      assert.deepEqual(active.map(node=>node.textContent),name==='Kilometer'?['km to cm']:[],path);
      const paths=entries.filter(node=>node.matches('a')).map(a=>a.getAttribute('href'));
      assert.equal(new Set(paths).size,91-active.length,path);
      const popular=Array.from(w.document.querySelectorAll('[data-popular] a'),a=>a.getAttribute('href'));
      assert.ok(popular.length>0 && popular.every(href=>!paths.includes(href)),path);
      assert.ok(![...popular,...paths].includes(path),path);
      if(name==='Kilometer'){
        assert.equal(w.document.querySelector('.method-link a').getAttribute('href'),'/centimeter-to-kilometer');
        assert.ok(!popular.includes('/centimeter-to-kilometer'));
        assert.equal(w.document.querySelector('.common-measurements'),null);
      }
      for(const href of paths)assert.match(href,/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/,path);
    }finally{ w.close(); }
  }
});

test('Changing length source restores the current label on reset without repeating popular pairs',async t=>{
  const path='/kilometer-to-centimeter';
  const w=await open(t,false,path);
  const $=s=>w.document.querySelector(s);
  const popular=()=>Array.from(w.document.querySelectorAll('[data-popular] a'),a=>a.pathname);
  const initial=popular();
  const marker='[data-others] span[aria-current="page"]';
  assert.equal($(marker).textContent,'km to cm');
  $('#fromUnit').value='m';
  $('#fromUnit').dispatchEvent(new w.Event('change'));
  assert.equal($(marker),null);
  const links=Array.from(w.document.querySelectorAll('[data-others] a'),a=>a.pathname);
  assert.equal(new Set(links).size,91);
  assert.ok(popular().includes('/kilometer-to-meter'));
  assert.ok(popular().every(h=>!links.includes(h)&&h!==path&&h!=='/centimeter-to-kilometer'));
  $('.reset').click();
  assert.deepEqual(popular(),initial);
  assert.equal($(marker).textContent,'km to cm');
});

async function navigate(w,path){
  const changed=once(w,'hashchange');
  w.location.hash='#'+path;
  await changed;
  assert.equal(w.document.querySelector('link[rel=canonical]').href,origin+path,path);
}

test('Offline navigation covers all 124 homepage links and two-way extensions from every source', async t=>{
  const w=await open(t,true);
  checkJumps(w);
  for(const [path,label] of homeDirectory(w,true)){
    await navigate(w,path);
    exercise(w,label);
  }
  const $=s=>w.document.querySelector(s);
  await navigate(w,'/length-converter');
  assert.deepEqual([$('#fromUnit').value,$('#toUnit').value],['cm','in']);
  assert.deepEqual([$('#fromVal').value,$('#toVal').value],['2.5','0.984252']);
  assert.equal($('#inch-units h2').textContent.trim(),'Convert Centimeter to Other Length Units');
  checkJumps(w);
  for(const [source,unit,nanometers] of [
    ['centimeter','cm',1e7],['millimeter','mm',1e6],['meter','m',1e9],['kilometer','km',1e12],
    ['foot','ft',304800000],['yard','yd',914400000],['mile','mi',1609344000000],
  ]){
    const path='/'+source+'-to-nanometer';
    await navigate(w,path);
    const x=$('.convert #fromVal'),y=$('.convert #toVal');
    assert.equal($('#fromUnit').value,unit,path);
    assert.equal(x.value,'1',path);
    near(y,nanometers,path);
    fill(w,x,'1/2');near(y,nanometers/2,path);
    fill(w,y,'2.5');near(x,2.5/nanometers,path);
    $('.convert .swap').click();
    assert.equal($('#toUnit').value,unit,path);
    fill(w,x,'3/4');near(y,.75/nanometers,path);
    $('.convert .reset').click();
    assert.equal($('#fromUnit').value,unit,path);
    assert.equal(x.value,'1',path);
    near(y,nanometers,path);
  }
});

test('Legacy inch fragments open the same standalone conversion in both modes', async t=>{
  const redirects=[];
  const path='/inch-to-nanometer';
  await open(t,false,'/length-converter','#inch=nanometer',url=>redirects.push(new URL(url,origin).href));
  assert.deepEqual(redirects,[origin+path]);
  const w=await open(t,true,'/length-converter','#inch=nanometer');
  const canonical=()=>w.document.querySelector('link[rel=canonical]').href;
  if(canonical()!==origin+path)await once(w,'hashchange',{signal:AbortSignal.timeout(3000)});
  assert.equal(w.location.hash,'#'+path);
  assert.equal(canonical(),origin+path);
  near(w.document.querySelector('#toVal'),25400000,'nanometer');
});
