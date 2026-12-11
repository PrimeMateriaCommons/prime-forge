import { INTRO_SLIDES } from './introVideoData';
import {
  STUDIOS,
  computeCrtAspectFit,
  computeVaultTerminalSnapshot,
  getActiveModePalette,
  getActiveToolIndex,
  getActiveToolParams,
  getTransportTimeScale,
  type TvState,
  type VaultSphereTerminalSnapshot,
} from './tvState';

interface TwinEcho {
  u: number;
  v: number;
  time: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(rgb: [number, number, number], alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${a.toFixed(3)})`;
}

/**
 * Fast deterministic pseudo-random in [-1, 1] for crisp high-voltage electric jitter
 * without visual muddiness.
 */
function electricNoise(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return (s - Math.floor(s)) * 2 - 1;
}

/**
 * Computes the target brightness multiplier for the mini-screen sphere
 * and dark liquid water:
 * - At rest (default Low Sensory standby, play/pause): dimmed & brooding (~0.32–0.48).
 * - When a studio is active, transport scrubs (rewind/forward), or an impulse fires:
 *   ramps cleanly toward full luminance.
 */
export function computeMiniSceneRestBrightness(
  state: TvState,
  impulseEnergy: number,
): number {
  const isAtRest =
    state.workstationMode === 'low-sensory' &&
    !state.introStarted &&
    (state.transportState === 'play' || state.transportState === 'pause');
  const base = isAtRest
    ? 0.28 + state.lowSensoryGlow * 0.2
    : state.workstationMode === 'low-sensory'
      ? state.transportState === 'pause'
        ? 0.42
        : 0.58
      : 0.78;
  return Math.max(0.24, Math.min(1, base + impulseEnergy * 0.35));
}

export interface MiniSphereZoomGeometry {
  vaultZoom: number;
  sphereCenterY: number;
  circleRadius: number;
  halfW: number;
  halfH: number;
  cornerRadius: number;
  meridianAlpha: number;
  cameraDist: number;
  waterSurfaceY: number;
  logoScale: number;
  logoCenterX: number;
  logoCenterY: number;
  terminalAlpha: number;
}

/**
 * Computes the mini-scene transition from default floating sphere to full-screen VΛULT terminal:
 * - At vaultZoom = 0 (default / global studio): normal floating sphere (r=152) above water waves, full ΛV logo at sphere center.
 * - At vaultZoom = 1 (VΛULT entered): the sphere border expands outward to fill the entire mini-screen
 *   (rounded rectangle hugging the full 896×640 frame), vertical meridian lines fade out completely,
 *   the Co-Pilot terminal comes into full view in default electric blue, and the ΛV logo becomes the prompt cursor.
 */
export function computeMiniSphereZoomGeometry(params: {
  vaultZoom: number;
  width: number;
  height: number;
  hoverBob: number;
  cursorTargetX?: number;
  cursorTargetY?: number;
}): MiniSphereZoomGeometry {
  const z = Math.max(0, Math.min(1, params.vaultZoom));
  const ease = z * z * (3 - 2 * z);
  const cx = params.width * 0.5;
  const baseCy = params.height * 0.398 + params.hoverBob * (1 - ease);
  const zoomedCy = params.height * 0.5;
  const sphereCenterY = baseCy + (zoomedCy - baseCy) * ease;
  const circleRadius = 152 + (284 - 152) * ease;

  const targetHalfW = Math.max(180, params.width * 0.5 - 12);
  const targetHalfH = Math.max(160, params.height * 0.5 - 12);
  const halfW = 152 + (targetHalfW - 152) * ease;
  const halfH = 152 + (targetHalfH - 152) * ease;
  const cornerRadius = 152 + (22 - 152) * ease;
  const meridianAlpha = Math.max(0, 1 - ease * 1.35);

  const cameraDist = 560 - (560 - 410) * ease;
  const waterSurfaceY = params.height * (0.725 + ease * 0.34);

  const targetCursorX = params.cursorTargetX ?? cx + 116;
  const targetCursorY = params.cursorTargetY ?? zoomedCy + targetHalfH - 44;

  const logoScale = 1 - ease * 0.78; // 1.0 -> 0.22 cursor glyph scale
  const logoCenterX = cx + (targetCursorX - cx) * ease;
  const logoCenterY = sphereCenterY + (targetCursorY - sphereCenterY) * ease;
  const terminalAlpha = Math.max(0, Math.min(1, (ease - 0.12) / 0.88));

  return {
    vaultZoom: z,
    sphereCenterY,
    circleRadius,
    halfW,
    halfH,
    cornerRadius,
    meridianAlpha,
    cameraDist,
    waterSurfaceY,
    logoScale,
    logoCenterX,
    logoCenterY,
    terminalAlpha,
  };
}

/**
 * Monochrome Mini-Screen Scene (896x640, single studio color on pure black #000000):
 * - No background wash or backdrop rays — pure black void.
 * - Audio waves moved down into the lower frame, sculpted as multi-layered liquid water
 *   touching both left and right edges cleanly with surface shimmer & reflections.
 * - Vertical meridian lines wrapping around the 3D sphere enclosing the logo,
 *   passing behind the logo on the back hemisphere and curving across the front hemisphere.
 * - When VΛULT is entered, the camera zooms into the logo sphere: the sphere becomes a
 *   read-only Co-Pilot terminal and the electricity-carved ΛV logo becomes the input cursor.
 */
export class MiniTwinRenderer {
  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly width = 896;
  private readonly height = 640;

  private echoes: TwinEcho[] = [];
  private lastActionCounts: Record<string, number> = {};
  private impulseEnergy = 0;
  private lastTimeSec = 0;
  private simTime = 0;
  private curBrightness = 0.36;
  private curPrimary: [number, number, number] = [56, 189, 248]; // Electric blue default
  private vaultZoom = 0;
  private hasRenderedOnce = false;
  private displayAspect = 896 / 640;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context for mini screen renderer');
    }
    this.ctx = context;
  }

  public setDisplayAspect(aspect: number): void {
    if (Number.isFinite(aspect) && aspect > 0.2) {
      this.displayAspect = Math.max(0.4, Math.min(3.0, aspect));
    }
  }

  public addInvertedEcho(mainU: number, mainV: number, nowSec: number): void {
    this.echoes = [...this.echoes.slice(-4), { u: 1 - mainU, v: 1 - mainV, time: nowSec }];
    this.impulseEnergy = Math.min(1.4, this.impulseEnergy + 0.65);
  }

  public triggerImpulse(strength = 0.85): void {
    this.impulseEnergy = Math.min(1.5, this.impulseEnergy + strength);
  }

  /**
   * Strokes a jagged high-voltage plasma segment between two points using strictly
   * the single monochrome studio color.
   */
  private drawElectricSegment(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    segments: number,
    jitter: number,
    seedBase: number,
    rgb: [number, number, number],
    alpha: number,
    lineWidth: number,
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.strokeStyle = rgba(rgb, alpha);
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < segments; i++) {
      const f = i / segments;
      const taper = Math.sin(f * Math.PI);
      const offset = electricNoise(seedBase + i * 1.73) * jitter * taper;
      ctx.lineTo(x0 + dx * f + nx * offset, y0 + dy * f + ny * offset);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  /**
   * Draws a multi-strand, translucent electricity-carved polyline (used to carve the
   * entire Λ and V glyphs out of crackling electric filaments).
   */
  private drawElectricCarvedStroke(
    ctx: CanvasRenderingContext2D,
    pts: readonly (readonly [number, number])[],
    rgb: [number, number, number],
    flickerStep: number,
    seedOffset: number,
    energy: number,
  ): void {
    // 1. Soft translucent plasma sheath (carved hollow neon silhouette)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(rgb, 0.16);
    ctx.lineWidth = 28;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Inner translucent carved channel
    ctx.strokeStyle = rgba(rgb, 0.26);
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.restore();

    // 2. Twin edge-carving electric arcs + central core crackling filament
    for (let s = 0; s < pts.length - 1; s++) {
      const [x0, y0] = pts[s];
      const [x1, y1] = pts[s + 1];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const edgeOffset = 8.8;
      const segs = 12;
      const jitter = 5.0 + energy * 3.6;

      // Outer carved electric edge A
      this.drawElectricSegment(
        ctx,
        x0 + nx * edgeOffset,
        y0 + ny * edgeOffset,
        x1 + nx * edgeOffset,
        y1 + ny * edgeOffset,
        segs,
        jitter,
        flickerStep * 3.1 + seedOffset + s * 17.3,
        rgb,
        0.8,
        2.25,
      );

      // Outer carved electric edge B
      this.drawElectricSegment(
        ctx,
        x0 - nx * edgeOffset,
        y0 - ny * edgeOffset,
        x1 - nx * edgeOffset,
        y1 - ny * edgeOffset,
        segs,
        jitter,
        flickerStep * 4.3 + seedOffset + s * 29.7 + 100,
        rgb,
        0.74,
        2.0,
      );

      // Inner sizzling core discharge weaving inside the translucent glyph
      this.drawElectricSegment(
        ctx,
        x0,
        y0,
        x1,
        y1,
        segs + 3,
        jitter * 1.45,
        flickerStep * 5.7 + seedOffset + s * 41.1 + 250,
        rgb,
        0.96,
        1.65,
      );

      // Subtle glowing halo filament
      this.drawElectricSegment(
        ctx,
        x0,
        y0,
        x1,
        y1,
        8,
        jitter * 0.9,
        flickerStep * 2.9 + seedOffset + s * 11.9 + 400,
        rgb,
        0.28,
        7.5,
      );
    }
  }

  private traceRoundedRectPath(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    cornerRadius: number,
  ): void {
    const r = Math.max(0, Math.min(cornerRadius, halfW, halfH));
    const x0 = cx - halfW;
    const y0 = cy - halfH;
    const w = halfW * 2;
    const h = halfH * 2;
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.lineTo(x0 + w - r, y0);
    ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
    ctx.lineTo(x0 + w, y0 + h - r);
    ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    ctx.lineTo(x0 + r, y0 + h);
    ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
    ctx.lineTo(x0, y0 + r);
    ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
    ctx.closePath();
  }

  private sampleRoundedBoxRay(
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    cornerR: number,
    angleRad: number,
    radialJitter: number,
  ): { x: number; y: number } {
    const dx = Math.cos(angleRad);
    const dy = Math.sin(angleRad);
    const r = Math.max(0, Math.min(cornerR, halfW, halfH));
    const innerW = Math.max(0, halfW - r);
    const innerH = Math.max(0, halfH - r);
    const sx = dx === 0 ? 1e9 : halfW / Math.abs(dx);
    const sy = dy === 0 ? 1e9 : halfH / Math.abs(dy);
    const tBox = Math.min(sx, sy);
    let px = dx * tBox;
    let py = dy * tBox;
    // Pull corners inward onto exact circular arc of radius r
    if (Math.abs(px) > innerW && Math.abs(py) > innerH && r > 0) {
      const qx = Math.sign(px) * innerW;
      const qy = Math.sign(py) * innerH;
      const vx = px - qx;
      const vy = py - qy;
      const vLen = Math.hypot(vx, vy) || 1;
      px = qx + (vx / vLen) * r;
      py = qy + (vy / vLen) * r;
    }
    return {
      x: cx + px + dx * radialJitter,
      y: cy + py + dy * radialJitter,
    };
  }

  /**
   * Draws the translucent foreground depth veil and electrified border framing the sphere
   * or expanding seamlessly into the full-mini-screen electric-blue terminal frame.
   */
  private drawElectricBorder(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    cornerRadius: number,
    rgb: [number, number, number],
    t: number,
    flickerStep: number,
    energy: number,
  ): void {
    const outerR = Math.max(halfW, halfH);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const veilGrad = ctx.createRadialGradient(cx, cy, outerR * 0.1, cx, cy, outerR);
    veilGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
    veilGrad.addColorStop(0.76, 'rgba(0, 0, 0, 0.24)');
    veilGrad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
    ctx.fillStyle = veilGrad;
    this.traceRoundedRectPath(ctx, cx, cy, halfW, halfH, cornerRadius);
    ctx.fill();
    ctx.restore();

    const lensGrad = ctx.createRadialGradient(cx, cy, outerR * 0.12, cx, cy, outerR);
    lensGrad.addColorStop(0, rgba(rgb, 0.04));
    lensGrad.addColorStop(0.74, rgba(rgb, 0.095));
    lensGrad.addColorStop(1, rgba(rgb, 0.2));
    ctx.fillStyle = lensGrad;
    this.traceRoundedRectPath(ctx, cx, cy, halfW, halfH, cornerRadius);
    ctx.fill();

    // Soft electric aura border
    ctx.strokeStyle = rgba(rgb, 0.28);
    ctx.lineWidth = 10;
    this.traceRoundedRectPath(ctx, cx, cy, halfW, halfH, cornerRadius);
    ctx.stroke();

    // Two overlapping crackling electric strands around the circumference / frame perimeter
    const steps = 92;
    for (let strand = 0; strand < 2; strand++) {
      ctx.strokeStyle = rgba(rgb, strand === 0 ? 0.94 : 0.56);
      ctx.lineWidth = strand === 0 ? 2.6 : 1.5;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const n = electricNoise(flickerStep * (3.7 + strand * 2.1) + i * 2.31 + strand * 83);
        const jitter =
          n * (3.2 + energy * 2.4) +
          Math.sin(a * 6 - t * 3.2 * (strand === 0 ? 1 : -1)) * 1.8;
        const pt = this.sampleRoundedBoxRay(cx, cy, halfW, halfH, cornerRadius, a, jitter);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  /**
   * Draws edge-to-edge monochrome audio waves shifted down into the lower frame
   * and layered in perspective so they read as slow, ominous dark-water swells.
   */
  private drawWaterWaves(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    rgb: [number, number, number],
    t: number,
    dir: number,
    freq: number,
    amp: number,
    cx: number,
    brightness: number,
  ): void {
    const waterTopY = h * 0.725;

    // Dim abyssal monochrome reflection beneath the hovering electric logo
    const waterReflect = ctx.createRadialGradient(
      cx,
      waterTopY + 34,
      18,
      cx,
      waterTopY + 48,
      320,
    );
    waterReflect.addColorStop(0, rgba(rgb, 0.2 * brightness));
    waterReflect.addColorStop(0.5, rgba(rgb, 0.075 * brightness));
    waterReflect.addColorStop(1, rgba(rgb, 0));
    ctx.fillStyle = waterReflect;
    ctx.fillRect(0, waterTopY - 12, w, h - waterTopY + 12);

    const layers = 6;
    for (let layer = 0; layer < layers; layer++) {
      const f = layer / (layers - 1); // 0 = distant horizon water, 1 = close foreground water
      const yBase = waterTopY + f * (h - waterTopY - 22);
      const layerFreq = freq * 0.78 * (1.25 - f * 0.4);
      const layerAmp = amp * (0.36 + f * 0.72);
      // Heavy, slow, ominous nocturnal swell velocity
      const speed = (0.52 + f * 0.44) * dir;
      const phase = layer * 1.37;

      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const nx = x / w;
        const edgeCalm = 0.35 + 0.65 * Math.sin(nx * Math.PI);
        const y =
          yBase +
          (Math.sin(nx * Math.PI * 2 * layerFreq - t * speed + phase) * 0.68 +
            Math.sin(nx * Math.PI * 2 * (layerFreq * 1.85) + t * (speed * 0.62) + phase) * 0.22 +
            Math.cos(nx * Math.PI * 2 * (layerFreq * 0.5) - t * (speed * 0.35)) * 0.1) *
            layerAmp *
            edgeCalm;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      // Trace wave crest cleanly from left edge (x = 0) to right edge (x = w), dimmed at rest
      ctx.strokeStyle = rgba(rgb, (0.16 + f * 0.62) * brightness);
      ctx.lineWidth = 1.4 + f * 2.1;
      ctx.stroke();

      // Subtle glow pass on closer water crests
      if (layer >= 2) {
        ctx.strokeStyle = rgba(rgb, (0.08 + f * 0.14) * brightness);
        ctx.lineWidth = 5 + f * 4.5;
        ctx.stroke();
      }

      // Close path down to bottom for dark abyssal liquid depth shading
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = rgba(rgb, (0.02 + f * 0.02) * brightness);
      ctx.fill();
    }

    // Slow-drifting faint specular ripples beneath the hovering logo
    for (let r = 0; r < 9; r++) {
      const rf = r / 8;
      const ry = waterTopY + 12 + rf * (h - waterTopY - 34);
      const span = 134 - rf * 56 + Math.sin(t * 0.95 + r * 1.3) * 14;
      const drift = Math.sin(t * 0.72 + r * 2.1) * 11;
      ctx.strokeStyle = rgba(rgb, 0.32 * (1 - rf * 0.55) * brightness);
      ctx.lineWidth = 1.3 + rf * 0.75;
      ctx.beginPath();
      ctx.moveTo(cx - span + drift, ry);
      ctx.lineTo(cx + span + drift, ry);
      ctx.stroke();
    }
  }

  /**
   * Renders an authentic retro read-only CRT computer terminal inside the electric-blue border
   * when VΛULT is active, streaming Push-to-Talk Gemini voice chat transcripts and audio/PTT status.
   * Returns exact canvas coordinates (cursorX, cursorY) at the active prompt where the living
   * electricity-carved ΛV glyph sits as the terminal cursor.
   */
  private drawVaultSphereTerminal(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    cornerRadius: number,
    rgb: [number, number, number],
    alpha: number,
    timeSec: number,
    snap: VaultSphereTerminalSnapshot,
  ): { cursorX: number; cursorY: number } {
    const innerHalfW = Math.max(80, halfW - 3);
    const innerHalfH = Math.max(80, halfH - 3);
    const promptY = cy + innerHalfH - 36;
    const defaultCursorX = cx + 64;
    if (alpha <= 0.01) {
      return { cursorX: defaultCursorX, cursorY: promptY };
    }

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const clipR = Math.max(8, cornerRadius - 4);
    this.traceRoundedRectPath(ctx, cx, cy, innerHalfW, innerHalfH, clipR);
    ctx.clip();

    const leftBox = cx - innerHalfW;
    const topY = cy - innerHalfH;
    const fullW = innerHalfW * 2;
    const fullH = innerHalfH * 2;

    // 1. Deep retro CRT phosphor glass backdrop (dark-slate 950 with subtle phosphor radial bloom)
    const crtBg = ctx.createRadialGradient(cx, cy - fullH * 0.06, 30, cx, cy, Math.max(innerHalfW, innerHalfH) * 1.15);
    crtBg.addColorStop(0, `rgba(7, 19, 24, ${(0.97 * alpha).toFixed(3)})`);
    crtBg.addColorStop(0.65, `rgba(4, 11, 16, ${(0.98 * alpha).toFixed(3)})`);
    crtBg.addColorStop(1, `rgba(2, 6, 10, ${(0.99 * alpha).toFixed(3)})`);
    ctx.fillStyle = crtBg;
    ctx.fillRect(leftBox, topY, fullW, fullH);

    // Subtle recessed inner retro CRT terminal bezel frame
    const inset = 10;
    ctx.strokeStyle = rgba(rgb, 0.32 * alpha);
    ctx.lineWidth = 1.5;
    this.traceRoundedRectPath(ctx, cx, cy, innerHalfW - inset, innerHalfH - inset, Math.max(6, clipR - 4));
    ctx.stroke();

    const padX = 22;
    const leftEdge = leftBox + padX;
    const rightEdge = cx + innerHalfW - padX;
    const usableW = Math.max(140, rightEdge - leftEdge);

    // 2. Retro terminal inverted title strip (VT100 / mainframe top bar)
    const titleBarY = topY + 18;
    const titleBarH = 40;
    ctx.fillStyle = rgba(rgb, 0.16 * alpha);
    ctx.fillRect(leftBox + inset + 2, titleBarY, fullW - (inset + 2) * 2, titleBarH);

    // Double retro horizontal separator under title bar
    const doubleRuleY = titleBarY + titleBarH + 4;
    ctx.strokeStyle = rgba(rgb, 0.48 * alpha);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(leftEdge, doubleRuleY);
    ctx.lineTo(rightEdge, doubleRuleY);
    ctx.moveTo(leftEdge, doubleRuleY + 4);
    ctx.lineTo(rightEdge, doubleRuleY + 4);
    ctx.stroke();

    const fitTextToWidth = (text: string, maxPx: number): string => {
      if (ctx.measureText(text).width <= maxPx) return text;
      let lo = 1;
      let hi = text.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (ctx.measureText(`${text.slice(0, mid)}…`).width <= maxPx) {
          lo = mid;
        } else {
          hi = mid - 1;
        }
      }
      return `${text.slice(0, Math.max(1, lo))}…`;
    };

    const wrapRetroLine = (prefix: string, body: string, maxPx: number): string[] => {
      const prefixW = ctx.measureText(prefix).width;
      const bodyMaxW = Math.max(80, maxPx - prefixW);
      const indent = ' '.repeat(prefix.length);
      const words = body.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
      const lines: string[] = [];
      let current = '';

      for (const rawWord of words) {
        let word = rawWord;
        // Break overly long unbroken tokens (hashes/URLs) cleanly
        while (ctx.measureText(word).width > bodyMaxW && word.length > 4) {
          let cut = word.length - 1;
          while (cut > 1 && ctx.measureText(word.slice(0, cut)).width > bodyMaxW) {
            cut--;
          }
          if (current) {
            lines.push(`${lines.length === 0 ? prefix : indent}${current}`);
            current = '';
          }
          lines.push(`${lines.length === 0 ? prefix : indent}${word.slice(0, cut)}`);
          word = word.slice(cut);
        }
        const candidate = current ? `${current} ${word}` : word;
        if (!current || ctx.measureText(candidate).width <= bodyMaxW) {
          current = candidate;
        } else {
          lines.push(`${lines.length === 0 ? prefix : indent}${current}`);
          current = word;
        }
      }
      if (current || lines.length === 0) {
        lines.push(`${lines.length === 0 ? prefix : indent}${current}`);
      }
      return lines;
    };

    ctx.textBaseline = 'middle';

    // Top bar left: retro terminal device identifier
    const titleMidY = titleBarY + titleBarH * 0.5;
    ctx.textAlign = 'left';
    ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = `rgba(186, 230, 253, ${(0.96 * alpha).toFixed(3)})`;
    ctx.fillText('VΛULT-OS v4.2 // TTY0 [READ-ONLY]', leftEdge, titleMidY);

    // Top bar right: audio mute + Gemini live status indicator
    const statusBadge =
      snap.chatStatus === 'listening'
        ? '● REC'
        : snap.chatStatus === 'transcribing'
          ? 'DECODE'
          : snap.chatStatus === 'thinking'
            ? 'GEMINI…'
            : snap.chatStatus === 'speaking'
              ? 'VOICE ♪'
              : snap.chatStatus === 'error'
                ? 'FAULT'
                : 'READY';
    const audioBadge = snap.audioMuted ? 'AUDIO:MUTE' : 'AUDIO:ON';

    ctx.textAlign = 'right';
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    const badgeColor =
      snap.chatStatus === 'listening'
        ? `rgba(251, 113, 133, ${(0.98 * alpha).toFixed(3)})`
        : snap.chatStatus === 'error'
          ? `rgba(251, 191, 36, ${(0.98 * alpha).toFixed(3)})`
          : snap.chatStatus === 'speaking' || snap.chatStatus === 'thinking'
            ? `rgba(52, 211, 153, ${(0.98 * alpha).toFixed(3)})`
            : `rgba(125, 211, 252, ${(0.92 * alpha).toFixed(3)})`;
    ctx.fillStyle = badgeColor;
    ctx.fillText(`[${statusBadge}]`, rightEdge, titleMidY);

    const statusW = ctx.measureText(`[${statusBadge}]  `).width;
    ctx.fillStyle = snap.audioMuted
      ? `rgba(148, 163, 184, ${(0.88 * alpha).toFixed(3)})`
      : `rgba(52, 211, 153, ${(0.95 * alpha).toFixed(3)})`;
    ctx.fillText(audioBadge, rightEdge - statusW, titleMidY);

    // 3. Compact bus / channel metadata row
    const metaY = doubleRuleY + 24;
    ctx.textAlign = 'left';
    ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = `rgba(148, 163, 184, ${(0.9 * alpha).toFixed(3)})`;
    const metaRightLabel = 'GEMINI · 9600-8N1';
    const metaRightW = ctx.measureText(metaRightLabel).width + 18;
    ctx.fillText(fitTextToWidth(`BUS> ${snap.channelLine}`, Math.max(120, usableW - metaRightW)), leftEdge, metaY);

    ctx.textAlign = 'right';
    ctx.fillStyle = rgba(rgb, 0.72 * alpha);
    ctx.fillText(metaRightLabel, rightEdge, metaY);

    // Dashed retro hairline below bus row
    const bodyDividerY = metaY + 18;
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = rgba(rgb, 0.3 * alpha);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftEdge, bodyDividerY);
    ctx.lineTo(rightEdge, bodyDividerY);
    ctx.stroke();
    ctx.restore();

    // 4. Full-width read-only retro computer terminal log / Gemini transcript viewport
    const promptDividerY = promptY - 30;
    const logTopY = bodyDividerY + 14;
    const logBottomY = promptDividerY - 10;
    const logH = Math.max(96, logBottomY - logTopY);
    const lineHeight = 31;
    const maxVisibleLines = Math.max(4, Math.floor(logH / lineHeight));
    const scrollBarTrackW = 8;
    const textWrapW = Math.max(120, usableW - scrollBarTrackW - 12);

    ctx.textAlign = 'left';
    ctx.font = '500 22px "JetBrains Mono", ui-monospace, monospace';

    type RenderedLine = {
      text: string;
      role: 'user' | 'assistant' | 'system' | 'live';
    };

    const allLines: RenderedLine[] = [];
    for (const msg of snap.chatMessages) {
      const prefix =
        msg.role === 'user' ? 'OPR> ' : msg.role === 'assistant' ? 'AI > ' : 'SYS> ';
      const wrapped = wrapRetroLine(prefix, msg.text, textWrapW);
      for (const line of wrapped) {
        allLines.push({ text: line, role: msg.role });
      }
    }

    const animDots = '.'.repeat(1 + (Math.floor(timeSec * 3) % 3));
    if (snap.chatStatus === 'listening') {
      const liveText = snap.liveTranscript.trim()
        ? `${snap.liveTranscript.trim()}_`
        : `LISTENING ON MIC${animDots}`;
      for (const line of wrapRetroLine('OPR> ', liveText, textWrapW)) {
        allLines.push({ text: line, role: 'live' });
      }
    } else if (snap.chatStatus === 'transcribing') {
      allLines.push({ text: `SYS> DECODING VOICE AUDIO${animDots}`, role: 'live' });
    } else if (snap.chatStatus === 'thinking') {
      allLines.push({ text: `AI > PROCESSING QUERY${animDots}`, role: 'live' });
    }

    const visibleLines = allLines.slice(-maxVisibleLines);
    const firstLineY = logTopY + lineHeight * 0.5;

    ctx.save();
    for (let i = 0; i < visibleLines.length; i++) {
      const item = visibleLines[i];
      const ly = firstLineY + i * lineHeight;
      if (item.role === 'assistant') {
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = `rgba(110, 231, 183, ${(0.96 * alpha).toFixed(3)})`;
        ctx.shadowColor = `rgba(52, 211, 153, ${(0.35 * alpha).toFixed(3)})`;
        ctx.shadowBlur = 6;
      } else if (item.role === 'user') {
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = `rgba(241, 245, 249, ${(0.97 * alpha).toFixed(3)})`;
        ctx.shadowColor = rgba(rgb, 0.28 * alpha);
        ctx.shadowBlur = 4;
      } else if (item.role === 'live') {
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = `rgba(125, 211, 252, ${(0.96 * alpha).toFixed(3)})`;
        ctx.shadowColor = rgba(rgb, 0.42 * alpha);
        ctx.shadowBlur = 6;
      } else {
        ctx.font = '500 21px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = `rgba(125, 211, 252, ${(0.68 * alpha).toFixed(3)})`;
        ctx.shadowBlur = 0;
      }
      ctx.fillText(item.text, leftEdge, ly);
    }
    ctx.restore();

    // Retro read-only scrollback indicator rail on far right edge
    const railX = rightEdge - 5;
    ctx.strokeStyle = rgba(rgb, 0.2 * alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(railX, logTopY + 4);
    ctx.lineTo(railX, logBottomY - 4);
    ctx.stroke();

    const thumbRatio = Math.min(1, maxVisibleLines / Math.max(1, allLines.length));
    const railSpan = Math.max(24, logH - 8);
    const thumbH = Math.max(18, railSpan * thumbRatio);
    ctx.strokeStyle = rgba(rgb, 0.62 * alpha);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(railX, logBottomY - 4 - thumbH);
    ctx.lineTo(railX, logBottomY - 4);
    ctx.stroke();

    // 5. Bottom Read-Only Prompt Divider & Prompt Bus (ΛV electricity glyph sits as cursor)
    ctx.strokeStyle = rgba(rgb, 0.36 * alpha);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(leftEdge, promptDividerY);
    ctx.lineTo(rightEdge, promptDividerY);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
    const promptText = fitTextToWidth(snap.cursorPrompt, Math.max(100, usableW - 140));
    const promptWidth = ctx.measureText(promptText).width;
    ctx.fillStyle = `rgba(125, 211, 252, ${((0.86 + 0.14 * Math.sin(timeSec * 4.5)) * alpha).toFixed(3)})`;
    ctx.fillText(promptText, leftEdge, promptY);

    const cursorX = Math.min(rightEdge - 36, leftEdge + promptWidth + 28);

    // Right-aligned retro read-only hint beside cursor
    const rightHint =
      snap.chatStatus === 'listening'
        ? 'CLICK MIC TO SEND'
        : snap.chatStatus === 'speaking'
          ? 'SPEAKER MUTES VOICE'
          : 'READ-ONLY · PTT [MIC]';
    ctx.textAlign = 'right';
    ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = `rgba(148, 163, 184, ${(0.76 * alpha).toFixed(3)})`;
    ctx.fillText(rightHint, rightEdge, promptY);

    // Classic blinking retro terminal cursor underline beneath the ΛV glyph
    const blink = Math.sin(timeSec * 6.5) > -0.15 ? 1 : 0.25;
    ctx.strokeStyle = rgba(rgb, 0.85 * blink * alpha);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cursorX - 24, promptY + 18);
    ctx.lineTo(cursorX + 24, promptY + 18);
    ctx.stroke();

    // 6. Subtle authentic CRT scanlines & slow phosphor refresh bar across terminal interior
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.22 * alpha).toFixed(3)})`;
    for (let sy = topY; sy < topY + fullH; sy += 4) {
      ctx.fillRect(leftBox, sy, fullW, 1.5);
    }

