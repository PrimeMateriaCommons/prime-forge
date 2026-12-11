import * as THREE from 'three';
import type { TvMaterialLibrary } from './tvMaterials';
import type { TvFrameLayout } from './tvState';

export type HardwareControlId =
  | 'knob-studio'
  | 'knob-tool'
  | 'dimmer-a'
  | 'dimmer-b'
  | 'btn-global'
  | 'btn-signatures'
  | 'btn-0'
  | 'btn-1'
  | 'btn-2'
  | 'btn-3'
  | 'btn-4'
  | 'btn-5';

export interface InteractiveControlNode {
  id: HardwareControlId;
  hitMesh: THREE.Mesh;
  halfWidth: number;
  halfHeight: number;
}

export interface TvAssembly {
  root: THREE.Group;
  screenMesh: THREE.Mesh;
  miniScreenMesh: THREE.Mesh;
  screenSize: { width: number; height: number };
  miniScreenSize: { width: number; height: number };
  studioKnobPivot: THREE.Group;
  toolKnobPivot: THREE.Group;
  dimmerACap: THREE.Group;
  dimmerBCap: THREE.Group;
  dimmerAFill: THREE.Mesh;
  dimmerBFill: THREE.Mesh;
  buttonCaps: Record<string, THREE.Group>;
  buttonLeds: Record<string, THREE.Mesh>;
  interactables: InteractiveControlNode[];
  dimmerTrackHeight: number;
  tvWidth: number;
  tvHeight: number;
  dispose: () => void;
}

function createRoundedRectShape(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Builds a convex spherical-bulge CRT surface geometry with smooth recomputed normals.
 */
function createCurvedCrtGeometry(
  width: number,
  height: number,
  bulgeDepth: number,
  segX = 32,
  segY = 24,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);
    const curve = Math.max(0, 1 - nx * nx * 0.36) * Math.max(0, 1 - ny * ny * 0.36);
    pos.setZ(i, curve * bulgeDepth);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createRotaryKnob(
  radius: number,
  height: number,
  materials: TvMaterialLibrary,
  ledMaterial: THREE.Material,
  disposables: THREE.BufferGeometry[],
): { mount: THREE.Group; pivot: THREE.Group; hitMesh: THREE.Mesh } {
  const mount = new THREE.Group();

  const collarGeo = new THREE.CylinderGeometry(radius + 0.055, radius + 0.07, 0.055, 36);
  collarGeo.rotateX(Math.PI / 2);
  disposables.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, materials.buttonCollar);
  collar.position.z = 0.02;
  mount.add(collar);

  const ringGeo = new THREE.TorusGeometry(radius + 0.05, 0.013, 12, 40);
  disposables.push(ringGeo);
  const ring = new THREE.Mesh(ringGeo, materials.brushedTitanium);
  ring.position.z = 0.048;
  mount.add(ring);

  const pivot = new THREE.Group();
  pivot.position.z = 0.048;
  mount.add(pivot);

  const lathePts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.98, 0),
    new THREE.Vector2(radius, 0.036),
    new THREE.Vector2(radius, height * 0.72),
    new THREE.Vector2(radius * 0.88, height * 0.92),
    new THREE.Vector2(radius * 0.84, height),
    new THREE.Vector2(0.001, height),
  ];
  const bodyGeo = new THREE.LatheGeometry(lathePts, 40);
  bodyGeo.rotateX(Math.PI / 2);
  disposables.push(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, materials.knobBody);
  body.castShadow = true;
  pivot.add(body);

  const capGeo = new THREE.CylinderGeometry(radius * 0.82, radius * 0.84, 0.028, 36);
  capGeo.rotateX(Math.PI / 2);
  disposables.push(capGeo);
  const cap = new THREE.Mesh(capGeo, materials.knobCap);
  cap.position.z = height + 0.005;
  pivot.add(cap);

  const indGeo = new THREE.BoxGeometry(0.04, radius * 0.56, 0.034);
  disposables.push(indGeo);
  const ind = new THREE.Mesh(indGeo, ledMaterial);
  ind.position.set(0, radius * 0.42, height + 0.024);
  pivot.add(ind);

  const hitGeo = new THREE.CylinderGeometry(radius + 0.08, radius + 0.08, height + 0.14, 16);
  hitGeo.rotateX(Math.PI / 2);
  disposables.push(hitGeo);
  const hitMesh = new THREE.Mesh(
    hitGeo,
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.z = height * 0.5 + 0.04;
  mount.add(hitMesh);

  return { mount, pivot, hitMesh };
}

