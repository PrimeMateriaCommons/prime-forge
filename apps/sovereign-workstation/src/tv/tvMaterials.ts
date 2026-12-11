import * as THREE from 'three';

export interface TvMaterialLibrary {
  chassisShell: THREE.MeshPhysicalMaterial;
  chassisInner: THREE.MeshPhysicalMaterial;
  frameVoid: THREE.MeshStandardMaterial;
  brushedTitanium: THREE.MeshPhysicalMaterial;
  knobBody: THREE.MeshStandardMaterial;
  knobCap: THREE.MeshPhysicalMaterial;
  buttonCap: THREE.MeshStandardMaterial;
  buttonCollar: THREE.MeshStandardMaterial;
  dimmerTrack: THREE.MeshStandardMaterial;
  dimmerCap: THREE.MeshPhysicalMaterial;
  faceplate: THREE.MeshStandardMaterial;
  glassReflection: THREE.MeshPhysicalMaterial;
  ledStudio: THREE.MeshStandardMaterial;
  ledSecondary: THREE.MeshStandardMaterial;
  ledEmerald: THREE.MeshStandardMaterial;
  ledAmber: THREE.MeshStandardMaterial;
  ledPulse: THREE.MeshStandardMaterial;
  ledOff: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createBrushedBumpTexture(
  width: number,
  height: number,
  vertical = false,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, width, height);