    const sweepY = topY + ((timeSec * 44) % (fullH + 90)) - 45;
    const sweepGrad = ctx.createLinearGradient(0, sweepY - 28, 0, sweepY + 28);
    sweepGrad.addColorStop(0, rgba(rgb, 0));
    sweepGrad.addColorStop(0.5, rgba(rgb, 0.045 * alpha));
    sweepGrad.addColorStop(1, rgba(rgb, 0));
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(leftBox, sweepY - 28, fullW, 56);

    ctx.restore();
    return { cursorX, cursorY: promptY };
  }

  public render(timeSec: number, studioIndex: number, state: TvState): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const dt = Math.min(0.1, Math.max(0.001, timeSec - this.lastTimeSec));
    this.lastTimeSec = timeSec;

    const studio = STUDIOS[studioIndex] ?? STUDIOS[0];
    const toolIndex = getActiveToolIndex(state);
    const params = getActiveToolParams(state);
    const isLowSensory = state.workstationMode === 'low-sensory';
    const isGlobalStudio = state.workstationMode === 'global-studio';
    const isVaultMode = state.workstationMode === 'agent-studio';

    const targetVaultZoom = isVaultMode ? 1 : 0;
    if (!this.hasRenderedOnce) {
      this.vaultZoom = targetVaultZoom;
      this.hasRenderedOnce = true;
    } else {
      this.vaultZoom += (targetVaultZoom - this.vaultZoom) * (1 - Math.exp(-7.5 * dt));
      if (Math.abs(targetVaultZoom - this.vaultZoom) < 0.002) {
        this.vaultZoom = targetVaultZoom;
      }
    }

    // Track momentary action impulses
    const key = `${state.workstationMode}:${studioIndex}:${toolIndex}`;
    const prevCount = this.lastActionCounts[key] ?? params.actionCount;
    if (params.actionCount !== prevCount && !isLowSensory) {
      this.impulseEnergy = Math.min(1.5, this.impulseEnergy + 1.0);
    }
    this.lastActionCounts[key] = params.actionCount;
    this.impulseEnergy = Math.max(0, this.impulseEnergy - dt * 1.9);

    const isStudioFrozen =
      isGlobalStudio &&
      params.holdActive &&
      !studio.tools[toolIndex].buttons[4].controlsAudio;

    // Transport-driven slow ominous simulation clock (keeps gentle ominous drift on Welcome Screen)
    const isWelcomeStandby = isLowSensory && !state.introStarted;
    const transportScale = isStudioFrozen
      ? 0
      : isWelcomeStandby
        ? 0.85
        : getTransportTimeScale(state.transportState);
    const spinRate = isLowSensory
      ? 0.22 + state.lowSensorySpeed * 0.32
      : 0.42 + params.dimmerA * 0.42;
    this.simTime += dt * spinRate * transportScale;

    const t = this.simTime;
    const inv = isGlobalStudio && params.invertActive;

    // Keep default electric blue (#38bdf8) of the sphere as the terminal border in Vault mode
    const palette = getActiveModePalette(state);
    const introSlideHex = isVaultMode
      ? '#38bdf8'
      : isLowSensory && state.introStarted
        ? INTRO_SLIDES[state.introSlideIndex]?.accentHex ?? palette.primaryHex
        : palette.primaryHex;
    const targetP = hexToRgb(introSlideHex);
    const colorAlpha = 1 - Math.exp(-6.5 * dt);
    for (let i = 0; i < 3; i++) {
      this.curPrimary[i] += (targetP[i] - this.curPrimary[i]) * colorAlpha;
    }

    const targetBrightness = computeMiniSceneRestBrightness(state, this.impulseEnergy);
    this.curBrightness += (targetBrightness - this.curBrightness) * (1 - Math.exp(-5.0 * dt));
    const envBrightness = this.curBrightness;

    const rgb = this.curPrimary;
    const dir = inv ? -1 : 1;
    const cx = w * 0.5;
    const hoverBob = Math.sin(t * 1.15) * 5.5;

    const preZoomGeo = computeMiniSphereZoomGeometry({
      vaultZoom: this.vaultZoom,
      width: w,
      height: h,
      hoverBob,
    });
    const logoCy = preZoomGeo.sphereCenterY;
    const circleRadius = preZoomGeo.circleRadius;
    const halfW = preZoomGeo.halfW;
    const halfH = preZoomGeo.halfH;
    const cornerRadius = preZoomGeo.cornerRadius;
    const meridianAlpha = preZoomGeo.meridianAlpha;
    const waterSurfaceY = preZoomGeo.waterSurfaceY;

    // Slower electric crackle when at rest (~9 Hz) vs active (~18 Hz); freezes on pause
    const crackleHz = isLowSensory ? 9 : 18;
    const flickerStep =
      state.transportState === 'pause'
        ? Math.floor(this.simTime * crackleHz)
        : Math.floor(timeSec * crackleHz);
    const electricEnergy = Math.min(
      1.4,
      (isLowSensory ? 0.16 : 0.42 + params.dimmerB * 0.52) + this.impulseEnergy * 0.6,
    );

    ctx.save();

    // 1. PURE BLACK VOID (background completely removed — strictly one color on black)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    // Preserve 1:1 circular proportions for the floating sphere (vaultZoom = 0),
    // and smoothly expand to full 100% mini-screen window width & height in VΛULT terminal mode (vaultZoom = 1).
    const miniFit = computeCrtAspectFit(w, h, this.displayAspect);
    const easeZoom = this.vaultZoom * this.vaultZoom * (3 - 2 * this.vaultZoom);
    const sphereFitWeight = 1 - easeZoom;
    const frameScaleX = 1 + (miniFit.scaleX - 1) * sphereFitWeight;
    const frameScaleY = 1 + (miniFit.scaleY - 1) * sphereFitWeight;
    const renderHalfW = halfW + (w * 0.5 - 4 - halfW) * easeZoom;
    const renderHalfH = halfH + (h * 0.5 - 4 - halfH) * easeZoom;
    const renderCornerR = cornerRadius + (14 - cornerRadius) * easeZoom;

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(frameScaleX, frameScaleY);
    ctx.translate(-w * 0.5, -h * 0.5);

    // 2. LOWER LIQUID AUDIO WATER WAVES (fade out cleanly as sphere expands into Vault terminal)
    if (meridianAlpha > 0.01) {
      const freq = isLowSensory ? 2.0 : 2.5 + params.dimmerA * 2.5 + toolIndex * 0.22;
      const amp = isLowSensory ? 16 : 21 + params.dimmerB * 17 + this.impulseEnergy * 11;
      this.drawWaterWaves(
        ctx,
        w,
        h,
        rgb,
        t,
        dir,
        freq,
        amp,
        cx,
        envBrightness * meridianAlpha,
      );
    }

    // 4. EXPANDING ELECTRIC BLUE BORDER, FULL-VIEW CO-PILOT TERMINAL & ΛV LOGO INPUT CURSOR
    const logoDim = 0.68 + envBrightness * 0.32;
    const logoRgb: [number, number, number] = [
      rgb[0] * logoDim,
      rgb[1] * logoDim,
      rgb[2] * logoDim,
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    this.drawElectricBorder(
      ctx,
      cx,
      logoCy,
      renderHalfW,
      renderHalfH,
      renderCornerR,
      logoRgb,
      t,
      flickerStep,
      electricEnergy,
    );

    const terminalSnap = computeVaultTerminalSnapshot(state);
    const cursorPos = this.drawVaultSphereTerminal(
      ctx,
      cx,
      logoCy,
      renderHalfW,
      renderHalfH,
      renderCornerR,
      logoRgb,
      preZoomGeo.terminalAlpha,
      timeSec,
      terminalSnap,
    );

    const finalZoomGeo = computeMiniSphereZoomGeometry({
      vaultZoom: this.vaultZoom,
      width: w,
      height: h,
      hoverBob,
      cursorTargetX: cursorPos.cursorX,
      cursorTargetY: cursorPos.cursorY,
    });

    // Entire ΛV glyph carved from translucent living electricity:
    // At vaultZoom = 0, centered inside the sphere; at vaultZoom = 1, becomes the live input cursor!
    ctx.save();
    ctx.translate(finalZoomGeo.logoCenterX, finalZoomGeo.logoCenterY);
    ctx.scale(finalZoomGeo.logoScale, finalZoomGeo.logoScale);

    const cursorPulse =
      this.vaultZoom > 0.35 ? 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(timeSec * 7.5)) : 1;
    const cursorRgb: [number, number, number] = [
      logoRgb[0] * cursorPulse,
      logoRgb[1] * cursorPulse,
      logoRgb[2] * cursorPulse,
    ];

    const lambdaPts: readonly (readonly [number, number])[] = [
      [-90, 56],
      [-34, -61],
      [20, 56],
    ];
    const veePts: readonly (readonly [number, number])[] = [
      [-7, -61],
      [46, 56],
      [100, -61],
    ];

    this.drawElectricCarvedStroke(ctx, lambdaPts, cursorRgb, flickerStep, 11.3, electricEnergy);
    this.drawElectricCarvedStroke(ctx, veePts, cursorRgb, flickerStep, 57.9, electricEnergy);

    if (this.vaultZoom < 0.65) {
      const bridges: readonly (readonly [number, number, number, number])[] = [
        [-34, -61, -42, -circleRadius + 7],
        [46, 56, 54, circleRadius - 7],
        [-90, 56, -circleRadius + 16, 62],
        [100, -61, circleRadius - 16, -68],
        [-5, -7, 17, -5],
      ];
      bridges.forEach(([x0, y0, x1, y1], idx) => {
        const pulse = electricNoise(flickerStep * 1.9 + idx * 13.7);
        if (pulse > -0.25) {
          this.drawElectricSegment(
            ctx,
            x0,
            y0,
            x1,
            y1,
            7,
            6.8 + electricEnergy * 4.0,
            flickerStep * 6.3 + idx * 31.1,
            cursorRgb,
            (0.42 + (pulse + 1) * 0.22) * logoDim * (1 - this.vaultZoom),
            1.35,
          );
        }
      });
    }

    ctx.restore();

    ctx.restore();

    // 5. Monochrome water ripple echoes on pointer interaction
    if (this.vaultZoom < 0.85) {
      for (const echo of this.echoes) {
        const age = timeSec - echo.time;
        if (age < 0 || age > 0.85) continue;
        const ex = echo.u * w;
        const ey = waterSurfaceY + (1 - echo.v) * (h - waterSurfaceY - 24);
        const alpha = (1 - age / 0.85) * 0.7 * envBrightness;
        ctx.strokeStyle = rgba(rgb, alpha);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 14 + age * 120, 4 + age * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
    ctx.restore();
  }
}
