import { renderIntroVideoFrame } from './introVideoRenderer';
import {
  LOW_SENSORY_PRESETS,
  STUDIOS,
  computeCrtAspectFit,
  getActiveGlitchLevel,
  getActiveLowSensoryPreset,
  getActiveToolIndex,
  getActiveToolParams,
  getDefaultBroadcastChannel,
  getDefaultPageScroll,
  getDefaultZoomScale,
  getTransportTimeScale,
  type ToolParamState,
  type TvState,
} from './tvState';

export interface IntroPlaybackState {
  active: boolean;
  playing: boolean;
  hasStarted: boolean;
  timeSec: number;
  channelIndex?: number;
  segmentIndex?: number;
}

interface MainPulse {
  u: number;
  v: number;
  time: number;
}

interface RadarBlip {
  angle: number;
  radius: number;
  label: string;
}

const DISPATCH_PAGES: ReadonlyArray<{
  code: string;
  heading: string;
  lines: string[];
}> = [
  {
    code: 'STUDIO 01–06',
    heading: 'ΛV-PRIME AUDIOVISUAL WORKSTATION',
    lines: [
      'LEFT DIAL    Select studio (01–06) or 6:00 DEMO tour',
      'RIGHT DIAL   Select studio tool (01–08 per studio)',
      'FADERS A/B   Continuous per-tool signal parameters',
      'SWITCHES     3 variant modes · Action · Hold · Invert',
      'CANVAS       Click or drag directly inside CRT glass',
    ],
  },
  {
    code: 'TWIN 2D/3D',
    heading: 'INVERTED DIGITAL TWIN PROJECTION',
    lines: [
      'TOP-RIGHT    Zoomed ΛV emblem + edge-to-edge waves',
      'MANIFOLD     Higher-dimensional 3D/4D studio state',
      'POLARITY     Counter-phase negative-space projection',
      'COUPLING     Live dimmer & canvas mirror feedback',
      'CHIRALITY    Reversed azimuth & W-axis shadow plane',
    ],
  },
  {
    code: 'OPTICS PRIME',
    heading: 'BEZEL-FREE CATHODE ARCHITECTURE',
    lines: [
      'APERTURE     Full-frame curved dark-slate CRT glass',
      'SHADING      Dynamic phosphor grille + RGB aberration',
      'TRANSITION   680ms horizontal tear databend bus',
      'AUDIO        100% procedural Web Audio synthesis',
      'SYMBOLS      Universal laser-etched hardware icons',
    ],
  },
];

/**
 * Renders all 6 Audiovisual Creative Studios × 4 Tools (24 interactive modes)
 * onto the expansive bezel-free Main CRT Display (1280×768).
 */
export class MainStageRenderer {
  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly width = 1280;
  private readonly height = 768;

  private pulses: MainPulse[] = [];
  private pointerU = 0.5;
  private pointerV = 0.5;
  private pointerActive = false;
  private radarBlips: RadarBlip[] = [
    { angle: 0.58, radius: 0.44, label: 'AV-04' },
    { angle: 2.15, radius: 0.68, label: 'SL-PRIME' },
    { angle: 4.02, radius: 0.55, label: 'K-19' },
    { angle: 5.28, radius: 0.78, label: 'OR-7' },
  ];
  private frozenTimeByKey: Record<string, number> = {};
  private lastActionByKey: Record<string, number> = {};
  private impulseByKey: Record<string, number> = {};
  private lastRenderSec = 0;
  private simTime = 0;
  private uploadedImage: HTMLImageElement | null = null;
  private liveWaveform: Float32Array | null = null;
  private introPlayback: IntroPlaybackState = {
    active: false,
    playing: false,
    hasStarted: false,
    timeSec: 0,
  };

  private displayAspect = 1280 / 768;

  public setDisplayAspect(aspect: number): void {
    if (Number.isFinite(aspect) && aspect > 0.2) {
      this.displayAspect = Math.max(0.35, Math.min(3.2, aspect));
    }
  }

  public setIntroPlayback(next: IntroPlaybackState): void {
    this.introPlayback = next;
  }

  public setUploadedImage(img: HTMLImageElement | null): void {
    this.uploadedImage = img;
  }

