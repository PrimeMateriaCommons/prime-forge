import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_STUDIOS,
  INITIAL_TV_STATE,
  LOW_SENSORY_PRESETS,
  MAIN_DIAL_DEMO_POS,
  MAIN_DIAL_POSITIONS,
  STUDIOS,
  TOOLS_PER_STUDIO,
  clamp01,
  computeContinuousKnobAngle,
  computeCrtAspectFit,
  computeDegaussWave,
  computeDetentKnobAngle,
  computeDimmerY,
  computeMainStudioKnobAngle,
  computePowerEnvelope,
  computeTransitionGlitch,
  computeTvFrameLayout,
  computeVaultTerminalSnapshot,
  executeCopilotVoiceCommand,
  formatDimmerValue,
  getActiveAgentStudio,
  getActiveAgentTool,
  getActiveGlitchLevel,
  getActiveLowSensoryPreset,
  getActiveModePalette,
  getActiveStudio,
  getActiveTool,
  getActiveToolIndex,
  getActiveToolParams,
  getVaultButtonCapabilities,
  getSettingsTabForVaultTool,
  getBezelColorProfile,
  getDefaultBroadcastChannel,
  getDefaultPageScroll,
  getDefaultZoomScale,
  getMainDialPosition,
  getTransportTimeScale,
  isAgentStudioLocked,
  isKnobsLocked,
  isRightKnobLocked,
  isToolButtonActive,
  lerpShortestAngle,
  parseVoiceCommand,
  tvReducer,
  wrapIndex,
} from './tvState';
import type { AuthUser } from './tvState';
import { computeFallbackLayout } from './tvFallbackRenderer';
import {
  computeMiniSceneRestBrightness,
  computeMiniSphereZoomGeometry,
} from './miniTwinRenderer';
import {
  INTRO_SLIDES,
  INTRO_TOTAL_DURATION_SEC,
  formatRetroTimecode,
  getIntroSlideAtTime,
  stepIntroSlideTime,
} from './introVideoData';

const MOCK_AUTH_USER: AuthUser = {
  id: 'usr_test_01',
  email: 'operator@avprime.org',
  name: 'Operator',
  provider: 'email',
};

