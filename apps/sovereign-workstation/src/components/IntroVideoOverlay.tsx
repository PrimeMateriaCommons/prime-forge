import React from 'react';
import { BookOpen, ChevronLeft, ChevronRight, FolderPlus, Volume2 } from 'lucide-react';
import type { EpubChannelGuideChannelEntry } from '../tv/epubLibraryStore';
import {
  formatRetroTimecode,
  getActiveIntroChapter,
  getBroadcastChannelDeck,
  getBroadcastSegment,
  getIntroSlideAtTime,
} from '../tv/introVideoData';
import { getActiveDeviceCmsConfig } from '../signatures/cmsSovereignStore';
import type { ScreenRect } from '../tv/tvScene';

interface IntroVideoOverlayProps {
  rect: ScreenRect | null;
  timeSec: number;
  playing: boolean;
  hasStarted: boolean;
  captionsVisible: boolean;
  channelIndex?: number;
  segmentIndex?: number;
  pageScroll?: number;
  zoomScale?: number;
  glitchLevel?: number;
  onSelectChapter: (chapter: number) => void;
  onSelectSegment?: (segmentIndex: number) => void;
  // Document Library (Channel 01) 2D EPUB Channel Guide & CRT Reader props
  epubChannelGrid?: readonly EpubChannelGuideChannelEntry[];
  epubSelectedChannelIndex?: number;
  epubSelectedSegmentIndex?: number;
  epubReaderOpen?: boolean;
  onSelectEpubChannel?: (channelIndex: number, segmentIndex?: number) => void;
  onSelectEpubSegment?: (segmentIndex: number, channelIndex?: number) => void;
  onOpenEpubReader?: (channelIndex?: number, segmentIndex?: number) => void;
  onCloseEpubReader?: () => void;
  onOpenEpubLibrarySettings?: () => void;
}

/**
 * Retro CRT Broadcast Video overlay projected strictly inside the Main CRT
 * aperture. Supports all 7 default-view broadcast channels (0 Down Welcome Intro,
 * 1 Document Library EPUB Channel Guide & Reader, 2 Privacy Policy, 3 Terms of Service,
 * 4 Disclaimer, 5 About Us, 6 Contact & Community).
 */
