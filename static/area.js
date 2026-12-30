(() => {
  'use strict';

  // Retain exact decimal and fractional inputs, including the survey-foot ratio.
  // Only the rendered values and the diagram need rounding.
  function read(raw) {
    // Strip only a fully grouped US integer. Leave misplaced commas invalid.
    const s=raw.trim().replace(/^[1-9]\d{0,2}(?:,\d{3})+(?![\d,])/,v=>v.replaceAll(',',''))
      .replace(/⁄/g,'/').replace(/\s*\/\s*/g,'/').replace(/^(\d+)-(\d+\/\d+)$/,'$1 $2');
    const ratio=/^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(s);
    if(ratio){
      const d=BigInt(ratio[3]);
      return d ? [BigInt(ratio[1]||0)*d+BigInt(ratio[2]),d] : null;
    }
    const decimal=/^(\d*)(?:\.(\d*))?(?:e([+-]?\d{1,3}))?$/i.exec(s);
    if(!decimal||!(decimal[1]||decimal[2])||Math.abs(Number(decimal[3]||0))>160)return null;
    const fraction=decimal[2]||'', power=Number(decimal[3]||0)-fraction.length;
    const n=BigInt(decimal[1]+fraction);
    return power<0 ? [n,10n**BigInt(-power)] : [n*10n**BigInt(power),1n];
  }

  function display([n,d]){
    if(!n)return ['0',true];
    const shift=10+d.toString().length-n.toString().length;
    const x=n*10n**BigInt(Math.max(shift,0)), y=d*10n**BigInt(Math.max(-shift,0));
    const step=x>=10000000000n*y?10n:1n;
    const rounded=((2n*x+step*y)/(2n*step*y))*step;
    const e=rounded.toString().length-1-shift;
    const digits=rounded.toString().replace(/0+$/,'');
    let value;
    if(e < -6 || e > 11)value=digits[0]+(digits.length>1?'.'+digits.slice(1):'')+'e'+(e>0?'+':'')+e;
    else if(e<0)value='0.'+'0'.repeat(-e-1)+digits;
    else if(digits.length<=e+1)value=digits.padEnd(e+1,'0');
    else value=digits.slice(0,e+1)+'.'+digits.slice(e+1);
    return [value,rounded*y===x];
  }

  function draw(figure,sqm,from,to){
    const root=Math.sqrt(sqm);
    const side=unit=>{
      const [n,d]=unit.ratio;
      if(unit.symbol.includes('²'))return [root/Math.sqrt(Number(n)/Number(d)),unit.symbol.replace('²','')];
      if(unit.key==='ac'||unit.key==='rood')return [root/0.3048,'ft'];
      if(unit.key==='usac')return [root*3937/1200,'US survey ft'];
      return [root,'m'];
    };
    const primary=side(from), secondary=side(to);
    const label=([v,s])=>Number(v.toPrecision(6))+' '+s;
    const a=label(primary), b=label(secondary);
    figure.hidden=false;
    const svg=figure.querySelector('svg');
    svg.toggleAttribute('hidden',!root);
    const caption=figure.querySelector('[data-sides]');
    caption.textContent=root?'Side length ≈ '+a+(a===b?'':' · '+b):'Zero area has no side length.';
    if(!root)return;
    const count=Math.round(primary[0]);
    const divisions=count>=2&&count<=12&&Math.abs(count-primary[0])<1e-9?count:10;
    let lines='';
    for(let i=1;i<divisions;i++){
      const z=128*i/divisions;
      lines+='M'+(91+z)+' 7v128M91 '+(7+z)+'h128';
    }
    figure.querySelector('[data-grid]').setAttribute('d',lines);
    for(const [key,text] of [['from',a],['to',b]]){
      const node=figure.querySelector('[data-side-'+key+']');
      node.textContent=text;
      node.setAttribute('font-size',String(Math.min(13,208/text.length)));
    }
  }

  function directory(main,units,from){
    const section=main.querySelector('#area-units'), list=section?.querySelector('[data-area-others]');
    if(!list||section.dataset.source===from.key)return;
    const title=from.name.replace(/\b[a-z]/g,s=>s.toUpperCase());
    section.querySelector('h2').textContent='Convert '+title+' to Other Area Units';
    const jump=main.querySelector('[data-directory-jump="area-units"] span');
    if(jump)jump.textContent=from.name+' to other units';
    const nodes=[];
    for(const other of units.values()){
      if(from===other)continue;
      const path='/'+from.slug+'-to-'+other.slug;
      const current=path===list.dataset.current;
      const link=document.createElement(current?'span':'a');
      if(current)link.setAttribute('aria-current','page');
      else link.setAttribute('href',(window.INCH_PREVIEW?'#':'')+path);
      link.textContent=from.name+' to '+other.name.replace(/^[A-Z](?=[a-z])/,s=>s.toLowerCase());
      nodes.push(link);
    }
    list.replaceChildren(...nodes);
    window.updatePopularDirectory?.('area',list);
    section.dataset.source=from.key;
  }

  window.initArea=(main,hash='')=>{
    const tool=main.querySelector('.area-convert');
    if(!tool)return;
    const get=s=>tool.querySelector(s);
    const src=get('#fromUnit'),dst=get('#toUnit'),x=get('#fromVal'),y=get('#toVal');
    const out=get('#answer'),figure=get('.area-figure'),copy=get('.copy');
    const units=new Map(Array.from(src.options,o=>{
      const {sqm,symbol,slug}=o.dataset;
      return [o.value,{key:o.value,symbol,slug,name:o.textContent.slice(0,-symbol.length-3),ratio:read(sqm)}];
    }));
    const buttons=tool.querySelectorAll('[data-value]');
    let reverse=false,timer;
    function render(){
      const from=units.get(src.value),to=units.get(dst.value);
      const input=reverse?y:x,output=reverse?x:y,raw=read(input.value);
      const [a,b]=from.ratio,[c,d]=to.ratio;
      directory(main,units,from);
      copy.disabled=!raw;
      clearTimeout(timer);
      copy.lastElementChild.textContent='Copy result';
      input.setAttribute('aria-invalid',String(!raw&&!!input.value));
      output.removeAttribute('aria-invalid');
      let left=null;
      if(!raw){
        output.value='';
        out.textContent=input.value.includes(',')?'Use groups of three digits, e.g. 1,000':'Enter a nonnegative area';
        figure.hidden=true;
      }else{
        const [n,m]=raw;
        left=reverse?[n*c*b,m*d*a]:raw;
        const right=reverse?raw:[n*a*d,m*b*c];
        const [first,exactX]=display(left),[second,exactY]=display(right);
        output.value=reverse?first:second;
        out.textContent=first+' '+from.symbol+(exactX&&exactY?' = ':' ≈ ')+second+' '+to.symbol;
        draw(figure,Number(left[0]*a)/Number(left[1]*b),from,to);
      }
      for(const field of [x,y]){
        field.classList.toggle('long',field.value.length>8);
        field.classList.toggle('longer',field.value.length>12);
      }
      for(const button of buttons){
        const [num,den]=read(button.dataset.value);
        const chosen=!!left&&left[0]*den===num*left[1];
        button.classList.toggle('chosen',chosen);
        button.setAttribute('aria-pressed',String(chosen));
      }
    }
    function reset(params=new URLSearchParams()){
      src.value=units.has(params.get('from'))?params.get('from'):tool.dataset.src;
      dst.value=units.has(params.get('to'))?params.get('to'):tool.dataset.dst;
      const value=params.get('value')||tool.dataset.n;
      x.value=value.length<=32&&read(value)?value:tool.dataset.n;
      reverse=false;
      render();
    }
    x.oninput=()=>{reverse=false;render()};
    y.oninput=()=>{reverse=true;render()};
    src.onchange=dst.onchange=render;
    get('.swap').onclick=()=>{
      [src.value,dst.value]=[dst.value,src.value];
      [x.value,y.value]=[y.value,x.value];
      // Keep calculating from the user's original digits even after swapping.
      reverse=!reverse;
      render();
    };
    get('.reset').onclick=()=>reset();
    for(const button of buttons)button.onclick=()=>{x.value=button.dataset.value;reverse=false;render()};
    copy.onclick=async()=>{
      const text=out.textContent;
      let done=false;
      try{await navigator.clipboard.writeText(text);done=true}catch{
        const selection=window.getSelection();
        selection.selectAllChildren(out);
        try{done=document.execCommand('copy')}catch{}
        if(done)selection.removeAllRanges();
      }
      if(text!==out.textContent)return;
      copy.lastElementChild.textContent=done?'Copied':'Text selected';
      clearTimeout(timer);
      timer=setTimeout(()=>copy.lastElementChild.textContent='Copy result',1700);
    };
    if(!window.INCH_PREVIEW)window.addEventListener('hashchange',()=>{
      if(location.hash.includes('='))reset(new URLSearchParams(location.hash.slice(1)));
    });
    reset(new URLSearchParams(hash));
  };
})();
