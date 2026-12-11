import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DASHBOARD_THEME_PRESETS,
  VAULT_DASHBOARD_META,
  addCustomDashboardWidget,
  applySavedDashboardTemplate,
  applyThemePreset,
  applyThemeStyleToAllDashboards,
  buildDashboardCssVars,
  createInitialVaultDashboardThemes,
  deleteSavedDashboardTemplate,
  exportDashboardThemeJson,
  importDashboardThemeJson,
  moveCustomDashboardWidget,
  removeCustomDashboardWidget,
  resetAllDashboardThemes,
  resetDashboardTheme,
  resolveDashboardIdFromSettingsTab,
  resolveVaultDashboardId,
  saveDashboardAsTemplate,
  updateCustomDashboardWidget,
  updateDashboardTheme,
} from './dashboardThemeStore.ts';

test('initializes all six Vault dashboards with Dark Slate 905 defaults and starter widgets', () => {
  const store = createInitialVaultDashboardThemes();
  assert.equal(store.version, 1);
  assert.equal(VAULT_DASHBOARD_META.length, 6);
  assert.equal(DASHBOARD_THEME_PRESETS.length, 8);

  for (const meta of VAULT_DASHBOARD_META) {
    const cfg = store.dashboards[meta.id];
    assert.ok(cfg, `Missing default config for ${meta.id}`);
    assert.equal(cfg.dashboardId, meta.id);
    assert.equal(cfg.presetId, 'slate-905');
    assert.equal(cfg.isCustomized, false);
    assert.equal(cfg.isLightMode, false);
    assert.equal(cfg.layoutMode, 'enhanced-native');
    assert.equal(cfg.customTitle, meta.defaultTitle);
    assert.ok(cfg.customWidgets.length >= 4, `Expected starter widgets for ${meta.id}`);
  }
});

test('resolves Vault dashboard IDs from tool IDs and settings tabs', () => {
  assert.equal(resolveVaultDashboardId('vault-databank'), 'databank');
  assert.equal(resolveVaultDashboardId('vault-low-sensory'), 'databank');
  assert.equal(resolveVaultDashboardId('lib-dashboard'), 'library');
  assert.equal(resolveVaultDashboardId('crm-dashboard'), 'crm');
  assert.equal(resolveVaultDashboardId('crm-tombstones'), 'crm');
  assert.equal(resolveVaultDashboardId('erp-dashboard'), 'erp');
  assert.equal(resolveVaultDashboardId('reg-domains'), 'registrar');
  assert.equal(resolveVaultDashboardId('host-dns'), 'registrar');
  assert.equal(resolveVaultDashboardId('dcms-dashboard'), 'device-cms');

  assert.equal(resolveDashboardIdFromSettingsTab('databank'), 'databank');
  assert.equal(resolveDashboardIdFromSettingsTab('library'), 'library');
  assert.equal(resolveDashboardIdFromSettingsTab('crm'), 'crm');
  assert.equal(resolveDashboardIdFromSettingsTab('erp'), 'erp');
  assert.equal(resolveDashboardIdFromSettingsTab('hosting'), 'registrar');
  assert.equal(resolveDashboardIdFromSettingsTab('device-cms'), 'device-cms');
  assert.equal(resolveDashboardIdFromSettingsTab('unknown'), null);
});

test('applies presets and custom look-and-feel overrides per dashboard', () => {
  let store = createInitialVaultDashboardThemes();

  store = applyThemePreset(store, 'crm', 'obsidian-glass');
  assert.equal(store.dashboards.crm.presetId, 'obsidian-glass');
  assert.equal(store.dashboards.crm.surfaceStyle, 'frosted-glass');
  assert.equal(store.dashboards.crm.backgroundPattern, 'radial-glow');
  assert.equal(store.dashboards.crm.isCustomized, true);
  assert.equal(store.dashboards.databank.isCustomized, false);

  store = applyThemePreset(store, 'erp', 'daylight-paper');
  assert.equal(store.dashboards.erp.isLightMode, true);
  assert.equal(store.dashboards.erp.colors.canvasBg, '#F1F5F9');

  store = applyThemePreset(store, 'library', 'phosphor-crt');
  assert.equal(store.dashboards.library.surfaceStyle, 'crt-phosphor');
  assert.equal(store.dashboards.library.scanlineOverlay, true);
  assert.equal(store.dashboards.library.fontFamily, 'jetbrains-mono');

  store = updateDashboardTheme(store, 'crm', {
    colors: { accentPrimary: '#FF2E93' },
    showCustomHeader: true,
    customTitle: 'Sovereign Client Desk',
    borderWidth: 2,
  });
  assert.equal(store.dashboards.crm.presetId, 'custom');
  assert.equal(store.dashboards.crm.colors.accentPrimary, '#FF2E93');
  assert.equal(store.dashboards.crm.showCustomHeader, true);
  assert.equal(store.dashboards.crm.customTitle, 'Sovereign Client Desk');
  assert.equal(store.dashboards.crm.borderWidth, 2);
});

