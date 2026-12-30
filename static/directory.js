/* Old shared #inch=... links now open the same standalone page as the directory. */
(() => {
  // Static HTML is complete on first load. Update links only when a user
  // changes the source unit, preserving the same layout and real URLs.
  const groups=/*DIRECTORIES*/{};
  const popular=/*POPULAR*/{};
  const route=path=>window.INCH_PREVIEW?'#'+path:path;
  // A source change can both hide and restore popular pairs. Start from the
  // shared catalog, keeping the server-rendered order and the homepage lists.
  window.updatePopularDirectory=(kind,list)=>{
    const {current,reverse}=list.dataset;
    if(current==='/' || !popular[kind])return;
    const target=document.querySelector(kind==='area'?'[data-area-popular]':'[data-popular]');
    if(!target)return;
    const shown=new Set(Array.from(list.querySelectorAll('a'),a=>a.getAttribute('href')));
    const nodes=[];
    for(const [path,label] of popular[kind]){
      if(path===current || path===reverse || shown.has(route(path)))continue;
      const link=document.createElement('a');
      link.setAttribute('href',route(path));
      link.textContent=label;
      nodes.push(link);
    }
    target.replaceChildren(...nodes);
  };
  window.updateLengthDirectory=source=>{
    const section=document.getElementById('inch-units');
    if (!section || section.dataset.source===source || !Object.hasOwn(groups,source)) return;
    const [name,plural,first]=groups[source];
    const jump=document.querySelector('[data-directory-jump="inch-units"] span');
    if (jump) jump.textContent=plural+' to other units';
    section.querySelector('h2').textContent='Convert '+name+' to Other Length Units';
    const list=section.querySelector('[data-others]');
    const nodes=Array.from(list.children,(a,i)=>{
      let path,label,key;
      if (i<first.length){
        [path,label,key]=first[i];
      } else {
        key=a.dataset.inch;
        const target=key==='nautical-league-international'
          ? (source==='in'?'Nautical League (international)':'Nautical League (int.)')
          : a.textContent.slice(a.textContent.indexOf(' to ')+4);
        path='/'+name.toLowerCase()+'-to-'+key;
        label=name+' to '+target;
      }
      const current=path===list.dataset.current;
      const node=document.createElement(current?'span':'a');
      if(current)node.setAttribute('aria-current','page');
      else node.setAttribute('href',route(path));
      if(key)node.dataset.inch=key;
      node.textContent=label;
      return node;
    });
    list.replaceChildren(...nodes);
    section.dataset.source=source;
    window.updatePopularDirectory('length',list);
  };
  function resolveLegacyUnit() {
    const match=location.hash.match(/#inch=([a-z0-9-]+)$/);
    if (!match) return;
    const link=document.querySelector('.length-directory [data-inch="'+match[1]+'"]');
    if (link && link.hasAttribute('href')) location.replace(route('/inch-to-'+match[1]));
  }
  function start() {
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const jump=event.target.closest('a[data-directory-jump]');
      if (!jump) return;
      const section=document.getElementById(jump.dataset.directoryJump);
      if (!section) return;
      event.preventDefault();
      section.scrollIntoView({block:'start'});
      section.querySelector('h2').focus({preventScroll:true});
    });
    window.addEventListener('hashchange',resolveLegacyUnit);
    resolveLegacyUnit();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);
  else start();
})();