test('default view starts at Left Knob 0 Down (Welcome Intro) with active Left Knob across 7 CRT broadcast channels, Right Knob controlling Document Library on Position 1, and Dimmers A/B controlling Page Scroll and Zoom In', () => {
  assert.equal(INITIAL_TV_STATE.workstationMode, 'low-sensory');
  assert.equal(LOW_SENSORY_PRESETS.length, 8);
  assert.equal(getActiveLowSensoryPreset(INITIAL_TV_STATE).id, 'slate-drift');
  assert.equal(isKnobsLocked(INITIAL_TV_STATE), false);
  assert.equal(isRightKnobLocked(INITIAL_TV_STATE), true);
  assert.equal(isAgentStudioLocked(INITIAL_TV_STATE), true);
  assert.equal(INITIAL_TV_STATE.demoMode, true);
  assert.equal(getMainDialPosition(INITIAL_TV_STATE), MAIN_DIAL_DEMO_POS);
  assert.equal(getDefaultBroadcastChannel(INITIAL_TV_STATE), 0);
  assert.equal(INITIAL_TV_STATE.transportState, 'pause');
  assert.equal(INITIAL_TV_STATE.introStarted, false);
  assert.equal(INITIAL_TV_STATE.settingsOpen, false);
  assert.equal(INITIAL_TV_STATE.authUser, null);
  assert.equal(getDefaultPageScroll(INITIAL_TV_STATE), 0);
  assert.equal(getDefaultZoomScale(INITIAL_TV_STATE), 1);

  // Restored classic blue rotating mini-screen palette in default mode
  const lowPalette = getActiveModePalette(INITIAL_TV_STATE);
  assert.equal(lowPalette.primaryHex, '#38bdf8');
  assert.equal(lowPalette.secondaryHex, '#0284c7');

  // Turning Left Knob clockwise from Position 0 Down (MAIN_DIAL_DEMO_POS = 6) steps to Position 1 (Document Library, channel 1)
  let state = tvReducer(INITIAL_TV_STATE, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(state.workstationMode, 'low-sensory');
  assert.equal(state.demoMode, false);
  assert.equal(state.studioIndex, 0);
  assert.equal(getDefaultBroadcastChannel(state), 1);
  // Right Knob is unlocked on Position 1 (Document Library) to control the EPUB Channel Guide vertically (CW = down, CCW = up)
  assert.equal(isRightKnobLocked(state), false);
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(state.lowSensoryPresetIndex, 1);
  state = tvReducer(state, { type: 'PREV_TOOL' });
  assert.equal(state.lowSensoryPresetIndex, 0);

  // Turning Left Knob to Position 2 (Internet Browser) keeps Right Knob unlocked across all 8 Browser Tools
  state = tvReducer(state, { type: 'SET_MAIN_DIAL_POSITION', position: 1 });
  assert.equal(getDefaultBroadcastChannel(state), 2);
  assert.equal(isRightKnobLocked(state), false);
  assert.equal(getActiveToolIndex(state), 0);
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(state.browserToolIndex, 1);
  assert.equal(getActiveToolIndex(state), 1);
  state = tvReducer(state, { type: 'SET_TOOL', index: 7 });
  assert.equal(state.browserToolIndex, 7);
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(state.browserToolIndex, 0);

  // Turning Left Knob to Positions 3..5 (Open Channels) and Position 6 (Contact & Community) locks the Right Knob
  state = tvReducer(state, { type: 'SET_MAIN_DIAL_POSITION', position: 2 });
  assert.equal(getDefaultBroadcastChannel(state), 3);
  assert.equal(isRightKnobLocked(state), true);

  state = tvReducer(state, { type: 'SET_MAIN_DIAL_POSITION', position: 5 });
  assert.equal(getDefaultBroadcastChannel(state), 6);
  assert.equal(isRightKnobLocked(state), true);

  // Turning Left Knob back to Position 0 Down (MAIN_DIAL_DEMO_POS = 6) returns to Welcome Intro (channel 0)
  state = tvReducer(state, { type: 'SET_MAIN_DIAL_POSITION', position: MAIN_DIAL_DEMO_POS });
  assert.equal(state.demoMode, true);
  assert.equal(getDefaultBroadcastChannel(state), 0);
  assert.equal(isRightKnobLocked(state), true);

  // Agent Studio switch is locked while signed out
  state = tvReducer(state, { type: 'TOGGLE_AGENT_STUDIO' });
  assert.equal(state.workstationMode, 'low-sensory');
  state = tvReducer(state, { type: 'SET_AGENT_STUDIO', index: 2 });
  assert.equal(state.workstationMode, 'low-sensory');

  // Dimmers adjust Page Scroll (Dimmer A) & Zoom In (Dimmer B) in default view with zero glitch
  state = tvReducer(state, { type: 'SET_DIMMER_A', value: 0.75 });
  state = tvReducer(state, { type: 'SET_DIMMER_B', value: 0.5 });
  assert.equal(state.lowSensorySpeed, 0.75);
  assert.equal(state.lowSensoryGlow, 0.5);
  assert.equal(getDefaultPageScroll(state), 0.75);
  assert.equal(getDefaultZoomScale(state), 1.3);
  assert.equal(getActiveGlitchLevel(state), 0);

  // Global Studio button enters Global Studio and unlocks both knobs with glitch dimmer minimal (0.08) by default
  state = tvReducer(state, { type: 'TOGGLE_GLOBAL_STUDIO' });
  assert.equal(state.workstationMode, 'global-studio');
  assert.equal(isKnobsLocked(state), false);
  assert.equal(isRightKnobLocked(state), false);
  assert.equal(getActiveModePalette(state).primaryHex, STUDIOS[0].accentHex);
  assert.equal(getActiveGlitchLevel(state), 0.08);
  state = tvReducer(state, { type: 'SET_DIMMER_B', value: 0.84 });
  assert.equal(getActiveGlitchLevel(state), 0.84);

  // Signing in unlocks Agent Studio and opens Vault in left-knob down position (VAULT CORE, Data-Bank)
  state = tvReducer(state, { type: 'SET_AUTH_USER', user: MOCK_AUTH_USER });
  assert.equal(isAgentStudioLocked(state), false);
  state = tvReducer(state, { type: 'TOGGLE_AGENT_STUDIO' });
  assert.equal(state.workstationMode, 'agent-studio');
  assert.equal(state.demoMode, true);
  assert.equal(isKnobsLocked(state), false);
  assert.equal(isRightKnobLocked(state), false);
  assert.equal(getActiveAgentStudio(state).name, 'VAULT CORE');
  assert.equal(getActiveAgentTool(state).id, 'vault-databank');
  state = tvReducer(state, { type: 'SET_DIMMER_B', value: 0.45 });
  assert.equal(getActiveGlitchLevel(state), 0.45);

  // Signing out while in Agent Studio re-locks it and returns cleanly to default broadcast view
  state = tvReducer(state, { type: 'SET_AUTH_USER', user: null });
  assert.equal(isAgentStudioLocked(state), true);
  assert.equal(state.workstationMode, 'low-sensory');
  assert.equal(isKnobsLocked(state), false);
});

test('repurposed lower 6 buttons drive transport controls, audio toggle, pause, and settings flyout', () => {
  let state = INITIAL_TV_STATE;
  assert.equal(getTransportTimeScale('play'), 1);
  assert.equal(getTransportTimeScale('pause'), 0);
  assert.ok(getTransportTimeScale('rewind') < -1.5);
  assert.ok(getTransportTimeScale('forward') > 2.0);

  // Starts paused on Welcome Screen; pressing Pause before Play keeps it paused on Welcome
  state = tvReducer(state, { type: 'TOGGLE_PAUSE' });
  assert.equal(state.transportState, 'pause');
  assert.equal(state.introStarted, false);

  // Top row: Play starts the intro video, Forward/Rewind scrub smoothly
  state = tvReducer(state, { type: 'SET_TRANSPORT_STATE', transport: 'play' });
  assert.equal(state.transportState, 'play');
  assert.equal(state.introStarted, true);
  state = tvReducer(state, { type: 'SET_TRANSPORT_STATE', transport: 'rewind' });
  assert.equal(state.transportState, 'rewind');
  state = tvReducer(state, { type: 'SET_TRANSPORT_STATE', transport: 'forward' });
  assert.equal(state.transportState, 'forward');
  state = tvReducer(state, { type: 'SET_TRANSPORT_STATE', transport: 'play' });
  assert.equal(state.transportState, 'play');

  // Bottom row: Audio Toggle, Pause, Settings
  state = tvReducer(state, { type: 'TOGGLE_AUDIO' });
  assert.equal(state.audioEnabled, true);
  state = tvReducer(state, { type: 'TOGGLE_PAUSE' });
  assert.equal(state.transportState, 'pause');
  state = tvReducer(state, { type: 'TOGGLE_PAUSE' });
  assert.equal(state.transportState, 'play');
  state = tvReducer(state, { type: 'TOGGLE_SETTINGS' });
  assert.equal(state.settingsOpen, true);
  state = tvReducer(state, { type: 'SET_SETTINGS_OPEN', open: false });
  assert.equal(state.settingsOpen, false);

  // Restart resets timeline counter and stays active
  const prevRestartId = state.introRestartId;
  state = tvReducer(state, { type: 'RESTART_INTRO' });
  assert.equal(state.introRestartId, prevRestartId + 1);
  assert.equal(state.introStarted, true);
  assert.equal(state.transportState, 'play');
  assert.equal(state.introSlideIndex, 0);
});

test('Agent Studio defines 6 studio types with Positions 1-4 = LIBRARY/CRM/ERP/REGISTRAR, Position 5 = BLANK, and Position 6 = DEVICE CMS, plus Default Vault Right Knob', () => {
  assert.equal(AGENT_STUDIOS.length, 6);
  assert.deepEqual(
    AGENT_STUDIOS.map((s) => s.name),
    ['LIBRARY', 'CRM', 'ERP', 'REGISTRAR', 'BLANK', 'DEVICE CMS'],
  );
  for (const agent of AGENT_STUDIOS) {
    assert.equal(agent.tools.length, 8);
  }

  // Authenticate, then enter Agent Studio in left-knob down position (VAULT CORE -> Data-Bank at Position 1)
  let state = tvReducer(INITIAL_TV_STATE, { type: 'SET_AUTH_USER', user: MOCK_AUTH_USER });
  state = tvReducer(state, { type: 'TOGGLE_AGENT_STUDIO' });
  assert.equal(state.workstationMode, 'agent-studio');
  assert.equal(state.demoMode, true);
  assert.equal(getMainDialPosition(state), MAIN_DIAL_DEMO_POS);
  assert.equal(getActiveAgentStudio(state).name, 'VAULT CORE');
  assert.equal(getActiveAgentTool(state).id, 'vault-databank');
  assert.equal(getActiveModePalette(state).primaryHex, '#38bdf8');

  // Stationary down-position Vault ignores DEMO_ADVANCE
  state = tvReducer(state, { type: 'DEMO_ADVANCE' });
  assert.equal(state.demoMode, true);
  assert.equal(getActiveAgentTool(state).id, 'vault-databank');

  // Right knob cycles through:
  // Pos 2: Message Router (vault-mail)
  // Pos 3: 2FA Authenticator (sig-2fa-totp)
  // Pos 4: Digital Sign (sig-digital-sha2)
  // Pos 5: Analog Capture (sig-analog-capture)
  // Pos 6: Contract Tool (vault-contract)
  // Pos 7 & 8: Blank spaces (vault-blank-7, vault-blank-8)
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'vault-mail');
  assert.equal(getActiveAgentTool(state).name, 'Message Router');
  assert.equal(getSettingsTabForVaultTool('vault-mail'), 'mail');
  assert.equal(
    getVaultButtonCapabilities('vault-mail').cap3.label,
    'Trigger Public <form> (contact@myapp.av)',
  );

  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'sig-2fa-totp');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'sig-digital-sha2');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'sig-analog-capture');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'vault-contract');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'vault-blank-7');
  assert.equal(getActiveAgentTool(state).name, 'Blank');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'vault-blank-8');
  assert.equal(getActiveAgentTool(state).name, 'Blank');

  // Forward/Backward step navigation tabs cleanly across the 4 process steps
  state = tvReducer(state, { type: 'STEP_VAULT_PROCESS', delta: 1 });
  assert.equal(state.vaultStepIndex, 1);
  state = tvReducer(state, { type: 'STEP_VAULT_PROCESS', delta: -1 });
  assert.equal(state.vaultStepIndex, 0);

  // Turning Left Knob clockwise moves to 01 LIBRARY (Dashboard + 7 Right-Knob menu views), then 02 CRM
  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(state.demoMode, false);
  assert.equal(getActiveAgentStudio(state).number, '01');
  assert.equal(getActiveAgentStudio(state).name, 'LIBRARY');
  assert.equal(getActiveAgentTool(state).id, 'lib-dashboard');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'lib-books');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'lib-statistics');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'lib-members');

  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(state.workstationMode, 'agent-studio');
  assert.equal(getActiveAgentStudio(state).number, '02');
  assert.equal(getActiveAgentStudio(state).name, 'CRM');
  assert.equal(getActiveModePalette(state).primaryHex, '#10b981');
  assert.equal(getActiveAgentTool(state).id, 'crm-dashboard');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-records');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-tombstones');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-interactions');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-blank-5');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-blank-6');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-blank-7');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-blank-8');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'crm-dashboard');

  // Stepping to 03 ERP defaults to ERP KPI Dashboard (index 0) + 7 Right-Knob views
  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(getActiveAgentStudio(state).number, '03');
  assert.equal(getActiveAgentStudio(state).name, 'ERP');
  assert.equal(getActiveAgentTool(state).id, 'erp-dashboard');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'erp-sales');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'erp-liquidity');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'erp-income');

  // Stepping to 04 REGISTRAR cycles through its 5 tools + 3 blank slots and wraps at 8
  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(getActiveAgentStudio(state).number, '04');
  assert.equal(getActiveAgentStudio(state).name, 'REGISTRAR');
  assert.equal(getActiveAgentTool(state).id, 'reg-domains');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-contract');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-routing');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-tombstones');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-deploy');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-blank-6');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-blank-7');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-blank-8');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveAgentTool(state).id, 'reg-domains');

  // Tool capability & settings-tab mappings resolve per active Vault tool
  assert.equal(getSettingsTabForVaultTool('vault-databank'), 'databank');
  assert.equal(getSettingsTabForVaultTool('crm-dashboard'), 'crm');
  assert.equal(getSettingsTabForVaultTool('crm-records'), 'crm');
  assert.equal(getSettingsTabForVaultTool('crm-tombstones'), 'crm');
  assert.equal(getSettingsTabForVaultTool('crm-interactions'), 'crm');
  assert.equal(getSettingsTabForVaultTool('erp-dashboard'), 'erp');
  assert.equal(getSettingsTabForVaultTool('lib-books'), 'library');
  assert.equal(getSettingsTabForVaultTool('dcms-dashboard'), 'device-cms');
  assert.equal(getSettingsTabForVaultTool('reg-tombstones'), 'hosting');
  assert.equal(getSettingsTabForVaultTool('vault-calculator'), 'sim-crypt');
  assert.equal(getVaultButtonCapabilities('vault-databank').cap2.label, 'Mint +500 ΛVC Credits');
  assert.equal(getVaultButtonCapabilities('crm-tombstones').cap2.label, 'Append tombstone.av Retraction');
  assert.equal(getVaultButtonCapabilities('crm-tombstones').cap3.label, 'Test Refusal Guardrail');
  assert.equal(getVaultButtonCapabilities('erp-dashboard').cap2.label, 'Record +$5k Sale');
  assert.equal(getVaultButtonCapabilities('lib-books').cap2.label, 'Refine +1 Stage / Checkout');
  assert.equal(getVaultButtonCapabilities('lib-books').cap3.label, 'Publish .av to Data-Bank');
  assert.equal(getVaultButtonCapabilities('dcms-dashboard').cap3.label, 'Verify Vault Isolation');
  assert.equal(
    getVaultButtonCapabilities('reg-tombstones').cap3.label,
    'Record as Kill Switch (tombstone.av 410 Gone)',
  );
  assert.equal(
    getVaultButtonCapabilities('reg-deploy').cap2.label,
    'Play: Publish .holo & Update av.lock',
  );
  assert.equal(getVaultButtonCapabilities('vault-calculator').cap3.label, 'Run 1024 Qiskit Shots');

  // Dimmer A & Dimmer B drive Agent Studio focus, hash algorithm, secret reveal & vault filter
  state = tvReducer(state, { type: 'SET_DIMMER_A', value: 0.72 });
  state = tvReducer(state, { type: 'SET_DIMMER_B', value: 0.85 });
  assert.equal(state.agentDimmerA, 0.72);
  assert.equal(state.agentSecretRevealed, true);
  assert.equal(state.agentVaultFilter, 'digital');
  assert.equal(state.agentHashAlgIndex, 4);
});

