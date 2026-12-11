import React, { useRef } from 'react';
import {
  Bookmark,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Download,
  FastForward,
  Fingerprint,
  Gauge,
  Globe,
  Lock,
  LockOpen,
  Mic,
  Pause,
  Play,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getActiveDeviceCmsConfig } from '../signatures/cmsSovereignStore';
import { getBrowserRightKnobTool } from '../tv/browserStore';
import { getBroadcastChannelDeck } from '../tv/introVideoData';
import type { HardwareControlId } from '../tv/tvGeometry';
import type { ControlRect } from '../tv/tvScene';
import {
  MAIN_DIAL_DEMO_POS,
  clamp01,
  formatDimmerValue,
  getActiveAgentStudio,
  getActiveAgentTool,
  getActiveModePalette,
  getActiveStudio,
  getActiveTool,
  getActiveToolCount,
  getActiveToolIndex,
  getActiveToolParams,
  getDefaultBroadcastChannel,
  getDefaultPageScroll,
  getDefaultZoomScale,
  getMainDialPosition,
  getVaultButtonCapabilities,
  isAgentStudioLocked,
  isKnobsLocked,
  isRightKnobLocked,
  isToolButtonActive,
  type TvState,
  type VaultButtonIconKey,
} from '../tv/tvState';

const CIPHER_SUITE_NAMES = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA3-256', 'BLAKE2s-256'] as const;

interface HardwareOverlayProps {
  rects: ControlRect[];
  state: TvState;
  introActive: boolean;
  introPlaying: boolean;
  agentActiveFieldLabel?: string;
  agentDimmerALabel?: string;
  agentDimmerBLabel?: string;
  cameraActive?: boolean;
  simRunning?: boolean;
  registrarTrustDegraded?: boolean;
  registrarPendingRevocation?: boolean;
  onStepMainDial: (delta: 1 | -1) => void;
  onSetMainDialPosition: (position: number) => void;
  onNextTool: () => void;
  onPrevTool: () => void;
  onSetTool: (index: number) => void;
  onSetDimmerA: (value: number) => void;
  onSetDimmerB: (value: number) => void;
  onToggleGlobalStudio: () => void;
  onToggleAgentStudio: () => void;
  onPushToTalk?: () => void;
  onToggleVaultAudioMute?: () => void;
  onExecuteVaultStep?: () => void;
  onStepCryptInputFocus?: (delta: 1 | -1) => void;
  onRollCryptEntropy?: () => void;
  onToggleCryptRevealSeed?: () => void;
  onToggleSettingsInputs?: () => void;
  onRewind: () => void;
  onPlay: () => void;
  onForward: () => void;
  onToggleAudio: () => void;
  onPause: () => void;
  onReplay: () => void;
  onPressStudioButton: (buttonIndex: number) => void;
  onButtonPressVisual: (id: HardwareControlId) => void;
}

function renderVaultCapIcon(
  icon: VaultButtonIconKey,
  cls: string,
  talkBackEnabled: boolean,
  simRunning: boolean,
): React.ReactNode {
  switch (icon) {
    case 'upload':
      return <Upload className={cls} strokeWidth={1.9} />;
    case 'camera':
      return <Camera className={cls} strokeWidth={1.9} />;
    case 'audio':
      return talkBackEnabled ? (
        <Volume2 className={cls} strokeWidth={1.9} />
      ) : (
        <VolumeX className={cls} strokeWidth={1.85} />
      );
    case 'mute':
      return <VolumeX className={cls} strokeWidth={1.9} />;
    case 'power':
      return <Power className={cls} strokeWidth={2.05} />;
    case 'fast-forward':
      return <FastForward className={cls} strokeWidth={1.95} />;
    case 'seal':
      return <ShieldCheck className={cls} strokeWidth={1.9} />;
    case 'play-pause':
      return simRunning ? (
        <Pause className={cls} strokeWidth={1.9} />
      ) : (
        <Play className={cls} strokeWidth={1.9} />
      );
    case 'refresh':
      return <RefreshCw className={cls} strokeWidth={1.9} />;
    case 'copy':
      return <Copy className={cls} strokeWidth={1.9} />;
    case 'download':
      return <Download className={cls} strokeWidth={1.9} />;
    case 'verify':
      return <CheckCircle2 className={cls} strokeWidth={1.9} />;
    case 'plus':
      return <Plus className={cls} strokeWidth={2} />;
    case 'zap':
      return <Zap className={cls} strokeWidth={1.9} />;
    case 'settings':
      return <Settings className={cls} strokeWidth={1.9} />;
    case 'prev':
      return <ChevronLeft className={cls} strokeWidth={2.1} />;
    case 'next':
      return <ChevronRight className={cls} strokeWidth={2.1} />;
    default:
      return <Sparkles className={cls} strokeWidth={1.9} />;
  }
}

