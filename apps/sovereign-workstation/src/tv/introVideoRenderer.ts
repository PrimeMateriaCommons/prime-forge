import {
  getIntroSlideAtTime,
  type IntroSlide,
} from './introVideoData';
import { computeCrtAspectFit } from './tvState';

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Renders the 9-slide retro educational broadcast video on Architectural Vectors
 * ("The Story of the New Internet") directly onto the Main CRT 1280×768 canvas
 * so it passes through the curved CRT glass, phosphor grille, and scanlines.
 */
export function renderIntroVideoFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  introTimeSec: number,
  wallTimeSec: number,
  playing: boolean,
  hasStarted: boolean,
  channelIndex = 0,
  pageScroll = 0,
  zoomScale = 1,
  segmentIndex = 0,
  displayAspect = w / Math.max(1, h),
): void {
  const snap = getIntroSlideAtTime(introTimeSec, channelIndex, segmentIndex);
  const slide = snap.slide;
  const p = snap.slideProgress;
  // Subtle ambient motion even when paused on welcome screen, frozen tape-head feel when paused mid-video
  const animT = hasStarted ? introTimeSec : wallTimeSec * 0.35;
  const fit = computeCrtAspectFit(w, h, displayAspect);

  ctx.save();

  // 1. Deep dark-slate 905 retro broadcast backdrop (full-bleed edge-to-edge)
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 50, w * 0.5, h * 0.48, 860);
  bg.addColorStop(0, '#121d31');
  bg.addColorStop(0.55, '#090f1d');
  bg.addColorStop(1, '#04070e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle retro architectural vector blueprint grid with aspect-matched square cells
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.065)';
  ctx.lineWidth = 1;
  const gridStepX = Math.max(20, 48 * fit.scaleX);
  const gridStepY = Math.max(20, 48 * fit.scaleY);
  for (let x = gridStepX; x < w; x += gridStepX) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = gridStepY; y < h; y += gridStepY) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Retro CRT broadcast safe-frame corner brackets (aspect-compensated right angles)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 2;
  const mX = 34 * fit.scaleX;
  const mY = 34 * fit.scaleY;
  const bLenX = 24 * fit.scaleX;
  const bLenY = 24 * fit.scaleY;
  const drawBracket = (bx: number, by: number, sx: number, sy: number) => {
    ctx.beginPath();
    ctx.moveTo(bx + sx * bLenX, by);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + sy * bLenY);
    ctx.stroke();
  };
  drawBracket(mX, mY, 1, 1);
  drawBracket(w - mX, mY, -1, 1);
  drawBracket(mX, h - mY, 1, -1);
  drawBracket(w - mX, h - mY, -1, -1);

  // Apply uniform aspect-preserving scale + Dimmer A (Page Scroll) and Dimmer B (Zoom In)
  // around the CRT stage center so circles (like the .av Play button) stay perfectly round
  // and scale smoothly smaller as the screen width narrows.
  const clampedZoom = Math.max(1, Math.min(1.8, zoomScale));
  const scrollOffsetY = -Math.max(0, Math.min(1, pageScroll)) * 115 * fit.scaleY;
  const stageAnchorY = hasStarted ? h * 0.40 : h * 0.45;
  ctx.save();
  ctx.translate(w * 0.5, stageAnchorY + scrollOffsetY);
  ctx.scale(clampedZoom * fit.scaleX, clampedZoom * fit.scaleY);
  ctx.translate(-w * 0.5, -stageAnchorY);

  if (!hasStarted) {
    drawWelcomeStage(ctx, w, h, animT);
  } else {
    // Center stage area above the bottom caption/transport zone
    const stageCy = h * 0.40;
    switch (slide.visualKind) {
      case 'book':
        drawSlide1Book(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'recipe':
        drawSlide2Recipe(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'typewriter':
        drawSlide3Typewriter(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'origami':
        drawSlide4Origami(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'shield':
        drawSlide5Shield(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'house':
        drawSlide6House(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'receipt':
        drawSlide7Receipt(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'bridge':
        drawSlide8Bridge(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'try-it':
        drawSlide9TryIt(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
      case 'workstation':
        drawSlide10Workstation(ctx, w * 0.5, stageCy, p, animT, slide);
        break;
    }

    // Subtle retro VHS slide-change tracking band at the first 0.45s of each slide
    if (snap.slideElapsedSec < 0.45) {
      const f = 1 - snap.slideElapsedSec / 0.45;
      const bandY = h * (0.2 + f * 0.65);
      ctx.fillStyle = `rgba(56, 189, 248, ${(f * 0.14).toFixed(3)})`;
      ctx.fillRect(0, bandY, w, 26 * f + 6);
      ctx.fillStyle = `rgba(248, 250, 252, ${(f * 0.22).toFixed(3)})`;
      ctx.fillRect(0, bandY + 4, w, 2);
    }
  }

  ctx.restore();

  // Retro VHS pause scanline tracking bar when paused mid-playback
  if (hasStarted && !playing) {
    const pauseY = h * 0.16 + Math.sin(wallTimeSec * 0.9) * 6;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.045)';
    ctx.fillRect(0, pauseY, w, 18);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fillRect(0, pauseY + 8, w, 2);
  }

  // Subtle retro VHS scanline texture across the intro frame
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }

  ctx.restore();
}

/** Paused Welcome Screen Background: Architectural Vectors crystal geometry + floating math */
function drawWelcomeStage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
): void {
  const cx = w * 0.5;
  const cy = h * 0.46;

  // Ambient cyan & amber architectural vector horizon rings
  const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 420);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
  halo.addColorStop(0.55, 'rgba(167, 139, 250, 0.08)');
  halo.addColorStop(1, 'rgba(4, 7, 14, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 420, 0, Math.PI * 2);
  ctx.fill();

  // Concentric architectural compass circles
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 1.4;
  [185, 255, 325].forEach((r, idx) => {
    ctx.save();
    ctx.setLineDash(idx === 1 ? [10, 10] : []);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Rotating isometric vector wireframe octagon behind the welcome card
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.14);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1.6;
  const sides = 8;
  const rOuter = 290;
  const rInner = 215;
  for (let i = 0; i < sides; i++) {
    const a1 = (i / sides) * Math.PI * 2;
    const a2 = ((i + 1) / sides) * Math.PI * 2;
    const ox1 = Math.cos(a1) * rOuter;
    const oy1 = Math.sin(a1) * rOuter;
    const ox2 = Math.cos(a2) * rOuter;
    const oy2 = Math.sin(a2) * rOuter;
    const ix1 = Math.cos(a1 + 0.2) * rInner;
    const iy1 = Math.sin(a1 + 0.2) * rInner;
    ctx.beginPath();
    ctx.moveTo(ox1, oy1);
    ctx.lineTo(ox2, oy2);
    ctx.moveTo(ox1, oy1);
    ctx.lineTo(ix1, iy1);
    ctx.stroke();
  }
  ctx.restore();

  // Floating subtle math glyphs framing the outer edges
  const glyphs = [
    { ch: 'π', x: w * 0.16, y: h * 0.28, col: '#38bdf8' },
    { ch: 'Σ', x: w * 0.84, y: h * 0.28, col: '#fbbf24' },
    { ch: 'Δ', x: w * 0.14, y: h * 0.66, col: '#10b981' },
    { ch: '∞', x: w * 0.86, y: h * 0.66, col: '#a78bfa' },
    { ch: 'ΛV', x: w * 0.24, y: h * 0.48, col: '#38bdf8' },
    { ch: '.av', x: w * 0.76, y: h * 0.48, col: '#22d3ee' },
  ];
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  glyphs.forEach((g, idx) => {
    const dy = Math.sin(t * 1.4 + idx * 1.3) * 8;
    ctx.fillStyle = g.col;
    ctx.globalAlpha = 0.34;
    ctx.fillText(g.ch, g.x, g.y + dy);
  });
  ctx.globalAlpha = 1;
}

/** Helper: Draw the Security Envelope with stack of math papers inside and content_hash wax seal across the flap (Slides 4, 5, 7) */
function drawSecurityEnvelope(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number,
  accentHex: string,
  secondaryHex: string,
  showPapersStack = true,
): void {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 2.4) * 6 * scale);
  ctx.scale(scale, scale);

  // Soft holographic envelope glow
  const glow = ctx.createRadialGradient(0, 0, 14, 0, 0, 155);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.30)');
  glow.addColorStop(0.6, 'rgba(167, 139, 250, 0.12)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 155, 0, Math.PI * 2);
  ctx.fill();

  const envW = 196;
  const envH = 132;
  const ex = -envW * 0.5;
  const ey = -envH * 0.42;

  // 1. Certificate (.av) document rising slightly from inside the envelope pocket
  if (showPapersStack) {
    const paperLift = 24 + Math.sin(t * 2.1) * 4;
    const certW = envW - 28;
    const certH = 88;
    const cx0 = ex + 14;
    const cy0 = ey - paperLift;

    // Subtle backing sheet
    drawRoundedRect(ctx, cx0 + 5, cy0 - 6, certW - 10, certH, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Main Certificate (.av) tucked inside the envelope
    drawRoundedRect(ctx, cx0, cy0, certW, certH, 7);
    const certGrad = ctx.createLinearGradient(cx0, cy0, cx0 + certW, cy0 + certH);
    certGrad.addColorStop(0, '#0f2540');
    certGrad.addColorStop(0.6, '#0c1d33');
    certGrad.addColorStop(1, '#17153b');
    ctx.fillStyle = certGrad;
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Inner cyan certificate border
    drawRoundedRect(ctx, cx0 + 4, cy0 + 4, certW - 8, certH - 8, 5);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Mini top-left crimson & gold wax seal on the certificate peeking out
    const miniSealX = cx0 + 18;
    const miniSealY = cy0 + 18;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(miniSealX - 4, miniSealY + 6);
    ctx.lineTo(miniSealX - 8, miniSealY + 16);
    ctx.lineTo(miniSealX - 1, miniSealY + 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(miniSealX + 4, miniSealY + 6);
    ctx.lineTo(miniSealX + 8, miniSealY + 16);
    ctx.lineTo(miniSealX + 1, miniSealY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#be123c';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(miniSealX, miniSealY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Document header & math formula printed on the document inside
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DOCUMENT (.av)', cx0 + 34, cy0 + 15);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillText('https://secure.av · Σ(x)=π', cx0 + 34, cy0 + 31);
  }

  // 2. Security Envelope body
  drawRoundedRect(ctx, ex, ey, envW, envH, 10);
  const bodyGrad = ctx.createLinearGradient(ex, ey, ex + envW, ey + envH);
  bodyGrad.addColorStop(0, '#132a46');
  bodyGrad.addColorStop(0.55, '#0f223a');
  bodyGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner pocket fold seams
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(ex + 6, ey + envH - 6);
  ctx.lineTo(0, ey + envH * 0.42);
  ctx.lineTo(ex + envW - 6, ey + envH - 6);
  ctx.stroke();

  // 3. Closed triangular top flap folded down across the envelope
  const flapTipY = ey + envH * 0.56;
  ctx.beginPath();
  ctx.moveTo(ex + 2, ey + 2);
  ctx.lineTo(ex + envW - 2, ey + 2);
  ctx.lineTo(0, flapTipY);
  ctx.closePath();
  const flapGrad = ctx.createLinearGradient(0, ey, 0, flapTipY);
  flapGrad.addColorStop(0, '#1e3a5f');
  flapGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = flapGrad;
  ctx.fill();
  ctx.strokeStyle = secondaryHex;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // 4. Crimson & gold Wax Seal (`content_hash`) stamped directly across the flap tip
  const sealR = 26;
  const sealPulse = 1 + Math.sin(t * 3.1) * 0.04;
  ctx.save();
  ctx.translate(0, flapTipY);
  ctx.scale(sealPulse, sealPulse);

  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#be123c';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = sealR + (i % 2 === 0 ? 2.4 : -1.4);
    const sx = Math.cos(a) * rr;
    const sy = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Inner embossed wax ring
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, sealR - 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WAX SEAL', 0, -5);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 8.5px "JetBrains Mono", monospace';
  ctx.fillText('content_hash', 0, 7);
  ctx.restore();

  // Footer label on envelope bottom edge
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SECURITY ENVELOPE (.av)', 0, ey + envH - 14);

  ctx.restore();
}

/** SLIDE 1: Big colorful storybook opening up with glowing math symbols (π, Σ) floating out */
function drawSlide1Book(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  const open = 0.72 + 0.28 * easeOutCubic(Math.min(1, p * 2.6));
  const bookY = cy + 68;
  const pageW = 205 * (0.55 + 0.45 * open);
  const pageH = 132;

  // Radiant beam rising from the open book spine
  const beam = ctx.createRadialGradient(cx, bookY - 30, 12, cx, bookY - 90, 290);
  beam.addColorStop(0, `rgba(56, 189, 248, ${(0.42 * open).toFixed(3)})`);
  beam.addColorStop(0.5, `rgba(251, 191, 36, ${(0.18 * open).toFixed(3)})`);
  beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.arc(cx, bookY - 70, 290, 0, Math.PI * 2);
  ctx.fill();

  // Colorful hardcovers (left teal/blue, right warm amber/coral)
  ctx.save();
  ctx.translate(cx, bookY);

  // Left cover
  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(-pageW - 22, 6);
  ctx.lineTo(-pageW - 10, -pageH + 22);
  ctx.lineTo(0, -pageH + 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right cover
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(pageW + 22, 6);
  ctx.lineTo(pageW + 10, -pageH + 22);
  ctx.lineTo(0, -pageH + 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream glowing open pages with gentle curved arch
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;

  // Left page
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.quadraticCurveTo(-pageW * 0.5, -10, -pageW, 2);
  ctx.lineTo(-pageW + 10, -pageH + 14);
  ctx.quadraticCurveTo(-pageW * 0.5, -pageH + 2, 0, -pageH + 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right page
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.quadraticCurveTo(pageW * 0.5, -10, pageW, 2);
  ctx.lineTo(pageW - 10, -pageH + 14);
  ctx.quadraticCurveTo(pageW * 0.5, -pageH + 2, 0, -pageH + 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Colorful storybook text lines on pages
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const ly = -pageH + 42 + i * 20;
    ctx.beginPath();
    ctx.moveTo(-pageW + 30, ly - 10);
    ctx.lineTo(-22, ly + 4);
    ctx.moveTo(22, ly + 4);
    ctx.lineTo(pageW - 30, ly - 10);
    ctx.stroke();
  }

  // Spine highlight
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-5, -pageH + 34, 10, pageH - 12);
  ctx.restore();

  // Hero floating glowing math symbols (π, Σ, plus orbiting Δ, ∞, +, λ)
  const floaters = [
    { ch: 'π', dx: -74, dy: -115, size: 84, col: slide.accentHex, phase: 0 },
    { ch: 'Σ', dx: 76, dy: -118, size: 82, col: slide.secondaryHex, phase: 1.4 },
    { ch: 'Δ', dx: -175, dy: -66, size: 42, col: '#34d399', phase: 2.3 },
    { ch: '∞', dx: 176, dy: -62, size: 44, col: '#a78bfa', phase: 3.1 },
    { ch: 'ΛV', dx: 0, dy: -172, size: 46, col: '#f8fafc', phase: 0.7 },
  ];

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of floaters) {
    const rise = open * f.dy;
    const bob = Math.sin(t * 2.4 + f.phase) * 10;
    const fx = cx + f.dx * open;
    const fy = bookY - 30 + rise + bob;

    ctx.save();
    ctx.shadowColor = f.col;
    ctx.shadowBlur = 24;
    ctx.fillStyle = f.col;
    ctx.font = `700 ${f.size}px "Chakra Petch", sans-serif`;
    ctx.fillText(f.ch, fx, fy);
    ctx.restore();
  }
}

/** SLIDE 2: Giant retro recipe card with simple math equations (1 + 1 = 2) and a glowing triangle */
function drawSlide2Recipe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  const cardW = 660;
  const cardH = 350;
  const x = cx - cardW * 0.5;
  const y = cy - cardH * 0.5 + 8;
  const pop = easeOutCubic(Math.min(1, p * 3.2));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.92 + 0.08 * pop, 0.92 + 0.08 * pop);
  ctx.translate(-cx, -cy);

  // Drop shadow & dark-slate glass retro recipe card
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 28;
  drawRoundedRect(ctx, x, y, cardW, cardH, 16);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = slide.accentHex;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top recipe card header stripe (classic index card crimson/amber rule)
  ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
  drawRoundedRect(ctx, x + 2, y + 2, cardW - 4, 62, 14);
  ctx.fill();
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 66);
  ctx.lineTo(x + cardW - 18, y + 66);
  ctx.stroke();

  // Horizontal blue index-card ruled lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 5; row++) {
    const ry = y + 114 + row * 48;
    ctx.beginPath();
    ctx.moveTo(x + 24, ry);
    ctx.lineTo(x + cardW - 24, ry);
    ctx.stroke();
  }

  // Card header text
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIVERSAL RECIPE CARD · № 01', x + 32, y + 36);

  // Animated math equations on left half (readable immediately, brightening smoothly)
  const eqAlpha1 = 0.85 + 0.15 * easeOutCubic(Math.min(1, p * 4));
  const eqAlpha2 = 0.65 + 0.35 * easeOutCubic(Math.min(1, p * 3));
  const eqAlpha3 = 0.55 + 0.45 * easeOutCubic(Math.min(1, Math.max(0, (p - 0.1) * 3)));

  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillStyle = `rgba(248, 250, 252, ${eqAlpha1.toFixed(3)})`;
  ctx.fillText('1 + 1 = 2', x + 44, y + 122);

  ctx.fillStyle = `rgba(56, 189, 248, ${eqAlpha2.toFixed(3)})`;
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.fillText('a² + b² = c²', x + 44, y + 194);

  ctx.fillStyle = `rgba(52, 211, 153, ${eqAlpha3.toFixed(3)})`;
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText('TRUE FOREVER ✓', x + 44, y + 266);

  // Glowing geometric right triangle diagram on right half of the recipe card
  const tx = x + cardW - 180;
  const ty = y + 260;
  const triSize = 148;
  const pulse = 1 + Math.sin(t * 2.5) * 0.03;

  ctx.save();
  ctx.translate(tx, ty - 65);
  ctx.scale(pulse, pulse);
  ctx.translate(-tx, -(ty - 65));

  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.beginPath();
  ctx.moveTo(tx - triSize * 0.55, ty);
  ctx.lineTo(tx + triSize * 0.55, ty);
  ctx.lineTo(tx - triSize * 0.55, ty - triSize * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Right-angle square marker
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(tx - triSize * 0.55, ty - 22, 22, 22);

  // Vertex dots & side labels
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('a', tx - triSize * 0.55 - 22, ty - triSize * 0.45);
  ctx.fillText('b', tx, ty + 24);
  ctx.fillText('c', tx + 22, ty - triSize * 0.55);
  ctx.restore();

  ctx.restore();
}

/** SLIDE 3: Vintage typewriter typing pure math onto a glowing (.av) Certificate with a calculator built into the certificate */
function drawSlide3Typewriter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  const rise = 0.62 + 0.38 * easeOutCubic(Math.min(1, p * 2.4));
  const paperW = 368;
  const paperH = 228;
  const paperX = cx - paperW * 0.5;
  const paperY = cy - 183 + (1 - rise) * 40;

  // 1. Glowing (.av) Certificate emerging from the typewriter roller
  ctx.save();
  ctx.shadowColor = slide.accentHex;
  ctx.shadowBlur = 26;
  drawRoundedRect(ctx, paperX, paperY, paperW, paperH, 12);
  const certGrad = ctx.createLinearGradient(paperX, paperY, paperX + paperW, paperY + paperH);
  certGrad.addColorStop(0, '#0f2540');
  certGrad.addColorStop(0.55, '#0c1d33');
  certGrad.addColorStop(1, '#17153b');
  ctx.fillStyle = certGrad;
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Inner ornate certificate double border
  drawRoundedRect(ctx, paperX + 7, paperY + 7, paperW - 14, paperH - 14, 8);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle guilloche / coordinate gridlines inside the certificate
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
  ctx.lineWidth = 1;
  for (let gx = paperX + 24; gx < paperX + paperW - 16; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, paperY + 10);
    ctx.lineTo(gx, paperY + paperH - 10);
    ctx.stroke();
  }
  for (let gy = paperY + 24; gy < paperY + paperH - 12; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(paperX + 10, gy);
    ctx.lineTo(paperX + paperW - 10, gy);
    ctx.stroke();
  }

  // Title bar header across the top of the certificate: A V = ARCHITECTURAL VECTORS
  drawRoundedRect(ctx, paperX + 18, paperY + 14, paperW - 36, 26, 6);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A V = ARCHITECTURAL VECTORS', paperX + paperW * 0.5, paperY + 27);

  // Certificate title banner
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CERTIFICATE (.av)', paperX + 22, paperY + 54);

  // Gold divider rule below the certificate header
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(paperX + 18, paperY + 70);
  ctx.lineTo(paperX + paperW - 18, paperY + 70);
  ctx.stroke();

  // Animated typed math characters appearing onto the (.av) Certificate
  const typedLine = 'Σ(x) → π · 1+1=2';
  const charCount = Math.min(typedLine.length, Math.floor(p * 26) + 7);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(typedLine.slice(0, charCount), paperX + 24, paperY + 96);

  // Stamped glowing `CERTIFICATE (.av)` · `OFFICIAL MATH PROOF` badge on the left
  drawRoundedRect(ctx, paperX + 20, paperY + 126, 224, 72, 8);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CERTIFICATE (.av)', paperX + 32, paperY + 148);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('content_hash: 0x9f8c..4a2e', paperX + 32, paperY + 170);
  ctx.fillStyle = '#34d399';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('VERIFIED MATH PROOF ✓', paperX + 32, paperY + 187);

  // Built-in luminous calculator embedded directly into the certificate on the right
  const calcX = paperX + paperW - 106;
  const calcY = paperY + 114;
  const calcW = 86;
  const calcH = 88;
  drawRoundedRect(ctx, calcX, calcY, calcW, calcH, 8);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#a78bfa';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Calculator LCD readout screen
  drawRoundedRect(ctx, calcX + 8, calcY + 8, calcW - 16, 22, 4);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.fill();
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('1+1=2', calcX + calcW - 12, calcY + 19);

  // Calculator keypad buttons built into the paper (3x2 grid with glowing active key)
  const calcKeys = ['7', '8', '+', '4', '5', '='];
  const activeCalcKey = Math.floor(t * 4.5) % calcKeys.length;
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const kx = calcX + 10 + c * 23;
      const ky = calcY + 36 + r * 22;
      const isLit = idx === activeCalcKey;
      drawRoundedRect(ctx, kx, ky, 20, 18, 3);
      ctx.fillStyle = isLit ? 'rgba(56, 189, 248, 0.42)' : 'rgba(30, 41, 59, 0.95)';
      ctx.fill();
      ctx.strokeStyle = isLit ? '#38bdf8' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = isLit ? '#f8fafc' : '#cbd5e1';
      ctx.fillText(calcKeys[idx], kx + 10, ky + 9.5);
    }
  }
  ctx.restore();

  // 2. Retro mechanical typewriter body below the envelope
  const twY = cy + 36;
  // Roller bar (platen)
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, cx - 220, twY - 22, 440, 28, 12);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Carriage knobs
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(cx - 242, twY - 14, 22, 12);
  ctx.fillRect(cx + 220, twY - 14, 22, 12);

  // Main chassis body
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 205, twY);
  ctx.lineTo(cx + 205, twY);
  ctx.lineTo(cx + 245, twY + 132);
  ctx.lineTo(cx - 245, twY + 132);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Typing keys (3 staggered rows of round vintage keys, animated pressing)
  const activeKey = Math.floor(t * 7.5) % 24;
  let kIdx = 0;
  for (let row = 0; row < 3; row++) {
    const count = 9 - row;
    const rowW = count * 42;
    const ky = twY + 34 + row * 32;
    for (let c = 0; c < count; c++) {
      const kx = cx - rowW * 0.5 + 21 + c * 42;
      const pressed = kIdx === activeKey;
      ctx.fillStyle = pressed ? '#38bdf8' : '#0f172a';
      ctx.strokeStyle = pressed ? '#f8fafc' : '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(kx, ky + (pressed ? 3 : 0), 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      kIdx++;
    }
  }
}

