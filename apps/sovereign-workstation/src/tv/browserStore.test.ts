import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BROWSER_RIGHT_KNOB_TOOLS,
  BROWSER_TOOL_COUNT,
  SOVEREIGN_BUILTIN_PAGES,
  addBrowserBookmark,
  canActiveTabGoBack,
  canActiveTabGoForward,
  clearBrowserDownloads,
  clearBrowserHistory,
  closeBrowserTab,
  createInitialBrowserState,
  duplicateActiveBrowserTab,
  findSovereignPage,
  getActiveBrowserTab,
  getBrowserRightKnobTool,
  goBackActiveTab,
  goForwardActiveTab,
  goHomeActiveTab,
  isUrlBookmarked,
  navigateActiveTab,
  normalizeBrowserUrl,
  openNewBrowserTab,
  reloadActiveTab,
  removeBrowserBookmark,
  saveActivePageSnapshot,
  switchBrowserTab,
  toggleBookmarkForActiveTab,
  toggleBrowserShieldOption,
  updateBrowserSettings,
} from './browserStore';

test('defines all 8 Right-Knob Browser Tools with deterministic wraparound', () => {
  assert.equal(BROWSER_TOOL_COUNT, 8);
  assert.equal(BROWSER_RIGHT_KNOB_TOOLS.length, 8);
  assert.deepEqual(
    BROWSER_RIGHT_KNOB_TOOLS.map((t) => t.id),
    [
      'browser-viewport',
      'browser-tabs',
      'browser-bookmarks',
      'browser-search',
      'browser-history',
      'browser-shield',
      'browser-inspector',
      'browser-network',
    ],
  );
  assert.equal(getBrowserRightKnobTool(0).id, 'browser-viewport');
  assert.equal(getBrowserRightKnobTool(8).id, 'browser-viewport');
  assert.equal(getBrowserRightKnobTool(-1).id, 'browser-network');
  assert.ok(SOVEREIGN_BUILTIN_PAGES.length >= 5);
  assert.ok(findSovereignPage('av://home'));
  assert.ok(findSovereignPage('av://mesh.av'));
});

test('normalizes av:// addresses, bare .av domains, HTTPS upgrades, and search queries', () => {
  assert.equal(normalizeBrowserUrl('av://home/'), 'av://home');
  assert.equal(normalizeBrowserUrl('mesh.av'), 'av://mesh.av');
  assert.equal(normalizeBrowserUrl('http://example.org', 'wikipedia', true), 'https://example.org');
  assert.equal(normalizeBrowserUrl('http://example.org', 'wikipedia', false), 'http://example.org');
  assert.equal(normalizeBrowserUrl('archive.org'), 'https://archive.org');
  assert.equal(
    normalizeBrowserUrl('local first software', 'wikipedia'),
    'https://en.wikipedia.org/w/index.php?search=local%20first%20software',
  );
  assert.equal(
    normalizeBrowserUrl('protocols', 'av-mesh'),
    'av://protocols.av',
  );
});

test('supports tab navigation (back/forward/reload/home), multi-tab management, bookmarks, snapshots, and privacy shield', () => {
  let state = createInitialBrowserState();
  assert.equal(getActiveBrowserTab(state).url, 'av://home');
  assert.equal(canActiveTabGoBack(state), false);
  assert.equal(canActiveTabGoForward(state), false);

  // Navigate forward through pages
  state = navigateActiveTab(state, 'av://protocols.av');
  assert.equal(getActiveBrowserTab(state).url, 'av://protocols.av');
  assert.equal(canActiveTabGoBack(state), true);

  state = navigateActiveTab(state, 'https://archive.org');
  assert.equal(getActiveBrowserTab(state).url, 'https://archive.org');
  // Tracker blocker increments blocked count on external navigation
  assert.ok(state.shield.blockedCount > 14);

  // Back & Forward
  state = goBackActiveTab(state);
  assert.equal(getActiveBrowserTab(state).url, 'av://protocols.av');
  assert.equal(canActiveTabGoForward(state), true);

  state = goForwardActiveTab(state);
  assert.equal(getActiveBrowserTab(state).url, 'https://archive.org');

  // Reload & Home
  const prevNonce = getActiveBrowserTab(state).reloadNonce;
  state = reloadActiveTab(state);
  assert.equal(getActiveBrowserTab(state).reloadNonce, prevNonce + 1);
  state = goHomeActiveTab(state);
  assert.equal(getActiveBrowserTab(state).url, 'av://home');

  // Tabs: open, duplicate, switch, close
  const initialCount = state.tabs.length;
  state = openNewBrowserTab(state, 'av://status.av');
  assert.equal(state.tabs.length, initialCount + 1);
  assert.equal(getActiveBrowserTab(state).url, 'av://status.av');

  const statusTabId = state.activeTabId;
  state = duplicateActiveBrowserTab(state);
  assert.equal(state.tabs.length, initialCount + 2);
  state = switchBrowserTab(state, statusTabId);
  assert.equal(state.activeTabId, statusTabId);
  state = closeBrowserTab(state, statusTabId);
  assert.equal(state.tabs.length, initialCount + 1);

  // Bookmarks
  state = navigateActiveTab(state, 'https://example.org/sovereign');
  assert.equal(isUrlBookmarked(state, 'https://example.org/sovereign'), false);
  state = toggleBookmarkForActiveTab(state);
  assert.equal(isUrlBookmarked(state, 'https://example.org/sovereign'), true);
  state = toggleBookmarkForActiveTab(state);
  assert.equal(isUrlBookmarked(state, 'https://example.org/sovereign'), false);

  state = addBrowserBookmark(state, 'Custom Node', 'status.av', 'Operator');
  const added = state.bookmarks.find((b) => b.url === 'av://status.av');
  assert.ok(added);
  state = removeBrowserBookmark(state, added!.id);
  assert.equal(
    state.bookmarks.some((b) => b.id === added!.id),
    false,
  );

  // Snapshots, shield toggles, settings, and hygiene
  const dlBefore = state.downloads.length;
  state = saveActivePageSnapshot(state);
  assert.equal(state.downloads.length, dlBefore + 1);

  assert.equal(state.shield.readerMode, false);
  state = toggleBrowserShieldOption(state, 'readerMode');
  assert.equal(state.shield.readerMode, true);

  state = updateBrowserSettings(state, {
    homepage: 'mesh.av',
    defaultSearchEngine: 'duckduckgo',
  });
  assert.equal(state.homepage, 'av://mesh.av');
  assert.equal(state.defaultSearchEngine, 'duckduckgo');

  state = clearBrowserHistory(state);
  assert.equal(state.history.length, 0);
  state = clearBrowserDownloads(state);
  assert.equal(state.downloads.length, 0);
});