export function IntroVideoOverlay({
  rect,
  timeSec,
  playing,
  hasStarted,
  captionsVisible,
  channelIndex = 0,
  segmentIndex = 0,
  pageScroll = 0,
  zoomScale = 1,
  glitchLevel = 0,
  onSelectChapter,
  onSelectSegment,
  epubChannelGrid = [],
  epubSelectedChannelIndex = 0,
  epubSelectedSegmentIndex = 0,
  epubReaderOpen = false,
  onSelectEpubChannel,
  onSelectEpubSegment,
  onOpenEpubReader,
  onCloseEpubReader,
  onOpenEpubLibrarySettings,
}: IntroVideoOverlayProps) {
  if (!rect) return null;

  const deviceCms = getActiveDeviceCmsConfig();
  const deck = getBroadcastChannelDeck(channelIndex);
  const activeSegment = getBroadcastSegment(channelIndex, segmentIndex);
  const snap = getIntroSlideAtTime(timeSec, channelIndex, segmentIndex);
  const slide = snap.slide;
  const activeChapter = getActiveIntroChapter(hasStarted, timeSec, channelIndex, segmentIndex);
  const compact = rect.width < 580 || rect.height < 420;
  const ultraCompact = rect.width < 440;
  const crtWidthScale = Math.max(0.56, Math.min(1, rect.width / 820));
  const g = Math.max(0, Math.min(1, (glitchLevel - 0.04) / 0.96));
  const chromaPx = (g * 5.5).toFixed(2);
  const glitchShadow =
    g > 0.02
      ? `${chromaPx}px 0 rgba(244, 63, 94, ${(0.35 + g * 0.55).toFixed(2)}), -${chromaPx}px 0 rgba(56, 189, 248, ${(0.35 + g * 0.55).toFixed(2)})`
      : undefined;

  const clampedScroll = Math.max(0, Math.min(1, pageScroll));
  const clampedZoom = Math.max(1, Math.min(1.6, zoomScale));
  const cardTransform =
    clampedScroll > 0.005 || clampedZoom > 1.005
      ? `translateY(${Math.round(-clampedScroll * 52)}px) scale(${clampedZoom.toFixed(3)})`
      : undefined;

  // ==========================================================================
  // CHANNEL 01: DOCUMENT LIBRARY — 2D EPUB CHANNEL GUIDE & CRT EPUB READER
  // ==========================================================================
  if (channelIndex === 1 && epubChannelGrid.length > 0) {
    const safeChannelIdx =
      ((Math.trunc(epubSelectedChannelIndex) % epubChannelGrid.length) +
        epubChannelGrid.length) %
      epubChannelGrid.length;
    const selectedChannelEntry = epubChannelGrid[safeChannelIdx] ?? epubChannelGrid[0];
    const activeChannel = selectedChannelEntry.channel;
    const activeSegments = selectedChannelEntry.segments;
    const segCount = Math.max(1, activeSegments.length);
    const safeSegmentIdx =
      ((Math.trunc(epubSelectedSegmentIndex) % segCount) + segCount) % segCount;
    const activeSegmentSlot = activeSegments[safeSegmentIdx] ?? activeSegments[0];
    const activeBook = activeSegmentSlot.book;
    const activeEpubChapter = activeSegmentSlot.chapter;

    const readerScrollOffsetPx = Math.round(-clampedScroll * 180);
    const guideScrollOffsetPx = Math.round(-clampedScroll * 135);

    return (
      <div
        data-testid="intro-video-overlay"
        data-channel-index={deck.channelIndex}
        data-channel-id={deck.id}
        data-epub-mode={epubReaderOpen ? 'reader' : 'guide'}
        data-epub-channel-index={safeChannelIdx}
        data-epub-channel-callsign={activeChannel.callSign}
        data-epub-segment-index={safeSegmentIdx}
        data-epub-segment-slot={activeSegmentSlot.slotCode}
        data-epub-book-id={activeBook.id}
        data-epub-chapter={activeSegmentSlot.chapterIndexInBook + 1}
        data-intro-phase={epubReaderOpen ? (playing ? 'playing' : 'paused') : 'guide'}
        data-slide-number={activeChapter}
        data-page-scroll={Math.round(clampedScroll * 100)}
        data-zoom-scale={Math.round(clampedZoom * 100)}
        data-glitch-level={Math.round(glitchLevel * 100)}
        style={{
          left: `${rect.left}px`,
          top: `${rect.top}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          textShadow: glitchShadow,
        }}
        className="pointer-events-none fixed z-20 flex flex-col justify-between overflow-hidden rounded-xl bg-[#050913]/92 select-none"
      >
        {/* Top CRT Document Library Broadcast Header */}
        <div className="pointer-events-auto flex shrink-0 items-center justify-between gap-3 border-b border-slate-800/90 bg-[#060b16]/95 px-4 py-2.5">
          <div className="min-w-0 flex items-center gap-2 text-xs text-slate-300">
            <span className="font-mono font-semibold tracking-wider text-sky-400 tabular-nums">
              {activeChannel.callSign}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="truncate font-semibold text-slate-100">
              {epubReaderOpen
                ? `${activeBook.title} (${activeBook.epubFileName})`
                : `${deviceCms.identity.epubGuideHeadline} · ${activeChannel.name}`}
            </span>
            {activeChannel.linkedApp && (
              <>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span
                  data-testid="epub-header-linked-app"
                  className="font-mono text-[11px] font-semibold text-amber-300"
                >
                  APP: {activeChannel.linkedApp.name.toUpperCase()}
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="hidden truncate font-mono text-sky-300 sm:inline tabular-nums">
              {activeSegmentSlot.slotCode} / SEG {String(segCount).padStart(2, '0')}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {epubReaderOpen ? (
              <button
                type="button"
                data-testid="epub-reader-back-to-guide-btn"
                onClick={() => onCloseEpubReader?.()}
                className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 font-mono text-[11px] font-medium text-sky-200 transition-colors hover:bg-sky-500/25 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Channel Guide</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="epub-open-library-settings-btn"
                onClick={() => onOpenEpubLibrarySettings?.()}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-200 transition-colors hover:bg-emerald-500/25 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>Create Channel / Link App / .epub</span>
              </button>
            )}
          </div>
        </div>

        {/* Center Stage: Mode A = Full-Width 2D EPUB Channel Guide Grid (Zero Right Window, Zero Scrollbars) | Mode B = CRT EPUB Book Reader */}
        {!epubReaderOpen ? (
          <div
            data-testid="epub-channel-guide"
            className="pointer-events-auto flex min-h-0 flex-1 flex-col overflow-hidden p-3.5"
          >
            <div className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-lg border border-slate-800/90 bg-[#080e1c]/95 p-3">
              {/* Guide Column Headers: Channels (Left) vs Horizontal Segment Slots replacing Time Slots (Right) */}
              <div className="grid shrink-0 grid-cols-12 items-center gap-2 border-b border-slate-800/90 pb-2 text-[10.5px] font-mono text-slate-400">
                <div className="col-span-3 flex items-center justify-between pr-1">
                  <span className="font-semibold text-slate-200">CHANNEL (RIGHT KNOB)</span>
                  <span className="text-sky-400 tabular-nums">CW ▼ / CCW ▲</span>
                </div>
                <div className="col-span-9 flex items-center justify-between border-l border-slate-800/80 pl-2.5">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-semibold text-slate-200">
                      CHANNEL SEGMENTS (CHAPTERS REPLACE TIME SLOTS)
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span
                      data-testid="epub-guide-selected-title"
                      className="truncate font-sans text-xs font-semibold text-sky-200"
                    >
                      {activeEpubChapter.title}
                    </span>
                  </div>
                  <span
                    data-testid="epub-guide-selected-segment"
                    className="shrink-0 text-amber-300 tabular-nums"
                  >
                    ◄ REV / FWD ► · {activeSegmentSlot.slotCode}
                  </span>
                </div>
              </div>

              {/* 2D Channel Rows + Horizontal Segment Tracks (Zero Scrollbars) */}
              <div className="my-2 flex-1 overflow-hidden">
                <div
                  style={{
                    transform: `translateY(${guideScrollOffsetPx - Math.max(0, safeChannelIdx - 2) * 76}px) scale(${clampedZoom.toFixed(3)})`,
                    transformOrigin: 'top left',
                  }}
                  className="space-y-1.5 transition-transform duration-150"
                >
                  {epubChannelGrid.map((entry) => {
                    const isChannelSelected = entry.channelIndex === safeChannelIdx;
                    const rowActiveSegIdx = isChannelSelected ? safeSegmentIdx : 0;
                    const horizontalShiftPx = Math.max(0, rowActiveSegIdx - 1) * 196;

                    return (
                      <div
                        key={entry.channel.id}
                        data-testid={`epub-guide-channel-${entry.channel.channelNumber}`}
                        data-selected={isChannelSelected ? 'true' : 'false'}
                        data-linked-app={entry.channel.linkedApp?.name ?? ''}
                        className={`grid grid-cols-12 items-stretch gap-2 rounded-md border p-1.5 transition-colors ${
                          isChannelSelected
                            ? 'border-sky-400/75 bg-sky-500/12'
                            : 'border-slate-800/80 bg-[#0a1020]/75 hover:border-slate-700'
                        }`}
                      >
                        {/* Left Column (3 cols): Genre Channel Call-Sign, Linked App & Taxonomy */}
                        <button
                          type="button"
                          data-testid={`epub-guide-channel-btn-${entry.channelIndex}`}
                          onClick={() => onSelectEpubChannel?.(entry.channelIndex, 0)}
                          className="col-span-3 flex flex-col justify-between rounded px-2 py-1 text-left cursor-pointer"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1.5">
                              <span
                                style={{ color: entry.channel.accentHex }}
                                className="font-mono text-xs font-bold tracking-wider tabular-nums"
                              >
                                {entry.channel.callSign}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                                {entry.channel.linkedApp
                                  ? `APP: ${entry.channel.linkedApp.name}`
                                  : `${entry.segments.length} seg`}
                              </span>
                            </div>
                            <div className="mt-0.5 line-clamp-1 text-xs font-semibold text-slate-100">
                              {entry.channel.name}
                            </div>
                          </div>
                          <div className="mt-1 truncate font-mono text-[9.5px] text-slate-400">
                            {entry.channel.linkedApp
                              ? `${entry.channel.linkedApp.url} · ${entry.channel.taxonomyPath}`
                              : entry.channel.taxonomyPath}
                          </div>
                        </button>

                        {/* Right Column (9 cols): Horizontal Channel Segments (Zero Scrollbars, Glides with ◄ / ►) */}
                        <div className="col-span-9 overflow-hidden border-l border-slate-800/80 pl-2 py-0.5">
                          <div
                            style={
                              horizontalShiftPx > 0
                                ? { transform: `translateX(-${horizontalShiftPx}px)` }
                                : undefined
                            }
                            className="flex items-stretch gap-1.5 transition-transform duration-150"
                          >
                            {entry.segments.map((seg) => {
                              const isSegmentSelected =
                                isChannelSelected && seg.segmentIndex === rowActiveSegIdx;
                              return (
                                <button
                                  key={`${seg.book.id}-ch-${seg.chapterIndexInBook}`}
                                  type="button"
                                  data-testid={`epub-guide-segment-${entry.channelIndex}-${seg.segmentIndex}`}
                                  data-selected={isSegmentSelected ? 'true' : 'false'}
                                  aria-current={isSegmentSelected ? 'true' : undefined}
                                  onClick={() => {
                                    if (isSegmentSelected) {
                                      onOpenEpubReader?.(entry.channelIndex, seg.segmentIndex);
                                    } else {
                                      onSelectEpubSegment?.(seg.segmentIndex, entry.channelIndex);
                                    }
                                  }}
                                  className={`flex w-[190px] flex-col justify-between rounded border px-2.5 py-1.5 text-left transition-colors cursor-pointer shrink-0 ${
                                    isSegmentSelected
                                      ? 'border-amber-400/85 bg-amber-500/18 text-slate-50 shadow-[0_0_12px_rgba(245,158,11,0.18)]'
                                      : isChannelSelected
                                        ? 'border-slate-700/90 bg-[#0d172e]/90 text-slate-200 hover:border-sky-400/60'
                                        : 'border-slate-800/70 bg-[#080e1c]/75 text-slate-300 hover:border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5 font-mono text-[10px]">
                                    <span
                                      className={`font-bold tabular-nums ${
                                        isSegmentSelected ? 'text-amber-300' : 'text-sky-400'
                                      }`}
                                    >
                                      {seg.slotCode}
                                    </span>
                                    <span
                                      className={`truncate text-[9.5px] ${
                                        isSegmentSelected
                                          ? 'font-semibold text-emerald-300'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {isSegmentSelected
                                        ? seg.linkedApp
                                          ? `▶ ${seg.linkedApp.name.toUpperCase()}`
                                          : '▶ PLAY'
                                        : seg.linkedApp
                                          ? seg.linkedApp.name
                                          : seg.book.epubFileName}
                                    </span>
                                  </div>
                                  <div className="mt-1 line-clamp-1 text-xs font-semibold text-slate-100">
                                    {seg.chapter.title}
                                  </div>
                                  <div className="mt-0.5 truncate text-[10px] text-slate-400">
                                    {seg.linkedApp
                                      ? seg.appStreamUrl || seg.linkedApp.url
                                      : seg.book.title}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between border-t border-slate-800/80 pt-1.5 font-mono text-[10px] text-slate-400">
                <span>Right Knob: CW ▼ Down / CCW ▲ Up Channel List · Settings [⚙]: Create Channels &amp; Link Apps</span>
                <span>Reverse [◄] / Forward [►]: Horizontal Segments · Play [▶]: Open EPUB / Linked App</span>
              </div>
            </div>
          </div>
        ) : (
          /* Mode B: Full CRT EPUB Book Reader & Linked App Broadcast Deck */
          <div
            data-testid="epub-crt-reader"
            className="pointer-events-auto flex min-h-0 flex-1 flex-col justify-between overflow-hidden p-4"
          >
            <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col justify-between overflow-hidden rounded-lg border border-slate-800/90 bg-[#080e1c]/95 p-5">
              {/* Chapter Header & Unboxed Metadata */}
              <div className="shrink-0 border-b border-slate-800/90 pb-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-mono font-semibold text-sky-400 tabular-nums">
                      {activeChannel.callSign}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-amber-300 tabular-nums">
                      {activeSegmentSlot.slotCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{activeBook.title}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-300">{activeBook.epubFileName}</span>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-emerald-300 tabular-nums">
                    {activeSegmentSlot.linkedApp
                      ? `▶ LINKED APP: ${activeSegmentSlot.linkedApp.name.toUpperCase()}`
                      : playing
                        ? '▶ NARRATING EPUB'
                        : '❚❚ READER PAUSED'}
                  </span>
                </div>

                <h2
                  data-testid="epub-reader-chapter-title"
                  className="mt-1.5 text-balance text-lg font-bold tracking-tight text-slate-50 sm:text-xl"
                >
                  {activeEpubChapter.title}
                </h2>

                <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                  <span>{activeBook.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeBook.taxonomyTags}</span>
                </div>

                {activeSegmentSlot.linkedApp && (
                  <div
                    data-testid="epub-linked-app-banner"
                    className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500/45 bg-amber-500/12 px-3 py-2 text-xs text-amber-100"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-amber-300">
                        {activeSegmentSlot.linkedApp.name}
                      </span>
                      <span className="mx-1.5 text-slate-500">·</span>
                      <span className="font-mono text-[11px] text-sky-300">
                        {activeSegmentSlot.appStreamUrl || activeSegmentSlot.linkedApp.url}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      CRT APP TUNER LOCKED · {activeSegmentSlot.slotCode}
                    </span>
                  </div>
                )}
              </div>

              {/* Scrollable & Zoomable EPUB Chapter Prose */}
              <div className="my-3 flex-1 overflow-y-auto pr-2">
                <div
                  data-testid="epub-reader-prose"
                  style={{
                    transform:
                      readerScrollOffsetPx !== 0 || clampedZoom > 1.005
                        ? `translateY(${readerScrollOffsetPx}px) scale(${clampedZoom.toFixed(3)})`
                        : undefined,
                    transformOrigin: 'top left',
                  }}
                  className="max-w-3xl space-y-3.5 text-sm leading-relaxed text-slate-100 transition-transform duration-100 sm:text-base"
                >
                  {activeEpubChapter.paragraphs.map((para, pIdx) => (
                    <p key={pIdx} className="text-pretty leading-relaxed text-slate-200">
                      {para}
                    </p>
                  ))}
                </div>
              </div>

              {/* Reader Segment Controls & Dimmer Readout */}
              <div className="shrink-0 border-t border-slate-800/90 pt-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="epub-reader-prev-chapter-btn"
                      onClick={() =>
                        onSelectEpubSegment?.(safeSegmentIdx - 1, safeChannelIdx)
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0b1325] px-2.5 py-1 font-mono text-xs text-slate-200 hover:border-sky-400 cursor-pointer whitespace-nowrap"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Prev Segment [◄]</span>
                    </button>
                    <button
                      type="button"
                      data-testid="epub-reader-next-chapter-btn"
                      onClick={() =>
                        onSelectEpubSegment?.(safeSegmentIdx + 1, safeChannelIdx)
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0b1325] px-2.5 py-1 font-mono text-xs text-slate-200 hover:border-sky-400 cursor-pointer whitespace-nowrap"
                    >
                      <span>Next Segment [►]</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="hidden items-center gap-2 font-mono text-[11px] text-slate-400 sm:flex">
                    <BookOpen className="h-3.5 w-3.5 text-sky-400" />
                    <span>
                      Right Knob: Switch Channel (CW ▼ / CCW ▲) · Dimmer A: Scroll ({Math.round(clampedScroll * 100)}%) · Dimmer B: Zoom ({Math.round(clampedZoom * 100)}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Interactive Bar for Channel 01 */}
        <div className="pointer-events-auto shrink-0 border-t border-slate-800/90 bg-[#04070e]/95 px-5 py-2.5">
          <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-slate-400 tabular-nums">
            <div className="flex items-center gap-2 truncate">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span className="truncate text-slate-200">
                {epubReaderOpen
                  ? activeEpubChapter.narrationText
                  : `${activeChannel.callSign} (${activeSegmentSlot.slotCode}: ${activeEpubChapter.title}) — Right Knob selects Channel (CW ▼ / CCW ▲) · Arrows (◄ / ►) scroll Segments · Settings [⚙] creates Channels & links Apps`}
              </span>
            </div>
            <span className="shrink-0 text-sky-300">
              {`${activeChannel.callSign} · ${activeSegmentSlot.slotCode}/${String(
                segCount,
              ).padStart(2, '0')}`}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="intro-video-overlay"
      data-channel-index={deck.channelIndex}
      data-channel-id={deck.id}
      data-segment-index={activeSegment.segmentIndex}
      data-segment-slot={activeSegment.slotCode}
      data-intro-phase={!hasStarted ? 'welcome' : playing ? 'playing' : 'paused'}
      data-slide-number={activeChapter}
      data-page-scroll={Math.round(clampedScroll * 100)}
      data-zoom-scale={Math.round(clampedZoom * 100)}
      data-glitch-level={Math.round(glitchLevel * 100)}
      style={{
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        textShadow: glitchShadow,
      }}
      className="pointer-events-none fixed z-20 flex flex-col justify-between overflow-hidden rounded-xl select-none"
    >
      {/* Top Broadcast Readout Bar (Zero On-Screen Transport Buttons) */}
      <div
        className={`flex items-center justify-between gap-2 bg-gradient-to-b from-[#04070e]/90 via-[#04070e]/55 to-transparent ${
          ultraCompact ? 'px-3 pt-2.5 pb-4' : compact ? 'px-4 pt-3 pb-5' : 'px-5 pt-4 pb-6'
        }`}
      >
        <div
          className={`min-w-0 flex items-center gap-2 text-slate-300 ${
            ultraCompact ? 'text-[10px]' : 'text-xs'
          }`}
        >
          <span
            className="font-mono-tabular font-semibold tracking-wider shrink-0"
            style={{ color: deviceCms.identity.defaultAccentHex }}
          >
            {`${deviceCms.identity.stationCallSign} · ${activeSegment.slotCode}/${String(deck.segments.length).padStart(2, '0')} · ${String(activeChapter).padStart(2, '0')}/${String(activeSegment.slides.length).padStart(2, '0')}`}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="truncate font-medium tracking-wide text-slate-100">
            {hasStarted
              ? slide.title
              : deck.channelIndex === 0
                ? activeSegment.headerTitle
                : `CH ${deck.knobLabel} — ${activeSegment.shortTitle}`}
          </span>
        </div>

        <span
          className={`shrink-0 font-mono-tabular text-slate-400 ${
            ultraCompact ? 'text-[10px]' : 'text-xs'
          }`}
        >
          {formatRetroTimecode(hasStarted ? timeSec : 0).slice(0, 5)} /{' '}
          {formatRetroTimecode(activeSegment.totalDurationSec).slice(0, 5)}
        </span>
      </div>

      {/* Center Stage: Segment Title Screen (Chapter 00) */}
      {!hasStarted ? (
        <div
          data-testid="intro-welcome-screen"
          className={`flex flex-1 flex-col items-center justify-center text-center ${
            ultraCompact ? 'px-3' : compact ? 'px-4' : 'px-6'
          }`}
        >
          <div
            style={cardTransform ? { transform: cardTransform } : undefined}
            className={`pointer-events-auto w-full max-w-xl rounded-xl border border-white/12 bg-[#060b16]/82 shadow-[0_20px_60px_rgba(0,0,0,0.72)] backdrop-blur-md transition-transform duration-100 ${
              ultraCompact ? 'px-4 py-4' : compact ? 'px-5 py-5' : 'px-8 py-7'
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 tracking-wider text-sky-300/90 ${
                ultraCompact ? 'text-[10px]' : 'text-xs'
              }`}
            >
              <span className="font-mono-tabular font-semibold text-amber-300">
                {`${activeSegment.slotCode} / ${String(deck.segments.length).padStart(2, '0')}`}
              </span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span className="font-mono-tabular">{activeSegment.welcomeKicker}</span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span className="font-mono-tabular text-slate-300">
                {`${activeSegment.slides.length} Scenes`}
              </span>
            </div>

            <h1
              className="mt-2.5 text-balance font-bold tracking-tight text-slate-50"
              style={{
                fontSize: `${(2.3 * crtWidthScale).toFixed(2)}rem`,
                lineHeight: 1.14,
              }}
            >
              {activeSegment.welcomeTitle}
            </h1>

            <p
              className="mt-2 leading-relaxed text-slate-300"
              style={{ fontSize: `${(0.98 * Math.max(0.76, crtWidthScale)).toFixed(2)}rem` }}
            >
              {activeSegment.welcomeSubtitle}
            </p>

            {deck.segments.length > 1 && (
              <div
                data-testid="intro-segment-strip"
                className={`mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-slate-800/80 pt-2.5 font-mono ${
                  ultraCompact ? 'text-[9.5px]' : 'text-[11px]'
                }`}
              >
                {deck.segments.map((seg) => {
                  const isCurrentSeg = seg.segmentIndex === activeSegment.segmentIndex;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      data-testid={`intro-segment-btn-${seg.segmentIndex}`}
                      aria-current={isCurrentSeg ? 'true' : undefined}
                      onClick={() => onSelectSegment?.(seg.segmentIndex)}
                      className={`border-b-2 pb-0.5 transition-colors cursor-pointer ${
                        isCurrentSeg
                          ? 'border-amber-400 font-semibold text-amber-300'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {`${seg.slotCode} ${seg.shortTitle}`}
                    </button>
                  );
                })}
                {!ultraCompact && (
                  <span className="text-slate-500">· ◄ REV / FWD ► SKIP SEGMENTS</span>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Bottom Headline, Narration Caption & Active Scene Bar (Scenes 00..0N within Active Segment) */}
      <div
        className={`bg-gradient-to-t from-[#04070e]/96 via-[#060b16]/90 to-transparent ${
          ultraCompact ? 'px-3 pt-4 pb-2.5' : compact ? 'px-4 pt-5 pb-3' : 'px-5 pt-6 pb-4'
        }`}
      >
        {hasStarted && (
          <div
            style={
              clampedScroll > 0.005
                ? { transform: `translateY(${Math.round(-clampedScroll * 28)}px)` }
                : undefined
            }
            className={`mx-auto max-w-3xl text-center transition-transform duration-100 ${
              ultraCompact ? 'mb-2' : 'mb-3.5'
            }`}
          >
            <h2
              data-testid="intro-onscreen-text"
              className="text-balance font-bold tracking-tight text-slate-50"
              style={{
                fontSize: `${(1.85 * Math.max(0.62, crtWidthScale)).toFixed(2)}rem`,
                lineHeight: 1.18,
              }}
            >
              {slide.onScreenText}
            </h2>

            {captionsVisible && (
              <p
                data-testid="intro-narration-caption"
                className="mx-auto mt-1.5 max-w-3xl text-pretty font-normal leading-snug text-slate-200/95"
                style={{
                  fontSize: `${(1.18 * Math.max(0.68, crtWidthScale)).toFixed(2)}rem`,
                }}
              >
                {slide.narration}
              </p>
            )}
          </div>
        )}

        {/* Active Interactive Scene Bar (Title 00 + Scenes 01..0N of Active Segment) */}
        <div
          data-testid="intro-scene-bar"
          style={{
            gridTemplateColumns: `repeat(${activeSegment.slides.length + 1}, minmax(0, 1fr))`,
          }}
          className={`pointer-events-auto grid ${ultraCompact ? 'gap-0.5' : 'gap-1.5'}`}
          role="group"
          aria-label={`${activeSegment.welcomeTitle} Scene Bar (0 to ${activeSegment.slides.length})`}
        >
          {/* Scene 00: Paused Segment Title Screen */}
          <button
            type="button"
            data-testid="intro-chapter-0"
            aria-label={`Title: ${activeSegment.welcomeTitle}`}
            aria-current={activeChapter === 0 ? 'step' : undefined}
            onClick={() => onSelectChapter(0)}
            className="group relative flex flex-col items-center justify-center gap-1 py-1 cursor-pointer"
          >
            <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800/95 transition-colors group-hover:bg-slate-700">
              <span
                style={{
                  width: '100%',
                  backgroundColor: activeChapter === 0 ? '#38bdf8' : '#64748b',
                }}
                className="block h-full rounded-full transition-all duration-150"
              />
            </span>
            <span
              className={`font-mono-tabular text-[10px] tracking-wider transition-colors ${
                activeChapter === 0
                  ? 'font-semibold text-sky-300'
                  : 'text-slate-500 group-hover:text-slate-300'
              }`}
            >
              00
            </span>
          </button>

          {/* Scenes 01..0N: Active Segment Scenes */}
          {activeSegment.slides.map((s) => {
            const fill = !hasStarted
              ? 0
              : s.index < snap.slideIndex
                ? 1
                : s.index === snap.slideIndex
                  ? snap.slideProgress
                  : 0;
            const isCurrent = hasStarted && s.index === snap.slideIndex;
            return (
              <button
                key={s.slideNumber}
                type="button"
                data-testid={`intro-chapter-${s.slideNumber}`}
                aria-label={`Scene ${s.slideNumber}: ${s.title}`}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => onSelectChapter(s.slideNumber)}
                className="group relative flex flex-col items-center justify-center gap-1 py-1 cursor-pointer"
              >
                <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800/95 transition-colors group-hover:bg-slate-700">
                  <span
                    style={{
                      width: `${Math.round(fill * 100)}%`,
                      backgroundColor: isCurrent ? slide.accentHex : '#64748b',
                    }}
                    className="block h-full rounded-full transition-all duration-150"
                  />
                </span>
                <span
                  className={`font-mono-tabular text-[10px] tracking-wider transition-colors ${
                    isCurrent
                      ? 'font-semibold text-sky-300'
                      : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                >
                  {String(s.slideNumber).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
