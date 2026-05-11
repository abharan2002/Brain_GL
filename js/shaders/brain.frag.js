export const brainFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uScroll;
uniform vec3 uColorDeep;
uniform vec3 uColorMid;
uniform vec3 uColorEdge;
uniform vec3 uColorAccent;
uniform float uOpacity;

varying vec3 vNormal;
varying vec3 vPosition;
varying float vDisp;
varying float vFissure;
varying vec3 vOriginal;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vPosition);

  // fresnel for edge glow
  float fres = 1.0 - max(dot(N, V), 0.0);
  fres = pow(fres, 2.6);

  // ridge factor — brighter on convex folds, darker in valleys
  float ridge = smoothstep(-0.02, 0.14, vDisp);

  // diffuse-ish term so the shape reads. Two-light approximation.
  vec3 keyDir = normalize(vec3(0.6, 0.8, 0.4));
  vec3 fillDir = normalize(vec3(-0.5, -0.3, -0.6));
  float key = max(dot(N, keyDir), 0.0);
  float fill = max(dot(N, fillDir), 0.0) * 0.4;
  float shade = 0.35 + key * 0.7 + fill;   // 0.35 ambient

  // base tissue colour: dark in fissures → mid in tissue → bright on ridges
  vec3 base = mix(uColorDeep, uColorMid, ridge);

  // bring fissure colour even darker so the cleft reads
  base = mix(base, uColorDeep * 0.4, vFissure);

  // apply diffuse shading to the tissue
  vec3 lit = base * shade;

  // scroll tint over the lit colour (synthwave drift)
  lit = mix(lit, lit * 0.7 + uColorAccent * 0.4, uScroll * 0.45);

  // synapse flicker — faint sparkle in the valleys, suppressed in fissure
  float flick = sin(uTime * 6.0 + vOriginal.x * 18.0 + vOriginal.y * 12.0) * 0.5 + 0.5;
  flick *= (1.0 - ridge) * (1.0 - vFissure) * 0.15;
  lit += uColorAccent * flick;

  // rim glow
  vec3 col = lit + uColorEdge * fres * 0.85;

  // subtle inner darkening for shadowed underside
  col *= mix(0.78, 1.06, ridge);

  gl_FragColor = vec4(col, uOpacity);
}
`;