function renderVariantBarsIcon(bars: 1 | 2 | 3, cls: string): React.ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cls}
    >
      {bars === 1 && <line x1="12" y1="5" x2="12" y2="19" />}
      {bars === 2 && (
        <>
          <line x1="9" y1="5" x2="9" y2="19" />
          <line x1="15" y1="5" x2="15" y2="19" />
        </>
      )}
      {bars === 3 && (
        <>
          <line x1="6" y1="5" x2="6" y2="19" />
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="18" y1="5" x2="18" y2="19" />
        </>
      )}
    </svg>
  );
}

/**
 * Projects accessible native HTML controls and laser-etched universal symbols
 * over all 12 right-side hardware elements. Zero tooltips — every control
 * communicates strictly through universal symbols, and when a studio is selected
 * the dimmers and lower 6 buttons dynamically adapt per studio per tool.
 */
export function HardwareOverlay({
  rects,
  state,
  introActive,
  introPlaying,
  agentActiveFieldLabel,
  agentDimmerALabel,
  agentDimmerBLabel,
  cameraActive = false,
  simRunning = true,
  registrarTrustDegraded = false,
  registrarPendingRevocation = false,
  onStepMainDial,
  onSetMainDialPosition,
  onNextTool,
  onPrevTool,
  onSetTool,
  onSetDimmerA,
  onSetDimmerB,
  onToggleGlobalStudio,
  onToggleAgentStudio,
  onPushToTalk,
  onToggleVaultAudioMute,
  onExecuteVaultStep,
  onStepCryptInputFocus,
  onRollCryptEntropy,
  onToggleCryptRevealSeed,
  onToggleSettingsInputs,
  onRewind,
  onPlay,
  onForward,
  onToggleAudio,
  onPause,
  onReplay,
  onPressStudioButton,
  onButtonPressVisual,
}: HardwareOverlayProps) {
  const dragOriginRef = useRef<{
    id: 'knob-studio' | 'knob-tool';
    startY: number;
    startX: number;
    startIdx: number;
    moved: boolean;
  } | null>(null);

  const dimmerDragRef = useRef<{
    id: 'dimmer-a' | 'dimmer-b';
    pointerId: number;
  } | null>(null);

  const baseStudio = getActiveStudio(state);
  const deviceCms = getActiveDeviceCmsConfig();
  const extStudioOv = deviceCms.studioOverrides[state.studioIndex];
  const studio = extStudioOv
    ? {
        ...baseStudio,
        name: extStudioOv.name?.trim() || baseStudio.name,
        tagline: extStudioOv.tagline?.trim() || baseStudio.tagline,
        accentHex: extStudioOv.accentHex?.trim() || baseStudio.accentHex,
      }
    : baseStudio;
  const activeTool = getActiveTool(state);
  const agentStudio = getActiveAgentStudio(state);
  const agentTool = getActiveAgentTool(state);
  const mainDialPos = getMainDialPosition(state);
  const toolIndex = getActiveToolIndex(state);
  const toolCount = getActiveToolCount(state);
  const params = getActiveToolParams(state);
  const palette = getActiveModePalette(state);
  const defaultChannelIdx = getDefaultBroadcastChannel(state);
  const defaultBroadcastDeck = getBroadcastChannelDeck(defaultChannelIdx);
  const isBrowserMode = state.workstationMode === 'low-sensory' && defaultChannelIdx === 2;
  const activeBrowserTool = getBrowserRightKnobTool(state.browserToolIndex);

  const leftKnobLocked = isKnobsLocked(state);
  const rightKnobLocked = isRightKnobLocked(state);
  const agentLocked = isAgentStudioLocked(state);
  const isCryptSetupActive = state.cryptSetupOpen;

  const handleKnobPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    id: 'knob-studio' | 'knob-tool',
    startIdx: number,
  ) => {
    const locked = id === 'knob-studio' ? leftKnobLocked : rightKnobLocked;
    if (locked) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or unsupported pointer capture event
    }
    dragOriginRef.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      startIdx,
      moved: false,
    };
  };

  const handleKnobPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragOriginRef.current;
    if (!drag) return;
    const locked = drag.id === 'knob-studio' ? leftKnobLocked : rightKnobLocked;
    if (locked) return;
    const delta = (drag.startY - e.clientY + (e.clientX - drag.startX) * 0.6) / 110;
    if (Math.abs(delta) > 0.08) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    if (drag.id === 'knob-studio') {
      const maxPos = isCryptSetupActive ? 1 : MAIN_DIAL_DEMO_POS;
      const scale = isCryptSetupActive ? 2 : 3.5;
      const next = Math.max(
        0,
        Math.min(maxPos, drag.startIdx + Math.round(delta * scale)),
      );
      if (next !== mainDialPos) {
        onSetMainDialPosition(next);
      }
    } else {
      const next = Math.max(
        0,
        Math.min(toolCount - 1, drag.startIdx + Math.round(delta * 4)),
      );
      if (next !== toolIndex) {
        onSetTool(next);
      }
    }
  };

  const handleKnobPointerUp = (
    e: React.PointerEvent<HTMLElement>,
    id: 'knob-studio' | 'knob-tool',
  ) => {
    const drag = dragOriginRef.current;
    dragOriginRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release failure on synthetic events
    }
    const locked = id === 'knob-studio' ? leftKnobLocked : rightKnobLocked;
    if (locked) return;
    if (drag && !drag.moved) {
      if (id === 'knob-studio') onStepMainDial(1);
      else onNextTool();
    }
  };

  const handleDimmerPointer = (
    e: React.PointerEvent<HTMLDivElement>,
    rect: ControlRect,
    setter: (v: number) => void,
  ) => {
    const bounds = e.currentTarget.getBoundingClientRect();
    const top = bounds.height > 4 ? bounds.top : rect.top;
    const height = bounds.height > 4 ? bounds.height : Math.max(rect.height, 1);
    const relY = (e.clientY - top) / Math.max(height, 1);
    setter(clamp01(1 - relY));
  };

  const dimmerAVal =
    state.workstationMode === 'low-sensory'
      ? state.lowSensorySpeed
      : state.workstationMode === 'agent-studio'
        ? state.agentDimmerA
        : params.dimmerA;
  const dimmerBVal =
    state.workstationMode === 'low-sensory'
      ? state.lowSensoryGlow
      : state.workstationMode === 'agent-studio'
        ? state.agentDimmerB
        : params.dimmerB;

  const isAgentMode = state.workstationMode === 'agent-studio';
  const isGlobalStudioActive = !isCryptSetupActive && !introActive && state.workstationMode === 'global-studio';
  const isAgentStudioActive = !isCryptSetupActive && !introActive && state.workstationMode === 'agent-studio';
  const playActive = introActive ? introPlaying : state.transportState === 'play';
  const pauseActive = introActive ? !introPlaying : state.transportState === 'pause';

  const pageScrollPct = Math.round(getDefaultPageScroll(state) * 100);
  const zoomInPct = Math.round(getDefaultZoomScale(state) * 100);

  const dimmerALabel = isGlobalStudioActive
    ? `${studio.name} ${activeTool.name} — ${activeTool.dimmerA.label} (${formatDimmerValue(activeTool.dimmerA, dimmerAVal)})`
    : isAgentStudioActive
      ? `${agentStudio.name} ${agentTool.name} — ${agentDimmerALabel || agentTool.dimmerALabel}`
      : `Page Scroll (${pageScrollPct}%)`;

  const dimmerBLabel = isGlobalStudioActive
    ? `${studio.name} ${activeTool.name} — ${activeTool.dimmerB.label} (${formatDimmerValue(activeTool.dimmerB, dimmerBVal)})`
    : isAgentStudioActive
      ? `${agentStudio.name} ${agentTool.name} — ${agentDimmerBLabel || agentTool.dimmerBLabel}`
      : `Zoom In (${zoomInPct}%)`;

  const vaultCaps = getVaultButtonCapabilities(agentTool.id);
  const btn5AlertBlink =
    isAgentStudioActive &&
    ((agentTool.id === 'reg-routing' && registrarTrustDegraded) ||
      (agentTool.id === 'reg-tombstones' && registrarPendingRevocation));

  type ButtonHandlerSpec = {
    label: string;
    active: boolean;
    locked?: boolean;
    blinkAlert?: boolean;
    accentHex: string;
    action: () => void;
    renderIcon: (cls: string) => React.ReactNode;
  };

  const lowerButtonHandlers: Record<string, ButtonHandlerSpec> = isCryptSetupActive
    ? {
        'btn-0': {
          label: 'Crypt Setup: Previous Input Box Entry',
          active: state.settingsOpen,
          accentHex: '#06b6d4',
          action: () => onStepCryptInputFocus?.(-1),
          renderIcon: (cls) => <ChevronLeft className={cls} strokeWidth={2.1} />,
        },
        'btn-1': {
          label: 'Play: Enter VΛULT (Complete Crypt Setup)',
          active: true,
          accentHex: '#10b981',
          action: onPlay,
          renderIcon: (cls) => <Play className={cls} strokeWidth={1.9} />,
        },
        'btn-2': {
          label: 'Crypt Setup: Next Input Box Entry',
          active: state.settingsOpen,
          accentHex: '#06b6d4',
          action: () => onStepCryptInputFocus?.(1),
          renderIcon: (cls) => <ChevronRight className={cls} strokeWidth={2.1} />,
        },
        'btn-3': {
          label: 'Crypt Setup: Roll 160-Bit CSPRNG Seed',
          active: false,
          accentHex: '#f59e0b',
          action: () => onRollCryptEntropy?.(),
          renderIcon: (cls) => <RefreshCw className={cls} strokeWidth={1.9} />,
        },
        'btn-4': {
          label: 'Crypt Setup: Reveal / Mask Seed',
          active: state.agentSecretRevealed,
          accentHex: '#38bdf8',
          action: () => onToggleCryptRevealSeed?.(),
          renderIcon: (cls) => <ShieldCheck className={cls} strokeWidth={1.9} />,
        },
        'btn-5': {
          label: 'Settings: Control Input Box Entries',
          active: state.settingsOpen,
          accentHex: '#06b6d4',
          action: () => (onToggleSettingsInputs ? onToggleSettingsInputs() : onPressStudioButton(5)),
          renderIcon: (cls) => <Settings className={cls} strokeWidth={1.9} />,
        },
      }
    : isGlobalStudioActive
      ? {
          'btn-0': {
            label: `${studio.name} ${activeTool.name}: ${activeTool.buttons[0].label}`,
            active: isToolButtonActive(params, 0, state.audioEnabled, activeTool),
            accentHex: studio.accentHex,
            action: () => onPressStudioButton(0),
            renderIcon: (cls) => renderVariantBarsIcon(1, cls),
          },
          'btn-1': {
            label: `${studio.name} ${activeTool.name}: ${activeTool.buttons[1].label}`,
            active: isToolButtonActive(params, 1, state.audioEnabled, activeTool),
            accentHex: studio.accentHex,
            action: () => onPressStudioButton(1),
            renderIcon: (cls) => renderVariantBarsIcon(2, cls),
          },
          'btn-2': {
            label: `${studio.name} ${activeTool.name}: ${activeTool.buttons[2].label}`,
            active: isToolButtonActive(params, 2, state.audioEnabled, activeTool),
            accentHex: studio.accentHex,
            action: () => onPressStudioButton(2),
            renderIcon: (cls) => renderVariantBarsIcon(3, cls),
          },
          'btn-3': {
            label: `${studio.name} ${activeTool.name}: ${activeTool.buttons[3].label}`,
            active: false,
            accentHex: '#f59e0b',
            action: () => onPressStudioButton(3),
            renderIcon: (cls) => <Sparkles className={cls} strokeWidth={1.9} />,
          },
          'btn-4': {
            label: `${studio.name} ${activeTool.name}: ${activeTool.buttons[4].label}`,
            active: isToolButtonActive(params, 4, state.audioEnabled, activeTool),
            accentHex: studio.secondaryHex,
            action: () => onPressStudioButton(4),
            renderIcon: (cls) =>
              activeTool.buttons[4].controlsAudio ? (
                state.audioEnabled ? (
                  <Volume2 className={cls} strokeWidth={1.9} />
                ) : (
                  <VolumeX className={cls} strokeWidth={1.85} />
                )
              ) : (
                <Pause className={cls} strokeWidth={1.9} />
              ),
          },
          'btn-5': {
            label: `${studio.name} ${activeTool.name}: ${activeTool.buttons[5].label}`,
            active: isToolButtonActive(params, 5, state.audioEnabled, activeTool),
            accentHex: '#10b981',
            action: () => onPressStudioButton(5),
            renderIcon: (cls) => <RefreshCw className={cls} strokeWidth={1.9} />,
          },
        }
      : isAgentStudioActive
        ? {
            'btn-0': {
              label: `${agentStudio.name} ${agentTool.name}: Shift+Tab / Backward Focus (${agentActiveFieldLabel || agentTool.dimmerALabel})`,
              active: state.vaultStepIndex > 0,
              accentHex: '#06b6d4',
              action: () => onPressStudioButton(0),
              renderIcon: (cls) => <ChevronLeft className={cls} strokeWidth={2.1} />,
            },
            'btn-1': {
              label: `${agentStudio.name} ${agentTool.name}: Tab / Forward Focus`,
              active: state.vaultStepIndex < 3,
              accentHex: '#06b6d4',
              action: () => onPressStudioButton(1),
              renderIcon: (cls) => <ChevronRight className={cls} strokeWidth={2.1} />,
            },
            'btn-2': {
              label: `${agentStudio.name} ${agentTool.name}: ${vaultCaps.cap2.label}`,
              active:
                (vaultCaps.cap2.icon === 'upload' && Boolean(state.uploadedFileName)) ||
                (vaultCaps.cap2.icon === 'play-pause' && simRunning),
              accentHex: vaultCaps.cap2.accentHex,
              action: () => onPressStudioButton(2),
              renderIcon: (cls) =>
                renderVaultCapIcon(vaultCaps.cap2.icon, cls, state.talkBackEnabled, simRunning),
            },
            'btn-3': {
              label: state.vaultAudioMuted
                ? 'VΛULT Gemini Audio Muted (Click to Unmute)'
                : 'Mute VΛULT Gemini Audio',
              active: !state.vaultAudioMuted,
              accentHex: '#38bdf8',
              action: () =>
                onToggleVaultAudioMute ? onToggleVaultAudioMute() : onPressStudioButton(3),
              renderIcon: (cls) =>
                !state.vaultAudioMuted ? (
                  <Volume2 className={cls} strokeWidth={1.9} />
                ) : (
                  <VolumeX className={cls} strokeWidth={1.85} />
                ),
            },
            'btn-4': {
              label: `${agentStudio.name} ${agentTool.name}: ${vaultCaps.cap4.label}`,
              active: vaultCaps.cap4.icon === 'audio' ? state.talkBackEnabled : false,
              accentHex: vaultCaps.cap4.accentHex,
              action: () => onPressStudioButton(4),
              renderIcon: (cls) =>
                renderVaultCapIcon(vaultCaps.cap4.icon, cls, state.talkBackEnabled, simRunning),
            },
            'btn-5': {
              label: `${agentStudio.name} ${agentTool.name}: ${vaultCaps.settingsLabel}`,
              active: state.settingsOpen || btn5AlertBlink,
              blinkAlert: btn5AlertBlink,
              accentHex: btn5AlertBlink ? '#ef4444' : '#06b6d4',
              action: () => onPressStudioButton(5),
              renderIcon: (cls) => <Settings className={cls} strokeWidth={1.9} />,
            },
          }
        : isBrowserMode
          ? {
              'btn-0': {
                label: 'Browser Back',
                active: false,
                accentHex: '#38bdf8',
                action: onRewind,
                renderIcon: (cls) => <ChevronLeft className={cls} strokeWidth={2.1} />,
              },
              'btn-1': {
                label: 'Browser Reload',
                active: false,
                accentHex: '#10b981',
                action: onPlay,
                renderIcon: (cls) => <RefreshCw className={cls} strokeWidth={1.9} />,
              },
              'btn-2': {
                label: 'Browser Forward',
                active: false,
                accentHex: '#38bdf8',
                action: onForward,
                renderIcon: (cls) => <ChevronRight className={cls} strokeWidth={2.1} />,
              },
              'btn-3': {
                label: 'Browser Toggle Reader Mode',
                active: false,
                accentHex: '#a78bfa',
                action: onToggleAudio,
                renderIcon: (cls) => <BookOpen className={cls} strokeWidth={1.9} />,
              },
              'btn-4': {
                label: 'Browser Bookmark Page',
                active: false,
                accentHex: '#fbbf24',
                action: onPause,
                renderIcon: (cls) => <Bookmark className={cls} strokeWidth={1.9} />,
              },
              'btn-5': {
                label: 'Browser Focus Address Bar',
                active: false,
                accentHex: '#22d3ee',
                action: onReplay,
                renderIcon: (cls) => <Search className={cls} strokeWidth={1.9} />,
              },
            }
          : {
            'btn-0': {
              label:
                state.workstationMode === 'low-sensory' && defaultChannelIdx === 1
                  ? 'Previous Channel Segment'
                  : 'Previous Segment',
              active: !introActive && state.transportState === 'rewind',
              accentHex: '#f59e0b',
              action: onRewind,
              renderIcon: (cls) => (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={cls}
                >
                  <line x1="3" y1="5" x2="3" y2="19" />
                  <polygon points="13,5 5,12 13,19" />
                  <polygon points="22,5 14,12 22,19" />
                </svg>
              ),
            },
            'btn-1': {
              label: 'Play',
              active: playActive,
              accentHex: '#10b981',
              action: onPlay,
              renderIcon: (cls) => <Play className={cls} strokeWidth={1.9} />,
            },
            'btn-2': {
              label:
                state.workstationMode === 'low-sensory' && defaultChannelIdx === 1
                  ? 'Next Channel Segment'
                  : 'Next Segment',
              active: !introActive && state.transportState === 'forward',
              accentHex: '#f59e0b',
              action: onForward,
              renderIcon: (cls) => (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={cls}
                >
                  <polygon points="2,5 10,12 2,19" />
                  <polygon points="11,5 19,12 11,19" />
                  <line x1="21" y1="5" x2="21" y2="19" />
                </svg>
              ),
            },
            'btn-3': {
              label: state.audioEnabled ? 'Mute Audio' : 'Enable Audio',
              active: state.audioEnabled,
              accentHex: '#38bdf8',
              action: onToggleAudio,
              renderIcon: (cls) =>
                state.audioEnabled ? (
                  <Volume2 className={cls} strokeWidth={1.9} />
                ) : (
                  <VolumeX className={cls} strokeWidth={1.85} />
                ),
            },
            'btn-4': {
              label: 'Pause',
              active: pauseActive,
              accentHex: '#f43f5e',
              action: onPause,
              renderIcon: (cls) => <Pause className={cls} strokeWidth={1.9} />,
            },
            'btn-5':
              state.workstationMode === 'low-sensory' && defaultChannelIdx === 1
                ? {
                    label:
                      'Channel Guide Settings (Create Channels, Link Apps & Import EPUB)',
                    active: state.settingsOpen,
                    accentHex: '#06b6d4',
                    action: () =>
                      onToggleSettingsInputs ? onToggleSettingsInputs() : onReplay(),
                    renderIcon: (cls) => <Settings className={cls} strokeWidth={1.9} />,
                  }
                : {
                    label: 'Replay',
                    active: introActive && introPlaying,
                    accentHex: '#38bdf8',
                    action: onReplay,
                    renderIcon: (cls) => <RotateCcw className={cls} strokeWidth={1.9} />,
                  },
          };

  const buttonHandlers: Record<string, ButtonHandlerSpec> = {
    'btn-global': isAgentStudioActive
      ? {
          label: state.voiceListening
            ? 'Push-to-Talk Gemini Co-Pilot (Listening — Click to Stop)'
            : state.vaultChatStatus === 'thinking' || state.vaultChatStatus === 'transcribing'
              ? 'Push-to-Talk Gemini Co-Pilot (Processing...)'
              : state.vaultChatStatus === 'speaking'
                ? 'Push-to-Talk Gemini Co-Pilot (Speaking — Click to Interrupt)'
                : 'Push-to-Talk Gemini Co-Pilot',
          active:
            state.voiceListening ||
            state.vaultChatStatus === 'transcribing' ||
            state.vaultChatStatus === 'thinking' ||
            state.vaultChatStatus === 'speaking',
          accentHex: state.voiceListening ? '#f43f5e' : '#06b6d4',
          action: onPushToTalk ?? onToggleGlobalStudio,
          renderIcon: (cls) => <Mic className={cls} strokeWidth={1.9} />,
        }
      : {
          label: 'Global Studio',
          active: state.workstationMode === 'global-studio',
          accentHex: studio.accentHex,
          action: onToggleGlobalStudio,
          renderIcon: (cls) => <Globe className={cls} strokeWidth={1.85} />,
        },
    'btn-signatures': isAgentStudioActive
      ? {
          label: 'Unlock / Exit VΛULT (Return to Default Mode)',
          active: true,
          accentHex: '#10b981',
          action: onToggleAgentStudio,
          renderIcon: (cls) => <LockOpen className={cls} strokeWidth={1.9} />,
        }
      : {
          label: agentLocked
            ? 'Cryptographic Vault Setup (Unlock VΛULT)'
            : isAgentMode
              ? 'VΛULT (Cryptographic Vault Setup)'
              : 'VΛULT',
          active: isAgentMode || state.cryptSetupOpen || state.settingsOpen,
          locked: agentLocked,
          accentHex: state.cryptSetupOpen || state.settingsOpen
            ? '#38bdf8'
            : isAgentMode
              ? agentStudio.accentHex
              : agentLocked
                ? '#f59e0b'
                : '#10b981',
          action: onToggleAgentStudio,
          renderIcon: (cls) =>
            agentLocked ? (
              <Lock className={cls} strokeWidth={1.9} />
            ) : (
              <Fingerprint className={cls} strokeWidth={1.85} />
            ),
        },
    ...lowerButtonHandlers,
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30"
      aria-label="ΛV PRIME Audiovisual Workstation Hardware Controls"
    >
      {rects.map((r) => {
        const boxStyle: React.CSSProperties = {
          left: `${r.left}px`,
          top: `${r.top}px`,
          width: `${r.width}px`,
          height: `${r.height}px`,
        };

        switch (r.id) {
          case 'knob-studio': {
            const iconSize = Math.max(13, Math.min(18, Math.round(Math.min(r.width, r.height) * 0.22)));
            return (
              <button
                key={r.id}
                type="button"
                data-testid="hw-knob-studio"
                data-locked={leftKnobLocked ? 'true' : 'false'}
                aria-disabled={leftKnobLocked}
                style={boxStyle}
                aria-label={
                  leftKnobLocked
                    ? 'Studio Selector Knob (Locked)'
                    : isCryptSetupActive
                      ? `Crypt Setup Seed Mode Knob, ${state.cryptSetupMode === 'import' ? '02 Import Seed' : '01 Initialize Seed'}`
                      : state.workstationMode === 'low-sensory'
                        ? `Broadcast Channel Knob, position ${defaultBroadcastDeck.knobLabel} ${defaultBroadcastDeck.shortName}`
                        : isAgentMode
                          ? `Studio Selector Knob, VΛULT ${agentStudio.number} ${agentStudio.name}`
                          : state.demoMode
                            ? `Studio Selector Knob, Demo Mode active on ${studio.number} ${studio.name}`
                            : `Studio Selector Knob, studio ${studio.number} ${studio.name}`
                }
                className={`hw-control pointer-events-auto fixed flex items-center justify-center rounded-full bg-transparent ${
                  leftKnobLocked
                    ? 'cursor-not-allowed'
                    : 'cursor-grab active:cursor-grabbing'
                }`}
                onPointerDown={(e) => handleKnobPointerDown(e, 'knob-studio', mainDialPos)}
                onPointerMove={handleKnobPointerMove}
                onPointerUp={(e) => handleKnobPointerUp(e, 'knob-studio')}
                onWheel={(e) => {
                  e.preventDefault();
                  if (leftKnobLocked) return;
                  if (e.deltaY > 0) onStepMainDial(1);
                  else onStepMainDial(-1);
                }}
                onKeyDown={(e) => {
                  if (leftKnobLocked) return;
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    onStepMainDial(1);
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    onStepMainDial(-1);
                  }
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: `${iconSize + 10}px`,
                    height: `${iconSize + 10}px`,
                    color: leftKnobLocked ? 'rgba(148, 163, 184, 0.72)' : palette.primaryHex,
                    filter: leftKnobLocked
                      ? 'none'
                      : `drop-shadow(0 0 4px ${palette.primaryHex}66)`,
                  }}
                  className="pointer-events-none flex items-center justify-center rounded-full border border-slate-600/35 bg-[#0b1220]/92 p-1.5 shadow-inner"
                >
                  {leftKnobLocked ? (
                    <Lock className="h-full w-full" strokeWidth={2} />
                  ) : (
                    <Compass className="h-full w-full" strokeWidth={1.85} />
                  )}
                </span>
              </button>
            );
          }

          case 'knob-tool': {
            const iconSize = Math.max(13, Math.min(18, Math.round(Math.min(r.width, r.height) * 0.22)));
            const docSlide = defaultBroadcastDeck.slides[toolIndex] ?? defaultBroadcastDeck.slides[0];
            return (
              <button
                key={r.id}
                type="button"
                data-testid="hw-knob-tool"
                data-locked={rightKnobLocked ? 'true' : 'false'}
                aria-disabled={rightKnobLocked}
                style={boxStyle}
                aria-label={
                  rightKnobLocked
                    ? 'Tool Selector Knob (Locked — Active on Document Library & Internet Browser)'
                    : isCryptSetupActive
                      ? `Cipher Suite Selector Knob, ${CIPHER_SUITE_NAMES[toolIndex] ?? 'SHA-256'}`
                      : isBrowserMode
                        ? `Internet Browser Tool Knob, ${activeBrowserTool.shortCode}/08 ${activeBrowserTool.name} — ${activeBrowserTool.summary}`
                        : state.workstationMode === 'low-sensory'
                          ? `EPUB Channel Guide Knob (Clockwise Down / Counter-Clockwise Up), Channel Slot ${toolIndex + 1} ${docSlide?.title ?? ''}`
                          : isAgentMode
                            ? `Tool Selector Knob, ${agentStudio.name} tool ${toolIndex + 1} ${agentTool.name}`
                            : `Tool Selector Knob, ${studio.name} tool ${toolIndex + 1} ${activeTool.name}`
                }
                className={`hw-control pointer-events-auto fixed flex items-center justify-center rounded-full bg-transparent ${
                  rightKnobLocked
                    ? 'cursor-not-allowed'
                    : 'cursor-grab active:cursor-grabbing'
                }`}
                onPointerDown={(e) => handleKnobPointerDown(e, 'knob-tool', toolIndex)}
                onPointerMove={handleKnobPointerMove}
                onPointerUp={(e) => handleKnobPointerUp(e, 'knob-tool')}
                onWheel={(e) => {
                  e.preventDefault();
                  if (rightKnobLocked) return;
                  if (e.deltaY > 0) onNextTool();
                  else onPrevTool();
                }}
                onKeyDown={(e) => {
                  if (rightKnobLocked) return;
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    onNextTool();
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    onPrevTool();
                  }
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: `${iconSize + 10}px`,
                    height: `${iconSize + 10}px`,
                    color: rightKnobLocked ? 'rgba(148, 163, 184, 0.72)' : palette.secondaryHex,
                    filter: rightKnobLocked
                      ? 'none'
                      : `drop-shadow(0 0 4px ${palette.secondaryHex}66)`,
                  }}
                  className="pointer-events-none flex items-center justify-center rounded-full border border-slate-600/35 bg-[#0b1220]/92 p-1.5 shadow-inner"
                >
                  {rightKnobLocked ? (
                    <Lock className="h-full w-full" strokeWidth={2} />
                  ) : (
                    <SlidersHorizontal className="h-full w-full" strokeWidth={1.85} />
                  )}
                </span>
              </button>
            );
          }

          case 'dimmer-a':
            return (
              <div
                key={r.id}
                role="slider"
                tabIndex={0}
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(dimmerAVal * 100)}
                aria-label={dimmerALabel}
                data-testid="hw-dimmer-a"
                data-function={dimmerALabel}
                style={boxStyle}
                className="hw-control pointer-events-auto fixed cursor-ns-resize touch-none select-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                onPointerDown={(e) => {
                  e.preventDefault();
                  dimmerDragRef.current = { id: 'dimmer-a', pointerId: e.pointerId };
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore synthetic pointer capture error
                  }
                  handleDimmerPointer(e, r, onSetDimmerA);
                }}
                onPointerMove={(e) => {
                  const isActiveDrag =
                    dimmerDragRef.current?.id === 'dimmer-a' &&
                    dimmerDragRef.current.pointerId === e.pointerId;
                  if (isActiveDrag || (e.buttons & 1) === 1) {
                    handleDimmerPointer(e, r, onSetDimmerA);
                  }
                }}
                onPointerUp={(e) => {
                  if (dimmerDragRef.current?.id === 'dimmer-a') {
                    dimmerDragRef.current = null;
                  }
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                  } catch {
                    // Ignore release failure
                  }
                }}
                onPointerCancel={() => {
                  if (dimmerDragRef.current?.id === 'dimmer-a') {
                    dimmerDragRef.current = null;
                  }
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  onSetDimmerA(clamp01(dimmerAVal + (e.deltaY < 0 ? 0.08 : -0.08)));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    onSetDimmerA(clamp01(dimmerAVal + 0.05));
                  } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    onSetDimmerA(clamp01(dimmerAVal - 0.05));
                  } else if (e.key === 'Home') {
                    e.preventDefault();
                    onSetDimmerA(0);
                  } else if (e.key === 'End') {
                    e.preventDefault();
                    onSetDimmerA(1);
                  }
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 text-slate-300/75"
                >
                  {state.workstationMode === 'low-sensory' ? (
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.9} />
                  ) : (
                    <Gauge className="h-3.5 w-3.5" strokeWidth={1.9} />
                  )}
                </span>
              </div>
            );

          case 'dimmer-b':
            return (
              <div
                key={r.id}
                role="slider"
                tabIndex={0}
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(dimmerBVal * 100)}
                aria-label={dimmerBLabel}
                data-testid="hw-dimmer-b"
                data-function={dimmerBLabel}
                style={boxStyle}
                className="hw-control pointer-events-auto fixed cursor-ns-resize touch-none select-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                onPointerDown={(e) => {
                  e.preventDefault();
                  dimmerDragRef.current = { id: 'dimmer-b', pointerId: e.pointerId };
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore synthetic pointer capture error
                  }
                  handleDimmerPointer(e, r, onSetDimmerB);
                }}
                onPointerMove={(e) => {
                  const isActiveDrag =
                    dimmerDragRef.current?.id === 'dimmer-b' &&
                    dimmerDragRef.current.pointerId === e.pointerId;
                  if (isActiveDrag || (e.buttons & 1) === 1) {
                    handleDimmerPointer(e, r, onSetDimmerB);
                  }
                }}
                onPointerUp={(e) => {
                  if (dimmerDragRef.current?.id === 'dimmer-b') {
                    dimmerDragRef.current = null;
                  }
                  try {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                  } catch {
                    // Ignore release failure
                  }
                }}
                onPointerCancel={() => {
                  if (dimmerDragRef.current?.id === 'dimmer-b') {
                    dimmerDragRef.current = null;
                  }
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  onSetDimmerB(clamp01(dimmerBVal + (e.deltaY < 0 ? 0.08 : -0.08)));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    onSetDimmerB(clamp01(dimmerBVal + 0.05));
                  } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    onSetDimmerB(clamp01(dimmerBVal - 0.05));
                  } else if (e.key === 'Home') {
                    e.preventDefault();
                    onSetDimmerB(0);
                  } else if (e.key === 'End') {
                    e.preventDefault();
                    onSetDimmerB(1);
                  }
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 text-slate-300/75"
                >
                  {isAgentStudioActive ? (
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.9} />
                  ) : (
                    <Zap className="h-3.5 w-3.5" strokeWidth={1.9} />
                  )}
                </span>
              </div>
            );

          default: {
            const spec = buttonHandlers[r.id];
            if (!spec) return null;
            const isLocked = Boolean(spec.locked);
            const isLit =
              spec.active ||
              (r.id === 'btn-signatures' && !isLocked && Boolean(state.authUser));
            const iconSizePx = Math.max(
              13,
              Math.min(18, Math.round(Math.min(r.width, r.height) * 0.36)),
            );
            const iconTopPad = Math.max(6, Math.round(r.height * 0.22));
            return (
              <button
                key={r.id}
                type="button"
                data-testid={`hw-${r.id}`}
                data-function={spec.label}
                data-locked={isLocked ? 'true' : 'false'}
                data-alert={spec.blinkAlert ? 'true' : 'false'}
                style={boxStyle}
                aria-label={spec.label}
                aria-pressed={spec.active}
                className="group hw-control pointer-events-auto fixed flex cursor-pointer items-center justify-center rounded-md bg-transparent transition-transform"
                onClick={() => {
                  onButtonPressVisual(r.id);
                  spec.action();
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    marginTop: `${iconTopPad}px`,
                    width: `${iconSizePx}px`,
                    height: `${iconSizePx}px`,
                    color: spec.active
                      ? spec.accentHex
                      : isLit
                        ? 'rgba(16, 185, 129, 0.88)'
                        : isLocked
                          ? 'rgba(251, 191, 36, 0.85)'
                          : undefined,
                    filter: spec.active
                      ? `drop-shadow(0 0 6px ${spec.accentHex}aa)`
                      : 'drop-shadow(0 1px 1px rgba(0,0,0,0.65))',
                  }}
                  className={`flex items-center justify-center text-slate-300/75 transition-all duration-150 group-hover:text-slate-100 group-active:translate-y-[1px] ${
                    spec.blinkAlert ? 'animate-pulse rounded-full ring-2 ring-red-500/80' : ''
                  }`}
                >
                  {spec.renderIcon('h-full w-full')}
                </span>
              </button>
            );
          }
        }
      })}
    </div>
  );
}