test('all six global audiovisual studios define 8 tools (48 total) with 2 dimmers and 6 buttons each', () => {
  assert.equal(STUDIOS.length, 6);
  assert.equal(TOOLS_PER_STUDIO, 8);
  const names = STUDIOS.map((s) => s.name);
  assert.deepEqual(names, ['GLITCH', 'SYNTH', 'VECTOR', 'RADAR', 'HORIZON', 'TYPE']);
  for (const studio of STUDIOS) {
    assert.equal(studio.tools.length, 8);
    for (const tool of studio.tools) {
      assert.equal(tool.buttons.length, 6);
      assert.ok(tool.dimmerA.label.length > 0);
      assert.ok(tool.dimmerB.label.length > 0);
    }
  }
});

test('main channel knob includes straight-down DEMO mode at position 6 when unlocked', () => {
  assert.equal(MAIN_DIAL_POSITIONS, 7);
  assert.equal(MAIN_DIAL_DEMO_POS, 6);
  assert.equal(computeMainStudioKnobAngle(0, true), Math.PI);

  // In Global Studio, stepping from studio 0 lands on straight-down DEMO mode
  let state = tvReducer(INITIAL_TV_STATE, { type: 'TOGGLE_GLOBAL_STUDIO' });
  state = tvReducer(state, { type: 'SET_STUDIO', index: 0 });
  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: -1 });
  assert.equal(state.workstationMode, 'global-studio');
  assert.equal(state.demoMode, true);
  assert.equal(getMainDialPosition(state), MAIN_DIAL_DEMO_POS);

  // DEMO_ADVANCE cycles through studios and tools while staying in demoMode
  const prevStudio = state.studioIndex;
  state = tvReducer(state, { type: 'DEMO_ADVANCE' });
  assert.equal(state.demoMode, true);
  assert.equal(state.studioIndex, wrapIndex(prevStudio + 1, STUDIOS.length));

  // Stepping forward from DEMO returns cleanly to Studio 01
  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(state.demoMode, false);
  assert.equal(state.studioIndex, 0);
});

