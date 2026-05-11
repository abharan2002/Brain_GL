import { BrainScene } from './brain.js';
import { initCursor } from './cursor.js';
import { runLoader } from './loader.js';
import { initScroll } from './scroll.js';

// ---- stack tiles content ----
const STACK = [
  { name: 'TypeScript',  glyph: 'TS', skill: 92, meta: 'daily driver' },
  { name: 'Go',          glyph: 'Go', skill: 88, meta: 'backends, queues' },
  { name: 'Rust',        glyph: 'Rs', skill: 70, meta: 'when speed matters' },
  { name: 'Python',      glyph: 'Py', skill: 85, meta: 'data, glue' },
  { name: 'React',       glyph: '⚛',  skill: 90, meta: 'interfaces' },
  { name: 'Three.js',    glyph: '◉',  skill: 78, meta: 'webgl, shaders' },
  { name: 'PostgreSQL',  glyph: 'pg', skill: 86, meta: 'source of truth' },
  { name: 'Redis',       glyph: 'Rd', skill: 82, meta: 'fast paths' },
  { name: 'Docker',      glyph: '∎',  skill: 80, meta: 'containers' },
  { name: 'Kubernetes',  glyph: '⎈',  skill: 68, meta: 'sometimes' },
  { name: 'GraphQL',     glyph: '◆',  skill: 76, meta: 'when it fits' },
  { name: 'GSAP',        glyph: '~',  skill: 84, meta: 'motion' },
];

function injectStackTiles() {
  const grid = document.querySelector('[data-stack-grid]');
  if (!grid) return;
  const html = STACK.map((s) => `
    <div class="stack-tile" data-skill="${s.skill}" data-cursor="${s.name.toLowerCase()}">
      <div class="stack-tile__glyph">${s.glyph}</div>
      <div class="stack-tile__name">${s.name}</div>
      <div class="stack-tile__meta">${s.meta}</div>
      <div class="stack-tile__bar"><span></span></div>
    </div>
  `).join('');
  grid.innerHTML = html;
}

// ---- HUD widgets ----
function initClock() {
  const clockEl = document.querySelector('[data-clock]');
  const uptimeEl = document.querySelector('[data-uptime]');
  const yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const start = performance.now();
  const tick = () => {
    if (clockEl) {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const ss = String(d.getSeconds()).padStart(2, '0');
      clockEl.textContent = `${hh}:${mm}:${ss} IST`;
    }
    if (uptimeEl) {
      const s = Math.floor((performance.now() - start) / 1000);
      const hh = String(Math.floor(s / 3600)).padStart(2, '0');
      const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      uptimeEl.textContent = `${hh}:${mm}:${ss}`;
    }
  };
  tick();
  setInterval(tick, 1000);
}

// ---- smooth scroll: lightweight inline implementation ----
// (Lenis-style: snap window scroll to a smoothed target using rAF.)
function initSmoothScroll() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let target = window.scrollY;
  let current = window.scrollY;
  let rafId = null;

  const onScroll = () => { target = window.scrollY; };
  window.addEventListener('scroll', onScroll, { passive: true });

  // Anchor jumps: handle <a href="#id"> smoothly via gsap if loaded
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      const y = el.getBoundingClientRect().top + window.scrollY;
      if (window.gsap) {
        window.gsap.to(window, { duration: 1.1, scrollTo: { y, autoKill: true }, ease: 'power3.inOut' });
      } else {
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    });
  });

  // We don't override native scroll position itself — the brain & ScrollTrigger
  // already smooth their own state. A real smooth scroller would require
  // hijacking layout, which we're avoiding to keep ScrollTrigger pinning correct.
}

// ---- bootstrap ----
async function boot() {
  injectStackTiles();
  initClock();
  initCursor();
  initSmoothScroll();

  // Loader runs while we kick off the scene in parallel — but we hold the
  // canvas back until the loader is done so the brain doesn't pop in early.
  const canvas = document.getElementById('brain-canvas');
  if (!canvas) return console.warn('[boot] canvas missing');

  let brain = null;
  try {
    brain = new BrainScene({ canvas });
  } catch (err) {
    console.error('[boot] brain failed:', err);
  }

  await runLoader();

  if (brain) {
    initScroll({ onProgress: (p) => brain.setScroll(p) });
    const loop = () => {
      brain.update();
      requestAnimationFrame(loop);
    };
    loop();
  } else {
    // graceful fallback: still init scroll without the brain
    initScroll();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