/** Helper: Draw the (.av) Certificate document with the wax seal in its top-left corner, content addresses, and domain https://secure.av */
function drawCertificateWithTopLeftWaxSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number,
): void {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 2.2) * 5 * scale);
  ctx.scale(scale, scale);

  const cw = 252;
  const ch = 176;
  const x = -cw * 0.5;
  const y = -ch * 0.5;

  // Soft certificate glow
  ctx.shadowColor = 'rgba(56, 189, 248, 0.35)';
  ctx.shadowBlur = 22;

  // Outer certificate frame
  drawRoundedRect(ctx, x, y, cw, ch, 12);
  const certGrad = ctx.createLinearGradient(x, y, x + cw, y + ch);
  certGrad.addColorStop(0, '#0f2540');
  certGrad.addColorStop(0.55, '#0c1d33');
  certGrad.addColorStop(1, '#17153b');
  ctx.fillStyle = certGrad;
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Inner ornate certificate double border
  drawRoundedRect(ctx, x + 7, y + 7, cw - 14, ch - 14, 8);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Domain pill header on the top-right of the certificate: https://secure.av
  drawRoundedRect(ctx, x + 52, y + 14, cw - 66, 28, 6);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('https://secure.av', x + 52 + (cw - 66) * 0.5, y + 28);

  // Document title banner
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 12.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DOCUMENT (.av)', x + 56, y + 56);

  // Divider rule
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 72);
  ctx.lineTo(x + cw - 18, y + 72);
  ctx.stroke();

  // Content Addresses block inside certificate body
  drawRoundedRect(ctx, x + 16, y + 80, cw - 32, 78, 6);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.fillText('CONTENT ADDRESSES:', x + 26, y + 96);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('content_hash: 0x9f8c..4a2e', x + 26, y + 116);

  ctx.fillStyle = '#a78bfa';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('addr: av://sha256/7b41..e9', x + 26, y + 135);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillText('math: Σ f(x) = π · verified', x + 26, y + 151);

  // Crimson & gold Wax Seal stamped in the TOP-LEFT CORNER of the certificate
  const sealX = x + 22;
  const sealY = y + 26;
  const sealR = 26;
  const sealPulse = 1 + Math.sin(t * 3.1) * 0.04;

  ctx.save();
  ctx.translate(sealX, sealY);
  ctx.scale(sealPulse, sealPulse);

  // Gold ribbon tails beneath the top-left wax seal
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(-10, 14);
  ctx.lineTo(-18, 36);
  ctx.lineTo(-8, 31);
  ctx.lineTo(-2, 38);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(10, 14);
  ctx.lineTo(18, 36);
  ctx.lineTo(8, 31);
  ctx.lineTo(2, 38);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#be123c';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = sealR + (i % 2 === 0 ? 2.4 : -1.4);
    const sx = Math.cos(a) * rr;
    const sy = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, sealR - 5.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WAX SEAL', 0, -4.5);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 7.8px "JetBrains Mono", monospace';
  ctx.fillText('content_hash', 0, 6.5);
  ctx.restore();

  ctx.restore();
}