test('secondary tool knob cycles cleanly across all 8 levels per studio in Global Studio mode', () => {
  let state = tvReducer(INITIAL_TV_STATE, { type: 'TOGGLE_GLOBAL_STUDIO' });
  for (let i = 1; i <= 7; i++) {
    state = tvReducer(state, { type: 'NEXT_TOOL' });
    assert.equal(getActiveToolIndex(state), i);
  }
  assert.equal(getActiveTool(state).id, 'signal-collapse');
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(getActiveToolIndex(state), 0);
});

test('dimmers, variants, and invert persist independently across all 8 tools per studio', () => {
  let state = tvReducer(INITIAL_TV_STATE, { type: 'TOGGLE_GLOBAL_STUDIO' });
  state = tvReducer(state, { type: 'SET_TOOL', index: 6 });
  state = tvReducer(state, { type: 'SET_DIMMER_A', value: 0.91 });
  state = tvReducer(state, { type: 'SET_DIMMER_B', value: 0.22 });
  state = tvReducer(state, { type: 'PRESS_TOOL_BUTTON', buttonIndex: 2 });
  state = tvReducer(state, { type: 'PRESS_TOOL_BUTTON', buttonIndex: 5 });

  const params6 = getActiveToolParams(state);
  assert.equal(params6.dimmerA, 0.91);
  assert.equal(params6.dimmerB, 0.22);
  assert.equal(params6.variantIndex, 2);
  assert.equal(params6.invertActive, true);
  assert.equal(
    isToolButtonActive(params6, 5, state.audioEnabled, getActiveTool(state)),
    true,
  );

  // CYCLE_TOOL_VARIANT_POLARITY cycles cleanly across all 6 variant+invert states
  state = tvReducer(state, { type: 'CYCLE_TOOL_VARIANT_POLARITY' });
  assert.equal(getActiveToolParams(state).variantIndex, 0);
  assert.equal(getActiveToolParams(state).invertActive, false);

  // Switch to tool 7 -> gets its own defaults
  state = tvReducer(state, { type: 'SET_TOOL', index: 7 });
  assert.notEqual(getActiveToolParams(state).dimmerA, 0.91);

  // Switch back to tool 6 -> preserves sculpted dimmer state
  state = tvReducer(state, { type: 'SET_TOOL', index: 6 });
  assert.equal(getActiveToolParams(state).dimmerA, 0.91);
});