test('syncs style across all six dashboards while preserving per-dashboard titles and widgets', () => {
  let store = createInitialVaultDashboardThemes();
  store = applyThemePreset(store, 'databank', 'argon-neon');
  store = updateDashboardTheme(store, 'databank', {
    customTitle: 'My Treasury Command',
    borderRadius: 'sharp',
  });
  const erpOriginalTitle = store.dashboards.erp.customTitle;
  const erpOriginalWidgetIds = store.dashboards.erp.customWidgets.map((w) => w.id);

  store = applyThemeStyleToAllDashboards(store, 'databank');

  for (const meta of VAULT_DASHBOARD_META) {
    assert.equal(store.dashboards[meta.id].presetId, 'argon-neon');
    assert.equal(store.dashboards[meta.id].borderRadius, 'sharp');
    assert.equal(store.dashboards[meta.id].colors.accentPrimary, '#EC4899');
    assert.equal(store.dashboards[meta.id].isCustomized, true);
  }
  assert.equal(store.dashboards.erp.customTitle, erpOriginalTitle);
  assert.deepEqual(
    store.dashboards.erp.customWidgets.map((w) => w.id),
    erpOriginalWidgetIds,
  );
});

test('supports full custom widget CRUD, reordering, and automatic hybrid promotion', () => {
  let store = createInitialVaultDashboardThemes();
  const initialCount = store.dashboards.registrar.customWidgets.length;
  assert.equal(store.dashboards.registrar.layoutMode, 'enhanced-native');

  store = addCustomDashboardWidget(store, 'registrar', {
    kind: 'kpi-metric',
    title: 'Active .av Zones',
    subtitle: 'Local authority',
    span: 2,
    metricValue: '12',
    metricUnit: 'zones',
    metricDelta: '+3',
  });

  assert.equal(store.dashboards.registrar.layoutMode, 'hybrid');
  assert.equal(store.dashboards.registrar.customWidgets.length, initialCount + 1);
  const added = store.dashboards.registrar.customWidgets[initialCount];
  assert.equal(added.title, 'Active .av Zones');

  store = updateCustomDashboardWidget(store, 'registrar', added.id, {
    span: 4,
    metricValue: '15',
  });
  assert.equal(store.dashboards.registrar.customWidgets[initialCount].span, 4);
  assert.equal(store.dashboards.registrar.customWidgets[initialCount].metricValue, '15');

  store = moveCustomDashboardWidget(store, 'registrar', added.id, -1);
  assert.equal(store.dashboards.registrar.customWidgets[initialCount - 1].id, added.id);

  store = removeCustomDashboardWidget(store, 'registrar', added.id);
  assert.equal(store.dashboards.registrar.customWidgets.length, initialCount);
});

test('saves, applies, and deletes reusable named templates across dashboards', () => {
  let store = createInitialVaultDashboardThemes();
  store = applyThemePreset(store, 'device-cms', 'emerald-terminal');
  store = updateDashboardTheme(store, 'device-cms', {
    layoutMode: 'custom-canvas',
    customGridColumns: 3,
  });

  store = saveDashboardAsTemplate(store, 'device-cms', 'Ops Terminal Grid');
  assert.equal(store.savedTemplates.length, 1);
  const tplId = store.savedTemplates[0].id;
  assert.equal(store.savedTemplates[0].name, 'Ops Terminal Grid');

  store = applySavedDashboardTemplate(store, 'library', tplId);
  assert.equal(store.dashboards.library.dashboardId, 'library');
  assert.equal(store.dashboards.library.presetId, 'emerald-terminal');
  assert.equal(store.dashboards.library.layoutMode, 'custom-canvas');
  assert.equal(store.dashboards.library.customGridColumns, 3);
  assert.equal(store.dashboards.library.isCustomized, true);

  store = deleteSavedDashboardTemplate(store, tplId);
  assert.equal(store.savedTemplates.length, 0);
});

test('exports and imports dashboard theme JSON cleanly and rejects invalid JSON', () => {
  let store = createInitialVaultDashboardThemes();
  store = applyThemePreset(store, 'crm', 'crimson-command');
  store = updateDashboardTheme(store, 'crm', {
    showCustomHeader: true,
    customTitle: 'Portable CRM Blueprint',
    layoutMode: 'custom-canvas',
  });

  const json = exportDashboardThemeJson(store.dashboards.crm);
  const imported = importDashboardThemeJson(store, 'databank', json);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.store.dashboards.databank.dashboardId, 'databank');
    assert.equal(imported.store.dashboards.databank.presetId, 'crimson-command');
    assert.equal(imported.store.dashboards.databank.customTitle, 'Portable CRM Blueprint');
    assert.equal(imported.store.dashboards.databank.layoutMode, 'custom-canvas');
    assert.equal(imported.store.dashboards.databank.isCustomized, true);
  }

  const bad = importDashboardThemeJson(store, 'databank', '{not-valid-json');
  assert.equal(bad.ok, false);
});

test('builds scoped CSS variables and resets individual or all dashboards while keeping templates', () => {
  let store = createInitialVaultDashboardThemes();
  store = applyThemePreset(store, 'databank', 'obsidian-glass');
  store = saveDashboardAsTemplate(store, 'databank', 'Keep Me');

  const vars = buildDashboardCssVars(store.dashboards.databank);
  assert.equal(vars['--vd-canvas'], '#060A14');
  assert.equal(vars['--vd-accent'], '#38BDF8');
  assert.equal(vars['--vd-radius'], '18px');
  assert.equal(vars['--vd-border-w'], '1px');
  assert.match(vars['--vd-surface'], /^rgba\(16, 27, 51, 0\.74\)$/);

  store = applyThemePreset(store, 'crm', 'phosphor-crt');
  store = resetDashboardTheme(store, 'databank');
  assert.equal(store.dashboards.databank.isCustomized, false);
  assert.equal(store.dashboards.databank.presetId, 'slate-905');
  assert.equal(store.dashboards.crm.isCustomized, true);

  store = resetAllDashboardThemes(store);
  assert.equal(store.dashboards.crm.isCustomized, false);
  assert.equal(store.savedTemplates.length, 1);
});