function createVerticalDimmer(
  trackHeight: number,
  materials: TvMaterialLibrary,
  ledMaterial: THREE.Material,
  disposables: THREE.BufferGeometry[],
): {
  mount: THREE.Group;
  capGroup: THREE.Group;
  fillMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
} {
  const mount = new THREE.Group();

  const wellGeo = new THREE.BoxGeometry(0.22, trackHeight + 0.14, 0.055);
  disposables.push(wellGeo);
  const well = new THREE.Mesh(wellGeo, materials.buttonCollar);
  well.position.z = 0.01;
  mount.add(well);

  const slotGeo = new THREE.BoxGeometry(0.06, trackHeight + 0.03, 0.065);
  disposables.push(slotGeo);
  const slot = new THREE.Mesh(slotGeo, materials.dimmerTrack);
  slot.position.z = 0.02;
  mount.add(slot);

  const fillGeo = new THREE.BoxGeometry(0.03, trackHeight, 0.028);
  fillGeo.translate(0, trackHeight / 2, 0);
  disposables.push(fillGeo);
  const fillMesh = new THREE.Mesh(fillGeo, ledMaterial);
  fillMesh.position.set(0, -trackHeight / 2, 0.05);
  mount.add(fillMesh);

  const capGroup = new THREE.Group();
  capGroup.position.z = 0.075;
  mount.add(capGroup);

  const capShape = createRoundedRectShape(0.32, 0.16, 0.045);
  const capGeo = new THREE.ExtrudeGeometry(capShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  capGeo.center();
  disposables.push(capGeo);
  const capMesh = new THREE.Mesh(capGeo, materials.dimmerCap);
  capMesh.position.z = 0.06;
  capMesh.castShadow = true;
  capGroup.add(capMesh);

  const gripGeo = new THREE.BoxGeometry(0.24, 0.026, 0.024);
  disposables.push(gripGeo);
  const grip = new THREE.Mesh(gripGeo, materials.frameVoid);
  grip.position.z = 0.135;
  capGroup.add(grip);

  const hitGeo = new THREE.BoxGeometry(0.42, trackHeight + 0.28, 0.28);
  disposables.push(hitGeo);
  const hitMesh = new THREE.Mesh(
    hitGeo,
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.z = 0.12;
  mount.add(hitMesh);

  return { mount, capGroup, fillMesh, hitMesh };
}

function createTactileButton(
  width: number,
  height: number,
  materials: TvMaterialLibrary,
  initialLedMat: THREE.Material,
  disposables: THREE.BufferGeometry[],
): { mount: THREE.Group; capGroup: THREE.Group; ledMesh: THREE.Mesh; hitMesh: THREE.Mesh } {
  const mount = new THREE.Group();

  const collarShape = createRoundedRectShape(width + 0.08, height + 0.08, 0.095);
  const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  collarGeo.center();
  disposables.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, materials.buttonCollar);
  collar.position.z = 0.015;
  mount.add(collar);

  const capGroup = new THREE.Group();
  capGroup.position.z = 0.05;
  mount.add(capGroup);

  const capShape = createRoundedRectShape(width, height, 0.078);
  const capGeo = new THREE.ExtrudeGeometry(capShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3,
  });
  capGeo.center();
  disposables.push(capGeo);
  const cap = new THREE.Mesh(capGeo, materials.buttonCap);
  cap.position.z = 0.055;
  cap.castShadow = true;
  capGroup.add(cap);

  const ledGeo = new THREE.BoxGeometry(width * 0.34, 0.026, 0.022);
  disposables.push(ledGeo);
  const ledMesh = new THREE.Mesh(ledGeo, initialLedMat);
  ledMesh.position.set(0, height * 0.28, 0.125);
  capGroup.add(ledMesh);

  const hitGeo = new THREE.BoxGeometry(width + 0.14, height + 0.16, 0.24);
  disposables.push(hitGeo);
  const hitMesh = new THREE.Mesh(
    hitGeo,
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.z = 0.11;
  mount.add(hitMesh);

  return { mount, capGroup, ledMesh, hitMesh };
}

function createRoundedRectPath(
  width: number,
  height: number,
  radius: number,
): THREE.Path {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const p = new THREE.Path();
  p.moveTo(-hw + r, -hh);
  p.lineTo(hw - r, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + r);
  p.lineTo(hw, hh - r);
  p.quadraticCurveTo(hw, hh, hw - r, hh);
  p.lineTo(-hw + r, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - r);
  p.lineTo(-hw, -hh + r);
  p.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return p;
}

function createRoundedRectRingShape(
  outerWidth: number,
  outerHeight: number,
  outerRadius: number,
  thickness: number,
): THREE.Shape {
  const outer = createRoundedRectShape(outerWidth, outerHeight, outerRadius);
  const innerW = Math.max(0.05, outerWidth - thickness * 2);
  const innerH = Math.max(0.05, outerHeight - thickness * 2);
  const innerR = Math.max(0.01, outerRadius - thickness * 0.75);
  outer.holes.push(createRoundedRectPath(innerW, innerH, innerR));
  return outer;
}

function createRoundedFaceGeometry(
  width: number,
  height: number,
  radius: number,
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + width * 0.5) / width, (y + height * 0.5) / height);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Constructs the symmetric, bezel-free full-screen 3D ΛV-905 Television:
 * - Fixed dark-slate outer frame face with dynamically colored bezel edges (outer perimeter + screen edges).
 * - Top-right Mini CRT displays the zoomed ΛV logo + inverted digital twin projection.
 * - Label-free minimalist right control bay with Studio Knob, Tool Knob, 2 Compact Dimmers, and 6 Mechanical Switches.
 */