test('mini keyboard custom text and voice command parser route Agent and Global intents cleanly', () => {
  let state = tvReducer(INITIAL_TV_STATE, { type: 'TOGGLE_KEYBOARD' });
  assert.equal(state.keyboardOpen, true);
  state = tvReducer(state, { type: 'APPEND_CUSTOM_TEXT', char: 'Λ' });
  state = tvReducer(state, { type: 'APPEND_CUSTOM_TEXT', char: 'V' });
  assert.equal(state.customText, 'ΛV');
  state = tvReducer(state, { type: 'BACKSPACE_CUSTOM_TEXT' });
  assert.equal(state.customText, 'Λ');
  state = tvReducer(state, { type: 'CLEAR_CUSTOM_TEXT' });
  assert.equal(state.customText, '');

  assert.deepEqual(parseVoiceCommand('open personal library'), {
    kind: 'agent-studio',
    index: 0,
  });
  assert.deepEqual(parseVoiceCommand('open crm'), {
    kind: 'agent-studio',
    index: 1,
  });
  assert.deepEqual(parseVoiceCommand('open erp projects'), {
    kind: 'agent-studio',
    index: 2,
  });
  assert.deepEqual(parseVoiceCommand('open web hosting'), {
    kind: 'agent-studio',
    index: 3,
  });
  assert.deepEqual(parseVoiceCommand('open 2fa authenticator'), {
    kind: 'vault-down-tool',
    toolIndex: 2,
  });
  assert.deepEqual(parseVoiceCommand('open digital signature'), {
    kind: 'vault-down-tool',
    toolIndex: 3,
  });
  assert.deepEqual(parseVoiceCommand('analog signature vault'), {
    kind: 'vault-down-tool',
    toolIndex: 4,
  });
  assert.deepEqual(parseVoiceCommand('open contract tool'), {
    kind: 'vault-down-tool',
    toolIndex: 5,
  });
  assert.deepEqual(parseVoiceCommand('switch to radar'), {
    kind: 'studio',
    index: 3,
  });
  assert.deepEqual(parseVoiceCommand('demo mode'), { kind: 'demo' });
  assert.deepEqual(parseVoiceCommand('open keyboard'), { kind: 'keyboard', open: true });
  assert.deepEqual(parseVoiceCommand('write hello world'), {
    kind: 'set-text',
    text: 'hello world',
  });
});

test('Synth Studio button 4 syncs Web Audio toggle and clamps dimmers', () => {
  let state = tvReducer(INITIAL_TV_STATE, { type: 'SET_STUDIO', index: 1 });
  assert.equal(getActiveStudio(state).name, 'SYNTH');
  state = tvReducer(state, { type: 'PRESS_TOOL_BUTTON', buttonIndex: 4 });
  assert.equal(state.audioEnabled, true);

  state = tvReducer(state, { type: 'SET_DIMMER_A', value: Number.NaN });
  assert.equal(getActiveToolParams(state).dimmerA, 0);
  state = tvReducer(state, { type: 'SET_DIMMER_B', value: 2.5 });
  assert.equal(getActiveToolParams(state).dimmerB, 1);
  assert.equal(clamp01(0.42), 0.42);
  assert.equal(formatDimmerValue(getActiveTool(state).dimmerA, 0.5), '50%');
});

test('shortest-angle interpolation crosses the 6:00 DEMO boundary smoothly', () => {
  const fromStudio6 = computeMainStudioKnobAngle(5, false); // -3π/4 (-135 deg)
  const toDemo = computeMainStudioKnobAngle(5, true); // π (180 deg)
  const mid = lerpShortestAngle(fromStudio6, toDemo, 0.5);
  assert.ok(Math.abs(mid - (-Math.PI * 7) / 8) < 1e-6);
});

test('transition glitch, degauss, power envelope, and kinematics remain valid', () => {
  const mid = computeTransitionGlitch(0.34, 0.68);
  assert.equal(mid.showIncoming, true);
  assert.ok(mid.glitchIntensity > 0.7);
  assert.equal(computeTransitionGlitch(0.7, 0.68).done, true);

  assert.ok(Math.abs(computeDegaussWave(0.08, 1.25)) > 0.25);
  assert.equal(computeDegaussWave(1.3, 1.25), 0);

  assert.equal(computePowerEnvelope(0).luminance, 0);
  assert.equal(computePowerEnvelope(1).luminance, 1);

  assert.ok(computeContinuousKnobAngle(0) > computeContinuousKnobAngle(1));
  assert.ok(computeDetentKnobAngle(0, 8) > computeDetentKnobAngle(7, 8));
  assert.equal(computeDimmerY(0, 1.0), -0.5);

  const layout = computeTvFrameLayout(1440, 900);
  assert.equal(layout.bevelOffsetX, 0);
  assert.equal(layout.bevelOffsetY, 0);
});