/** SLIDE 4: The (.av) Certificate going into the sealed Security Envelope (same envelope as Slide 07) */
function drawSlide4Origami(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  const morph = 0.45 + 0.55 * easeInOutQuad(Math.min(1, p * 1.9));
  const slideOffset = Math.sin(t * 2.0) * 6 + morph * 10;

  // Left: The (.av) Certificate document sliding toward the sealed Security Envelope
  const certLeftX = cx - 268 + slideOffset;
  drawCertificateWithTopLeftWaxSeal(ctx, certLeftX, cy + 6, 0.78, t);

  // Transformation flow chevrons guiding the Certificate into the sealed Security Envelope
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const ax = cx - 144 + i * 18;
    const pulse = 0.45 + 0.55 * Math.sin(t * 4.5 - i * 0.9);
    ctx.strokeStyle = `rgba(34, 211, 238, ${pulse.toFixed(3)})`;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax - 7, cy - 12);
    ctx.lineTo(ax + 5, cy);
    ctx.lineTo(ax - 7, cy + 12);
    ctx.stroke();
  }
  ctx.restore();

  // Center: The sealed Security Envelope with the Certificate inside and content_hash wax seal across the flap (same envelope as Slide 07)
  const envX = cx + 8;
  drawSecurityEnvelope(ctx, envX, cy + 12, 0.96, t, '#38bdf8', slide.accentHex, true);

  // Right-side taxonomy cards showing wax seal rule
  const cards = [
    { dx: 282, dy: -72, title: 'DOCUMENT (.av)', sub: 'Sealed inside envelope', border: '#38bdf8' },
    { dx: 282, dy: 4, title: 'content_hash', sub: 'Wax seal across the flap', border: '#fbbf24' },
    { dx: 282, dy: 80, title: 'CHANGE 1 WORD', sub: 'The wax seal breaks!', border: '#f43f5e' },
  ];
  ctx.save();
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const dx = cx + c.dx;
    const dy = cy + c.dy;

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.42)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(envX + 98, cy + c.dy * 0.25);
    ctx.lineTo(dx - 90, dy);
    ctx.stroke();
    ctx.setLineDash([]);

    drawRoundedRect(ctx, dx - 90, dy - 26, 180, 52, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = c.border;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.title, dx, dy - 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(c.sub, dx, dy + 10);
  }
  ctx.restore();
}

