import * as THREE from 'three';
import { brainVertexShader } from './shaders/brain.vert.js';
import { brainFragmentShader } from './shaders/brain.frag.js';

export class BrainScene {
  constructor({ canvas }) {
    this.canvas = canvas;
    this.scroll = 0;
    this.targetScroll = 0;
    this.pointer = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this.pointerInfluence = 0;
    this.targetInfluence = 0;
    this.clock = new THREE.Clock();
    this.disposed = false;

    this._initRenderer();
    this._initScene();
    this._initBrain();
    this._initParticles();
    this._bindEvents();
    this.resize();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.set(0, 0, 5);
    this.scene.add(this.camera);

    const key = new THREE.DirectionalLight(0xffffff, 0.6);
    key.position.set(2, 3, 4);
    this.scene.add(key);
    const fill = new THREE.PointLight(0xff3e88, 1.4, 12, 1.5);
    fill.position.set(-2.5, -1, 2);
    this.scene.add(fill);
    const rim = new THREE.PointLight(0x7af0ff, 1.0, 12, 1.5);
    rim.position.set(2.5, 1, -2);
    this.scene.add(rim);

    this.group = new THREE.Group();
    this.scene.add(this.group);
  }

  _initBrain() {
    // Icosphere — vertex shader handles ellipsoid shape, fissure, gyri, cerebellum.
    // Higher detail = finer gyri without artifacting.
    const geometry = new THREE.IcosahedronGeometry(1.0, 80);

    this.uniforms = {
      uTime:           { value: 0 },
      uScroll:         { value: 0 },
      uPulse:          { value: 1 },
      uPointer:        { value: 0 },
      uHemisphereGap:  { value: 0.0 },
      uOpacity:        { value: 1.0 },
      uColorDeep:      { value: new THREE.Color('#2a0612') },
      uColorMid:       { value: new THREE.Color('#ff5e8a') },
      uColorEdge:      { value: new THREE.Color('#7af0ff') },
      uColorAccent:    { value: new THREE.Color('#b27bff') },
    };

    this.material = new THREE.ShaderMaterial({
      vertexShader: brainVertexShader,
      fragmentShader: brainFragmentShader,
      uniforms: this.uniforms,
      transparent: true,
    });

    this.brain = new THREE.Mesh(geometry, this.material);
    this.group.add(this.brain);

    // wireframe halo — matches the ellipsoid scaling the shader applies, so
    // it tracks the silhouette of the brain rather than ballooning outside it.
    const haloGeo = new THREE.IcosahedronGeometry(1.0, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x7af0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.04,
    });
    this.halo = new THREE.Mesh(haloGeo, haloMat);
    this.halo.scale.set(1.18, 0.92, 1.02);
    this.group.add(this.halo);
  }

  _initParticles() {
    const count = 280;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // randomly distribute on a thicker shell around the brain
      const r = 1.4 + Math.random() * 1.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      sizes[i] = 0.8 + Math.random() * 2.2;
      seeds[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.particleUniforms = {
      uTime:   { value: 0 },
      uScroll: { value: 0 },
      uPixel:  { value: Math.min(window.devicePixelRatio, 2) },
      uColor:  { value: new THREE.Color('#ff3e88') },
      uColor2: { value: new THREE.Color('#7af0ff') },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.particleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uScroll;
        uniform float uPixel;
        attribute float aSize;
        attribute float aSeed;
        varying float vSeed;
        varying float vAlpha;
        void main() {
          vSeed = aSeed;
          vec3 p = position;
          // orbit slowly
          float a = uTime * (0.05 + aSeed * 0.15);
          float s = sin(a + aSeed * 6.28);
          float c = cos(a + aSeed * 6.28);
          p.xz = mat2(c, -s, s, c) * p.xz;
          p.y += sin(uTime * (0.6 + aSeed) + aSeed * 4.0) * 0.05;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;

          float twinkle = 0.55 + 0.45 * sin(uTime * (1.5 + aSeed * 4.0) + aSeed * 8.0);
          vAlpha = twinkle * (0.4 + uScroll * 0.6);
          gl_PointSize = aSize * uPixel * (180.0 / -mv.z) * twinkle;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uColor2;
        varying float vSeed;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float a = smoothstep(0.5, 0.0, d);
          vec3 c = mix(uColor, uColor2, vSeed);
          gl_FragColor = vec4(c, a * vAlpha);
        }
      `,
    });

    this.particles = new THREE.Points(geo, mat);
    this.group.add(this.particles);
  }

  _bindEvents() {
    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);

    this._onPointerMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -((e.clientY / window.innerHeight) * 2 - 1);
      this.pointer.set(x, y);
      this.targetInfluence = 1;
    };
    window.addEventListener('pointermove', this._onPointerMove);

    this._onPointerLeave = () => { this.targetInfluence = 0; };
    document.addEventListener('pointerleave', this._onPointerLeave);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // larger on wide screens, scaled back on narrow ones
    const s = Math.min(1.25, Math.max(0.7, w / 1200));
    this.group.scale.setScalar(s);
  }

  setScroll(progress) {
    this.targetScroll = THREE.MathUtils.clamp(progress, 0, 1);
  }

  update() {
    if (this.disposed) return;
    const t = this.clock.getElapsedTime();

    // smooth scroll → uniform
    this.scroll += (this.targetScroll - this.scroll) * 0.08;
    this.smoothPointer.x += (this.pointer.x - this.smoothPointer.x) * 0.06;
    this.smoothPointer.y += (this.pointer.y - this.smoothPointer.y) * 0.06;
    this.pointerInfluence += (this.targetInfluence - this.pointerInfluence) * 0.04;
    // decay influence so the bump is a transient pulse
    this.targetInfluence *= 0.94;

    // drive brain uniforms
    this.uniforms.uTime.value = t;
    this.uniforms.uScroll.value = this.scroll;
    this.uniforms.uPointer.value = this.pointerInfluence;

    // particles
    this.particleUniforms.uTime.value = t;
    this.particleUniforms.uScroll.value = this.scroll;

    // gently rotate brain — mouse parallax + autospin slowed by scroll
    const spin = 0.001 + (1 - this.scroll) * 0.0015;
    this.group.rotation.y += spin;
    const targetRotX = this.smoothPointer.y * 0.4 - this.scroll * 0.35;
    const targetRotY = this.smoothPointer.x * 0.5 + this.group.rotation.y;
    this.group.rotation.x += (targetRotX - this.group.rotation.x) * 0.06;
    this.brain.rotation.x = this.group.rotation.x * 0.0; // brain stays straight; group rotates

    // tilt the whole group slightly so it doesn't feel locked, but keep it
    // mostly centred — the brain is the throughline, not the page chrome.
    this.group.position.x = this.smoothPointer.x * 0.12 - this.scroll * 0.18;
    this.group.position.y = this.smoothPointer.y * 0.08 + this.scroll * 0.06;

    // halo counter-rotates faintly
    this.halo.rotation.y -= 0.0008;
    this.halo.rotation.x += 0.0004;

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('pointerleave', this._onPointerLeave);
    this.brain.geometry.dispose();
    this.material.dispose();
    this.halo.geometry.dispose();
    this.halo.material.dispose();
    this.particles.geometry.dispose();
    this.particles.material.dispose();
    this.renderer.dispose();
  }
}
