/* Each converter is scoped to its own section, with no network dependency. */
(function () {
  'use strict';
  const num = (n, digits=4) => {
    const s = window.measure.fmt(n, digits);
    return Number(String(s).replaceAll(',', '')) === 0 && n !== 0 ? n.toExponential(3) : s;
  };
  const parse = s => {
    if (!String(s).trim()) return NaN;
    const n = window.measure.parse(String(s));
    return Number.isFinite(n) && n >= 0 && n <= 1e9 ? n : NaN;
  };
  const frac = (x, d=16) => window.measure.fraction(x, d);
  const ratioText = (w,h) => {
    // Detect simple ratios before rounding individual sides such as 1/3.
    if (!Number.isInteger(w) || !Number.isInteger(h)) {
      for (let d=1; d<=1000; d++) {
        const n=Math.round(w/h*d);
        if (n>0 && Math.abs(n*h-d*w)<=4*Number.EPSILON*d*w) return n+':'+d;
      }
    }
    const a0 = Math.round(w*1e6), b0 = Math.round(h*1e6);
    let a=a0, b=b0;
    if(!a || !b) return num(w/h)+':1';
    while(b) [a,b] = [b,a%b];
    return (a0/a)+':'+(b0/a);
  };
  function footParts(cm) {
    const steps = Math.round(cm / 2.54 * 1e5);
    return [Math.floor(steps / 1200000), (steps % 1200000) / 1e5];
  }
  function parseSides(text, unit) {
    const fields = text.trim().split(/\s*[x×]\s*/i);
    if (fields.length < 2 || fields.length > 3) return null;
    const sides = fields.map(s=>{
      const suffix = /\s*(inches|inch|in|cm|centimeters?|")$/i.exec(s);
      if (suffix && (/^c/i.test(suffix[1])?'cm':'in') !== unit) return NaN;
      return parse(suffix ? s.slice(0, suffix.index) : s);
    });
    return sides.every(v=>v>0) ? sides : null;
  }
  function screenSize(diag, ratio) {
    const [x,y] = ratio.split(':').map(Number);
    const scale = diag / Math.hypot(x,y);
    return [scale*x, scale*y];
  }
  function svg(markup, width=320, height=166) {
    return `<svg viewBox="0 0 ${width} ${height}" fill="none" stroke="#137151" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">${markup}</svg>`;
  }
  function txt(x,y,content,extra='') {
    return `<text x="${x}" y="${y}" fill="#275443" stroke="none" text-anchor="middle" font-size="13" font-weight="600" ${extra}>${content}</text>`;
  }
  const line = (x,y,x2,y2,stroke='')=>`<path d="M${x},${y} L${x2},${y2}" ${stroke}/>`;
  function person(cm) {
    const max = Math.max(200, Math.ceil(cm / 40)*40), h = cm*145/max;
    let marks='';
    for (let i=0;i<=20;i++) {
      const y=152-i*7.25;
      marks+=line(164,y,i%5 ? 170 : 178,y);
      if (i%5===0) marks+=txt(225,y+4, num(i*max/20)+' cm');
    }
    return svg(marks+line(164,7,164,152)+line(60,152,178,152)+
      `<g transform="translate(112,${152-h}) scale(${h/144})" stroke="none" fill="#16815f">
        <circle cy="11" r="11"/>
        <path d="M-5 21Q-4 26-11 27Q-22 29-23 35L-27 75Q-26 82-21 78L-15 44L-14 81L-11 141Q-9 145-3 143L-1 86H1L3 143Q9 145 11 141L14 81L15 44L21 78Q26 82 27 75L23 35Q22 29 11 27Q4 26 5 21Z"/>
      </g>`+line(73,152-h,171,152-h,'stroke-dasharray="4 3" stroke="#f78b57"')+
      `<circle cx="164" cy="${152-h}" r="3" fill="#f78b57" stroke="none"/>`);
  }
  function box(sides, unit) {
    const [a,b,c=0]=sides, rect = sides.length===2;
    const factor = Math.min(200 / (a + (rect ? 0 : .58*b)), 111 / (rect? b : c+.35*b));
    const w=a*factor, h=(rect?b:c)*factor, dx=rect?0:.58*b*factor, dy=rect?0:.35*b*factor;
    const x=(320-w-dx)/2, y=(159-h+dy)/2;
    let drawing=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#d1efde"/>`;
    if (!rect) drawing+=`<path d="M${x},${y}l${dx},-${dy}h${w}l-${dx},${dy}Z" fill="#fff"/><path d="M${x+w},${y}l${dx},-${dy}v${h}l-${dx},${dy}Z" fill="#a6ddbf"/>`;
    drawing+=txt(x+w/2,y+h+19,num(a,2)+' '+unit);
    drawing+=txt(0,0,num(rect?b:c,2)+' '+unit,`transform="translate(${x-10} ${y+h/2}) rotate(-90)"`);
    if (!rect) drawing+=txt(x+w+dx/2,y-dy-9,num(b,2)+' '+unit);
    return svg(drawing);
  }
  function displays(a,b) {
    const [w,h] = a, [u,v] = b || [0,0], scale=Math.min(226/Math.max(w,u),117/Math.max(h,v));
    const pane=(x,y,other)=>`<rect x="${160-x*scale/2}" y="${78-y*scale/2}" width="${x*scale}" height="${y*scale}" rx="3" ${other?'stroke="#d36826" stroke-dasharray="6 3"':'fill="#bce8d0" stroke-width="3"'}/>`;
    let draw=pane(w,h,false);
    if(b) draw+=pane(u,v,true)+txt(160,158,'Solid A   ·   Dashed B');
    else draw+=line(160-w*scale/2,78+h*scale/2,160+w*scale/2,78-h*scale/2,'stroke-dasharray="4 3"')+
      txt(160,157,num(w*2.54,2)+' cm') + txt(0,0,num(h*2.54,2)+' cm',`transform="translate(${149-w*scale/2},78) rotate(-90)"`);
    return svg(draw);
  }
  function ruler(n, divisions, question=false) {
    const low=Math.floor(n), ticks=Math.round((n-low)*divisions);
    let body=`<rect x="14" y="26" width="332" height="59" fill="#fff" rx="4" stroke="#84bc9f"/>`;
    for(let i=0;i<=divisions;i++) {
      const x=28+i*304/divisions;
      let length = (i===0 || i===divisions)? 35:i*2%divisions===0?28:i*4%divisions===0?22:i*8%divisions===0?16:11;
      body+=line(x,26,x,26+length);
    }
    const px=28+ticks*304/divisions;
    body+=txt(28,77,low)+txt(332,77,(low+1)+'″');
    body+=`<path d="M${px-6} 8h12l-6 10Z" stroke="#c65421" fill="#c65421"/>`+line(px,18,px,63,'stroke="#d36127" stroke-width="2.4"');
    if(!question) body+=txt(180,76,'1/'+divisions+' in divisions');
    return svg(body,360,100);
  }
  async function copy(text, status) {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent='Copied.';
    } catch {
      const input=document.createElement('textarea');
      input.value=text;
      input.readOnly=true;
      input.setAttribute('aria-label','Select and copy');
      status.replaceChildren(input);
      input.select();
      try { if(document.execCommand('copy')) status.textContent='Copied.'; } catch {}
    }
  }
  function fragment() {
    const hash=location.hash;
    if(hash.startsWith('#/')&&!hash.includes('#',1))return '';
    try { return decodeURIComponent(hash.slice(hash.lastIndexOf('#')+1)); } catch {return ''}
  }
  function setup(el, reset=false) {
    const kind=el.dataset.tool, path=el.dataset.toolpath;
    const query=selector=>el.querySelector(selector);
    const all=selector=>Array.from(el.querySelectorAll(selector));
    const field=name=>query('[name="'+name+'"]');
    const val=name=>parse(field(name).value);
    const set=(name, value)=>{field(name).value=value};
    const caption=query('.tb-caption'), output=query('.tb-output strong'), details=query('.tb-equation');
    const figure=query('.tb-figure'), status=query('.tb-status'), copyBtn=query('[data-copy]'), link=query('[data-link]');
    const base=el.innerHTML;
    const initialMode=query('[data-mode][aria-pressed=true]')?.dataset.mode;
    const hint=query('.tb-hint'), initialHint=hint?.textContent;
    let mode=initialMode, share='', full='';
    // Switching the view must not turn rounded display fields into new inputs.
    let heightSource=mode, originalSize=null, depth=null;
    const panel=query('.tb-panel');
    const defaults={in:{2:[8,10],3:[22,14,9]},cm:{2:[20,30],3:[55.88,35.56,22.86]}};
    function result(label, text, note, chart, data='') {
      caption.textContent=label; output.textContent=text; details.textContent=note;
      if (chart !== undefined) figure.innerHTML=chart;
      share=data; link.hidden=!share;
      copyBtn.disabled=false; panel.classList.remove('tb-invalid');
      full=text+'\n'+note;
    }
    function invalid(message) {
      result('Check your values','—',message,'');
      copyBtn.disabled=true;
      panel.classList.add('tb-invalid');
    }
    function change(modeName) {
      mode=modeName;
      all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
      all('[data-modes]').forEach(row=>row.hidden=!row.dataset.modes.split(' ').includes(mode));
      if(kind==='screen') field('ratio').closest('label').hidden=mode==='ppi';
    }
    function assign(sides) {
      change(String(sides.length));
      sides.forEach((v,i)=>set('side'+i,v));
    }
    function height(target) {
      if(target)heightSource=mode;
      query('[aria-invalid="true"]')?.removeAttribute('aria-invalid');
      function reject(name,message){
        field(name).setAttribute('aria-invalid','true');
        invalid(message);
      }
      const ftMode=mode==='ft';
      if(hint)hint.textContent=mode===initialMode ? initialHint : ftMode
        ? 'Half inches work too. Type 6 1/2 or 6.5 in the inches field.'
        : 'For a height of 1.75 meters, enter 175 centimeters.';
      window.updateLengthDirectory?.(mode);
      const feet=val('feet'), inches=val('inches');
      const fromFeet=heightSource==='ft';
      if(fromFeet && !(feet>=0))return reject('feet','Enter a nonnegative number of feet.');
      if(fromFeet && !(inches>=0 && inches<12))return reject('inches','Enter inches from 0 up to, but not including, 12. For 12 inches, add one foot and enter 0 inches.');
      const cm=fromFeet?(feet*12+inches)*2.54:val('cm');
      if (!(cm>=0 && cm<=1e9)) return fromFeet
        ? reject('feet','Enter a smaller height in feet.')
        : reject('cm','Enter a valid height in centimeters.');
      const [ft,inch]=footParts(cm);
      if(fromFeet) set('cm',Number(cm.toFixed(8)));
      else {set('feet',ft);set('inches',inch)}
      const parts=num(ft)+' ft '+num(inch,5)+' in', metric=num(cm,6)+' cm';
      result(ftMode?'Height in centimeters':'Feet and inches', ftMode?metric:parts,
        (ftMode?parts:metric)+'  ·  '+num(cm/100,6)+' m  ·  '+num(cm/2.54,5)+' in',person(cm));
    }
    function dimensions(target) {
      const unit=field('direction').value, to=unit==='in'?'cm':'in';
      window.updateLengthDirectory?.(unit);
      const pasted=field('pasted');
      if(target?.name?.startsWith('side'))pasted.value='';
      // An unmatched paste is pending until the user selects its unit. A valid
      // measurement is converted from its source on both input and change events.
      if(target && target!==field('direction'))originalSize=null;
      let error='';
      if(!originalSize && pasted.value.trim()){
        const sides=parseSides(pasted.value,unit);
        if(sides) assign(sides);
        else error=parseSides(pasted.value,to)
          ? 'Select '+(to==='cm'?'Centimeters to inches':'Inches to centimeters')+' to use the pasted size.'
          : 'Use two or three positive values in the same unit, separated by ×.';
      }
      if(!originalSize && !error){
        const raw=Array.from({length:+mode},(_,i)=>field('side'+i).value);
        const sides=raw.map(parse);
        if(sides.every(v=>v>0)){
          const converted=sides.map(v=>unit==='in'?v*2.54:v/2.54);
          // A flat view hides the third side. Keep its source precision even if
          // the first two sides are edited after changing units in flat mode.
          if(mode==='3')depth={unit,raw:raw[2],value:sides[2],other:converted[2]};
          originalSize={unit,raw,sides,converted,text:pasted.value,pastedMode:mode};
        } else error='Enter a positive measurement for every side.';
      }
      const labels=mode==='2'?['Width','Height']:['Length','Width','Height'];
      if(hint)hint.textContent=mode==='2'
        ? 'For a flat print, paste two sides, such as '+(unit==='cm'?'20 × 30 cm.':'8 × 10 in.')
        : 'For a box, paste three sides, such as '+(unit==='cm'?'40 × 30 × 25 cm.':'22 × 14 × 9 in.');
      [0,1,2].forEach(i=>{
        const input=field('side'+i), label=input.closest('label');
        label.hidden=i>=labels.length;
        if(!label.hidden){
          label.firstElementChild.textContent=labels[i];
          label.querySelector('i').textContent=unit;
          input.setAttribute('aria-label',labels[i]+' '+unit);
        }
      });
      if(error)return invalid(error);
      const original=unit===originalSize.unit;
      const {sides,converted}=originalSize;
      const a=(original?sides:converted).slice(0,2);
      const b=(original?converted:sides).slice(0,2);
      const fields=original?originalSize.raw.slice(0,2):a.map(v=>num(v,9));
      if(mode==='3'){
        const same=unit===depth.unit;
        a.push(same?depth.value:depth.other);
        b.push(same?depth.other:depth.value);
        fields.push(same?depth.raw:num(depth.other,9));
      }
      if(!target || target===field('direction')){
        fields.forEach((value,i)=>set('side'+i,value));
        pasted.value=originalSize.text && mode===originalSize.pastedMode
          ? (original?originalSize.text:fields.join(' × ')+' '+unit) : '';
      }
      const volume=v=>v.reduce((p,q)=>p*q,1);
      const extra=mode==='2'?('Area '+num(volume(b))+' '+to+'²  ·  Ratio '+ratioText(...sides)):
        ('Volume '+num(volume(b))+' '+to+'³  ·  '+num(volume(unit==='cm'?a:b)/1000,4)+' L');
      const size=v=>v.map(n=>num(n,5)).join(' × ');
      result(mode==='2'?'Width × height':'Length × width × height',size(b)+' '+to,extra,box(b,to),
             'size='+a.map(v=>Number(v.toFixed(9))).join('x')+'-'+unit);
      full=size(a)+' '+unit+' = '+full;
    }
    function screen() {
      const diag=val('diag'), ratio=field('ratio').value;
      if(mode==='diagonal'){
        const w=val('width'),h=val('height'),k=field('unit').value==='cm'?2.54:1;
        if(!(w>0&&h>0))return invalid('Enter positive values for both sides.');
        const d=Math.hypot(w,h)/k;
        return result('Screen diagonal',num(d*2.54,2)+' cm',num(d,2)+' in  ·  '+num(w*h*(2.54/k)**2,2)+' cm²',displays([w/k,h/k]));
      }
      if(mode==='ppi'||mode==='ratio'){
        const w=val('pxw'),h=val('pxh');
        if(![w,h].every(n=>n>0&&Number.isSafeInteger(n)))return invalid('Pixel counts must be positive whole numbers.');
        const ratio=ratioText(w,h);
        if(mode==='ratio'){
          const approx=num(w/h,4)+' to 1';
          return result('Aspect ratio',ratio,w+' × '+h+' px  ·  '+approx,
            svg(`<rect x="${160-w/Math.max(w,h)*62}" y="${81-h/Math.max(w,h)*62}" width="${w/Math.max(w,h)*124}" height="${h/Math.max(w,h)*124}" fill="#bce8d0" rx="2"/>`));
        }
        if(!(diag>0))return invalid('Enter a positive diagonal.');
        const ppi=Math.hypot(w,h)/diag;
        return result('Pixel density',num(ppi,2)+' PPI',ratio+'  ·  '+num(25.4/ppi,4)+' mm pixel pitch',displays(screenSize(diag,ratio)));
      }
      if(!(diag>0))return invalid('Enter a positive screen diagonal.');
      const a=screenSize(diag,ratio);
      const pair=(s,k)=>s.map(v=>num(v*k,2)).join(' × '),metric=s=>pair(s,2.54)+' cm';
      if(mode==='compare'){
        const d=val('diag2'),r=field('ratio2').value;
        if(!(d>0))return invalid('Enter a positive second diagonal.');
        const b=screenSize(d,r),diff=b[0]*b[1]/(a[0]*a[1])*100-100;
        const headline=Math.abs(diff)<1e-9?'Same area':num(Math.abs(diff),2)+'% '+(diff>0?'larger':'smaller');
        return result('B compared with A by area',headline, 'A   '+metric(a)+'\nB   '+metric(b),displays(a,b),
          `compare=${diag},${ratio};${d},${r}`);
      }
      let label='Visible width × height', answer=metric(a), explanation=pair(a,1)+' in  ·  '+num(a[0]*a[1]*2.54**2,2)+' cm²';
      if(path.includes('screen-width-')||path.includes('screen-height-')){
        const i=path.includes('width')?0:1;
        label='Visible '+(i?'height':'width');
        answer=num(a[i]*2.54,2)+' cm';
        explanation=num(a[i],2)+' in  ·  Full panel '+metric(a);
      }
      result(label,answer,explanation,displays(a),'screen='+diag+','+ratio);
    }
    function fractionText(v, den) {
      const diff=Math.round(v*den)/den-v;
      const reverse=path.startsWith('/fractions-to-'),exact=Math.abs(diff)<1e-10;
      const fraction=frac(v,den)+' in',decimal=num(v,7)+' in';
      const over=exact?'':'\nMark is '+num(Math.abs(diff)*25.4,5)+' mm '+(diff>0?'above':'below')+' the input.';
      const unit=el.dataset.fractionUnit, mm=num(v*25.4,6)+' mm', cm=num(v*2.54,unit?7:6)+' cm';
      if(unit){
        const metric=unit==='mm';
        return [metric?'Millimeters':'Centimeters',metric?mm:cm,
          'Ruler '+fraction+'  ·  '+decimal+'  ·  '+(metric?cm:mm)+over];
      }
      return [reverse?'Decimal inches':exact?'Exact fraction':'Nearest ruler mark',reverse?decimal:fraction,
        (reverse?'Ruler '+fraction:decimal)+'  ·  '+mm+'  ·  '+cm+over];
    }
    function fraction() {
      const v=val('fraction'), den=val('denominator');
      if(!(v>=0))return invalid('Enter a valid measurement, such as 3/8 or 1 3/8.');
      const closest=Math.round(v*den)/den, fraction=frac(v,den)+' in';
      result(...fractionText(v,den),
        `<div class="tb-ruler">${ruler(closest,den)}<input type="range" min="0" max="${den}" step="1" value="${Math.round((closest%1)*den)}" aria-label="Ruler mark" aria-valuetext="${fraction}" data-base="${Math.floor(closest)}"></div>`);
    }
    function update(target) {
      status.textContent='';
      ({height, dimensions, screen, fraction})[kind](target);
    }
    function restore() {
      const ref=fragment();
      if(kind==='height'){
        const m=/^ft-(\d+)(?:-(\d+))?$/.exec(ref);
        const height=/^height=(\d+)ft(\d+(?:\.\d+)?)in$/.exec(ref);
        const metric=/^(cm|m)=(\d+(?:\.\d+)?)$/.exec(ref);
        if(m){
          change('ft');set('feet',m[1]+(m[2]?'.'+m[2]:''));set('inches',0);
        } else if(height) {
          change('ft');set('feet',height[1]);set('inches',height[2]);
        } else if(metric) {
          change('cm');set('cm',Number((Number(metric[2])*(metric[1]==='m'?100:1)).toFixed(8)));
        }
        if(m || height || metric)heightSource=mode;
      }
      if(kind==='fraction'){
        const m=/^in=([0-9./ ]+)$/.exec(ref);
        if(m && parse(m[1])>=0)set('fraction',m[1]);
      }
      if(kind==='dimensions'){
        const m=/^size=([0-9.]+(?:x[0-9.]+){1,2})-(in|cm)$/.exec(ref);
        const sides=m && parseSides(m[1],m[2]);
        if(sides || ref==='2d' || ref==='3d'){
          originalSize=null;
          depth=null;
          if(sides)set('direction',m[2]);
          set('pasted','');assign(sides || defaults[field('direction').value][ref[0]]);
        }
      }
      if(kind==='screen'){
        const pixels=/^ratio=([1-9]\d{0,8})x([1-9]\d{0,8})$/i.exec(ref);
        if(pixels){
          change('ratio');set('pxw',pixels[1]);set('pxh',pixels[2]);
        }
        const single=/^screen=(\d+(?:\.\d+)?),(\d+:\d+)$/.exec(ref);
        if(single && parse(single[1])>0 && Array.from(field('ratio').options).some(o=>o.value===single[2])) {
          change('size');set('diag',single[1]);set('ratio',single[2]);
        }
        const m=/^compare=([0-9.]+),(\d+:\d+);([0-9.]+),(\d+:\d+)$/.exec(ref);
        if(['size','ppi','compare','diagonal','ratio'].includes(ref))change(ref);
        if(m && [m[2],m[4]].every(r=>Array.from(field('ratio').options).some(o=>o.value===r)) && parse(m[1])>0 && parse(m[3])>0){
          change('compare');set('diag',m[1]);set('diag2',m[3]);set('ratio',m[2]);set('ratio2',m[4]);
        }
      }
      update();
    }
    el.addEventListener('change',e=>{if(e.target.tagName==='SELECT')update(e.target)});
    el.addEventListener('input',e=>{
      if(e.target.type==='range'){
        // Keep the input mounted while dragging, including when reaching the last mark.
        const slider=e.target;
        const numTicks=val('denominator');
        const v=Number(slider.dataset.base)+Number(slider.value)/numTicks;
        set('fraction',el.dataset.fractionUnit?frac(v,numTicks):v);
        const old=figure.querySelector('.tb-ruler');
        const x=28+Number(slider.value)*304/numTicks;
        const ymark=old.querySelector('svg path[fill="#c65421"]');
        ymark.setAttribute('d',`M${x-6} 8h12l-6 10Z`);
        ymark.nextElementSibling.setAttribute('d',`M${x},18 L${x},63`);
        slider.setAttribute('aria-valuetext',frac(v,numTicks)+' in');
        result(...fractionText(v,numTicks));
        status.textContent='';
      } else if (e.target.matches('input[type="text"],select'))update(e.target);
    });
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if (!b) return;
      if(b.dataset.mode) {
        if (mode===b.dataset.mode) return;
        if(kind==='height' && query('[aria-invalid="true"]')){
          query('[aria-invalid="true"]').focus();
          return;
        }
        if(kind==='dimensions' && !originalSize){
          const bad=field('pasted').value.trim() ? field('pasted') :
            all('input[name^="side"]').find(input=>!(parse(input.value)>0));
          bad?.focus();
          return;
        }
        if(kind==='dimensions' && b.dataset.mode==='3' && !depth) {
          const unit=field('direction').value,value=defaults[unit][3][2];
          depth={unit,raw:String(value),value,other:defaults[unit==='in'?'cm':'in'][3][2]};
        }
        change(b.dataset.mode);
        update();
      } else if(b===copyBtn) copy(full,status);
      else if(b===link && share){
        const root=location.href.split('#')[0]+(location.hash.startsWith('#/')?'#'+path:'');
        copy(root+'#'+share,status);
      } else if(b.hasAttribute('data-reset')){
        const fresh=el.cloneNode(false);
        fresh.innerHTML=base;
        el.replaceWith(fresh); active.set(fresh,setup(fresh,true));
        fresh.querySelector('input:not([hidden]),button')?.focus({preventScroll:true});
      }
    });
    if(mode)change(mode);
    if(reset)update(); else restore();
    return restore;
  }

  function shuffle(items) {
    const out=items.slice();
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [out[j],out[i]]=[out[i],out[j]];
    }
    return out;
  }
  function rounds(level) {
    const rows=[];
    function question(prompt, answer, other, why, art='') {
      rows.push({prompt,answer,options:shuffle([answer,...other]),why,art});
    }
    function lengths(input,n,back=false){
      shuffle(input).slice(0,n).forEach(raw=>{
        const v=parse(raw),result=back?v/2.54:v*2.54;
        const display=r=>num(r,back?2:6)+(back?' in':' cm');
        const d=result>=10?.75:result>=1?.25:.05;
        const answer=display(result);
        const prompt=back?`Convert ${raw} cm to inches. Round to two decimal places if needed.`:`How many centimeters is ${raw} in?`;
        const sign=back && Math.abs(result-Number(result.toFixed(2)))>1e-9?'≈':'=';
        question(prompt,answer,[-1,1,2].map(i=>display(result+i*d)),`${num(v,6)} ${back?'÷':'×'} 2.54 ${sign} ${answer}.`);
      });
    }
    if(level==='easy'){
      lengths([2,3,4,5,6,8,10,12,15,18,24,30,36,40,48],5);
      lengths([5,8,10,12,15,20,25,30,40,50,60,75,100,127],5,true);
    } else if(level==='medium') {
      lengths([1.2,2.5,3.4,4.75,5.2,6.5,7.25,8.4,9.5,10.75,11.6,12.5,13.3,15.6],5);
      lengths(['1/2','1/4','3/4','3/8','5/8'],5);
    } else {
      lengths(['1/16','3/16','5/16','7/16','9/16','11/16','13/16','15/16'],3);
      lengths(['1 1/16','1 3/4','2 3/16','2 5/8','3 3/8','4 1/4','5 7/16','6 13/16'],3);
      shuffle([2,3,5,7,9,11,13,14,15]).slice(0,2).forEach(t=>{
        const first=Math.min(12,t-1), pick=n=>frac(n/16)+' in';
        question('What measurement does the ruler show?',pick(t),[first,first+1,first+2,first+3].filter(x=>x!==t).map(pick),
          `Count ${t} divisions of 1/16 inch to get ${pick(t)}.`,ruler(t/16,16,true));
      });
      shuffle([['photo',4,6],['frame',8,10],['sheet',8.5,11],['canvas',12,16],['poster',18,24],['door',15,22]]).slice(0,2).forEach(([object,w,h])=>{
        const side=(a,b)=>num(a)+' × '+num(b)+' cm';
        const answer=side(w*2.54,h*2.54);
        question(`A ${object} measures ${w} × ${h} inches. What is the size in centimeters?`,answer,
          [side(w,h),side(h*2.54,w*2.54),side(w*2.54,h)],`Multiply both sides by 2.54, keeping their order. The result is ${answer}.`);
      });
    }
    return shuffle(rows);
  }
  function play(el) {
    const stage=el.querySelector('[data-round]'),intro=stage.innerHTML;
    let level,items,pos,answer,correct,streak,best,errors,started,timer,score;
    const time=()=>{
      const sec=Math.floor((Date.now()-started)/1000);
      return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    };
    const focusHeading=()=>{
      const heading=stage.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});
    };
    function draw(){
      const q=items[pos];
      answer=null;
      stage.innerHTML=`<div class="tb-summary"><span>Question ${pos+1} of 10</span><span>${correct*100} pts</span><span role="timer">${time()}</span></div>
        <progress max="10" value="${pos}" aria-label="Quiz progress"></progress>
        <h2>${q.prompt}</h2>${q.art}
        <div class="tb-answers">${q.options.map((s,i)=>`<button type="button" data-choice="${i}">${s}</button>`).join('')}</div>
        <div role="status"></div>
        <div class="tb-actions"><button type="button" class="tb-primary" data-next hidden>${pos===9?'See results':'Next question'}</button>
        <button type="button" data-restart>Restart round</button><button type="button" data-leave>Change level</button></div>`;
      focusHeading();
    }
    function start(){
      clearInterval(timer);
      items=rounds(level);
      pos=correct=streak=best=0;errors=[];started=Date.now();
      draw();
      timer=setInterval(()=>{
        const clock=stage.querySelector('[role=timer]');
        if(!clock||!el.isConnected)clearInterval(timer);
        else clock.textContent=time();
      },500);
    }
    stage.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(!b) return;
      if(b.hasAttribute('data-start')){level=stage.querySelector('input:checked').value;start()}
      else if(b.hasAttribute('data-restart'))start();
      else if(b.hasAttribute('data-leave')){clearInterval(timer);stage.innerHTML=intro;focusHeading()}
      else if(b.hasAttribute('data-choice')&&answer===null){
        const q=items[pos];
        answer=q.options[+b.dataset.choice];
        const right=answer===q.answer;
        if(right){correct++;streak++;best=Math.max(streak,best)}else{errors.push({q,answer});streak=0}
        stage.querySelectorAll('[data-choice]').forEach(t=>{
          t.disabled=true;
          if(t.textContent===q.answer)t.dataset.check='yes';
          else if(t===b)t.dataset.check='no';
        });
        stage.querySelector('progress').value=pos+1;
        stage.querySelector('.tb-summary span:nth-child(2)').textContent=(correct*100)+' pts';
        stage.querySelector('[role=status]').textContent=(right?'Correct. ':'Not quite. ')+q.why;
        const next=stage.querySelector('[data-next]');next.hidden=false;next.focus({preventScroll:true});
      } else if (b.hasAttribute('data-next')&&answer!==null){
        pos++;
        if(pos<items.length){draw();return}
        clearInterval(timer);
        score=`I scored ${correct*100} / 1,000 on the Inch & CM Challenge (${level}) with ${correct}/10 correct in ${time()}.`;
        stage.innerHTML=`<h2>${correct===10?'Perfect round!':'Round complete'}</h2>
          <div class="tb-final">${correct*100} / 1,000 points</div>
          <div class="tb-summary"><span>${correct}/10 correct</span><span>Best streak ${best}</span><span>${time()}</span></div>
          <div class="tb-actions"><button type="button" class="tb-primary" data-restart>Play again</button>
          <button type="button" data-leave>Change level</button><button type="button" data-score>Copy score</button></div>
          <div class="tb-status" role="status"></div>
          ${errors.length?`<details><summary>Review mistakes (${errors.length})</summary>${errors.map(({q,answer})=>`<p><b>${q.prompt}</b></p>${q.art}<p>Your answer was ${answer}. ${q.why}</p>`).join('')}</details>`:''}`;
        focusHeading();
      } else if(b.hasAttribute('data-score'))copy(score,stage.querySelector('.tb-status'));
    });
  }
  const active=new WeakMap();
  function init(root=document) {
    root.querySelectorAll('.toolbox[data-tool]').forEach(el=>{
      if(active.has(el))return;
      if(el.dataset.tool==='game') {play(el);active.set(el,null)}
      else active.set(el,setup(el));
    });
  }
  window.initExtraTools=init;
  // The portable router replaces the whole page and initializes the new tool itself.
  if(!window.INCH_PREVIEW)window.addEventListener('hashchange',()=>{
    document.querySelectorAll('.toolbox[data-tool]').forEach(el=>active.get(el)?.());
  });
})();
