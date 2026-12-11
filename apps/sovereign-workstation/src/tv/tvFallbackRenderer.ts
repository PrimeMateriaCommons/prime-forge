import type { HardwareControlId } from './tvGeometry';
import type { ControlRect, ScreenRect } from './tvScene';
import {
  computeDetentKnobAngle,
  computeMainStudioKnobAngle,
  getActiveModePalette,
  getActiveTool,
  getActiveToolCount,
  getActiveToolIndex,
  getActiveToolParams,
  getBezelColorProfile,
  getMainDialPosition,
  isRightKnobLocked,
  isToolButtonActive,
  type TvState,
} from './tvState';

export interface FallbackLayout {
  mainScreen: ScreenRect;
  miniScreen: ScreenRect;
  controls: ControlRect[];
  controlBayX: number;
  controlBayW: number;
  width: number;
  height: number;
}

function fillAndStrokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fillStyle?: string | CanvasGradient,
  strokeStyle?: string,
  lineWidth = 1,
): void {
  const r = Math.max(0, Math.min(radius, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/**
 * Computes exact pixel coordinates for the full-viewport ΛV-PRIME television layout
 * when running in Canvas2D fallback mode (e.g. if WebGL is blocked by the browser).
 */
export function computeFallbackLayout(width: number, height: number): FallbackLayout {
  const w = Math.max(320, width);
  const h = Math.max(240, height);
  const pad = Math.round(Math.min(w, h) * 0.012);
  const screenPad = Math.round(Math.min(w, h) * 0.023);
  const gap = Math.round(pad * 1.15);
  const minBayW = w < 780 ? Math.max(132, Math.round(w * 0.28)) : 220;
  const bayW = Math.round(Math.max(minBayW, Math.min(370, w * 0.25)));
  const bayX = w - bayW;

  const mainScreen: ScreenRect = {
    left: screenPad,
    top: screenPad,
    width: Math.max(120, bayX - screenPad - gap),
    height: Math.max(120, h - screenPad * 2),
  };

  const mainRight = mainScreen.left + mainScreen.width;
  const miniSpan = Math.max(180, w - mainRight);
  const miniW = Math.max(152, miniSpan - screenPad * 2);
  const miniH = Math.round(Math.min(h * 0.285, miniW * 0.72));
  const miniSidePad = Math.round((miniSpan - miniW) * 0.5);
  const miniScreen: ScreenRect = {
    left: mainRight + miniSidePad,
    top: miniSidePad,
    width: miniW,
    height: miniH,
  };

  const remTop = miniScreen.top + miniScreen.height + Math.round(h * 0.025);
  const remH = Math.max(220, h - remTop - screenPad);

  // Row 1: Two rotary dials (Channel & Tool)
  const knobSize = Math.round(Math.min(miniW * 0.36, remH * 0.24));
  const knobRowY = remTop + Math.round(remH * 0.04);
  const leftKnobX = bayX + Math.round(bayW * 0.27 - knobSize * 0.5);
  const rightKnobX = bayX + Math.round(bayW * 0.73 - knobSize * 0.5);

  // Row 2: Spaced Dimmer A & B + Center Switches
  const midRowY = knobRowY + knobSize + Math.round(remH * 0.075);
  const dimmerH = Math.round(remH * 0.28);
  const dimmerW = Math.max(40, Math.round(miniW * 0.16));
  const dimAX = bayX + Math.round(bayW * 0.16 - dimmerW * 0.5);
  const dimBX = bayX + Math.round(bayW * 0.84 - dimmerW * 0.5);

  // Row 3 & 4: Bottom 2x3 mechanical I/O switches
  const swTop = midRowY + dimmerH + Math.round(remH * 0.085);
  const swCols = 3;
  const swRows = 2;
  const swGridW = Math.max(150, bayW - pad * 2);
  const swGapX = Math.round(swGridW * 0.055);
  const swGapY = Math.round(remH * 0.045);
  const swW = Math.round((swGridW - swGapX * (swCols - 1)) / swCols);
  const swH = Math.round(Math.min(62, (h - screenPad - swTop - swGapY) / swRows));

  // Vault button (btn-signatures) is uniform in size, column X, and vertical pitch directly above btn-1.
  // Push-to-Talk (btn-global) stands centered vertically between the knobs and the Vault button.
  const centerBtnW = swW;
  const centerBtnH = swH;
  const centerBtnX = bayX + pad + (swW + swGapX);
  const btnAgentY = swTop - (swH + swGapY);
  const knobBottomY = knobRowY + knobSize;
  const btnGlobalY = Math.round((knobBottomY + btnAgentY) * 0.5 - centerBtnH * 0.5);

  const controls: ControlRect[] = [
    { id: 'knob-studio', left: leftKnobX, top: knobRowY, width: knobSize, height: knobSize },
    { id: 'knob-tool', left: rightKnobX, top: knobRowY, width: knobSize, height: knobSize },
    { id: 'dimmer-a', left: dimAX, top: midRowY, width: dimmerW, height: dimmerH },
    { id: 'dimmer-b', left: dimBX, top: midRowY, width: dimmerW, height: dimmerH },
    { id: 'btn-global', left: centerBtnX, top: btnGlobalY, width: centerBtnW, height: centerBtnH },
    { id: 'btn-signatures', left: centerBtnX, top: btnAgentY, width: centerBtnW, height: centerBtnH },
  ];

  const bottomIds: HardwareControlId[] = [
    'btn-0',
    'btn-1',
    'btn-2',
    'btn-3',
    'btn-4',
    'btn-5',
  ];
  bottomIds.forEach((id, idx) => {
    const col = idx % swCols;
    const row = Math.floor(idx / swCols);
    controls.push({
      id,
      left: bayX + pad + col * (swW + swGapX),
      top: swTop + row * (swH + swGapY),
      width: swW,
      height: swH,
    });
  });

  return {
    mainScreen,
    miniScreen,
    controls,
    controlBayX: bayX,
    controlBayW: bayW,
    width: w,
    height: h,
  };
}

/**
 * Zero-crash Canvas2D hardware chassis renderer used automatically whenever WebGL
 * is unavailable or temporarily blocked by the browser. Draws the full ΛV-PRIME
 * chassis (tinted by the left dimmer in default view), live Main CRT, live Mini CRT,
 * rotary dials, dimmers, and backlit tactile switches with slightly rounded corners.
 */
export function renderFallbackTvFrame(
  ctx: CanvasRenderingContext2D,
  layout: FallbackLayout,
  mainCanvas: HTMLCanvasElement,
  miniCanvas: HTMLCanvasElement,
  state: TvState,
  buttonPressDepths: Record<string, number>,
): void {
  const { width, height, mainScreen, miniScreen, controls } = layout;
  const palette = getActiveModePalette(state);
  const bezelProfile = getBezelColorProfile(state);
  const params = getActiveToolParams(state);
  const dialPos = getMainDialPosition(state);
  const toolIndex = getActiveToolIndex(state);
  const isAgent = state.workstationMode === 'agent-studio';
  const isGlobal = state.workstationMode === 'global-studio';
  const isLow = state.workstationMode === 'low-sensory';

  ctx.save();

  // Fixed dark-slate outer chassis bezel surface with color-changing bezel edges
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#223047');
  bg.addColorStop(0.5, '#162030');
  bg.addColorStop(1, '#0d1522');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top bevel sheen
  const sheen = ctx.createLinearGradient(0, 0, 0, height);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
  sheen.addColorStop(0.18, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.88, 'rgba(0, 0, 0, 0)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  // Machined bezel edges matching rotary knob rim highlight (recessed collar + brushed metallic chamfer)
  const strokeMetallicRim = (
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    widthPx: number,
  ) => {
    fillAndStrokeRoundedRect(ctx, x - 2, y - 2, w + 4, h + 4, radius + 2, undefined, '#060a11', widthPx + 3);
    const rimGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    rimGrad.addColorStop(0, bezelProfile.lightHex);
    rimGrad.addColorStop(0.5, bezelProfile.baseHex);
    rimGrad.addColorStop(1, bezelProfile.darkHex);
    ctx.strokeStyle = rimGrad;
    fillAndStrokeRoundedRect(ctx, x, y, w, h, radius, undefined, undefined, widthPx);
    ctx.lineWidth = widthPx;
    ctx.stroke();
  };

  strokeMetallicRim(3, 3, width - 6, height - 6, 14, 4.5);

  // Main CRT display with slightly rounded corners inside machined metallic bezel edge
  const mainCornerR = 12;
  fillAndStrokeRoundedRect(
    ctx,
    mainScreen.left - 3,
    mainScreen.top - 3,
    mainScreen.width + 6,
    mainScreen.height + 6,
    mainCornerR + 2,
    '#05070c',
  );
  if (state.power) {
    ctx.save();
    fillAndStrokeRoundedRect(
      ctx,
      mainScreen.left,
      mainScreen.top,
      mainScreen.width,
      mainScreen.height,
      mainCornerR,
    );
    ctx.clip();
    ctx.drawImage(mainCanvas, mainScreen.left, mainScreen.top, mainScreen.width, mainScreen.height);
    ctx.restore();
  }
  strokeMetallicRim(mainScreen.left - 1, mainScreen.top - 1, mainScreen.width + 2, mainScreen.height + 2, mainCornerR, 3.5);

  // Top-right Mini CRT display centered between Main CRT and outer edge with matching machined rim
  const miniCornerR = 10;
  fillAndStrokeRoundedRect(
    ctx,
    miniScreen.left - 3,
    miniScreen.top - 3,
    miniScreen.width + 6,
    miniScreen.height + 6,
    miniCornerR + 2,
    '#000000',
  );
  if (state.power) {
    ctx.save();
    fillAndStrokeRoundedRect(
      ctx,
      miniScreen.left,
      miniScreen.top,
      miniScreen.width,
      miniScreen.height,
      miniCornerR,
    );
    ctx.clip();
    ctx.drawImage(miniCanvas, miniScreen.left, miniScreen.top, miniScreen.width, miniScreen.height);
    ctx.restore();
  }
  strokeMetallicRim(miniScreen.left - 1, miniScreen.top - 1, miniScreen.width + 2, miniScreen.height + 2, miniCornerR, 3);

  const dimAVal = isLow
    ? state.lowSensorySpeed
    : isAgent
      ? state.agentDimmerA
      : params.dimmerA;
  const dimBVal = isLow
    ? state.lowSensoryGlow
    : isAgent
      ? state.agentDimmerB
      : params.dimmerB;

  const studioAngle = computeMainStudioKnobAngle(
    state.demoMode ? 0 : dialPos,
    state.demoMode,
  );
  const toolCount = getActiveToolCount(state);
  const toolAngle = computeDetentKnobAngle(toolIndex, toolCount);

  const drawKnob = (
    r: ControlRect,
    angleRad: number,
    ticks: number,
    hasBottomDemo: boolean,
    knobLocked = false,
  ) => {
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const rad = Math.min(r.width, r.height) * 0.44;

    // Detent tick marks around outer collar
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < ticks; i++) {
      const a = computeDetentKnobAngle(i, ticks);
      const canvasA = -a - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(canvasA) * (rad + 7), cy + Math.sin(canvasA) * (rad + 7));
      ctx.lineTo(cx + Math.cos(canvasA) * (rad + 13), cy + Math.sin(canvasA) * (rad + 13));
      ctx.stroke();
    }
    if (hasBottomDemo) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + rad + 8);
      ctx.lineTo(cx, cy + rad + 15);
      ctx.stroke();
    }

    // Metallic rim & dark anodized knob cap
    const rimGrad = ctx.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
    rimGrad.addColorStop(0, '#94a3b8');
    rimGrad.addColorStop(0.5, '#334155');
    rimGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad + 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(cx, cy, rad - 1, 0, Math.PI * 2);
    ctx.fill();

    // Pointer notch
    const pointerA = -angleRad - Math.PI / 2;
    ctx.strokeStyle = state.power
      ? knobLocked
        ? '#475569'
        : palette.primaryHex
      : '#475569';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(pointerA) * (rad * 0.22), cy + Math.sin(pointerA) * (rad * 0.22));
    ctx.lineTo(cx + Math.cos(pointerA) * (rad * 0.78), cy + Math.sin(pointerA) * (rad * 0.78));
    ctx.stroke();
  };

  const drawDimmer = (r: ControlRect, value01: number) => {
    const cx = r.left + r.width * 0.5;
    const trackW = 10;
    const trackTop = r.top + 8;
    const trackH = Math.max(40, r.height - 16);

    fillAndStrokeRoundedRect(ctx, cx - trackW * 0.5, trackTop, trackW, trackH, 4, '#090d16');

    // Active illuminated fill
    const fillH = Math.max(4, trackH * value01);
    ctx.fillStyle = state.power ? palette.primaryHex : '#334155';
    ctx.fillRect(cx - 2, trackTop + trackH - fillH, 4, fillH);

    // Slightly rounded metallic fader cap
    const capW = Math.min(34, r.width * 0.85);
    const capH = 16;
    const capY = trackTop + trackH * (1 - value01) - capH * 0.5;
    const capGrad = ctx.createLinearGradient(0, capY, 0, capY + capH);
    capGrad.addColorStop(0, '#cbd5e1');
    capGrad.addColorStop(0.5, '#64748b');
    capGrad.addColorStop(1, '#334155');
    fillAndStrokeRoundedRect(ctx, cx - capW * 0.5, capY, capW, capH, 4, capGrad);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - capW * 0.35, capY + capH * 0.5 - 1, capW * 0.7, 2);
  };

  const drawSwitch = (r: ControlRect, ledColor: string | null) => {
    const press = buttonPressDepths[r.id] ?? 0;
    const inset = press * 2.5;
    const x = r.left + inset;
    const y = r.top + inset;
    const w = r.width - inset * 2;
    const h = r.height - inset * 2;
    const btnCornerR = 7;

    // Slightly rounded recessed housing
    fillAndStrokeRoundedRect(
      ctx,
      r.left - 2,
      r.top - 2,
      r.width + 4,
      r.height + 4,
      btnCornerR + 2,
      '#0b101b',
    );

    // Slightly rounded brushed slate keycap
    const capGrad = ctx.createLinearGradient(x, y, x, y + h);
    capGrad.addColorStop(0, '#3b475c');
    capGrad.addColorStop(1, '#232c3d');
    fillAndStrokeRoundedRect(
      ctx,
      x,
      y,
      w,
      h,
      btnCornerR,
      capGrad,
      'rgba(148, 163, 184, 0.26)',
      1,
    );

    // Sleek top LED indicator slit leaving clean center space for the etched button symbol
    const ledW = Math.round(w * 0.32);
    const ledH = 3;
    ctx.fillStyle = state.power && ledColor ? ledColor : '#334155';
    ctx.fillRect(x + (w - ledW) * 0.5, y + Math.max(5, Math.round(h * 0.16)), ledW, ledH);
  };

  const activeTool = getActiveTool(state);
  const ledForButton = (id: HardwareControlId): string | null => {
    if (id === 'btn-global') {
      return isGlobal ||
        (isAgent &&
          (state.voiceListening ||
            state.vaultChatStatus === 'transcribing' ||
            state.vaultChatStatus === 'thinking' ||
            state.vaultChatStatus === 'speaking'))
        ? palette.primaryHex
        : null;
    }
    if (id === 'btn-signatures') {
      if (state.settingsOpen) return '#f8fafc';
      if (!state.authUser) return '#f59e0b';
      return '#10b981';
    }

    if (isGlobal) {
      switch (id) {
        case 'btn-0':
          return isToolButtonActive(params, 0, state.audioEnabled, activeTool)
            ? palette.primaryHex
            : null;
        case 'btn-1':
          return isToolButtonActive(params, 1, state.audioEnabled, activeTool)
            ? palette.primaryHex
            : null;
        case 'btn-2':
          return isToolButtonActive(params, 2, state.audioEnabled, activeTool)
            ? palette.primaryHex
            : null;
        case 'btn-3':
          return (buttonPressDepths['btn-3'] ?? 0) > 0.05 ? '#f8fafc' : '#f59e0b';
        case 'btn-4':
          return isToolButtonActive(params, 4, state.audioEnabled, activeTool)
            ? palette.secondaryHex
            : null;
        case 'btn-5':
          return isToolButtonActive(params, 5, state.audioEnabled, activeTool)
            ? '#10b981'
            : null;
        default:
          return null;
      }
    }

    if (isAgent) {
      switch (id) {
        case 'btn-0':
          return (buttonPressDepths['btn-0'] ?? 0) > 0.05
            ? palette.primaryHex
            : state.vaultStepIndex > 0
              ? palette.secondaryHex
              : null;
        case 'btn-1':
          return (buttonPressDepths['btn-1'] ?? 0) > 0.05
            ? palette.primaryHex
            : state.vaultStepIndex < 3
              ? palette.secondaryHex
              : null;
        case 'btn-2':
          return state.uploadedFileName ? palette.secondaryHex : null;
        case 'btn-3':
          return !state.vaultAudioMuted ? palette.secondaryHex : null;
        case 'btn-4':
          return state.talkBackEnabled ? palette.secondaryHex : null;
        case 'btn-5':
          return state.settingsOpen ? palette.primaryHex : null;
        default:
          return null;
      }
    }

    switch (id) {
      case 'btn-0':
        return state.transportState === 'rewind' ? '#f59e0b' : null;
      case 'btn-1':
        return state.transportState === 'play' ? '#10b981' : null;
      case 'btn-2':
        return state.transportState === 'forward' ? '#f59e0b' : null;
      case 'btn-3':
        return state.audioEnabled ? palette.secondaryHex : null;
      case 'btn-4':
        return state.transportState === 'pause' ? '#f43f5e' : null;
      case 'btn-5':
        return (buttonPressDepths['btn-5'] ?? 0) > 0.1 ? '#38bdf8' : null;
      default:
        return null;
    }
  };

  for (const r of controls) {
    if (r.id === 'knob-studio') {
      drawKnob(r, studioAngle, 6, true);
    } else if (r.id === 'knob-tool') {
      drawKnob(r, toolAngle, toolCount, false, isRightKnobLocked(state));
    } else if (r.id === 'dimmer-a') {
      drawDimmer(r, dimAVal);
    } else if (r.id === 'dimmer-b') {
      drawDimmer(r, dimBVal);
    } else {
      drawSwitch(r, ledForButton(r.id));
    }
  }

  ctx.restore();
}