  const lines = vertical ? width * 2 : height * 2;
  for (let i = 0; i < lines; i++) {
    const shade = 110 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    if (vertical) {
      const x = Math.random() * width;
      ctx.fillRect(x, 0, 1 + Math.random() * 1.4, height);
    } else {
      const y = Math.random() * height;
      ctx.fillRect(0, y, width, 1 + Math.random() * 1.4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createKnurlTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const ridges = 64;
  const step = canvas.width / ridges;

  for (let i = 0; i < ridges; i++) {
    const grad = ctx.createLinearGradient(i * step, 0, (i + 1) * step, 0);
    grad.addColorStop(0, '#2a2a2a');
    grad.addColorStop(0.5, '#e8e8e8');
    grad.addColorStop(1, '#2a2a2a');
    ctx.fillStyle = grad;
    ctx.fillRect(i * step, 0, step, canvas.height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Full-frame satin dark-slate 905 control bezel surface texture.
 * Stretched seamlessly across the entire TV outer frame so the control bezel
 * background IS the entire chassis face with zero seam.
 */
function createUnifiedControlBezelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#223047');
  bg.addColorStop(0.5, '#162030');
  bg.addColorStop(1, '#0d1522');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal satin anodized micro-grain matching the PRIME control bay finish
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  for (let y = 1; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Transparent precision calibration markings overlay for the right-side hardware bay.
 * Layers seamlessly onto the unified full-frame control bezel surface (zero seam):
 * - Left Knob (Studio Dial): 6 radial studio ticks (-135°..+135°) + straight-down 6:00 DEMO tick.
 * - Right Knob (Tool Dial): 8 radial tool detent ticks (-135°..+135°).
 * - Compact vertical dimmer scale ticks & hairline dividers (universal symbols only).
 */
function createMinimalFaceplateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const panelW = 2.52;
  const panelH = 6.18;
  const toX = (lx: number) => ((lx + panelW / 2) / panelW) * w;
  const toY = (ly: number) => ((panelH / 2 - ly) / panelH) * h;

  // Recessed hairline section dividers (below mini-screen and below knobs)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 2;
  [1.18, -0.04].forEach((ly) => {
    const py = toY(ly);
    ctx.beginPath();
    ctx.moveTo(44, py);
    ctx.lineTo(w - 44, py);
    ctx.stroke();
  });

  // --- KNOB 1 (Left, 6 Studios + straight-down 6:00 DEMO position) ---
  const stCx = toX(-0.6);
  const stCy = toY(0.6);
  const stTickR = 184;
  for (let i = 0; i < 6; i++) {
    const norm = i / 5;
    const angle = (-135 + norm * 270) * (Math.PI / 180) - Math.PI / 2;
    const x1 = stCx + Math.cos(angle) * (stTickR - 18);
    const y1 = stCy + Math.sin(angle) * (stTickR - 18);
    const x2 = stCx + Math.cos(angle) * stTickR;
    const y2 = stCy + Math.sin(angle) * stTickR;
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.66)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const dx = stCx + Math.cos(angle) * (stTickR + 18);
    const dy = stCy + Math.sin(angle) * (stTickR + 18);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.beginPath();
    ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Straight-down 6:00 o'clock Demo Mode detent tick + luminous cyan ring dot
  const demoAngle = Math.PI / 2;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(stCx + Math.cos(demoAngle) * (stTickR - 20), stCy + Math.sin(demoAngle) * (stTickR - 20));
  ctx.lineTo(stCx + Math.cos(demoAngle) * (stTickR + 4), stCy + Math.sin(demoAngle) * (stTickR + 4));
  ctx.stroke();

  const demoDotX = stCx;
  const demoDotY = stCy + stTickR + 22;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(demoDotX, demoDotY, 7.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
  ctx.beginPath();
  ctx.arc(demoDotX, demoDotY, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // --- KNOB 2 (Right, 8 Tools per Studio): 8 evenly spaced radial detent ticks + dots ---
  const tlCx = toX(0.6);
  const tlCy = toY(0.6);
  const tlTickR = 178;
  const toolLevels = 8;
  for (let i = 0; i < toolLevels; i++) {
    const norm = i / (toolLevels - 1);
    const angle = (-135 + norm * 270) * (Math.PI / 180) - Math.PI / 2;
    const isMajor = i === 0 || i === toolLevels - 1 || i === 3 || i === 4;
    const innerR = isMajor ? tlTickR - 20 : tlTickR - 15;
    const x1 = tlCx + Math.cos(angle) * innerR;
    const y1 = tlCy + Math.sin(angle) * innerR;
    const x2 = tlCx + Math.cos(angle) * tlTickR;
    const y2 = tlCy + Math.sin(angle) * tlTickR;
    ctx.strokeStyle = isMajor
      ? 'rgba(226, 232, 240, 0.78)'
      : 'rgba(203, 213, 225, 0.56)';
    ctx.lineWidth = isMajor ? 4.2 : 3.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const dx = tlCx + Math.cos(angle) * (tlTickR + 17);
    const dy = tlCy + Math.sin(angle) * (tlTickR + 17);
    ctx.fillStyle = isMajor
      ? 'rgba(226, 232, 240, 0.85)'
      : 'rgba(148, 163, 184, 0.68)';
    ctx.beginPath();
    ctx.arc(dx, dy, isMajor ? 4.6 : 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- SPACED VERTICAL DIMMERS A & B calibration ticks (wider apart to fit 2 center studio buttons) ---
  const drawDimmerTicks = (lx: number, side: 'left' | 'right') => {
    const cx = toX(lx);
    const topY = toY(-0.22);
    const botY = toY(-0.98);
    for (let i = 0; i <= 6; i++) {
      const py = topY + (i / 6) * (botY - topY);
      const major = i % 3 === 0;
      const tickLen = major ? 24 : 12;
      ctx.strokeStyle = major
        ? 'rgba(203, 213, 225, 0.58)'
        : 'rgba(148, 163, 184, 0.34)';
      ctx.lineWidth = major ? 3.2 : 2;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(cx - 82 - tickLen, py);
        ctx.lineTo(cx - 82, py);
        ctx.moveTo(cx + 80, py);
        ctx.lineTo(cx + 80 + tickLen * 0.65, py);
      } else {
        ctx.moveTo(cx - 80 - tickLen * 0.65, py);
        ctx.lineTo(cx - 80, py);
        ctx.moveTo(cx + 82, py);
        ctx.lineTo(cx + 82 + tickLen, py);
      }
      ctx.stroke();
    }
  };

  drawDimmerTicks(-0.88, 'left');
  drawDimmerTicks(0.88, 'right');

  // Subtle precision micro-dots framing the standalone center Push-to-Talk button between knobs and Vault
  ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
  [-0.38, 0.38].forEach((lx) => {
    [-0.12, -0.58].forEach((ly) => {
      ctx.beginPath();
      ctx.arc(toX(lx), toY(ly), 4, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Subtle recessed mounting micro-dots framing the 2x3 mechanical switch matrix
  ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
  [-1.08, 1.08].forEach((lx) => {
    [-1.42, -2.74].forEach((ly) => {
      ctx.beginPath();
      ctx.arc(toX(lx), toY(ly), 5, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTvMaterials(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): TvMaterialLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const brushedBump = createBrushedBumpTexture(512, 512, false);
  brushedBump.repeat.set(3, 3);

  const knurlBump = createKnurlTexture();
  knurlBump.repeat.set(1, 1);

  const unifiedBezelMap = createUnifiedControlBezelTexture(maxAniso);
  const faceplateMap = createMinimalFaceplateTexture(maxAniso);

  // Unified satin dark-slate PRIME control bezel finish used across the outer frame face (kept fixed)
  const chassisShell = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: unifiedBezelMap,
    roughness: 0.52,
    metalness: 0.38,
    bumpMap: brushedBump,
    bumpScale: 0.0022,
    clearcoat: 0.1,
    clearcoatRoughness: 0.48,
  });

  // Bezel edge material (outer perimeter bevel + screen bezel edge trims) matching the brushed metallic rims of the knobs
  const chassisInner = new THREE.MeshPhysicalMaterial({
    color: 0x445c7e,
    emissive: 0x445c7e,
    emissiveIntensity: 0.24,
    roughness: 0.25,
    metalness: 0.86,
    anisotropy: 0.72,
    clearcoat: 0.36,
    clearcoatRoughness: 0.2,
    bumpMap: brushedBump,
    bumpScale: 0.0024,
  });

  const frameVoid = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    roughness: 0.9,
    metalness: 0.15,
  });

  const brushedTitanium = new THREE.MeshPhysicalMaterial({
    color: 0x8696ab,
    roughness: 0.26,
    metalness: 0.88,
    anisotropy: 0.72,
    bumpMap: brushedBump,
    bumpScale: 0.0022,
  });

  const knobBody = new THREE.MeshStandardMaterial({
    color: 0x1d2738,
    roughness: 0.36,
    metalness: 0.78,
    bumpMap: knurlBump,
    bumpScale: 0.018,
  });

  const knobCap = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.22,
    metalness: 0.82,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  });

  const buttonCap = new THREE.MeshStandardMaterial({
    color: 0x1a2333,
    roughness: 0.42,
    metalness: 0.48,
  });

  const buttonCollar = new THREE.MeshStandardMaterial({
    color: 0x060a11,
    roughness: 0.84,
    metalness: 0.3,
  });

  const dimmerTrack = new THREE.MeshStandardMaterial({
    color: 0x05080e,
    roughness: 0.9,
    metalness: 0.16,
  });

  const dimmerCap = new THREE.MeshPhysicalMaterial({
    color: 0x9fb0c5,
    roughness: 0.24,
    metalness: 0.88,
    anisotropy: 0.7,
    clearcoat: 0.25,
  });

  // Transparent calibration markings overlay that sits cleanly on the unified full-frame bezel
  const faceplate = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: faceplateMap,
    transparent: true,
    depthWrite: false,
    roughness: 0.45,
    metalness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const glassReflection = new THREE.MeshPhysicalMaterial({
    color: 0x94b8d8,
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.08 : 0.11,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });

  const ledStudio = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.9,
    roughness: 0.2,
    metalness: 0.1,
  });

  const ledSecondary = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.75,
    roughness: 0.2,
    metalness: 0.1,
  });

  const ledEmerald = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.9,
    roughness: 0.2,
    metalness: 0.1,
  });

  const ledAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.95,
    roughness: 0.2,
    metalness: 0.1,
  });

  const ledPulse = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xf8fafc,
    emissiveIntensity: 2.1,
    roughness: 0.18,
    metalness: 0.1,
  });

  const ledOff = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.45,
    metalness: 0.2,
  });

  return {
    chassisShell,
    chassisInner,
    frameVoid,
    brushedTitanium,
    knobBody,
    knobCap,
    buttonCap,
    buttonCollar,
    dimmerTrack,
    dimmerCap,
    faceplate,
    glassReflection,
    ledStudio,
    ledSecondary,
    ledEmerald,
    ledAmber,
    ledPulse,
    ledOff,
    dispose: () => {
      brushedBump.dispose();
      knurlBump.dispose();
      unifiedBezelMap.dispose();
      faceplateMap.dispose();
      chassisShell.dispose();
      chassisInner.dispose();
      frameVoid.dispose();
      brushedTitanium.dispose();
      knobBody.dispose();
      knobCap.dispose();
      buttonCap.dispose();
      buttonCollar.dispose();
      dimmerTrack.dispose();
      dimmerCap.dispose();
      faceplate.dispose();
      glassReflection.dispose();
      ledStudio.dispose();
      ledSecondary.dispose();
      ledEmerald.dispose();
      ledAmber.dispose();
      ledPulse.dispose();
      ledOff.dispose();
    },
  };
}
