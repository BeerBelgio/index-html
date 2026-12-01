/* UI-01b: preserve one active mode; warn before leaving an in-memory report. */
(() => {
  'use strict';
  const main = document.querySelector('.cb-main');
  if (!main) return;
  const busy = () => { const stop = document.getElementById('stop'); return !!stop && !stop.disabled; };
  const inMemory = () => {
    const report = document.getElementById('export');
    return ['serial.html', 'experiment.html'].includes(main.dataset.mode) && !!report && !report.disabled;
  };
  document.querySelector('.cb-mode-rack').addEventListener('click', event => {
    const link = event.target.closest('a.cb-mode');
    if (!link) return;
    if (busy()) {
      event.preventDefault();
      window.alert('Stop the active benchmark before changing mode.');
    } else if (inMemory() && !window.confirm('This report is held in memory. Confirm you have exported it before leaving this mode.')) {
      event.preventDefault();
    }
  });
  window.addEventListener('beforeunload', event => {
    if (busy()) { event.preventDefault(); event.returnValue = ''; }
  });
})();
/* Tooltip controls support mouse, keyboard and touch, without executing tests. */
(() => {
  'use strict';
  const close=except=>{for(const t of document.querySelectorAll('.cb-test.is-open'))if(t!==except){t.classList.remove('is-open');t.querySelector('.cb-info-toggle').setAttribute('aria-expanded','false');}};
  for(const b of document.querySelectorAll('.cb-info-toggle'))b.addEventListener('click',()=>{const t=b.closest('.cb-test'),open=!t.classList.contains('is-open');close(t);t.classList.toggle('is-open',open);b.setAttribute('aria-expanded',String(open));if(!open)b.blur();});
  document.addEventListener('click',e=>{if(!e.target.closest('.cb-test'))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();if(document.activeElement?.closest('.cb-test'))document.activeElement.blur();}});
})();
