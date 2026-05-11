// Custom cursor: a dot that follows the pointer with no lag, and a ring that
// trails slightly. Picks up `data-cursor="..."` labels from hover targets.

export function initCursor() {
  const cursor = document.getElementById('cursor');
  if (!cursor) return;
  const dot = cursor.querySelector('.cursor__dot');
  const ring = cursor.querySelector('.cursor__ring');
  const label = cursor.querySelector('.cursor__label');

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let rx = x, ry = y;
  let visible = false;

  window.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    if (!visible) {
      visible = true;
      cursor.style.opacity = '1';
    }
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    cursor.style.opacity = '0';
    visible = false;
  });

  window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  window.addEventListener('pointerup',   () => cursor.classList.remove('is-down'));

  // Hover detection — delegate so injected nodes work without re-binding
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-magnet], a, button, [data-cursor]');
    if (!t) return;
    cursor.classList.add('is-hover');
    const cur = t.getAttribute('data-cursor');
    if (label) label.textContent = cur || '';
  });
  document.addEventListener('pointerout', (e) => {
    if (!e.target.closest('[data-magnet], a, button, [data-cursor]')) return;
    const next = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-magnet], a, button, [data-cursor]');
    if (next) return;
    cursor.classList.remove('is-hover');
    if (label) label.textContent = '';
  });

  // Magnet: pull magnet-marked elements slightly toward the pointer
  const magnets = document.querySelectorAll('[data-magnet]');
  magnets.forEach((m) => {
    let mx = 0, my = 0, tx = 0, ty = 0;
    const strength = 0.25;
    const onMove = (e) => {
      const r = m.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      tx = (e.clientX - cx) * strength;
      ty = (e.clientY - cy) * strength;
    };
    const onLeave = () => { tx = 0; ty = 0; };
    m.addEventListener('pointermove', onMove);
    m.addEventListener('pointerleave', onLeave);

    const tick = () => {
      mx += (tx - mx) * 0.15;
      my += (ty - my) * 0.15;
      m.style.transform = `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0)`;
      requestAnimationFrame(tick);
    };
    tick();
  });

  // Animate cursor position
  const raf = () => {
    rx += (x - rx) * 0.22;
    ry += (y - ry) * 0.22;
    if (dot) dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (ring) ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    if (label) label.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(raf);
  };
  raf();
}