export function createTvAssembly(
  materials: TvMaterialLibrary,
  mainCrtMaterial: THREE.ShaderMaterial,
  miniCrtMaterial: THREE.ShaderMaterial,
  layout: TvFrameLayout,
): TvAssembly {
  const root = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const hitMaterials: THREE.Material[] = [];

  const {
    tvWidth,
    tvHeight,
    controlBayWidth,
    screenBayWidth,
    dimmerTrackHeight,
  } = layout;

  // 1. Full-Viewport Unified Control-Bezel Frame Slab & Outer Bezel Edge
  const outerShape = createRoundedRectShape(tvWidth, tvHeight, 0.17);
  const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
  });
  outerGeo.translate(0, 0, -0.46);
  disposables.push(outerGeo);
  const outerShell = new THREE.Mesh(outerGeo, materials.chassisInner);
  outerShell.castShadow = true;
  outerShell.receiveShadow = true;
  root.add(outerShell);

  // Continuous fixed dark-slate control bezel front surface inset inside the outer bezel edge
  const unifiedFaceGeo = createRoundedFaceGeometry(tvWidth - 0.12, tvHeight - 0.12, 0.14);
  disposables.push(unifiedFaceGeo);
  const unifiedFaceMesh = new THREE.Mesh(unifiedFaceGeo, materials.chassisShell);
  unifiedFaceMesh.position.z = 0.082;
  unifiedFaceMesh.receiveShadow = true;
  root.add(unifiedFaceMesh);

  // Outer perimeter bezel recessed collar groove + chamfered metallic rim matching the knob edges
  const outerCollarShape = createRoundedRectRingShape(tvWidth - 0.03, tvHeight - 0.03, 0.165, 0.045);
  const outerCollarGeo = new THREE.ExtrudeGeometry(outerCollarShape, {
    depth: 0.018,
    bevelEnabled: false,
  });
  outerCollarGeo.center();
  disposables.push(outerCollarGeo);
  const outerCollarMesh = new THREE.Mesh(outerCollarGeo, materials.buttonCollar);
  outerCollarMesh.position.z = 0.083;
  root.add(outerCollarMesh);

  const outerEdgeRingShape = createRoundedRectRingShape(tvWidth + 0.04, tvHeight + 0.04, 0.18, 0.088);
  const outerEdgeRingGeo = new THREE.ExtrudeGeometry(outerEdgeRingShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 5,
  });
  outerEdgeRingGeo.center();
  disposables.push(outerEdgeRingGeo);
  const outerEdgeRingMesh = new THREE.Mesh(outerEdgeRingGeo, materials.chassisInner);
  outerEdgeRingMesh.position.z = 0.094;
  root.add(outerEdgeRingMesh);

  // Layout inside the unified control-bezel frame: Left Main Screen + Right Hardware Bay
  // Unified screen padding so Main CRT (top, left, bottom) and Mini CRT (top, left, right) share identical margins
  const innerMargin = 0.22;
  const innerW = tvWidth - innerMargin * 2;
  const innerH = tvHeight - innerMargin * 2;
  const gapBetweenBays = 0.14;
  const rightBayW = Math.min(controlBayWidth, innerW * 0.31);
  const leftBayW = Math.max(4.6, Math.min(screenBayWidth, innerW - rightBayW - gapBetweenBays));
  const leftBayX = -innerW / 2 + leftBayW / 2;
  const ctrlBayX = innerW / 2 - rightBayW / 2;
  const apertureH = innerH;

  // 2. LEFT MAIN CRT SCREEN — inlaid cleanly with recessed collar gasket & machined bezel rim
  const crtW = leftBayW;
  const crtH = apertureH;
  const mainBackShape = createRoundedRectShape(crtW + 0.024, crtH + 0.024, 0.12);
  const mainBackGeo = new THREE.ExtrudeGeometry(mainBackShape, {
    depth: 0.04,
    bevelEnabled: false,
  });
  mainBackGeo.center();
  disposables.push(mainBackGeo);
  const mainBack = new THREE.Mesh(mainBackGeo, materials.frameVoid);
  mainBack.position.set(leftBayX, 0, 0.072);
  root.add(mainBack);

  const mainCollarShape = createRoundedRectRingShape(crtW + 0.108, crtH + 0.108, 0.155, 0.024);
  const mainCollarGeo = new THREE.ExtrudeGeometry(mainCollarShape, {
    depth: 0.016,
    bevelEnabled: false,
  });
  mainCollarGeo.center();
  disposables.push(mainCollarGeo);
  const mainCollarMesh = new THREE.Mesh(mainCollarGeo, materials.buttonCollar);
  mainCollarMesh.position.set(leftBayX, 0, 0.083);
  root.add(mainCollarMesh);

  const mainEdgeRingShape = createRoundedRectRingShape(crtW + 0.086, crtH + 0.086, 0.145, 0.046);
  const mainEdgeRingGeo = new THREE.ExtrudeGeometry(mainEdgeRingShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 5,
  });
  mainEdgeRingGeo.center();
  disposables.push(mainEdgeRingGeo);
  const mainEdgeRingMesh = new THREE.Mesh(mainEdgeRingGeo, materials.chassisInner);
  mainEdgeRingMesh.position.set(leftBayX, 0, 0.094);
  root.add(mainEdgeRingMesh);

  const crtGeo = createCurvedCrtGeometry(crtW, crtH, 0.2, 36, 24);
  disposables.push(crtGeo);
  const screenMesh = new THREE.Mesh(crtGeo, mainCrtMaterial);
  screenMesh.position.set(leftBayX, 0, 0.095);
  screenMesh.name = 'crt-screen';
  root.add(screenMesh);

  // Subtle curved smoked-glass optical sheen directly over main screen
  const glassGeo = createCurvedCrtGeometry(crtW - 0.01, crtH - 0.01, 0.212, 28, 20);
  disposables.push(glassGeo);
  const glassMesh = new THREE.Mesh(glassGeo, materials.glassReflection);
  glassMesh.position.set(leftBayX, 0, 0.11);
  glassMesh.renderOrder = 4;
  root.add(glassMesh);

  // 3. Right-Side Hardware Bay Group (sits seamlessly on the unified frame with zero border seam)
  const ctrlGroup = new THREE.Group();
  ctrlGroup.position.set(ctrlBayX, 0, 0.086);
  root.add(ctrlGroup);

  // Transparent precision calibration ticks & hairlines layered directly onto the unified bezel
  const faceplateH = apertureH;
  const faceGeo = new THREE.PlaneGeometry(2.52, 6.18);
  disposables.push(faceGeo);
  const faceplateMesh = new THREE.Mesh(faceGeo, materials.faceplate);
  faceplateMesh.position.z = 0.004;
  faceplateMesh.scale.set(rightBayW / 2.52, faceplateH / 6.18, 1);
  faceplateMesh.renderOrder = 2;
  ctrlGroup.add(faceplateMesh);

  // 4. TOP-RIGHT MINI CRT SCREEN centered horizontally between Main CRT right edge and outer right bezel edge
  // with top, left, and right padding matching Main CRT top/left/bottom padding (innerMargin)
  const crtRightX = leftBayX + crtW / 2;
  const outerRightX = tvWidth / 2;
  const miniBaySpan = Math.max(1.8, outerRightX - crtRightX);
  const miniScreenW = Math.min(rightBayW - 0.08, miniBaySpan - innerMargin * 2);
  const miniScreenH = 1.76;
  const miniSidePad = (miniBaySpan - miniScreenW) * 0.5;
  const miniCenterX = (crtRightX + outerRightX) * 0.5 - ctrlBayX;
  const miniCenterY = tvHeight / 2 - miniSidePad - miniScreenH / 2;

  // Razor-thin recessed aperture backing directly behind the inlaid mini screen with slightly rounded corners
  const miniBackShape = createRoundedRectShape(miniScreenW + 0.02, miniScreenH + 0.02, 0.064);
  const miniBackGeo = new THREE.ExtrudeGeometry(miniBackShape, {
    depth: 0.04,
    bevelEnabled: false,
  });
  miniBackGeo.center();
  disposables.push(miniBackGeo);
  const miniBack = new THREE.Mesh(miniBackGeo, materials.frameVoid);
  miniBack.position.set(miniCenterX, miniCenterY, 0.014);
  ctrlGroup.add(miniBack);

  const miniCollarShape = createRoundedRectRingShape(
    miniScreenW + 0.094,
    miniScreenH + 0.094,
    0.094,
    0.022,
  );
  const miniCollarGeo = new THREE.ExtrudeGeometry(miniCollarShape, {
    depth: 0.016,
    bevelEnabled: false,
  });
  miniCollarGeo.center();
  disposables.push(miniCollarGeo);
  const miniCollarMesh = new THREE.Mesh(miniCollarGeo, materials.buttonCollar);
  miniCollarMesh.position.set(miniCenterX, miniCenterY, 0.017);
  ctrlGroup.add(miniCollarMesh);

  const miniEdgeRingShape = createRoundedRectRingShape(
    miniScreenW + 0.074,
    miniScreenH + 0.074,
    0.085,
    0.042,
  );
  const miniEdgeRingGeo = new THREE.ExtrudeGeometry(miniEdgeRingShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.01,
    bevelSegments: 5,
  });
  miniEdgeRingGeo.center();
  disposables.push(miniEdgeRingGeo);
  const miniEdgeRingMesh = new THREE.Mesh(miniEdgeRingGeo, materials.chassisInner);
  miniEdgeRingMesh.position.set(miniCenterX, miniCenterY, 0.028);
  ctrlGroup.add(miniEdgeRingMesh);

  const miniCrtGeo = createCurvedCrtGeometry(miniScreenW, miniScreenH, 0.085, 24, 18);
  disposables.push(miniCrtGeo);
  const miniScreenMesh = new THREE.Mesh(miniCrtGeo, miniCrtMaterial);
  miniScreenMesh.position.set(miniCenterX, miniCenterY, 0.046);
  miniScreenMesh.name = 'mini-crt-screen';
  ctrlGroup.add(miniScreenMesh);

  const miniGlassGeo = createCurvedCrtGeometry(miniScreenW - 0.01, miniScreenH - 0.01, 0.092, 20, 14);
  disposables.push(miniGlassGeo);
  const miniGlass = new THREE.Mesh(miniGlassGeo, materials.glassReflection);
  miniGlass.position.set(miniCenterX, miniCenterY, 0.058);
  miniGlass.renderOrder = 4;
  ctrlGroup.add(miniGlass);

  // 5. Two Knurled 3D Rotary Knobs: Left = Studio Dial (6 Studios + 6:00 DEMO), Right = Tool Dial (8 Levels)
  const interactables: InteractiveControlNode[] = [];

  const studioKnob = createRotaryKnob(0.35, 0.25, materials, materials.ledStudio, disposables);
  studioKnob.mount.position.set(-0.6, 0.6, 0.02);
  ctrlGroup.add(studioKnob.mount);
  hitMaterials.push(studioKnob.hitMesh.material as THREE.Material);
  interactables.push({
    id: 'knob-studio',
    hitMesh: studioKnob.hitMesh,
    halfWidth: 0.44,
    halfHeight: 0.44,
  });

  const toolKnob = createRotaryKnob(0.33, 0.24, materials, materials.ledSecondary, disposables);
  toolKnob.mount.position.set(0.6, 0.6, 0.02);
  ctrlGroup.add(toolKnob.mount);
  hitMaterials.push(toolKnob.hitMesh.material as THREE.Material);
  interactables.push({
    id: 'knob-tool',
    hitMesh: toolKnob.hitMesh,
    halfWidth: 0.42,
    halfHeight: 0.42,
  });

  // 6. Spaced Vertical Precision Dimmers (Dimmer A at -0.88 & Dimmer B at +0.88)
  const dimmerA = createVerticalDimmer(
    dimmerTrackHeight,
    materials,
    materials.ledStudio,
    disposables,
  );
  dimmerA.mount.position.set(-0.88, -0.6, 0.02);
  ctrlGroup.add(dimmerA.mount);
  hitMaterials.push(dimmerA.hitMesh.material as THREE.Material);
  interactables.push({
    id: 'dimmer-a',
    hitMesh: dimmerA.hitMesh,
    halfWidth: 0.24,
    halfHeight: dimmerTrackHeight * 0.62,
  });

  const dimmerB = createVerticalDimmer(
    dimmerTrackHeight,
    materials,
    materials.ledSecondary,
    disposables,
  );
  dimmerB.mount.position.set(0.88, -0.6, 0.02);
  ctrlGroup.add(dimmerB.mount);
  hitMaterials.push(dimmerB.hitMesh.material as THREE.Material);
  interactables.push({
    id: 'dimmer-b',
    hitMesh: dimmerB.hitMesh,
    halfWidth: 0.24,
    halfHeight: dimmerTrackHeight * 0.62,
  });

  // 6b. Push-to-Talk (btn-global) stands centered vertically between the knobs and the Vault button;
  // Vault button (btn-signatures) aligns uniformly in size and vertical row pitch above the bottom 2x3 switches.
  const buttonCaps: Record<string, THREE.Group> = {};
  const buttonLeds: Record<string, THREE.Mesh> = {};
  const vaultButtonY = -1.06; // -1.72 + 0.66 uniform row pitch with btn-1 (-1.72) & btn-4 (-2.38)
  const knobBottomY = 0.6 - 0.42; // 0.18 bottom of rotary knob outer collar
  const vaultButtonTopY = vaultButtonY + 0.37 / 2; // -0.875
  const pttCenterY = Number(((knobBottomY + vaultButtonTopY) * 0.5).toFixed(3)); // -0.348

  const centerModeButtons: Array<{ id: HardwareControlId; y: number }> = [
    { id: 'btn-global', y: pttCenterY },
    { id: 'btn-signatures', y: vaultButtonY },
  ];

  for (const spec of centerModeButtons) {
    const btn = createTactileButton(0.55, 0.37, materials, materials.ledOff, disposables);
    btn.mount.position.set(0.0, spec.y, 0.02);
    ctrlGroup.add(btn.mount);
    buttonCaps[spec.id] = btn.capGroup;
    buttonLeds[spec.id] = btn.ledMesh;
    hitMaterials.push(btn.hitMesh.material as THREE.Material);
    interactables.push({
      id: spec.id,
      hitMesh: btn.hitMesh,
      halfWidth: 0.33,
      halfHeight: 0.25,
    });
  }

  // 7. Six Mechanical Push Buttons (Keyboard/Text, Record Sound, Upload File, Voice Cmd, Talk-Back, Mode/Variant)
  const buttonSpecs: Array<{
    id: HardwareControlId;
    x: number;
    y: number;
  }> = [
    { id: 'btn-0', x: -0.76, y: -1.72 },
    { id: 'btn-1', x: 0.0, y: -1.72 },
    { id: 'btn-2', x: 0.76, y: -1.72 },
    { id: 'btn-3', x: -0.76, y: -2.38 },
    { id: 'btn-4', x: 0.0, y: -2.38 },
    { id: 'btn-5', x: 0.76, y: -2.38 },
  ];

  for (const spec of buttonSpecs) {
    const btn = createTactileButton(0.55, 0.37, materials, materials.ledOff, disposables);
    btn.mount.position.set(spec.x, spec.y, 0.02);
    ctrlGroup.add(btn.mount);
    buttonCaps[spec.id] = btn.capGroup;
    buttonLeds[spec.id] = btn.ledMesh;
    hitMaterials.push(btn.hitMesh.material as THREE.Material);
    interactables.push({
      id: spec.id,
      hitMesh: btn.hitMesh,
      halfWidth: 0.33,
      halfHeight: 0.25,
    });
  }

  return {
    root,
    screenMesh,
    miniScreenMesh,
    screenSize: { width: crtW, height: crtH },
    miniScreenSize: { width: miniScreenW, height: miniScreenH },
    studioKnobPivot: studioKnob.pivot,
    toolKnobPivot: toolKnob.pivot,
    dimmerACap: dimmerA.capGroup,
    dimmerBCap: dimmerB.capGroup,
    dimmerAFill: dimmerA.fillMesh,
    dimmerBFill: dimmerB.fillMesh,
    buttonCaps,
    buttonLeds,
    interactables,
    dimmerTrackHeight,
    tvWidth,
    tvHeight,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
      hitMaterials.forEach((m) => m.dispose());
    },
  };
}
