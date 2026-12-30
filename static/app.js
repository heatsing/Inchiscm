window.measure = (() => {
  function parse(raw) {
    const s=String(raw).trim().replace(/⁄/g,'/').replace(/\s*\/\s*/g,'/').replace(/^(\d+)-(\d+\/\d+)$/,'$1 $2');
    if (/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d{1,2})?$/i.test(s)) return Number(s);
    const m=s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
    return m && Number(m[3]) ? Number(m[1]||0)+Number(m[2])/Number(m[3]) : NaN;
  }
  function fmt(v,n=6) {
    return Number.isFinite(v) ? String(Number(v.toFixed(n))) : '—';
  }
  function fraction(v,den=16) {
    const total=Math.round(v*den), whole=Math.floor(total/den), rem=total%den;
    if (!rem) return String(whole);
    const gcd=(a,b)=>b?gcd(b,a%b):a,d=gcd(rem,den);
    return (whole?whole+' ':'')+rem/d+'/'+den/d;
  }
  return {parse,fmt,fraction};
})();
(() => {
  'use strict';
  const {parse,fmt,fraction}=window.measure;
  const units={in:['Inches',25.4],cm:['Centimeters',10],mm:['Millimeters',1],ft:['Feet',304.8],m:['Meters',1000],yd:['Yards',914.4],km:['Kilometers',1e6],mi:['Miles',1609344]};
  const display=v=>v&&Math.abs(v)<.001 ? Number(v.toPrecision(9)).toString():fmt(v);
  const portable=window.INCH_PREVIEW;
  const route=p=>portable?'#'+p:p;
  function localPath(s){
    try{
      const link=new URL(s,'https://inchiscm.com/');
      if(!['inchiscm.com','www.inchiscm.com'].includes(link.hostname))return '';
      const path=link.pathname.replace(/\/+$/,'')||'/';
      const key=path.replace(/%[0-9a-f]{2}/gi,m=>m.toUpperCase());
      const target=portable.redirects[key]||portable.redirects[decodeURI(path)]||path;
      return target.includes('#')?target:target+link.hash;
    }catch{return ''}
  }
  let observer;
  function scale(el,unitA,unitB,x,y) {
    const w=Math.round(el.clientWidth||600), a=31, r=w-9, width=r-a, base=x||1;
    const factor=units[unitA][1]/units[unitB][1];
    const step=z=>{const rough=z/(w>490?9:5),exp=10**Math.floor(Math.log10(rough));return [1,2,2.5,5,10].find(n=>n*exp>=rough)*exp};
    const tick=step(base*1.05),max=Math.max(Math.ceil(base*1.05/tick)*tick,tick),end=a+width*x/max;
    const label=n=>n>1e5||n>0&&n<.001?n.toExponential(1):fmt(n,4);
    let html='<rect x="'+a+'" width="'+width+'" y="26" height="44" fill="#f1f5f2" rx="4"/><rect x="'+a+'" y="26" width="'+(end-a)+'" height="44" rx="3" fill="#c7ecd9"/>';
    for(const [unit,lim,up] of [[unitA,max,true],[unitB,max*factor,false]]){
      const major=up?tick:step(lim),count=width*major/lim>45?10:5;
      let paths='';
      for(let j=0;j<=Math.min(300,Math.floor(lim*count/major+1e-7));j++){
        const v=j*major/count, left=a+width*v/lim,big=j%count===0;
        paths+='M'+left+' '+(up?26:70)+'v'+((up?1:-1)*(big?15:j%5===0?10:5));
        if(big) html+='<text x="'+left+'" y="'+(up?17:89)+'" text-anchor="'+(r-left<18?'end':'middle')+'">'+label(v)+'</text>';
      }
      html+='<path d="M'+a+' '+(up?26:70)+'H'+r+paths+'" fill="none" stroke="#558470" stroke-width="1"/><text x="0" y="'+(up?40:65)+'" fill="#086949" font-weight="700">'+unit+'</text>';
    }
    el.innerHTML='<svg viewBox="0 0 '+w+' 98" aria-label="Scale showing '+display(x)+' '+unitA+' and '+display(y)+' '+unitB+'" role="img" font-size="12" fill="#506b5d">'+html+'<path d="M'+end+' 22V74" stroke="#08714b" stroke-width="2.3"/><circle cx="'+end+'" cy="48" r="4" fill="#08714b"/></svg>';
  }
  // A fixed URL starts with server-rendered copy. A unit change updates the
  // reference in place and never creates or indexes another URL.
  function articleController(c,body) {
    const notes=c.closest('.page').querySelector('.notes');
    const db=JSON.parse(document.getElementById('unit-data').textContent);
    const by=id=>document.getElementById(id);
    const original=Array.from(notes.querySelectorAll('.unit-profile'),node=>({
      name:node.querySelector('h2').textContent,
      parts:Array.from(node.querySelectorAll('p span'),s=>s.textContent)
    }));
    const how=by('how-heading').textContent;
    function converted(x,a,b) {
      // The reference inputs have at most two decimal places and the
      // factors have at most one. Integer remainders identify a rounded
      // tenth decimal place reliably, even for a large reverse factor.
      const numerator=Math.round(x*100)*Math.round(units[a][1]*10);
      const denominator=100*Math.round(units[b][1]*10);
      let rem=numerator%denominator;
      for(let i=0;rem && i<10;i++)rem=(rem*10)%denominator;
      const result=(numerator/denominator).toFixed(10).replace(/\.?0+$/,'');
      return (rem?'≈ ':'')+result;
    }
    const equation=(left,val,symbol)=>left+(val.startsWith('≈')?' ':' = ')+val+' '+symbol;
    return (a,b)=>{
      if(body.dataset.pair===a+'-'+b)return;
      body.dataset.pair=a+'-'+b;
      const same=a===c.dataset.src && b===c.dataset.dst;
      const profiles=[a,b].map((k,i)=>{
        if(same)return original[i];
        const item=(a==='in' && b==='km'?db.inchKm[k]:null)||db.profiles[k];
        return {name:db.profiles[k].name,parts:[item.definition,item.history,item.use]};
      });
      const [A,B]=profiles.map(t=>t.name);
      notes.querySelectorAll('.unit-profile').forEach((node,i)=>{
        node.hidden=i===1&&a===b;
        node.querySelector('h2').textContent=profiles[i].name;
        node.querySelectorAll('p span').forEach((span,j)=>span.textContent=profiles[i].parts[j]);
      });
      by('ref-heading').textContent=A+' to '+B+' Conversion Table';
      by('ref-src').textContent=A+' ['+a+']';by('ref-dst').textContent=B+' ['+b+']';
      body.replaceChildren();
      for(const x of db.values){
        const row=body.insertRow();row.dataset.pick=x;
        const head=document.createElement('th');head.scope='row';
        const btn=document.createElement('button');btn.type='button';
        btn.setAttribute('aria-label','Use '+x+' '+a);btn.textContent=x+' '+a;
        head.append(btn);row.append(head);
        row.insertCell().textContent=converted(x,a,b)+' '+b;
      }
      by('how-heading').textContent=same?how:'How to Convert '+units[a][0]+' to '+units[b][0];
      by('ref-forward').textContent=equation('1 '+a,converted(1,a,b),b);
      by('ref-reverse').textContent=equation('1 '+b,converted(1,b,a),a);
      for(const node of notes.querySelectorAll('[data-original]'))node.hidden=!same;
      const sample=by('alt-example');sample.hidden=same;
      const mult=converted(1,a,b);
      const method=mult.startsWith('≈')?'15 × '+units[a][1]+' ÷ '+units[b][1]:'15 × '+mult;
      sample.querySelector('.rule').textContent=equation('15 '+a+' = '+method,converted(15,a,b),b);
    };
  }
  function converter(c,hash){
    const by=id=>document.getElementById(id),src=by('fromUnit'),dst=by('toUnit'),x=by('fromVal'),y=by('toVal');
    const copy=c.querySelector('.copy'),out=by('answer'),body=by('refbody'),ruler=by('ruler');
    const syncArticle=articleController(c,body);
    function applyPreset(raw){
      const params=new URLSearchParams(raw);
      src.value=c.dataset.src;dst.value=c.dataset.dst;
      const marks=c.querySelector('.live-ruler');
      if(marks)marks.open=params.get('marks')==='1';
      if(Object.hasOwn(units,params.get('from')))src.value=params.get('from');
      if(Object.hasOwn(units,params.get('to')))dst.value=params.get('to');
      if(params.get('value'))x.value=params.get('value').slice(0,32);
      if(params.get('result')){y.value=params.get('result').slice(0,32);return true}
      return false;
    }
    const startReverse=applyPreset(hash);
    let current;
    function render(reverse=false){
      const a=src.value,b=dst.value,f=units[a][1]/units[b][1];
      const raw=parse(reverse?y.value:x.value),ok=Number.isFinite(raw)&&raw>=0&&raw<=1e12;
      const m=reverse?raw/f:raw,n=reverse?raw:raw*f;
      current=ok?[a,b,m,n]:null;
      (reverse?x:y).value=ok?display(reverse?m:n):'';
      for(const el of [x,y]){el.classList.toggle('long',el.value.length>8);el.classList.toggle('longer',el.value.length>12)}
      out.textContent=ok?display(m)+' '+a+(Number(display(n))===Number(n.toPrecision(14))&&Number(display(m))===Number(m.toPrecision(14))?' = ':' ≈ ')+display(n)+' '+b:'Enter a valid length';
      copy.disabled=!ok;
      syncArticle(a,b);
      const slugs={'in-cm':'inch-to-cm','cm-in':'cm-to-inch','mm-in':'mm-to-inch','in-mm':'inch-to-mm','ft-m':'feet-to-meter','m-ft':'meter-to-feet'};
      by('chartLink').href=route('/'+(slugs[a+'-'+b]||'length-conversion')+'-chart');
      for(const tr of body.rows)tr.classList.toggle('selected',ok&&Number(tr.dataset.pick)===m);
      for(const btn of c.querySelectorAll('[data-value]')){
        const active=ok&&parse(btn.dataset.value)===m;btn.classList.toggle('chosen',active);btn.setAttribute('aria-pressed',String(active))
      }
      const inch=m*units[a][1]/25.4,whole=Math.round(inch*1e5);
      by('secondary').textContent=ok?Math.floor(whole/1200000)+' ft '+fmt(whole%1200000/1e5,5)+' in':'Use a decimal, 1/2 or 1 1/2.';
      by('fraction').textContent=ok?'Nearest 1/16 in: '+fraction(inch)+'″':'';
      window.updateRuler?.(c,a,b,ok?m:NaN,ok?n:NaN,reverse);
      if(ok) scale(ruler,a,b,m,n);else ruler.innerHTML='';
    }
    x.addEventListener('input',()=>render());y.addEventListener('input',()=>render(true));
    src.onchange=dst.onchange=()=>render();
    const choose=s=>{x.value=s;render()};
    c.querySelector('.swap').onclick=()=>{
      const old=x.value;
      [src.value,dst.value]=[dst.value,src.value];
      if(!current){choose(y.value);return}
      if(parse(old)===current[2]){y.value=old;render(true)}else choose(y.value);
    };
    c.querySelector('.reset').onclick=()=>{src.value=c.dataset.src;dst.value=c.dataset.dst;choose(c.dataset.n)};
    c.querySelectorAll('[data-value]').forEach(btn=>btn.onclick=()=>choose(btn.dataset.value));
    body.onclick=e=>{const tr=e.target.closest('tr');if(tr)choose(tr.dataset.pick)};
    copy.onclick=async()=>{
      let done=false;
      try{await navigator.clipboard.writeText(out.textContent);done=true}catch{
        const range=document.createRange();range.selectNodeContents(out);const s=window.getSelection();s.removeAllRanges();s.addRange(range);
        try{done=document.execCommand('copy')}catch{}if(done)s.removeAllRanges();
      }
      copy.lastElementChild.textContent=done?'Copied':'Text selected';
      setTimeout(()=>copy.lastElementChild.textContent='Copy result',1700);
    };
    if(!portable)window.addEventListener('hashchange',()=>{
      if(!location.hash.includes('='))return;
      render(applyPreset(location.hash.slice(1)));
    });
    render(startReverse);
    if(window.ResizeObserver){observer=new ResizeObserver(()=>{if(current)scale(ruler,...current)});observer.observe(ruler)}
  }
  function init(hash=''){
    observer?.disconnect();
    const main=document.querySelector('main');
    const c=main.querySelector('.convert');
    if(c)converter(c,hash);
    window.initExtraTools?.(main);
    const input=main.querySelector('#amp-num');
    if(input){
      const ans=main.querySelector('#amp-answer'),unit=ans.textContent.split(' ').pop();
      const rest=main.querySelector('#amp-rem');
      const recalculate=()=>{
        const n=parse(input.value),i=rest?parse(rest.value):0;
        const valid=Number.isFinite(n)&&(!rest||(Number.isInteger(n)&&i>=0&&i<12));
        const result=(rest?n*12+i:n)*Number(input.closest('.single-calc').dataset.factor);
        ans.textContent=valid&&Number.isFinite(result)?display(result)+' '+unit:'—';
      };
      input.oninput=recalculate;
      if(rest)rest.oninput=recalculate;
    }
  }
  function resolve(){
    const part=location.hash.slice(1);
    if(!portable){init(part);return}
    const [p,hash='']=part.startsWith('/')?part.split('#'):['/',part];
    const target=localPath(p);
    if(target && target!==p){
      location.replace('#'+target+(hash&&!target.includes('#')?'#'+hash:''));
      return;
    }
    const item=portable.pages[p]||portable.pages['/404'];
    const main=document.querySelector('main');
    main.innerHTML=item[1];document.title=item[0]+' | Inch is CM';
    const absolute=item[4]['@graph'][0].url;
    document.querySelector('link[rel=canonical]').href=absolute;
    document.querySelector('meta[name=description]').content=item[3];
    document.querySelector('meta[property="og:description"]').content=item[3];
    document.querySelector('meta[property="og:title"]').content=document.title;
    document.querySelector('meta[property="og:url"]').content=absolute;
    document.querySelector('script[type="application/ld+json"]').textContent=JSON.stringify(item[4]);
    for(const anchor of document.querySelectorAll('.nav a'))anchor.classList.toggle('active',anchor.getAttribute('href')==='#'+item[2]);
    document.querySelector('.mobile')?.removeAttribute('open');
    init(hash);
    const jump=hash && document.getElementById(hash);
    if(jump){jump.classList.add('jumpto');jump.scrollIntoView({block:'center'})}else window.scrollTo(0,0);
  }
  function start(){
    if(!document.querySelector('main'))return;
    const menu=document.querySelector('.mobile');
    if(menu){
      document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
      document.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}
      });
    }
    const modal=document.getElementById('finder'),btn=document.getElementById('find');
    if(modal&&btn){
      const field=modal.querySelector('input'),results=document.getElementById('matches');
      if(portable)field.placeholder='Search or paste an Inch is CM URL';
      let index=portable?.index;
      const symbol=word=>Object.keys(units).find(k=>[k,units[k][0].toLowerCase(),
        k==='ft'?'foot':k==='in'?'inch':units[k][0].slice(0,-1).toLowerCase()].includes(word));
      function result(url,label){
        const l=document.createElement('a');
        l.href=route(url);l.textContent=label;l.onclick=()=>modal.close();
        results.append(l);
      }
      // Look up real result pages first. Arbitrary inputs stay in the converter.
      function measurePage(raw,a,b){
        const n=parse(raw),prefix='/'+String(n).replace('.','-')+'-';
        const endings={
          'in-cm':['inch-in-cm','inches-in-cm'],'cm-in':['cm-in-inches'],
          'in-mm':['inch-in-mm','inches-in-mm'],'mm-in':['mm-in-inches'],
          'm-ft':['meter-in-feet','meters-in-feet'],'ft-cm':['foot-to-cm','feet-to-cm','feet-in-cm']
        };
        const candidates=(endings[a+'-'+b]||[]).map(t=>prefix+t);
        if(a==='in' && ['mm','cm'].includes(b) && n>0 && n<1 && Number.isInteger(n*64)){
          const path='/fraction-'+fraction(n,64).replace('/','-')+'-inch-to-'+b;
          if(raw.includes('/'))candidates.unshift(path);else candidates.push(path);
        }
        for(const candidate of candidates){
          const hit=index?.find(([path])=>path===candidate);
          if(hit)return hit;
        }
      }
      function list(){
        results.replaceChildren();
        const query=field.value.trim();
        if(portable && /^(?:\/|https?:\/\/)/i.test(query)){
          const dest=localPath(query),item=portable.pages[dest.split('#')[0]];
          if(item){result(dest,item[0]+' · '+dest);return}
        }
        const normalized=query.toLowerCase().replace(/(\d)\s*[×x]\s*(?=\d)/g,'$1x').replace(/\s*[⁄/]\s*/g,'/');
        const terms=normalized.split(/\s+/);
        const dims=/^([1-9]\d{0,8}(?:x[1-9]\d{0,8}){1,2})\s*([a-z]+)\s+(?:to|in)\s+([a-z]+)$/.exec(normalized);
        if(dims){
          const a=symbol(dims[2]),b=symbol(dims[3]);
          if((a==='cm'&&b==='in')||(a==='in'&&b==='cm')){
            const dir=a==='cm'?'cm-to-inches':'inches-to-cm';
            const hit=index?.find(([path])=>path==='/dimensions/'+dims[1]+'-'+dir);
            if(hit)result(...hit);
            else result('/'+dir+'-dimensions#size='+dims[1]+'-'+a,dims[1].replaceAll('x',' × ')+' '+a+' to '+b);
            return;
          }
        }
        const pair=/^(?:(\d{1,9}(?:\.\d{1,9}|\/\d{1,9})?)\s*)?([a-z]+)(?:\s+(?:to|in)\s+([a-z]+))?$/.exec(normalized);
        if(pair){
          const a=symbol(pair[2]),b=pair[3]?symbol(pair[3]):pair[1]&&({cm:'in',in:'cm'})[a];
          if(a&&b&&a!==b&&(!pair[1]||Number.isFinite(parse(pair[1])))){
            const hit=pair[1]&&measurePage(pair[1],a,b);
            if(hit){result(...hit);return}
            if(a==='ft'&&b==='cm'&&!pair[1]?.includes('/')){
              result('/feet-to-cm'+(pair[1]?'#ft-'+pair[1].replace('.','-'):''),pair[1]?pair[1]+' ft to cm':'Feet to centimeters');
              return;
            }
            const value=pair[1]?encodeURIComponent(pair[1]):a==='in'&&b==='km'?'15':'1';
            const label=units[a][0]+' to '+units[b][0].toLowerCase();
            const page=index?.find(([,name])=>name.toLowerCase()===(label+' converter').toLowerCase());
            const marks=['cm-in','in-cm'].includes(a+'-'+b)?'&marks=1':'';
            const target=page?page[0]+(pair[1]?'#value='+value+marks:''):'/length-converter#from='+a+'&to='+b+'&value='+value;
            result(target,pair[1]?pair[1]+' '+a+' to '+b:label);
            if(pair[1]||page)return;
          }
        }
        for(const [url,name] of (index||[]).filter(([p,n])=>terms.every(q=>(n+' '+p).toLowerCase().includes(q))).slice(0,35)){
          result(url,name)
        }
        if(!results.children.length)results.innerHTML='<p>Try a unit, screen size or chart name.</p>';
      }
      btn.onclick=async()=>{
        modal.showModal();field.value='';field.focus();
        if(!index)try{index=await (await fetch('/assets/search.json')).json()}catch{index=[['/site-map','Browse all tools and guides']]}
        list();
      };
      field.oninput=list;field.onkeydown=e=>{if(e.key==='Enter')results.querySelector('a')?.click()};
      modal.querySelector('button').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal)modal.close()};
      document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();btn.click()}});
    }
    if(portable){
      window.addEventListener('hashchange',resolve);
      document.querySelector('.mobile nav')?.addEventListener('click',event=>{
        const link=event.target.closest('a');
        if(!link)return;
        link.closest('details').open=false;
        if(link.hash===location.hash)window.scrollTo(0,0);
      });
      document.querySelector('.skip')?.addEventListener('click',e=>{
        e.preventDefault();const main=document.querySelector('main');main.focus();main.scrollIntoView();
      });
    }
    resolve();
    if(!portable && 'serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('/sw.js').catch(()=>{});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
