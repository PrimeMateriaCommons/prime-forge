import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AgentStudioDisplay } from './components/AgentStudioDisplay';
import { CrtBrowserOverlay } from './components/CrtBrowserOverlay';
import { HardwareOverlay } from './components/HardwareOverlay';
import { IntroVideoOverlay } from './components/IntroVideoOverlay';
import { MiniKeyboardOverlay } from './components/MiniKeyboardOverlay';
import {
  SettingsLoginFlyout,
  type CryptSetupHardwareActions,
} from './components/SettingsLoginFlyout';
import { useAgentStudio, type SettingsInputTab } from './signatures/useAgentStudio';
import { TvAudioEngine } from './tv/audioEngine';
import {
  addBrowserBookmark,
  clearBrowserDownloads,
  clearBrowserHistory,
  closeBrowserTab,
  createInitialBrowserState,
  duplicateActiveBrowserTab,
  getBrowserRightKnobTool,
  goBackActiveTab,
  goForwardActiveTab,
  goHomeActiveTab,
  loadBrowserState,
  navigateActiveTab,
  openNewBrowserTab,
  reloadActiveTab,
  removeBrowserBookmark,
  saveActivePageSnapshot,
  saveBrowserState,
  switchBrowserTab,
  toggleBookmarkForActiveTab,
  toggleBrowserShieldOption,
  updateBrowserSettings,
  type BrowserBookmark,
  type BrowserSearchEngine,
  type CrtBrowserState,
} from './tv/browserStore';
import {
  buildEpubChannelGuideGrid,
  createCustomEpubChannel,
  getAllEpubChannels,
  loadChannelLinkedApps,
  loadCustomEpubChannels,
  loadEpubReadingProgress,
  loadImportedEpubBooks,
  parseEpubFileToBookRecord,
  saveChannelLinkedApps,
  saveCustomEpubChannels,
  saveEpubBookChapterProgress,
  saveImportedEpubBooks,
  type EpubBookRecord,
  type EpubChannelCategory,
  type EpubChannelGuideChannelEntry,
  type LinkedChannelApp,
} from './tv/epubLibraryStore';
import {
  getBroadcastChannelDeck,
  getBroadcastSegment,
  getIntroSlideAtTime,
  getSlideStartTime,
  stepBroadcastSegmentIndex,
} from './tv/introVideoData';
import { TvIoController } from './tv/ioController';
import type { HardwareControlId } from './tv/tvGeometry';
import { TvSceneEngine, type ControlRect, type ScreenRect } from './tv/tvScene';
import {
  AGENT_STUDIOS,
  INITIAL_TV_STATE,
  MAIN_DIAL_DEMO_POS,
  STUDIOS,
  executeCopilotVoiceCommand,
  getActiveAgentStudio,
  getActiveAgentTool,
  getActiveGlitchLevel,
  getActiveModePalette,
  getActiveStudio,
  getActiveTool,
  getActiveToolCount,
  getActiveToolIndex,
  getActiveToolParams,
  getBezelColorProfile,
  getDefaultBroadcastChannel,
  getDefaultPageScroll,
  getDefaultZoomScale,
  getMainDialPosition,
  isAgentStudioLocked,
  isKnobsLocked,
  isRightKnobLocked,
  tvReducer,
  type AuthUser,
} from './tv/tvState';

