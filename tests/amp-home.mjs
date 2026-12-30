import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { JSDOM } from 'jsdom';

test('AMP homepage equation and fields track both directions without repeating the parser', t=>{
  const {window}=new JSDOM(readFileSync(new URL('../out/amp.html',import.meta.url),'utf8'));
  t.after(()=>window.close());
  const doc=window.document, macros=new Map();
  const ctx={abs:Math.abs,round:Math.round};
  const evaluate=s=>runInNewContext('('+s+')',ctx);
  for(const macro of doc.querySelectorAll('amp-bind-macro')){
    const body=macro.getAttribute('expression');
    macros.set(macro.id,body);
    ctx[macro.id]=evaluate('('+macro.getAttribute('arguments')+')=>('+body+')');
  }
  // AMP expands nested macros. Two fieldText calls can exhaust its expression budget.
  function parserCount(body){
    let n=0;
    for(const [,name] of body.matchAll(/(\w+)\(/g)){
      if(name==='asLength')++n;
      else if(macros.has(name))n+=parserCount(macros.get(name));
    }
    return n;
  }
  for(const node of doc.querySelectorAll('.convert *')){
    for(const attr of node.attributes)if(attr.name.startsWith('['))assert.ok(parserCount(attr.value)<=1,attr.value);
  }
  const binding=(id,key)=>evaluate(doc.getElementById(id).getAttribute('['+key+']'));
  for(const [raw,metric,reversed,from,to,answer] of [
    ['12',false,false,'12','30.48','12 in = 30.48 cm'],
    ['1/2',false,true,'1.27','1/2','1.27 cm = 1/2 in'],
    ['1 1/2',false,false,'1 1/2','3.81','1 1/2 in = 3.81 cm'],
    ['170',true,false,'66.929134','170','66.929134 in ≈ 170 cm'],
    ['30.48',true,true,'30.48','12','30.48 cm = 12 in'],
    ['1/0',false,false,'1/0','','Enter a decimal or fraction']
  ]){
    ctx.event={value:raw};
    ctx.measure={reversed};
    const field=doc.getElementById(metric===reversed?'fromVal':'toVal');
    const action=field.getAttribute('on').split('AMP.setState(')[1].slice(0,-1);
    Object.assign(ctx.measure,evaluate(action).measure);
    assert.equal(binding('fromVal','value'),from);
    assert.equal(binding('toVal','value'),to);
    assert.equal(binding('answer','text'),answer);
  }
});
