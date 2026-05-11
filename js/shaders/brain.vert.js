import { simplexNoise3D } from './noise.js';

export const brainVertexShader = /* glsl */ `
${simplexNoise3D}

uniform float uTime;
uniform float uScroll;
uniform float uPulse;
uniform float uPointer;
uniform float uHemisphereGap;

varying vec3 vNormal;
varying vec3 vPosition;
varying float vDisp;
varying float vFissure;
varying vec3 vOriginal;

// brain-fold height function — extracted so we can finite-difference for normals
float gyri(vec3 p) {
  // anisotropic warp: stretch noise along z so folds bias front-to-back like
  // real gyri rather than reading as isotropic blob.
  vec3 warp = vec3(p.x, p.y, p.z * 0.6);
  vec3 q = warp * 3.4 + vec3(uTime * 0.04, 0.0, uScroll * 0.4);
  float n = fbm(q, 5, 2.1, 0.48);
  n = 1.0 - abs(n);        // ridge: peaks at zero crossings
  n = pow(n, 2.1);         // sharpen — deep sulci, prominent gyri
  float macro = snoise(p * 0.85 + vec3(uTime * 0.05, uScroll * 1.2, 0.0));
  return n * 0.95 + macro * 0.18;
}

void main() {
  vec3 origPos = position;             // unit-sphere position from icosphere
  vec3 origNorm = normalize(position); // for a unit icosphere these are equal
  vOriginal = origPos;

  // ---- 1. shape the base into a brain-ish ellipsoid ----
  // x is left-right (hemispheres), y is up-down, z is forward-back.
  // Real brain front-view is barely wider than tall — overshoot a touch.
  vec3 pos = origPos;
  pos.x *= 1.08;
  pos.y *= 0.94;
  pos.z *= 1.02;

  // taper underside: brain narrows toward the base (temporal-lobe shape).
  // Pull a touch inward on x where y is negative.
  float underTaper = smoothstep(0.0, -0.85, origPos.y);
  pos.x *= 1.0 - underTaper * 0.18;

  // ---- 2. cerebellum bulge at the back-bottom ----
  vec3 cerebCenter = vec3(0.0, -0.55, 0.62);
  float cerebDist = length(origPos - cerebCenter);
  float cerebMask = smoothstep(0.62, 0.0, cerebDist);
  pos += origNorm * cerebMask * 0.22;

  // brainstem-ish nub directly below cerebellum so the underside isn't smooth
  vec3 stemCenter = vec3(0.0, -0.85, 0.25);
  float stemDist = length(origPos - stemCenter);
  float stemMask = smoothstep(0.35, 0.0, stemDist);
  pos += origNorm * stemMask * 0.06;

  // frontal-lobe bump up front (camera-side)
  vec3 frontCenter = vec3(0.0, 0.10, -0.85);
  float frontDist = length(origPos - frontCenter);
  float frontMask = smoothstep(0.55, 0.0, frontDist);
  pos += origNorm * frontMask * 0.05;

  // ---- 3. longitudinal fissure carved along x=0 ----
  float fissureMask = smoothstep(0.18, 0.0, abs(origPos.x));
  // limit fissure to the top — real fissure doesn't run across the underside
  fissureMask *= smoothstep(-0.30, 0.20, origPos.y);
  // and not into the cerebellum
  fissureMask *= 1.0 - cerebMask * 0.8;
  pos -= origNorm * fissureMask * 0.22;
  vFissure = fissureMask;

  // Sylvian-fissure stand-in: a curved cleft running across each hemisphere
  // roughly from temple to back. Encoded as a band on the side of the brain.
  float sylvY = origPos.y + 0.10 + origPos.z * 0.25;   // tilted band
  float sylvMask = smoothstep(0.06, 0.0, abs(sylvY));
  sylvMask *= step(0.15, abs(origPos.x));              // only on the sides
  sylvMask *= 1.0 - fissureMask;                       // not where the longitudinal already is
  pos -= origNorm * sylvMask * 0.06;

  // ---- 4. gyri displacement via fbm ridge noise ----
  float h = gyri(origPos);
  // suppress gyri inside the fissure so it stays a deep clean valley
  float gyriMask = 1.0 - fissureMask * 0.85;

  // pulse: idle heartbeat + transient pointer bump
  float pulse = 1.0 + 0.05 * sin(uTime * 2.2) * uPulse + 0.16 * uPointer;
  float amp = mix(0.085, 0.155, uScroll);
  float disp = h * amp * pulse * gyriMask;

  // ---- 5. recompute normal by finite-differencing the height field ----
  // Sample two nearby points on the unit sphere along tangent directions
  // and use the cross of the height differences for a proper folded normal.
  vec3 t1 = normalize(cross(origNorm, vec3(0.0, 1.0, 0.0)));
  if (length(t1) < 0.1) t1 = normalize(cross(origNorm, vec3(1.0, 0.0, 0.0)));
  vec3 t2 = normalize(cross(origNorm, t1));
  float eps = 0.012;
  vec3 nA = normalize(origPos + t1 * eps);
  vec3 nB = normalize(origPos + t2 * eps);
  float hA = gyri(nA);
  float hB = gyri(nB);
  vec3 dA = t1 * eps + origNorm * (hA - h) * amp;
  vec3 dB = t2 * eps + origNorm * (hB - h) * amp;
  vec3 reNormal = normalize(cross(dA, dB));

  vec3 displaced = pos + origNorm * disp;
  vDisp = disp;
  vPosition = displaced;
  vNormal = normalize(normalMatrix * reNormal);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`;
