/* Ordinary pairs use native page links. Additional inch units can be opened
   at the current scroll position or by their permanent length-tool preset. */
(() => {
  'use strict';
  function show(link, deepLink) {
    const dialog = document.getElementById('inch-unit');
    const [a, b] = dialog.querySelectorAll('input');
    const [first, second] = dialog.querySelectorAll('label span');
    const message = dialog.querySelector('[role=status]');
    const source = dialog.querySelector('.inch-end a');
    const unit = link.textContent.split(' to ')[1];
    const factor = Number(link.dataset.factor);
    let swapped = false;
    function update(input) {
      const target = input === a ? b : a;
      const value = window.measure.parse(input.value);
      const reverse = (input === b) !== swapped;
      const result = reverse ? value / factor : value * factor;
      const valid = Number.isFinite(result) && value >= 0;
      target.value = valid ? String(Number(result.toPrecision(12))) : '';
      message.textContent = !valid && input.value.trim()
        ? 'Enter a nonnegative number or a fraction such as 3/8.' : '';
      message.hidden = !message.textContent;
      for (const field of [a,b]) field.classList.toggle('long', field.value.length > 13);
    }
    function labels() {
      first.textContent = swapped ? unit : 'Inches';
      second.textContent = swapped ? 'Inches' : unit;
      dialog.querySelector('h2').textContent = swapped ? unit + ' to Inches' : link.textContent;
    }
    function reset() {
      swapped = false;
      labels();
      a.value = '1';
      update(a);
    }
    a.oninput = () => update(a);
    b.oninput = () => update(b);
    dialog.querySelector('[data-reset]').onclick = () => { reset(); a.select(); };
    dialog.querySelector('[data-swap]').onclick = () => {
      swapped = !swapped;
      labels();
      if (message.hidden) {
        [a.value,b.value] = [b.value,a.value];
        [a.className,b.className] = [b.className,a.className];
      } else {
        a.value = '';
        update(a);
      }
    };
    dialog.querySelector('.inch-note').textContent = link.dataset.note;
    source.href = link.dataset.source;
    const host = source.hostname.replace(/^www\./,'');
    const org = host.endsWith('nist.gov') ? 'NIST' :
      host === 'unitconverters.net' ? 'UnitConverters' :
      host === 'support.microsoft.com' ? 'Microsoft' :
      host.includes('iau') || host.endsWith('rochester.edu') ? 'IAU' : host;
    source.textContent = org + ' reference ↗';
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
    dialog.onclose = () => {
      if (deepLink && location.hash.endsWith('#inch=' + link.dataset.inch)) {
        const base = location.href.slice(0, location.href.lastIndexOf('#'));
        try { history.replaceState(null, '', base); }
        catch { location.replace(base); }
      }
      if (!deepLink && link.isConnected) link.focus({preventScroll:true});
    };
    reset();
    if (!dialog.open) dialog.showModal();
    a.focus({preventScroll:true});
    a.select();
  }
  function preset() {
    const match = location.hash.match(/#inch=([a-z0-9-]+)$/);
    const link = match && document.querySelector('.length-directory [data-inch="' + match[1] + '"]');
    if (link) show(link, true);
    else document.querySelector('#inch-unit[open]')?.close();
  }
  function start() {
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const jump = event.target.closest('a[data-directory-jump]');
      if (jump) {
        const section = document.getElementById(jump.dataset.directoryJump);
        if (section) {
          event.preventDefault();
          section.scrollIntoView({block:'start'});
          section.querySelector('h2').focus({preventScroll:true});
        }
        return;
      }
      const link = event.target.closest('.length-directory a');
      if (!link) return;
      if (link.dataset.inch) {
        event.preventDefault();
        show(link, false);
      } else if (link.hash && link.pathname === location.pathname) {
        // Clicking a second preset on the same page must reveal the result.
        if (link.href === location.href) {
          event.preventDefault();
          window.dispatchEvent(new HashChangeEvent('hashchange'));
        }
        window.scrollTo(0,0);
      }
    });
    window.addEventListener('hashchange', preset);
    preset();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