test('mini-screen resting brightness scales cleanly without vertical meridian lines', () => {
  // Dimmed at rest in default low-sensory vs brighter when active in Global Studio or under impulse
  const restBrightness = computeMiniSceneRestBrightness(INITIAL_TV_STATE, 0);
  const studioState = tvReducer(INITIAL_TV_STATE, { type: 'TOGGLE_GLOBAL_STUDIO' });
  const activeBrightness = computeMiniSceneRestBrightness(studioState, 0.6);
  assert.ok(
    restBrightness < 0.48,
    `expected dimmed resting brightness < 0.48, got ${restBrightness}`,
  );
  assert.ok(
    activeBrightness > restBrightness + 0.25,
    `expected active brightness (${activeBrightness}) significantly brighter than rest (${restBrightness})`,
  );
});

test('intro video deck defines all 9 slides, chapter stepping, and retro timecodes', () => {
  assert.equal(INTRO_SLIDES.length, 9);
  assert.equal(INTRO_SLIDES[0].onScreenText, 'How to build your own internet.');
  assert.equal(INTRO_SLIDES[8].onScreenText, 'The internet belongs to you!');
  assert.ok(INTRO_TOTAL_DURATION_SEC > 90 && INTRO_TOTAL_DURATION_SEC < 180);

  const startSnap = getIntroSlideAtTime(0);
  assert.equal(startSnap.slideIndex, 0);

  const nextTime = stepIntroSlideTime(0, 1);
  assert.equal(getIntroSlideAtTime(nextTime).slideIndex, 1);

  const endSnap = getIntroSlideAtTime(INTRO_TOTAL_DURATION_SEC);
  assert.equal(endSnap.slideIndex, 8);
  assert.equal(formatRetroTimecode(65).slice(0, 5), '01:05');
});

