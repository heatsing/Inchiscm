(() => {
  'use strict';
  // Work in fractions of an inch. Use the edited value, never the rounded output.
  // For example, half an eighth is exactly 0.15875 cm. Always break a tie upward.
  function inInches(value, unit) {
    const [mantissa, exponent='0'] = String(value).split('e');
    const [whole, decimals=''] = mantissa.split('.');
    const power = Number(exponent) - decimals.length;
    const top = BigInt(whole + decimals) * 10n ** BigInt(Math.max(0, power));
    const bottom = 10n ** BigInt(Math.max(0, -power));
    return unit === 'cm' ? [top * 50n, bottom * 127n] : [top, bottom];
  }

  function mixed(ticks, scale) {
    const whole = ticks / scale;
    let rest = ticks % scale;
    if (!rest) return whole + '″';
    while (rest % 2n === 0n) {
      rest /= 2n;
      scale /= 2n;
    }
    return (whole ? whole + ' ' : '') + rest + '/' + scale + '″';
  }

  function deviation(delta, divisor) {
    if (!delta) return 'Exact';
    // One inch is 2,540 hundredths of a millimeter. Round the magnitude half up.
    const magnitude = (delta < 0n ? -delta : delta) * 2540n;
    let digits = 2;
    let units = (magnitude + divisor / 2n) / divisor;
    if (!units) {
      // Extra precision keeps a tiny nonzero error distinguishable from exact.
      digits = 6;
      units = (magnitude * 10000n + divisor / 2n) / divisor;
      if (!units) return delta < 0n ? '<0.000001 mm short' : '<0.000001 mm over';
    }
    const amount = (Number(units) / (10 ** digits)).toFixed(digits);
    return (delta < 0n ? '−' : '+') + (digits === 2 ? amount : amount.replace(/0+$/, '')) + ' mm';
  }

  window.updateRuler = function (c, a, b, m, n, reverse=false) {
    const panel = c.querySelector('.live-ruler');
    if (!panel) return;
    const pair = (a === 'in' && b === 'cm') || (a === 'cm' && b === 'in');
    const value = reverse ? n : m;
    const show = pair && Number.isFinite(m) && Number.isFinite(n) && m >= 0 && n >= 0 && value <= 1e12;
    panel.hidden = !show;
    const label = c.querySelector('#fraction');
    if (label) label.hidden = show;
    if (!show) return;

    const [top, bottom] = inInches(value, reverse ? b : a);
    const rows = panel.querySelector('tbody').rows;
    for (let i=0; i<rows.length; i++) {
      const scale = BigInt(8 * 2 ** i);
      const ticks = (top * scale + bottom / 2n) / bottom;
      const mark = mixed(ticks, scale);
      const error = deviation(ticks * bottom - top * scale, scale * bottom);
      rows[i].cells[1].textContent = mark;
      rows[i].cells[2].textContent = error;
      if (scale === 16n) {
        panel.querySelector('summary').textContent = 'Nearest 1/16″ mark · ' + mark + ' (' + error + ')';
      }
    }
  };
})();