  public setLiveWaveform(samples: Float32Array | null): void {
    this.liveWaveform = samples;
  }

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context for main studio stage');
    }
    this.ctx = context;
  }

  public handlePointer(
    u: number,
    v: number,
    nowSec: number,
    studioIndex: number,
    isClick: boolean,
  ): void {
    this.pointerU = u;
    this.pointerV = v;
    this.pointerActive = true;
    if (isClick) {
      this.pulses = [...this.pulses.slice(-5), { u, v, time: nowSec }];
      if (studioIndex === 3) {
        this.addRadarBlipAt(u, v);
      }
    }
  }

  public releasePointer(): void {
    this.pointerActive = false;
  }

  private addRadarBlipAt(u: number, v: number): void {
    const dx = (u - 0.5) * (this.width / this.height);
    const dy = -(v - 0.5);
    const radius = Math.min(0.88, Math.max(0.14, Math.hypot(dx, dy) * 2.3));
    const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
    const idNum = 10 + ((this.radarBlips.length * 19) % 89);
    this.radarBlips = [
      ...this.radarBlips.slice(-6),
      { angle, radius, label: `MK-${idNum}` },
    ];
  }

  public render(timeSec: number, studioIndex: number, state: TvState): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const dt = Math.min(0.1, Math.max(0.001, timeSec - this.lastRenderSec));
    this.lastRenderSec = timeSec;
    this.simTime += dt * getTransportTimeScale(state.transportState);

    const glitchLevel =
      state.workstationMode === 'low-sensory'
        ? 0
        : state.demoMode
          ? 0.35 + 0.25 * Math.cos(timeSec * 0.65)
          : getActiveGlitchLevel(state);

    // Architectural Vectors Retro CRT Broadcast Video takes over Main CRT while active or in default view
    if (this.introPlayback.active || state.workstationMode === 'low-sensory') {
      const channelIdx =
        this.introPlayback.channelIndex ?? getDefaultBroadcastChannel(state);
      renderIntroVideoFrame(
        ctx,
        w,
        h,
        this.introPlayback.timeSec,
        timeSec,
        this.introPlayback.playing,
        this.introPlayback.hasStarted,
        channelIdx,
        getDefaultPageScroll(state),
        getDefaultZoomScale(state),
        this.introPlayback.segmentIndex ?? 0,
        this.displayAspect,
      );
      this.applyRetroGlitchPass(ctx, w, h, timeSec, glitchLevel);
      return;
    }

    // Agent Studio mode: dark-slate recessed backing under the read-only CRT monitor
    if (state.workstationMode === 'agent-studio') {
      ctx.save();
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      return;
    }

    const studio = STUDIOS[studioIndex] ?? STUDIOS[0];
    const toolIndex = getActiveToolIndex(state);
    const tool = studio.tools[toolIndex] ?? studio.tools[0];
    const params = getActiveToolParams(state);
    const key = `${studio.id}:${tool.id}`;

    // Track momentary action button impulses
    const prevAct = this.lastActionByKey[key] ?? params.actionCount;
    if (params.actionCount !== prevAct) {
      this.impulseByKey[key] = 1.0;
      if (studioIndex === 3) {
        // Drop a new orbital beacon at a deterministic angular slot
        const a = (params.actionCount * 1.37) % (Math.PI * 2);
        const r = 0.25 + ((params.actionCount * 0.23) % 0.6);
        this.radarBlips = [
          ...this.radarBlips.slice(-6),
          { angle: a, radius: r, label: `BC-${10 + (params.actionCount % 89)}` },
        ];
      }
    }
    this.lastActionByKey[key] = params.actionCount;
    const impulse = Math.max(0, (this.impulseByKey[key] ?? 0) - dt * 1.85);
    this.impulseByKey[key] = impulse;

    // Respect Freeze / Hold toggle for visual studios (Synth button 4 is Audio Synth toggle)
    const isVisualFreeze = params.holdActive && !tool.buttons[4].controlsAudio;
    if (!isVisualFreeze) {
      this.frozenTimeByKey[key] = this.simTime;
    }
    const t = this.frozenTimeByKey[key] ?? this.simTime;
    const customText = state.customText.trim();

    ctx.save();

    const fit = computeCrtAspectFit(w, h, this.displayAspect);

    // Base deep dark-slate 905 backdrop (or clean high-contrast inverted field when Invert active)
    if (studioIndex === 5 && params.invertActive) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, w, h);
    } else {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 60, w * 0.5, h * 0.5, 820);
      if (params.invertActive) {
        bg.addColorStop(0, '#1a2538');
        bg.addColorStop(0.6, '#0f1726');
        bg.addColorStop(1, '#070b13');
      } else {
        bg.addColorStop(0, '#10192b');
        bg.addColorStop(0.55, '#080d17');
        bg.addColorStop(1, '#04060b');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }

    // Optional uploaded image projection inside the creative studio canvas
    if (this.uploadedImage && this.uploadedImage.complete && this.uploadedImage.naturalWidth > 0) {
      this.drawUploadedImageBackdrop(ctx, w, h, this.uploadedImage, studioIndex, t, params);
    }

    // Subtle dark-slate matrix dots with square-pixel spacing
    ctx.fillStyle = params.invertActive
      ? 'rgba(226, 232, 240, 0.16)'
      : 'rgba(148, 163, 184, 0.12)';
    const dotStepX = Math.max(28, 64 * fit.scaleX);
    const dotStepY = Math.max(28, 64 * fit.scaleY);
    for (let x = dotStepX; x < w - 24; x += dotStepX) {
      for (let y = dotStepY; y < h - 24; y += dotStepY) {
        ctx.fillRect(x, y, Math.max(1.5, 2 * fit.scaleX), Math.max(1.5, 2 * fit.scaleY));
      }
    }

    // Uniform aspect-fit transform so all studio geometry, gauges, waves & typography stay 1:1 round
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(fit.scaleX, fit.scaleY);
    ctx.translate(-w * 0.5, -h * 0.5);

    switch (studioIndex) {
      case 0:
        this.drawGlitchStudio(ctx, w, h, t, toolIndex, params, impulse, customText);
        break;
      case 1:
        this.drawSynthStudio(ctx, w, h, t, toolIndex, params, impulse, state.audioEnabled);
        break;
      case 2:
        this.drawVectorStudio(ctx, w, h, t, toolIndex, params, impulse);
        break;
      case 3:
        this.drawRadarStudio(ctx, w, h, t, toolIndex, params, impulse);
        break;
      case 4:
        this.drawHorizonStudio(ctx, w, h, t, toolIndex, params, impulse);
        break;
      case 5:
      default:
        this.drawTypeStudio(ctx, w, h, t, toolIndex, params, impulse, customText);
        break;
    }

    // Project custom user text as a crisp kinetic CRT overlay in non-text studios
    if (customText && studioIndex !== 0 && studioIndex !== 5) {
      this.drawCustomTextBanner(ctx, w, customText, studio.accentHex, params.invertActive);
    }

    // Live microphone oscilloscope ribbon while recording sound
    if (state.recordingActive && this.liveWaveform) {
      this.drawLiveMicWaveform(ctx, w, h, this.liveWaveform, '#f43f5e');
    }

    ctx.restore();

    // Subtle interactive pointer pulse ripples inside the CRT screen (perfect 1:1 circles)
    for (const p of this.pulses) {
      const age = timeSec - p.time;
      if (age < 0 || age > 0.85) continue;
      const px = p.u * w;
      const py = (1 - p.v) * h;
      const alpha = (1 - age / 0.85) * 0.82;
      const rad = 14 + age * 175;
      ctx.strokeStyle = studio.accentHex;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(px, py, rad * fit.scaleX, rad * fit.scaleY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Quiet minimalist studio/tool index along bottom edge inside the CRT glass (aspect-compensated)
    ctx.save();
    ctx.translate(38 * fit.scaleX, h - 24 * fit.scaleY);
    ctx.scale(fit.scaleX, fit.scaleY);
    ctx.fillStyle = state.demoMode
      ? '#38bdf8'
      : 'rgba(203, 213, 225, 0.72)';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    const demoPrefix = state.demoMode ? 'DEMO · ' : '';
    ctx.fillText(
      `${demoPrefix}${studio.number} · ${studio.name}   /   0${toolIndex + 1} ${tool.name.toUpperCase()}`,
      0,
      0,
    );
    ctx.restore();

    ctx.save();
    ctx.translate(w - 38 * fit.scaleX, h - 24 * fit.scaleY);
    ctx.scale(fit.scaleX, fit.scaleY);
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = studio.accentHex;
    const variantLabel = tool.buttons[params.variantIndex]?.label ?? '';
    const ioFlags: string[] = [];
    if (state.recordingActive) ioFlags.push('REC');
    if (state.voiceListening) ioFlags.push('VOICE');
    if (state.talkBackEnabled) ioFlags.push('TALK');
    if (state.uploadedFileName) ioFlags.push('MEDIA');
    const flagSuffix = ioFlags.length > 0 ? ` · ${ioFlags.join(' · ')}` : '';
    ctx.fillText(
      `${variantLabel.toUpperCase()}${params.invertActive ? ' · INV' : ''}${isVisualFreeze ? ' · HOLD' : ''}${flagSuffix}`,
      0,
      0,
    );
    ctx.restore();

    ctx.restore();

    this.applyRetroGlitchPass(ctx, w, h, timeSec, glitchLevel);
  }

  /**
   * Hardware Far-Right Dimmer (Dimmer B) Retro Glitch Distortion Pass:
   * Applies horizontal scan-slice tearing, rolling VHS tracking shear, RGB
   * chromatic subcarrier ghosting, and analog sync noise directly to the picture.
   */
  private applyRetroGlitchPass(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timeSec: number,
    glitchLevel: number,
  ): void {
    const g = Math.max(0, Math.min(1, (glitchLevel - 0.04) / 0.96));
    if (g <= 0.005) return;

    ctx.save();
    const frameTick = Math.floor(timeSec * 18);
    const sliceCount = Math.floor(3 + g * 13);

    // 1. Horizontal scanline slice tearing & databend displacement
    for (let i = 0; i < sliceCount; i++) {
      const seed = Math.sin((i + 1) * 91.7 + frameTick * 17.3) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 3) * 47.1 + frameTick * 29.9) * 19341.123;
      const r2 = seed2 - Math.floor(seed2);
      const seed3 = Math.sin((i + 7) * 113.3 + frameTick * 11.1) * 28411.771;
      const r3 = seed3 - Math.floor(seed3);

      // Trigger probability increases with far-right dimmer level
      if (r1 > 0.25 + g * 0.68) continue;

      const sy = Math.floor(r2 * (h - 44));
      const sh = Math.floor(6 + r3 * (14 + g * 44));
      const shiftX = Math.round((r1 - 0.5) * 2 * (14 + g * 96));

      if (Math.abs(shiftX) >= 2) {
        ctx.drawImage(this.canvas, 0, sy, w, sh, shiftX, sy, w, sh);

        // RGB chromatic aberration edge ribbons along displaced slice
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(244, 63, 94, ${(0.08 + g * 0.24).toFixed(3)})`;
        ctx.fillRect(Math.max(0, shiftX), sy, w, Math.max(2, Math.floor(sh * 0.28)));
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.08 + g * 0.24).toFixed(3)})`;
        ctx.fillRect(0, sy + Math.floor(sh * 0.65), w + Math.min(0, shiftX), Math.max(2, Math.floor(sh * 0.28)));
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // 2. Rolling VHS tracking distortion bar & horizontal sync shear
    const trackSpeed = 95 + g * 115;
    const trackY = ((timeSec * trackSpeed) % (h + 140)) - 70;
    const trackH = 18 + g * 58;
    const subRows = 5;
    const rowH = Math.max(3, Math.floor(trackH / subRows));
    for (let r = 0; r < subRows; r++) {
      const ry = Math.floor(trackY + r * rowH);
      if (ry < 0 || ry + rowH >= h) continue;
      const waveShear = Math.round(Math.sin(timeSec * 36 + r * 1.7) * (6 + g * 38));
      ctx.drawImage(this.canvas, 0, ry, w, rowH, waveShear, ry, w, rowH);
    }

    // VHS tracking static band highlight
    if (trackY > -trackH && trackY < h) {
      const grad = ctx.createLinearGradient(0, trackY, 0, trackY + trackH);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.45, `rgba(226, 232, 240, ${(g * 0.16).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(56, 189, 248, ${(g * 0.22).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, Math.max(0, trackY), w, trackH);
    }

    // 3. Retro analog static snow bursts & scanline comb lines at medium-high glitch
    const speckCount = Math.floor(g * 42);
    for (let s = 0; s < speckCount; s++) {
      const h1 = Math.sin((s + 1) * 73.1 + frameTick * 41.7) * 31987.3;
      const u1 = h1 - Math.floor(h1);
      const h2 = Math.sin((s + 5) * 129.3 + frameTick * 19.3) * 15731.9;
      const u2 = h2 - Math.floor(h2);
      const sx = Math.floor(u1 * w);
      const sy = Math.floor(u2 * h);
      const sw = Math.floor(12 + ((s * 17) % 68) * g);
      ctx.fillStyle =
        s % 3 === 0
          ? `rgba(248, 250, 252, ${(0.18 + g * 0.35).toFixed(3)})`
          : s % 2 === 0
            ? `rgba(56, 189, 248, ${(0.16 + g * 0.32).toFixed(3)})`
            : `rgba(244, 63, 94, ${(0.16 + g * 0.32).toFixed(3)})`;
      ctx.fillRect(sx, sy, sw, 2);
    }

    ctx.restore();
  }

  private drawUploadedImageBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    img: HTMLImageElement,
    studioIndex: number,
    t: number,
    p: ToolParamState,
  ): void {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (w - dw) * 0.5;
    const dy = (h - dh) * 0.5;

    ctx.save();
    ctx.globalAlpha = studioIndex === 0 ? 0.44 : 0.32;
    ctx.drawImage(img, dx, dy, dw, dh);
    if (studioIndex === 0) {
      // Subtle glitch strip slice pass on uploaded media inside Glitch studio
      const strips = 6;
      const stripH = h / strips;
      for (let i = 0; i < strips; i++) {
        const shift = Math.sin(t * 3.1 + i * 2.1) * (10 + p.dimmerB * 36);
        ctx.drawImage(
          img,
          0,
          (i / strips) * img.naturalHeight,
          img.naturalWidth,
          img.naturalHeight / strips,
          dx + shift,
          i * stripH,
          dw,
          stripH,
        );
      }
    }
    ctx.fillStyle = 'rgba(6, 10, 18, 0.48)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private drawCustomTextBanner(
    ctx: CanvasRenderingContext2D,
    w: number,
    text: string,
    accentHex: string,
    invert: boolean,
  ): void {
    ctx.save();
    ctx.font = '700 44px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = text.toUpperCase();
    const metrics = ctx.measureText(label);
    const boxW = Math.min(w - 120, Math.max(220, metrics.width + 64));
    const bx = (w - boxW) * 0.5;
    const by = 44;
    ctx.fillStyle = invert ? 'rgba(226, 232, 240, 0.88)' : 'rgba(9, 14, 24, 0.82)';
    ctx.fillRect(bx, by, boxW, 68);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, boxW, 68);
    ctx.fillStyle = invert ? '#090e18' : '#f8fafc';
    ctx.fillText(label, w * 0.5, by + 35, boxW - 28);
    ctx.restore();
  }

  private drawLiveMicWaveform(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    samples: Float32Array,
    color: string,
  ): void {
    ctx.save();
    const baseY = h - 88;
    const padX = 84;
    const spanW = w - padX * 2;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const x = padX + (i / Math.max(1, samples.length - 1)) * spanW;
      const y = baseY + samples[i] * 78;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /** DEFAULT CHANNEL 00: LOW SENSORY — Zero-flicker, muted dark-slate calm scenes */
  private drawLowSensoryMode(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timeSec: number,
    state: TvState,
  ): void {
    const preset = getActiveLowSensoryPreset(state);
    const presetIdx = state.lowSensoryPresetIndex % LOW_SENSORY_PRESETS.length;
    const speed = 0.14 + state.lowSensorySpeed * 0.46;
    const glow = 0.2 + state.lowSensoryGlow * 0.45;
    const t = timeSec * speed;

    ctx.save();

    // Soft dark-slate ambient wash
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, 780);
    if (presetIdx === 7) {
      // Dim Ember
      bg.addColorStop(0, '#14131a');
      bg.addColorStop(0.65, '#0b0d14');
      bg.addColorStop(1, '#05070b');
    } else {
      bg.addColorStop(0, '#0e1522');
      bg.addColorStop(0.62, '#080c14');
      bg.addColorStop(1, '#04060a');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (this.uploadedImage && this.uploadedImage.complete && this.uploadedImage.naturalWidth > 0) {
      const scale = Math.max(w / this.uploadedImage.naturalWidth, h / this.uploadedImage.naturalHeight);
      const dw = this.uploadedImage.naturalWidth * scale;
      const dh = this.uploadedImage.naturalHeight * scale;
      ctx.globalAlpha = 0.18 + glow * 0.14;
      ctx.drawImage(this.uploadedImage, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      ctx.globalAlpha = 1;
    }

    const strokeMain =
      presetIdx === 7
        ? `rgba(180, 152, 132, ${glow * 0.72})`
        : `rgba(148, 163, 184, ${glow * 0.75})`;
    const strokeSoft =
      presetIdx === 7
        ? `rgba(148, 128, 118, ${glow * 0.36})`
        : `rgba(100, 116, 139, ${glow * 0.38})`;

    if (presetIdx === 1) {
      // Slow Tide: 5 gentle layered sine swells
      for (let layer = 0; layer < 5; layer++) {
        ctx.strokeStyle = layer === 2 ? strokeMain : strokeSoft;
        ctx.lineWidth = layer === 2 ? 2.2 : 1.4;
        ctx.beginPath();
        const baseY = h * (0.34 + layer * 0.085);
        for (let x = 0; x <= w; x += 18) {
          const y =
            baseY +
            Math.sin(x * 0.0042 + t + layer * 0.9) * (18 + layer * 4) +
            Math.cos(x * 0.0021 - t * 0.6) * 10;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (presetIdx === 2) {
      // Still Horizon: calm single dusk horizon and faint reflection bands
      const hy = h * 0.52;
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(96, hy);
      ctx.lineTo(w - 96, hy);
      ctx.stroke();
      for (let i = 1; i <= 6; i++) {
        ctx.strokeStyle = strokeSoft;
        ctx.lineWidth = 1.2;
        const y = hy + i * 28;
        const inset = 120 + i * 38;
        ctx.beginPath();
        ctx.moveTo(inset, y);
        ctx.lineTo(w - inset, y);
        ctx.stroke();
      }
    } else if (presetIdx === 3) {
      // Soft Rain: sparse slow vertical drift threads
      ctx.strokeStyle = strokeSoft;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 22; i++) {
        const x = 80 + ((i * 57) % (w - 160));
        const len = 64 + (i % 4) * 28;
        const y = (((t * 48 + i * 83) % (h + len)) + h + len) % (h + len) - len;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + len);
        ctx.stroke();
      }
    } else if (presetIdx === 4) {
      // Mist Grid: soft low-contrast coordinate mesh
      ctx.strokeStyle = strokeSoft;
      ctx.lineWidth = 1;
      for (let x = 96; x <= w - 96; x += 96) {
        ctx.beginPath();
        ctx.moveTo(x, 72);
        ctx.lineTo(x, h - 88);
        ctx.stroke();
      }
      for (let y = 96; y <= h - 96; y += 96) {
        ctx.beginPath();
        ctx.moveTo(72, y);
        ctx.lineTo(w - 72, y);
        ctx.stroke();
      }
      const breathR = 110 + Math.sin(t * 0.85) * 18;
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.48, breathR, 0, Math.PI * 2);
      ctx.stroke();
    } else if (presetIdx === 5) {
      // Lunar Breath: slow concentric breathing halos
      const cx = w * 0.5;
      const cy = h * 0.48;
      const breath = Math.sin(t * 0.7) * 0.5 + 0.5;
      for (let i = 0; i < 4; i++) {
        const r = 76 + i * 54 + breath * 22;
        ctx.strokeStyle = i === 0 ? strokeMain : strokeSoft;
        ctx.lineWidth = i === 0 ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (presetIdx === 6) {
      // Deep Hum: ultra-slow single harmonic wave
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = 80; x <= w - 80; x += 12) {
        const nx = (x - 80) / (w - 160);
        const env = Math.sin(nx * Math.PI);
        const y = h * 0.5 + Math.sin(nx * Math.PI * 4 + t * 1.1) * 52 * env;
        if (x === 80) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      // Preset 0 (Slate Drift) & Preset 7 (Dim Ember): gentle breathing veil + soft horizon curve
      const cx = w * 0.5;
      const cy = h * 0.48;
      const r = 175 + Math.sin(t * 0.65) * 20;
      const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, r * 1.6);
      halo.addColorStop(
        0,
        presetIdx === 7
          ? `rgba(180, 145, 120, ${glow * 0.24})`
          : `rgba(125, 150, 184, ${glow * 0.22})`,
      );
      halo.addColorStop(1, 'rgba(8, 12, 20, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 20) {
        const y = h * 0.52 + Math.sin(x * 0.0032 + t * 0.7) * 26;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = strokeSoft;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 20) {
        const y = h * 0.52 - Math.cos(x * 0.0026 - t * 0.5) * 18;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Quiet centered custom text if user opens mini-keyboard while in Low Sensory mode
    if (state.customText.trim()) {
      ctx.fillStyle = `rgba(203, 213, 225, ${0.42 + glow * 0.4})`;
      ctx.font = '600 54px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.customText.trim().toUpperCase(), w * 0.5, h * 0.48, w - 180);
    }

    // Live microphone trace if user records audio in Low Sensory
    if (state.recordingActive && this.liveWaveform) {
      this.drawLiveMicWaveform(ctx, w, h, this.liveWaveform, 'rgba(148, 163, 184, 0.75)');
    }

    // Minimalist low-contrast caption along bottom edge
    ctx.fillStyle = 'rgba(148, 163, 184, 0.56)';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `00 · LOW SENSORY   /   0${presetIdx + 1} ${preset.name.toUpperCase()}`,
      38,
      h - 28,
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.44)';
    ctx.fillText(
      state.voiceListening
        ? 'VOICE LISTENING'
        : state.recordingActive
          ? 'RECORDING AUDIO'
          : 'CALM STANDBY',
      w - 38,
      h - 28,
    );

    ctx.restore();
  }

  /** STUDIO 01: GLITCH — Slice Tear / Pixel Sort / Chroma Drift / Feedback Storm */
  private drawGlitchStudio(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    toolIndex: number,
    p: ToolParamState,
    impulse: number,
    customText = '',
  ): void {
    const rate = 6 + (toolIndex === 3 ? p.dimmerB * 22 : p.dimmerA * 12);
    const stepT = Math.floor(t * rate) + p.actionCount * 7;
    const density = Math.round(14 + p.dimmerA * 34);
    const spread = (16 + p.dimmerB * 140 + impulse * 90) * (p.invertActive ? -1 : 1);
    const palette = p.invertActive
      ? ['#38bdf8', '#f8fafc', '#a78bfa', '#fbbf24', '#f43f5e']
      : ['#f43f5e', '#38bdf8', '#a78bfa', '#fbbf24', '#e2e8f0'];

    if (toolIndex === 1) {
      // Tool 2: Pixel Sort (Horizontal / Vertical / Diagonal luminance streaks)
      const vertical = p.variantIndex === 1;
      const diag = p.variantIndex === 2;
      for (let i = 0; i < density + 16; i++) {
        const s1 = Math.sin(i * 17.3 + stepT * 1.19) * 43758.5;
        const r1 = s1 - Math.floor(s1);
        const s2 = Math.sin(i * 39.7 + stepT * 2.41) * 19341.2;
        const r2 = s2 - Math.floor(s2);
        const col = palette[Math.floor(r1 * palette.length) % palette.length];
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.22 + r2 * 0.56;
        if (vertical) {
          const x = r1 * w;
          const bw = 6 + r2 * 34;
          const len = 120 + p.dimmerB * (h - 140);
          ctx.fillRect(x, (r2 - 0.3) * h * 0.5, bw, len);
        } else if (diag) {
          ctx.save();
          ctx.translate(r1 * w, r2 * h);
          ctx.rotate(-0.48 + p.dimmerA * 0.3);
          ctx.fillRect(-260, -10, 260 + p.dimmerB * 520, 8 + r1 * 24);
          ctx.restore();
        } else {
          const y = r1 * h;
          const bh = 5 + r2 * 26;
          const len = 180 + p.dimmerB * (w - 220);
          ctx.fillRect((r2 - 0.2) * w * 0.4, y, len, bh);
        }
      }
      ctx.globalAlpha = 1;
    } else if (toolIndex === 2) {
      // Tool 3: Chroma Drift (Prismatic undulating RGB waves & ghost slices)
      const cols =
        p.variantIndex === 1
          ? ['#f43f5e', '#22d3ee', '#f8fafc']
          : ['#f43f5e', '#34d399', '#38bdf8'];
      const bandCount = 12 + Math.round(p.dimmerA * 14);
      for (let b = 0; b < bandCount; b++) {
        const baseY = (b / bandCount) * h + 28;
        cols.forEach((col, cIdx) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = p.variantIndex === 2 ? 3.5 : 5;
          ctx.globalAlpha = 0.62;
          ctx.beginPath();
          for (let x = 0; x <= w; x += 18) {
            const nx = x / w;
            const shift = (cIdx - 1) * (10 + p.dimmerA * 46);
            const y =
              baseY +
              Math.sin(nx * 10 + t * 2.8 + b * 0.7 + cIdx * 0.5) * (18 + p.dimmerB * 74) +
              (this.pointerActive ? (this.pointerV - 0.5) * 60 : 0);
            if (x === 0) ctx.moveTo(x + shift, y);
            else ctx.lineTo(x + shift, y);
          }
          ctx.stroke();
        });
      }
      ctx.globalAlpha = 1;
    } else if (toolIndex === 3) {
      // Tool 4: Feedback Storm (Recursive concentric fractured frames)
      const rings = 9 + Math.round(p.dimmerA * 14);
      const cx = w * (this.pointerActive ? this.pointerU : 0.5);
      const cy = h * (this.pointerActive ? 1 - this.pointerV : 0.5);
      for (let i = rings; i >= 1; i--) {
        const frac = i / rings;
        const rw = frac * w * 0.88;
        const rh = frac * h * 0.84;
        const rot =
          Math.sin(t * 2.2 + i * 0.45) * (0.08 + p.dimmerB * 0.35) * (p.invertActive ? -1 : 1);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(p.variantIndex === 1 ? rot * (i % 2 ? 1 : -1) : rot);
        ctx.strokeStyle = palette[i % palette.length];
        ctx.lineWidth = 2.4 + (1 - frac) * 4;
        ctx.globalAlpha = 0.32 + (1 - frac) * 0.65;
        if (p.variantIndex === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(rw, rh) * 0.5, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.strokeRect(-rw * 0.5, -rh * 0.5, rw, rh);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (toolIndex === 4) {
      // Tool 5: VHS Tracking (Analog tape noise bands + head-switching tear bar)
      const bandY = ((t * (120 + p.dimmerA * 220) + p.actionCount * 90) % (h - 140)) + 40;
      const bandH = 38 + p.dimmerB * 110 + impulse * 60;
      for (let y = 24; y < h - 72; y += 10) {
        const dist = Math.abs(y - bandY);
        const inside = dist < bandH;
        const n = Math.sin(y * 0.43 + stepT * 3.1) * 43758.5;
        const r = n - Math.floor(n);
        ctx.fillStyle = inside
          ? r > 0.5
            ? '#f8fafc'
            : palette[Math.floor(r * palette.length) % palette.length]
          : 'rgba(148, 163, 184, 0.14)';
        ctx.globalAlpha = inside ? 0.35 + (1 - dist / bandH) * 0.55 : 0.25;
        const shift = inside ? (r - 0.5) * (90 + p.dimmerB * 210) : (r - 0.5) * 14;
        ctx.fillRect(shift, y, w, inside ? 6 : 2);
      }
      // Head-switching distortion strip near bottom
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = p.variantIndex === 1 ? '#38bdf8' : '#e2e8f0';
      for (let s = 0; s < 14; s++) {
        const sx = ((s * 97 + stepT * 41) % w);
        ctx.fillRect(sx, h - 98 + (s % 3) * 5, 52 + (s % 4) * 28, 4);
      }
      ctx.globalAlpha = 1;
    } else if (toolIndex === 5) {
      // Tool 6: Bitcrush Mosaic (Quantized brutalist pixel block field)
      const cell = Math.max(22, Math.round(92 - p.dimmerA * 64));
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil((h - 72) / cell);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wave =
            Math.sin(c * 0.45 + t * 2.2) +
            Math.cos(r * 0.52 - t * 1.7 + p.variantIndex) +
            Math.sin((c + r) * 0.3 + stepT * 0.35);
          const q = Math.floor(((wave + 3) / 6) * (3 + p.dimmerB * 5));
          if (q % 2 === 0 && !p.invertActive) continue;
          ctx.fillStyle = palette[Math.abs(q + r + p.actionCount) % palette.length];
          ctx.globalAlpha = 0.24 + (q / 8) * 0.62;
          ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
        }
      }
      ctx.globalAlpha = 1;
    } else if (toolIndex === 6) {
      // Tool 7: Interlace Ghost (Alternating odd/even field echo silhouettes)
      const echoOffset = (28 + p.dimmerA * 145 + impulse * 65) * (p.invertActive ? -1 : 1);
      const fieldGap = 6 + Math.round(p.dimmerB * 10);
      const cx0 = w * 0.5;
      const cy0 = h * 0.48;
      for (let y = 40; y < h - 80; y += fieldGap) {
        const odd = Math.floor(y / fieldGap) % 2 === 0;
        const phase = Math.sin(t * 2.6 + y * 0.015) * echoOffset * (odd ? 1 : -1);
        const span = Math.max(40, 390 - Math.abs(y - cy0) * 1.15);
        ctx.fillStyle = odd ? palette[0] : palette[1];
        ctx.globalAlpha = 0.36 + (p.variantIndex === 2 ? 0.28 : 0.14);
        ctx.fillRect(cx0 - span + phase, y, span * 2, Math.max(2, fieldGap * 0.48));
      }
      ctx.globalAlpha = 1;
    } else if (toolIndex === 7) {
      // Tool 8: Signal Collapse (Cathode horizontal implosion & sync spikes)
      const collapse = 0.14 + (1 - p.dimmerA) * 0.78;
      const bandH = (h - 140) * collapse;
      const cy0 = h * 0.48;
      ctx.strokeStyle = palette[0];
      ctx.lineWidth = 3;
      for (let i = 0; i < 18; i++) {
        const frac = (i / 17) * 2 - 1;
        const y = cy0 + frac * bandH * 0.5;
        ctx.strokeStyle = palette[i % palette.length];
        ctx.globalAlpha = 0.28 + (1 - Math.abs(frac)) * 0.68;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const spike =
            Math.sin(x * 0.03 + stepT * 1.9 + i) *
            Math.cos(x * 0.011 - t * 4.5) *
            (12 + p.dimmerB * 68 + impulse * 42) *
            (1 - Math.abs(frac) * 0.5);
          if (x === 0) ctx.moveTo(x, y + spike);
          else ctx.lineTo(x, y + spike);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      // Tool 1: Slice Tear (Horizontal databend bands & sheared geometry)
      for (let i = 0; i < density; i++) {
        const s1 = Math.sin(i * 23.1 + stepT * 2.13) * 43758.5;
        const r1 = s1 - Math.floor(s1);
        const s2 = Math.sin(i * 41.7 + stepT * 3.71) * 19341.2;
        const r2 = s2 - Math.floor(s2);
        const y = 32 + r1 * (h - 148);
        const bh = 6 + r2 * (24 + p.dimmerA * 34);
        const offset = (r2 - 0.5) * spread * 2.4;
        ctx.fillStyle = palette[Math.floor(r1 * palette.length) % palette.length];
        ctx.globalAlpha = 0.24 + r2 * 0.48;
        if (p.variantIndex === 1) {
          ctx.fillRect(r2 * w * 0.7 + offset, y, 160 + r1 * 380, bh * 1.4);
        } else {
          ctx.fillRect(offset, y, w, bh);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Central fractured signal centerpiece (responds to RGB split & impulse)
    const cx = w * 0.5;
    const cy = h * 0.48;
    const jitter = Math.sin(stepT * 5.7) * (8 + p.dimmerB * 26 + impulse * 32);
    ctx.font = '700 168px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = customText
      ? customText.toUpperCase()
      : p.variantIndex === 2
        ? 'SHEAR'
        : p.variantIndex === 1
          ? 'DATABEND'
          : 'ΛV PRIME';

    ctx.fillStyle = 'rgba(244, 63, 94, 0.78)';
    ctx.fillText(text, cx - 10 - jitter, cy - 4, w - 120);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.fillText(text, cx + 10 + jitter, cy + 4, w - 120);
    ctx.fillStyle = p.invertActive ? '#060a12' : '#f8fafc';
    ctx.fillText(text, cx, cy, w - 120);
  }

  /** STUDIO 02: SYNTH — Lissajous Osc / Spectral Deck / FM Ribbon / Step Matrix */
  private drawSynthStudio(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    toolIndex: number,
    p: ToolParamState,
    impulse: number,
    audioOn: boolean,
  ): void {
    const sign = p.invertActive ? -1 : 1;
    const primary = p.invertActive ? '#38bdf8' : '#a78bfa';
    const secondary = p.invertActive ? '#f43f5e' : '#38bdf8';

    if (toolIndex === 1) {
      // Tool 2: Spectral Deck (32-band harmonic analyzer)
      const bars = 32;
      const padX = 88;
      const bw = (w - padX * 2) / bars;
      const pitch = 1 + p.dimmerA * 3.2;
      const qPeak = 0.4 + p.dimmerB * 1.4;
      const baseY = h * 0.76;

      for (let i = 0; i < bars; i++) {
        const nx = i / (bars - 1);
        const harmonic =
          p.variantIndex === 0
            ? Math.abs(Math.sin(nx * Math.PI * pitch + t * 2.8 * sign))
            : p.variantIndex === 1
              ? ((nx * 4 * pitch + t * 1.6) % 1)
              : Math.sin(nx * 14 + t * 4.2) > 0
                ? 0.85
                : 0.24;
        const resonance = Math.exp(-Math.pow((nx - p.dimmerA) * 5.2, 2)) * qPeak;
        const mag = Math.min(
          1,
          (harmonic * 0.65 + resonance * 0.55 + impulse * 0.45) * (audioOn ? 1.12 : 0.92),
        );
        const bh = 24 + mag * 410;
        const x = padX + i * bw + 4;
        const grad = ctx.createLinearGradient(0, baseY - bh, 0, baseY);
        grad.addColorStop(0, '#f8fafc');
        grad.addColorStop(0.28, secondary);
        grad.addColorStop(1, primary);
        ctx.fillStyle = grad;
        ctx.fillRect(x, baseY - bh, bw - 8, bh);

        // Mirrored reflection underneath baseline
        ctx.fillStyle = 'rgba(167, 139, 250, 0.22)';
        ctx.fillRect(x, baseY + 6, bw - 8, bh * 0.24);
      }
      return;
    }

    if (toolIndex === 2) {
      // Tool 3: FM Ribbon (Stereo multi-layer modulated wave deck)
      const freq = 2.2 + p.dimmerA * 5.2;
      const detune = 0.08 + p.dimmerB * 0.5;
      const layers = p.variantIndex === 1 ? 5 : 3;

      ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();

      for (let l = 0; l < layers; l++) {
        const offset = (l - (layers - 1) / 2) * detune;
        ctx.strokeStyle =
          l === Math.floor(layers / 2)
            ? '#f3e8ff'
            : l % 2 === 0
              ? primary
              : secondary;
        ctx.lineWidth = l === Math.floor(layers / 2) ? 3.2 : 5.5;
        ctx.globalAlpha = l === Math.floor(layers / 2) ? 0.96 : 0.48;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const nx = x / w;
          const env = 0.25 + 0.75 * Math.sin(nx * Math.PI);
          const sub = p.variantIndex === 2 ? Math.sin(nx * Math.PI * 2 - t * 1.5) * 65 : 0;
          const y =
            h * 0.5 +
            (Math.sin(nx * Math.PI * 2 * (freq + offset) - t * 3.1 * sign) *
              Math.cos(nx * Math.PI * (1.2 + p.dimmerB * 4.5) + t * 1.7) *
              (155 + impulse * 55) +
              sub) *
              env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 3) {
      // Tool 4: Step Matrix (16-step audiovisual pulse sequencer)
      const cols = 16;
      const rows = 8;
      const padX = 96;
      const padY = 128;
      const cellW = (w - padX * 2) / cols;
      const cellH = (h - padY * 2) / rows;
      const bpm = 70 + p.dimmerA * 100;
      const activeCol = Math.floor((t * (bpm / 60) * 4)) % cols;
      const seed = p.actionCount * 11 + p.variantIndex * 5;

      for (let c = 0; c < cols; c++) {
        const noteRow = Math.abs((c * (3 + p.variantIndex) + seed) % rows);
        const harmonyRow = (noteRow + 3) % rows;
        const isPlayhead = c === activeCol;
        for (let r = 0; r < rows; r++) {
          const x = padX + c * cellW + 5;
          const y = padY + r * cellH + 5;
          const active = r === noteRow || (p.variantIndex === 1 && r === harmonyRow);
          ctx.fillStyle = active
            ? isPlayhead
              ? '#f8fafc'
              : primary
            : isPlayhead
              ? 'rgba(56, 189, 248, 0.22)'
              : 'rgba(30, 41, 59, 0.45)';
          ctx.globalAlpha = active ? (isPlayhead ? 1 : 0.48 + p.dimmerB * 0.45) : 0.85;
          ctx.fillRect(x, y, cellW - 10, cellH - 10);
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 4) {
      // Tool 5: Phase Ring (Polar radial harmonic oscilloscope)
      const cx = w * 0.5;
      const cy = h * 0.49;
      const baseR = 168 + p.dimmerA * 82;
      const harm = 3 + p.variantIndex * 3 + Math.round(p.dimmerA * 5);
      const amp = 26 + p.dimmerB * 92 + impulse * 48;
      for (let ring = 0; ring < 3; ring++) {
        ctx.strokeStyle = ring === 0 ? '#f8fafc' : ring === 1 ? primary : secondary;
        ctx.lineWidth = ring === 0 ? 3.2 : 2.2;
        ctx.globalAlpha = ring === 0 ? 0.96 : 0.48;
        ctx.beginPath();
        const samples = 260;
        for (let i = 0; i <= samples; i++) {
          const a = (i / samples) * Math.PI * 2;
          const r =
            baseR +
            (ring - 1) * 28 +
            Math.sin(a * harm + t * (2.6 + ring * 0.7) * sign) *
              Math.cos(a * 2 - t * 1.4) *
              amp;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 5) {
      // Tool 6: Chord Lattice (Hexagonal harmonic Tonnetz intervals)
      const spacing = 104 - p.dimmerA * 24;
      const cols = Math.ceil((w - 140) / spacing);
      const rows = Math.ceil((h - 160) / (spacing * 0.86));
      const pulseSpeed = 1.6 + p.dimmerB * 3.8;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = 90 + c * spacing + (r % 2 ? spacing * 0.5 : 0);
          const y = 96 + r * spacing * 0.86;
          if (x > w - 80 || y > h - 90) continue;
          const energy =
            0.5 +
            0.5 *
              Math.sin(
                c * 0.9 + r * 1.2 - t * pulseSpeed * sign + p.variantIndex * 1.4 + p.actionCount,
              );
          const active = energy > 0.62;
          ctx.strokeStyle = active ? secondary : 'rgba(167, 139, 250, 0.25)';
          ctx.lineWidth = active ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + spacing, y);
          ctx.moveTo(x, y);
          ctx.lineTo(x + spacing * 0.5, y + spacing * 0.86);
          ctx.stroke();

          ctx.fillStyle = active ? '#f8fafc' : primary;
          ctx.globalAlpha = active ? 0.95 : 0.42;
          ctx.beginPath();
          ctx.arc(x, y, active ? 7 + impulse * 4 : 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 6) {
      // Tool 7: Envelope ADSR (Interactive modulation curve with live scanning cursor)
      const left = 110;
      const right = w - 110;
      const base = h * 0.72;
      const top = h * 0.22;
      const span = right - left;
      const atk = 0.08 + p.dimmerA * 0.34;
      const dec = atk + 0.16 + (p.variantIndex * 0.06);
      const sus = 0.25 + p.dimmerB * 0.6;
      const relStart = 0.74;

      const pts: [number, number][] = [
        [left, base],
        [left + span * atk, top],
        [left + span * dec, base - (base - top) * sus],
        [left + span * relStart, base - (base - top) * sus],
        [right, base],
      ];

      ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = secondary;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      // Scanning playhead marker
      const phase = ((t * 0.45 * sign) % 1 + 1) % 1;
      const px = left + phase * span;
      let py = base;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        if (px >= x0 && px <= x1) {
          const u = (px - x0) / Math.max(1, x1 - x0);
          py = y0 + (y1 - y0) * u;
          break;
        }
      }
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, top - 24);
      ctx.lineTo(px, base + 24);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(px, py, 9 + impulse * 5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (toolIndex === 7) {
      // Tool 8: Sub Pressure (Concentric sub-bass wavefronts + excursion bars)
      const cx = w * 0.5;
      const cy = h * 0.48;
      const subFreq = 1.4 + p.dimmerA * 3.8;
      const drive = 0.45 + p.dimmerB * 0.8 + impulse * 0.4;
      for (let i = 1; i <= 10; i++) {
        const wave = ((i / 10 + t * subFreq * 0.18 * sign) % 1 + 1) % 1;
        const r = 36 + wave * 420;
        ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
        ctx.lineWidth = 2 + (1 - wave) * 7 * drive;
        ctx.globalAlpha = (1 - wave) * 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    // Tool 1: Lissajous Osc (Harmonic phase figure)
    const ratios: [number, number][] = [
      [3, 2],
      [5, 4],
      [7, 5],
    ];
    const [baseX, baseY] = ratios[p.variantIndex] ?? ratios[0];
    const fx = baseX + (p.dimmerA - 0.5) * 2.4;
    const fy = baseY;
    const fm = p.dimmerB * 2.8 + impulse * 1.4;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // Graticule
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const gx = 96 + ((w - 192) / 12) * i;
      ctx.beginPath();
      ctx.moveTo(gx, 72);
      ctx.lineTo(gx, h - 72);
      ctx.stroke();
    }
    for (let j = 0; j <= 8; j++) {
      const gy = 72 + ((h - 144) / 8) * j;
      ctx.beginPath();
      ctx.moveTo(96, gy);
      ctx.lineTo(w - 96, gy);
      ctx.stroke();
    }

    const drawCurve = (stroke: string, lw: number, phaseOffset: number) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      const samples = 440;
      for (let i = 0; i <= samples; i++) {
        const a = (i / samples) * Math.PI * 2;
        const x =
          cx +
          Math.sin(a * fx + t * 1.1 * sign + phaseOffset) *
            390 *
            (1 - 0.16 * Math.sin(a * 2 + t * fm));
        const y =
          cy +
          Math.cos(a * fy - t * 0.85 * sign + phaseOffset * 0.7) *
            245 *
            (1 - 0.14 * Math.cos(a * 3 - t * fm));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    drawCurve('rgba(139, 92, 246, 0.34)', 12, 0.08);
    drawCurve(secondary, 4.5, -0.05);
    drawCurve('#f8fafc', 2.4, 0);
  }

  /** STUDIO 03: VECTOR — Tesseract 4D / Geodesic Core / Torus Knot / Vector Field */
  private drawVectorStudio(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    toolIndex: number,
    p: ToolParamState,
    impulse: number,
  ): void {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const sign = p.invertActive ? -1 : 1;
    const accent = p.invertActive ? '#f43f5e' : '#38bdf8';

    if (toolIndex === 1) {
      // Tool 2: Geodesic Core (Morphing spherical wireframe)
      const rings = 7 + Math.round(p.dimmerA * 9);
      const segs = 12 + Math.round(p.dimmerA * 14);
      const baseR = 235 + impulse * 48;
      const rotY = t * 0.52 * sign + (this.pointerActive ? (this.pointerU - 0.5) * 2.5 : 0);
      const rotX = 0.42 + Math.sin(t * 0.4) * 0.25;

      const proj = (x: number, y: number, z: number): [number, number] => {
        const x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
        const z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
        const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
        const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
        const s = 740 / (740 + z2 * sign);
        return [cx + x1 * s, cy + y2 * s];
      };

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.9;
      for (let r = 1; r < rings; r++) {
        const phi = (r / rings) * Math.PI;
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const pulse =
            1 + Math.sin(phi * 4 + t * 3.2 + theta * 2) * p.dimmerB * 0.22;
          const rad = baseR * pulse;
          const [px, py] = proj(
            rad * Math.sin(phi) * Math.cos(theta),
            rad * Math.cos(phi),
            rad * Math.sin(phi) * Math.sin(theta),
          );
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
          if (p.variantIndex === 1 && s < segs) {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
          }
        }
        ctx.stroke();
      }
      return;
    }

    if (toolIndex === 2) {
      // Tool 3: Torus Knot (Parametric 3D ribbon)
      const pq: [number, number][] = [
        [2, 3],
        [3, 5],
        [5, 8],
      ];
      const [kp, kq] = pq[p.variantIndex] ?? pq[0];
      const rotY = t * (0.45 + p.dimmerA * 0.9) * sign;
      const samples = 420;
      const rMajor = 195;
      const rMinor = 60 + p.dimmerB * 85;

      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const a = (i / samples) * Math.PI * 2;
        const r = rMajor + Math.cos(kq * a + t) * rMinor;
        const x0 = r * Math.cos(kp * a);
        const y0 = r * Math.sin(kp * a);
        const z0 = Math.sin(kq * a + t) * rMinor * 1.4;
        const x1 = x0 * Math.cos(rotY) - z0 * Math.sin(rotY);
        const z1 = x0 * Math.sin(rotY) + z0 * Math.cos(rotY);
        const sc = 760 / (760 + z1 * sign);
        const sx = cx + x1 * sc;
        const sy = cy + y0 * sc;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      return;
    }

    if (toolIndex === 3) {
      // Tool 4: Vector Field (Interactive curl & dipole arrows)
      const cols = 14 + Math.round(p.dimmerB * 14);
      const rows = 8 + Math.round(p.dimmerB * 8);
      const poleX = w * (this.pointerActive ? this.pointerU : 0.5 + Math.cos(t * 0.7) * 0.18);
      const poleY = h * (this.pointerActive ? 1 - this.pointerV : 0.5 + Math.sin(t * 0.9) * 0.16);
      const curl = 0.6 + p.dimmerA * 2.4;

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      for (let ix = 0; ix < cols; ix++) {
        for (let iy = 0; iy < rows; iy++) {
          const x = 84 + (ix / (cols - 1)) * (w - 168);
          const y = 78 + (iy / (rows - 1)) * (h - 156);
          const dx = x - poleX;
          const dy = y - poleY;
          let ang = Math.atan2(dy, dx) + (p.variantIndex === 0 ? Math.PI * 0.5 : 0);
          if (p.variantIndex === 2) {
            ang = Math.sin(x * 0.012 + t * 2.0) * curl + Math.cos(y * 0.012 - t * 1.5);
          } else {
            ang += Math.sin(Math.hypot(dx, dy) * 0.015 - t * 2.4 * sign) * curl * 0.5;
          }
          const len = 18 + (1 - Math.min(1, Math.hypot(dx, dy) / 620)) * 24 + impulse * 12;
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(ang) * len * 0.5, y - Math.sin(ang) * len * 0.5);
          ctx.lineTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5);
          ctx.stroke();
        }
      }
      return;
    }

    if (toolIndex === 4) {
      // Tool 5: Möbius Strip (Parametric twisted 3D ribbon manifold)
      const rotY = t * (0.45 + p.dimmerA * 0.9) * sign;
      const rotX = 0.52 + Math.sin(t * 0.45) * 0.25;
      const uSteps = 72;
      const vSteps = 5;
      const radius = 215;
      const halfW = 48 + p.dimmerB * 74;
      const twists = 1 + p.variantIndex;
      const proj = (x: number, y: number, z: number): [number, number] => {
        const x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
        const z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
        const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
        const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
        const sc = 760 / (760 + z2 * sign);
        return [cx + x1 * sc, cy + y2 * sc];
      };
      for (let vi = 0; vi <= vSteps; vi++) {
        const v = (vi / vSteps) * 2 - 1;
        ctx.strokeStyle = vi === 0 || vi === vSteps ? '#f8fafc' : accent;
        ctx.lineWidth = vi === 0 || vi === vSteps ? 2.6 : 1.6;
        ctx.beginPath();
        for (let ui = 0; ui <= uSteps; ui++) {
          const u = (ui / uSteps) * Math.PI * 2;
          const r = radius + v * halfW * Math.cos((u * twists) / 2);
          const [px, py] = proj(
            r * Math.cos(u),
            v * halfW * Math.sin((u * twists) / 2) * 1.4,
            r * Math.sin(u),
          );
          if (ui === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      return;
    }

    if (toolIndex === 5) {
      // Tool 6: Helix Lattice (Intertwined 3D double helix with glowing cross-rungs)
      const turns = 2.2 + p.dimmerA * 3.2;
      const amp = 115 + p.dimmerB * 95 + impulse * 30;
      const steps = 64;
      const spanW = w - 220;
      for (let strand = 0; strand < 2; strand++) {
        ctx.strokeStyle = strand === 0 ? accent : '#f8fafc';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const a = u * Math.PI * 2 * turns + t * 2.2 * sign + strand * Math.PI;
          const x = 110 + u * spanW;
          const y = cy + Math.sin(a) * amp * (0.75 + 0.25 * Math.cos(a * 0.5));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i <= steps; i += 3) {
        const u = i / steps;
        const a = u * Math.PI * 2 * turns + t * 2.2 * sign;
        const x = 110 + u * spanW;
        const y1 = cy + Math.sin(a) * amp;
        const y2 = cy + Math.sin(a + Math.PI) * amp;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();
      }
      return;
    }

    if (toolIndex === 6) {
      // Tool 7: Platonic Nest (Counter-rotating 3D nested polyhedra)
      const shells = [
        { r: 235, spd: 0.65, col: accent, lw: 2.6 },
        { r: 140 + p.dimmerB * 55, spd: -1.15, col: '#f8fafc', lw: 2.2 },
      ];
      const octVerts: [number, number, number][] = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ];
      shells.forEach((sh, sIdx) => {
        const ry = t * sh.spd * (0.6 + p.dimmerA * 1.4) * sign;
        const rx = t * sh.spd * 0.55 + sIdx * 0.8;
        const pts = octVerts.map(([vx, vy, vz]) => {
          const x1 = vx * Math.cos(ry) - vz * Math.sin(ry);
          const z1 = vx * Math.sin(ry) + vz * Math.cos(ry);
          const y2 = vy * Math.cos(rx) - z1 * Math.sin(rx);
          const z2 = vy * Math.sin(rx) + z1 * Math.cos(rx);
          const sc = 650 / (650 + z2 * sh.r * 0.5);
          return [cx + x1 * sh.r * sc, cy + y2 * sh.r * sc] as [number, number];
        });
        ctx.strokeStyle = sh.col;
        ctx.lineWidth = sh.lw;
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            if (Math.floor(i / 2) === Math.floor(j / 2)) continue;
            ctx.beginPath();
            ctx.moveTo(pts[i][0], pts[i][1]);
            ctx.lineTo(pts[j][0], pts[j][1]);
            ctx.stroke();
          }
        }
      });
      return;
    }

    if (toolIndex === 7) {
      // Tool 8: Lorenz Orbit (3D strange attractor butterfly trajectory)
      const sigma = 10;
      const rho = 24 + p.dimmerA * 10;
      const beta = 8 / 3;
      const dtSim = 0.0085;
      let lx = 0.1 + p.variantIndex * 0.4;
      let ly = 0;
      let lz = 0;
      const rotY = t * 0.42 * sign;
      const scale = 11.5 + p.dimmerB * 6.5;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const total = 620;
      for (let i = 0; i < total; i++) {
        const dx = sigma * (ly - lx);
        const dy = lx * (rho - lz) - ly;
        const dz = lx * ly - beta * lz;
        lx += dx * dtSim;
        ly += dy * dtSim;
        lz += dz * dtSim;
        const px = lx * Math.cos(rotY) - (lz - 25) * Math.sin(rotY);
        const py = ly;
        const sx = cx + px * scale;
        const sy = cy + py * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      return;
    }

    // Tool 1: Tesseract 4D (True 4D hypercube stereographic projection)
    const wRot = t * (0.45 + p.dimmerA * 1.45) * sign + p.actionCount * 0.85;
    const yRot = t * 0.42 * sign + (this.pointerActive ? (this.pointerU - 0.5) * 2.2 : 0);
    const xRot = 0.36 + (this.pointerActive ? (this.pointerV - 0.5) * 1.5 : Math.sin(t * 0.35) * 0.22);
    const cosW = Math.cos(wRot);
    const sinW = Math.sin(wRot);
    const cosY = Math.cos(yRot);
    const sinY = Math.sin(yRot);
    const cosX = Math.cos(xRot);
    const sinX = Math.sin(xRot);
    const baseScale = 152 + p.dimmerB * 105 + impulse * 28;

    const verts: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const x0 = i & 1 ? 1 : -1;
      const y0 = i & 2 ? 1 : -1;
      const z0 = i & 4 ? 1 : -1;
      const w0 = i & 8 ? 1 : -1;
      const x1 = x0 * cosW - w0 * sinW;
      const w1 = x0 * sinW + w0 * cosW;
      const p4 = 1.8 / (2.95 - w1 * 0.62 * sign);
      const px = x1 * p4;
      const py = y0 * p4;
      const pz = z0 * p4;
      const rx = px * cosY - pz * sinY;
      const rz = px * sinY + pz * cosY;
      const ry2 = py * cosX - rz * sinX;
      const rz2 = py * sinX + rz * cosX;
      const p3 = 680 / (680 + rz2 * 120);
      verts.push([cx + rx * baseScale * p3, cy + ry2 * baseScale * p3]);
    }

    // Outer ambient reticle
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 310, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      for (let bit = 0; bit < 4; bit++) {
        const j = i ^ (1 << bit);
        if (j > i) {
          const isInner = (i & 8) !== 0 && (j & 8) !== 0;
          ctx.strokeStyle = isInner ? '#e2e8f0' : accent;
          ctx.lineWidth = isInner ? 2.0 : 2.8;
          ctx.beginPath();
          ctx.moveTo(verts[i][0], verts[i][1]);
          ctx.lineTo(verts[j][0], verts[j][1]);
          ctx.stroke();
        }
      }
    }

    // Vertex nodes
    ctx.fillStyle = '#f8fafc';
    for (const [vx, vy] of verts) {
      ctx.beginPath();
      ctx.arc(vx, vy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** STUDIO 04: RADAR — Sweep Lock / Orbit Solver / Sonar Array / Sector Mesh */
  private drawRadarStudio(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    toolIndex: number,
    p: ToolParamState,
    impulse: number,
  ): void {
    const palettes = ['#22d3ee', '#f59e0b', '#34d399'];
    const accent = palettes[p.variantIndex] ?? palettes[0];
    const sign = p.invertActive ? -1 : 1;
    const cx = w * 0.5;
    const cy = h * 0.5;

    if (toolIndex === 1) {
      // Tool 2: Orbit Solver (Elliptical trajectories + moving satellites)
      const ecc = 0.25 + p.dimmerB * 0.48;
      const spd = 0.4 + p.dimmerA * 1.5;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const rx = 440 - i * 82;
        const ry = rx * (1 - ecc * 0.65);
        ctx.globalAlpha = 0.36;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, (i - 1.5) * 0.22 * sign, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        const ang = t * (spd + i * 0.18) * sign + i * 1.7;
        const sx = cx + Math.cos(ang) * rx;
        const sy = cy + Math.sin(ang) * ry;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeRect(sx - 15, sy - 15, 30, 30);
      }
      return;
    }

    if (toolIndex === 2) {
      // Tool 3: Sonar Array (Multi-source wave interference)
      const sources: [number, number][] =
        p.variantIndex === 0
          ? [
              [w * 0.36, h * 0.5],
              [w * 0.64, h * 0.5],
            ]
          : [
              [w * 0.34, h * 0.38],
              [w * 0.66, h * 0.38],
              [w * 0.34, h * 0.62],
              [w * 0.66, h * 0.62],
            ];
      const spacing = 46 - p.dimmerA * 24;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      for (const [sx, sy] of sources) {
        for (let r = ((t * 95 * sign) % spacing + spacing) % spacing; r < 520; r += spacing) {
          ctx.globalAlpha = Math.max(0.05, (1 - r / 520) * (0.45 + p.dimmerB * 0.55));
          ctx.beginPath();
          ctx.arc(sx, sy, r + impulse * 18, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 3) {
      // Tool 4: Sector Mesh (Isometric radar elevation contours)
      const rows = 14;
      const cols = 22;
      const amp = (45 + p.dimmerB * 120) * sign;
      const tilt = 0.35 + p.dimmerA * 0.45;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const nx = c / (cols - 1) - 0.5;
          const ny = r / (rows - 1) - 0.5;
          const dist = Math.hypot(nx, ny);
          const elev = Math.cos(dist * 10 - t * 2.4) * Math.exp(-dist * 2.2) * amp;
          const x = cx + nx * 940;
          const y = cy + ny * 540 * tilt - elev;
          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      return;
    }

    if (toolIndex === 4) {
      // Tool 5: Doppler Cone (Velocity-shifted asymmetric Mach wavefronts)
      const speed = 0.4 + p.dimmerA * 1.1;
      const mach = 0.35 + p.dimmerB * 0.85;
      const emitterX = cx + Math.cos(t * speed * sign) * 260;
      const emitterY = cy + Math.sin(t * speed * 0.5) * 85;
      ctx.strokeStyle = accent;
      for (let i = 1; i <= 11; i++) {
        const age = ((i / 11 + t * 0.45) % 1);
        const rx = emitterX - age * 360 * mach * sign;
        const rad = age * 310 + 18;
        ctx.globalAlpha = (1 - age) * 0.85;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(rx, emitterY, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(emitterX, emitterY, 8 + impulse * 4, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (toolIndex === 5) {
      // Tool 6: Triangulation (Three perimeter receivers locking a moving target)
      const stations: [number, number][] = [
        [w * 0.16, h * 0.2],
        [w * 0.84, h * 0.22],
        [w * 0.5, h * 0.82],
      ];
      const tx = cx + Math.cos(t * (0.7 + p.dimmerA * 1.4) * sign) * 240;
      const ty = cy + Math.sin(t * (0.9 + p.dimmerB * 1.2)) * 150;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      stations.forEach(([sx, sy], idx) => {
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeRect(sx - 12, sy - 12, 24, 24);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 14px "JetBrains Mono", monospace';
        ctx.fillText(`RX-0${idx + 1}`, sx + 18, sy + 5);
      });
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(tx, ty, 24 + impulse * 12, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    if (toolIndex === 6) {
      // Tool 7: Lidar Slice (Cross-sectional laser terrain elevation sweep)
      const sweepX = 90 + (((t * (140 + p.dimmerA * 280)) % (w - 180)) + (w - 180)) % (w - 180);
      const layers = 9;
      for (let l = 0; l < layers; l++) {
        const baseY = 160 + l * 58;
        ctx.strokeStyle = l % 2 === 0 ? accent : '#e2e8f0';
        ctx.globalAlpha = 0.35 + (l / layers) * 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 80; x <= w - 80; x += 16) {
          const elev =
            Math.sin(x * 0.012 + l * 0.9 + t * 1.2 * sign) * (24 + p.dimmerB * 55) +
            Math.cos(x * 0.031 - l * 1.4) * 18;
          if (x === 80) ctx.moveTo(x, baseY - elev);
          else ctx.lineTo(x, baseY - elev);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sweepX, 76);
      ctx.lineTo(sweepX, h - 86);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 7) {
      // Tool 8: Gravity Well (Warped spacetime curvature funnel)
      const cols = 20;
      const rows = 13;
      const depth = (90 + p.dimmerA * 185 + impulse * 55) * sign;
      const orbitA = t * (0.8 + p.dimmerB * 1.6);
      const wellX = cx + Math.cos(orbitA) * 90;
      const wellY = cy + Math.sin(orbitA) * 55;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const x = 96 + (c / (cols - 1)) * (w - 192);
          const y0 = 96 + (r / (rows - 1)) * (h - 192);
          const d = Math.hypot(x - wellX, y0 - wellY);
          const pull = depth * Math.exp(-d / 185);
          const y = y0 + pull;
          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(wellX, wellY + depth * 0.55, 8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Tool 1: Sweep Lock (Full-aperture phosphor radar)
    const maxR = 230 + p.dimmerB * 115;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.38;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (maxR / 4) * i, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const sweep = ((t * (0.7 + p.dimmerA * 2.2) * sign) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    for (let s = 0; s < 24; s++) {
      const a0 = sweep - (s + 1) * 0.036 * sign;
      const a1 = sweep - s * 0.036 * sign;
      ctx.fillStyle = accent;
      ctx.globalAlpha = (1 - s / 24) * 0.36;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, Math.min(a0, a1), Math.max(a0, a1));
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweep) * maxR, cy + Math.sin(sweep) * maxR);
    ctx.stroke();

    for (const b of this.radarBlips) {
      const bx = cx + Math.cos(b.angle) * b.radius * maxR;
      const by = cy + Math.sin(b.angle) * b.radius * maxR;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(bx, by, 6 + impulse * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx - 13, by - 13, 26, 26);
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(b.label, bx + 18, by + 5);
    }
  }

  /** STUDIO 05: HORIZON — Ridge Runner / Solar Eclipse / Warp Tunnel / Vector Peaks */
  private drawHorizonStudio(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    toolIndex: number,
    p: ToolParamState,
    impulse: number,
  ): void {
    const themes = [
      { grid: '#f59e0b', sun: '#fde68a', glow: '#451a03' },
      { grid: '#38bdf8', sun: '#e2e8f0', glow: '#172540' },
      { grid: '#f43f5e', sun: '#22d3ee', glow: '#3b0764' },
    ];
    const pal = themes[p.variantIndex] ?? themes[0];
    const sign = p.invertActive ? -1 : 1;

    if (toolIndex === 2) {
      // Tool 3: Warp Tunnel (Geometric light conduit)
      const cx = w * 0.5;
      const cy = h * 0.5;
      const speed = 0.9 + p.dimmerA * 3.2 + impulse * 2.0;
      const twist = (p.dimmerB - 0.5) * 1.4;
      const sides = p.variantIndex === 0 ? 6 : p.variantIndex === 2 ? 4 : 24;
      ctx.strokeStyle = pal.grid;
      for (let i = 0; i < 18; i++) {
        const d = (((i / 18 + t * speed * 0.25 * sign) % 1) + 1) % 1;
        const rad = Math.pow(d, 2.2) * 720;
        const rot = d * twist * Math.PI + t * 0.35 * sign;
        ctx.globalAlpha = 0.18 + d * 0.82;
        ctx.lineWidth = 1.5 + d * 3.5;
        ctx.beginPath();
        for (let s = 0; s <= sides; s++) {
          const a = rot + (s / sides) * Math.PI * 2;
          const px = cx + Math.cos(a) * rad * 1.35;
          const py = cy + Math.sin(a) * rad * 0.85;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 4) {
      // Tool 5: Orbital Ring (Planetary ring-world sweeping across dark-slate sky)
      const cx = w * 0.5;
      const cy = h * 0.58;
      const tilt = -0.32 + (p.dimmerB - 0.5) * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      for (let i = 0; i < 9; i++) {
        const rx = 250 + i * 38;
        const ry = rx * (0.24 + p.dimmerA * 0.14);
        ctx.strokeStyle = i % 2 === 0 ? pal.grid : pal.sun;
        ctx.globalAlpha = 0.25 + (1 - i / 9) * 0.65;
        ctx.lineWidth = i === 2 ? 4 : 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      // Dark planet disc
      ctx.fillStyle = '#060a13';
      ctx.strokeStyle = pal.sun;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (toolIndex === 5) {
      // Tool 6: Starfield Warp (High-velocity hyperspace streaks)
      const cx = w * 0.5;
      const cy = h * 0.49;
      const count = 90 + Math.round(p.dimmerB * 90);
      const speed = 0.5 + p.dimmerA * 2.2 + impulse * 1.4;
      for (let i = 0; i < count; i++) {
        const ang = (i * 2.39996) % (Math.PI * 2);
        const depth = (((i / count + t * speed * 0.28 * sign) % 1) + 1) % 1;
        const r0 = Math.pow(depth, 2.2) * 620;
        const r1 = Math.pow(Math.min(1, depth + 0.08), 2.2) * 620;
        ctx.strokeStyle = i % 3 === 0 ? pal.sun : pal.grid;
        ctx.globalAlpha = 0.2 + depth * 0.8;
        ctx.lineWidth = 1.2 + depth * 2.6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0 * 0.72);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.72);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 6) {
      // Tool 7: Skyline 905 (Parallax brutalist monolith city + water reflections)
      const horizonY = h * 0.58;
      const scroll = (t * (45 + p.dimmerA * 180) * sign) % 120;
      const count = 16;
      for (let i = -1; i <= count; i++) {
        const bx = i * 96 - scroll;
        const seed = Math.abs(Math.sin((i + p.actionCount) * 19.7));
        const bh = 85 + seed * (160 + p.dimmerB * 170);
        const bw = 62 + (i % 3) * 14;
        ctx.fillStyle = '#090f1b';
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 2;
        ctx.fillRect(bx, horizonY - bh, bw, bh);
        ctx.strokeRect(bx, horizonY - bh, bw, bh);
        // Window light slits
        ctx.fillStyle = pal.sun;
        ctx.globalAlpha = 0.55;
        for (let wy = horizonY - bh + 18; wy < horizonY - 14; wy += 24) {
          ctx.fillRect(bx + 10, wy, bw - 20, 4);
        }
        // Water reflection below horizon
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = pal.grid;
        ctx.fillRect(bx + 6, horizonY + 8, bw - 12, bh * 0.42);
        ctx.globalAlpha = 1;
      }
      return;
    }

    if (toolIndex === 7) {
      // Tool 8: Twin Moons (Binary eclipsed orbs over liquid horizon waves)
      const horizonY = h * 0.52;
      const sep = 120 + p.dimmerA * 180;
      [
        { x: w * 0.5 - sep * 0.5, r: 92, col: pal.sun },
        { x: w * 0.5 + sep * 0.5, r: 66, col: pal.grid },
      ].forEach((m, idx) => {
        ctx.fillStyle = m.col;
        ctx.beginPath();
        ctx.arc(m.x, horizonY - 110 + idx * 24, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#070b14';
        ctx.beginPath();
        ctx.arc(m.x + (idx === 0 ? 22 : -18), horizonY - 110 + idx * 24, m.r * 0.86, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 2.2;
      for (let row = 0; row < 12; row++) {
        const y = horizonY + row * 24;
        ctx.globalAlpha = 0.25 + (row / 12) * 0.72;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 20) {
          const wy =
            y + Math.sin(x * 0.015 + t * 2.4 * sign + row * 0.7) * (6 + p.dimmerB * 18);
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 1) {
      // Tool 2: Solar Eclipse (Celestial totality, Venetian monolith cuts, corona filaments & binary eclipse)
      const cx = w * 0.5;
      const cy = h * (0.56 - p.dimmerA * 0.16);
      const isInv = p.invertActive;
      const bgVoid = isInv ? '#e2e8f0' : '#050811';
      const umbraCol = isInv ? '#f1f5f9' : '#04070e';
      const primaryCol = isInv ? '#0f172a' : pal.sun;
      const secondaryCol = isInv ? '#334155' : pal.grid;
      const haloCol = isInv ? 'rgba(15, 23, 42, 0.22)' : pal.glow;

      // Full-bleed celestial backdrop + atmospheric corona bloom
      ctx.fillStyle = bgVoid;
      ctx.fillRect(-w, -h, w * 3, h * 3);

      const bloomR = 390 + impulse * 140;
      const bloom = ctx.createRadialGradient(cx, cy, 40, cx, cy, bloomR);
      bloom.addColorStop(0, isInv ? 'rgba(15, 23, 42, 0.34)' : pal.grid);
      bloom.addColorStop(0.38, haloCol);
      bloom.addColorStop(1, 'rgba(5, 8, 17, 0)');
      ctx.save();
      ctx.globalAlpha = isInv ? 0.5 : 0.42 + impulse * 0.25;
      ctx.fillStyle = bloom;
      ctx.fillRect(-w, -h, w * 3, h * 3);
      ctx.restore();

      // Subtle celestial astrolabe calibration reticle centered on eclipse
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = secondaryCol;
      ctx.globalAlpha = isInv ? 0.22 : 0.18;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 290, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 36; k++) {
        const a = (k / 36) * Math.PI * 2 + t * 0.06 * sign;
        const rIn = k % 3 === 0 ? 276 : 284;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        ctx.lineTo(Math.cos(a) * 296, Math.sin(a) * 296);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      // Expanding solar shockwave rings on Flare Pulse
      if (impulse > 0.02) {
        const shockPhase = 1 - Math.min(1, impulse);
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const shockR = 165 + (shockPhase + rIdx * 0.22) * 320;
          ctx.strokeStyle = rIdx === 0 ? primaryCol : secondaryCol;
          ctx.globalAlpha = Math.max(0, (1 - shockPhase) * (0.75 - rIdx * 0.25));
          ctx.lineWidth = 3 - rIdx;
          ctx.beginPath();
          ctx.arc(cx, cy, shockR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (p.variantIndex === 2) {
        // Variant 2: Binary Sun — Twin eclipsing orbs with gravitational plasma bridge
        const orbitAngle = t * 0.42 * sign + p.actionCount * 0.9;
        const sep = 115 + p.dimmerB * 115;
        const ax = cx + Math.cos(orbitAngle) * sep;
        const ay = cy + Math.sin(orbitAngle) * sep * 0.36;
        const bx = cx - Math.cos(orbitAngle) * sep;
        const by = cy - Math.sin(orbitAngle) * sep * 0.36;

        // Shared orbital ellipse & tidal rings
        ctx.save();
        ctx.strokeStyle = secondaryCol;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, sep + 75, (sep + 75) * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, cy, sep, sep * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Luminous Roche-lobe plasma transfer bridge between twin stars
        for (let s = -2; s <= 2; s++) {
          ctx.strokeStyle = s === 0 ? primaryCol : secondaryCol;
          ctx.globalAlpha = s === 0 ? 0.85 : 0.35;
          ctx.lineWidth = s === 0 ? 3.2 : 1.4;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          const ctrlX = cx + Math.sin(t * 2.1 + s) * 24;
          const ctrlY = cy + s * (26 + p.dimmerB * 28) + Math.cos(t * 1.7 + s) * 14;
          ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
          ctx.stroke();
        }
        ctx.restore();

        const pairs = [
          { x: ax, y: ay, r: 108, col: primaryCol, offset: 18 },
          { x: bx, y: by, r: 74, col: secondaryCol, offset: -14 },
        ];
        pairs.forEach((orb, idx) => {
          // Corona rays per star
          ctx.save();
          ctx.translate(orb.x, orb.y);
          ctx.strokeStyle = orb.col;
          const rays = 28;
          for (let i = 0; i < rays; i++) {
            const ang = (i / rays) * Math.PI * 2 + t * (idx === 0 ? 0.28 : -0.36) * sign;
            const len = orb.r + 16 + Math.abs(Math.sin(i * 3.1 + t * 2.4)) * (38 + impulse * 55);
            ctx.globalAlpha = 0.24 + (i % 2 === 0 ? 0.34 : 0.14);
            ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.1;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * (orb.r - 4), Math.sin(ang) * (orb.r - 4));
            ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
            ctx.stroke();
          }
          ctx.restore();

          // Glowing star rim + drifting occulting umbra
          ctx.fillStyle = orb.col;
          ctx.globalAlpha = 0.96;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = umbraCol;
          ctx.beginPath();
          ctx.arc(
            orb.x + Math.cos(t * 0.6 + idx * Math.PI) * orb.offset,
            orb.y + Math.sin(t * 0.6 + idx * Math.PI) * 8,
            orb.r * 0.87,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        return;
      }

      if (p.variantIndex === 1) {
        // Variant 1: Corona Ring — Annular diamond-ring totality + magnetic prominence arcs
        const sunR = 148 + impulse * 14;
        const rayCount = 44 + Math.round(p.dimmerB * 36);

        // Flowing radial corona plasma filaments
        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < rayCount; i++) {
          const ang = (i / rayCount) * Math.PI * 2 + t * 0.12 * sign;
          const wave =
            Math.sin(i * 2.7 + t * 1.9 + p.actionCount) * 0.5 +
            Math.cos(i * 5.3 - t * 1.2) * 0.5;
          const rOut = sunR + 34 + (wave * 0.5 + 0.5) * (95 + p.dimmerB * 65 + impulse * 90);
          ctx.strokeStyle = i % 3 === 0 ? primaryCol : secondaryCol;
          ctx.globalAlpha = 0.18 + (wave * 0.5 + 0.5) * 0.58;
          ctx.lineWidth = i % 4 === 0 ? 2.6 : 1.3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (sunR - 2), Math.sin(ang) * (sunR - 2));
          ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
          ctx.stroke();
        }

        // Segmented outer concentric astrolabe arcs sculpted by Slice Cut
        const arcGaps = 3 + Math.round(p.dimmerB * 5);
        for (let ring = 0; ring < 3; ring++) {
          const rr = sunR + 52 + ring * 34;
          ctx.strokeStyle = ring === 1 ? primaryCol : secondaryCol;
          ctx.globalAlpha = 0.45 - ring * 0.1;
          ctx.lineWidth = ring === 0 ? 2.4 : 1.5;
          const span = (Math.PI * 2) / arcGaps;
          for (let g = 0; g < arcGaps; g++) {
            const a0 = g * span + t * (0.22 - ring * 0.08) * (ring % 2 === 0 ? sign : -sign);
            ctx.beginPath();
            ctx.arc(0, 0, rr, a0, a0 + span * (0.64 - p.dimmerB * 0.22));
            ctx.stroke();
          }
        }
        ctx.restore();

        // Luminous double corona ring
        ctx.strokeStyle = secondaryCol;
        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR + 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = primaryCol;
        ctx.globalAlpha = 1;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR + 2, 0, Math.PI * 2);
        ctx.stroke();

        // Pitch-black occulting lunar core
        ctx.fillStyle = umbraCol;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR - 1, 0, Math.PI * 2);
        ctx.fill();

        // Blazing Diamond-Ring Baily's bead flare on the eclipse limb
        const beadAng = -Math.PI * 0.24 + Math.sin(t * 0.55 * sign) * 0.65;
        const bx = cx + Math.cos(beadAng) * (sunR + 2);
        const by = cy + Math.sin(beadAng) * (sunR + 2);
        const flareLen = 58 + impulse * 60 + Math.sin(t * 5.2) * 8;
        ctx.save();
        ctx.translate(bx, by);
        ctx.strokeStyle = primaryCol;
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.96;
        for (let k = 0; k < 2; k++) {
          const rot = k * (Math.PI / 2) + Math.PI * 0.12;
          ctx.beginPath();
          ctx.moveTo(Math.cos(rot) * -flareLen, Math.sin(rot) * -flareLen);
          ctx.lineTo(Math.cos(rot) * flareLen, Math.sin(rot) * flareLen);
          ctx.stroke();
        }
        ctx.fillStyle = primaryCol;
        ctx.beginPath();
        ctx.arc(0, 0, 12 + impulse * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
        return;
      }

      // Variant 0 (Default): Venetian — Monolith sliced eclipse orb + lunar drift + refracted vertical light shafts
      const sunR = 172 + impulse * 12;

      // Subtle downward refracted light shafts beneath the eclipse
      ctx.save();
      for (let i = -7; i <= 7; i++) {
        const sx = cx + i * 24;
        const sway = Math.sin(t * 1.2 + i * 0.7) * 8;
        const shaftAlpha = (1 - Math.abs(i) / 8) * (isInv ? 0.16 : 0.22);
        const shaftGrad = ctx.createLinearGradient(sx, cy, sx, h + 60);
        shaftGrad.addColorStop(0, secondaryCol);
        shaftGrad.addColorStop(1, 'rgba(5, 8, 17, 0)');
        ctx.fillStyle = shaftGrad;
        ctx.globalAlpha = shaftAlpha;
        ctx.fillRect(sx - 5 + sway, cy, 10, h - cy + 80);
      }
      ctx.restore();

      // Clipped solar monolith orb with Venetian horizontal slice cutouts
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();

      const orbGrad = ctx.createLinearGradient(cx, cy - sunR, cx, cy + sunR);
      orbGrad.addColorStop(0, primaryCol);
      orbGrad.addColorStop(0.55, secondaryCol);
      orbGrad.addColorStop(1, isInv ? '#475569' : pal.glow);
      ctx.fillStyle = orbGrad;
      ctx.fillRect(cx - sunR - 4, cy - sunR - 4, sunR * 2 + 8, sunR * 2 + 8);

      // Slow-drifting dark occulting moon disc creating a luminous crescent eclipse
      const umbraOffsetX = Math.sin(t * 0.42 * sign + p.actionCount * 0.8) * 34 + 18;
      const umbraOffsetY = Math.cos(t * 0.31 * sign) * 14 - 8;
      ctx.fillStyle = umbraCol;
      ctx.beginPath();
      ctx.arc(cx + umbraOffsetX, cy + umbraOffsetY, sunR * 0.82, 0, Math.PI * 2);
      ctx.fill();

      // Venetian horizontal cutout slits controlled by Slice Cut (dimmerB)
      const sliceCount = 6 + Math.round(p.dimmerB * 12);
      ctx.fillStyle = bgVoid;
      for (let i = 0; i < sliceCount; i++) {
        const frac = (i + 0.5) / sliceCount;
        const sy = cy - sunR + frac * (sunR * 2);
        const cutH = (2.5 + frac * (6 + p.dimmerB * 8)) * (0.85 + 0.15 * Math.sin(t * 2 + i));
        ctx.fillRect(cx - sunR - 6, sy, sunR * 2 + 12, cutH);
      }
      ctx.restore();

      // Crisp outer corona rim halo around the Venetian monolith
      ctx.strokeStyle = primaryCol;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR + 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = secondaryCol;
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR + 24 + Math.sin(t * 1.8) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 3) {
      // Tool 4: Vector Peaks (3D scrolling wireframe canyon topography / Mesa Plates / Star Dome)
      const cx = w * 0.5;
      const vanishY = p.invertActive ? h * 0.38 : h * 0.34;
      const glowLevel = 0.25 + p.dimmerB * 0.75;
      const canyonFreq = 1.6 + p.dimmerA * 3.4;
      const seed = p.actionCount * 3.17;
      const scrollSpeed = (0.75 + p.dimmerA * 1.15 + impulse * 1.6) * sign;
      const ridgeColPrimary = p.invertActive ? pal.sun : pal.grid;
      const ridgeColHighlight = p.invertActive ? pal.grid : pal.sun;

      // Deep dark-slate sky + atmospheric canyon depth glow (Horizon Glow)
      const skyGrad = ctx.createLinearGradient(0, -h, 0, h * 1.5);
      skyGrad.addColorStop(0, '#04070f');
      skyGrad.addColorStop(0.42, '#070c18');
      skyGrad.addColorStop(0.68, pal.glow);
      skyGrad.addColorStop(1, '#04070f');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-w, -h, w * 3, h * 3);

      // Luminous atmospheric haze band behind distant canyon wall
      const haze = ctx.createRadialGradient(cx, vanishY, 20, cx, vanishY, 540);
      haze.addColorStop(0, ridgeColPrimary);
      haze.addColorStop(0.45, pal.glow);
      haze.addColorStop(1, 'rgba(4, 7, 15, 0)');
      ctx.save();
      ctx.globalAlpha = 0.16 + glowLevel * 0.34 + impulse * 0.18;
      ctx.fillStyle = haze;
      ctx.fillRect(-w, -h, w * 3, h * 3);
      ctx.restore();

      // Variant 2 (Star Dome): Geodesic celestial wireframe dome + constellation nodes overhead
      if (p.variantIndex === 2) {
        ctx.save();
        const domeR = Math.max(w, h) * 0.62;
        const domeCy = vanishY + 120;
        ctx.strokeStyle = ridgeColPrimary;
        ctx.lineWidth = 1.3;
        // Concentric arched geodesic latitude rings
        for (let lat = 1; lat <= 5; lat++) {
          const rr = (lat / 5) * domeR;
          ctx.globalAlpha = 0.14 + (lat / 5) * 0.22;
          ctx.beginPath();
          ctx.arc(cx, domeCy, rr, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        // Rotating geodesic longitude ribs
        for (let lon = -6; lon <= 6; lon++) {
          const ang = -Math.PI * 0.5 + (lon / 6) * (Math.PI * 0.48) + Math.sin(t * 0.25) * 0.08;
          ctx.globalAlpha = 0.18;
          ctx.beginPath();
          ctx.moveTo(cx, domeCy);
          ctx.lineTo(cx + Math.cos(ang) * domeR, domeCy + Math.sin(ang) * domeR);
          ctx.stroke();
        }
        // Twinkling vector stars inside the dome
        for (let s = 0; s < 54; s++) {
          const sx = cx + Math.sin(s * 12.989 + seed) * (w * 0.68);
          const sy = vanishY - 10 - Math.abs(Math.cos(s * 78.233 + seed * 0.5)) * (h * 0.44);
          const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + s * 1.9));
          ctx.fillStyle = s % 4 === 0 ? ridgeColHighlight : ridgeColPrimary;
          ctx.globalAlpha = twinkle * (0.45 + glowLevel * 0.5);
          const r = s % 5 === 0 ? 2.8 : 1.7;
          ctx.fillRect(sx - r * 0.5, sy - r * 0.5, r, r);
        }
        ctx.restore();
      }

      // Compute 3D canyon terrain height at normalized lateral u in [-1.35..1.35] and world depth zWorld
      const sampleCanyonElevation = (u: number, zWorld: number): number => {
        const distFromCenter = Math.abs(u);
        // Carve a dramatic canyon gorge down the center flanked by towering ridges; Invert flips gorge into a central monolith spine
        const canyonEnvelope = p.invertActive
          ? Math.max(0.08, 1.18 - distFromCenter * 0.88)
          : Math.pow(Math.min(1.4, distFromCenter * 1.18), 1.45);
        const n1 = Math.sin(u * canyonFreq * 2.6 + zWorld * 1.35 + seed) * 0.5 + 0.5;
        const n2 = Math.cos(u * canyonFreq * 5.2 - zWorld * 2.1 + seed * 1.7) * 0.5 + 0.5;
        const n3 = Math.sin((u * 3.1 + zWorld * 0.85) * canyonFreq + seed * 0.6) * 0.5 + 0.5;
        const seismic =
          impulse > 0.01 ? Math.sin(zWorld * 6.5 - t * 18) * impulse * 0.38 : 0;
        let elev = (n1 * 0.52 + n2 * 0.32 + n3 * 0.16 + seismic) * canyonEnvelope;
        if (p.variantIndex === 1) {
          // Variant 1 (Mesa Plates): quantize elevation into crisp terraced architectural plateaus
          const steps = 5;
          elev = Math.round(elev * steps) / steps;
        }
        return Math.max(0, elev);
      };

      const rows = 24;
      const cols = 34;
      const zTravel = t * scrollSpeed * 1.9;
      const zFrac = ((zTravel % 1) + 1) % 1;
      const zIndexBase = Math.floor(zTravel);

      let prevRowPts: Array<{ x: number; y: number }> | null = null;

      // Painter's algorithm back-to-front so foreground canyon ridges cleanly occlude distant peaks
      for (let r = 0; r < rows; r++) {
        const depthNorm = (r + zFrac) / rows; // 0 = far horizon, 1 = close foreground
        const persp = Math.pow(depthNorm, 1.88);
        const zWorld = (rows - r) + zIndexBase;
        const baseY = vanishY + persp * (h * 0.76);
        const spanW = w * (0.62 + persp * 1.45);
        const ampH = (42 + p.dimmerA * 68) * (0.28 + persp * 2.25);

        const rowPts: Array<{ x: number; y: number }> = [];
        for (let c = 0; c <= cols; c++) {
          const u = (c / cols) * 2.7 - 1.35;
          const elev = sampleCanyonElevation(u, zWorld * 0.42);
          const x = cx + u * spanW * 0.5;
          const y = baseY - elev * ampH;
          rowPts.push({ x, y });
        }

        const rowAlpha = Math.min(1, 0.14 + Math.pow(depthNorm, 1.15) * (0.55 + glowLevel * 0.45));

        // Occluding dark-slate terrain polygon for depth clarity
        ctx.fillStyle = p.variantIndex === 1 ? '#090f1d' : '#050811';
        ctx.globalAlpha = 0.94;
        ctx.beginPath();
        ctx.moveTo(rowPts[0].x, h * 1.6);
        for (let c = 0; c < rowPts.length; c++) {
          ctx.lineTo(rowPts[c].x, rowPts[c].y);
        }
        ctx.lineTo(rowPts[rowPts.length - 1].x, h * 1.6);
        ctx.closePath();
        ctx.fill();

        // Variant 0 (Canyon Wire): longitudinal 3D wire-mesh struts linking adjacent depth rows
        if (p.variantIndex === 0 && prevRowPts) {
          ctx.strokeStyle = ridgeColPrimary;
          ctx.lineWidth = 0.9 + depthNorm * 1.1;
          ctx.globalAlpha = rowAlpha * 0.52;
          ctx.beginPath();
          for (let c = 0; c < rowPts.length; c += 2) {
            ctx.moveTo(prevRowPts[c].x, prevRowPts[c].y);
            ctx.lineTo(rowPts[c].x, rowPts[c].y);
          }
          ctx.stroke();
        }

        // Variant 1 (Mesa Plates): crisp architectural strata drop-lines below plateau edges
        if (p.variantIndex === 1) {
          ctx.strokeStyle = ridgeColPrimary;
          ctx.lineWidth = 1.1 + depthNorm * 0.9;
          ctx.globalAlpha = rowAlpha * 0.4;
          ctx.beginPath();
          for (let c = 1; c < rowPts.length; c++) {
            if (Math.abs(rowPts[c].y - rowPts[c - 1].y) > 8) {
              ctx.moveTo(rowPts[c].x, rowPts[c].y);
              ctx.lineTo(rowPts[c].x, rowPts[c].y + 26 * (0.4 + persp));
            }
          }
          ctx.stroke();
        }

        // Primary glowing elevation contour ridge line
        ctx.strokeStyle = depthNorm > 0.72 || p.variantIndex === 1 ? ridgeColHighlight : ridgeColPrimary;
        ctx.lineWidth = 1.2 + depthNorm * 2.2;
        ctx.globalAlpha = rowAlpha;
        ctx.beginPath();
        for (let c = 0; c < rowPts.length; c++) {
          if (c === 0) ctx.moveTo(rowPts[c].x, rowPts[c].y);
          else ctx.lineTo(rowPts[c].x, rowPts[c].y);
        }
        ctx.stroke();

        prevRowPts = rowPts;
      }

      ctx.globalAlpha = 1;
      return;
    }

    // Tool 1 (Default): Ridge Runner — Infinite scrolling vector horizon grid + sun + silhouette peaks
    const horizonY = p.invertActive ? h * 0.54 : h * 0.47;
    const sky = ctx.createLinearGradient(0, -h, 0, horizonY);
    sky.addColorStop(0, '#050810');
    sky.addColorStop(0.55, '#050810');
    sky.addColorStop(1, pal.glow);
    ctx.fillStyle = sky;
    ctx.fillRect(-w, -h, w * 3, h + horizonY);

    // Sliced solar monolith
    const sunR = 138;
    const sunY = horizonY - 8;
    ctx.save();
    ctx.beginPath();
    ctx.arc(w * 0.5, sunY, sunR, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY);
    sg.addColorStop(0, pal.sun);
    sg.addColorStop(1, pal.grid);
    ctx.fillStyle = sg;
    ctx.fillRect(w * 0.5 - sunR - 4, sunY - sunR - 4, sunR * 2 + 8, sunR + 8);
    ctx.fillStyle = pal.glow;
    const slices = 6 + Math.round(p.dimmerB * 8);
    for (let i = 0; i < slices; i++) {
      ctx.fillRect(w * 0.5 - sunR, sunY - 12 - i * (sunR / slices), sunR * 2, 3 + i * 0.7);
    }
    ctx.restore();

    // Vector mountain ridges
    const ridgeH = 45 + p.dimmerB * 130;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#060911';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const peaks = 32;
    for (let i = 0; i <= peaks; i++) {
      const x = (i / peaks) * w;
      const dist = Math.abs(i / peaks - 0.5) * 2;
      const yOff =
        (Math.sin(i * 1.8 + p.actionCount) * 0.5 + 0.5) * ridgeH * dist +
        (Math.cos(i * 3.5 + 0.4) * 0.5 + 0.5) * ridgeH * 0.35 * dist;
      ctx.lineTo(x, horizonY - yOff * sign);
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Perspective scrolling floor grid
    const scroll = (((t * (1.2 + p.dimmerA * 3.6 + impulse * 2.0) * sign) % 1) + 1) % 1;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 2.1;
    for (let i = 0; i < 16; i++) {
      const d = (i + scroll) / 16;
      const y = horizonY + Math.pow(d, 2.05) * (h - horizonY);
      ctx.globalAlpha = 0.32 + d * 0.68;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = -20; i <= 20; i++) {
      ctx.globalAlpha = 0.54;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 10, horizonY);
      ctx.lineTo(w * 0.5 + i * 115, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** STUDIO 06: TYPE — Kinetic Glyph / Matrix Grid / Split Poster / Signal Dispatch */
  private drawTypeStudio(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    toolIndex: number,
    p: ToolParamState,
    impulse: number,
    customText = '',
  ): void {
    const fg = p.invertActive ? '#060911' : '#f8fafc';
    const accent = p.invertActive ? '#0284c7' : '#38bdf8';

    if (p.invertActive) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, w, h);
    }

    if (toolIndex === 1) {
      // Tool 2: Matrix Grid (Generative monospace glyph field)
      const cols = 12 + Math.round(p.dimmerA * 14);
      const rows = 7 + Math.round(p.dimmerA * 8);
      const glyphs =
        p.variantIndex === 0
          ? '0123456789ABCDEF'
          : p.variantIndex === 1
            ? '░▒▓█▄▀■□'
            : 'ΛVPRIME/·+×◊';
      const stepT = Math.floor(t * (2 + p.dimmerB * 14)) + p.actionCount * 5;
      ctx.font = `600 ${Math.round(34 - p.dimmerA * 12)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hash = Math.abs(Math.sin(r * 19.1 + c * 31.7 + stepT * 0.73) * 43758.5);
          const ch = glyphs[Math.floor(hash) % glyphs.length];
          const x = 76 + (c / (cols - 1)) * (w - 152);
          const y = 78 + (r / (rows - 1)) * (h - 156);
          ctx.fillStyle = hash % 7 < 1.2 ? accent : fg;
          ctx.globalAlpha = 0.25 + ((hash % 10) / 10) * 0.75;
          ctx.fillText(ch, x, y);
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 2) {
      // Tool 3: Split Poster (Sliced architectural Swiss grid)
      const slices = 7;
      const sliceH = (h - 140) / slices;
      const word = customText
        ? customText.toUpperCase()
        : p.variantIndex === 0
          ? 'ΛV · PRIME'
          : p.variantIndex === 1
            ? 'STUDIOS'
            : 'MATRIX';
      for (let i = 0; i < slices; i++) {
        const y = 70 + i * sliceH;
        const shift =
          Math.sin(t * 2.4 + i * 0.9 + p.actionCount) * (16 + p.dimmerA * 95 + impulse * 45);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, y, w, sliceH - 4 - p.dimmerB * 14);
        ctx.clip();
        ctx.fillStyle = i % 2 === 0 ? fg : accent;
        ctx.font = '700 220px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(word, w * 0.5 + shift, h * 0.5, w - 120);
        ctx.restore();
      }
      return;
    }

    if (toolIndex === 3) {
      // Tool 4: Signal Dispatch (Teletext hardware log)
      const page = DISPATCH_PAGES[p.variantIndex] ?? DISPATCH_PAGES[0];
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(72, 74, w - 144, h - 158);
      ctx.fillStyle = accent;
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(page.code, 108, 108);
      ctx.fillStyle = fg;
      ctx.font = '700 36px "Chakra Petch", sans-serif';
      ctx.fillText(page.heading, 108, 152);
      ctx.font = '500 24px "JetBrains Mono", monospace';
      page.lines.forEach((line, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? fg : accent;
        ctx.fillText(line, 108, 246 + idx * 66);
      });
      return;
    }

    if (toolIndex === 4) {
      // Tool 5: Ticker Cascade (Multi-row opposing kinetic marquee bands)
      const rows = [
        'ΛV · PRIME   AUDIOVISUAL WORKSTATION   ',
        'INVERTED DIGITAL TWIN PROJECTION   ',
        'GLITCH · SYNTH · VECTOR · RADAR · HORIZON · TYPE   ',
        'BEZEL-FREE DARK SLATE PRIME OPTICS   ',
      ];
      const speed = 75 + p.dimmerA * 240 + impulse * 90;
      ctx.font = `700 ${Math.round(54 + p.dimmerB * 32)}px "Chakra Petch", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      rows.forEach((phrase, idx) => {
        const dir = idx % 2 === 0 ? -1 : 1;
        const y = 148 + idx * 145;
        const xOff = ((t * speed * dir) % 720) - 720;
        ctx.fillStyle = idx % 2 === 0 ? fg : accent;
        ctx.globalAlpha = idx === p.variantIndex ? 1 : 0.62;
        const line = phrase.repeat(3);
        ctx.fillText(line, xOff, y);
      });
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 5) {
      // Tool 6: Outline Stack (Deep 3D extruded wireframe typographic stack)
      const word = customText
        ? customText.toUpperCase()
        : p.variantIndex === 0
          ? 'ΛV PRIME'
          : p.variantIndex === 1
            ? 'OPTICS'
            : 'VECTOR';
      const depth = 12 + Math.round(p.dimmerA * 14);
      const spreadX = (p.dimmerB - 0.5) * 28;
      ctx.font = '700 185px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = depth; i >= 0; i--) {
        const ox = Math.sin(t * 1.4) * i * 5 + i * spreadX * 0.4;
        const oy = -i * 6;
        ctx.globalAlpha = i === 0 ? 1 : 0.14 + (1 - i / depth) * 0.5;
        if (i === 0) {
          ctx.fillStyle = fg;
          ctx.fillText(word, w * 0.5, h * 0.52, w - 120);
        } else {
          ctx.strokeStyle = i % 2 === 0 ? accent : fg;
          ctx.lineWidth = 2;
          ctx.strokeText(word, w * 0.5 + ox, h * 0.52 + oy, w - 120);
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (toolIndex === 6) {
      // Tool 7: Glyph Orbit (Concentric rotating rings of technical typography)
      const cx = w * 0.5;
      const cy = h * 0.49;
      const rings = [
        { r: 145, text: 'ΛV·PRIME·SIGNAL·TWIN·', spd: 0.55 },
        { r: 240, text: 'GLITCH·SYNTH·VECTOR·RADAR·HORIZON·TYPE·', spd: -0.35 },
      ];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      rings.forEach((ring, rIdx) => {
        const chars = ring.text.split('');
        ctx.font = `700 ${rIdx === 0 ? 30 : 24}px "JetBrains Mono", monospace`;
        ctx.fillStyle = rIdx === 0 ? fg : accent;
        chars.forEach((ch, idx) => {
          const a =
            (idx / chars.length) * Math.PI * 2 +
            t * ring.spd * (0.5 + p.dimmerA * 1.6);
          const x = cx + Math.cos(a) * (ring.r + p.dimmerB * 40);
          const y = cy + Math.sin(a) * (ring.r + p.dimmerB * 40);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(a + Math.PI * 0.5);
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        });
      });
      ctx.fillStyle = fg;
      ctx.font = '700 84px "Chakra Petch", sans-serif';
      ctx.fillText('ΛV', cx, cy);
      return;
    }

    if (toolIndex === 7) {
      // Tool 8: Barcode Bus (Optical telemetry barcode modulation deck)
      const bars = 46 + Math.round(p.dimmerA * 38);
      const padX = 96;
      const bw = (w - padX * 2) / bars;
      const topY = 128;
      const barH = h - 256;
      const stepT = Math.floor(t * (3 + p.dimmerB * 10)) + p.actionCount;
      for (let i = 0; i < bars; i++) {
        const s = Math.abs(Math.sin(i * 11.7 + stepT * 0.65 + p.variantIndex));
        if (s < 0.28) continue;
        ctx.fillStyle = s > 0.84 ? accent : fg;
        ctx.globalAlpha = 0.45 + s * 0.55;
        ctx.fillRect(padX + i * bw, topY, Math.max(2, bw * (0.35 + s * 0.55)), barH);
      }
      // Laser scan beam
      const laserY = topY + ((Math.sin(t * 2.6) * 0.5 + 0.5) * barH);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(padX - 24, laserY);
      ctx.lineTo(w - padX + 24, laserY);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    // Tool 1: Kinetic Glyph (Layered brutalist wave typography)
    const words = ['ΛV PRIME', 'SIGNAL', 'TWIN 2D'];
    const word = customText ? customText.toUpperCase() : (words[p.variantIndex] ?? words[0]);
    const fontSize = Math.round(118 + p.dimmerA * 124);
    const layers = 7;
    ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = layers - 1; i >= 0; i--) {
      const waveX = Math.sin(t * 2.8 - i * 0.45) * (12 + p.dimmerB * 65 + impulse * 35);
      const waveY = Math.cos(t * 2.1 - i * 0.35) * (8 + p.dimmerB * 36);
      ctx.globalAlpha = i === 0 ? 1 : 0.14 + (1 - i / layers) * 0.42;
      ctx.fillStyle = i === 0 ? fg : i % 2 === 1 ? accent : '#94a3b8';
      ctx.fillText(word, w * 0.5 + waveX, h * 0.5 + waveY, w - 120);
    }
    ctx.globalAlpha = 1;
  }
}