test('bezel edge color remains fixed Slate Titanium in default view while dimmers control Page Scroll and Zoom In, center buttons match lower button vertical spacing, and studio/tool selection updates dimmers and buttons per studio per tool', () => {
  const defaultBezel = getBezelColorProfile(INITIAL_TV_STATE);
  assert.equal(defaultBezel.label, 'Slate Titanium');
  assert.equal(defaultBezel.shellHex, 0xffffff);

  const scrolledState = tvReducer(INITIAL_TV_STATE, { type: 'SET_DIMMER_A', value: 0.85 });
  const scrolledBezel = getBezelColorProfile(scrolledState);
  assert.equal(scrolledBezel.label, 'Slate Titanium');
  assert.equal(scrolledBezel.baseHex, defaultBezel.baseHex);
  assert.equal(getDefaultPageScroll(scrolledState), 0.85);

  // Verify Vault button aligns uniformly with the bottom 2x3 buttons, Push-to-Talk centers between knobs and Vault,
  // and mini-screen top padding matches horizontal side padding
  const fb = computeFallbackLayout(1440, 900);
  const knobStudio = fb.controls.find((c) => c.id === 'knob-studio')!;
  const btnGlobal = fb.controls.find((c) => c.id === 'btn-global')!;
  const btnAgent = fb.controls.find((c) => c.id === 'btn-signatures')!;
  const btn0 = fb.controls.find((c) => c.id === 'btn-0')!;
  const btn1 = fb.controls.find((c) => c.id === 'btn-1')!;
  const btn3 = fb.controls.find((c) => c.id === 'btn-3')!;
  assert.equal(btn0.top - btnAgent.top, btn3.top - btn0.top);
  assert.equal(btnAgent.left, btn1.left);
  assert.equal(btnAgent.width, btn1.width);
  assert.equal(btnAgent.height, btn1.height);
  assert.equal(btnGlobal.width, btn1.width);
  assert.equal(btnGlobal.height, btn1.height);
  const expectedPttCenterY = (knobStudio.top + knobStudio.height + btnAgent.top) * 0.5;
  const actualPttCenterY = btnGlobal.top + btnGlobal.height * 0.5;
  assert.ok(Math.abs(actualPttCenterY - expectedPttCenterY) <= 1);

  // Verify mini-screen is horizontally centered and has top/left/right padding equal to Main CRT top/left/bottom padding
  const mainRight = fb.mainScreen.left + fb.mainScreen.width;
  const mainBottomPad = 900 - (fb.mainScreen.top + fb.mainScreen.height);
  const miniLeftPad = fb.miniScreen.left - mainRight;
  const miniRightPad = 1440 - (fb.miniScreen.left + fb.miniScreen.width);
  assert.ok(Math.abs(miniLeftPad - miniRightPad) <= 1);
  assert.equal(fb.miniScreen.top, miniLeftPad);
  assert.equal(fb.mainScreen.top, fb.miniScreen.top);
  assert.equal(fb.mainScreen.left, fb.miniScreen.top);
  assert.equal(mainBottomPad, fb.miniScreen.top);

  // When a studio is selected, left knob changes studio, right knob changes tool, and dimmers & buttons change per studio per tool
  let studioState = tvReducer(INITIAL_TV_STATE, { type: 'TOGGLE_GLOBAL_STUDIO' });
  const glitchTool0 = getActiveTool(studioState);
  assert.equal(glitchTool0.dimmerA.label, 'Tear Density');
  assert.equal(glitchTool0.buttons[3].label, 'Burst Tear');

  // Right knob changes tool -> dimmers and buttons change for that tool
  studioState = tvReducer(studioState, { type: 'NEXT_TOOL' });
  const glitchTool1 = getActiveTool(studioState);
  assert.equal(glitchTool1.dimmerA.label, 'Sort Threshold');
  assert.equal(glitchTool1.buttons[3].label, 'Reseed Sort');

  // Left knob changes studio -> dimmers and buttons change for the new studio & tool
  studioState = tvReducer(studioState, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(getActiveStudio(studioState).name, 'SYNTH');
  const synthTool0 = getActiveTool(studioState);
  assert.equal(synthTool0.dimmerA.label, 'Harmonic Ratio');
  assert.equal(synthTool0.buttons[3].label, 'Pluck Voice');
  assert.equal(synthTool0.buttons[4].label, 'Audio Synth');
});

test('entering VΛULT removes keyboard, zooms mini-scene into logo sphere read-only terminal with ΛV input cursor, and provides Co-Pilot voice command confirmation and feedback', () => {
  // Open keyboard in default mode first
  let state = tvReducer(INITIAL_TV_STATE, { type: 'SET_KEYBOARD_OPEN', open: true });
  assert.equal(state.keyboardOpen, true);

  // Authenticate and enter VΛULT (agent-studio) -> keyboard is automatically closed and cannot be opened in VΛULT
  state = tvReducer(state, { type: 'SET_AUTH_USER', user: MOCK_AUTH_USER });
  state = tvReducer(state, { type: 'TOGGLE_AGENT_STUDIO' });
  assert.equal(state.workstationMode, 'agent-studio');
  assert.equal(state.keyboardOpen, false);

  state = tvReducer(state, { type: 'TOGGLE_KEYBOARD' });
  assert.equal(state.keyboardOpen, false);
  state = tvReducer(state, { type: 'SET_KEYBOARD_OPEN', open: true });
  assert.equal(state.keyboardOpen, false);

  // Verify mini-scene expands the sphere border across the full mini-screen and fades out meridian lines in VΛULT
  const restGeom = computeMiniSphereZoomGeometry({
    vaultZoom: 0,
    width: 896,
    height: 620,
    hoverBob: 0,
  });
  const vaultGeom = computeMiniSphereZoomGeometry({
    vaultZoom: 1,
    width: 896,
    height: 620,
    hoverBob: 0,
  });
  assert.equal(restGeom.circleRadius, 152);
  assert.equal(restGeom.meridianAlpha, 1);
  assert.equal(vaultGeom.circleRadius, 284);
  assert.equal(vaultGeom.halfW, 436);
  assert.equal(vaultGeom.halfH, 298);
  assert.equal(vaultGeom.cornerRadius, 22);
  assert.equal(vaultGeom.meridianAlpha, 0);
  assert.equal(vaultGeom.sphereCenterY, 310);
  assert.ok(vaultGeom.cameraDist < restGeom.cameraDist);
  assert.equal(vaultGeom.terminalAlpha, 1);
  assert.ok(vaultGeom.logoScale < 0.3, 'logo scales down to serve as the terminal input cursor');

  // Verify sphere becomes a read-only Co-Pilot terminal with the ΛV logo as the input cursor
  const snap0 = computeVaultTerminalSnapshot(state);
  assert.equal(snap0.isVaultActive, true);
  assert.equal(snap0.targetZoom, 1);
  assert.equal(snap0.cursorGlyph, 'ΛV');
  assert.ok(snap0.header.includes('VΛULT // CO-PILOT TERMINAL [READ-ONLY]'));

  // Issuing a Co-Pilot voice command produces immediate confirmation and feedback in the terminal
  const cmdResult = executeCopilotVoiceCommand(state, 'open contract tool');
  assert.equal(cmdResult.intent.kind, 'vault-down-tool');
  assert.ok(cmdResult.confirmation.includes('CO-PILOT CONFIRMED'));

  state = cmdResult.nextState;
  const snap1 = computeVaultTerminalSnapshot(state);
  assert.ok(snap1.commandLine.includes('OPEN CONTRACT TOOL'));
  assert.ok(snap1.confirmationLine.includes(cmdResult.confirmation));

  const libBooksCmd = parseVoiceCommand('open library books');
  assert.deepEqual(libBooksCmd, { kind: 'agent-studio', index: 0, toolIndex: 1 });
  const libMembersCmd = parseVoiceCommand('open library members');
  assert.deepEqual(libMembersCmd, { kind: 'agent-studio', index: 0, toolIndex: 3 });
});

test('while Vault Crypt Setup is active, knobs unlock so Left Knob switches to Import Seed, Right Knob cycles 5 cipher suites, Settings toggles input box entry control, and Play enters VΛULT', () => {
  let state = INITIAL_TV_STATE;
  assert.equal(state.cryptSetupOpen, false);
  assert.equal(isRightKnobLocked(state), true);

  // Opening Crypt Setup (via Lock button) unlocks right knob while setup is active
  state = tvReducer(state, { type: 'SET_CRYPT_SETUP_OPEN', open: true });
  assert.equal(state.cryptSetupOpen, true);
  assert.equal(state.cryptSetupMode, 'create');
  assert.equal(isKnobsLocked(state), false);
  assert.equal(isRightKnobLocked(state), false);
  assert.equal(getMainDialPosition(state), 0);

  // Left Knob switches between Initialize Seed ('create') and Import Seed ('import')
  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(state.cryptSetupMode, 'import');
  assert.equal(getMainDialPosition(state), 1);

  state = tvReducer(state, { type: 'STEP_MAIN_DIAL', delta: 1 });
  assert.equal(state.cryptSetupMode, 'create');
  assert.equal(getMainDialPosition(state), 0);

  state = tvReducer(state, { type: 'SET_MAIN_DIAL_POSITION', position: 1 });
  assert.equal(state.cryptSetupMode, 'import');

  // Right Knob cycles across all 5 cipher suites (SHA-256, SHA-384, SHA-512, SHA3-256, BLAKE2s-256)
  assert.equal(getActiveToolIndex(state), 0);
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(state.agentHashAlgIndex, 1);
  assert.equal(getActiveToolIndex(state), 1);
  state = tvReducer(state, { type: 'SET_TOOL', index: 4 });
  assert.equal(state.agentHashAlgIndex, 4);
  assert.equal(getActiveToolIndex(state), 4);
  state = tvReducer(state, { type: 'NEXT_TOOL' });
  assert.equal(state.agentHashAlgIndex, 0);

  // Settings button controls input box entries while Crypt Setup remains active
  state = tvReducer(state, { type: 'TOGGLE_SETTINGS' });
  assert.equal(state.settingsOpen, true);
  assert.equal(state.cryptSetupOpen, true);

  // Completing setup via Play provisions authUser, closes Crypt Setup, and enters VΛULT
  state = tvReducer(state, { type: 'SET_AUTH_USER', user: MOCK_AUTH_USER });
  state = tvReducer(state, { type: 'SET_CRYPT_SETUP_OPEN', open: false });
  state = tvReducer(state, { type: 'SET_SETTINGS_OPEN', open: false });
  state = tvReducer(state, { type: 'SET_WORKSTATION_MODE', mode: 'agent-studio' });
  assert.equal(state.cryptSetupOpen, false);
  assert.equal(state.workstationMode, 'agent-studio');
  assert.equal(getActiveAgentStudio(state).name, 'VAULT CORE');
});

test('computeCrtAspectFit keeps circles strictly 1:1 round and scales smaller proportionally as CRT width decreases', () => {
  const canvasW = 1280;
  const canvasH = 768;
  const playButtonR = 118;

  // Test across narrow mobile/tablet, standard laptop, desktop 1080p, and ultrawide apertures
  const samples = [
    { screenW: 360, screenH: 640 },
    { screenW: 540, screenH: 680 },
    { screenW: 960, screenH: 760 },
    { screenW: 1200, screenH: 720 },
    { screenW: 1600, screenH: 700 },
  ];

  let prevNarrowPhysDiameter = 0;
  for (const { screenW, screenH } of samples) {
    const aspect = screenW / screenH;
    const fit = computeCrtAspectFit(canvasW, canvasH, aspect);
    const physW = (playButtonR * 2 * fit.scaleX / canvasW) * screenW;
    const physH = (playButtonR * 2 * fit.scaleY / canvasH) * screenH;

    // Exact 1:1 circle on screen — never an oval
    assert.ok(
      Math.abs(physW - physH) < 1e-6,
      `expected round circle at ${screenW}x${screenH}, got ${physW.toFixed(2)}x${physH.toFixed(2)}`,
    );

    if (aspect <= canvasW / canvasH) {
      assert.equal(fit.scaleX, 1);
      assert.ok(physW > prevNarrowPhysDiameter, 'expected physical diameter to scale proportionally with screen width');
      prevNarrowPhysDiameter = physW;
    } else {
      assert.equal(fit.scaleY, 1);
      assert.ok(fit.scaleX < 1);
    }
  }
});

test('VΛULT retro read-only terminal tracks Gemini chat messages, voice status, and audio mute toggle', () => {
  let state = tvReducer(INITIAL_TV_STATE, { type: 'SET_AUTH_USER', user: MOCK_AUTH_USER });
  state = tvReducer(state, { type: 'TOGGLE_AGENT_STUDIO' });
  assert.equal(state.workstationMode, 'agent-studio');
  assert.equal(state.vaultAudioMuted, false);
  assert.equal(state.vaultChatStatus, 'idle');

  state = tvReducer(state, { type: 'SET_VAULT_CHAT_STATUS', status: 'thinking' });
  state = tvReducer(state, {
    type: 'APPEND_VAULT_CHAT_MESSAGE',
    role: 'user',
    text: 'Summarize my active vault view',
  });
  state = tvReducer(state, {
    type: 'APPEND_VAULT_CHAT_MESSAGE',
    role: 'assistant',
    text: 'You are in Vault Core Data-Bank with local cryptographic sealing ready.',
  });
  state = tvReducer(state, { type: 'SET_VAULT_CHAT_STATUS', status: 'speaking' });

  const speakingSnap = computeVaultTerminalSnapshot(state);
  assert.equal(speakingSnap.audioMuted, false);
  assert.equal(speakingSnap.chatStatus, 'speaking');
  assert.equal(speakingSnap.cursorPrompt, 'TTY0:SPK> ');
  assert.ok(
    speakingSnap.chatMessages.some(
      (m) => m.role === 'assistant' && m.text.includes('Vault Core Data-Bank'),
    ),
  );

  // Muting Vault audio silences active speaking state cleanly
  state = tvReducer(state, { type: 'TOGGLE_VAULT_AUDIO_MUTE' });
  assert.equal(state.vaultAudioMuted, true);
  assert.equal(state.vaultChatStatus, 'idle');

  const mutedSnap = computeVaultTerminalSnapshot(state);
  assert.equal(mutedSnap.audioMuted, true);
  assert.equal(mutedSnap.chatStatus, 'idle');
  assert.equal(mutedSnap.cursorPrompt, 'TTY0:RO > ');
});



