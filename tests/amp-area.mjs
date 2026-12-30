import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(new URL('../out/'+path,import.meta.url),'utf8');

test('AMP area inputs check US grouping before normalizing and computing the result', t=>{
  const {window}=new JSDOM(read('amp/43560-square-feet-to-acres.html'));
  t.after(()=>window.close());
  const doc=window.document, context=createContext({});
  const evaluate=code=>runInContext('('+code+')',context);
  for(const macro of doc.querySelectorAll('amp-bind-macro')){
    context[macro.id]=evaluate('('+macro.getAttribute('arguments')+')=>('+macro.getAttribute('expression')+')');
  }
  const input=doc.querySelector('#amp-num');
  assert.equal(input.type,'text');
  const eventBinding=input.getAttribute('on').split('AMP.setState(')[1].slice(0,-1);
  const result=doc.querySelector('#amp-answer').getAttribute('[text]');
  const enter=value=>{
    context.event={value};
    context.qty=evaluate(eventBinding).qty;
    return evaluate(result);
  };
  for(const value of ['43,560','43560','43,560.0','4.356e4'])assert.equal(enter(value),'1 ac');
  assert.equal(enter('21,780'),'0.5 ac');
  assert.equal(enter('0'),'0 ac');
  assert.equal(enter('1,000,000.25'),enter('1000000.25'));
  for(const value of ['','-1','1,00','4,3,560','1,2345','1.2,345','1e2,000','1,000,','0,000','1,,000','x']){
    assert.equal(enter(value),'—',value);
  }
  assert.equal(enter('43,560'),'1 ac');
});