export default function App() {
  const [state, dispatch] = useReducer(tvReducer, INITIAL_TV_STATE);
  const [controlRects, setControlRects] = useState<ControlRect[]>([]);
  const [screenRects, setScreenRects] = useState<{
    mainScreen: ScreenRect;
    miniScreen: ScreenRect;
  } | null>(null);
  const [contextError, setContextError] = useState<string>('');
  const [requestedSettingsTab, setRequestedSettingsTab] =
    useState<SettingsInputTab | null>(null);
  const cryptActionsRef = useRef<CryptSetupHardwareActions | null>(null);
  const geminiRequestSeqRef = useRef(0);

  // Retro Architectural Vectors Introduction Video (starts paused on Welcome Screen unless ?autostart=1)
  const [introActive, setIntroActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });
  const [introPlaying, setIntroPlaying] = useState<boolean>(false);
  const [introHasStarted, setIntroHasStarted] = useState<boolean>(false);
  const [introTimeSec, setIntroTimeSec] = useState<number>(0);
  const [introSegmentIndex, setIntroSegmentIndex] = useState<number>(0);
  const [introCaptionsVisible] = useState<boolean>(true);

  // Channel 01 Document Library: EPUB Channel Guide & Personal Reading Library state
  const [epubCustomChannels, setEpubCustomChannels] = useState<EpubChannelCategory[]>(() =>
    loadCustomEpubChannels(),
  );
  const [epubLinkedApps, setEpubLinkedApps] = useState<Record<string, LinkedChannelApp>>(() =>
    loadChannelLinkedApps(),
  );
  const [epubImportedBooks, setEpubImportedBooks] = useState<EpubBookRecord[]>(() =>
    loadImportedEpubBooks(),
  );
  const [epubReadingProgress, setEpubReadingProgress] = useState<Record<string, number>>(() =>
    loadEpubReadingProgress(),
  );
  const [epubSelectedChannelIndex, setEpubSelectedChannelIndex] = useState<number>(0);
  const [epubSelectedSegmentIndex, setEpubSelectedSegmentIndex] = useState<number>(0);
  const [epubReaderOpen, setEpubReaderOpen] = useState<boolean>(false);
  const [epubSettingsPanelFocus, setEpubSettingsPanelFocus] = useState<boolean>(false);

  // Local-first CRT Internet Browser state (Default Mode · Left Knob Position 02)
  const [browserState, setBrowserState] = useState<CrtBrowserState>(() => loadBrowserState());
  const [browserUrlFocusTrigger, setBrowserUrlFocusTrigger] = useState<number>(0);

  const updateBrowserState = useCallback((updater: (prev: CrtBrowserState) => CrtBrowserState) => {
    setBrowserState((prev) => {
      const next = updater(prev);
      saveBrowserState(next);
      return next;
    });
  }, []);

  const epubChannels = getAllEpubChannels(epubCustomChannels, epubLinkedApps);
  const epubChannelGrid = buildEpubChannelGuideGrid(
    epubCustomChannels,
    epubImportedBooks,
    epubLinkedApps,
  );

  const epubChannelsRef = useRef(epubChannels);
  epubChannelsRef.current = epubChannels;
  const epubChannelGridRef = useRef(epubChannelGrid);
  epubChannelGridRef.current = epubChannelGrid;
  const epubSelectedChannelIndexRef = useRef(epubSelectedChannelIndex);
  epubSelectedChannelIndexRef.current = epubSelectedChannelIndex;
  const epubSelectedSegmentIndexRef = useRef(epubSelectedSegmentIndex);
  epubSelectedSegmentIndexRef.current = epubSelectedSegmentIndex;
  const epubReaderOpenRef = useRef(epubReaderOpen);
  epubReaderOpenRef.current = epubReaderOpen;
  const epubReadingProgressRef = useRef(epubReadingProgress);
  epubReadingProgressRef.current = epubReadingProgress;

  const defaultChannelIndex = getDefaultBroadcastChannel(state);
  const activeBroadcastSegment = getBroadcastSegment(defaultChannelIndex, introSegmentIndex);
  const defaultChannelRef = useRef(defaultChannelIndex);
  defaultChannelRef.current = defaultChannelIndex;
  const prevDefaultChannelRef = useRef(defaultChannelIndex);
  const prevDocBlueprintRef = useRef(state.lowSensoryPresetIndex);

  const introActiveRef = useRef(introActive);
  introActiveRef.current = introActive;
  const introPlayingRef = useRef(introPlaying);
  introPlayingRef.current = introPlaying;
  const introHasStartedRef = useRef(introHasStarted);
  introHasStartedRef.current = introHasStarted;
  const introTimeRef = useRef(introTimeSec);
  const introSegmentRef = useRef(introSegmentIndex);
  introSegmentRef.current = introSegmentIndex;
  const userMutedIntroRef = useRef(false);
  const lastSpokenSlideKeyRef = useRef<string>('');

  // Server-verified Bearer session token kept strictly in JS memory (never localStorage)
  const authTokenRef = useRef<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TvSceneEngine | null>(null);
  const audioRef = useRef<TvAudioEngine | null>(null);
  const ioRef = useRef<TvIoController | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const announce = useCallback((message: string, force = false) => {
    if (force || stateRef.current.talkBackEnabled) {
      ioRef.current?.speak(message);
    }
  }, []);

  const handleIncomingMailImpulse = useCallback(() => {
    audioRef.current?.playIncomingMailChime();
    dispatch({ type: 'TRIGGER_DEGAUSS' });
  }, []);

  const agentStudio = useAgentStudio(state, dispatch, announce, handleIncomingMailImpulse);
  const agentRef = useRef(agentStudio);
  agentRef.current = agentStudio;

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const audio = new TvAudioEngine();
    audioRef.current = audio;

    const io = new TvIoController();
    ioRef.current = io;

    const engine = new TvSceneEngine(mountEl, stateRef.current, {
      onControlRectsChange: (rects) => setControlRects(rects),
      onScreenRectsChange: (rects) => setScreenRects(rects),
      onScreenInteract: (studioIdx) => {
        const curr = stateRef.current;
        if (curr.workstationMode !== 'global-studio') return;
        const params = getActiveToolParams(curr);
        if (studioIdx === 1) {
          audio.playSynthPluck(params.dimmerA, params.dimmerB, params.variantIndex);
        } else {
          audio.playDetentClick(1.22);
        }
      },
      onContextError: (msg) => setContextError(msg),
    });
    engineRef.current = engine;
    engine.setIntroPlayback({
      active: introActiveRef.current,
      playing: introPlayingRef.current,
      hasStarted: introHasStartedRef.current,
      timeSec: introTimeRef.current,
      channelIndex: defaultChannelRef.current,
      segmentIndex: introSegmentRef.current,
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
      io.dispose();
      ioRef.current = null;
    };
  }, []);

  // Reset to paused Segment 01 Chapter 00 title card whenever the Left Knob selects a different default broadcast channel (0..6)
  useEffect(() => {
    if (state.workstationMode !== 'low-sensory') {
      prevDefaultChannelRef.current = defaultChannelIndex;
      return;
    }
    if (prevDefaultChannelRef.current !== defaultChannelIndex) {
      prevDefaultChannelRef.current = defaultChannelIndex;
      ioRef.current?.stopSpeaking();
      introTimeRef.current = 0;
      introSegmentRef.current = 0;
      lastSpokenSlideKeyRef.current = '';
      setIntroTimeSec(0);
      setIntroSegmentIndex(0);
      setIntroHasStarted(false);
      setIntroPlaying(false);
      setIntroActive(true);
      if (defaultChannelIndex !== 1) {
        setEpubReaderOpen(false);
      }
      engineRef.current?.setIntroPlayback(
        {
          active: true,
          playing: false,
          hasStarted: false,
          timeSec: 0,
          channelIndex: defaultChannelIndex,
          segmentIndex: 0,
        },
        true,
      );
    }
  }, [defaultChannelIndex, state.workstationMode]);

  // Keep Channel 01 slide backdrop synced if lowSensoryPresetIndex changes while in guide mode
  useEffect(() => {
    if (
      state.workstationMode !== 'low-sensory' ||
      defaultChannelIndex !== 1
    ) {
      prevDocBlueprintRef.current = state.lowSensoryPresetIndex;
      return;
    }
    if (prevDocBlueprintRef.current !== state.lowSensoryPresetIndex) {
      prevDocBlueprintRef.current = state.lowSensoryPresetIndex;
      const targetTime = getSlideStartTime(state.lowSensoryPresetIndex, 1);
      introTimeRef.current = targetTime;
      lastSpokenSlideKeyRef.current = '';
      setIntroTimeSec(targetTime);
      setIntroHasStarted(true);
      setIntroActive(true);
      engineRef.current?.setIntroPlayback(
        {
          active: true,
          playing: introPlayingRef.current,
          hasStarted: true,
          timeSec: targetTime,
          channelIndex: 1,
          segmentIndex: 0,
        },
        true,
      );
    }
  }, [defaultChannelIndex, state.lowSensoryPresetIndex, state.workstationMode]);

  // Sync TV state into persistent Three.js & Web Audio engines
  useEffect(() => {
    engineRef.current?.updateState(state);
    const params = getActiveToolParams(state);
    audioRef.current?.updateSynthModulation(
      params.dimmerA,
      params.dimmerB,
      !introActive && state.workstationMode === 'global-studio' && state.studioIndex === 1,
    );
  }, [state, introActive]);

  // Keep engine synced whenever discrete intro mode/play state changes (welcome / play / pause / closed)
  useEffect(() => {
    engineRef.current?.setIntroPlayback(
      {
        active: introActive,
        playing: introPlaying,
        hasStarted: introHasStarted,
        timeSec: introTimeRef.current,
        channelIndex: defaultChannelIndex,
        segmentIndex: introSegmentIndex,
      },
      true,
    );
  }, [introActive, introPlaying, introHasStarted, defaultChannelIndex, introSegmentIndex]);

  // Smooth playback clock for the retro broadcast video (updates canvas smoothly, React UI at ~8Hz)
  useEffect(() => {
    // Channel 01 (Document Library) and Channel 02 (Internet Browser) are interactive CRT workbenches
    if (!introActive || !introPlaying || defaultChannelIndex === 1 || defaultChannelIndex === 2) {
      return;
    }
    let rafId = 0;
    let lastMs = performance.now();
    let lastUiSyncMs = lastMs;
    const channelIdx = defaultChannelRef.current;
    const segIdx = introSegmentRef.current;
    const seg = getBroadcastSegment(channelIdx, segIdx);
    let lastSlideIdx = getIntroSlideAtTime(introTimeRef.current, channelIdx, segIdx).slideIndex;

    const step = (nowMs: number) => {
      const dt = Math.min(0.6, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      let nextTime = Math.min(seg.totalDurationSec, introTimeRef.current + dt);

      // Hold the current scene at its final moment if voice-over narration is still actively speaking
      const curSlide = seg.slides[lastSlideIdx];
      if (
        curSlide &&
        stateRef.current.audioEnabled &&
        ioRef.current?.isSpeaking() &&
        nextTime >= curSlide.endTimeSec - 0.05
      ) {
        nextTime = Math.max(introTimeRef.current, curSlide.endTimeSec - 0.05);
      }

      introTimeRef.current = nextTime;

      engineRef.current?.setIntroPlayback({
        active: true,
        playing: nextTime < seg.totalDurationSec,
        hasStarted: true,
        timeSec: nextTime,
        channelIndex: channelIdx,
        segmentIndex: segIdx,
      });

      const snap = getIntroSlideAtTime(nextTime, channelIdx, segIdx);
      if (snap.slideIndex !== lastSlideIdx || nowMs - lastUiSyncMs >= 120) {
        lastSlideIdx = snap.slideIndex;
        lastUiSyncMs = nowMs;
        setIntroTimeSec(nextTime);
      }

      if (nextTime >= seg.totalDurationSec) {
        setIntroTimeSec(seg.totalDurationSec);
        setIntroPlaying(false);
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [introActive, introPlaying, defaultChannelIndex, introSegmentIndex]);

  // Trigger retro slide chime + spoken narration whenever active slide changes during playback
  const activeIntroSlideIdx = getIntroSlideAtTime(
    introTimeSec,
    defaultChannelIndex,
    introSegmentIndex,
  ).slideIndex;
  useEffect(() => {
    if (defaultChannelIndex === 1 || defaultChannelIndex === 2) return;
    if (!introActive || !introPlaying || !introHasStarted) {
      ioRef.current?.stopSpeaking();
      lastSpokenSlideKeyRef.current = '';
      return;
    }
    const slideKey = `${defaultChannelIndex}:${introSegmentIndex}:${activeIntroSlideIdx}`;
    if (lastSpokenSlideKeyRef.current === slideKey) return;
    lastSpokenSlideKeyRef.current = slideKey;

    const slide = activeBroadcastSegment.slides[activeIntroSlideIdx];
    if (!slide) return;

    if (state.audioEnabled) {
      if (activeIntroSlideIdx > 0) {
        audioRef.current?.playIntroSlideChime(activeIntroSlideIdx);
      }
      const totalDur = activeBroadcastSegment.totalDurationSec;
      const chIdx = defaultChannelIndex;
      const segIdx = introSegmentIndex;
      ioRef.current?.speak(slide.narration, 1.0, () => {
        // When voice-over narration + breath pause finish, advance scene to match voice-over length
        if (
          lastSpokenSlideKeyRef.current === slideKey &&
          introTimeRef.current >= slide.startTimeSec &&
          introTimeRef.current < slide.endTimeSec
        ) {
          const targetTime = Math.min(totalDur, slide.endTimeSec);
          introTimeRef.current = targetTime;
          setIntroTimeSec(targetTime);
          engineRef.current?.setIntroPlayback(
            {
              active: true,
              playing: targetTime < totalDur,
              hasStarted: true,
              timeSec: targetTime,
              channelIndex: chIdx,
              segmentIndex: segIdx,
            },
            true,
          );
          if (targetTime >= totalDur) {
            setIntroPlaying(false);
          }
        }
      });
    }
  }, [
    introActive,
    introPlaying,
    introHasStarted,
    activeIntroSlideIdx,
    state.audioEnabled,
    activeBroadcastSegment,
    defaultChannelIndex,
    introSegmentIndex,
  ]);

  // Automatic Showcase when Main Dial is set straight down to DEMO MODE (6:00) in Global Studio
  useEffect(() => {
    if (
      !state.demoMode ||
      !state.power ||
      state.workstationMode === 'low-sensory' ||
      state.workstationMode === 'agent-studio' ||
      state.transportState === 'pause'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (stateRef.current.workstationMode === 'global-studio') {
        audioRef.current?.playGlitchBurst(0.32);
      } else {
        audioRef.current?.playDetentClick(1.08);
      }
      dispatch({ type: 'DEMO_ADVANCE' });
    }, 3400);
    return () => window.clearInterval(timer);
  }, [state.demoMode, state.power, state.workstationMode, state.transportState]);

  const handleStepMainDial = useCallback(
    (delta: 1 | -1) => {
      const curr = stateRef.current;
      if (isKnobsLocked(curr)) {
        audioRef.current?.playDetentClick(0.55);
        return;
      }
      audioRef.current?.playDetentClick(delta > 0 ? 1.06 : 0.92);
      if (curr.workstationMode === 'global-studio') {
        audioRef.current?.playGlitchBurst(0.45);
      }
      dispatch({ type: 'STEP_MAIN_DIAL', delta });
      if (curr.talkBackEnabled) {
        const isGlobal = curr.workstationMode === 'global-studio';
        const isLow = curr.workstationMode === 'low-sensory';
        const nextPos = ((getMainDialPosition(curr) + delta) % 7 + 7) % 7;
        if (isLow) {
          const nextChIdx = nextPos === MAIN_DIAL_DEMO_POS ? 0 : nextPos + 1;
          announce(`${getBroadcastChannelDeck(nextChIdx).shortName} video broadcast`);
        } else if (nextPos === MAIN_DIAL_DEMO_POS) {
          announce(isGlobal ? 'Demo Mode active' : 'VΛULT Core stationary mode');
        } else if (isGlobal) {
          announce(`${STUDIOS[nextPos]?.name ?? 'Studio'} Studio`);
        } else {
          announce(`VΛULT ${AGENT_STUDIOS[nextPos]?.name ?? 'Signatures'}`);
        }
      }
    },
    [announce],
  );

  const handleSetMainDialPosition = useCallback(
    (position: number) => {
      const curr = stateRef.current;
      if (isKnobsLocked(curr)) {
        audioRef.current?.playDetentClick(0.55);
        return;
      }
      audioRef.current?.playDetentClick(1.0);
      if (curr.workstationMode === 'global-studio') {
        audioRef.current?.playGlitchBurst(0.42);
      }
      dispatch({ type: 'SET_MAIN_DIAL_POSITION', position });
      if (curr.talkBackEnabled) {
        const isGlobal = curr.workstationMode === 'global-studio';
        const isLow = curr.workstationMode === 'low-sensory';
        if (isLow) {
          const nextChIdx = position === MAIN_DIAL_DEMO_POS ? 0 : position + 1;
          announce(`${getBroadcastChannelDeck(nextChIdx).shortName} video broadcast`);
        } else if (position === MAIN_DIAL_DEMO_POS) {
          announce(isGlobal ? 'Demo Mode active' : 'VΛULT Core stationary mode');
        } else if (isGlobal) {
          announce(`${STUDIOS[position]?.name ?? 'Studio'} Studio`);
        } else {
          announce(`VΛULT ${AGENT_STUDIOS[position]?.name ?? 'Signatures'}`);
        }
      }
    },
    [announce],
  );

  const syncEpubChannelBackdrop = useCallback(
    (entry: EpubChannelGuideChannelEntry | undefined, playing: boolean) => {
      if (!entry) return;
      const slideIdx = entry.channelIndex % 6;
      const targetTime = getSlideStartTime(slideIdx, 1);
      introTimeRef.current = targetTime;
      setIntroTimeSec(targetTime);
      setIntroHasStarted(true);
      setIntroActive(true);
      engineRef.current?.setIntroPlayback(
        {
          active: true,
          playing,
          hasStarted: true,
          timeSec: targetTime,
          channelIndex: 1,
        },
        true,
      );
    },
    [],
  );

  const speakEpubChapterIfEnabled = useCallback((narrationText: string, forceEnableAudio = false) => {
    let audioOn = stateRef.current.audioEnabled;
    if (forceEnableAudio && !audioOn && !userMutedIntroRef.current) {
      audioRef.current?.setEnabled(true, stateRef.current.power);
      dispatch({ type: 'TOGGLE_AUDIO' });
      audioOn = true;
    }
    if (audioOn && narrationText) {
      ioRef.current?.stopSpeaking();
      ioRef.current?.speak(narrationText, 1.0, () => {
        setIntroPlaying(false);
      });
    }
  }, []);

  const handleSelectEpubChannel = useCallback(
    (channelIndex: number, segmentIndex = 0) => {
      const grid = epubChannelGridRef.current;
      if (grid.length === 0) return;
      const wrappedCh = ((Math.trunc(channelIndex) % grid.length) + grid.length) % grid.length;
      const targetEntry = grid[wrappedCh] ?? grid[0];
      const segCount = Math.max(1, targetEntry.segments.length);
      const wrappedSeg = ((Math.trunc(segmentIndex) % segCount) + segCount) % segCount;
      const activeSlot = targetEntry.segments[wrappedSeg] ?? targetEntry.segments[0];

      setEpubSelectedChannelIndex(wrappedCh);
      epubSelectedChannelIndexRef.current = wrappedCh;
      setEpubSelectedSegmentIndex(wrappedSeg);
      epubSelectedSegmentIndexRef.current = wrappedSeg;

      syncEpubChannelBackdrop(targetEntry, introPlayingRef.current);

      if (activeSlot) {
        if (epubReaderOpenRef.current && introPlayingRef.current) {
          speakEpubChapterIfEnabled(activeSlot.chapter.narrationText, false);
        } else if (stateRef.current.talkBackEnabled) {
          announce(
            `${targetEntry.channel.callSign} ${targetEntry.channel.name}, ${activeSlot.slotCode} ${activeSlot.chapter.title}`,
          );
        }
      }
    },
    [announce, speakEpubChapterIfEnabled, syncEpubChannelBackdrop],
  );

  const handleSelectEpubSegment = useCallback(
    (segmentIndex: number, channelIndex?: number) => {
      const grid = epubChannelGridRef.current;
      if (grid.length === 0) return;
      const rawCh = channelIndex !== undefined ? channelIndex : epubSelectedChannelIndexRef.current;
      const wrappedCh = ((Math.trunc(rawCh) % grid.length) + grid.length) % grid.length;
      const targetEntry = grid[wrappedCh] ?? grid[0];
      const segCount = Math.max(1, targetEntry.segments.length);
      const wrappedSeg = ((Math.trunc(segmentIndex) % segCount) + segCount) % segCount;
      const activeSlot = targetEntry.segments[wrappedSeg] ?? targetEntry.segments[0];

      if (wrappedCh !== epubSelectedChannelIndexRef.current) {
        setEpubSelectedChannelIndex(wrappedCh);
        epubSelectedChannelIndexRef.current = wrappedCh;
        dispatch({ type: 'SET_TOOL', index: wrappedCh % 6 });
        syncEpubChannelBackdrop(targetEntry, introPlayingRef.current);
      }

      setEpubSelectedSegmentIndex(wrappedSeg);
      epubSelectedSegmentIndexRef.current = wrappedSeg;
      audioRef.current?.playDetentClick(1.18);

      if (activeSlot) {
        saveEpubBookChapterProgress(activeSlot.book.id, activeSlot.chapterIndexInBook);
        const updatedProgress = {
          ...epubReadingProgressRef.current,
          [activeSlot.book.id]: activeSlot.chapterIndexInBook,
        };
        setEpubReadingProgress(updatedProgress);
        epubReadingProgressRef.current = updatedProgress;

        if (epubReaderOpenRef.current && introPlayingRef.current) {
          speakEpubChapterIfEnabled(activeSlot.chapter.narrationText, false);
        } else if (stateRef.current.talkBackEnabled) {
          announce(`${activeSlot.slotCode}: ${activeSlot.chapter.title}`);
        }
      }
    },
    [announce, speakEpubChapterIfEnabled, syncEpubChannelBackdrop],
  );

  const handleOpenEpubReader = useCallback(
    (channelIndex?: number, segmentIndex?: number) => {
      const grid = epubChannelGridRef.current;
      if (grid.length === 0) return;
      const rawCh = channelIndex !== undefined ? channelIndex : epubSelectedChannelIndexRef.current;
      const wrappedCh = ((Math.trunc(rawCh) % grid.length) + grid.length) % grid.length;
      const targetEntry = grid[wrappedCh] ?? grid[0];
      const segCount = Math.max(1, targetEntry.segments.length);
      const rawSeg = segmentIndex !== undefined ? segmentIndex : epubSelectedSegmentIndexRef.current;
      const wrappedSeg = ((Math.trunc(rawSeg) % segCount) + segCount) % segCount;
      const activeSlot = targetEntry.segments[wrappedSeg] ?? targetEntry.segments[0];

      setEpubSelectedChannelIndex(wrappedCh);
      epubSelectedChannelIndexRef.current = wrappedCh;
      setEpubSelectedSegmentIndex(wrappedSeg);
      epubSelectedSegmentIndexRef.current = wrappedSeg;
      dispatch({ type: 'SET_TOOL', index: wrappedCh % 6 });

      setEpubReaderOpen(true);
      epubReaderOpenRef.current = true;
      setIntroActive(true);
      setIntroHasStarted(true);
      setIntroPlaying(true);
      syncEpubChannelBackdrop(targetEntry, true);
      audioRef.current?.playIntroWelcomeStart();

      if (activeSlot) {
        saveEpubBookChapterProgress(activeSlot.book.id, activeSlot.chapterIndexInBook);
        const updatedProgress = {
          ...epubReadingProgressRef.current,
          [activeSlot.book.id]: activeSlot.chapterIndexInBook,
        };
        setEpubReadingProgress(updatedProgress);
        epubReadingProgressRef.current = updatedProgress;
        speakEpubChapterIfEnabled(activeSlot.chapter.narrationText, true);
      }
    },
    [speakEpubChapterIfEnabled, syncEpubChannelBackdrop],
  );

  const handleCloseEpubReader = useCallback(() => {
    ioRef.current?.stopSpeaking();
    setIntroPlaying(false);
    setEpubReaderOpen(false);
    epubReaderOpenRef.current = false;
    audioRef.current?.playDetentClick(0.88);
    announce('Returned to EPUB Channel Guide');
  }, [announce]);

  const handleNextTool = useCallback(() => {
    const curr = stateRef.current;
    if (isRightKnobLocked(curr)) {
      audioRef.current?.playDetentClick(0.55);
      return;
    }
    audioRef.current?.playDetentClick(1.28);
    if (curr.workstationMode === 'low-sensory' && defaultChannelRef.current === 1) {
      // Right Knob in Channel Guide: Clockwise scrolls DOWN the channel list
      dispatch({ type: 'NEXT_TOOL' });
      handleSelectEpubChannel(epubSelectedChannelIndexRef.current + 1, 0);
      return;
    }
    if (curr.workstationMode === 'global-studio') {
      audioRef.current?.playGlitchBurst(0.18);
    }
    dispatch({ type: 'NEXT_TOOL' });
    if (curr.workstationMode === 'low-sensory' && defaultChannelRef.current === 2) {
      const nextIdx = (getActiveToolIndex(curr) + 1) % getActiveToolCount(curr);
      const bTool = getBrowserRightKnobTool(nextIdx);
      announce(`Browser ${bTool.shortCode} ${bTool.name}`);
    } else if (curr.talkBackEnabled && curr.workstationMode === 'agent-studio') {
      const st = getActiveAgentStudio(curr);
      const count = getActiveToolCount(curr);
      const nextIdx = (getActiveToolIndex(curr) + 1) % count;
      announce(`${st.name} ${st.tools[nextIdx]?.name ?? ''}`);
    }
  }, [announce, handleSelectEpubChannel]);

  const handlePrevTool = useCallback(() => {
    const curr = stateRef.current;
    if (isRightKnobLocked(curr)) {
      audioRef.current?.playDetentClick(0.55);
      return;
    }
    audioRef.current?.playDetentClick(1.12);
    if (curr.workstationMode === 'low-sensory' && defaultChannelRef.current === 1) {
      // Right Knob in Channel Guide: Counter-Clockwise scrolls UP the channel list
      dispatch({ type: 'PREV_TOOL' });
      handleSelectEpubChannel(epubSelectedChannelIndexRef.current - 1, 0);
      return;
    }
    if (curr.workstationMode === 'global-studio') {
      audioRef.current?.playGlitchBurst(0.18);
    }
    dispatch({ type: 'PREV_TOOL' });
  }, [handleSelectEpubChannel]);

  const handleSetTool = useCallback(
    (index: number) => {
      const curr = stateRef.current;
      if (isRightKnobLocked(curr)) {
        audioRef.current?.playDetentClick(0.55);
        return;
      }
      audioRef.current?.playDetentClick(1.2);
      if (curr.workstationMode === 'low-sensory' && defaultChannelRef.current === 1) {
        dispatch({ type: 'SET_TOOL', index: index % 6 });
        handleSelectEpubChannel(index, 0);
        return;
      }
      if (curr.workstationMode === 'global-studio') {
        audioRef.current?.playGlitchBurst(0.16);
      }
      dispatch({ type: 'SET_TOOL', index });
    },
    [handleSelectEpubChannel],
  );

  const handleSetDimmerA = useCallback((value: number) => {
    dispatch({ type: 'SET_DIMMER_A', value });
  }, []);

  const handleSetDimmerB = useCallback((value: number) => {
    dispatch({ type: 'SET_DIMMER_B', value });
  }, []);

  const handleOpenEpubLibrarySettings = useCallback(() => {
    audioRef.current?.playDetentClick(1.22);
    setEpubSettingsPanelFocus(true);
    dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
  }, []);

  const handleImportEpubFile = useCallback(
    async (
      file: File,
      options: { channelId: string; customTitle?: string; customAuthor?: string },
    ): Promise<EpubBookRecord> => {
      const record = await parseEpubFileToBookRecord(file, {
        channelId: options.channelId,
        overrideTitle: options.customTitle,
        overrideAuthor: options.customAuthor,
      });
      setEpubImportedBooks((prev) => {
        const next = [record, ...prev.filter((b) => b.id !== record.id)];
        saveImportedEpubBooks(next);
        const updatedGrid = buildEpubChannelGuideGrid(
          epubCustomChannels,
          next,
          epubLinkedApps,
        );
        const chIdx = updatedGrid.findIndex((entry) => entry.channel.id === record.channelId);
        if (chIdx >= 0) {
          const segIdx = Math.max(
            0,
            updatedGrid[chIdx].segments.findIndex((s) => s.book.id === record.id),
          );
          setEpubSelectedChannelIndex(chIdx);
          epubSelectedChannelIndexRef.current = chIdx;
          setEpubSelectedSegmentIndex(segIdx);
          epubSelectedSegmentIndexRef.current = segIdx;
        }
        return next;
      });
      audioRef.current?.playDetentClick(1.28);
      announce(`Imported ${record.epubFileName} into EPUB Channel Guide`);
      return record;
    },
    [announce, epubCustomChannels, epubLinkedApps],
  );

  const handleCreateCustomEpubChannel = useCallback(
    (params: {
      genreName: string;
      description?: string;
      taxonomyTags?: string[];
      linkedApp?: LinkedChannelApp;
    }): EpubChannelCategory => {
      const created = createCustomEpubChannel(epubCustomChannels, {
        name: params.genreName,
        description: params.description,
        taxonomyPath: params.taxonomyTags?.join(' · '),
        linkedApp: params.linkedApp,
      });
      setEpubCustomChannels((prev) => {
        const next = [...prev, created];
        saveCustomEpubChannels(next);
        const nextGrid = buildEpubChannelGuideGrid(
          next,
          epubImportedBooks,
          epubLinkedApps,
        );
        const newIdx = nextGrid.findIndex((entry) => entry.channel.id === created.id);
        if (newIdx >= 0) {
          setEpubSelectedChannelIndex(newIdx);
          epubSelectedChannelIndexRef.current = newIdx;
          setEpubSelectedSegmentIndex(0);
          epubSelectedSegmentIndexRef.current = 0;
        }
        return next;
      });
      if (params.linkedApp) {
        setEpubLinkedApps((prev) => {
          const next = { ...prev, [created.id]: params.linkedApp! };
          saveChannelLinkedApps(next);
          return next;
        });
      }
      audioRef.current?.playDetentClick(1.24);
      announce(
        params.linkedApp
          ? `Created channel ${created.callSign} ${created.name} linked to ${params.linkedApp.name}`
          : `Created EPUB channel ${created.callSign} ${created.name}`,
      );
      return created;
    },
    [announce, epubCustomChannels, epubImportedBooks, epubLinkedApps],
  );

  const handleLinkAppToEpubChannel = useCallback(
    (channelId: string, linkedApp: LinkedChannelApp | null) => {
      setEpubLinkedApps((prev) => {
        const next = { ...prev };
        if (linkedApp) {
          next[channelId] = linkedApp;
        } else {
          delete next[channelId];
        }
        saveChannelLinkedApps(next);
        const nextGrid = buildEpubChannelGuideGrid(
          epubCustomChannels,
          epubImportedBooks,
          next,
        );
        const targetIdx = nextGrid.findIndex((entry) => entry.channel.id === channelId);
        if (targetIdx >= 0) {
          setEpubSelectedChannelIndex(targetIdx);
          epubSelectedChannelIndexRef.current = targetIdx;
          setEpubSelectedSegmentIndex(0);
          epubSelectedSegmentIndexRef.current = 0;
        }
        return next;
      });
      setEpubCustomChannels((prev) => {
        if (!prev.some((ch) => ch.id === channelId)) return prev;
        const next = prev.map((ch) =>
          ch.id === channelId
            ? { ...ch, linkedApp: linkedApp ?? undefined }
            : ch,
        );
        saveCustomEpubChannels(next);
        return next;
      });
      audioRef.current?.playDetentClick(1.22);
      const targetCh = epubChannelsRef.current.find((c) => c.id === channelId);
      if (linkedApp) {
        announce(
          `Linked ${linkedApp.name} to ${targetCh?.callSign ?? channelId}`,
        );
      } else {
        announce(
          `Unlinked external app from ${targetCh?.callSign ?? channelId}`,
        );
      }
    },
    [announce, epubCustomChannels, epubImportedBooks],
  );

  const handleDeleteImportedEpubBook = useCallback(
    (bookId: string) => {
      setEpubImportedBooks((prev) => {
        const next = prev.filter((b) => b.id !== bookId);
        saveImportedEpubBooks(next);
        return next;
      });
      audioRef.current?.playDetentClick(0.92);
      announce('Removed imported EPUB volume');
    },
    [announce],
  );

  const handleOpenImportedBookOnCrt = useCallback(
    (bookId: string) => {
      const grid = epubChannelGridRef.current;
      let foundChIdx = 0;
      let foundSegIdx = 0;
      for (let c = 0; c < grid.length; c++) {
        const sIdx = grid[c].segments.findIndex((s) => s.book.id === bookId);
        if (sIdx >= 0) {
          foundChIdx = c;
          foundSegIdx = sIdx;
          break;
        }
      }
      dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
      dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
      if (stateRef.current.workstationMode !== 'low-sensory') {
        dispatch({ type: 'SET_WORKSTATION_MODE', mode: 'low-sensory' });
      }
      if (defaultChannelRef.current !== 1) {
        dispatch({ type: 'SET_MAIN_DIAL_POSITION', position: 0 });
        defaultChannelRef.current = 1;
      }
      handleOpenEpubReader(foundChIdx, foundSegIdx);
    },
    [handleOpenEpubReader],
  );

  const handleIntroPlay = useCallback(() => {
    if (
      stateRef.current.workstationMode === 'low-sensory' &&
      defaultChannelRef.current === 1
    ) {
      if (!epubReaderOpenRef.current) {
        handleOpenEpubReader(
          epubSelectedChannelIndexRef.current,
          epubSelectedSegmentIndexRef.current,
        );
        return;
      }
      const grid = epubChannelGridRef.current;
      if (grid.length > 0) {
        const safeCh =
          ((epubSelectedChannelIndexRef.current % grid.length) + grid.length) % grid.length;
        const entry = grid[safeCh] ?? grid[0];
        const segCount = Math.max(1, entry.segments.length);
        const safeSeg =
          ((epubSelectedSegmentIndexRef.current % segCount) + segCount) % segCount;
        const activeSlot = entry.segments[safeSeg] ?? entry.segments[0];
        setIntroActive(true);
        setIntroHasStarted(true);
        setIntroPlaying(true);
        audioRef.current?.playDetentClick(1.16);
        if (activeSlot) {
          speakEpubChapterIfEnabled(activeSlot.chapter.narrationText, true);
        }
      }
      return;
    }

    // Enable retro synth & narration automatically on first Play unless user explicitly muted
    if (!stateRef.current.audioEnabled && !userMutedIntroRef.current) {
      audioRef.current?.setEnabled(true, stateRef.current.power);
      dispatch({ type: 'TOGGLE_AUDIO' });
    }
    const seg = getBroadcastSegment(defaultChannelRef.current, introSegmentRef.current);
    const atEnd = introTimeRef.current >= seg.totalDurationSec - 0.15;
    if (atEnd) {
      introTimeRef.current = 0;
      setIntroTimeSec(0);
      lastSpokenSlideKeyRef.current = '';
    }
    const startingFresh = !introHasStartedRef.current || atEnd;
    setIntroActive(true);
    setIntroHasStarted(true);
    setIntroPlaying(true);
    if (startingFresh) {
      audioRef.current?.playIntroWelcomeStart();
    } else {
      audioRef.current?.playDetentClick(1.16);
    }
  }, [handleOpenEpubReader, speakEpubChapterIfEnabled]);

  const handleIntroPause = useCallback(() => {
    audioRef.current?.playDetentClick(0.9);
    ioRef.current?.stopSpeaking();
    setIntroPlaying(false);
  }, []);

  const handleIntroSelectSegment = useCallback(
    (targetSegmentIndex: number) => {
      const chIdx = defaultChannelRef.current;
      const deck = getBroadcastChannelDeck(chIdx);
      const segCount = Math.max(1, deck.segments.length);
      const safeSegIdx = ((Math.trunc(targetSegmentIndex) % segCount) + segCount) % segCount;
      const targetSeg = deck.segments[safeSegIdx] ?? deck.segments[0];
      const nextHasStarted = introHasStartedRef.current;
      const nextPlaying = nextHasStarted ? introPlayingRef.current : false;

      ioRef.current?.stopSpeaking();
      introSegmentRef.current = safeSegIdx;
      introTimeRef.current = 0;
      lastSpokenSlideKeyRef.current = '';
      setIntroSegmentIndex(safeSegIdx);
      setIntroTimeSec(0);
      setIntroHasStarted(nextHasStarted);
      setIntroPlaying(nextPlaying);
      engineRef.current?.setIntroPlayback(
        {
          active: true,
          playing: nextPlaying,
          hasStarted: nextHasStarted,
          timeSec: 0,
          channelIndex: chIdx,
          segmentIndex: safeSegIdx,
        },
        true,
      );
      audioRef.current?.playDetentClick(safeSegIdx >= introSegmentIndex ? 1.24 : 0.88);
      announce(`${targetSeg.slotCode}: ${targetSeg.welcomeTitle}`);
    },
    [announce, introSegmentIndex],
  );

  const handleIntroSelectChapter = useCallback((chapter: number) => {
    const chIdx = defaultChannelRef.current;
    const segIdx = introSegmentRef.current;
    const seg = getBroadcastSegment(chIdx, segIdx);
    if (chapter <= 0) {
      ioRef.current?.stopSpeaking();
      introTimeRef.current = 0;
      lastSpokenSlideKeyRef.current = '';
      setIntroHasStarted(false);
      setIntroPlaying(false);
      setIntroTimeSec(0);
      engineRef.current?.setIntroPlayback(
        {
          active: true,
          playing: false,
          hasStarted: false,
          timeSec: 0,
          channelIndex: chIdx,
          segmentIndex: segIdx,
        },
        true,
      );
      audioRef.current?.playDetentClick(0.86);
      return;
    }

    if (!stateRef.current.audioEnabled && !userMutedIntroRef.current) {
      audioRef.current?.setEnabled(true, stateRef.current.power);
      dispatch({ type: 'TOGGLE_AUDIO' });
    }
    const slideIdx = Math.max(0, Math.min(seg.slides.length - 1, chapter - 1));
    const t = getSlideStartTime(slideIdx, chIdx, segIdx);
    const shouldPlay = !introHasStartedRef.current ? true : introPlayingRef.current;
    introTimeRef.current = t;
    lastSpokenSlideKeyRef.current = '';
    setIntroHasStarted(true);
    setIntroPlaying(shouldPlay);
    setIntroTimeSec(t);
    engineRef.current?.setIntroPlayback(
      {
        active: true,
        playing: shouldPlay,
        hasStarted: true,
        timeSec: t,
        channelIndex: chIdx,
        segmentIndex: segIdx,
      },
      true,
    );
    audioRef.current?.playDetentClick(1.18);
  }, []);

  const handleIntroPrevSlide = useCallback(() => {
    const chIdx = defaultChannelRef.current;
    if (stateRef.current.workstationMode === 'low-sensory' && chIdx === 1) {
      // Reverse (◄) horizontally scrolls LEFT through the active channel's segments
      handleSelectEpubSegment(epubSelectedSegmentIndexRef.current - 1);
      return;
    }

    // Default View Reverse button skips to the previous broadcast segment (not individual scenes)
    const prevSegIdx = stepBroadcastSegmentIndex(chIdx, introSegmentRef.current, -1);
    handleIntroSelectSegment(prevSegIdx);
  }, [handleIntroSelectSegment, handleSelectEpubSegment]);

  const handleIntroNextSlide = useCallback(() => {
    const chIdx = defaultChannelRef.current;
    if (stateRef.current.workstationMode === 'low-sensory' && chIdx === 1) {
      // Forward (►) horizontally scrolls RIGHT through the active channel's segments
      handleSelectEpubSegment(epubSelectedSegmentIndexRef.current + 1);
      return;
    }

    // Default View Forward button skips to the next broadcast segment (not individual scenes)
    const nextSegIdx = stepBroadcastSegmentIndex(chIdx, introSegmentRef.current, 1);
    handleIntroSelectSegment(nextSegIdx);
  }, [handleIntroSelectSegment, handleSelectEpubSegment]);

  const handleIntroRestart = useCallback(() => {
    const chIdx = defaultChannelRef.current;
    const segIdx = introSegmentRef.current;
    if (stateRef.current.workstationMode === 'low-sensory' && chIdx === 1) {
      if (epubReaderOpenRef.current) {
        handleCloseEpubReader();
      } else {
        handleSelectEpubChannel(0, 0);
      }
      return;
    }
    introTimeRef.current = 0;
    lastSpokenSlideKeyRef.current = '';
    setIntroActive(true);
    setIntroHasStarted(true);
    setIntroTimeSec(0);
    setIntroPlaying(true);
    engineRef.current?.setIntroPlayback(
      {
        active: true,
        playing: true,
        hasStarted: true,
        timeSec: 0,
        channelIndex: chIdx,
        segmentIndex: segIdx,
      },
      true,
    );
    audioRef.current?.playIntroWelcomeStart();
  }, [handleCloseEpubReader, handleSelectEpubChannel]);

  const handleReplayIntro = useCallback(() => {
    dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
    if (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 2) {
      audioRef.current?.playDetentClick(1.2);
      if (stateRef.current.browserToolIndex !== 0) {
        dispatch({ type: 'SET_TOOL', index: 0 });
      }
      setBrowserUrlFocusTrigger((n) => n + 1);
      announce('Focused browser address bar');
      return;
    }
    if (
      stateRef.current.workstationMode === 'low-sensory' &&
      defaultChannelRef.current === 1 &&
      epubReaderOpenRef.current
    ) {
      handleCloseEpubReader();
      return;
    }
    dispatch({ type: 'RESTART_INTRO' });
    handleIntroRestart();
    announce('Replaying Architectural Vectors broadcast');
  }, [announce, handleCloseEpubReader, handleIntroRestart]);

  const handleToggleGlobalStudio = useCallback(() => {
    if (stateRef.current.workstationMode === 'low-sensory' && introActiveRef.current) {
      ioRef.current?.stopSpeaking();
      setIntroPlaying(false);
      setIntroActive(false);
      audioRef.current?.playDetentClick(1.18);
      audioRef.current?.playGlitchBurst(0.42);
      dispatch({ type: 'SET_WORKSTATION_MODE', mode: 'global-studio' });
      return;
    }
    const nextIsGlobal = stateRef.current.workstationMode !== 'global-studio';
    audioRef.current?.playDetentClick(nextIsGlobal ? 1.18 : 0.88);
    if (nextIsGlobal) {
      audioRef.current?.playGlitchBurst(0.42);
      setIntroPlaying(false);
      setIntroActive(false);
    } else {
      setIntroActive(true);
      setIntroPlaying(false);
    }
    dispatch({ type: 'TOGGLE_GLOBAL_STUDIO' });
    announce(
      nextIsGlobal
        ? `Global Studio active. ${getActiveStudio(stateRef.current).name} Studio.`
        : 'Default broadcast view active.',
    );
  }, [announce]);

  const handleToggleAgentStudio = useCallback(() => {
    const curr = stateRef.current;
    // Center Lock button activates the Full-CRT Cryptographic Vault Setup screen when locked
    if (isAgentStudioLocked(curr)) {
      const nextOpen = !curr.cryptSetupOpen;
      if (nextOpen && introActiveRef.current && introPlayingRef.current) {
        ioRef.current?.stopSpeaking();
        setIntroPlaying(false);
      }
      audioRef.current?.playDetentClick(nextOpen ? 1.26 : 0.96);
      setRequestedSettingsTab(null);
      setEpubSettingsPanelFocus(false);
      dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: nextOpen });
      if (!nextOpen) {
        dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
      }
      announce(
        nextOpen
          ? 'Cryptographic Vault Setup active. Left knob switches to Import Seed, right knob changes cipher suites, settings button controls input box entries, play button enters VΛULT.'
          : 'Cryptographic Vault Setup closed',
      );
      return;
    }

    if (curr.cryptSetupOpen) {
      audioRef.current?.playDetentClick(0.96);
      dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
      dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
      return;
    }

    if (curr.workstationMode === 'agent-studio') {
      geminiRequestSeqRef.current += 1;
      ioRef.current?.stopGeminiAudio();
      ioRef.current?.stopVoiceRecognition();
      void ioRef.current?.stopPttCapture();
      if (curr.voiceListening) {
        dispatch({ type: 'SET_VOICE_LISTENING', listening: false });
      }
      dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
      if (curr.settingsOpen) {
        dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
      }
      audioRef.current?.playDetentClick(0.92);
      setIntroActive(true);
      setIntroPlaying(false);
      dispatch({ type: 'TOGGLE_AGENT_STUDIO' });
      announce('Exited VΛULT. Default broadcast view active.');
      return;
    }

    if (curr.settingsOpen) {
      dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
    }
    if (introActiveRef.current) {
      ioRef.current?.stopSpeaking();
      setIntroPlaying(false);
      setIntroActive(false);
    }
    audioRef.current?.playDetentClick(1.24);
    dispatch({ type: 'SET_WORKSTATION_MODE', mode: 'agent-studio' });
    const st = getActiveAgentStudio(curr);
    announce(`VΛULT active. ${st.name}. Co-Pilot terminal ready.`);
  }, [announce]);

  // Repurposed Lower 6 Buttons (universal symbols, sync directly with intro video when active):
  // Top row: Rewind (btn-0), Play (btn-1), Forward (btn-2)
  // Bottom row: Audio Toggle (btn-3), Pause (btn-4), Replay (btn-5)
  const handleRewind = useCallback(() => {
    if (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 2) {
      audioRef.current?.playDetentClick(0.92);
      updateBrowserState(goBackActiveTab);
      announce('Browser Back');
      return;
    }
    if (
      introActiveRef.current ||
      (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 1)
    ) {
      handleIntroPrevSlide();
      return;
    }
    audioRef.current?.playDetentClick(0.82);
    dispatch({ type: 'SET_TRANSPORT_STATE', transport: 'rewind' });
    announce('Rewind');
  }, [announce, handleIntroPrevSlide, updateBrowserState]);

  const handlePlay = useCallback(() => {
    if (stateRef.current.cryptSetupOpen) {
      audioRef.current?.playDetentClick(1.28);
      cryptActionsRef.current?.submitPlayEntry();
      return;
    }
    if (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 2) {
      audioRef.current?.playDetentClick(1.18);
      updateBrowserState(reloadActiveTab);
      announce('Browser Reload');
      return;
    }
    if (
      introActiveRef.current ||
      (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 1)
    ) {
      handleIntroPlay();
      return;
    }
    audioRef.current?.playDetentClick(1.16);
    dispatch({ type: 'SET_TRANSPORT_STATE', transport: 'play' });
    announce('Play');
  }, [announce, handleIntroPlay, updateBrowserState]);

  const handleStepCryptInputFocus = useCallback((delta: 1 | -1) => {
    audioRef.current?.playDetentClick(delta > 0 ? 1.12 : 0.95);
    if (!stateRef.current.settingsOpen) {
      dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
    }
    cryptActionsRef.current?.stepInputBoxFocus(delta);
  }, []);

  const handleRollCryptEntropy = useCallback(() => {
    audioRef.current?.playDetentClick(1.22);
    cryptActionsRef.current?.rollEntropySeed();
  }, []);

  const handleToggleCryptRevealSeed = useCallback(() => {
    audioRef.current?.playDetentClick(1.14);
    dispatch({ type: 'TOGGLE_AGENT_SECRET_REVEALED' });
    cryptActionsRef.current?.toggleRevealSeed();
  }, []);

  const handleToggleSettingsInputs = useCallback(() => {
    const curr = stateRef.current;
    audioRef.current?.playDetentClick(1.24);
    if (curr.cryptSetupOpen) {
      if (!curr.settingsOpen) {
        dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
      }
      cryptActionsRef.current?.focusOrCycleInputBoxes();
      return;
    }
    if (!curr.settingsOpen && curr.workstationMode === 'low-sensory' && defaultChannelRef.current === 1) {
      setEpubSettingsPanelFocus(true);
    }
    dispatch({ type: 'TOGGLE_SETTINGS' });
  }, []);

  const handleForward = useCallback(() => {
    if (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 2) {
      audioRef.current?.playDetentClick(1.24);
      updateBrowserState(goForwardActiveTab);
      announce('Browser Forward');
      return;
    }
    if (
      introActiveRef.current ||
      (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 1)
    ) {
      handleIntroNextSlide();
      return;
    }
    audioRef.current?.playDetentClick(1.34);
    dispatch({ type: 'SET_TRANSPORT_STATE', transport: 'forward' });
    announce('Forward');
  }, [announce, handleIntroNextSlide, updateBrowserState]);

  const handleToggleAudio = useCallback(() => {
    if (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 2) {
      audioRef.current?.playDetentClick(1.16);
      updateBrowserState((prev) => toggleBrowserShieldOption(prev, 'readerMode'));
      announce('Toggled browser reader mode');
      return;
    }
    const nextAudio = !stateRef.current.audioEnabled;
    if (!nextAudio) {
      userMutedIntroRef.current = true;
      ioRef.current?.stopSpeaking();
    } else {
      userMutedIntroRef.current = false;
    }
    audioRef.current?.setEnabled(nextAudio, stateRef.current.power);
    if (nextAudio) {
      audioRef.current?.playDetentClick(1.2);
      if (
        stateRef.current.workstationMode === 'low-sensory' &&
        defaultChannelRef.current === 1 &&
        epubReaderOpenRef.current &&
        introPlayingRef.current
      ) {
        const grid = epubChannelGridRef.current;
        if (grid.length > 0) {
          const safeCh =
            ((epubSelectedChannelIndexRef.current % grid.length) + grid.length) % grid.length;
          const entry = grid[safeCh] ?? grid[0];
          const segCount = Math.max(1, entry.segments.length);
          const safeSeg =
            ((epubSelectedSegmentIndexRef.current % segCount) + segCount) % segCount;
          const activeSlot = entry.segments[safeSeg] ?? entry.segments[0];
          if (activeSlot) {
            ioRef.current?.speak(activeSlot.chapter.narrationText);
          }
        }
      } else if (introActiveRef.current && introPlayingRef.current && introHasStartedRef.current) {
        const slide = getIntroSlideAtTime(
          introTimeRef.current,
          defaultChannelRef.current,
          introSegmentRef.current,
        ).slide;
        ioRef.current?.speak(slide.narration);
      }
    }
    dispatch({ type: 'TOGGLE_AUDIO' });
    announce(nextAudio ? 'Audio enabled' : 'Audio muted');
  }, [announce, updateBrowserState]);

  const handlePause = useCallback(() => {
    if (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 2) {
      audioRef.current?.playDetentClick(1.22);
      updateBrowserState(toggleBookmarkForActiveTab);
      announce('Toggled bookmark for current page');
      return;
    }
    if (
      introActiveRef.current ||
      (stateRef.current.workstationMode === 'low-sensory' && defaultChannelRef.current === 1)
    ) {
      if (introPlayingRef.current) {
        handleIntroPause();
      } else {
        handleIntroPlay();
      }
      return;
    }
    const willPause = stateRef.current.transportState !== 'pause';
    audioRef.current?.playDetentClick(willPause ? 0.9 : 1.15);
    dispatch({ type: 'TOGGLE_PAUSE' });
    announce(willPause ? 'Paused' : 'Playing');
  }, [announce, handleIntroPause, handleIntroPlay, updateBrowserState]);

  const handleProvisionVault = useCallback(
    async (params: {
      user: AuthUser;
      token: string;
      operatorAlias: string;
      secretBase32: string;
      accountLabel: string;
      hashAlg: typeof agentStudio.activeHashAlg;
    }) => {
      authTokenRef.current = params.token;
      await agentRef.current.applyCryptographicVaultSetup({
        operatorAlias: params.operatorAlias,
        secretBase32: params.secretBase32,
        accountLabel: params.accountLabel,
        hashAlg: params.hashAlg,
      });
      if (introActiveRef.current) {
        ioRef.current?.stopSpeaking();
        setIntroPlaying(false);
        setIntroActive(false);
      }
      dispatch({ type: 'SET_AUTH_USER', user: params.user });
      dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
      dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
      dispatch({ type: 'SET_WORKSTATION_MODE', mode: 'agent-studio' });
      audioRef.current?.playDetentClick(1.32);
      announce(
        `Cryptographic vault sealed for ${params.user.name}. VΛULT unlocked.`,
      );
    },
    [announce, agentStudio],
  );

  const handleSignOut = useCallback(() => {
    const token = authTokenRef.current;
    authTokenRef.current = null;
    if (token) {
      void fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {
        // Ignore network errors on sign out
      });
    }
    dispatch({ type: 'SET_AUTH_USER', user: null });
    audioRef.current?.playDetentClick(0.8);
    announce('Cryptographic vault locked. VΛULT locked.');
  }, [announce]);

  const handleOpenAgentFromSettings = useCallback(() => {
    if (isAgentStudioLocked(stateRef.current)) return;
    if (introActiveRef.current) {
      ioRef.current?.stopSpeaking();
      setIntroPlaying(false);
      setIntroActive(false);
    }
    dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
    dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
    dispatch({ type: 'SET_WORKSTATION_MODE', mode: 'agent-studio' });
    audioRef.current?.playDetentClick(1.24);
  }, []);

  const handleToggleVaultAudioMute = useCallback(() => {
    const nextMuted = !stateRef.current.vaultAudioMuted;
    audioRef.current?.playDetentClick(nextMuted ? 0.9 : 1.24);
    if (nextMuted) {
      ioRef.current?.stopGeminiAudio();
      ioRef.current?.stopSpeaking();
    }
    dispatch({ type: 'TOGGLE_VAULT_AUDIO_MUTE' });
    dispatch({
      type: 'APPEND_VAULT_CHAT_MESSAGE',
      role: 'system',
      text: nextMuted ? 'AUDIO MUTED // TEXT-ONLY OUTPUT' : 'AUDIO UNMUTED // GEMINI VOICE ENABLED',
    });
  }, []);

  const handleTriggerCopilotVoiceCommand = useCallback(() => {
    const curr = stateRef.current;
    const io = ioRef.current;

    const sendPromptToGemini = async (rawTranscript: string) => {
      const cleaned = rawTranscript.trim();
      if (!cleaned) {
        dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
        dispatch({
          type: 'APPEND_VAULT_CHAT_MESSAGE',
          role: 'system',
          text: 'NO SPEECH DETECTED — PRESS PTT TO SPEAK',
        });
        return;
      }

      const reqId = ++geminiRequestSeqRef.current;
      const latest = stateRef.current;
      const st = getActiveAgentStudio(latest);
      const tool = getActiveAgentTool(latest);

      // Preserve direct hardware navigation commands if spoken while still answering via Gemini
      const navResult = executeCopilotVoiceCommand(latest, cleaned);
      if (navResult.intent.kind === 'agent-studio') {
        dispatch({
          type: 'SET_AGENT_STUDIO',
          index: navResult.intent.index,
          toolIndex: navResult.intent.toolIndex,
        });
      } else if (navResult.intent.kind === 'vault-down-tool') {
        dispatch({ type: 'SET_VAULT_DOWN_TOOL', toolIndex: navResult.intent.toolIndex });
      } else if (navResult.intent.kind === 'next-tool') {
        dispatch({ type: 'NEXT_TOOL' });
      } else if (navResult.intent.kind === 'prev-tool') {
        dispatch({ type: 'PREV_TOOL' });
      } else if (navResult.intent.kind === 'cycle-variant') {
        dispatch({ type: 'CYCLE_AGENT_HASH_ALG' });
      } else if (navResult.intent.kind === 'talk-back') {
        handleToggleVaultAudioMute();
      }

      dispatch({ type: 'SET_VOICE_TRANSCRIPT', transcript: cleaned });
      dispatch({ type: 'APPEND_VAULT_CHAT_MESSAGE', role: 'user', text: cleaned });
      dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'thinking' });
      dispatch({
        type: 'SET_COPILOT_TERMINAL',
        command: cleaned,
        confirmation: 'AWAITING GEMINI RESPONSE...',
      });

      const history = latest.vaultChatMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-10)
        .map((m) => ({
          role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
          text: m.text,
        }));

      const vaultContext = `Active VΛULT channel ${st.number} ${st.name}, tool ${tool.name} (${tool.primaryActionLabel}).`;

      try {
        const chatRes = await fetch('/api/gemini/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: cleaned,
            history,
            vaultContext,
          }),
        });
        const chatData = (await chatRes.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };
        if (reqId !== geminiRequestSeqRef.current) return;

        if (!chatRes.ok || !chatData.reply) {
          const errMsg = chatData.error || `Gemini chat failed (${chatRes.status})`;
          dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'error' });
          dispatch({
            type: 'APPEND_VAULT_CHAT_MESSAGE',
            role: 'system',
            text: `ERR // ${errMsg}`,
          });
          dispatch({
            type: 'SET_COPILOT_TERMINAL',
            command: cleaned,
            confirmation: `ERR // ${errMsg}`,
          });
          return;
        }

        const reply = chatData.reply.trim();
        dispatch({ type: 'APPEND_VAULT_CHAT_MESSAGE', role: 'assistant', text: reply });
        dispatch({
          type: 'SET_COPILOT_TERMINAL',
          command: cleaned,
          confirmation: reply,
        });
        void agentRef.current.logAction(
          'hardware',
          'VOICE_COPILOT',
          reply.slice(0, 140),
          tool.id,
        );

        if (stateRef.current.vaultAudioMuted) {
          dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
          return;
        }

        // Synthesize spoken audio reply via Gemini TTS when unmuted
        dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'speaking' });
        const ttsRes = await fetch('/api/gemini/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: reply, voiceName: 'Kore' }),
        });
        const ttsData = (await ttsRes.json().catch(() => ({}))) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };
        if (reqId !== geminiRequestSeqRef.current || stateRef.current.vaultAudioMuted) {
          dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
          return;
        }
        if (!ttsRes.ok || !ttsData.audioBase64) {
          dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
          dispatch({
            type: 'APPEND_VAULT_CHAT_MESSAGE',
            role: 'system',
            text: `TTS WARN // ${ttsData.error || 'Voice playback unavailable'}`,
          });
          return;
        }
        await ioRef.current?.playBase64Audio(
          ttsData.audioBase64,
          ttsData.mimeType || 'audio/wav',
          () => {
            if (geminiRequestSeqRef.current === reqId) {
              dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
            }
          },
        );
      } catch (err) {
        if (reqId !== geminiRequestSeqRef.current) return;
        const msg = err instanceof Error ? err.message : 'Network error reaching Gemini';
        dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'error' });
        dispatch({
          type: 'APPEND_VAULT_CHAT_MESSAGE',
          role: 'system',
          text: `ERR // ${msg}`,
        });
      }
    };

    // Interrupt any active Gemini TTS playback immediately when Push-to-Talk is pressed
    io?.stopGeminiAudio();

    if (curr.voiceListening) {
      audioRef.current?.playDetentClick(0.94);
      dispatch({ type: 'SET_VOICE_LISTENING', listening: false });

      if (io?.isPttCapturing()) {
        dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'transcribing' });
        void io.stopPttCapture().then(async (capture) => {
          if (!capture) {
            dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
            return;
          }
          try {
            const trRes = await fetch('/api/gemini/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(capture),
            });
            const trData = (await trRes.json().catch(() => ({}))) as {
              transcript?: string;
              error?: string;
            };
            if (!trRes.ok) {
              dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'error' });
              dispatch({
                type: 'APPEND_VAULT_CHAT_MESSAGE',
                role: 'system',
                text: `MIC DECODE ERR // ${trData.error || trRes.status}`,
              });
              return;
            }
            await sendPromptToGemini(trData.transcript ?? '');
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Audio transcription failed';
            dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'error' });
            dispatch({
              type: 'APPEND_VAULT_CHAT_MESSAGE',
              role: 'system',
              text: `MIC DECODE ERR // ${msg}`,
            });
          }
        });
      } else {
        io?.stopVoiceRecognition();
      }
      return;
    }

    // Start new voice capture session
    geminiRequestSeqRef.current += 1;
    audioRef.current?.playDetentClick(1.28);
    let latestTranscript = '';
    let submitted = false;

    const started = io?.startVoiceRecognition(
      (transcript, isFinal) => {
        latestTranscript = transcript;
        dispatch({ type: 'SET_VOICE_TRANSCRIPT', transcript });
        if (isFinal && !submitted) {
          submitted = true;
          dispatch({ type: 'SET_VOICE_LISTENING', listening: false });
          void sendPromptToGemini(transcript);
        } else {
          dispatch({
            type: 'SET_COPILOT_TERMINAL',
            command: transcript.toUpperCase(),
            confirmation: `RECEIVING VOICE // "${transcript.slice(0, 48)}"`,
          });
        }
      },
      () => {
        dispatch({ type: 'SET_VOICE_LISTENING', listening: false });
        if (!submitted) {
          submitted = true;
          if (latestTranscript.trim()) {
            void sendPromptToGemini(latestTranscript);
          } else {
            dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'idle' });
          }
        }
      },
    );

    if (started) {
      dispatch({ type: 'SET_VOICE_TRANSCRIPT', transcript: '' });
      dispatch({ type: 'SET_VOICE_LISTENING', listening: true });
      dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'listening' });
      dispatch({
        type: 'SET_COPILOT_TERMINAL',
        command: 'LISTENING...',
        confirmation: 'SPEAK NOW — CLICK PTT AGAIN TO STOP',
      });
      return;
    }

    // Fallback: record audio via MediaRecorder and transcribe server-side with Gemini
    void io?.startPttCapture().then((res) => {
      if (res.ok) {
        dispatch({ type: 'SET_VOICE_TRANSCRIPT', transcript: '' });
        dispatch({ type: 'SET_VOICE_LISTENING', listening: true });
        dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'listening' });
        dispatch({
          type: 'APPEND_VAULT_CHAT_MESSAGE',
          role: 'system',
          text: 'MIC LIVE // SPEAK NOW, CLICK PTT AGAIN TO SEND',
        });
      } else {
        dispatch({ type: 'SET_VAULT_CHAT_STATUS', status: 'error' });
        dispatch({
          type: 'APPEND_VAULT_CHAT_MESSAGE',
          role: 'system',
          text: `MIC ERR // ${res.error || 'Microphone unavailable'}`,
        });
      }
    });
  }, [handleToggleVaultAudioMute]);

  const handleToggleTalkBack = useCallback(() => {
    const nextEnabled = !stateRef.current.talkBackEnabled;
    audioRef.current?.playDetentClick(nextEnabled ? 1.26 : 0.94);
    dispatch({ type: 'TOGGLE_TALK_BACK' });
    if (nextEnabled) {
      announce('Talk-back enabled', true);
    } else {
      ioRef.current?.stopSpeaking();
    }
  }, [announce]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExecuteVaultStep = useCallback(() => {
    audioRef.current?.playDetentClick(1.24);
    void agentRef.current.executeVaultStep((tab) => {
      setRequestedSettingsTab(tab ?? null);
      dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
    });
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');
    dispatch({
      type: 'SET_UPLOADED_FILE',
      name: file.name,
      kind: isImage ? 'image' : isAudio ? 'audio' : 'none',
    });

    if (isImage) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const img = new Image();
          img.onload = () => engineRef.current?.setUploadedImage(img);
          img.src = reader.result;
        }
      };
      reader.readAsDataURL(file);
    } else if (isAudio) {
      ioRef.current?.playUploadedAudioFile(file);
    }

    if (stateRef.current.workstationMode === 'agent-studio') {
      void agentRef.current.handleUploadedFile(file);
    }
  }, []);

  const handlePressStudioButton = useCallback(
    (buttonIndex: number) => {
      const curr = stateRef.current;
      const idx = Math.max(0, Math.min(5, Math.trunc(buttonIndex)));

      if (curr.workstationMode === 'agent-studio') {
        const activeAgentToolId = getActiveAgentTool(curr).id;
        if (idx === 0) {
          audioRef.current?.playDetentClick(0.95);
          if (curr.settingsOpen || curr.cryptSetupOpen) {
            cryptActionsRef.current?.stepInputBoxFocus(-1);
          }
          agentRef.current.stepRegistrarFocus(-1);
          agentRef.current.stepCrmClientFocus(-1);
          agentRef.current.stepCmsRecordFocus(-1);
          agentRef.current.stepDeviceCmsFocus(-1);
          dispatch({ type: 'STEP_VAULT_PROCESS', delta: -1 });
          return;
        }
        if (idx === 1) {
          audioRef.current?.playDetentClick(1.12);
          if (curr.settingsOpen || curr.cryptSetupOpen) {
            cryptActionsRef.current?.stepInputBoxFocus(1);
          }
          agentRef.current.stepRegistrarFocus(1);
          agentRef.current.stepCrmClientFocus(1);
          agentRef.current.stepCmsRecordFocus(1);
          agentRef.current.stepDeviceCmsFocus(1);
          dispatch({ type: 'STEP_VAULT_PROCESS', delta: 1 });
          return;
        }
        if (idx === 3) {
          handleToggleVaultAudioMute();
          return;
        }
        if (idx === 5 && activeAgentToolId === 'reg-routing' && !agentRef.current.registrarRouting.localCaTrusted) {
          audioRef.current?.playDetentClick(1.26);
          void agentRef.current.runRegistrarTrustSync();
          return;
        }
        if (idx === 5 && curr.settingsOpen) {
          audioRef.current?.playDetentClick(0.96);
          dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
          return;
        }
        if (!(idx === 4 && activeAgentToolId === 'vault-low-sensory')) {
          audioRef.current?.playDetentClick(idx === 2 ? 1.14 : idx === 3 ? 1.22 : 1.26);
        }
        void agentRef.current.triggerVaultButtonAction(idx, {
          openFilePicker: () => fileInputRef.current?.click(),
          toggleTalkBack: handleToggleTalkBack,
          openSettings: (tab) => {
            if (activeAgentToolId === 'reg-routing') {
              void agentRef.current.runRegistrarTrustSync();
            }
            setRequestedSettingsTab(tab ?? null);
            dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
          },
        });
        return;
      }

      const studio = getActiveStudio(curr);
      const tool = getActiveTool(curr);
      const params = getActiveToolParams(curr);
      const btnSpec = tool.buttons[idx];

      if (idx <= 2) {
        audioRef.current?.playDetentClick(1.04 + idx * 0.12);
        if (curr.studioIndex === 1) {
          audioRef.current?.playSynthPluck(params.dimmerA, params.dimmerB, idx);
        }
      } else if (idx === 3) {
        if (btnSpec.triggersDegauss) {
          audioRef.current?.playDegaussThrum();
        } else if (curr.studioIndex === 1) {
          audioRef.current?.playSynthPluck(params.dimmerA, params.dimmerB, params.variantIndex);
        } else {
          audioRef.current?.playGlitchBurst(0.36);
        }
      } else if (idx === 4) {
        if (btnSpec.controlsAudio) {
          const nextAudio = !curr.audioEnabled;
          audioRef.current?.setEnabled(nextAudio, curr.power);
        }
        audioRef.current?.playDetentClick(1.18);
      } else {
        audioRef.current?.playDetentClick(1.24);
      }

      dispatch({ type: 'PRESS_TOOL_BUTTON', buttonIndex: idx });
      announce(`${studio.name} ${tool.name}: ${btnSpec.label}`);
    },
    [announce, handleToggleTalkBack, handleToggleVaultAudioMute],
  );

  const handleButtonPressVisual = useCallback((id: HardwareControlId) => {
    engineRef.current?.triggerButtonPress(id);
  }, []);

  const handleMiniKeyChar = useCallback((ch: string) => {
    audioRef.current?.playDetentClick(1.38);
    if (stateRef.current.workstationMode === 'agent-studio') {
      agentRef.current.handleMiniKey('append', ch);
    } else {
      dispatch({ type: 'APPEND_CUSTOM_TEXT', char: ch });
    }
  }, []);

  const handleMiniBackspace = useCallback(() => {
    audioRef.current?.playDetentClick(0.92);
    if (stateRef.current.workstationMode === 'agent-studio') {
      agentRef.current.handleMiniKey('backspace');
    } else {
      dispatch({ type: 'BACKSPACE_CUSTOM_TEXT' });
    }
  }, []);

  const handleMiniClear = useCallback(() => {
    audioRef.current?.playDetentClick(0.84);
    if (stateRef.current.workstationMode === 'agent-studio') {
      agentRef.current.handleMiniKey('clear');
    } else {
      dispatch({ type: 'CLEAR_CUSTOM_TEXT' });
    }
  }, []);

  // Global keyboard shortcuts (respecting default-view knob locks & Agent Studio auth lock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        if (e.key === 'Escape' && (stateRef.current.settingsOpen || stateRef.current.cryptSetupOpen)) {
          dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
          dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
        }
        return;
      }

      if (e.key === 'Escape' && (stateRef.current.settingsOpen || stateRef.current.cryptSetupOpen)) {
        e.preventDefault();
        dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
        dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
        return;
      }

      if (stateRef.current.keyboardOpen && stateRef.current.workstationMode !== 'agent-studio') {
        if (e.key === 'Escape') {
          e.preventDefault();
          dispatch({ type: 'SET_KEYBOARD_OPEN', open: false });
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          handleMiniBackspace();
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          handleMiniKeyChar(e.key.toUpperCase());
          return;
        }
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (introActiveRef.current && !stateRef.current.cryptSetupOpen) handleIntroNextSlide();
        else handleStepMainDial(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (introActiveRef.current && !stateRef.current.cryptSetupOpen) handleIntroPrevSlide();
        else handleStepMainDial(-1);
      } else if (e.key === ']') {
        e.preventDefault();
        handleNextTool();
      } else if (e.key === '[') {
        e.preventDefault();
        handlePrevTool();
      } else if (e.key >= '1' && e.key <= '6') {
        handleSetMainDialPosition(Number(e.key) - 1);
      } else if (e.key === '0' || e.key.toLowerCase() === 'd') {
        handleSetMainDialPosition(MAIN_DIAL_DEMO_POS);
      } else if (e.key.toLowerCase() === 'g') {
        handleToggleGlobalStudio();
      } else if (e.key.toLowerCase() === 's' || e.key.toLowerCase() === 'a') {
        handleToggleAgentStudio();
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleAudio();
      } else if (e.key === ' ') {
        e.preventDefault();
        handlePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleIntroNextSlide,
    handleIntroPrevSlide,
    handleMiniBackspace,
    handleMiniKeyChar,
    handleNextTool,
    handlePause,
    handlePrevTool,
    handleSetMainDialPosition,
    handleStepMainDial,
    handleToggleAgentStudio,
    handleToggleAudio,
    handleToggleGlobalStudio,
  ]);

  const activeStudio = getActiveStudio(state);
  const activeAgentStudio = getActiveAgentStudio(state);
  const activeAgentTool = getActiveAgentTool(state);
  const activeTool = getActiveTool(state);
  const activeToolIdx = getActiveToolIndex(state);
  const activeParams = getActiveToolParams(state);
  const mainDialPos = getMainDialPosition(state);
  const activePalette = getActiveModePalette(state);
  const bezelProfile = getBezelColorProfile(state);

  const isAgentMode = state.workstationMode === 'agent-studio';
  const knobsLocked = isKnobsLocked(state);
  const agentLocked = isAgentStudioLocked(state);

  return (
    <main
      className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#0a1019]"
      data-power={state.power ? 'on' : 'off'}
      data-mode={state.workstationMode}
      data-knobs-locked={knobsLocked ? 'true' : 'false'}
      data-agent-locked={agentLocked ? 'true' : 'false'}
      data-auth={state.authUser ? 'signed-in' : 'signed-out'}
      data-auth-provider={state.authUser?.provider ?? 'none'}
      data-transport={state.transportState}
      data-settings={state.settingsOpen || state.cryptSetupOpen ? 'open' : 'closed'}
      data-crypt-setup={state.cryptSetupOpen ? 'open' : 'closed'}
      data-crypt-mode={state.cryptSetupMode}
      data-demo={state.demoMode ? 'on' : 'off'}
      data-main-dial={mainDialPos}
      data-studio={isAgentMode ? activeAgentStudio.number : activeStudio.number}
      data-studio-name={isAgentMode ? activeAgentStudio.name : activeStudio.name}
      data-agent-studio={activeAgentStudio.number}
      data-agent-studio-name={activeAgentStudio.name}
      data-tool-index={activeToolIdx}
      data-tool-name={isAgentMode ? activeAgentTool.name : activeTool.name}
      data-bezel-color={bezelProfile.baseHex}
      data-bezel-label={bezelProfile.label}
      data-agent-alg={agentStudio.activeHashAlg}
      data-vault-name="VΛULT"
      data-vault-count={agentStudio.vault.length}
      data-keyboard={state.keyboardOpen && !isAgentMode ? 'on' : 'off'}
      data-copilot-command={state.copilotCommand}
      data-copilot-confirmation={state.copilotConfirmation}
      data-custom-text={isAgentMode ? agentStudio.activeField.value : state.customText}
      data-talkback={state.talkBackEnabled ? 'on' : 'off'}
      data-dimmer-a={Math.round(
        (state.workstationMode === 'low-sensory'
          ? state.lowSensorySpeed
          : isAgentMode
            ? state.agentDimmerA
            : activeParams.dimmerA) * 100,
      )}
      data-dimmer-b={Math.round(
        (state.workstationMode === 'low-sensory'
          ? state.lowSensoryGlow
          : isAgentMode
            ? state.agentDimmerB
            : activeParams.dimmerB) * 100,
      )}
      data-variant={activeParams.variantIndex}
      data-hold={activeParams.holdActive ? 'on' : 'off'}
      data-invert={activeParams.invertActive ? 'on' : 'off'}
      data-audio={state.audioEnabled ? 'on' : 'off'}
      data-intro={
        !introActive ? 'closed' : !introHasStarted ? 'welcome' : introPlaying ? 'playing' : 'paused'
      }
      data-intro-playing={introActive && introPlaying ? 'true' : 'false'}
      data-intro-slide={introHasStarted ? activeIntroSlideIdx + 1 : 0}
    >
      <div
        ref={canvasMountRef}
        className="h-full w-full"
        aria-label="ΛV PRIME 3D Retro-Futuristic Audiovisual Workstation"
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,audio/*,.pdf,.txt,.md,.csv,.av,.holo,.json"
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleFileChange}
      />

      {/* Retro Architectural Vectors CRT Broadcast Video & Paused Title Screen inside Main CRT */}
      {state.power &&
        (introActive || state.workstationMode === 'low-sensory') &&
        !(state.workstationMode === 'low-sensory' && defaultChannelIndex === 2) && (
          <IntroVideoOverlay
            rect={screenRects?.mainScreen ?? null}
            timeSec={introTimeSec}
            playing={introPlaying}
            hasStarted={introHasStarted}
            captionsVisible={introCaptionsVisible}
            channelIndex={defaultChannelIndex}
            segmentIndex={introSegmentIndex}
            pageScroll={getDefaultPageScroll(state)}
            zoomScale={getDefaultZoomScale(state)}
            glitchLevel={getActiveGlitchLevel(state)}
            onSelectChapter={handleIntroSelectChapter}
            onSelectSegment={handleIntroSelectSegment}
            epubChannelGrid={epubChannelGrid}
            epubSelectedChannelIndex={epubSelectedChannelIndex}
            epubSelectedSegmentIndex={epubSelectedSegmentIndex}
            epubReaderOpen={epubReaderOpen}
            onSelectEpubChannel={handleSelectEpubChannel}
            onSelectEpubSegment={handleSelectEpubSegment}
            onOpenEpubReader={handleOpenEpubReader}
            onCloseEpubReader={handleCloseEpubReader}
            onOpenEpubLibrarySettings={handleOpenEpubLibrarySettings}
          />
        )}

      {/* Local-First Sovereign CRT Internet Browser (Default Mode · Left Knob Position 02) */}
      {state.power &&
        state.workstationMode === 'low-sensory' &&
        defaultChannelIndex === 2 &&
        !state.cryptSetupOpen &&
        !state.settingsOpen && (
          <CrtBrowserOverlay
            rect={screenRects?.mainScreen ?? null}
            browserState={browserState}
            activeToolIndex={state.browserToolIndex}
            pageScroll={getDefaultPageScroll(state)}
            zoomScale={getDefaultZoomScale(state)}
            urlFocusTrigger={browserUrlFocusTrigger}
            onSelectTool={(idx) => handleSetTool(idx)}
            onNavigate={(raw) => {
              audioRef.current?.playDetentClick(1.16);
              updateBrowserState((prev) => navigateActiveTab(prev, raw));
            }}
            onBack={() => {
              audioRef.current?.playDetentClick(0.92);
              updateBrowserState(goBackActiveTab);
            }}
            onForward={() => {
              audioRef.current?.playDetentClick(1.18);
              updateBrowserState(goForwardActiveTab);
            }}
            onReload={() => {
              audioRef.current?.playDetentClick(1.14);
              updateBrowserState(reloadActiveTab);
            }}
            onHome={() => {
              audioRef.current?.playDetentClick(1.1);
              updateBrowserState(goHomeActiveTab);
            }}
            onNewTab={(url) => {
              audioRef.current?.playDetentClick(1.22);
              updateBrowserState((prev) => openNewBrowserTab(prev, url));
            }}
            onDuplicateTab={() => {
              audioRef.current?.playDetentClick(1.18);
              updateBrowserState(duplicateActiveBrowserTab);
            }}
            onSwitchTab={(tabId) => {
              audioRef.current?.playDetentClick(1.12);
              updateBrowserState((prev) => switchBrowserTab(prev, tabId));
            }}
            onCloseTab={(tabId) => {
              audioRef.current?.playDetentClick(0.88);
              updateBrowserState((prev) => closeBrowserTab(prev, tabId));
            }}
            onToggleBookmark={() => {
              audioRef.current?.playDetentClick(1.24);
              updateBrowserState(toggleBookmarkForActiveTab);
            }}
            onAddBookmark={(title: string, url: string, folder: BrowserBookmark['folder']) => {
              audioRef.current?.playDetentClick(1.24);
              updateBrowserState((prev) => addBrowserBookmark(prev, title, url, folder));
            }}
            onRemoveBookmark={(id) => {
              audioRef.current?.playDetentClick(0.88);
              updateBrowserState((prev) => removeBrowserBookmark(prev, id));
            }}
            onSaveSnapshot={() => {
              audioRef.current?.playDetentClick(1.28);
              updateBrowserState(saveActivePageSnapshot);
            }}
            onToggleShield={(key) => {
              audioRef.current?.playDetentClick(1.16);
              updateBrowserState((prev) => toggleBrowserShieldOption(prev, key));
            }}
            onClearHistory={() => {
              audioRef.current?.playDetentClick(0.86);
              updateBrowserState(clearBrowserHistory);
            }}
            onClearDownloads={() => {
              audioRef.current?.playDetentClick(0.86);
              updateBrowserState(clearBrowserDownloads);
            }}
            onUpdateSettings={(patch: {
              homepage?: string;
              defaultSearchEngine?: BrowserSearchEngine;
            }) => {
              audioRef.current?.playDetentClick(1.2);
              updateBrowserState((prev) => updateBrowserSettings(prev, patch));
            }}
            onResetDefaults={() => {
              audioRef.current?.playDetentClick(0.82);
              updateBrowserState(() => createInitialBrowserState());
            }}
          />
        )}

      {/* 100% Read-Only Agent Studio CRT Display projected strictly inside the Main CRT */}
      {state.power && !introActive && isAgentMode && (
        <AgentStudioDisplay
          rect={screenRects?.mainScreen ?? null}
          state={state}
          agent={agentStudio}
        />
      )}

      {/* Full-Screen CRT Crypt Setup & Tool Input Box Controller projected cleanly inside the Main CRT */}
      {state.power && (state.cryptSetupOpen || state.settingsOpen) && (
        <SettingsLoginFlyout
          rect={screenRects?.mainScreen ?? null}
          authUser={state.authUser}
          agent={agentStudio}
          isAgentMode={isAgentMode}
          activeToolId={activeAgentTool.id}
          requestedTab={requestedSettingsTab}
          cryptSetupOpen={state.cryptSetupOpen}
          cryptSetupMode={state.cryptSetupMode}
          settingsInputsActive={state.settingsOpen}
          selectedAlgIndex={state.agentHashAlgIndex}
          cryptActionsRef={cryptActionsRef}
          audioEnabled={state.audioEnabled}
          talkBackEnabled={state.talkBackEnabled}
          epubChannels={epubChannels}
          epubImportedBooks={epubImportedBooks}
          epubLibraryFocus={epubSettingsPanelFocus}
          onSetEpubLibraryFocus={setEpubSettingsPanelFocus}
          onImportEpubFile={handleImportEpubFile}
          onCreateEpubChannel={handleCreateCustomEpubChannel}
          onLinkAppToEpubChannel={handleLinkAppToEpubChannel}
          onDeleteImportedEpubBook={handleDeleteImportedEpubBook}
          onOpenBookInCrtReader={handleOpenImportedBookOnCrt}
          onChangeCryptSetupMode={(mode) => dispatch({ type: 'SET_CRYPT_SETUP_MODE', mode })}
          onChangeHashAlgIndex={(index) => dispatch({ type: 'SET_AGENT_HASH_ALG_INDEX', index })}
          onOpenCryptSetup={() => {
            setEpubSettingsPanelFocus(false);
            dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: true });
          }}
          onProvisionVault={handleProvisionVault}
          onSignOut={handleSignOut}
          onOpenAgentStudio={handleOpenAgentFromSettings}
          onExitToHome={() => {
            setEpubSettingsPanelFocus(false);
            dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
            dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
            dispatch({ type: 'SET_WORKSTATION_MODE', mode: 'low-sensory' });
            setIntroActive(true);
            setIntroPlaying(false);
          }}
          onToggleTalkBack={handleToggleTalkBack}
          onToggleAudio={handleToggleAudio}
          onClose={() => {
            setEpubSettingsPanelFocus(false);
            dispatch({ type: 'SET_CRYPT_SETUP_OPEN', open: false });
            dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
          }}
        />
      )}

      {/* Interactive Mini Keyboard projected strictly over the Top-Right Mini CRT (removed in VΛULT) */}
      {state.power && state.keyboardOpen && !isAgentMode && (
        <MiniKeyboardOverlay
          rect={screenRects?.miniScreen ?? null}
          text={state.customText}
          accentHex={activePalette.primaryHex}
          targetHint="TYPE TEXT FOR CRT..."
          onKeyChar={handleMiniKeyChar}
          onBackspace={handleMiniBackspace}
          onClear={handleMiniClear}
          onClose={() => dispatch({ type: 'SET_KEYBOARD_OPEN', open: false })}
        />
      )}

      <HardwareOverlay
        rects={controlRects}
        state={state}
        introActive={introActive}
        introPlaying={introPlaying}
        agentActiveFieldLabel={agentStudio.activeField.label}
        agentDimmerALabel={(() => {
          const tid = activeAgentTool.id;
          if (tid === 'vault-databank' || tid === 'vault-low-sensory') {
            const asset =
              agentStudio.dataBankMetrics.topAssets[agentStudio.selectedDataBankAssetIdx];
            return `Highlight Asset (${asset?.id ?? '#AV-01'})`;
          }
          if (tid === 'vault-calculator') {
            return `Coupling K (${agentStudio.couplingK.toFixed(2)})`;
          }
          if (tid === 'vault-contract') {
            return `Template (${agentStudio.selectedTemplate.code})`;
          }
          if (tid === 'erp-dashboard' || tid === 'erp-sales' || tid === 'erp-liquidity') {
            const pt = agentStudio.erpMetrics.monthlySales[agentStudio.erpSelectedMonthIdx];
            return `Month Focus (${pt?.month ?? 'Mar-23'})`;
          }
          if (tid === 'erp-income') {
            const row = agentStudio.erpMetrics.incomeExpenses[agentStudio.selectedIncomeRowIdx];
            return `Account Row (${row?.accountClass ?? 'Gross sales'})`;
          }
          if (tid.startsWith('erp-')) {
            return `Project (${agentStudio.selectedErpProject?.code ?? 'None'})`;
          }
          if (tid === 'lib-dashboard') {
            const top = agentStudio.libraryMetrics.top10Books[agentStudio.selectedBookTopIdx];
            return `Popular Book (#${agentStudio.selectedBookTopIdx + 1} ${top?.title ?? ''})`;
          }
          if (tid.startsWith('lib-')) {
            return `${activeAgentTool.dimmerALabel} (${Math.round(state.agentDimmerA * 100)}%)`;
          }
          if (tid.startsWith('crm-')) {
            return `Contact (${agentStudio.selectedCrmContact?.name ?? 'None'})`;
          }
          if (tid === 'reg-domains') {
            return `Cache TTL (${agentStudio.registrarLiveCacheTtlSec}s) · Scroll (${agentStudio.registrarScrollPct}%)`;
          }
          if (tid === 'reg-deploy') {
            return `Parent Hash Depth (${agentStudio.registrarLiveParentDepth} blk) · Scroll (${agentStudio.registrarScrollPct}%)`;
          }
          if (tid.startsWith('reg-')) {
            return `Document Scroll (${agentStudio.registrarScrollPct}%) · ${agentStudio.selectedRegistrarDomain.domain}`;
          }
          if (tid.startsWith('host-')) {
            return `Site (${agentStudio.selectedHostingSite?.domain ?? 'None'})`;
          }
          return `${activeAgentTool.dimmerALabel} (${Math.round(state.agentDimmerA * 100)}%)`;
        })()}
        agentDimmerBLabel={(() => {
          const tid = activeAgentTool.id;
          if (tid === 'reg-domains') {
            return `Bot-Budget Limit (${agentStudio.registrarLiveBotBudget} req/m) · Zoom (${Math.round(agentStudio.registrarZoomScale * 100)}%)`;
          }
          if (tid.startsWith('reg-')) {
            return `Viewport Zoom (${Math.round(agentStudio.registrarZoomScale * 100)}%)`;
          }
          if (tid === 'vault-databank' || tid === 'vault-low-sensory') {
            return `Currency Lens (${agentStudio.dataBankLens})`;
          }
          if (tid === 'vault-calculator') {
            return `Noise Gamma (${agentStudio.noiseGamma.toFixed(3)})`;
          }
          if (
            tid === 'erp-dashboard' ||
            tid === 'erp-sales' ||
            tid === 'erp-liquidity' ||
            tid === 'erp-income'
          ) {
            return `Scenario (${agentStudio.erpScenario})`;
          }
          if (tid.startsWith('erp-')) {
            return `Phase Filter (${agentStudio.erpPhaseFilter})`;
          }
          if (tid === 'lib-members') {
            return `Member Filter (${agentStudio.libraryMemberFilter})`;
          }
          if (tid.startsWith('lib-')) {
            return `Catalog Filter (${agentStudio.libraryFilter})`;
          }
          if (tid.startsWith('crm-')) {
            return `Stage Filter (${agentStudio.crmStageFilter})`;
          }
          if (tid.startsWith('host-')) {
            return `Env Filter (${agentStudio.hostingEnvFilter})`;
          }
          if (tid === 'vault-ledger') {
            return `Category (${agentStudio.ledgerFilterCategory})`;
          }
          if (tid === 'vault-crypt') {
            return `Artifact Kind (${agentStudio.cryptFilterKind})`;
          }
          if (tid.startsWith('sig-2fa') || tid.startsWith('key-')) {
            return `Seed (${state.agentSecretRevealed ? 'Revealed' : 'Masked'})`;
          }
          return `Cipher (${agentStudio.activeHashAlg})`;
        })()}
        cameraActive={agentStudio.cameraActive}
        simRunning={agentStudio.simRunning}
        registrarTrustDegraded={!agentStudio.registrarRouting.localCaTrusted}
        registrarPendingRevocation={Boolean(agentStudio.pendingRevocation)}
        onStepMainDial={handleStepMainDial}
        onSetMainDialPosition={handleSetMainDialPosition}
        onNextTool={handleNextTool}
        onPrevTool={handlePrevTool}
        onSetTool={handleSetTool}
        onSetDimmerA={handleSetDimmerA}
        onSetDimmerB={handleSetDimmerB}
        onToggleGlobalStudio={handleToggleGlobalStudio}
        onToggleAgentStudio={handleToggleAgentStudio}
        onPushToTalk={handleTriggerCopilotVoiceCommand}
        onToggleVaultAudioMute={handleToggleVaultAudioMute}
        onExecuteVaultStep={handleExecuteVaultStep}
        onRewind={handleRewind}
        onPlay={handlePlay}
        onForward={handleForward}
        onToggleAudio={handleToggleAudio}
        onPause={handlePause}
        onReplay={handleReplayIntro}
        onPressStudioButton={handlePressStudioButton}
        onButtonPressVisual={handleButtonPressVisual}
        onStepCryptInputFocus={handleStepCryptInputFocus}
        onRollCryptEntropy={handleRollCryptEntropy}
        onToggleCryptRevealSeed={handleToggleCryptRevealSeed}
        onToggleSettingsInputs={handleToggleSettingsInputs}
      />

      {contextError && (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070c]/95 p-6 text-center"
        >
          <div className="max-w-md border border-slate-700 bg-slate-900 px-6 py-5">
            <p className="text-lg font-semibold tracking-wide text-slate-100">
              ΛV PRIME Display Signal Lost
            </p>
            <p className="mt-2 text-sm text-slate-400">{contextError}</p>
          </div>
        </div>
      )}
    </main>
  );
}