/** SLIDE 5: Certificate with top-left wax seal, content addresses & https://secure.av paired with the Green Shield + TLS Lock badge */
function drawSlide5Shield(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  _slide: IntroSlide,
): void {
  // Left: Certificate document with top-left wax seal, content addresses, and domain https://secure.av
  drawCertificateWithTopLeftWaxSeal(ctx, cx - 188, cy + 8, 1.02, t);

  // Right: Green Shield with TLS Lock banner (modeled directly on /public/assets/aistudio/SSL_196c7dd5.png with TLS lock)
  const sx = cx + 112;
  const sy = cy + 4;
  const shieldPop = 0.9 + 0.1 * easeOutCubic(Math.min(1, p * 3.0));
  const pulse = 1 + Math.sin(t * 2.8) * 0.03;

  // Expanding lime-emerald trust rings behind the shield + TLS lock badge
  for (let r = 0; r < 3; r++) {
    const wave = (t * 0.55 + r / 3) % 1;
    ctx.strokeStyle = `rgba(132, 204, 22, ${((1 - wave) * 0.42).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(sx + 48, sy, 85 + wave * 150, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(shieldPop * pulse, shieldPop * pulse);

  // 1. Right-hand green rectangular banner extending from behind the shield (holds the TLS lock)
  const bannerX = 42;
  const bannerY = -66;
  const bannerW = 166;
  const bannerH = 132;
  drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 6);
  ctx.fillStyle = '#76c71e';
  ctx.fill();

  // Diagonal long-shadow across the green banner behind the TLS lock (matching SSL_196c7dd5.png aesthetic)
  ctx.save();
  ctx.beginPath();
  drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 6);
  ctx.clip();
  ctx.fillStyle = '#62b114';
  ctx.beginPath();
  ctx.moveTo(bannerX + 20, bannerY);
  ctx.lineTo(bannerX + 118, bannerY - 12);
  ctx.lineTo(bannerX + bannerW + 24, bannerY + bannerH + 16);
  ctx.lineTo(bannerX + 54, bannerY + bannerH + 16);
  ctx.closePath();
  ctx.fill();

  // Subtle dark shadow curve cast by the shield edge onto the left side of the banner
  ctx.fillStyle = 'rgba(65, 117, 11, 0.45)';
  ctx.beginPath();
  ctx.moveTo(bannerX, bannerY);
  ctx.lineTo(bannerX + 58, bannerY);
  ctx.quadraticCurveTo(bannerX + 54, 18, bannerX + 14, bannerY + bannerH);
  ctx.lineTo(bannerX, bannerY + bannerH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Cream-white TLS Padlock inside the right green banner
  const lockCx = bannerX + 94;
  const lockCy = 6;
  // Padlock shackle arch
  ctx.strokeStyle = '#f4f8e1';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lockCx - 16, lockCy - 12);
  ctx.lineTo(lockCx - 16, lockCy - 30);
  ctx.arc(lockCx, lockCy - 30, 16, Math.PI, 0, false);
  ctx.lineTo(lockCx + 16, lockCy - 12);
  ctx.stroke();

  // Padlock body
  drawRoundedRect(ctx, lockCx - 29, lockCy - 14, 58, 54, 4);
  ctx.fillStyle = '#f4f8e1';
  ctx.fill();

  // Bold green "TLS" text inside the padlock body
  ctx.fillStyle = '#68b817';
  ctx.font = '800 22px "Chakra Petch", "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TLS', lockCx, lockCy + 14);

  // 3. Foreground two-tone Lime-Green Shield on the left
  ctx.shadowColor = 'rgba(101, 163, 13, 0.42)';
  ctx.shadowBlur = 24;

  // Outer shield path
  const traceOuterShield = () => {
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.lineTo(94, -68);
    ctx.lineTo(94, 4);
    ctx.quadraticCurveTo(90, 82, 0, 124);
    ctx.quadraticCurveTo(-90, 82, -94, 4);
    ctx.lineTo(-94, -68);
    ctx.closePath();
  };

  traceOuterShield();
  ctx.fillStyle = '#8cd327';
  ctx.fill();
  ctx.shadowBlur = 0;

  // Diagonal two-tone shading on the outer shield
  ctx.save();
  traceOuterShield();
  ctx.clip();
  ctx.fillStyle = '#73be19';
  ctx.beginPath();
  ctx.moveTo(-36, -125);
  ctx.lineTo(105, -125);
  ctx.lineTo(105, 130);
  ctx.lineTo(28, 130);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 4. Cream-white inner shield panel
  const traceInnerShield = () => {
    ctx.beginPath();
    ctx.moveTo(0, -94);
    ctx.lineTo(74, -54);
    ctx.lineTo(74, 2);
    ctx.quadraticCurveTo(70, 66, 0, 100);
    ctx.quadraticCurveTo(-70, 66, -74, 2);
    ctx.lineTo(-74, -54);
    ctx.closePath();
  };

  traceInnerShield();
  ctx.fillStyle = '#f6f9e8';
  ctx.fill();

  // Subtle diagonal two-tone tint on inner cream shield
  ctx.save();
  traceInnerShield();
  ctx.clip();
  ctx.fillStyle = '#eef4d5';
  ctx.beginPath();
  ctx.moveTo(-24, -100);
  ctx.lineTo(84, -100);
  ctx.lineTo(84, 110);
  ctx.lineTo(20, 110);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. Bold green Checkmark inside the cream shield
  const checkProg = 0.78 + 0.22 * easeOutCubic(Math.min(1, p * 3.0));
  ctx.strokeStyle = '#7ac41b';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, 4);
  if (checkProg < 0.45) {
    const f = checkProg / 0.45;
    ctx.lineTo(-34 + 24 * f, 4 + 26 * f);
  } else {
    const f = (checkProg - 0.45) / 0.55;
    ctx.lineTo(-10, 30);
    ctx.lineTo(-10 + 50 * f, 30 - 62 * f);
  }
  ctx.stroke();

  ctx.restore();
}

/** Helper: Draw a house styled as an open Security Envelope (open triangular top flap as the roof, envelope pocket fold seams on the walls, and a crimson & gold Wax Seal centered directly above the front door) */
function drawOpenEnvelopeHouse(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  scaleX: number,
  scaleY: number,
  t: number,
  accentHex: string,
  showMathBricks: boolean,
): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(scaleX, scaleY);

  const wallW = 270;
  const wallH = 160;
  const wx = -wallW * 0.5;
  const wy = -wallH;

  // 1. Open triangular envelope top flap pointing upward as the pitched roof
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.moveTo(wx - 12, wy + 2);
  ctx.lineTo(0, wy - 126);
  ctx.lineTo(wx + wallW + 12, wy + 2);
  ctx.closePath();
  const flapGrad = ctx.createLinearGradient(0, wy - 126, 0, wy + 2);
  flapGrad.addColorStop(0, '#1e3a5f');
  flapGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = flapGrad;
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Inner open-flap lining trim
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(wx + 8, wy - 2);
  ctx.lineTo(0, wy - 110);
  ctx.lineTo(wx + wallW - 8, wy - 2);
  ctx.stroke();

  // Glowing .av badge on the open envelope roof flap
  ctx.fillStyle = '#34d399';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('.av', 0, wy - 56);

  // 2. Envelope body (the house walls)
  drawRoundedRect(ctx, wx, wy, wallW, wallH, 10);
  const bodyGrad = ctx.createLinearGradient(wx, wy, wx + wallW, wy + wallH);
  bodyGrad.addColorStop(0, '#132a46');
  bodyGrad.addColorStop(0.55, '#0f223a');
  bodyGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Open envelope pocket V-crease from top corners down toward the seal above the door
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.moveTo(wx + 4, wy + 2);
  ctx.lineTo(0, wy + 52);
  ctx.lineTo(wx + wallW - 4, wy + 2);
  ctx.closePath();
  ctx.fill();

  // Envelope diagonal pocket fold seams across the facade
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.48)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  // Upper V pocket lip meeting at the seal above the door
  ctx.moveTo(wx + 4, wy + 2);
  ctx.lineTo(0, wy + 52);
  ctx.lineTo(wx + wallW - 4, wy + 2);
  // Lower diagonal envelope pocket folds from bottom corners toward the center
  ctx.moveTo(wx + 6, -4);
  ctx.lineTo(-34, -84);
  ctx.moveTo(wx + wallW - 6, -4);
  ctx.lineTo(34, -84);
  ctx.stroke();

  // Optional glowing math symbols along the left and right envelope wall panels
  if (showMathBricks) {
    const mathBricks = ['π', 'Σ', '+', '=', 'Δ', '√', '∞', '1', '2', 'ΛV'];
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        // Leave center clear for the wax seal above the door and the door itself
        if (c >= 2 && c <= 3) continue;
        const bx = -106 + c * 42;
        const by = -124 + r * 42;
        const sym = mathBricks[(r * 6 + c) % mathBricks.length];
        ctx.fillStyle = (r + c) % 2 === 0 ? '#38bdf8' : '#fbbf24';
        ctx.globalAlpha = 0.74 + Math.sin(t * 2.4 + r + c) * 0.2;
        ctx.fillText(sym, bx, by);
      }
    }
    ctx.globalAlpha = 1;
  }

  // 3. Warm welcoming front door at bottom-center of the envelope house
  const doorW = 64;
  const doorH = 82;
  drawRoundedRect(ctx, -doorW * 0.5, -doorH, doorW, doorH, 8);
  ctx.fillStyle = '#1e3a5f';
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  // Doorknob
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(18, -doorH * 0.5, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // 4. Crimson & gold Wax Seal positioned directly ABOVE the door
  const sealY = -doorH - 32;
  const sealR = 24;
  const sealPulse = 1 + Math.sin(t * 3.1) * 0.04;
  ctx.save();
  ctx.translate(0, sealY);
  ctx.scale(sealPulse, sealPulse);

  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#be123c';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = sealR + (i % 2 === 0 ? 2.4 : -1.4);
    const sx = Math.cos(a) * rr;
    const sy = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Inner embossed wax ring
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, sealR - 5.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WAX SEAL', 0, -4.5);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 7.8px "JetBrains Mono", monospace';
  ctx.fillText('content_hash', 0, 6);
  ctx.restore();

  ctx.restore();
}

/** SLIDE 6: Open-envelope house with wax seal above the door + white picket fence + crossed-out "For Sale" sign */
function drawSlide6House(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  const groundY = cy + 134;
  const build = 0.88 + 0.12 * easeOutCubic(Math.min(1, p * 2.5));

  // Soft glowing ground horizon
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 420, groundY);
  ctx.lineTo(cx + 420, groundY);
  ctx.stroke();

  // White picket fence spanning left and right of the open-envelope house
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - 380, groundY - 42, 760, 8);
  ctx.fillRect(cx - 380, groundY - 20, 760, 8);
  for (let x = cx - 370; x <= cx + 370; x += 28) {
    if (x > cx - 155 && x < cx + 105) continue; // opening in front of house
    ctx.beginPath();
    ctx.moveTo(x - 7, groundY);
    ctx.lineTo(x - 7, groundY - 52);
    ctx.lineTo(x, groundY - 64);
    ctx.lineTo(x + 7, groundY - 52);
    ctx.lineTo(x + 7, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Open-envelope house with a wax seal above the door!
  const hx = cx - 30;
  const hy = groundY;
  drawOpenEnvelopeHouse(ctx, hx, hy, 1, build, t, slide.accentHex, true);

  // "FOR SALE" sign on the right lawn, dramatically crossed out!
  const signX = cx + 235;
  const signY = groundY;
  ctx.fillStyle = '#64748b';
  ctx.fillRect(signX - 5, signY - 122, 10, 122);
  ctx.fillRect(signX - 66, signY - 118, 132, 8);

  drawRoundedRect(ctx, signX - 58, signY - 106, 116, 62, 6);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 20px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FOR SALE', signX, signY - 74);

  // Animated bold crimson X crossing out the For Sale sign
  const xProg = 0.72 + 0.28 * easeOutCubic(Math.min(1, p * 2.8));
  if (xProg > 0) {
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(signX - 54, signY - 102);
    ctx.lineTo(signX - 54 + 108 * Math.min(1, xProg * 2), signY - 102 + 54 * Math.min(1, xProg * 2));
    if (xProg > 0.5) {
      const f2 = (xProg - 0.5) * 2;
      ctx.moveTo(signX + 54, signY - 102);
      ctx.lineTo(signX + 54 - 108 * f2, signY - 102 + 54 * f2);
    }
    ctx.stroke();
  }
}

/** SLIDE 7: Security Envelope with the wax seal printing out a long, curly Proof-of-Work receipt */
function drawSlide7Receipt(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  // Left: Security Envelope with the wax seal across the flap (in place of the work engine example)
  drawSecurityEnvelope(ctx, cx - 220, cy + 4, 0.96, t, '#38bdf8', slide.accentHex, true);

  // Long curly receipt ribbon streaming out on the right
  const printLen = 0.72 + 0.28 * easeOutCubic(Math.min(1, p * 2.2));
  const rx = cx - 40;
  const ry = cy - 148;
  const rw = 290;
  const rh = 90 + printLen * 205;

  ctx.save();
  // Curly bottom tail curling forward
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(245, 158, 11, 0.25)';
  ctx.shadowBlur = 24;

  ctx.beginPath();
  ctx.moveTo(rx, ry);
  // Perforated zigzag top edge
  for (let i = 0; i <= 14; i++) {
    ctx.lineTo(rx + (i / 14) * rw, ry + (i % 2 === 0 ? 0 : 8));
  }
  // Right wavy curly side
  ctx.bezierCurveTo(rx + rw + 28, ry + rh * 0.45, rx + rw - 32, ry + rh * 0.78, rx + rw + 22, ry + rh);
  // Bottom edge
  ctx.lineTo(rx + 22, ry + rh);
  // Left wavy curly side
  ctx.bezierCurveTo(rx - 32, ry + rh * 0.78, rx + 28, ry + rh * 0.45, rx, ry);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Receipt header & line items (Proof of Work!)
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ PROOF OF WORK ★', rx + rw * 0.5, ry + 34);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(rx + 24, ry + 54);
  ctx.lineTo(rx + rw - 24, ry + 54);
  ctx.stroke();
  ctx.setLineDash([]);

  const lines = [
    'STEP 1  COMPUTE      ✓',
    'STEP 2  VERIFY       ✓',
    'STEP 3  TIMESTAMP    ✓',
    'STEP 4  RECORD       ✓',
    'RESULT  100% REAL    ✓',
  ];
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  lines.forEach((ln, idx) => {
    const ly = ry + 84 + idx * 34;
    if (ly < ry + rh - 36) {
      ctx.fillStyle = idx === 4 ? '#059669' : '#1e293b';
      ctx.fillText(ln, rx + 30, ly);
    }
  });

  // Glowing verified stamp on bottom of receipt
  if (printLen > 0.72) {
    ctx.save();
    ctx.translate(rx + rw * 0.52, ry + rh - 26);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -72, -16, 144, 32, 6);
    ctx.stroke();
    ctx.fillStyle = '#059669';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RECEIPT VALID', 0, 1);
    ctx.restore();
  }
  ctx.restore();
}

/** SLIDE 8: Local-only Device Data-Bank with explicit signed .av handoff, exported proof receipt, and air-gapped remote ledger */
function drawSlide8Bridge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  const reveal = 0.65 + 0.35 * easeOutCubic(Math.min(1, p * 2.4));
  const handoffPhase = (t * 0.28) % 1;
  const receiptPhase = (t * 0.28 + 0.45) % 1;

  // Coordinates kept comfortably inside safe stage bounds (cy - 152 .. cy + 158)
  const devX = cx - 280;
  const devY = cy - 34;
  const devW = 248;
  const devH = 212;

  const upperRecX = cx + 278;
  const upperRecY = cy - 72;
  const lowerRecX = cx + 278;
  const lowerRecY = cy + 72;
  const cardW = 236;
  const cardH = 114;

  // =========================================================================
  // 1. CENTER INTENTIONAL PATHS (Explicit .av Handoff & Exported Proof Receipt)
  // =========================================================================
  const gateX = devX + devW * 0.5 + 4;
  const gateY = devY + 4;
  const upperEndX = upperRecX - cardW * 0.5 - 8;
  const lowerEndX = lowerRecX - cardW * 0.5 - 8;

  // Upper curve: Signed .av Artifact handoff to Chosen Recipient
  const upperStart = { x: gateX + 18, y: gateY - 14 };
  const upperCtrl1 = { x: gateX + 115, y: gateY - 82 };
  const upperCtrl2 = { x: upperEndX - 95, y: upperRecY - 18 };
  const upperEnd = { x: upperEndX, y: upperRecY };

  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(upperStart.x, upperStart.y);
  ctx.bezierCurveTo(
    upperCtrl1.x,
    upperCtrl1.y,
    upperCtrl2.x,
    upperCtrl2.y,
    upperEnd.x,
    upperEnd.y,
  );
  ctx.stroke();

  // Animated glowing segment trailing behind the moving .av artifact
  ctx.setLineDash([]);
  ctx.strokeStyle = slide.secondaryHex;
  ctx.lineWidth = 3.2;
  ctx.shadowColor = slide.secondaryHex;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  const sampleBezier = (
    u: number,
    p0: { x: number; y: number },
    c1: { x: number; y: number },
    c2: { x: number; y: number },
    p3: { x: number; y: number },
  ) => {
    const inv = 1 - u;
    return {
      x:
        inv * inv * inv * p0.x +
        3 * inv * inv * u * c1.x +
        3 * inv * u * u * c2.x +
        u * u * u * p3.x,
      y:
        inv * inv * inv * p0.y +
        3 * inv * inv * u * c1.y +
        3 * inv * u * u * c2.y +
        u * u * u * p3.y,
    };
  };
  const upperHead = Math.min(1, handoffPhase * reveal + 0.08);
  const upperTail = Math.max(0, upperHead - 0.34);
  for (let i = 0; i <= 20; i++) {
    const u = upperTail + (upperHead - upperTail) * (i / 20);
    const pt = sampleBezier(u, upperStart, upperCtrl1, upperCtrl2, upperEnd);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Lower curve: Exported Proof Receipt to Anyone / Verifier
  const lowerStart = { x: gateX + 18, y: gateY + 26 };
  const lowerCtrl1 = { x: gateX + 105, y: gateY + 86 };
  const lowerCtrl2 = { x: lowerEndX - 95, y: lowerRecY + 14 };
  const lowerEnd = { x: lowerEndX, y: lowerRecY };

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(lowerStart.x, lowerStart.y);
  ctx.bezierCurveTo(
    lowerCtrl1.x,
    lowerCtrl1.y,
    lowerCtrl2.x,
    lowerCtrl2.y,
    lowerEnd.x,
    lowerEnd.y,
  );
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  const lowerHead = Math.min(1, receiptPhase * reveal + 0.08);
  const lowerTail = Math.max(0, lowerHead - 0.34);
  for (let i = 0; i <= 20; i++) {
    const u = lowerTail + (lowerHead - lowerTail) * (i / 20);
    const pt = sampleBezier(u, lowerStart, lowerCtrl1, lowerCtrl2, lowerEnd);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Path caption labels floating cleanly in the center lane
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('EXPLICIT SIGNED .AV HANDOFF', cx + 4, cy - 118);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 9.5px "JetBrains Mono", monospace';
  ctx.fillText('WHEN · HOW · TO WHOM YOU CHOOSE', cx + 4, cy - 102);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.fillText('EXPORTED VERIFIABLE RECEIPT', cx + 4, cy + 106);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 9.5px "JetBrains Mono", monospace';
  ctx.fillText('PROOF ONLY · DATA-BANK STAYS PRIVATE', cx + 4, cy + 122);
  ctx.restore();

  // =========================================================================
  // 2. TRAVELING SIGNED .AV ARTIFACT (Mini Envelope + Wax Seal on Upper Path)
  // =========================================================================
  {
    const pt = sampleBezier(upperHead, upperStart, upperCtrl1, upperCtrl2, upperEnd);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 16;

    // Mini sealed .av envelope
    const ew = 58;
    const eh = 38;
    drawRoundedRect(ctx, -ew * 0.5, -eh * 0.5, ew, eh, 6);
    ctx.fillStyle = '#0f2540';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Envelope flap crease
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-ew * 0.5 + 2, -eh * 0.5 + 2);
    ctx.lineTo(0, 3);
    ctx.lineTo(ew * 0.5 - 2, -eh * 0.5 + 2);
    ctx.stroke();

    // Mini crimson & gold wax seal across flap
    ctx.fillStyle = '#be123c';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 3, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('.av', 0, 3.5);
    ctx.restore();
  }

  // =========================================================================
  // 3. TRAVELING VERIFIABLE PROOF RECEIPT (Mini Serrated Receipt on Lower Path)
  // =========================================================================
  {
    const pt = sampleBezier(lowerHead, lowerStart, lowerCtrl1, lowerCtrl2, lowerEnd);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 14;

    const rw = 48;
    const rh = 42;
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-rw * 0.5, -rh * 0.5);
    for (let i = 0; i <= 6; i++) {
      ctx.lineTo(-rw * 0.5 + (i / 6) * rw, -rh * 0.5 + (i % 2 === 0 ? 0 : 4));
    }
    ctx.lineTo(rw * 0.5, rh * 0.5 - 4);
    for (let i = 6; i >= 0; i--) {
      ctx.lineTo(-rw * 0.5 + (i / 6) * rw, rh * 0.5 - (i % 2 === 0 ? 4 : 0));
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Mini receipt text lines + green checkmark
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PROOF', 0, -6);
    ctx.fillStyle = '#059669';
    ctx.font = '800 10px "JetBrains Mono", monospace';
    ctx.fillText('✓ OK', 0, 8);
    ctx.restore();
  }

  // =========================================================================
  // 4. LEFT ZONE: YOUR LOCAL DEVICE & SEALED DATA-BANK
  // =========================================================================
  const dx = devX - devW * 0.5;
  const dy = devY - devH * 0.5;

  ctx.save();
  // Protective local-only boundary aura around your device
  const vaultGlow = ctx.createRadialGradient(devX, devY, 24, devX, devY, 175);
  vaultGlow.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
  vaultGlow.addColorStop(0.6, 'rgba(56, 189, 248, 0.08)');
  vaultGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = vaultGlow;
  ctx.beginPath();
  ctx.arc(devX, devY, 175, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed local-custody perimeter fence
  drawRoundedRect(ctx, dx - 12, dy - 12, devW + 24, devH + 24, 18);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Device chassis body
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 24;
  drawRoundedRect(ctx, dx, dy, devW, devH, 14);
  const devGrad = ctx.createLinearGradient(dx, dy, dx + devW, dy + devH);
  devGrad.addColorStop(0, '#0f1c33');
  devGrad.addColorStop(0.55, '#0b1426');
  devGrad.addColorStop(1, '#121030');
  ctx.fillStyle = devGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Device top bezel header
  drawRoundedRect(ctx, dx + 10, dy + 10, devW - 20, 28, 7);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Green pulsing local-only LED
  const ledPulse = 0.65 + 0.35 * Math.sin(t * 3.5);
  ctx.fillStyle = `rgba(52, 211, 153, ${ledPulse.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(dx + 24, dy + 24, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 11.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('YOUR DEVICE · LOCAL-ONLY', dx + 36, dy + 24);

  // Stacked Encrypted Data-Bank Vault Layers inside your device (staying inside!)
  const stackX = dx + 22;
  const stackW = devW - 44;
  const layers = [
    { label: 'DATA-BANK · AES-GCM', hash: '0x9f8c..4a2e', col: '#38bdf8' },
    { label: 'VAULT KEYS · ED25519', hash: 'DEVICE-BOUND', col: '#a78bfa' },
    { label: 'SIGNED (.av) ARCHIVE', hash: '100% ON-DISK', col: '#34d399' },
  ];
  layers.forEach((layer, idx) => {
    const ly = dy + 50 + idx * 42;
    drawRoundedRect(ctx, stackX, ly, stackW, 34, 7);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = layer.col;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Mini padlock glyph on left of each layer
    ctx.fillStyle = layer.col;
    ctx.fillRect(stackX + 10, ly + 15, 10, 8);
    ctx.strokeStyle = layer.col;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(stackX + 15, ly + 15, 3.5, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(layer.label, stackX + 28, ly + 13);
    ctx.fillStyle = layer.col;
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillText(layer.hash, stackX + 28, ly + 25);
  });

  // Bottom bar inside device: ALL DATA STAYS HERE
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ALL DATA STAYS ON YOUR DEVICE', devX, dy + devH - 16);

  // Explicit Operator Release Gate Medallion mounted on the right wall of the device
  const gatePulse = 1 + Math.sin(t * 3.2) * 0.05;
  ctx.save();
  ctx.translate(gateX, gateY);
  ctx.scale(gatePulse, gatePulse);
  ctx.shadowColor = slide.accentHex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#1e1b4b';
  ctx.strokeStyle = slide.accentHex;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SIGN', 0, -5);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.fillText('OUT→', 0, 6);
  ctx.restore();
  ctx.restore();

  // =========================================================================
  // 5. AIR-GAPPED REMOTE LEDGER BELOW DEVICE ("without ever connecting to a remote ledger")
  // =========================================================================
  {
    const remY = cy + 136;
    const remX = devX;

    // Severed dashed wire between Device bottom and Remote Ledger with crisp red X
    const wireTop = dy + devH + 12;
    const wireBot = remY - 22;
    const wireMid = (wireTop + wireBot) * 0.5;

    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(remX, wireTop);
    ctx.lineTo(remX, wireMid - 9);
    ctx.moveTo(remX, wireMid + 9);
    ctx.lineTo(remX, wireBot);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crimson X air-gap seal
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(remX - 7, wireMid - 7);
    ctx.lineTo(remX + 7, wireMid + 7);
    ctx.moveTo(remX + 7, wireMid - 7);
    ctx.lineTo(remX - 7, wireMid + 7);
    ctx.stroke();

    // Dimmed disconnected remote ledger box
    const rw = 248;
    const rh = 42;
    drawRoundedRect(ctx, remX - rw * 0.5, remY - rh * 0.5, rw, rh, 9);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small muted chain-link nodes on left of box
    for (let i = 0; i < 3; i++) {
      const nx = remX - rw * 0.5 + 22 + i * 16;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, nx - 6, remY - 5, 12, 10, 3);
      ctx.stroke();
    }

    ctx.fillStyle = '#fda4af';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('REMOTE LEDGER: NOT LINKED', remX - rw * 0.5 + 68, remY - 5);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.fillText('ZERO CLOUD SYNC · AIR-GAPPED', remX - rw * 0.5 + 68, remY + 8);
    ctx.restore();
  }

  // =========================================================================
  // 6. UPPER-RIGHT: CHOSEN RECIPIENT CARD ("when, how, and to whom you choose")
  // =========================================================================
  {
    const rx = upperRecX - cardW * 0.5;
    const ry = upperRecY - cardH * 0.5;

    ctx.save();
    ctx.shadowColor = 'rgba(167, 139, 250, 0.25)';
    ctx.shadowBlur = 20;
    drawRoundedRect(ctx, rx, ry, cardW, cardH, 13);
    const rGrad = ctx.createLinearGradient(rx, ry, rx + cardW, ry + cardH);
    rGrad.addColorStop(0, '#131d36');
    rGrad.addColorStop(1, '#1b1438');
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = slide.accentHex;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Recipient avatar medallion
    const avX = rx + 36;
    const avY = ry + 42;
    ctx.fillStyle = 'rgba(167, 139, 250, 0.2)';
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(avX, avY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Minimal clean person silhouette
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(avX, avY - 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(avX, avY + 12, 10.5, Math.PI, 0);
    ctx.fill();

    // Text details
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e9d5ff';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText('CHOSEN RECIPIENT', rx + 66, ry + 30);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillText('artifact.av · ED25519', rx + 66, ry + 49);

    // Bottom status bar inside card
    drawRoundedRect(ctx, rx + 14, ry + 72, cardW - 28, 28, 6);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✓ RECEIVED ON YOUR TERMS', upperRecX, ry + 86);
    ctx.restore();
  }

  // =========================================================================
  // 7. LOWER-RIGHT: PUBLIC RECEIPT INSPECTOR ("for anyone to inspect")
  // =========================================================================
  {
    const rx = lowerRecX - cardW * 0.5;
    const ry = lowerRecY - cardH * 0.5;

    ctx.save();
    ctx.shadowColor = 'rgba(251, 191, 36, 0.22)';
    ctx.shadowBlur = 20;
    drawRoundedRect(ctx, rx, ry, cardW, cardH, 13);
    const iGrad = ctx.createLinearGradient(rx, ry, rx + cardW, ry + cardH);
    iGrad.addColorStop(0, '#131d36');
    iGrad.addColorStop(1, '#1e1b2e');
    ctx.fillStyle = iGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Magnifying verification lens icon
    const lx = rx + 36;
    const ly = ry + 40;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(lx - 2, ly - 2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Handle
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx + 9, ly + 9);
    ctx.lineTo(lx + 19, ly + 19);
    ctx.stroke();
    // Crisp checkmark inside lens
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(lx - 8, ly - 2);
    ctx.lineTo(lx - 3, ly + 3);
    ctx.lineTo(lx + 5, ly - 7);
    ctx.stroke();

    // Text details
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText('ANYONE CAN INSPECT', rx + 66, ry + 30);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillText('receipt.proof · MATH ✓', rx + 66, ry + 49);

    // Bottom status bar inside card
    drawRoundedRect(ctx, rx + 14, ry + 72, cardW - 28, 28, 6);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VERIFIABLE WITHOUT DATA-BANK', lowerRecX, ry + 86);
    ctx.restore();
  }
}

/** SLIDE 9: Big friendly Play button with .av in the middle + orbiting story sparks */
function drawSlide9TryIt(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  slide: IntroSlide,
): void {
  const pop = 0.92 + 0.08 * easeOutCubic(Math.min(1, p * 2.8));
  const breathe = 1 + Math.sin(t * 2.6) * 0.04;

  // Radiant celebratory halo
  const halo = ctx.createRadialGradient(cx, cy, 24, cx, cy, 260);
  halo.addColorStop(0, 'rgba(16, 185, 129, 0.32)');
  halo.addColorStop(0.5, 'rgba(56, 189, 248, 0.14)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 260, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting story glyphs around the big .av Play medallion
  const storySymbols = ['π', 'Σ', '.av', '✓', '⌂', '★'];
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  storySymbols.forEach((sym, i) => {
    const a = (i / storySymbols.length) * Math.PI * 2 + t * 0.48;
    const rx = cx + Math.cos(a) * 210;
    const ry = cy + Math.sin(a) * 145;
    ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#34d399';
    ctx.globalAlpha = 0.65;
    ctx.fillText(sym, rx, ry);
  });
  ctx.globalAlpha = 1;

  // Big friendly circular Play medallion with .av in the middle
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop * breathe, pop * breathe);

  ctx.shadowColor = slide.accentHex;
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#071b26';
  ctx.strokeStyle = slide.accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Large friendly Play triangle outline
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, -56);
  ctx.lineTo(66, 0);
  ctx.lineTo(-42, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp `.av` letters centered in the Play button
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.fillText('.av', -4, 2);

  ctx.restore();
}

/** SLIDE 10: Animated ΛV-PRIME workstation chassis schematic with synchronized feature callouts */
function drawSlide10Workstation(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  p: number,
  t: number,
  _slide: IntroSlide,
): void {
  const enter = easeOutCubic(Math.min(1, p * 3.4));
  // Four progressive spotlight phases synced to the voiceover explanation
  const activePhase = Math.min(3, Math.floor(p * 4));

  // Subtle ambient blueprint glow behind chassis
  const halo = ctx.createRadialGradient(cx, cy, 24, cx, cy, 320);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  halo.addColorStop(0.55, 'rgba(16, 185, 129, 0.08)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 320, 0, Math.PI * 2);
  ctx.fill();

  // Center workstation chassis blueprint geometry
  const chW = 296;
  const chH = 216;
  const chX = cx - chW * 0.5;
  const chY = cy - chH * 0.5;

  // Compute exact hardware control coordinates on the schematic chassis
  const mainScreenX = chX + 16;
  const mainScreenY = chY + 18;
  const mainScreenW = 166;
  const mainScreenH = 114;

  const miniScreenX = chX + 194;
  const miniScreenY = chY + 18;
  const miniScreenW = 86;
  const miniScreenH = 62;

  const leftKnobX = chX + 58;
  const leftKnobY = chY + 166;
  const rightKnobX = chX + 126;
  const rightKnobY = chY + 166;

  const dimmerAX = chX + 168;
  const dimmerBX = chX + 186;
  const dimmerTopY = chY + 142;
  const dimmerH = 54;

  const modeBtnY = chY + 102;
  const globeBtnX = chX + 214;
  const lockBtnX = chX + 258;

  const deckX = chX + 204;
  const deckY = chY + 144;

  // Callout cards (4 corners around the central chassis)
  const cardW = 224;
  const cardH = 88;
  const leftCardX = cx - 418;
  const rightCardX = cx + 194;
  const topCardY = cy - 112;
  const botCardY = cy + 20;

  const callouts = [
    {
      phase: 0,
      x: leftCardX,
      y: topCardY,
      accent: '#38bdf8',
      kicker: '01 · LEFT KNOB',
      title: 'DEFAULT CHANNELS',
      line1: 'CH 01 Library & EPUB Guide',
      line2: 'CH 02 Browser · CH 06 Contact',
      targetX: leftKnobX,
      targetY: leftKnobY,
      anchorX: leftCardX + cardW,
      anchorY: topCardY + cardH * 0.55,
    },
    {
      phase: 1,
      x: leftCardX,
      y: botCardY,
      accent: '#a78bfa',
      kicker: '02 · RIGHT KNOB',
      title: 'TOOLS & GUIDE DIAL',
      line1: '8 Browser & Studio Tools',
      line2: 'EPUB Channel Selection',
      targetX: rightKnobX,
      targetY: rightKnobY,
      anchorX: leftCardX + cardW,
      anchorY: botCardY + cardH * 0.48,
    },
    {
      phase: 2,
      x: rightCardX,
      y: botCardY,
      accent: '#fbbf24',
      kicker: '03 · DIMMERS & DECK',
      title: 'ANALOG & SWITCHES',
      line1: 'Dimmer A Scroll · Dimmer B Zoom',
      line2: '6 Transport & Action Switches',
      targetX: dimmerBX + 4,
      targetY: dimmerTopY + dimmerH * 0.5,
      anchorX: rightCardX,
      anchorY: botCardY + cardH * 0.45,
    },
    {
      phase: 3,
      x: rightCardX,
      y: topCardY,
      accent: '#10b981',
      kicker: '04 · GLOBE & VΛULT',
      title: 'STUDIO & LOCAL VAULT',
      line1: '6 Global Creative Studios',
      line2: 'Library · CRM · ERP · Registrar',
      targetX: lockBtnX,
      targetY: modeBtnY,
      anchorX: rightCardX,
      anchorY: topCardY + cardH * 0.55,
    },
  ] as const;

  // 1. Draw leader lines first so they tuck cleanly beneath chassis & cards
  callouts.forEach((c) => {
    const isActive = c.phase === activePhase;
    const revealed = p >= c.phase * 0.22;
    ctx.save();
    ctx.globalAlpha = revealed ? (isActive ? 0.95 : 0.35) : 0.14;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = isActive ? 2.2 : 1.3;
    ctx.setLineDash(isActive ? [] : [5, 5]);
    ctx.beginPath();
    ctx.moveTo(c.anchorX, c.anchorY);
    const midX = (c.anchorX + c.targetX) * 0.5;
    ctx.lineTo(midX, c.anchorY);
    ctx.lineTo(c.targetX, c.targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Target beacon dot on the chassis control
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(c.targetX, c.targetY, isActive ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 2. Central ΛV-PRIME Chassis Schematic
  ctx.save();
  ctx.translate(cx, cy);
  const scale = 0.94 + 0.06 * enter;
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  ctx.shadowColor = 'rgba(56, 189, 248, 0.24)';
  ctx.shadowBlur = 24;
  drawRoundedRect(ctx, chX, chY, chW, chH, 16);
  const bodyGrad = ctx.createLinearGradient(chX, chY, chX + chW, chY + chH);
  bodyGrad.addColorStop(0, '#0f172a');
  bodyGrad.addColorStop(0.55, '#111c33');
  bodyGrad.addColorStop(1, '#090f1d');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Inner bezel trim
  drawRoundedRect(ctx, chX + 7, chY + 7, chW - 14, chH - 14, 11);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Main CRT aperture
  drawRoundedRect(ctx, mainScreenX, mainScreenY, mainScreenW, mainScreenH, 9);
  ctx.fillStyle = '#050a14';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Animated oscilloscope wave + ΛV-PRIME label inside Main CRT
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const wx = mainScreenX + 10 + u * (mainScreenW - 20);
    const wy =
      mainScreenY +
      mainScreenH * 0.56 +
      Math.sin(u * Math.PI * 4 + t * 3.4) * 16 * Math.sin(u * Math.PI);
    if (i === 0) ctx.moveTo(wx, wy);
    else ctx.lineTo(wx, wy);
  }
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ΛV-PRIME CRT', mainScreenX + 10, mainScreenY + 18);
  ctx.fillStyle = '#34d399';
  ctx.font = '600 9.5px "JetBrains Mono", monospace';
  ctx.fillText('LOCAL · ZERO CLOUD', mainScreenX + 10, mainScreenY + 98);
  ctx.restore();

  // Top-Right Mini CRT with rotating vector sphere
  drawRoundedRect(ctx, miniScreenX, miniScreenY, miniScreenW, miniScreenH, 7);
  ctx.fillStyle = '#050a14';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const sphereX = miniScreenX + miniScreenW * 0.5;
  const sphereY = miniScreenY + miniScreenH * 0.5;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(sphereX, sphereY, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sphereX, sphereY, 18, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sphereX, sphereY, Math.max(3, Math.abs(Math.cos(t * 1.4)) * 18), 18, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Globe & Lock Mode Buttons
  const drawModeBtn = (bx: number, by: number, label: string, accent: string, lit: boolean) => {
    drawRoundedRect(ctx, bx - 18, by - 11, 36, 22, 5);
    ctx.fillStyle = lit ? `${accent}33` : 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = lit ? accent : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = lit ? 2 : 1.3;
    ctx.stroke();
    ctx.fillStyle = lit ? '#f8fafc' : '#94a3b8';
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 0.5);
  };
  drawModeBtn(globeBtnX, modeBtnY, 'GLOBE', '#38bdf8', activePhase === 3);
  drawModeBtn(lockBtnX, modeBtnY, 'VΛULT', '#10b981', activePhase === 3);

  // Rotary Knobs (Left & Right)
  const drawSchematicKnob = (
    kx: number,
    ky: number,
    angle: number,
    accent: string,
    label: string,
    lit: boolean,
  ) => {
    ctx.save();
    ctx.fillStyle = '#0b1222';
    ctx.strokeStyle = lit ? accent : 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = lit ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.arc(kx, ky, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointer indicator line
    ctx.strokeStyle = lit ? '#f8fafc' : accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + Math.cos(angle) * 14, ky + Math.sin(angle) * 14);
    ctx.stroke();

    ctx.fillStyle = lit ? accent : '#94a3b8';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, kx, ky + 31);
    ctx.restore();
  };
  drawSchematicKnob(leftKnobX, leftKnobY, t * 1.1 - Math.PI * 0.5, '#38bdf8', 'LEFT DIAL', activePhase === 0);
  drawSchematicKnob(rightKnobX, rightKnobY, -t * 1.4, '#a78bfa', 'RIGHT DIAL', activePhase === 1);

  // Twin Vertical Dimmer Faders A & B
  const drawDimmer = (dx: number, norm: number, lit: boolean) => {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dx, dimmerTopY);
    ctx.lineTo(dx, dimmerTopY + dimmerH);
    ctx.stroke();
    const capY = dimmerTopY + (1 - norm) * dimmerH;
    drawRoundedRect(ctx, dx - 6, capY - 4, 12, 8, 2);
    ctx.fillStyle = lit ? '#fbbf24' : '#38bdf8';
    ctx.fill();
  };
  drawDimmer(dimmerAX, 0.5 + 0.38 * Math.sin(t * 2.1), activePhase === 2);
  drawDimmer(dimmerBX, 0.5 + 0.38 * Math.cos(t * 1.7), activePhase === 2);

  // Lower 2x3 Hardware Switch Bank
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const idx = row * 3 + col;
      const sx = deckX + col * 24;
      const sy = deckY + row * 24;
      const litKey = activePhase === 2 && Math.floor(t * 4) % 6 === idx;
      drawRoundedRect(ctx, sx, sy, 18, 16, 4);
      ctx.fillStyle = litKey ? 'rgba(251, 191, 36, 0.38)' : 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = litKey ? '#fbbf24' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = litKey ? 1.8 : 1.1;
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Draw the 4 Feature Callout Cards
  callouts.forEach((c) => {
    const isActive = c.phase === activePhase;
    const revealed = p >= c.phase * 0.22;
    ctx.save();
    ctx.globalAlpha = revealed ? (isActive ? 1 : 0.62) : 0.28;
    if (isActive) {
      ctx.shadowColor = `${c.accent}44`;
      ctx.shadowBlur = 18;
    }
    drawRoundedRect(ctx, c.x, c.y, cardW, cardH, 10);
    ctx.fillStyle = isActive ? '#0f1b33' : '#0a1120';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = isActive ? c.accent : 'rgba(71, 85, 105, 0.65)';
    ctx.lineWidth = isActive ? 2.2 : 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.accent;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText(c.kicker, c.x + 12, c.y + 18);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12.5px "JetBrains Mono", monospace';
    ctx.fillText(c.title, c.x + 12, c.y + 37);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.fillText(c.line1, c.x + 12, c.y + 57);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(c.line2, c.x + 12, c.y + 73);
    ctx.restore();
  });
}
