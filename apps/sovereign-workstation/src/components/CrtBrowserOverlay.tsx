import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Copy,
  Download,
  Globe,
  Home,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Server,
  Shield,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { ScreenRect } from '../tv/tvScene';
import {
  BROWSER_RIGHT_KNOB_TOOLS,
  SOVEREIGN_BUILTIN_PAGES,
  canActiveTabGoBack,
  canActiveTabGoForward,
  findSovereignPage,
  getActiveBrowserTab,
  getBrowserRightKnobTool,
  isUrlBookmarked,
  type BrowserBookmark,
  type BrowserSearchEngine,
  type CrtBrowserState,
} from '../tv/browserStore';

export interface CrtBrowserOverlayProps {
  rect: ScreenRect | null;
  browserState: CrtBrowserState;
  activeToolIndex: number;
  pageScroll: number;
  zoomScale: number;
  urlFocusTrigger: number;
  onSelectTool: (toolIndex: number) => void;
  onNavigate: (rawInput: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onHome: () => void;
  onNewTab: (url?: string) => void;
  onDuplicateTab: () => void;
  onSwitchTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onToggleBookmark: () => void;
  onAddBookmark: (title: string, url: string, folder: BrowserBookmark['folder']) => void;
  onRemoveBookmark: (id: string) => void;
  onSaveSnapshot: () => void;
  onToggleShield: (
    key: 'blockTrackers' | 'blockThirdPartyCookies' | 'httpsOnly' | 'maskUserAgent' | 'readerMode',
  ) => void;
  onClearHistory: () => void;
  onClearDownloads: () => void;
  onUpdateSettings: (patch: {
    homepage?: string;
    defaultSearchEngine?: BrowserSearchEngine;
  }) => void;
  onResetDefaults: () => void;
}

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '--:--:--';
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export const CrtBrowserOverlay: React.FC<CrtBrowserOverlayProps> = ({
  rect,
  browserState,
  activeToolIndex,
  pageScroll,
  zoomScale,
  urlFocusTrigger,
  onSelectTool,
  onNavigate,
  onBack,
  onForward,
  onReload,
  onHome,
  onNewTab,
  onDuplicateTab,
  onSwitchTab,
  onCloseTab,
  onToggleBookmark,
  onAddBookmark,
  onRemoveBookmark,
  onSaveSnapshot,
  onToggleShield,
  onClearHistory,
  onClearDownloads,
  onUpdateSettings,
  onResetDefaults,
}) => {
  const activeTab = getActiveBrowserTab(browserState);
  const activeTool = getBrowserRightKnobTool(activeToolIndex);
  const canGoBack = canActiveTabGoBack(browserState);
  const canGoForward = canActiveTabGoForward(browserState);
  const bookmarked = isUrlBookmarked(browserState, activeTab.url);
  const builtInPage = useMemo(() => findSovereignPage(activeTab.url), [activeTab.url]);
  const isAvProtocol = activeTab.url.startsWith('av://');

  const [addressDraft, setAddressDraft] = useState(activeTab.url);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkFolderFilter, setBookmarkFolderFilter] = useState<'All' | BrowserBookmark['folder']>('All');
  const [newBmTitle, setNewBmTitle] = useState('');
  const [newBmUrl, setNewBmUrl] = useState('');
  const [newBmFolder, setNewBmFolder] = useState<BrowserBookmark['folder']>('Operator');
  const [homepageDraft, setHomepageDraft] = useState(browserState.homepage);
  const [iframeLoadedNonce, setIframeLoadedNonce] = useState(-1);

