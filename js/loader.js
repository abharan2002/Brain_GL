// Boot screen — simulates a short load while the renderer warms up.
// Resolves when the page is fully drawn and the user is ready.

export function runLoader({ onProgress } = {}) {
  const loader = document.getElementById('loader');
  if (!loader) return Promise.resolve();

  const fill = loader.querySelector('[data-loader-fill]');
  const pctEl = loader.querySelector('[data-loader-pct]');
  const stageEl = loader.querySelector('[data-loader-stage]');

  const stages = [
    [10,  'compiling shaders'],
    [28,  'allocating cortex'],
    [46,  'wiring synapses'],
    [64,  'priming neurons'],
    [82,  'calibrating gyri'],
    [96,  'releasing'],
    [100, 'online'],
  ];

  return new Promise((resolve) => {
    let i = 0;
    const tick = () => {
      const [pct, label] = stages[i];
      if (fill) fill.style.right = `${100 - pct}%`;
      if (pctEl) pctEl.textContent = String(pct);
      if (stageEl) stageEl.textContent = label;
      onProgress?.(pct / 100);
      i++;
      if (i < stages.length) {
        setTimeout(tick, 220 + Math.random() * 160);
      } else {
        setTimeout(() => {
          loader.classList.add('is-done');
          setTimeout(resolve, 500);
        }, 300);
      }
    };
    tick();
  });
}
