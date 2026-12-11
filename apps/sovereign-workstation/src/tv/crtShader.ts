import * as THREE from 'three';

export interface CrtShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTexture: THREE.IUniform<THREE.Texture>;
  uTime: THREE.IUniform<number>;
  uBrightness: THREE.IUniform<number>;
  uContrast: THREE.IUniform<number>;
  uTuning: THREE.IUniform<number>;
  uGlitchBurst: THREE.IUniform<number>;
  uStaticBurst: THREE.IUniform<number>;
  uChromaSplit: THREE.IUniform<number>;
  uDegauss: THREE.IUniform<number>;
  uPowerScale: THREE.IUniform<THREE.Vector2>;
  uPowerFlash: THREE.IUniform<number>;
  uPowerLum: THREE.IUniform<number>;
  uEdgeToEdge: THREE.IUniform<number>;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uBrightness;
  uniform float uContrast;
  uniform float uTuning;
  uniform float uGlitchBurst;
  uniform float uStaticBurst;
  uniform float uChromaSplit;
  uniform float uDegauss;
  uniform vec2 uPowerScale;
  uniform float uPowerFlash;
  uniform float uPowerLum;
  uniform float uEdgeToEdge;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Subtle bezel-free CRT curvature (very slight barrel so horizontal waves touch both edges cleanly)
  vec2 barrelDistort(vec2 uv) {
    vec2 centered = uv * 2.0 - 1.0;
    float r2 = dot(centered, centered);
    float warp = mix(0.028, 0.012, uEdgeToEdge);
    centered *= 1.0 + warp * r2;
    return centered * 0.5 + 0.5;
  }

  // Slightly rounded outer frame edge mask so the CRT screens have subtle rounded corners
  float tubeMask(vec2 uv) {
    float r = mix(0.036, 0.054, uEdgeToEdge);
    vec2 q = abs(uv * 2.0 - 1.0) - vec2(0.992 - r, 0.990 - r);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    return 1.0 - smoothstep(0.0, 0.009, d);
  }

  void main() {
    vec2 uv = barrelDistort(vUv);
    float mask = tubeMask(uv);
    float rawMask = tubeMask(vUv);
    float cornerAlpha = max(mask, rawMask);

    // Smoked glass Fresnel reflection even when powered off
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(normalize(vNormalView), viewDir), 0.0), 3.4);
    vec3 darkGlass = vec3(0.022, 0.031, 0.048) + vec3(0.075, 0.105, 0.15) * fresnel;

    if (uPowerLum <= 0.002) {
      gl_FragColor = vec4(darkGlass * mask + vec3(0.01, 0.014, 0.02) * (1.0 - mask), cornerAlpha);
      return;
    }

    // Power-collapse / warm-up CRT beam transform
    vec2 pScale = max(uPowerScale, vec2(0.002));
    vec2 beamUv = (uv - 0.5) / pScale + 0.5;
    float inBeam =
      step(0.0, beamUv.x) * step(beamUv.x, 1.0) *
      step(0.0, beamUv.y) * step(beamUv.y, 1.0);

    // Combined glitch amount from studio/tool transition burst + active glitch tuning
    float tuningGlitch = max(0.0, (uTuning - 0.16) / 0.84);
    float totalGlitch = clamp(uGlitchBurst + tuningGlitch * 0.62, 0.0, 1.35);

    // Degauss electromagnetic coil radial warp
    vec2 sampleUv = beamUv;
    float degaussAbs = abs(uDegauss);
    if (degaussAbs > 0.001) {
      vec2 dc = sampleUv - 0.5;
      float dist = length(dc);
      float wave = sin(dist * 18.0 - uTime * 16.0) * uDegauss * 0.055;
      sampleUv += dc * wave + vec2(uDegauss * 0.03 * sin(sampleUv.y * 12.0), 0.0);
    }

    // Glitch art horizontal slice tearing & databend displacement
    float stepTime = floor(uTime * 16.0);
    float coarseBand = floor(sampleUv.y * 16.0);
    float coarseRand = hash12(vec2(coarseBand, stepTime));
    float coarseTear = step(1.0 - clamp(totalGlitch * 0.78, 0.0, 0.92), coarseRand);
    float coarseShift = (hash12(vec2(coarseBand + 11.7, stepTime)) - 0.5) * 0.42 * totalGlitch * coarseTear;

    float rowBand = floor(sampleUv.y * 44.0);
    float rowRand = hash12(vec2(rowBand, stepTime * 1.5));
    float tearTrigger = step(1.0 - clamp(totalGlitch * 0.62, 0.0, 0.88), rowRand);
    float tearShift = (hash12(vec2(rowBand + 7.3, stepTime)) - 0.5) * 0.24 * totalGlitch * tearTrigger;

    float fineRow = floor(sampleUv.y * 160.0);
    float microJitter = (hash12(vec2(fineRow, floor(uTime * 30.0))) - 0.5) * 0.014 * totalGlitch;

    // VHS tracking bar rolling smoothly during transitions
    float trackPos = fract(uTime * 1.15);
    float trackBar = smoothstep(0.13, 0.0, abs(sampleUv.y - trackPos)) * (uGlitchBurst * 1.0 + tuningGlitch * 0.4);
    float trackShear = sin(sampleUv.y * 95.0 + uTime * 42.0) * 0.048 * trackBar;

    // Horizontal pixel-sort stretch on selected glitch slices
    float smearActive = step(0.84, hash12(vec2(coarseBand + 3.1, stepTime))) * uGlitchBurst;
    sampleUv.x = mix(sampleUv.x, floor(sampleUv.x * 18.0) / 18.0, smearActive * 0.85);
    sampleUv.x = fract(sampleUv.x + coarseShift + tearShift + microJitter + trackShear);

    // RGB chromatic aberration split
    float split = (0.0014 + uChromaSplit * 0.052 + tuningGlitch * 0.018 + degaussAbs * 0.032);
    float splitY = 0.006 * uChromaSplit;
    vec2 rUv = clamp(sampleUv + vec2(split, splitY), 0.0005, 0.9995);
    vec2 gUv = clamp(sampleUv, 0.0005, 0.9995);
    vec2 bUv = clamp(sampleUv - vec2(split, splitY), 0.0005, 0.9995);

    vec3 col;
    col.r = texture2D(uTexture, rUv).r;
    col.g = texture2D(uTexture, gUv).g;
    col.b = texture2D(uTexture, bUv).b;

    // Stylized databend color-block & scan-ribbon glitch slices during transitions
    vec2 blockId = floor(sampleUv * vec2(8.0, 22.0));
    float blockRand = hash12(blockId + stepTime * 0.41);
    float blockActive = step(1.0 - clamp(uGlitchBurst * 0.42, 0.0, 0.48), blockRand);
    if (blockActive > 0.5) {
      vec3 paletteA = vec3(0.22, 0.74, 0.97);
      vec3 paletteB = vec3(0.96, 0.25, 0.37);
      vec3 paletteC = vec3(0.65, 0.54, 0.98);
      vec3 glitchRibbon = blockRand > 0.88 ? paletteB : (blockRand > 0.76 ? paletteA : paletteC);
      col = mix(col.brg * 1.25, glitchRibbon, 0.55 * uGlitchBurst);
    }

    // Degauss prismatic shadow-mask hue bleed
    if (degaussAbs > 0.01) {
      float ring = sin(length(uv - 0.5) * 14.0 - uTime * 12.0);
      vec3 rainbow = 0.5 + 0.5 * cos(ring * 3.0 + vec3(0.0, 2.094, 4.188));
      col = mix(col, col * (0.72 + rainbow * 0.92), clamp(degaussAbs * 0.78, 0.0, 0.78));
    }

    // Localized static grain concentrated in tracking band & glitch tears
    float snowNoise = hash12(floor(uv * vec2(380.0, 280.0)) + fract(uTime * 17.3) * 100.0);
    float snowLevel = clamp(
      uStaticBurst * (0.18 + 0.36 * coarseTear) +
      tuningGlitch * 0.08 +
      trackBar * 0.32,
      0.0,
      0.54
    );
    vec3 snowCol = vec3(0.76, 0.86, 0.98) * (0.28 + 0.72 * snowNoise);
    col = mix(col, snowCol, snowLevel);

    // Subtle CRT scanlines & aperture grille
    float scanline = 0.94 + 0.06 * sin(uv.y * 768.0 * 3.14159);
    float grille = 0.975 + 0.025 * sin(uv.x * 1024.0 * 1.5);
    col *= scanline * grille;

    // Non-crushing phosphor contrast & luminance curve
    float gammaExp = mix(1.26, 0.80, uContrast);
    float contrastGain = mix(0.84, 1.20, uContrast);
    float brightnessGain = 0.36 + uBrightness * 1.06;
    col = pow(max(col, 0.0), vec3(gammaExp)) * contrastGain * brightnessGain;

    // Minimal corner vignette so edge-to-edge waves stay luminous right to both edges
    vec2 vigUv = uv * (1.0 - uv);
    float vig = pow(clamp(vigUv.x * vigUv.y * 20.0, 0.0, 1.0), 0.08);
    col *= mix(0.88, 1.0, vig);

    // Apply beam mask + ignition/collapse flash
    vec3 beamColor = col * inBeam * uPowerLum;
    float centerGlow = exp(-length((uv - 0.5) * vec2(1.6, 12.0)) * 2.2) * uPowerFlash;
    beamColor += vec3(0.78, 0.94, 1.0) * centerGlow;

    vec3 finalCol = max(beamColor, darkGlass * 0.58) + vec3(0.045, 0.075, 0.115) * fresnel;
    finalCol = mix(vec3(0.012, 0.016, 0.024), finalCol, mask);

    gl_FragColor = vec4(finalCol, cornerAlpha);
  }
`;

export function createCrtShaderMaterial(
  screenTexture: THREE.Texture,
  edgeToEdge = false,
): THREE.ShaderMaterial {
  const uniforms: CrtShaderUniforms = {
    uTexture: { value: screenTexture },
    uTime: { value: 0 },
    uBrightness: { value: 0.8 },
    uContrast: { value: 0.72 },
    uTuning: { value: 0.12 },
    uGlitchBurst: { value: 0 },
    uStaticBurst: { value: 0 },
    uChromaSplit: { value: 0 },
    uDegauss: { value: 0 },
    uPowerScale: { value: new THREE.Vector2(1, 1) },
    uPowerFlash: { value: 0 },
    uPowerLum: { value: 1 },
    uEdgeToEdge: { value: edgeToEdge ? 1 : 0 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    toneMapped: false,
  });
}
