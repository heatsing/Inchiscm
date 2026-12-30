/* Old shared #inch=... links now open the same standalone page as the directory. */
(() => {
  // Static HTML is complete on first load. Update links only when a user
  // changes the source unit, preserving the same layout and real URLs.
  const groups=/*DIRECTORIES*/{};
  const route=path=>window.INCH_PREVIEW?'#'+path:path;
  window.updateLengthDirectory=source=>{
    const section=document.getElementById('inch-units');
    if (!section || section.dataset.source===source || !Object.hasOwn(groups,source)) return;
    const [name,plural,first]=groups[source];
    const jump=document.querySelector('[data-directory-jump="inch-units"] span');
    if (jump) jump.textContent=plural+' to other units';
    section.querySelector('h2').textContent='Convert '+name+' to Other Length Units';
    section.querySelectorAll('[data-others] a').forEach((a,i)=>{
      if (i<first.length){
        const [path,label,key]=first[i];
        a.setAttribute('href',route(path));
        a.textContent=label;
        if (key) a.dataset.inch=key;
        else delete a.dataset.inch;
      } else {
        const key=a.dataset.inch;
        const target=key==='nautical-league-international'
          ? (source==='in'?'Nautical League (international)':'Nautical League (int.)')
          : a.textContent.slice(a.textContent.indexOf(' to ')+4);
        a.setAttribute('href',route('/'+name.toLowerCase()+'-to-'+key));
        a.textContent=name+' to '+target;
      }
    });
    section.dataset.source=source;
  };
  function resolveLegacyUnit() {
    const match=location.hash.match(/#inch=([a-z0-9-]+)$/);
    if (!match) return;
    const link=document.querySelector('.length-directory [data-inch="'+match[1]+'"]');
    if (link) location.replace(route('/inch-to-'+match[1]));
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
