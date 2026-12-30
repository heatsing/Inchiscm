(() => {
  'use strict';
  if (!['inchiscm.com', 'www.inchiscm.com'].includes(location.hostname)) return;
  const id = 'G-M2SG4928RK';
  const queue = window.dataLayer = window.dataLayer || [];
  if (queue.some(item => item?.[0] === 'config' && item[1] === id)) return;
  const tag = window.gtag = window.gtag || function () { queue.push(arguments); };
  tag('js', new Date());
  // The config sends the only page view. Prefilled values may occur in the URL.
  tag('config', id, {
    page_location: location.origin + location.pathname,
    page_referrer: document.referrer.split(/[?#]/)[0]
  });
  const send = (name, params) => tag('event', name, params);

  // Read only fixed controls. Never send entered values, answers or copied text.
  const units = new Set(['in', 'cm', 'mm', 'ft', 'm', 'yd', 'km', 'mi']);
  function metadata(tool) {
    if (tool.matches('.convert')) {
      const from = tool.querySelector('#fromUnit')?.value;
      const to = tool.querySelector('#toUnit')?.value;
      return units.has(from) && units.has(to) ? { from, to } : {};
    }
    const kind = tool.dataset.tool;
    return ['height', 'screen', 'fraction', 'dimensions'].includes(kind) ? { tool: kind } : {};
  }
  // One event on committing a valid edit, never per keystroke or prefill.
  document.addEventListener('change', e => {
    const tool = e.target.closest('.convert, .toolbox:not(.tb-game)');
    if (!tool || !e.target.matches('#fromVal, #toVal, .tb-field input, .toolbox input[type=range]')) return;
    if (tool.querySelector('.copy:enabled, [data-copy]:enabled')) send('converter_input', metadata(tool));
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('button, #refbody tr[data-pick]');
    if (!button || button.disabled) return;
    const tool = button.closest('.convert, .toolbox') || (button.closest('#refbody') && document.querySelector('.convert'));
    if (!tool) return;
    const params = metadata(tool);
    if (button.matches('.swap')) send('converter_swap', params);
    else if (button.matches('.copy, [data-copy]')) send('result_copy', params);
    else if (button.matches('[data-value], tr[data-pick]')) {
      send(button.dataset.value?.includes('/') ? 'converter_fraction_preset' : 'converter_preset', params);
    }
  });

  const round = document.querySelector('.tb-game [data-round]');
  if (!round) return;
  let difficulty = 'easy';
  // The quiz replaces its DOM on start, so read the level during capture.
  round.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button || button.disabled || button.hidden) return;
    if (button.matches('[data-start], [data-restart]')) {
      const level = round.querySelector('input[name=level]:checked')?.value;
      if (['easy', 'medium', 'hard'].includes(level)) difficulty = level;
      send('game_start', { difficulty });
    } else if (button.matches('[data-choice]')) {
      const progress = round.querySelector('progress');
      if (progress) send('question_answered', { difficulty, question_number: progress.value + 1 });
    } else if (button.matches('[data-score]')) send('game_share', { difficulty });
  }, true);
  // Read the final state after the quiz handler has advanced the round.
  round.addEventListener('click', e => {
    if (e.target.closest('[data-next]') && round.querySelector('.tb-final')) send('game_complete', { difficulty });
  });
})();
