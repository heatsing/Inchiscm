/* Old shared #inch=... links now open the same standalone page as the directory. */
(() => {
  function resolveLegacyUnit() {
    const match=location.hash.match(/#inch=([a-z0-9-]+)$/);
    if (!match) return;
    const link=document.querySelector('.length-directory [data-inch="'+match[1]+'"]');
    if (link) location.replace(link.getAttribute('href'));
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