  const addressInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAddressDraft(activeTab.url);
  }, [activeTab.id, activeTab.url]);

  useEffect(() => {
    setHomepageDraft(browserState.homepage);
  }, [browserState.homepage]);

  useEffect(() => {
    if (urlFocusTrigger > 0) {
      addressInputRef.current?.focus();
      addressInputRef.current?.select();
    }
  }, [urlFocusTrigger]);

  // Sync Dimmer A (0..1) directly to vertical scroll inside the active browser viewport
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    el.scrollTop = Math.round(maxScroll * Math.max(0, Math.min(1, pageScroll)));
  }, [pageScroll, activeTool.id, activeTab.id, activeTab.url]);

  const filteredBookmarks = useMemo(() => {
    if (bookmarkFolderFilter === 'All') return browserState.bookmarks;
    return browserState.bookmarks.filter((bm) => bm.folder === bookmarkFolderFilter);
  }, [browserState.bookmarks, bookmarkFolderFilter]);

  const instantMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pages = SOVEREIGN_BUILTIN_PAGES.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.url.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q),
    );
    const bms = browserState.bookmarks.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.url.toLowerCase().includes(q),
    );
    return { pages, bms };
  }, [searchQuery, browserState.bookmarks]);

  if (!rect || rect.width < 120 || rect.height < 90) return null;

  const isCompact = rect.width < 640;

  const openUrlInViewport = (url: string) => {
    onNavigate(url);
    if (activeTool.id !== 'browser-viewport') {
      onSelectTool(0);
    }
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressDraft.trim()) return;
    openUrlInViewport(addressDraft);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    openUrlInViewport(searchQuery);
  };

  const handleAddBookmarkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBmUrl.trim()) return;
    onAddBookmark(newBmTitle, newBmUrl, newBmFolder);
    setNewBmTitle('');
    setNewBmUrl('');
  };

  const handleHomepageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!homepageDraft.trim()) return;
    onUpdateSettings({ homepage: homepageDraft });
  };

  const frameStyle: React.CSSProperties = {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  };

  return (
    <div
      style={frameStyle}
      data-testid="crt-browser-overlay"
      data-browser-tool={activeTool.id}
      aria-label="CRT Internet Browser"
      className="pointer-events-auto fixed z-20 flex flex-col overflow-hidden rounded-[12px] border border-slate-800/90 bg-[#070b14] text-slate-100 shadow-inner select-text"
    >
      {/* Top Browser Navigation & Address Bar */}
      <header className="flex shrink-0 flex-col border-b border-slate-800/90 bg-[#0c1220]/95">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onBack}
              disabled={!canGoBack}
              title="Back"
              aria-label="Browser Back"
              className="flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onForward}
              disabled={!canGoForward}
              title="Forward"
              aria-label="Browser Forward"
              className="flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onReload}
              title="Reload"
              aria-label="Browser Reload"
              className="flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onHome();
                if (activeTool.id !== 'browser-viewport') onSelectTool(0);
              }}
              title="Home"
              aria-label="Browser Home"
              className="flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300"
            >
              <Home className="h-3.5 w-3.5" />
            </button>
          </div>

          <form onSubmit={handleAddressSubmit} className="flex min-w-0 flex-1 items-center gap-1">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded border border-slate-700/80 bg-[#060911] px-2 py-1 focus-within:border-sky-400/80">
              {isAvProtocol ? (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              )}
              <input
                ref={addressInputRef}
                type="text"
                value={addressDraft}
                onChange={(e) => setAddressDraft(e.target.value)}
                placeholder="Enter av:// address, https:// URL, or search query..."
                aria-label="Browser Address Bar"
                className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-7 shrink-0 whitespace-nowrap rounded border border-sky-500/50 bg-sky-500/15 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300 transition-colors hover:bg-sky-500/25"
            >
              Go
            </button>
          </form>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleBookmark}
              title={bookmarked ? 'Remove Bookmark' : 'Bookmark Page'}
              aria-label={bookmarked ? 'Remove Bookmark' : 'Bookmark Page'}
              className={`flex h-7 w-7 items-center justify-center rounded border transition-colors ${
                bookmarked
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                  : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={bookmarked ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => onToggleShield('readerMode')}
              title={browserState.shield.readerMode ? 'Exit Reader Mode' : 'Reader Mode'}
              aria-label="Toggle Reader Mode"
              className={`flex h-7 w-7 items-center justify-center rounded border transition-colors ${
                browserState.shield.readerMode
                  ? 'border-violet-400/60 bg-violet-500/15 text-violet-300'
                  : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
            </button>
            {!isCompact && (
              <button
                type="button"
                onClick={onSaveSnapshot}
                title="Save Offline Snapshot"
                aria-label="Save Offline Snapshot"
                className="flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-slate-900/90 text-slate-400 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right-Knob 8-Tool Hardware Bus Bar */}
        <nav
          aria-label="Right Knob Browser Tools"
          className="flex items-center gap-0.5 overflow-x-auto border-t border-slate-800/80 bg-[#080d18] px-2 py-1"
        >
          {BROWSER_RIGHT_KNOB_TOOLS.map((tool) => {
            const isSelected = tool.index === activeTool.index;
            const labelCount =
              tool.id === 'browser-tabs'
                ? ` (${browserState.tabs.length})`
                : tool.id === 'browser-shield'
                  ? ` (${browserState.shield.blockedCount})`
                  : '';
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.index)}
                data-testid={`browser-tool-tab-${tool.id}`}
                className={`shrink-0 whitespace-nowrap rounded px-2 py-1 font-mono text-[10px] tracking-wide transition-colors tabular-nums ${
                  isSelected
                    ? 'border border-sky-400/50 bg-sky-500/15 font-semibold text-sky-200'
                    : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                {tool.shortCode} {tool.name.split(' ')[0]}
                {labelCount}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Active Tool Content Viewport */}
      <main
        ref={scrollContainerRef}
        className="relative min-h-0 flex-1 overflow-y-auto bg-[#070b14]"
      >
        <div
          style={{
            transform: zoomScale > 1.005 ? `scale(${zoomScale.toFixed(3)})` : undefined,
            transformOrigin: 'top left',
            width: zoomScale > 1.005 ? `${(100 / zoomScale).toFixed(2)}%` : '100%',
            minHeight: '100%',
          }}
          className="flex flex-col"
        >
          {/* TOOL 01: WEB VIEWPORT */}
          {activeTool.id === 'browser-viewport' && (
            <div className="flex min-h-full flex-1 flex-col">
              {builtInPage ? (
                <div className="flex flex-col gap-4 p-4">
                  {/* Sovereign Page Masthead */}
                  <div className="border-b border-slate-800/90 pb-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-sky-400">
                      {builtInPage.protocol} · {builtInPage.url} · Ed25519 Verified
                    </div>
                    <h1 className="mt-1 text-lg font-semibold tracking-tight text-slate-50">
                      {builtInPage.title}
                    </h1>
                    <p className="mt-1 text-xs text-slate-400">{builtInPage.subtitle}</p>
                  </div>

                  {/* Quick-Dial Sovereign & Open Web Links */}
                  <div>
                    <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      Speed Dial & Sovereign Endpoints
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {builtInPage.quickLinks.map((ql) => (
                        <button
                          key={ql.url}
                          type="button"
                          onClick={() => openUrlInViewport(ql.url)}
                          className="flex flex-col items-start rounded border border-slate-800 bg-[#0d1424] px-2.5 py-2 text-left transition-colors hover:border-sky-500/50 hover:bg-[#111b30]"
                        >
                          <span className="truncate font-mono text-[11px] font-medium text-sky-300">
                            {ql.label}
                          </span>
                          <span className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                            {ql.note}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Structured Sovereign Sections */}
                  <div className="flex flex-col gap-2.5">
                    {builtInPage.sections.map((sec) => (
                      <section
                        key={sec.heading}
                        className="rounded border border-slate-800/90 bg-[#0b111e] p-3"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="text-xs font-semibold text-slate-100">{sec.heading}</h2>
                          {sec.meta && (
                            <span className="font-mono text-[10px] text-slate-500">{sec.meta}</span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{sec.body}</p>
                        {sec.linkUrl && (
                          <button
                            type="button"
                            onClick={() => openUrlInViewport(sec.linkUrl!)}
                            className="mt-2 font-mono text-[10px] font-medium text-sky-400 hover:text-sky-300 hover:underline"
                          >
                            {sec.linkLabel ?? sec.linkUrl} →
                          </button>
                        )}
                      </section>
                    ))}
                  </div>

                  {/* Verified Local Footer */}
                  <footer className="border-t border-slate-800/80 pt-2 font-mono text-[10px] text-slate-500">
                    Issuer: {builtInPage.issuer} · Digest: {builtInPage.contentHash.slice(0, 26)}…
                  </footer>
                </div>
              ) : browserState.shield.readerMode ? (
                <div className="flex flex-col gap-3 p-4">
                  <div className="border-b border-slate-800 pb-3">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-violet-400">
                      Reader Isolation Mode · External Host
                    </div>
                    <h1 className="mt-1 text-base font-semibold text-slate-100">
                      {activeTab.title}
                    </h1>
                    <div className="mt-1 truncate font-mono text-[11px] text-slate-400">
                      {activeTab.url}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    Reader Mode keeps remote scripts, third-party trackers, and layout frames
                    detached while preserving your session history and snapshot tools. Disable
                    Reader Mode to load the live sandboxed viewport or rotate the Right Knob to
                    Position 07 (Reader &amp; Inspector) to audit TLS headers.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleShield('readerMode')}
                      className="whitespace-nowrap rounded border border-sky-500/50 bg-sky-500/15 px-3 py-1.5 font-mono text-[11px] text-sky-200 hover:bg-sky-500/25"
                    >
                      Load Live Sandboxed Frame
                    </button>
                    <button
                      type="button"
                      onClick={onSaveSnapshot}
                      className="whitespace-nowrap rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-[11px] text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
                    >
                      Save Offline Snapshot
                    </button>
                    <button
                      type="button"
                      onClick={() => openUrlInViewport('av://home')}
                      className="whitespace-nowrap rounded border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-[11px] text-slate-400 hover:text-slate-200"
                    >
                      Return to av://home
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[260px] flex-1 flex-col">
                  <div className="relative flex-1 bg-slate-950">
                    <iframe
                      key={`${activeTab.id}-${activeTab.url}-${activeTab.reloadNonce}`}
                      title={activeTab.title}
                      src={activeTab.url}
                      sandbox="allow-scripts allow-same-origin allow-forms"
                      referrerPolicy="no-referrer"
                      onLoad={() => setIframeLoadedNonce(activeTab.reloadNonce)}
                      className="h-full min-h-[240px] w-full border-0 bg-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#0b111e] px-3 py-1.5 font-mono text-[10px] text-slate-400">
                    <span className="truncate">
                      Sandboxed Frame ·{' '}
                      {iframeLoadedNonce === activeTab.reloadNonce
                        ? 'Frame Signal Ready'
                        : 'Loading Remote Host'}{' '}
                      · Note: Hosts with X-Frame-Options refuse embedding
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTool(6)}
                        className="whitespace-nowrap text-sky-400 hover:text-sky-300"
                      >
                        Inspect Headers
                      </button>
                      <button
                        type="button"
                        onClick={() => openUrlInViewport('av://home')}
                        className="whitespace-nowrap text-slate-300 hover:text-white"
                      >
                        av://home
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TOOL 02: TABS & SESSIONS */}
          {activeTool.id === 'browser-tabs' && (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                    02 · Tabs &amp; Active Sessions · {browserState.tabs.length} Open
                  </div>
                  <h2 className="text-sm font-semibold text-slate-100">Session Tab Switcher</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onNewTab('av://home');
                      onSelectTool(0);
                    }}
                    className="flex items-center gap-1 whitespace-nowrap rounded border border-sky-500/50 bg-sky-500/15 px-2.5 py-1 font-mono text-[10px] font-medium text-sky-200 hover:bg-sky-500/25"
                  >
                    <Plus className="h-3 w-3" /> New Tab
                  </button>
                  <button
                    type="button"
                    onClick={onDuplicateTab}
                    className="flex items-center gap-1 whitespace-nowrap rounded border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-slate-600 hover:text-white"
                  >
                    <Copy className="h-3 w-3" /> Duplicate
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {browserState.tabs.map((tab, idx) => {
                  const isActive = tab.id === browserState.activeTabId;
                  return (
                    <div
                      key={tab.id}
                      className={`flex items-center justify-between gap-2 rounded border px-3 py-2 ${
                        isActive
                          ? 'border-sky-500/60 bg-sky-500/10'
                          : 'border-slate-800 bg-[#0b111e] hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchTab(tab.id);
                          onSelectTool(0);
                        }}
                        className="flex min-w-0 flex-1 flex-col text-left"
                      >
                        <span className="truncate text-xs font-medium text-slate-100">
                          <span className="mr-2 font-mono text-[10px] text-slate-500 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {tab.title}
                        </span>
                        <span className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                          {tab.url} · Depth {tab.history.length} · {formatShortTime(tab.lastVisitedAt)}
                        </span>
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isActive && (
                          <span className="font-mono text-[10px] font-semibold text-sky-300">
                            ACTIVE
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onCloseTab(tab.id)}
                          aria-label={`Close tab ${tab.title}`}
                          className="flex h-6 w-6 items-center justify-center rounded border border-slate-800 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TOOL 03: BOOKMARKS & SPEED DIAL */}
          {activeTool.id === 'browser-bookmarks' && (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-violet-400">
                    03 · Bookmarks &amp; Speed Dial · {browserState.bookmarks.length} Saved
                  </div>
                  <h2 className="text-sm font-semibold text-slate-100">Sovereign &amp; Web Directory</h2>
                </div>
                <div className="flex items-center gap-1">
                  {(['All', 'Sovereign (.av)', 'Reference', 'Operator'] as const).map((folder) => (
                    <button
                      key={folder}
                      type="button"
                      onClick={() => setBookmarkFolderFilter(folder)}
                      className={`whitespace-nowrap rounded px-2 py-0.5 font-mono text-[10px] transition-colors ${
                        bookmarkFolderFilter === folder
                          ? 'border border-violet-400/50 bg-violet-500/15 text-violet-200'
                          : 'border border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {folder}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleAddBookmarkSubmit}
                className="grid grid-cols-1 gap-1.5 rounded border border-slate-800 bg-[#0b111e] p-2.5 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={newBmTitle}
                  onChange={(e) => setNewBmTitle(e.target.value)}
                  placeholder="Title"
                  className="rounded border border-slate-700/80 bg-[#060911] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none sm:col-span-4"
                />
                <input
                  type="text"
                  value={newBmUrl}
                  onChange={(e) => setNewBmUrl(e.target.value)}
                  placeholder="av:// or https://..."
                  className="rounded border border-slate-700/80 bg-[#060911] px-2 py-1 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none sm:col-span-5"
                />
                <select
                  value={newBmFolder}
                  onChange={(e) => setNewBmFolder(e.target.value as BrowserBookmark['folder'])}
                  aria-label="Bookmark Folder"
                  className="rounded border border-slate-700/80 bg-[#060911] px-1.5 py-1 font-mono text-[10px] text-slate-200 focus:border-sky-400 focus:outline-none sm:col-span-2"
                >
                  <option value="Operator">Operator</option>
                  <option value="Sovereign (.av)">Sovereign</option>
                  <option value="Reference">Reference</option>
                </select>
                <button
                  type="submit"
                  className="whitespace-nowrap rounded border border-sky-500/50 bg-sky-500/15 px-2 py-1 font-mono text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25 sm:col-span-1"
                >
                  Add
                </button>
              </form>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {filteredBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#0b111e] px-2.5 py-2 hover:border-slate-700"
                  >
                    <button
                      type="button"
                      onClick={() => openUrlInViewport(bm.url)}
                      className="flex min-w-0 flex-1 flex-col text-left"
                    >
                      <span className="truncate text-xs font-medium text-slate-100">{bm.title}</span>
                      <span className="truncate font-mono text-[10px] text-slate-400">
                        {bm.folder} · {bm.url}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.id)}
                      aria-label={`Remove bookmark ${bm.title}`}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-800 text-slate-500 hover:border-rose-500/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOOL 04: SEARCH & RESOLVER */}
          {activeTool.id === 'browser-search' && (
            <div className="flex flex-col gap-3 p-4">
              <div className="border-b border-slate-800 pb-2.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                  04 · Search &amp; .av Mesh Resolver
                </div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Unified Local Mesh &amp; Open Web Search
                </h2>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded border border-slate-700 bg-[#060911] px-2.5 py-1.5 focus-within:border-emerald-400/80">
                    <Search className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search .av domains, local docs, or open web..."
                      aria-label="Search Query"
                      className="min-w-0 flex-1 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="whitespace-nowrap rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    Resolve
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <span className="text-slate-500">Engine:</span>
                  {(
                    [
                      ['wikipedia', 'Wikipedia'],
                      ['duckduckgo', 'DuckDuckGo'],
                      ['archive', 'Internet Archive'],
                      ['av-mesh', 'Local .av Mesh'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateSettings({ defaultSearchEngine: id })}
                      className={`whitespace-nowrap rounded px-2 py-0.5 transition-colors ${
                        browserState.defaultSearchEngine === id
                          ? 'border border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                          : 'border border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </form>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Sovereign .av Pages ({instantMatches.pages.length})
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {instantMatches.pages.map((p) => (
                      <button
                        key={p.url}
                        type="button"
                        onClick={() => openUrlInViewport(p.url)}
                        className="rounded border border-slate-800 bg-[#0b111e] px-2.5 py-2 text-left hover:border-sky-500/50"
                      >
                        <div className="font-mono text-[11px] font-medium text-sky-300">
                          {p.url}
                        </div>
                        <div className="text-xs text-slate-200">{p.title}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Matching Bookmarks ({instantMatches.bms.length})
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {instantMatches.bms.map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => openUrlInViewport(bm.url)}
                        className="rounded border border-slate-800 bg-[#0b111e] px-2.5 py-2 text-left hover:border-emerald-500/50"
                      >
                        <div className="truncate text-xs font-medium text-slate-100">
                          {bm.title}
                        </div>
                        <div className="truncate font-mono text-[10px] text-slate-400">
                          {bm.url}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TOOL 05: HISTORY & DOWNLOADS */}
          {activeTool.id === 'browser-history' && (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <section className="flex flex-col gap-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    <h2 className="text-xs font-semibold text-slate-100">
                      History ({browserState.history.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="whitespace-nowrap font-mono text-[10px] text-slate-400 hover:text-rose-300"
                  >
                    Clear History
                  </button>
                </div>
                {browserState.history.length === 0 ? (
                  <p className="py-4 font-mono text-[11px] text-slate-500">
                    History is empty.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {browserState.history.slice(0, 14).map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => openUrlInViewport(entry.url)}
                        className="flex flex-col rounded border border-slate-800 bg-[#0b111e] px-2.5 py-1.5 text-left hover:border-amber-500/50"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-xs text-slate-100">{entry.title}</span>
                          <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                            {formatShortTime(entry.visitedAt)}
                          </span>
                        </div>
                        <span className="truncate font-mono text-[10px] text-slate-400">
                          {entry.url}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <section className="flex flex-col gap-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Download className="h-3.5 w-3.5 text-emerald-400" />
                    <h2 className="text-xs font-semibold text-slate-100">
                      Local Snapshots ({browserState.downloads.length})
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onSaveSnapshot}
                      className="whitespace-nowrap font-mono text-[10px] text-emerald-400 hover:text-emerald-300"
                    >
                      + Capture Current
                    </button>
                    <button
                      type="button"
                      onClick={onClearDownloads}
                      className="whitespace-nowrap font-mono text-[10px] text-slate-400 hover:text-rose-300"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                {browserState.downloads.length === 0 ? (
                  <p className="py-4 font-mono text-[11px] text-slate-500">
                    No snapshots saved yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {browserState.downloads.map((dl) => (
                      <div
                        key={dl.id}
                        className="rounded border border-slate-800 bg-[#0b111e] px-2.5 py-2"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-mono text-[11px] font-medium text-emerald-300">
                            {dl.fileName}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                            {formatBytes(dl.sizeBytes)}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                          {dl.sourceUrl} · {dl.digest}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TOOL 06: PRIVACY & SHIELD */}
          {activeTool.id === 'browser-shield' && (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                    06 · Zero-Telemetry Privacy Shield
                  </div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    Active Guard Controls &amp; Blocked Telemetry
                  </h2>
                </div>
                <div className="font-mono text-xs text-emerald-300 tabular-nums">
                  Blocked: {browserState.shield.blockedCount} · Outbound Telemetry: 0 B
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {(
                  [
                    [
                      'blockTrackers',
                      'Block Remote Trackers',
                      'Strip analytics beacons & telemetry scripts',
                    ],
                    [
                      'blockThirdPartyCookies',
                      'Isolate 3rd-Party Cookies',
                      'Prevent cross-site tracking storage',
                    ],
                    [
                      'httpsOnly',
                      'HTTPS-Only Upgrades',
                      'Automatically upgrade plain http:// requests',
                    ],
                    [
                      'maskUserAgent',
                      'Mask Browser Fingerprint',
                      'Present minimal generic client headers',
                    ],
                    [
                      'readerMode',
                      'Reader Isolation Mode',
                      'Keep external iframes detached by default',
                    ],
                  ] as const
                ).map(([key, title, desc]) => {
                  const enabled = browserState.shield[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onToggleShield(key)}
                      className={`flex items-center justify-between gap-3 rounded border px-3 py-2 text-left transition-colors ${
                        enabled
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-slate-800 bg-[#0b111e]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100">{title}</div>
                        <div className="text-[10px] text-slate-400">{desc}</div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[10px] font-semibold ${
                          enabled ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded border border-slate-800 bg-[#0b111e] p-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <Shield className="h-3 w-3 text-emerald-400" /> Recent Blocked Probes
                </div>
                <ul className="flex flex-col gap-1 font-mono text-[10px] text-slate-400">
                  {browserState.shield.recentBlocked.map((item, idx) => (
                    <li key={`${item}-${idx}`} className="truncate">
                      · {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* TOOL 07: READER & INSPECTOR */}
          {activeTool.id === 'browser-inspector' && (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <section className="flex flex-col gap-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-violet-400">
                    Reader Digest
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleShield('readerMode')}
                    className="whitespace-nowrap font-mono text-[10px] text-sky-400 hover:text-sky-300"
                  >
                    Reader Mode: {browserState.shield.readerMode ? 'ON' : 'OFF'}
                  </button>
                </div>
                <h2 className="text-sm font-semibold text-slate-100">{activeTab.title}</h2>
                <div className="truncate font-mono text-[10px] text-slate-400">{activeTab.url}</div>
                {builtInPage ? (
                  <div className="flex flex-col gap-2 pt-1">
                    {builtInPage.sections.map((sec) => (
                      <div key={sec.heading} className="border-l-2 border-slate-700 pl-2.5">
                        <div className="text-xs font-medium text-slate-200">{sec.heading}</div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                          {sec.body}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-400">
                    External HTTPS document loaded inside a zero-referrer sandboxed frame. Use
                    Capture Snapshot to archive a local record or switch to Web Viewport (01) to
                    interact with the live document.
                  </p>
                )}
              </section>

              <section className="flex flex-col gap-2">
                <div className="border-b border-slate-800 pb-2 font-mono text-[10px] uppercase tracking-wider text-sky-400">
                  TLS 1.3 &amp; PWEH Certificate Inspector
                </div>
                <dl className="grid grid-cols-1 gap-1.5 rounded border border-slate-800 bg-[#0b111e] p-2.5 font-mono text-[10px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Protocol</dt>
                    <dd className="text-emerald-300">{isAvProtocol ? 'AV-LOCAL / Ed25519' : 'HTTPS / TLS 1.3'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Authority</dt>
                    <dd className="truncate text-slate-200">
                      {builtInPage ? builtInPage.issuer : 'Sandboxed Remote Origin'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Cipher</dt>
                    <dd className="truncate text-slate-300">
                      {builtInPage ? builtInPage.tlsCipher : 'TLS_AES_256_GCM_SHA384'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Content Hash</dt>
                    <dd className="truncate text-sky-300">
                      {builtInPage ? builtInPage.contentHash.slice(0, 28) + '…' : 'Remote Stream (Unsealed)'}
                    </dd>
                  </div>
                </dl>

                <div className="rounded border border-slate-800 bg-[#0b111e] p-2.5">
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Response Headers
                  </div>
                  <div className="flex flex-col gap-1 font-mono text-[10px]">
                    {(
                      builtInPage?.headers ?? [
                        { key: 'Referrer-Policy', value: 'no-referrer' },
                        { key: 'Sandbox-Flags', value: 'allow-scripts allow-same-origin allow-forms' },
                        { key: 'Tracker-Shield', value: browserState.shield.blockTrackers ? 'strict' : 'off' },
                      ]
                    ).map((h) => (
                      <div key={h.key} className="flex justify-between gap-2 border-b border-slate-800/60 pb-1 last:border-0 last:pb-0">
                        <span className="text-slate-400">{h.key}</span>
                        <span className="truncate text-slate-200">{h.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TOOL 08: NETWORK & SETTINGS */}
          {activeTool.id === 'browser-network' && (
            <div className="flex flex-col gap-3 p-4">
              <div className="border-b border-slate-800 pb-2.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-amber-400">
                  08 · Network Bridge &amp; Browser Settings
                </div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Local Root CA, Resolver &amp; Data Hygiene
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded border border-slate-800 bg-[#0b111e] p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                    <Server className="h-3.5 w-3.5" /> Local Resolver Bridge
                  </div>
                  <div className="mt-1.5 font-mono text-[11px] text-slate-200">
                    /etc/resolver/av → 127.0.0.1:443
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    Root CA: ΛV-PRIME Ed25519 · Local Loopback Verified
                  </div>
                </div>

                <div className="rounded border border-slate-800 bg-[#0b111e] p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-400">
                    <Globe className="h-3.5 w-3.5" /> Session Storage
                  </div>
                  <div className="mt-1.5 font-mono text-[11px] text-slate-200 tabular-nums">
                    {browserState.tabs.length} Tabs · {browserState.bookmarks.length} Bookmarks ·{' '}
                    {browserState.history.length} History
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    100% Local Storage · Remote Sync: Disabled
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleHomepageSubmit}
                className="flex flex-col gap-1.5 rounded border border-slate-800 bg-[#0b111e] p-3"
              >
                <label className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Start / Homepage URL
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={homepageDraft}
                    onChange={(e) => setHomepageDraft(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-[#060911] px-2.5 py-1 font-mono text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="whitespace-nowrap rounded border border-amber-500/50 bg-amber-500/15 px-3 py-1 font-mono text-[10px] font-semibold text-amber-200 hover:bg-amber-500/25"
                  >
                    Save Homepage
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="whitespace-nowrap rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-[10px] text-slate-300 hover:border-rose-500/50 hover:text-rose-300"
                >
                  Purge Browsing History
                </button>
                <button
                  type="button"
                  onClick={onClearDownloads}
                  className="whitespace-nowrap rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-[10px] text-slate-300 hover:border-rose-500/50 hover:text-rose-300"
                >
                  Purge Saved Snapshots
                </button>
                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="whitespace-nowrap rounded border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 font-mono text-[10px] text-rose-200 hover:bg-rose-500/20"
                >
                  Reset Browser Defaults
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Slim Bottom Hardware Status Line */}
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-800/90 bg-[#0a101c] px-2.5 py-1 font-mono text-[10px] text-slate-400 tabular-nums">
        <div className="flex min-w-0 items-center gap-2 truncate">
          <Layers className="h-3 w-3 shrink-0 text-sky-400" />
          <span className="truncate">
            CH 02 BROWSER · R-KNOB {activeTool.shortCode}/08 {activeTool.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span>
            {browserState.shield.blockTrackers ? 'Shield ON' : 'Shield OFF'} · Zoom{' '}
            {Math.round(zoomScale * 100)}%
          </span>
        </div>
      </footer>
    </div>
  );
};
