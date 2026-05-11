// Scroll & section animations. Uses GSAP + ScrollTrigger loaded via classic
// script tags in index.html. Drives reveals, split text, and pipes scroll
// progress into the brain scene.

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;

if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

function splitText(el) {
  // wrap every word and every char in spans so we can animate per-char.
  // skip if already split.
  if (el.dataset.splitDone === '1') return;
  const text = el.textContent;
  el.textContent = '';
  const frag = document.createDocumentFragment();
  const words = text.split(/(\s+)/);
  for (const w of words) {
    if (/^\s+$/.test(w)) {
      frag.appendChild(document.createTextNode(w));
      continue;
    }
    const word = document.createElement('span');
    word.className = 'word';
    for (const ch of [...w]) {
      const c = document.createElement('span');
      c.className = 'char';
      c.textContent = ch;
      word.appendChild(c);
    }
    frag.appendChild(word);
  }
  el.appendChild(frag);
  el.dataset.splitDone = '1';
  // make the wrapper visible — chars stay hidden via their own translateY rule
  // until the timeline / ScrollTrigger pulls them up.
  el.classList.add('is-split');
}

export function initScroll({ onProgress } = {}) {
  if (!gsap) return console.warn('[scroll] gsap missing');

  // ---- split text targets ----
  document.querySelectorAll('[data-split]').forEach(splitText);

  // ---- hero intro timeline ----
  const heroTl = gsap.timeline({ delay: 0.05 });
  heroTl.to('.kicker', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0);
  heroTl.to('.hero__title [data-split] .char', {
    yPercent: 0,
    duration: 0.9,
    ease: 'power4.out',
    stagger: { each: 0.02 },
  }, 0.05);
  heroTl.to('.hero__lede, .hero__cta', {
    opacity: 1, y: 0,
    duration: 0.8,
    ease: 'power3.out',
    stagger: 0.08,
  }, 0.35);

  // initial state for everything reveal-tagged
  gsap.set('[data-reveal]', { opacity: 0, y: 18 });
  // hero special-cases that need to start hidden
  gsap.set('.kicker', { opacity: 0, y: 10 });
  gsap.set('.hero__lede, .hero__cta', { opacity: 0, y: 18 });

  // ---- generic reveal on scroll ----
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    if (el.closest('.hero')) return; // hero handled by timeline
    gsap.to(el, {
      opacity: 1, y: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 85%',
        toggleActions: 'play none none reverse',
      },
    });
  });

  // ---- per-line splits in section titles ----
  document.querySelectorAll('.section__title [data-split], .contact__title [data-split], .about__lead [data-split]').forEach((el) => {
    const chars = el.querySelectorAll('.char');
    gsap.set(chars, { yPercent: 110 });
    gsap.to(chars, {
      yPercent: 0,
      duration: 0.9,
      ease: 'power4.out',
      stagger: { each: 0.012 },
      scrollTrigger: {
        trigger: el,
        start: 'top 82%',
      },
    });
  });

  // ---- project rows: subtle slide-in ----
  document.querySelectorAll('.project').forEach((el, i) => {
    gsap.from(el, {
      opacity: 0, y: 30,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });

  // ---- stack tiles staggered ----
  ScrollTrigger.create({
    trigger: '.stack__grid',
    start: 'top 80%',
    once: true,
    onEnter: () => {
      const tiles = document.querySelectorAll('.stack-tile');
      gsap.from(tiles, {
        opacity: 0, y: 24,
        duration: 0.8,
        ease: 'power3.out',
        stagger: { each: 0.05, from: 'random' },
      });
      tiles.forEach((tile) => {
        const bar = tile.querySelector('.stack-tile__bar > span');
        const pct = Number(tile.dataset.skill || 70);
        gsap.to(bar, {
          right: `${100 - pct}%`,
          duration: 1.2,
          ease: 'power3.out',
          delay: 0.2,
        });
      });
    },
  });

  // ---- global scroll progress → brain + HUD ----
  const scrollPctEl = document.querySelector('[data-scroll-pct]');
  const neuronsEl = document.querySelector('[data-neurons]');
  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => {
      const p = st.progress;
      onProgress?.(p);
      if (scrollPctEl) scrollPctEl.textContent = `${Math.round(p * 100)}%`;
      if (neuronsEl) {
        const base = 86_000_000_000;
        const jitter = Math.round(Math.sin(p * 19.0) * 4_000_000);
        neuronsEl.textContent = (base + jitter).toLocaleString();
      }
    },
  });

  // ---- section nav active state ----
  const links = document.querySelectorAll('.nav__links a[data-link]');
  const sections = ['#home', '#about', '#stack', '#work', '#contact']
    .map((id) => document.querySelector(id))
    .filter(Boolean);
  sections.forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (st) => {
        if (!st.isActive) return;
        links.forEach((l) => l.classList.toggle('is-active', `#${sec.id}` === l.getAttribute('href')));
      },
    });
  });
}
