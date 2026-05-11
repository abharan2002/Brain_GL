# abharan / brain.code()

An interactive coder portfolio with a noise-displaced cerebellum in the background. Zero build step — just static HTML, ES modules, and a Python server.

## Stack

- **Three.js** (r182+, split build) — WebGL scene
- **GSAP + ScrollTrigger** — timelines and scroll-driven reveals
- **GLSL** — custom vertex/fragment shaders for the brain (simplex-noise displacement, ridge folds, fissure carving, fresnel rim)
- **Vanilla HTML / CSS / JS modules** — no bundler, no framework

## Run it

The site uses ES modules and an importmap, so it **must be served over `http://`**, not opened by double-clicking `index.html` (which would use `file://` and fail).

Any static server works. Pick one:

```bash
# from the project root
cd /Users/abharan/Work/Projects/abharan-brain

# option A — Python (no install needed on macOS)
python3 -m http.server 8765

# option B — Node (no install)
npx serve -p 8765

# option C — PHP (no install on macOS)
php -S localhost:8765
```

Then open **http://localhost:8765/** in a browser. Chrome / Safari / Firefox all work.

To stop the server, hit `Ctrl+C` in the terminal it's running in.

## Directory layout

```
abharan-brain/
├── index.html                 page structure: nav, sections, footer, scripts
├── README.md                  this file
│
├── css/
│   └── styles.css             dark coder theme, custom cursor, layout
│
├── js/
│   ├── main.js                boot orchestrator — loader → brain → cursor → scroll
│   ├── brain.js               Three.js scene: brain mesh, halo, particles, render loop
│   ├── cursor.js              custom dot/ring/label cursor + magnet hover effect
│   ├── loader.js              boot screen with stage labels
│   ├── scroll.js              GSAP timelines, ScrollTrigger reveals, scroll→uniforms
│   └── shaders/
│       ├── noise.js           3D simplex noise + fbm (Ashima, MIT)
│       ├── brain.vert.js      vertex: ellipsoid shape + fissure + gyri + cerebellum
│       └── brain.frag.js      fragment: tissue gradient + fresnel rim + scroll tint
│
└── lib/                       third-party libraries served locally
    ├── three.module.js        Three.js entry (imports three.core.js)
    ├── three.core.js          Three.js implementation
    ├── gsap.min.js            GSAP core
    └── ScrollTrigger.min.js   GSAP ScrollTrigger plugin
```

## What it does

- **Boot:** loader screen steps through stage labels (`compiling shaders`, `wiring synapses`, …) while the WebGL scene initializes.
- **Hero:** name and tagline reveal character-by-character via a GSAP timeline. Brain pulses, breathes, and rotates with mouse parallax.
- **Scroll:** ScrollTrigger pipes scroll progress (0..1) into the brain's `uScroll` uniform — displacement amplitude grows, colour shifts toward violet, brain drifts subtly off-centre. HUD updates scroll %, neuron count, uptime.
- **Sections:** about, stack (auto-rendered tiles with skill bars), work (4 project rows), contact. Each section title is split per-character and animated in on enter.
- **Cursor:** dot follows pointer with no lag; ring trails; `data-cursor="label"` attributes appear in a small floating label on hover; `data-magnet` elements pull slightly toward the cursor.
- **Brain reacts:** mouse movement rotates the group on its axes and feeds a transient bump into the vertex shader's pulse uniform, producing a brief displacement bloom near where you move.

## Customizing

### Your content

| Where | What to change |
|---|---|
| `index.html` → 4 `<article class="project">` blocks | Real project titles, descriptions, tags, years |
| `index.html` → `.contact__email` and `.contact__links` | Real email and social URLs |
| `index.html` → `<title>` and `<meta name="description">` | SEO basics |
| `js/main.js` → `STACK` array | Your real skills and proficiency levels |
| `js/main.js` → `initClock` formatting | Timezone label (currently `IST`) |

### Colour palette

In `css/styles.css` under `:root`:

```css
--accent: #ff3e88;     /* synapse pink — primary accent */
--accent-2: #7af0ff;   /* cyan — rim glow, secondary */
--accent-3: #b27bff;   /* violet — tertiary, scroll tint */
```

The shader uniforms in `js/brain.js` (`uColorDeep`, `uColorMid`, `uColorEdge`, `uColorAccent`) drive the brain's colouring and should be kept loosely in sync with the CSS palette.

### Brain shape

All in `js/shaders/brain.vert.js`:

- `pos.x *= 1.08; pos.y *= 0.94; pos.z *= 1.02;` — base ellipsoid proportions
- `cerebMask * 0.22` — cerebellum bulge depth (back-bottom lump)
- `fissureMask * 0.22` — longitudinal fissure depth (the cleft between hemispheres)
- `gyri()` function — fold frequency (`* 3.4`), gain (`0.48`), sharpness (`pow(n, 2.1)`)

### Performance

If the brain stutters on a slower machine:

- `js/brain.js` → `new THREE.IcosahedronGeometry(1.0, 80)` — drop the `80` to `48` (still plenty of folds, ~3× faster).
- In `brain.vert.js`, the normal recomputation calls `gyri()` 3× per vertex. Removing the finite-difference block and using `normalize(normalMatrix * normal)` instead is the fastest fallback (loses some fold lighting fidelity).

## Credits

- **Three.js** — MIT, © Three.js Authors
- **GSAP / ScrollTrigger** — GreenSock, standard no-charge license for non-commercial use
- **Simplex noise GLSL** — Ashima Arts / Stefan Gustavson, MIT
- **Everything else** — written for this project
