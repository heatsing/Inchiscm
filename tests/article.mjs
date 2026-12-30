import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { JSDOM, VirtualConsole } from 'jsdom';

test('Common measurements open prefilled tools and examples follow all 56 directions',async t=>{
  const errors=[],vc=new VirtualConsole();
  vc.on('jsdomError',e=>errors.push(String(e)));
  const file=readFileSync(new URL('../review/Inchiscm-V4-Preview.html',import.meta.url),'utf8');
  const {window:w}=new JSDOM(file,{url:'file:///unit-preview.html',runScripts:'dangerously',
    virtualConsole:vc,beforeParse(win){win.scrollTo=()=>{};win.HTMLElement.prototype.scrollIntoView=function(){}}});
  t.after(()=>w.close());
  await once(w,'load');
  const $=s=>w.document.querySelector(s),all=s=>Array.from(w.document.querySelectorAll(s));
  const go=async href=>{const done=once(w,'hashchange');w.location.hash=href;await done;};
  const fill=(selector,value)=>{
    $(selector).value=value;
    $(selector).dispatchEvent(new w.Event('input',{bubbles:true}));
  };
  const common=all('.common-measurements a');
  const popular=()=>all('#popular-length [data-popular] a').map(a=>[a.textContent.trim(),a.getAttribute('href')]);
  const fixed=popular();
  assert.equal(fixed.length,38);
  assert.equal(common.length,15);
  assert.equal(new Set(common.map(a=>a.getAttribute('href'))).size,15);
  let heightCount=0;
  for(const a of common){
    await go(a.getAttribute('href'));
    const label=a.textContent.trim();
    assert.equal($('main h1').textContent.trim(),label);
    assert.equal($('.single-calc'),null,label);
    const height=/^(\d+)′(\d+)″ in cm$/.exec(label);
    if(height){
      heightCount++;
      const [,ft,inch]=height;
      const cm=String((12*Number(ft)+Number(inch))*254/100);
      const check=()=>{
        assert.equal($('[data-mode=ft]').getAttribute('aria-pressed'),'true',label);
        assert.equal($('[name=feet]').value,ft,label);
        assert.equal($('[name=inches]').value,inch,label);
        assert.equal($('[name=cm]').value,cm,label);
        assert.equal($('.tb-output strong').textContent,cm+' cm',label);
        assert.ok($('.tb-figure svg'),label);
      };
      check();
      $('[data-mode=cm]').click();
      assert.equal($('.tb-output strong').textContent,ft+' ft '+inch+' in',label);
      fill('[name=cm]','152.4');
      assert.equal($('.tb-output strong').textContent,'5 ft 0 in',label);
      $('[data-reset]').click();
      check();
    }else{
      const [,raw,unit]=/^(\d+) (inch|inches|cm) to (?:cm|inches)$/.exec(label);
      const metric=unit==='cm',from=metric?'cm':'in',to=metric?'in':'cm';
      const converted=String(Number((metric?raw/2.54:raw*2.54).toFixed(6)));
      const values=()=>['fromUnit','fromVal','toUnit','toVal'].map(key=>$('#'+key).value);
      const expected=[from,raw,to,converted];
      assert.deepEqual(values(),expected,label);
      assert.ok($('#ruler svg')&&$('.convert .copy')&&!$('.live-ruler').hidden,label);
      $('.convert .swap').click();
      assert.deepEqual(values(),[to,converted,from,raw],label);
      fill('#fromVal','2.5');
      assert.equal($('#toVal').value,metric?'6.35':'0.984252',label);
      $('.convert .reset').click();
      assert.deepEqual(values(),expected,label);
    }
  }
  assert.equal(heightCount,5);
  await go('#/length-converter#from=in&to=km&value=15');
  assert.equal($('#answer').textContent,'15 in = 0.000381 km');
  assert.equal($('#ref-heading').textContent,'Inch to Kilometer Conversion Table');
  assert.equal($('#ref-forward').textContent,'1 in = 0.0000254 km');
  assert.equal($('#alt-example .rule').textContent,'15 in = 15 × 0.0000254 = 0.000381 km');
  assert.equal($('#ref-reverse').textContent,'1 km ≈ 39370.0787401575 in');
  assert.equal($('#unit-2 h2').textContent,'Kilometer');
  assert.match($('#unit-1 p').textContent,/0.0000254 km/);
  const factors={in:25.4,cm:10,mm:1,ft:304.8,m:1000,yd:914.4,km:1e6,mi:1609344};
  const sources={in:'Inch',cm:'Centimeter',mm:'Millimeter',ft:'Foot',m:'Meter',yd:'Yard',km:'Kilometer',mi:'Mile'};
  const directories=new Map();
  for(const a of Object.keys(factors)) for(const b of Object.keys(factors)){
    if(a===b)continue;
    $('#fromUnit').value=a;$('#toUnit').value=b;$('#fromUnit').dispatchEvent(new w.Event('change'));
    assert.equal($('#refbody').dataset.pair,a+'-'+b);
    assert.equal(all('#refbody tr').length,12);
    for(const tr of all('#refbody tr')){
      const val=tr.querySelector('td').textContent.replace('≈ ','').split(' ');
      assert.equal(val[1],b);
      assert.ok(Math.abs(Number(val[0])-Number(tr.dataset.pick)*factors[a]/factors[b])<1e-7);
    }
    const name=sources[a],pair=a+'-'+b;
    assert.equal($('#inch-units h2').textContent.trim(),'Convert '+name+' to Other Length Units',pair);
    const others=all('#inch-units [data-others] a');
    const links=others.map(n=>n.getAttribute('href'));
    assert.deepEqual(popular(),fixed.filter(([,href])=>!links.includes(href)),pair);
    assert.equal(links.length,91,pair);
    assert.equal(new Set(links).size,91,pair);
    assert.ok(links.includes('#/'+name.toLowerCase()+'-to-nanometer'),pair);
    assert.equal(others.at(-1).textContent.trim(),name+" to Sun's Radius",pair);
    for(const link of others.slice(9)){
      assert.ok(link.textContent.trim().startsWith(name+' to '),pair+' '+link.textContent);
      assert.ok(link.getAttribute('href').startsWith('#/'+name.toLowerCase()+'-to-'),pair+' '+link.href);
    }
    if(directories.has(a))assert.deepEqual(links,directories.get(a),pair);
    else directories.set(a,links);
    for(const href of [...fixed.map(([,href])=>href),...links]){
      assert.match(href,/^#\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/,pair);
      assert.ok(w.INCH_PREVIEW.pages[href.slice(1)],href);
    }
  }
  assert.equal(directories.size,8);
  $('.reset').click();assert.equal($('#unit-1 h2').textContent,'Centimeter');
  assert.equal($('#unit-2 h2').textContent,'Inch');
  assert.equal($('#answer').textContent,'2.5 cm ≈ 0.984252 in');
  assert.equal($('#refbody').dataset.pair,'cm-in');
  assert.equal($('#inch-units h2').textContent.trim(),'Convert Centimeter to Other Length Units');
  assert.ok($('#alt-example').hidden);assert.ok(!$('.explain [data-original]').hidden);
  await go('#/170-cm-in-inches');
  assert.equal($('.conversion-sample tr.current td').textContent,'≈ 66.9291338583 in');
  await go($('.unit-jump a').getAttribute('href'));
  assert.equal($('.unit-profile.jumpto h2').textContent,'Centimeter');
  assert.deepEqual(errors,[]);
});
