import { BROWSER_TOOL_COUNT } from './browserStore';

export type TwinArchetype =
  | 'databend'
  | 'harmonic'
  | 'hypercube'
  | 'orbital'
  | 'horizon'
  | 'glyph';

export interface DimmerSpec {
  label: string;
  hint: string;
  unit: string;
  minDisplay: number;
  maxDisplay: number;
  defaultValue: number;
}

export type ToolButtonKind = 'radio' | 'momentary' | 'toggle';

export interface ToolButtonSpec {
  label: string;
  hint: string;
  kind: ToolButtonKind;
  radioIndex?: number;
  defaultActive?: boolean;
  controlsAudio?: boolean;
  triggersDegauss?: boolean;
}

export interface StudioToolDefinition {
  id: string;
  name: string;
  summary: string;
  dimmerA: DimmerSpec;
  dimmerB: DimmerSpec;
  buttons: [
    ToolButtonSpec,
    ToolButtonSpec,
    ToolButtonSpec,
    ToolButtonSpec,
    ToolButtonSpec,
    ToolButtonSpec,
  ];
}

export const TOOLS_PER_STUDIO = 8;

export interface StudioDefinition {
  id: string;
  number: string;
  name: string;
  tagline: string;
  accentHex: string;
  secondaryHex: string;
  spillHex: number;
  twinArchetype: TwinArchetype;
  tools: [
    StudioToolDefinition,
    StudioToolDefinition,
    StudioToolDefinition,
    StudioToolDefinition,
    StudioToolDefinition,
    StudioToolDefinition,
    StudioToolDefinition,
    StudioToolDefinition,
  ];
}

function makeTool(
  id: string,
  name: string,
  summary: string,
  dimmerA: DimmerSpec,
  dimmerB: DimmerSpec,
  variants: [string, string, string],
  actionBtn: { label: string; hint: string; triggersDegauss?: boolean },
  holdBtn: { label: string; hint: string; controlsAudio?: boolean },
  invertBtn: { label: string; hint: string },
): StudioToolDefinition {
  return {
    id,
    name,
    summary,
    dimmerA,
    dimmerB,
    buttons: [
      { label: variants[0], hint: 'Variant 1', kind: 'radio', radioIndex: 0, defaultActive: true },
      { label: variants[1], hint: 'Variant 2', kind: 'radio', radioIndex: 1, defaultActive: false },
      { label: variants[2], hint: 'Variant 3', kind: 'radio', radioIndex: 2, defaultActive: false },
      {
        label: actionBtn.label,
        hint: actionBtn.hint,
        kind: 'momentary',
        triggersDegauss: actionBtn.triggersDegauss,
      },
      {
        label: holdBtn.label,
        hint: holdBtn.hint,
        kind: 'toggle',
        defaultActive: false,
        controlsAudio: holdBtn.controlsAudio,
      },
      {
        label: invertBtn.label,
        hint: invertBtn.hint,
        kind: 'toggle',
        defaultActive: false,
      },
    ],
  };
}

export const STUDIOS: readonly StudioDefinition[] = [
  {
    id: 'glitch',
    number: '01',
    name: 'GLITCH',
    tagline: 'DATABEND & CHROMA LAB',
    accentHex: '#f43f5e',
    secondaryHex: '#38bdf8',
    spillHex: 0xf43f5e,
    twinArchetype: 'databend',
    tools: [
      makeTool(
        'slice-tear',
        'Slice Tear',
        'Horizontal scanline shear & databend blocks',
        { label: 'Tear Density', hint: 'Active horizontal tear slices', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Chroma Split', hint: 'RGB separation distance', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['H-Slice', 'Block Tear', 'Scan Shear'],
        { label: 'Burst Tear', hint: 'Fire instant glitch shock', triggersDegauss: true },
        { label: 'Freeze Frame', hint: 'Hold current databend frame' },
        { label: 'Invert Polarity', hint: 'Flip studio & twin polarity' },
      ),
      makeTool(
        'pixel-sort',
        'Pixel Sort',
        'Thresholded luminance streak sorting',
        { label: 'Sort Threshold', hint: 'Luminance cutoff gate', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Streak Length', hint: 'Smear ribbon span', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Horizontal', 'Vertical', 'Diagonal'],
        { label: 'Reseed Sort', hint: 'Shuffle sort seed matrix' },
        { label: 'Freeze Frame', hint: 'Hold sorted streak field' },
        { label: 'Invert Polarity', hint: 'Invert luminance polarity' },
      ),
      makeTool(
        'chroma-drift',
        'Chroma Drift',
        'Phase-separated prismatic signal drift',
        { label: 'Phase Spread', hint: 'RGB channel drift offset', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Wave Warp', hint: 'Sinusoidal carrier bend', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['RGB Prism', 'Rose-Cyan', 'Ghost Trail'],
        { label: 'Degauss Coil', hint: 'Magnetic shadow-mask pulse', triggersDegauss: true },
        { label: 'Freeze Frame', hint: 'Pause phase drift' },
        { label: 'Invert Polarity', hint: 'Flip spectral polarity' },
      ),
      makeTool(
        'feedback-storm',
        'Feedback Storm',
        'Recursive scanline echo & chaos gate',
        { label: 'Loop Gain', hint: 'Recursive signal intensity', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Jitter Rate', hint: 'Stepped clock frequency', unit: 'Hz', minDisplay: 4, maxDisplay: 30, defaultValue: 0.08 },
        ['Echo Ring', 'Mirror Fold', 'Chaos Gate'],
        { label: 'Shock Burst', hint: 'Inject random noise spike', triggersDegauss: true },
        { label: 'Freeze Frame', hint: 'Latch feedback frame' },
        { label: 'Invert Polarity', hint: 'Invert feedback polarity' },
      ),
      makeTool(
        'vhs-tracking',
        'VHS Tracking',
        'Analog tape head-switch bands & skew',
        { label: 'Track Skew', hint: 'Horizontal tape bending', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Tape Snow', hint: 'Oxide dropout noise level', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['SP Deck', 'LP Drift', 'EP Dropout'],
        { label: 'Head Switch', hint: 'Jump analog tracking bar', triggersDegauss: true },
        { label: 'Freeze Frame', hint: 'Pause tape transport' },
        { label: 'Invert Polarity', hint: 'Invert tape signal' },
      ),
      makeTool(
        'bitcrush-mosaic',
        'Bitcrush Mosaic',
        'Quantized macro-block codec artifacts',
        { label: 'Block Size', hint: 'Compression macro-block scale', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Codec Drift', hint: 'Motion vector smear offset', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['4×4 Macro', '8×8 Keyframe', 'I-Frame Tear'],
        { label: 'Drop Keyframe', hint: 'Corrupt motion buffer' },
        { label: 'Freeze Frame', hint: 'Hold mosaic buffer' },
        { label: 'Invert Polarity', hint: 'Invert block palette' },
      ),
      makeTool(
        'interlace-ghost',
        'Interlace Ghost',
        'Even/odd field comb & phosphor persistence',
        { label: 'Field Split', hint: 'Even/odd line horizontal lag', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Phosphor Trail', hint: 'Afterimage decay tail', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Even/Odd', 'Tri-Field', 'Comb Sync'],
        { label: 'Sync Pulse', hint: 'Desync field cadence', triggersDegauss: true },
        { label: 'Freeze Frame', hint: 'Hold interlace pair' },
        { label: 'Invert Polarity', hint: 'Invert field contrast' },
      ),
      makeTool(
        'signal-collapse',
        'Signal Collapse',
        'Radial cathode fold & magnetic sync drop',
        { label: 'Collapse Depth', hint: 'Radial fold compression', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        { label: 'Arc Jitter', hint: 'Deflection coil instability', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Beam Pinch', 'Coil Fold', 'Singularity'],
        { label: 'Arc Discharge', hint: 'Trigger deflection surge', triggersDegauss: true },
        { label: 'Freeze Frame', hint: 'Freeze collapse state' },
        { label: 'Invert Polarity', hint: 'Invert deflection field' },
      ),
    ],
  },
  {
    id: 'synth',
    number: '02',
    name: 'SYNTH',
    tagline: 'HARMONIC AUDIOVISUAL DECK',
    accentHex: '#a78bfa',
    secondaryHex: '#38bdf8',
    spillHex: 0x8b5cf6,
    twinArchetype: 'harmonic',
    tools: [
      makeTool(
        'lissajous-osc',
        'Lissajous Osc',
        'Dual-axis harmonic phase oscilloscope',
        { label: 'Harmonic Ratio', hint: 'X/Y frequency balance', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.64 },
        { label: 'FM Depth', hint: 'Frequency modulation index', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['3:2 Fifth', '5:4 Major', '7:5 Drift'],
        { label: 'Pluck Voice', hint: 'Trigger harmonic synth note' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Flip oscillator phase' },
      ),
      makeTool(
        'spectral-deck',
        'Spectral Deck',
        '32-band reactive harmonic analyzer',
        { label: 'Carrier Pitch', hint: 'Fundamental oscillator pitch', unit: 'Hz', minDisplay: 55, maxDisplay: 440, defaultValue: 0.48 },
        { label: 'Resonance', hint: 'Spectral filter Q peak', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Sine Bank', 'Saw Stack', 'Pulse Matrix'],
        { label: 'Chord Trigger', hint: 'Fire triad synth chord' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Invert spectral polarity' },
      ),
      makeTool(
        'fm-ribbon',
        'FM Ribbon',
        'Stereo modulated carrier wave deck',
        { label: 'Mod Index', hint: 'Modulator harmonic depth', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.58 },
        { label: 'Detune Spread', hint: 'Stereo chorus width', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Dual Wave', 'Tri Chorus', 'Sub Octave'],
        { label: 'Pitch Ping', hint: 'Strike resonant FM bell' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Invert carrier ribbon' },
      ),
      makeTool(
        'step-matrix',
        'Step Matrix',
        '16-step generative pulse sequencer',
        { label: 'Tempo', hint: 'Sequencer clock rate', unit: 'BPM', minDisplay: 70, maxDisplay: 170, defaultValue: 0.52 },
        { label: 'Gate Decay', hint: 'Step envelope sustain', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Arpeggio', 'Poly Pulse', 'Acid Line'],
        { label: 'Mutate Pattern', hint: 'Randomize 16-step notes' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Invert step polarity' },
      ),
      makeTool(
        'phase-ring',
        'Phase Ring',
        'Polar circular harmonic oscilloscope',
        { label: 'Harmonic Lobes', hint: 'Radial standing wave count', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.6 },
        { label: 'Ring Depth', hint: 'Radial excursion amplitude', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Mono Ring', 'Dual Phase', 'Halo Harmonics'],
        { label: 'Pulse Ring', hint: 'Strike circular harmonic' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Invert radial phase' },
      ),
      makeTool(
        'chord-lattice',
        'Chord Lattice',
        'Vibrating harmonic strings & overtone nodes',
        { label: 'String Tension', hint: 'Overtone oscillation speed', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.54 },
        { label: 'Harmonic Span', hint: 'String vibration excursion', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Fifths', 'Minor 9th', 'Suspended'],
        { label: 'Strum Strings', hint: 'Pluck all harmonic strings' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Invert string polarity' },
      ),
      makeTool(
        'envelope-adsr',
        'Envelope ADSR',
        'Live sculpted amplitude envelope & LFO',
        { label: 'Attack / Decay', hint: 'Transient slope sharpness', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.46 },
        { label: 'Sustain Level', hint: 'Body hold contour height', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Pluck Env', 'Pad Swell', 'Gate Stutter'],
        { label: 'Retrigger Env', hint: 'Fire new envelope gate' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Invert envelope contour' },
      ),
      makeTool(
        'sub-pressure',
        'Sub Pressure',
        'Concentric low-frequency bass shockwaves',
        { label: 'Sub Freq', hint: 'Low-end pulse rate', unit: 'Hz', minDisplay: 24, maxDisplay: 96, defaultValue: 0.5 },
        { label: 'Pressure Gain', hint: 'Shockwave ring compression', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['808 Sub', 'Reese Bass', 'Pulse Thump'],
        { label: 'Drop Sub', hint: 'Trigger deep bass drop' },
        { label: 'Audio Synth', hint: 'Toggle live Web Audio drone', controlsAudio: true },
        { label: 'Phase Invert', hint: 'Invert pressure phase' },
      ),
    ],
  },
  {
    id: 'vector',
    number: '03',
    name: 'VECTOR',
    tagline: '4D PROJECTION & POLYHEDRA',
    accentHex: '#38bdf8',
    secondaryHex: '#e2e8f0',
    spillHex: 0x38bdf8,
    twinArchetype: 'hypercube',
    tools: [
      makeTool(
        'tesseract-4d',
        'Tesseract 4D',
        '4D hypercube stereographic projection',
        { label: 'W-Axis Spin', hint: '4th-dimension rotation rate', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.58 },
        { label: 'Core Scale', hint: 'Inner/outer hyper-shell ratio', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Hypercube', 'Dual Octa', 'Prism Core'],
        { label: 'Flip 4D Axis', hint: 'Impulse-flip hyper-plane' },
        { label: 'Lock Rotation', hint: 'Freeze 4D rotation angle' },
        { label: 'Invert Depth', hint: 'Reverse stereographic depth' },
      ),
      makeTool(
        'geodesic-dome',
        'Geodesic Core',
        'Morphing spherical wireframe lattice',
        { label: 'Subdivision', hint: 'Latitude & longitude density', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.6 },
        { label: 'Radial Pulse', hint: 'Harmonic vertex breathing', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Wireframe', 'Node Verts', 'Dual Shell'],
        { label: 'Shockwave', hint: 'Send radial lattice pulse' },
        { label: 'Lock Rotation', hint: 'Hold geodesic orientation' },
        { label: 'Invert Depth', hint: 'Turn shell inside-out' },
      ),
      makeTool(
        'torus-knot',
        'Torus Knot',
        'Parametric 3D ribbon knot projection',
        { label: 'Twist Ratio', hint: 'Parametric winding density', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.54 },
        { label: 'Ribbon Width', hint: 'Cross-section span', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['2:3 Knot', '3:5 Knot', '5:8 Braid'],
        { label: 'Spin Impulse', hint: 'Kick angular momentum' },
        { label: 'Lock Rotation', hint: 'Freeze knot spin' },
        { label: 'Invert Depth', hint: 'Invert ribbon winding' },
      ),
      makeTool(
        'vector-field',
        'Vector Field',
        'Interactive curl & dipole flow lattice',
        { label: 'Vortex Curl', hint: 'Rotational field torque', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.68 },
        { label: 'Grid Density', hint: 'Vector arrow resolution', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Curl Flow', 'Dipole Well', 'Wave Grid'],
        { label: 'Seed Attractor', hint: 'Spawn new field pole' },
        { label: 'Lock Rotation', hint: 'Hold flow streamlines' },
        { label: 'Invert Depth', hint: 'Reverse vector arrows' },
      ),
      makeTool(
        'mobius-strip',
        'Möbius Strip',
        'Twisted single-sided 3D manifold mesh',
        { label: 'Half-Twists', hint: 'Topological twist velocity', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.55 },
        { label: 'Band Width', hint: 'Surface ribbon breadth', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Single Twist', 'Triple Twist', 'Mesh Ribs'],
        { label: 'Flip Surface', hint: 'Impulse-invert band twist' },
        { label: 'Lock Rotation', hint: 'Freeze manifold angle' },
        { label: 'Invert Depth', hint: 'Invert topological chirality' },
      ),
      makeTool(
        'helix-lattice',
        'Helix Lattice',
        'Counter-rotating double-helix strand array',
        { label: 'Helix Pitch', hint: 'Turn density along axis', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.62 },
        { label: 'Strand Radius', hint: 'Radial separation width', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Double Helix', 'Triple Braid', 'Rung Mesh'],
        { label: 'Phase Kick', hint: 'Pulse base-pair rungs' },
        { label: 'Lock Rotation', hint: 'Hold strand rotation' },
        { label: 'Invert Depth', hint: 'Reverse helix handedness' },
      ),
      makeTool(
        'platonic-nest',
        'Platonic Nest',
        'Concentric rotating polyhedral shells',
        { label: 'Shell Spin', hint: 'Counter-rotation differential', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.6 },
        { label: 'Nest Ratio', hint: 'Inner-to-outer scale spacing', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Octa + Cube', 'Tri Prism', 'Star Cage'],
        { label: 'Align Shells', hint: 'Snap harmonic alignment' },
        { label: 'Lock Rotation', hint: 'Freeze nested shells' },
        { label: 'Invert Depth', hint: 'Invert inner/outer shells' },
      ),
      makeTool(
        'lorenz-orbit',
        'Lorenz Orbit',
        '3D chaotic strange-attractor trajectory',
        { label: 'Chaos Rho', hint: 'Attractor wing expansion', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.64 },
        { label: 'Trail Length', hint: 'Visible phase-space ribbon', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Butterfly', 'Dual Wing', 'Point Cloud'],
        { label: 'Perturb Seed', hint: 'Nudge chaotic orbit seed' },
        { label: 'Lock Rotation', hint: 'Hold attractor camera' },
        { label: 'Invert Depth', hint: 'Mirror attractor wings' },
      ),
    ],
  },
  {
    id: 'radar',
    number: '04',
    name: 'RADAR',
    tagline: 'ORBITAL TELEMETRY & SONAR',
    accentHex: '#22d3ee',
    secondaryHex: '#34d399',
    spillHex: 0x22d3ee,
    twinArchetype: 'orbital',
    tools: [
      makeTool(
        'sweep-lock',
        'Sweep Lock',
        'Phosphor sector radar & waypoint lock',
        { label: 'Sweep Rate', hint: 'Beam rotation velocity', unit: 'RPM', minDisplay: 6, maxDisplay: 60, defaultValue: 0.52 },
        { label: 'Range Zoom', hint: 'Sector ring magnification', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Cyan Phos', 'Amber Lock', 'Emerald'],
        { label: 'Drop Beacon', hint: 'Lock new orbital target' },
        { label: 'Hold Sweep', hint: 'Pause rotating radar beam' },
        { label: 'Invert Azimuth', hint: 'Reverse sweep direction' },
      ),
      makeTool(
        'orbit-solver',
        'Orbit Solver',
        'Multi-body elliptical trajectory map',
        { label: 'Orbital Speed', hint: 'Time-warp velocity', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.56 },
        { label: 'Eccentricity', hint: 'Elliptical orbit stretch', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['LEO Rings', 'Polar Sync', 'Lagrange'],
        { label: 'Launch Craft', hint: 'Inject orbital satellite' },
        { label: 'Hold Sweep', hint: 'Freeze orbital motion' },
        { label: 'Invert Azimuth', hint: 'Retrograde orbit polarity' },
      ),
      makeTool(
        'sonar-array',
        'Sonar Array',
        'Multi-source acoustic wave interference',
        { label: 'Ping Freq', hint: 'Wavefront spacing', unit: 'kHz', minDisplay: 12, maxDisplay: 96, defaultValue: 0.6 },
        { label: 'Wave Gain', hint: 'Interference contrast', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Dual Source', 'Quad Array', 'Phase Beam'],
        { label: 'Emit Ping', hint: 'Fire high-energy sonar ring' },
        { label: 'Hold Sweep', hint: 'Freeze interference field' },
        { label: 'Invert Azimuth', hint: 'Invert wave troughs' },
      ),
      makeTool(
        'sector-mesh',
        'Sector Mesh',
        'Isometric radar elevation contour grid',
        { label: 'Tilt Angle', hint: 'Elevation perspective', unit: 'deg', minDisplay: 15, maxDisplay: 75, defaultValue: 0.58 },
        { label: 'Scan Gain', hint: 'Contour peak amplitude', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Topo Grid', 'Target Box', 'Heat Ring'],
        { label: 'Scan Pulse', hint: 'Sweep elevation ping' },
        { label: 'Hold Sweep', hint: 'Pause contour drift' },
        { label: 'Invert Azimuth', hint: 'Invert elevation wells' },
      ),
      makeTool(
        'doppler-cone',
        'Doppler Cone',
        'Mach-shifted moving transmitter wavefronts',
        { label: 'Mach Ratio', hint: 'Emitter velocity vs wave speed', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.62 },
        { label: 'Pulse Density', hint: 'Concentric wavefront count', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Subsonic', 'Transonic', 'Shock Cone'],
        { label: 'Emit Burst', hint: 'Release high-gain wavefront' },
        { label: 'Hold Sweep', hint: 'Freeze Doppler cone' },
        { label: 'Invert Azimuth', hint: 'Reverse flight vector' },
      ),
      makeTool(
        'triangulation',
        'Triangulation',
        'Three-station intersecting bearing solver',
        { label: 'Drift Speed', hint: 'Target trajectory velocity', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.5 },
        { label: 'Arc Span', hint: 'Bearing sweep cone width', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['3-Node Lock', 'Cross Fix', 'Range Tri'],
        { label: 'Relock Fix', hint: 'Acquire new triangulation fix' },
        { label: 'Hold Sweep', hint: 'Lock current bearing fix' },
        { label: 'Invert Azimuth', hint: 'Mirror station geometry' },
      ),
      makeTool(
        'lidar-slice',
        'Lidar Slice',
        'Sweeping vertical laser elevation scanner',
        { label: 'Scan Rate', hint: 'Laser beam sweep cadence', unit: 'Hz', minDisplay: 10, maxDisplay: 120, defaultValue: 0.6 },
        { label: 'Point Depth', hint: 'Terrain point-cloud relief', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Point Cloud', 'Profile Cut', 'Dual Beam'],
        { label: 'Capture Slice', hint: 'Flash lidar calibration line' },
        { label: 'Hold Sweep', hint: 'Pause lidar sweep' },
        { label: 'Invert Azimuth', hint: 'Invert scan relief' },
      ),
      makeTool(
        'gravity-well',
        'Gravity Well',
        'Curved spacetime geodesic mass funnel',
        { label: 'Mass Depth', hint: 'Gravitational well curvature', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.66 },
        { label: 'Grid Mesh', hint: 'Spacetime lattice density', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Single Well', 'Binary Pull', 'Ring Orbit'],
        { label: 'Pulse Mass', hint: 'Send gravitational ripple' },
        { label: 'Hold Sweep', hint: 'Freeze orbital curvature' },
        { label: 'Invert Azimuth', hint: 'Flip to anti-gravity peak' },
      ),
    ],
  },
  {
    id: 'horizon',
    number: '05',
    name: 'HORIZON',
    tagline: 'VECTOR TERRAIN & WARP',
    accentHex: '#f59e0b',
    secondaryHex: '#38bdf8',
    spillHex: 0xf59e0b,
    twinArchetype: 'horizon',
    tools: [
      makeTool(
        'ridge-runner',
        'Ridge Runner',
        'Infinite scrolling vector horizon grid',
        { label: 'Cruise Speed', hint: 'Forward terrain velocity', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.62 },
        { label: 'Peak Height', hint: 'Mountain ridge altitude', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Solar Dusk', 'Slate Wire', 'Crimson'],
        { label: 'Warp Boost', hint: 'Trigger speed surge' },
        { label: 'Freeze Flight', hint: 'Hold terrain camera' },
        { label: 'Invert Horizon', hint: 'Flip sky & ground grid' },
      ),
      makeTool(
        'solar-eclipse',
        'Solar Eclipse',
        'Venetian monolith sun & corona slices',
        { label: 'Sun Altitude', hint: 'Solar elevation above line', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.64 },
        { label: 'Slice Cut', hint: 'Horizontal cutout spacing', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Venetian', 'Corona Ring', 'Binary Sun'],
        { label: 'Flare Pulse', hint: 'Trigger solar shock ring' },
        { label: 'Freeze Flight', hint: 'Pause eclipse drift' },
        { label: 'Invert Horizon', hint: 'Negative eclipse inversion' },
      ),
      makeTool(
        'warp-tunnel',
        'Warp Tunnel',
        'Converging 3D geometric light conduit',
        { label: 'Tunnel Speed', hint: 'Ring approach rate', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.68 },
        { label: 'Vortex Twist', hint: 'Spiral corridor rotation', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Hex Conduit', 'Circle Tube', 'Square'],
        { label: 'Hyper Jump', hint: 'Fire tunnel flash surge' },
        { label: 'Freeze Flight', hint: 'Hold tunnel depth' },
        { label: 'Invert Horizon', hint: 'Reverse tunnel travel' },
      ),
      makeTool(
        'vector-peaks',
        'Vector Peaks',
        'Scrolling wire-mesh canyon topography',
        { label: 'Canyon Scale', hint: 'Ridge wave frequency', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.56 },
        { label: 'Horizon Glow', hint: 'Atmospheric depth falloff', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Canyon Wire', 'Mesa Plates', 'Star Dome'],
        { label: 'Quake Shift', hint: 'Reseed terrain topography' },
        { label: 'Freeze Flight', hint: 'Pause canyon scroll' },
        { label: 'Invert Horizon', hint: 'Invert canyon relief' },
      ),
      makeTool(
        'orbital-ring',
        'Orbital Ring',
        'Planetary megastructure halo over grid',
        { label: 'Ring Tilt', hint: 'Megastructure inclination', unit: 'deg', minDisplay: 5, maxDisplay: 65, defaultValue: 0.52 },
        { label: 'Halo Speed', hint: 'Orbital band rotation', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Halo Arc', 'Dual Band', 'Dock Spire'],
        { label: 'Beacon Flash', hint: 'Pulse orbital docking lights' },
        { label: 'Freeze Flight', hint: 'Pause orbital halo' },
        { label: 'Invert Horizon', hint: 'Invert planetary hemisphere' },
      ),
      makeTool(
        'starfield-warp',
        'Starfield Warp',
        'Hyper-velocity streaking starlight field',
        { label: 'Warp Factor', hint: 'Star streak velocity', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.68 },
        { label: 'Star Density', hint: 'Active star streak count', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Amber Warp', 'Ice Hyper', 'Rose Slip'],
        { label: 'Jump Flash', hint: 'Trigger hyperspace flash' },
        { label: 'Freeze Flight', hint: 'Hold starfield frame' },
        { label: 'Invert Horizon', hint: 'Reverse warp direction' },
      ),
      makeTool(
        'skyline-prime',
        'Skyline PRIME',
        'Minimalist architectural monolith horizon',
        { label: 'Glide Speed', hint: 'Parallax boulevard speed', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.54 },
        { label: 'Tower Height', hint: 'Architectural monolith scale', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Citadel', 'Wire Towers', 'Spire Row'],
        { label: 'Grid Pulse', hint: 'Sweep city beacon lights' },
        { label: 'Freeze Flight', hint: 'Hold skyline parallax' },
        { label: 'Invert Horizon', hint: 'Mirror reflected skyline' },
      ),
      makeTool(
        'twin-moons',
        'Twin Moons',
        'Dual moons rising over liquid wire mirror',
        { label: 'Moon Phase', hint: 'Orbital separation & rise', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.58 },
        { label: 'Ripple Swell', hint: 'Mirrored horizon wave shimmer', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Amber Pair', 'Silver Tide', 'Eclipse Duo'],
        { label: 'Tide Pulse', hint: 'Send liquid horizon ripple' },
        { label: 'Freeze Flight', hint: 'Pause lunar drift' },
        { label: 'Invert Horizon', hint: 'Swap reflection & sky' },
      ),
    ],
  },
  {
    id: 'type',
    number: '06',
    name: 'TYPE',
    tagline: 'KINETIC GLYPH & TELETEXT',
    accentHex: '#cbd5e1',
    secondaryHex: '#38bdf8',
    spillHex: 0x64748b,
    twinArchetype: 'glyph',
    tools: [
      makeTool(
        'kinetic-glyph',
        'Kinetic Glyph',
        'Layered brutalist motion typography',
        { label: 'Glyph Scale', hint: 'Display type magnification', unit: '%', minDisplay: 40, maxDisplay: 140, defaultValue: 0.62 },
        { label: 'Motion Wave', hint: 'Kinetic ribbon oscillation', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['ΛV PRIME', 'SIGNAL', 'TWIN 2D'],
        { label: 'Stamp Echo', hint: 'Burst kinetic trail echo' },
        { label: 'Freeze Type', hint: 'Pause kinetic motion' },
        { label: 'Invert Ink', hint: 'Swap dark/light poster ink' },
      ),
      makeTool(
        'matrix-grid',
        'Matrix Grid',
        'Generative monospace glyph matrix',
        { label: 'Cell Density', hint: 'Columns & rows count', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.6 },
        { label: 'Scramble Rate', hint: 'Glyph mutation speed', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Hex Matrix', 'Mono Blocks', 'ΛV Glyphs'],
        { label: 'Reseed Code', hint: 'Scramble entire grid' },
        { label: 'Freeze Type', hint: 'Hold current character grid' },
        { label: 'Invert Ink', hint: 'Invert matrix polarity' },
      ),
      makeTool(
        'split-poster',
        'Split Poster',
        'Sliced architectural Swiss grid poster',
        { label: 'Slice Offset', hint: 'Horizontal strip displacement', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.58 },
        { label: 'Tracking Gap', hint: 'Typographic spacing spread', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Brutalist', 'Editorial', 'Swiss Grid'],
        { label: 'Shuffle Strip', hint: 'Re-slice poster bands' },
        { label: 'Freeze Type', hint: 'Hold poster slices' },
        { label: 'Invert Ink', hint: 'Invert poster contrast' },
      ),
      makeTool(
        'signal-dispatch',
        'Signal Dispatch',
        'Live teletext hardware specification log',
        { label: 'Scroll Speed', hint: 'Telemetry ticker velocity', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.46 },
        { label: 'Scan Density', hint: 'Overlay rule precision', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Studio Spec', 'Twin Theory', 'Optics Bus'],
        { label: 'Pulse Cursor', hint: 'Refresh teletext buffer' },
        { label: 'Freeze Type', hint: 'Hold dispatch readout' },
        { label: 'Invert Ink', hint: 'Invert teletext screen' },
      ),
      makeTool(
        'ticker-cascade',
        'Ticker Cascade',
        'Diagonal streaming brutalist type ribbons',
        { label: 'Stream Speed', hint: 'Banner scroll rate', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.6 },
        { label: 'Ribbon Tilt', hint: 'Diagonal shear angle', unit: 'deg', minDisplay: -25, maxDisplay: 25, defaultValue: 0.08 },
        ['Broadcast', 'Telemetry', 'Manifesto'],
        { label: 'Swap Lanes', hint: 'Flip alternating scroll lanes' },
        { label: 'Freeze Type', hint: 'Pause streaming ribbons' },
        { label: 'Invert Ink', hint: 'Invert ribbon contrast' },
      ),
      makeTool(
        'outline-stack',
        'Outline Stack',
        'Concentric expanding wireframe numerals',
        { label: 'Stack Depth', hint: 'Echo outline layer count', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.64 },
        { label: 'Pulse Scale', hint: 'Harmonic breathing amplitude', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['PRIME', 'ΛV', '08'],
        { label: 'Emit Ring', hint: 'Pulse outer stroke burst' },
        { label: 'Freeze Type', hint: 'Hold outline stack' },
        { label: 'Invert Ink', hint: 'Invert stroke ink' },
      ),
      makeTool(
        'glyph-orbit',
        'Glyph Orbit',
        '3D-projected rotating typographic cylinder',
        { label: 'Orbit Speed', hint: 'Cylindrical rotation speed', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.56 },
        { label: 'Ring Tilt', hint: 'Orbital perspective angle', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['ΛV · PRIME', 'DIGITAL TWIN', 'AUDIOVISUAL'],
        { label: 'Reverse Spin', hint: 'Impulse-kick carousel' },
        { label: 'Freeze Type', hint: 'Freeze glyph carousel' },
        { label: 'Invert Ink', hint: 'Invert carousel polarity' },
      ),
      makeTool(
        'barcode-telemetry',
        'Barcode Bus',
        'Animated variable-width optical data bars',
        { label: 'Bar Density', hint: 'Optical stripe count', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.62 },
        { label: 'Scan Pace', hint: 'Laser scanner sweep speed', unit: '%', minDisplay: 0, maxDisplay: 100, defaultValue: 0.08 },
        ['Code PRIME', 'Twin ID', 'Pulse Matrix'],
        { label: 'Reseed Code', hint: 'Generate fresh barcode key' },
        { label: 'Freeze Type', hint: 'Hold barcode pattern' },
        { label: 'Invert Ink', hint: 'Invert optical bars' },
      ),
    ],
  },
] as const;

export type WorkstationMode = 'low-sensory' | 'global-studio' | 'agent-studio';
export type UploadedFileKind = 'none' | 'image' | 'audio' | 'text';
export type VaultFilterMode = 'all' | 'analog' | 'digital';
export type TransportState = 'play' | 'pause' | 'rewind' | 'forward';
export type AuthProvider = 'email';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  provider: AuthProvider;
}

export interface LowSensoryPreset {
  id: string;
  name: string;
  summary: string;
}

export const LOW_SENSORY_PRESETS: readonly LowSensoryPreset[] = [
  { id: 'slate-drift', name: 'Slate Drift', summary: 'Slow low-contrast breathing horizon' },
  { id: 'slow-tide', name: 'Slow Tide', summary: 'Gentle layered sine swell' },
  { id: 'still-horizon', name: 'Still Horizon', summary: 'Calm flat dusk reference line' },
  { id: 'soft-rain', name: 'Soft Rain', summary: 'Sparse muted vertical drift lines' },
  { id: 'mist-grid', name: 'Mist Grid', summary: 'Soft dim slate coordinate weave' },
  { id: 'lunar-breath', name: 'Lunar Breath', summary: 'Single slow concentric breathing ring' },
  { id: 'deep-hum', name: 'Deep Hum', summary: 'Ultra-slow sub-harmonic carrier trace' },
  { id: 'dim-ember', name: 'Dim Ember', summary: 'Warm muted nocturnal slate wash' },
] as const;

export interface AgentToolSpec {
  id: string;
  name: string;
  summary: string;
  dimmerALabel: string;
  dimmerBLabel: string;
  primaryActionLabel: string;
  primaryActionHint: string;
  secondaryActionLabel: string;
  secondaryActionHint: string;
}

export interface AgentStudioDefinition {
  id: string;
  number: string;
  name: string;
  tagline: string;
  accentHex: string;
  secondaryHex: string;
  spillHex: number;
  tools: readonly AgentToolSpec[];
}

function makeAgentTool(
  id: string,
  name: string,
  summary: string,
  dimmerALabel: string,
  dimmerBLabel: string,
  primaryActionLabel: string,
  primaryActionHint: string,
  secondaryActionLabel: string,
  secondaryActionHint: string,
): AgentToolSpec {
  return {
    id,
    name,
    summary,
    dimmerALabel,
    dimmerBLabel,
    primaryActionLabel,
    primaryActionHint,
    secondaryActionLabel,
    secondaryActionHint,
  };
}

/**
 * Six Vault Modes controlled by the Left Channel Knob (Positions 01..06 + 6:00 VAULT CORE):
 * 01 LIBRARY · 02 CRM · 03 ERP · 04 REGISTRAR · 05 SIGNATURES · 06 KEYS
 */
export const AGENT_STUDIOS: readonly AgentStudioDefinition[] = [
  {
    id: 'library',
    number: '01',
    name: 'LIBRARY',
    tagline: 'CONTENT MANAGEMENT SYSTEM · DATA REFINEMENT & FORMULATION → DATA-BANK',
    accentHex: '#818cf8',
    secondaryHex: '#06b6d4',
    spillHex: 0x818cf8,
    tools: [
      makeAgentTool(
        'lib-dashboard',
        'CMS Dashboard',
        'Data-Bank-grade refinement yield, formulation quality, ERP pipeline & CRM engagement metrics',
        'Select .av Draft',
        'Filter Stage',
        'Refine / Advance Stage',
        'Advance highlighted content artifact through Raw → Refining → Formulated → Sealed → Data-Bank',
        'Publish to Data-Bank',
        'Seal formulated .av artifact, mint ΛVC credits to Data-Bank & sync ERP pipeline',
      ),
      makeAgentTool(
        'lib-books',
        'Content Studio',
        'Author, structure & formulate raw inputs into schema-verified .av content & catalog volumes',
        'Select Artifact',
        'Filter Stage',
        'Refine +1 Stage',
        'Run refinement pass, raise signal-to-noise & schema readiness on selected .av artifact',
        'Publish to Data-Bank',
        'Seal & push formulated .av content directly into Data-Bank',
      ),
      makeAgentTool(
        'lib-statistics',
        'Refinement Pipeline',
        'End-to-end Concept → Production → Registrar → Market → Data-Bank automation & yield analytics',
        'Select Artifact',
        'Filter Stage',
        'Advance ERP Stage',
        'Promote selected content artifact along Concept → Production → Registrar → Market → Data-Bank',
        'Seal Pipeline Digest',
        'Commit full CMS formulation & ERP lifecycle telemetry into Crypt',
      ),
      makeAgentTool(
        'lib-members',
        'Audience & CRM Sync',
        'Track CRM counterparties engaging with formulated content alongside active contributor roster',
        'Select Member / Record',
        'Filter Status',
        'Log CRM Engagement',
        'Record verified CRM engagement on selected formulated content & sync borrower roster',
        'Seal Audience Ledger',
        'Seal CRM content engagement & contributor ledger to Crypt',
      ),
      makeAgentTool(
        'lib-settings',
        'Formulation Rules',
        'Schema blueprints, refinement quality thresholds, auto-mint rates & catalog policy',
        'Select Policy',
        'Filter Stage',
        'Open CMS Editor',
        'Open Content Formulation Studio & catalog manager in Settings',
        'Export CMS Bundle',
        'Download full CMS formulation & catalog JSON',
      ),
      makeAgentTool(
        'lib-security',
        'Provenance & Signing',
        'ed25519 content signatures, SHA-256 formulation proofs & role-based access audit',
        'Select Artifact',
        'Filter Stage',
        'Verify Signatures',
        'Verify ed25519 provenance & SHA-256 content_hash across all formulated .av artifacts',
        'Seal Audit',
        'Commit CMS provenance & RBAC security audit into Crypt',
      ),
      makeAgentTool(
        'lib-help',
        'Lifecycle Map',
        'How Library CMS feeds Data-Bank, CRM tracks engagement, and ERP drives Concept → Data-Bank',
        'Select Guide',
        'Filter Stage',
        'Copy Lifecycle Guide',
        'Copy Sovereign CMS → Data-Bank → CRM → ERP workflow guide',
        'Open Settings',
        'Open Settings Content Formulation editor',
      ),
      makeAgentTool(
        'lib-logout',
        'Publish & Seal',
        'Batch publish ready .av formulations into Data-Bank & seal full CMS checkpoint to Crypt',
        'Select Artifact',
        'Cipher Suite',
        'Publish to Data-Bank',
        'Seal & mint selected formulated .av artifact into Data-Bank',
        'Seal CMS Checkpoint',
        'Commit complete Library CMS bundle to Crypt',
      ),
    ],
  },
  {
    id: 'crm',
    number: '02',
    name: 'CRM',
    tagline: 'SIGNED CLIENT .AV ARTIFACTS · CONSENT TOMBSTONES · PWEH MERKLE-DAG',
    accentHex: '#10b981',
    secondaryHex: '#06b6d4',
    spillHex: 0x10b981,
    tools: [
      makeAgentTool(
        'crm-dashboard',
        'CRM Dashboard',
        'Sovereign CRM telemetry: consent health, PWEH Merkle-DAG depth, waveforms & dot-matrix proofs',
        'Proof Depth (1-32)',
        'Signing Algorithm',
        'Verify Merkle-DAG',
        'Verify ed25519 signatures & Merkle inclusion across all local .av client artifacts',
        'Seal CRM DAG',
        'Seal local CRM Merkle-DAG snapshot into encrypted Crypt',
      ),
      makeAgentTool(
        'crm-records',
        'Client Records',
        'Read-only signed client .av artifacts & Informational Personhood dossier',
        'Proof Depth (1-32)',
        'Signing Algorithm',
        'Verify Selected .av',
        'Verify customer ed25519 signature & PWEH Merkle-DAG inclusion for selected client',
        'Append Grant Scope',
        'Append signed consent scope renewal (refused automatically if TOMBSTONE)',
      ),
      makeAgentTool(
        'crm-tombstones',
        'Consent Tombstones',
        'Append-only tombstone.av retraction engine & cryptographic refusal guardrails',
        'Proof Depth (1-32)',
        'Signing Algorithm',
        'Append tombstone.av',
        'Append immutable tombstone.av retraction to PWEH DAG (refuses all future operations)',
        'Test Refusal Guard',
        'Attempt guarded operation on selected client to prove tombstone enforcement',
      ),
      makeAgentTool(
        'crm-interactions',
        'Communication Logs',
        'Proof-only signed .av communication log: email.av, consent.av, contracts & ERP invoices',
        'Proof Depth (1-32)',
        'Signing Algorithm',
        'Sign & Send email.av',
        'Sign reply email.av with Vault ed25519 key (refused if client is TOMBSTONED)',
        'Verify Comm Proof',
        'Verify ed25519 signature & PWEH witness chain for active communication artifact',
      ),
      makeAgentTool(
        'crm-blank-5',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
      makeAgentTool(
        'crm-blank-6',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
      makeAgentTool(
        'crm-blank-7',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
      makeAgentTool(
        'crm-blank-8',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
    ],
  },
  {
    id: 'erp',
    number: '03',
    name: 'ERP',
    tagline: 'PROJECT HEALTH · TASKS · PHASES · COST · WORKLOAD',
    accentHex: '#66d243',
    secondaryHex: '#2cc6d6',
    spillHex: 0x66d243,
    tools: [
      makeAgentTool(
        'erp-dashboard',
        'Project Health',
        'Health, Tasks, General Phases, Time Variance, Cost & Workload',
        'Focus Panel',
        'Fiscal Scenario',
        'Record +$5k Sale',
        'Record +$5,000 sale and advance ERP procurement & revenue posture',
        'Cycle Scenario',
        'Switch Base / Growth +12% / Stress -10% forecast',
      ),
      makeAgentTool(
        'erp-sales',
        'Phase Progress & Sales',
        '6 General Project Phases & Monthly Actual vs Planned Revenue',
        'Focus Month',
        'Fiscal Scenario',
        'Record +$5k Sale',
        'Post +$5,000 actual sales delta to current fiscal curve',
        'Export Sales JSON',
        'Download 12-month sales & phase progress telemetry JSON',
      ),
      makeAgentTool(
        'erp-liquidity',
        'Time & Liquidity',
        'Schedule Completion Variance (Ahead/Behind) & Monthly Cash Flow',
        'Focus Month',
        'Fiscal Scenario',
        'Sweep +$5k Cash',
        'Record +$5,000 receivable inflow to bank balance',
        'Seal Liquidity',
        'Commit schedule & liquidity checkpoint digest into Crypt',
      ),
      makeAgentTool(
        'erp-income',
        'Cost & Ledger',
        'Actual vs Planned vs Budget Cost & Account Classes Ledger',
        'Select Account Row',
        'Fiscal Scenario',
        'Copy Statement',
        'Copy cost & income statement summary',
        'Seal Statement',
        'Commit cost & income statement snapshot into Crypt',
      ),
      makeAgentTool(
        'erp-projects',
        'Tasks & Projects',
        'Tasks Breakdown (Not Started / Complete / In Progress) & Portfolio',
        'Select Project',
        'Filter Phase',
        'Progress +10%',
        'Increment selected project completion by 10%',
        'Cycle Phase',
        'Advance project phase (Planned → In Progress → Blocked → Done)',
      ),
      makeAgentTool(
        'erp-budget',
        'Workload & Budget',
        'Team Assignee Workload (Completed / Remaining / Overdue) & Vendor POs',
        'Select Project',
        'Filter Phase',
        'Copy Vendor PO',
        'Copy active vendor purchase order code',
        'Export Budget JSON',
        'Download workload, project & vendor budget JSON',
      ),
      makeAgentTool(
        'erp-risks',
        'Risks & Milestones',
        'Health Diagnostics, Delivery Gates, Blocker Flags & Contract Links',
        'Select Project',
        'Filter Phase',
        'Resolve / Cycle Phase',
        'Clear blocker gate or cycle selected project phase',
        'Copy Risk Note',
        'Copy active project risk note',
      ),
      makeAgentTool(
        'erp-velocity',
        'Audit & Seal',
        'Cryptographic SHA-256 seal of Project Management ERP & Financial Ledger',
        'Select Project',
        'Cipher Suite',
        'Seal ERP to Crypt',
        'Commit full ERP project health & financial portfolio into Crypt',
        'Export ERP JSON',
        'Download complete ERP financials & projects JSON',
      ),
    ],
  },
  {
    id: 'registrar',
    number: '04',
    name: 'REGISTRAR',
    tagline: 'DOMAIN CONTRACTS · DNS/TLS · TOMBSTONES · .HOLO',
    accentHex: '#22d3ee',
    secondaryHex: '#ef4444',
    spillHex: 0x22d3ee,
    tools: [
      makeAgentTool(
        'reg-domains',
        'Active Domains',
        'Topological map of .av domain contracts, κ-labels, Cache TTL & Bot-Budget limits',
        'Scroll / Cache TTL',
        'Zoom / Bot-Budget',
        'Cycle Contract Mode',
        'Shift active .av domain between IMMUTABLE, HEAD-POINTER, and PWEH-DAG',
        'Seal Topology',
        'Seal .av domain topology and resolver telemetry into Crypt',
      ),
      makeAgentTool(
        'reg-contract',
        'Contract Editor',
        'Visual domain.av manifest wiring board, mechanical mode gears & ed25519 authority key',
        'Scroll Manifest',
        'Zoom Schema',
        'Shift Mode Gear',
        'Engage IMMUTABLE, HEAD-POINTER, or PWEH-DAG contract gear',
        'Record ed25519 Signature',
        'Re-sign domain.av contract manifest with local Vault ed25519 key',
      ),
      makeAgentTool(
        'reg-routing',
        'DNS & TLS Routing',
        'Plumbing map from .av resolver (/etc/resolver/av) to prime-server & Local Root CA',
        'Scroll Route Map',
        'Zoom Plumbing',
        'Sync OS Trust (npm run trust)',
        'Re-run npm run trust to sync /etc/resolver/av and OS Trust Store',
        'Verify Local CA Handshake',
        'Audit live TLS 1.3 handshake and Local Root CA leaf certificate',
      ),
      makeAgentTool(
        'reg-tombstones',
        'Tombstones & Revocation',
        'Red Zone: retracted artifacts log (410 Gone), ed25519 Kill Switch & 503 temporary suspend',
        'Scroll Retracted Log',
        'Zoom Red Zone',
        'Record as Kill Switch',
        'Stage tombstone.av revocation (410 Gone) & route ed25519 confirmation to Settings',
        'Mute (503 Suspend)',
        'Temporarily suspend domain (503 Service Unavailable) without permanent tombstone',
      ),
      makeAgentTool(
        'reg-deploy',
        'Artifact Deployment',
        'Loading Dock: stage .holo artifacts for HEAD-POINTER domains, PWEH witness & Parent Hash Depth',
        'Scroll / Parent Hash Depth',
        'Zoom Loading Dock',
        'Play (Publish .holo)',
        'Publish staged .holo artifact, update av.lock & generate PWEH witness',
        'Fast-Forward (Flush DNS)',
        'Force local DNS cache flush so new .holo deployment resolves immediately',
      ),
      makeAgentTool(
        'reg-blank-6',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
      makeAgentTool(
        'reg-blank-7',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
      makeAgentTool(
        'reg-blank-8',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
    ],
  },
  {
    id: 'blank-05',
    number: '05',
    name: 'BLANK',
    tagline: '',
    accentHex: '#334155',
    secondaryHex: '#1e293b',
    spillHex: 0x0f172a,
    tools: [
      makeAgentTool('blank-05-1', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
      makeAgentTool('blank-05-2', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
      makeAgentTool('blank-05-3', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
      makeAgentTool('blank-05-4', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
      makeAgentTool('blank-05-5', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
      makeAgentTool('blank-05-6', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
      makeAgentTool('blank-05-7', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
      makeAgentTool('blank-05-8', 'Blank', 'Unassigned position', '—', '—', '—', 'Unassigned position', '—', 'Unassigned position'),
    ],
  },
  {
    id: 'device-cms',
    number: '06',
    name: 'DEVICE CMS',
    tagline: 'EXTERNAL DEVICE CONTENT · CHANNELS · STUDIOS · 100% CUSTOMIZABLE (VAULT PROTECTED)',
    accentHex: '#ec4899',
    secondaryHex: '#06b6d4',
    spillHex: 0xec4899,
    tools: [
      makeAgentTool(
        'dcms-dashboard',
        'Device CMS Dashboard',
        'Live customization matrix across all external device channels, intro scenes, studios & shell (Vault isolated)',
        'Select Channel',
        'Select Scene',
        'Open Device Editor',
        'Open Device CMS payload editor in Settings to customize external device content',
        'Seal Device Profile',
        'Seal current external Device CMS configuration digest into Crypt',
      ),
      makeAgentTool(
        'dcms-intro',
        'Intro Video Deck',
        'Customize all 9 Welcome Intro broadcast scenes: titles, headlines, narration & CRT accents',
        'Select Scene (1-9)',
        'Accent Preview',
        'Step Scene +1',
        'Step to next Welcome Intro scene to inspect or customize in Settings',
        'Seal Intro Deck',
        'Seal custom Welcome Intro deck overrides to Crypt',
      ),
      makeAgentTool(
        'dcms-channels',
        'Broadcast Channels',
        'Customize CH 00–06 outside the Vault: Intro, Document Library, Privacy, Terms, Disclaimer, About & Community',
        'Select Channel (0-6)',
        'Select Slide',
        'Step Channel +1',
        'Inspect next external broadcast channel deck for live customization',
        'Seal Channel Pack',
        'Seal all 7 external broadcast channel customizations to Crypt',
      ),
      makeAgentTool(
        'dcms-studios',
        'Global Studios',
        'Customize all 6 external AV Studios (GLITCH, SYNTH, VECTOR, RADAR, HORIZON, TYPE) names, taglines & copy',
        'Select Studio (1-6)',
        'Accent Preview',
        'Step Studio +1',
        'Inspect next external Global Audiovisual Studio customization slot',
        'Seal Studio Pack',
        'Seal external Global Studio customizations into Crypt',
      ),
      makeAgentTool(
        'dcms-identity',
        'Device Shell & Theme',
        'Customize station call-sign, welcome banner, marquee ticker, EPUB headline & external CRT accents',
        'Select Field',
        'Accent Preview',
        'Cycle Accent Preset',
        'Apply next high-contrast external CRT accent palette (never alters Vault)',
        'Reset Factory Shell',
        'Restore default external device shell & content overrides',
      ),
      makeAgentTool(
        'dcms-guardrail',
        'Vault Isolation',
        'Boundary verification proving everything outside the Vault is 100% customizable while Vault core stays immutable',
        'Select Surface',
        'Audit Scope',
        'Verify Boundary',
        'Audit external customization boundaries & confirm zero Vault core mutation',
        'Seal Isolation Proof',
        'Commit Device CMS boundary isolation certificate to Crypt',
      ),
      makeAgentTool(
        'dcms-blank-7',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
      makeAgentTool(
        'dcms-blank-8',
        'Blank',
        'Unassigned position',
        '—',
        '—',
        '—',
        'Unassigned position',
        '—',
        'Unassigned position',
      ),
    ],
  },
] as const;

/**
 * Stationary Vault Core channel active when Left Knob is in the Down Position (0 / 6:00).
 * Right Knob Positions 1..8:
 *   1 (idx 0): Data-Bank
 *   2 (idx 1): Message Router (Sovereign Mail)
 *   3 (idx 2): 2FA Authenticator (Signature Tool 1)
 *   4 (idx 3): Digital Sign (Signature Tool 2)
 *   5 (idx 4): Analog Capture (Signature Tool 3)
 *   6 (idx 5): Contract Tool
 *   7 (idx 6): Blank
 *   8 (idx 7): Blank
 */
export const VAULT_DOWN_CHANNEL: AgentStudioDefinition = {
  id: 'vault-core',
  number: '00',
  name: 'VAULT CORE',
  tagline: 'DATA-BANK · MAIL · 2FA · DIGITAL SIGN · ANALOG CAPTURE · CONTRACT',
  accentHex: '#06b6d4',
  secondaryHex: '#10b981',
  spillHex: 0x0ea5e9,
  tools: [
    makeAgentTool(
      'vault-databank',
      'Data-Bank',
      'Data-as-currency valuation in ΛV Credits (ΛVC) & USD ($)',
      'Highlight Asset',
      'Currency Lens',
      'Mint +500 ΛVC',
      'Mint +500 ΛVC data credits into Vault reserve',
      'Seal Data-Bank',
      'Seal Data-Bank valuation snapshot to Crypt',
    ),
    makeAgentTool(
      'vault-mail',
      'Message Router',
      'Sovereign mail transport: alice@alice.av ed25519 keys, CSL raw queue & system alerts',
      'Select Packet',
      'Filter Queue / Alerts',
      'Sign & Reply',
      'Sign reply email.av with alice@alice.av ed25519 key',
      'Simulate Incoming .av',
      'Drop contact@myapp.av form packet with chime & oscilloscope spike',
    ),
    makeAgentTool(
      'sig-2fa-totp',
      '2FA Authenticator',
      'RFC 6238 rolling 6-digit TOTP & local QR code',
      'Account Label',
      'Seed Mask / Reveal',
      'Copy TOTP Code',
      'Copy active 6-digit authenticator code',
      'Reveal / Mask Seed',
      'Toggle Base32 secret visibility on display',
    ),
    makeAgentTool(
      'sig-digital-sha2',
      'Digital Sign',
      'Canonical attestation digest (SHA-2 / SHA3 / BLAKE2s)',
      'Select Field',
      'Select Algorithm',
      'Save Signature',
      'Seal digital attestation into Crypt',
      'Cycle Algorithm',
      'Switch SHA-256 / SHA-384 / SHA-512 / SHA3 / BLAKE2s',
    ),
    makeAgentTool(
      'sig-analog-capture',
      'Analog Capture',
      '9-char wet-ink execution code + camera & SHA-256 capture',
      'Select Field',
      'Capture Source',
      'Camera / Snap Photo',
      'Start live device camera or capture wet-ink photo',
      'Save Analog Entry',
      'Seal photo, 9-char code & SHA-256 to Crypt',
    ),
    makeAgentTool(
      'vault-contract',
      'Contract Tool',
      'Pre-made & custom templates with digital signature seal',
      'Select Template',
      'Cipher Suite',
      'Sign Contract',
      'Bind digital signature and seal contract to Crypt',
      'Open Settings',
      'Create or edit contract text inputs',
    ),
    makeAgentTool(
      'vault-blank-7',
      'Blank',
      'Unassigned position',
      '—',
      '—',
      '—',
      'Unassigned position',
      '—',
      'Unassigned position',
    ),
    makeAgentTool(
      'vault-blank-8',
      'Blank',
      'Unassigned position',
      '—',
      '—',
      '—',
      'Unassigned position',
      '—',
      'Unassigned position',
    ),
  ],
};

export type VaultSettingsTabKey =
  | 'databank'
  | 'contract'
  | 'library'
  | 'crm'
  | 'erp'
  | 'hosting'
  | 'device-cms'
  | 'mail'
  | '2fa'
  | 'digital'
  | 'analog'
  | 'sim-crypt';

export function getSettingsTabForVaultTool(toolId: string): VaultSettingsTabKey {
  if (toolId === 'vault-databank' || toolId === 'vault-low-sensory') return 'databank';
  if (toolId === 'vault-mail') return 'mail';
  if (toolId.startsWith('lib-')) return 'library';
  if (toolId.startsWith('crm-')) return 'crm';
  if (toolId.startsWith('erp-')) return 'erp';
  if (toolId.startsWith('reg-') || toolId.startsWith('host-')) return 'hosting';
  if (toolId.startsWith('dcms-')) return 'device-cms';
  if (toolId === 'vault-contract') return 'contract';
  if (toolId === 'vault-calculator' || toolId === 'vault-crypt' || toolId === 'vault-ledger') {
    return 'sim-crypt';
  }
  if (toolId === 'sig-2fa-totp' || toolId === 'sig-2fa-verify' || toolId.startsWith('key-')) {
    return '2fa';
  }
  if (toolId.startsWith('sig-analog')) return 'analog';
  if (toolId.startsWith('sig-digital')) return 'digital';
  return 'databank';
}

export type VaultButtonIconKey =
  | 'prev'
  | 'next'
  | 'upload'
  | 'camera'
  | 'audio'
  | 'settings'
  | 'seal'
  | 'play-pause'
  | 'refresh'
  | 'copy'
  | 'download'
  | 'verify'
  | 'plus'
  | 'zap'
  | 'power'
  | 'mute'
  | 'fast-forward';

export interface VaultButtonCapabilities {
  cap2: { label: string; icon: VaultButtonIconKey; accentHex: string };
  cap3: { label: string; icon: VaultButtonIconKey; accentHex: string };
  cap4: { label: string; icon: VaultButtonIconKey; accentHex: string };
  settingsLabel: string;
}

export function getVaultButtonCapabilities(toolId: string): VaultButtonCapabilities {
  if (toolId === 'vault-databank' || toolId === 'vault-low-sensory') {
    return {
      cap2: { label: 'Mint +500 ΛVC Credits', icon: 'plus', accentHex: '#10b981' },
      cap3: { label: 'Cycle Currency Lens', icon: 'refresh', accentHex: '#06b6d4' },
      cap4: { label: 'Seal Data-Bank Snapshot', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Data-Bank Valuation Controls (Settings)',
    };
  }
  if (toolId === 'vault-contract') {
    return {
      cap2: { label: 'Upload Contract Template', icon: 'upload', accentHex: '#10b981' },
      cap3: { label: 'Camera Witness Capture', icon: 'camera', accentHex: '#06b6d4' },
      cap4: { label: 'Sign & Seal Contract', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Edit Contract Clauses (Settings)',
    };
  }
  if (toolId === 'vault-calculator') {
    return {
      cap2: { label: 'Toggle RK4 Integration', icon: 'play-pause', accentHex: '#06b6d4' },
      cap3: { label: 'Run 1024 Qiskit Shots', icon: 'zap', accentHex: '#10b981' },
      cap4: { label: 'Snapshot Simulation to Crypt', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Edit Experiment Label (Settings)',
    };
  }
  if (toolId === 'vault-ledger') {
    return {
      cap2: { label: 'Verify SHA-256 Chain', icon: 'verify', accentHex: '#10b981' },
      cap3: { label: 'Copy Selected Hash', icon: 'copy', accentHex: '#06b6d4' },
      cap4: { label: 'Export Ledger JSON', icon: 'download', accentHex: '#10b981' },
      settingsLabel: 'Crypt & Ledger Settings',
    };
  }
  if (toolId === 'vault-crypt') {
    return {
      cap2: { label: 'Upload Artifact to Crypt', icon: 'upload', accentHex: '#10b981' },
      cap3: { label: 'Verify Selected Digest', icon: 'verify', accentHex: '#06b6d4' },
      cap4: { label: 'Export Artifact JSON', icon: 'download', accentHex: '#10b981' },
      settingsLabel: 'Search & Filter Crypt (Settings)',
    };
  }
  if (toolId === 'vault-mail') {
    return {
      cap2: { label: 'Sign & Send Reply (ed25519)', icon: 'seal', accentHex: '#10b981' },
      cap3: { label: 'Trigger Public <form> (contact@myapp.av)', icon: 'zap', accentHex: '#06b6d4' },
      cap4: { label: 'Seal Message Router Queue', icon: 'download', accentHex: '#10b981' },
      settingsLabel: 'Sovereign Mail & Public <form> Simulator (Settings)',
    };
  }
  if (toolId.startsWith('lib-')) {
    if (toolId === 'lib-dashboard') {
      return {
        cap2: { label: 'Refine / Advance .av Stage', icon: 'zap', accentHex: '#06b6d4' },
        cap3: { label: 'Publish .av to Data-Bank', icon: 'plus', accentHex: '#10b981' },
        cap4: { label: 'Seal CMS Formulation Bundle', icon: 'seal', accentHex: '#818cf8' },
        settingsLabel: 'Content Formulation Studio & Catalog (Settings)',
      };
    }
    if (toolId === 'lib-statistics') {
      return {
        cap2: { label: 'Advance ERP Lifecycle Stage', icon: 'refresh', accentHex: '#06b6d4' },
        cap3: { label: 'Publish .av to Data-Bank', icon: 'plus', accentHex: '#10b981' },
        cap4: { label: 'Seal Pipeline Snapshot', icon: 'seal', accentHex: '#818cf8' },
        settingsLabel: 'Edit CMS Formulations & ERP Links (Settings)',
      };
    }
    if (toolId === 'lib-members') {
      return {
        cap2: { label: 'Log CRM Engagement / Settle', icon: 'verify', accentHex: '#10b981' },
        cap3: { label: 'Copy Member / Artifact ID', icon: 'copy', accentHex: '#06b6d4' },
        cap4: { label: 'Seal Audience & Roster', icon: 'seal', accentHex: '#10b981' },
        settingsLabel: 'Manage Audience, CRM Sync & Members (Settings)',
      };
    }
    return {
      cap2: { label: 'Refine +1 Stage / Checkout', icon: 'plus', accentHex: '#818cf8' },
      cap3: { label: 'Publish .av to Data-Bank', icon: 'zap', accentHex: '#10b981' },
      cap4: { label: 'Seal CMS Snapshot', icon: 'seal', accentHex: '#06b6d4' },
      settingsLabel: 'Author & Formulate .av Content (Settings)',
    };
  }
  if (toolId.startsWith('dcms-')) {
    if (toolId === 'dcms-identity') {
      return {
        cap2: { label: 'Cycle External CRT Accent', icon: 'refresh', accentHex: '#ec4899' },
        cap3: { label: 'Reset External Defaults', icon: 'power', accentHex: '#f59e0b' },
        cap4: { label: 'Seal Device Profile to Crypt', icon: 'seal', accentHex: '#10b981' },
        settingsLabel: 'Customize External Device Shell & Content (Settings)',
      };
    }
    return {
      cap2: { label: 'Step External Surface', icon: 'refresh', accentHex: '#ec4899' },
      cap3: { label: 'Verify Vault Isolation', icon: 'verify', accentHex: '#10b981' },
      cap4: { label: 'Seal Device CMS Profile', icon: 'seal', accentHex: '#06b6d4' },
      settingsLabel: 'Customize All External Device Content (Settings)',
    };
  }
  if (toolId.startsWith('crm-')) {
    if (toolId === 'crm-dashboard') {
      return {
        cap2: { label: 'Verify PWEH Merkle-DAG & ed25519', icon: 'verify', accentHex: '#10b981' },
        cap3: { label: 'Step Highlighted Client .av', icon: 'refresh', accentHex: '#06b6d4' },
        cap4: { label: 'Seal CRM Merkle-DAG to Crypt', icon: 'seal', accentHex: '#10b981' },
        settingsLabel: 'Stage Client .av Grant & Tombstone Payloads (Settings)',
      };
    }
    if (toolId === 'crm-records') {
      return {
        cap2: { label: 'Verify Selected .av & Merkle Proof', icon: 'verify', accentHex: '#10b981' },
        cap3: { label: 'Append Signed Grant Scope', icon: 'plus', accentHex: '#06b6d4' },
        cap4: { label: 'Seal CRM Merkle-DAG to Crypt', icon: 'seal', accentHex: '#10b981' },
        settingsLabel: 'Edit Client .av Grant Payload (Settings)',
      };
    }
    if (toolId === 'crm-tombstones') {
      return {
        cap2: { label: 'Append tombstone.av Retraction', icon: 'power', accentHex: '#f59e0b' },
        cap3: { label: 'Test Refusal Guardrail', icon: 'zap', accentHex: '#06b6d4' },
        cap4: { label: 'Seal Tombstone Audit to Crypt', icon: 'seal', accentHex: '#10b981' },
        settingsLabel: 'Edit Tombstone Retraction Payload (Settings)',
      };
    }
    if (toolId === 'crm-interactions') {
      return {
        cap2: { label: 'Sign & Send Client Reply (ed25519)', icon: 'seal', accentHex: '#10b981' },
        cap3: { label: 'Verify Comm Proof & PWEH Witness', icon: 'verify', accentHex: '#06b6d4' },
        cap4: { label: 'Seal Communication Logs', icon: 'seal', accentHex: '#10b981' },
        settingsLabel: 'Draft Signed email.av & Payloads (Settings)',
      };
    }
    return {
      cap2: { label: 'Verify Local .av Vault', icon: 'verify', accentHex: '#10b981' },
      cap3: { label: 'Step Client Artifact', icon: 'refresh', accentHex: '#06b6d4' },
      cap4: { label: 'Seal CRM to Crypt', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'CRM .av Payload Editor (Settings)',
    };
  }
  if (toolId.startsWith('erp-')) {
    if (
      toolId === 'erp-dashboard' ||
      toolId === 'erp-sales' ||
      toolId === 'erp-liquidity' ||
      toolId === 'erp-income'
    ) {
      return {
        cap2: { label: 'Record +$5k Sale', icon: 'plus', accentHex: '#10b981' },
        cap3: { label: 'Cycle Fiscal Scenario', icon: 'refresh', accentHex: '#06b6d4' },
        cap4: { label: 'Seal ERP Snapshot', icon: 'seal', accentHex: '#10b981' },
        settingsLabel: 'Edit ERP Financials & Projects (Settings)',
      };
    }
    return {
      cap2: { label: 'Progress +10%', icon: 'plus', accentHex: '#10b981' },
      cap3: { label: 'Cycle Project Phase', icon: 'refresh', accentHex: '#06b6d4' },
      cap4: { label: 'Seal ERP Portfolio', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Edit Projects & Financials (Settings)',
    };
  }
  if (toolId === 'reg-domains') {
    return {
      cap2: { label: 'Shift Contract Mode Gear', icon: 'refresh', accentHex: '#06b6d4' },
      cap3: { label: 'Verify .holo Proof Layer', icon: 'verify', accentHex: '#10b981' },
      cap4: { label: 'Seal Domain Topology', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Configure Cache TTL & Bot-Budget (Settings)',
    };
  }
  if (toolId === 'reg-contract') {
    return {
      cap2: { label: 'Shift Contract Mode (IMMUTABLE / HEAD / DAG)', icon: 'refresh', accentHex: '#06b6d4' },
      cap3: { label: 'Record: Re-Sign with ed25519 Key', icon: 'seal', accentHex: '#10b981' },
      cap4: { label: 'Seal Signed Manifest to Crypt', icon: 'download', accentHex: '#06b6d4' },
      settingsLabel: 'Contract Wiring & κ-Label Controls (Settings)',
    };
  }
  if (toolId === 'reg-routing') {
    return {
      cap2: { label: 'Test / Toggle OS Trust Drift', icon: 'zap', accentHex: '#f59e0b' },
      cap3: { label: 'Re-Issue Local Root CA TLS Cert', icon: 'verify', accentHex: '#10b981' },
      cap4: { label: 'Loop: Run npm run trust Sync', icon: 'refresh', accentHex: '#06b6d4' },
      settingsLabel: 'Loop: Sync /etc/resolver/av & Trust Store (Settings)',
    };
  }
  if (toolId === 'reg-tombstones') {
    return {
      cap2: { label: 'Select Target .av Artifact', icon: 'refresh', accentHex: '#ef4444' },
      cap3: { label: 'Record as Kill Switch (tombstone.av 410 Gone)', icon: 'power', accentHex: '#ef4444' },
      cap4: { label: 'Mute: Temporary Suspend (503 Unavailable)', icon: 'mute', accentHex: '#f59e0b' },
      settingsLabel: 'Confirm ed25519 Revocation / Settings',
    };
  }
  if (toolId === 'reg-deploy') {
    return {
      cap2: { label: 'Play: Publish .holo & Update av.lock', icon: 'play-pause', accentHex: '#10b981' },
      cap3: { label: 'Fast-Forward: Flush Local DNS Cache', icon: 'fast-forward', accentHex: '#06b6d4' },
      cap4: { label: 'Seal PWEH Witness Receipt', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Stage .holo & Parent Hash Depth (Settings)',
    };
  }
  if (toolId.startsWith('host-')) {
    return {
      cap2: { label: 'Deploy New Release', icon: 'zap', accentHex: '#06b6d4' },
      cap3: { label: 'Provision TLS 1.3', icon: 'verify', accentHex: '#10b981' },
      cap4: { label: 'Seal Hosting Manifest', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Assign Site Targets (Settings)',
    };
  }
  if (toolId.startsWith('sig-analog')) {
    return {
      cap2: { label: 'Upload Wet-Ink Scan', icon: 'upload', accentHex: '#10b981' },
      cap3: { label: 'Camera / Snap Wet-Ink', icon: 'camera', accentHex: '#06b6d4' },
      cap4: { label: 'Seal Analog Entry', icon: 'seal', accentHex: '#10b981' },
      settingsLabel: 'Edit Paper Signer Fields (Settings)',
    };
  }
  if (toolId.startsWith('sig-digital') || toolId === 'key-alg-matrix') {
    return {
      cap2: { label: 'Seal Digital Signature', icon: 'seal', accentHex: '#10b981' },
      cap3: { label: 'Cycle Cipher Algorithm', icon: 'refresh', accentHex: '#06b6d4' },
      cap4: { label: 'Copy Hex Digest', icon: 'copy', accentHex: '#10b981' },
      settingsLabel: 'Edit Signer Metadata (Settings)',
    };
  }
  if (toolId.startsWith('sig-2fa') || toolId.startsWith('key-')) {
    return {
      cap2: { label: 'Verify 6-Digit 2FA', icon: 'verify', accentHex: '#10b981' },
      cap3: { label: 'Rotate 160-Bit Seed', icon: 'refresh', accentHex: '#06b6d4' },
      cap4: { label: 'Copy Live TOTP Code', icon: 'copy', accentHex: '#10b981' },
      settingsLabel: 'Manage 2FA Seeds & Keys (Settings)',
    };
  }
  return {
    cap2: { label: 'Upload Artifact', icon: 'upload', accentHex: '#10b981' },
    cap3: { label: 'Verify Integrity', icon: 'verify', accentHex: '#06b6d4' },
    cap4: { label: 'Export JSON Receipt', icon: 'download', accentHex: '#10b981' },
    settingsLabel: 'Vault Settings & Process Inputs',
  };
}

export function getVaultProcessSteps(toolId: string): readonly [string, string, string, string] {
  if (toolId === 'lib-members') {
    return ['Select Record', 'Edit Audience (Settings)', 'Log Engagement', 'Seal Ledger'];
  }
  if (toolId.startsWith('lib-')) {
    return ['Select .av Draft', 'Formulate (Settings)', 'Refine → Data-Bank', 'Seal to Crypt'];
  }
  if (toolId.startsWith('dcms-')) {
    return ['Select Surface', 'Customize (Settings)', 'Verify Isolation', 'Seal Profile'];
  }
  if (toolId === 'crm-dashboard') {
    return ['Inspect .av Telemetry', 'Edit Payloads (Settings)', 'Verify Merkle-DAG', 'Seal CRM DAG'];
  }
  if (toolId === 'crm-records') {
    return ['Step Client .av', 'Stage Grant (Settings)', 'Verify Inclusion', 'Seal Personhood'];
  }
  if (toolId === 'crm-tombstones') {
    return ['Select Client .av', 'Edit Reason (Settings)', 'Append tombstone.av', 'Verify Refusal'];
  }
  if (toolId === 'crm-interactions') {
    return ['Select Signed .av', 'Draft Reply (Settings)', 'Sign with Vault Key', 'Seal Comm Log'];
  }
  if (toolId.startsWith('crm-')) {
    return ['Step Client .av', 'Edit Payload (Settings)', 'Verify Proof', 'Seal CRM DAG'];
  }
  if (
    toolId === 'erp-dashboard' ||
    toolId === 'erp-sales' ||
    toolId === 'erp-liquidity' ||
    toolId === 'erp-income'
  ) {
    return ['Inspect Month', 'Edit KPIs (Settings)', 'Post +$5k Sale', 'Seal ERP Digest'];
  }
  if (toolId.startsWith('erp-')) {
    return ['Select Project', 'Update WBS (Settings)', 'Advance Milestone', 'Seal ERP Digest'];
  }
  if (toolId === 'reg-domains') {
    return ['Tab .av Domain', 'Cache TTL (Dim A)', 'Bot-Budget (Dim B)', 'Shift Contract Mode'];
  }
  if (toolId === 'reg-contract') {
    return ['Gear 1: IMMUTABLE', 'Gear 2: HEAD-POINTER', 'Gear 3: PWEH-DAG', 'Record ed25519 Sig'];
  }
  if (toolId === 'reg-routing') {
    return ['Resolver /etc/av', 'Prime-Server Route', 'Local Root CA TLS', 'Loop: npm run trust'];
  }
  if (toolId === 'reg-tombstones') {
    return ['Rewind: Select .av', 'Record: Kill Switch', 'Mute: 503 Suspend', 'Confirm in Settings'];
  }
  if (toolId === 'reg-deploy') {
    return ['Stage .holo Dock', 'Hash Depth (Dim A)', 'Play: Publish .holo', 'FF: Flush DNS Cache'];
  }
  if (toolId.startsWith('host-')) {
    return ['Select Site', 'Assign Target (Settings)', 'Deploy Release', 'Seal Manifest'];
  }
  switch (toolId) {
    case 'vault-databank':
    case 'vault-low-sensory':
      return ['Inspect Asset', 'Valuation (Settings)', 'Mint +500 ΛVC', 'Seal Data-Bank'];
    case 'vault-contract':
      return ['Select Template', 'Edit Terms (Settings)', 'Bind Digital Signature', 'Seal to Crypt'];
    case 'vault-calculator':
      return ['Tune K & Gamma', 'Integrate RK4 Ring', 'Run Qiskit Shots', 'Snapshot to Crypt'];
    case 'vault-ledger':
      return ['Filter Stream', 'Inspect Event', 'Verify Hash Chain', 'Export Ledger JSON'];
    case 'vault-crypt':
      return ['Browse Artifacts', 'Verify Integrity', 'Export JSON Receipt', 'Purge Selected'];
    case 'vault-mail':
      return ['Inspect CSL Packet', 'Public <form> (Settings)', 'Sign Reply (ed25519)', 'Trigger Incoming .av'];
    case 'sig-2fa-totp':
    case 'sig-2fa-verify':
      return ['Live TOTP Clock', 'Verify Code (Settings)', 'Copy Code / URI', 'Rotate 160-Bit Seed'];
    case 'sig-digital-sha2':
    case 'sig-digital-modern':
      return ['Review Metadata', 'Cycle Cipher Suite', 'Verify Digest', 'Seal Signature'];
    case 'sig-analog-code':
    case 'sig-analog-capture':
      return ['Mint 9-Char Code', 'Camera / Snap', 'Verify File SHA-256', 'Seal Analog Proof'];
    default:
      return ['Select Target', 'Configure (Settings)', 'Verify Digest', 'Execute & Seal'];
  }
}

export interface ToolParamState {
  dimmerA: number;
  dimmerB: number;
  variantIndex: number;
  actionCount: number;
  holdActive: boolean;
  invertActive: boolean;
}

export type CryptSetupSeedMode = 'create' | 'import';

export type VaultChatStatus =
  | 'idle'
  | 'listening'
  | 'transcribing'
  | 'thinking'
  | 'speaking'
  | 'error';

export interface VaultChatMessage {
  role: 'user' | 'assistant' | 'system';
  text: string;
}

export interface TvState {
  power: boolean;
  workstationMode: WorkstationMode; // Default: 'low-sensory'
  demoMode: boolean; // Main knob straight-down (6:00) auto-showcase position
  studioIndex: number; // Global Studio index (0..5)
  prevStudioIndex: number;
  agentStudioIndex: number; // Agent Studio type index (0..5, where 0 = SIGNATURES!)
  prevAgentStudioIndex: number;
  agentToolByStudio: [number, number, number, number, number, number]; // Glitch/tool knob per Agent Studio type (0..7)
  vaultDownToolIndex: number; // Right knob tool index when Left Knob is down in VAULT CORE (0 = Low Sensory)
  vaultStepIndex: number; // 0..3 highlighted step inside the active Vault process
  agentDimmerA: number; // Controls active field / vault cursor in Agent Studio (0..1)
  agentDimmerB: number; // Controls hash algorithm / filter / mask in Agent Studio (0..1)
  agentSecretRevealed: boolean;
  agentHashAlgIndex: number; // 0..4 (SHA-256, SHA-384, SHA-512, SHA3-256, BLAKE2s-256)
  agentVaultFilter: VaultFilterMode;
  lowSensoryPresetIndex: number; // 0..7 calm presets controlled by secondary knob
  lowSensorySpeed: number; // 0..1 Dimmer A in low sensory
  lowSensoryGlow: number; // 0..1 Dimmer B in low sensory
  browserToolIndex: number; // 0..7 Right Knob tool index when Default CH 02 (Internet Browser) is active
  keyboardOpen: boolean; // Turns top-right mini-screen into interactive mini keyboard
  customText: string; // Live user-created text projected onto creative studios
  voiceListening: boolean;
  voiceTranscript: string;
  talkBackEnabled: boolean;
  vaultAudioMuted: boolean; // Audio mute toggle in VΛULT (false = Gemini TTS voice enabled, true = muted)
  vaultChatStatus: VaultChatStatus;
  vaultChatMessages: VaultChatMessage[];
  recordingActive: boolean;
  hasRecordedAudio: boolean;
  uploadedFileName: string;
  uploadedFileKind: UploadedFileKind;
  transitionId: number;
  toolTransitionId: number;
  degaussId: number;
  audioEnabled: boolean;
  transportState: TransportState;
  introStarted: boolean;
  introSlideIndex: number;
  introRestartId: number;
  cryptSetupOpen: boolean;
  cryptSetupMode: CryptSetupSeedMode;
  settingsOpen: boolean;
  authUser: AuthUser | null;
  copilotCommand: string;
  copilotConfirmation: string;
  copilotHistory: string[];
  activeToolByStudio: [number, number, number, number, number, number];
  toolParams: Record<string, ToolParamState>;
}

export type TvAction =
  | { type: 'TOGGLE_POWER' }
  | { type: 'SET_POWER'; value: boolean }
  | { type: 'SET_WORKSTATION_MODE'; mode: WorkstationMode }
  | { type: 'TOGGLE_GLOBAL_STUDIO' }
  | { type: 'TOGGLE_AGENT_STUDIO' }
  | { type: 'SET_AGENT_STUDIO'; index: number; toolIndex?: number }
  | { type: 'SET_VAULT_DOWN_TOOL'; toolIndex: number }
  | { type: 'STEP_VAULT_PROCESS'; delta: 1 | -1 }
  | { type: 'SET_VAULT_STEP'; index: number }
  | { type: 'TOGGLE_AGENT_SECRET_REVEALED' }
  | { type: 'CYCLE_AGENT_HASH_ALG' }
  | { type: 'SET_AGENT_HASH_ALG_INDEX'; index: number }
  | { type: 'SET_DEMO'; value: boolean }
  | { type: 'SET_MAIN_DIAL_POSITION'; position: number } // 0..5 = studios, 6 = DEMO / VAULT CORE (straight down)
  | { type: 'STEP_MAIN_DIAL'; delta: 1 | -1 }
  | { type: 'SET_STUDIO'; index: number; keepDemo?: boolean }
  | { type: 'NEXT_STUDIO' }
  | { type: 'PREV_STUDIO' }
  | { type: 'SET_TOOL'; index: number }
  | { type: 'NEXT_TOOL' }
  | { type: 'PREV_TOOL' }
  | { type: 'SET_DIMMER_A'; value: number }
  | { type: 'SET_DIMMER_B'; value: number }
  | { type: 'PRESS_TOOL_BUTTON'; buttonIndex: number }
  | { type: 'CYCLE_TOOL_VARIANT_POLARITY' }
  | { type: 'TOGGLE_KEYBOARD' }
  | { type: 'SET_KEYBOARD_OPEN'; open: boolean }
  | { type: 'SET_CUSTOM_TEXT'; text: string }
  | { type: 'APPEND_CUSTOM_TEXT'; char: string }
  | { type: 'BACKSPACE_CUSTOM_TEXT' }
  | { type: 'CLEAR_CUSTOM_TEXT' }
  | { type: 'SET_VOICE_LISTENING'; listening: boolean }
  | { type: 'SET_VOICE_TRANSCRIPT'; transcript: string }
  | { type: 'TOGGLE_TALK_BACK' }
  | { type: 'SET_RECORDING_ACTIVE'; active: boolean }
  | { type: 'SET_HAS_RECORDED_AUDIO'; hasAudio: boolean }
  | { type: 'SET_UPLOADED_FILE'; name: string; kind: UploadedFileKind }
  | { type: 'DEMO_ADVANCE' }
  | { type: 'TRIGGER_DEGAUSS' }
  | { type: 'TOGGLE_AUDIO' }
  | { type: 'SET_TRANSPORT_STATE'; transport: TransportState }
  | { type: 'TOGGLE_PAUSE' }
  | { type: 'SET_INTRO_STARTED'; started: boolean }
  | { type: 'SET_INTRO_SLIDE_INDEX'; index: number }
  | { type: 'RESTART_INTRO' }
  | { type: 'TOGGLE_CRYPT_SETUP' }
  | { type: 'SET_CRYPT_SETUP_OPEN'; open: boolean }
  | { type: 'SET_CRYPT_SETUP_MODE'; mode: CryptSetupSeedMode }
  | { type: 'TOGGLE_SETTINGS' }
  | { type: 'SET_SETTINGS_OPEN'; open: boolean }
  | { type: 'SET_AUTH_USER'; user: AuthUser | null }
  | { type: 'SET_COPILOT_TERMINAL'; command?: string; confirmation: string }
  | { type: 'TOGGLE_VAULT_AUDIO_MUTE' }
  | { type: 'SET_VAULT_AUDIO_MUTED'; muted: boolean }
  | { type: 'SET_VAULT_CHAT_STATUS'; status: VaultChatStatus }
  | { type: 'APPEND_VAULT_CHAT_MESSAGE'; role: 'user' | 'assistant' | 'system'; text: string };

export const MAIN_DIAL_DEMO_POS = STUDIOS.length; // 6 -> points straight down (6:00)
export const MAIN_DIAL_POSITIONS = STUDIOS.length + 1; // 7 positions total (0..5 studios + 6 demo)

export function getToolKey(studioIndex: number, toolIndex: number): string {
  const studio = STUDIOS[wrapIndex(studioIndex, STUDIOS.length)] ?? STUDIOS[0];
  const tool =
    studio.tools[wrapIndex(toolIndex, TOOLS_PER_STUDIO)] ?? studio.tools[0];
  return `${studio.id}:${tool.id}`;
}

export function buildInitialToolParams(): Record<string, ToolParamState> {
  const map: Record<string, ToolParamState> = {};
  for (let s = 0; s < STUDIOS.length; s++) {
    const studio = STUDIOS[s];
    for (let t = 0; t < studio.tools.length; t++) {
      const tool = studio.tools[t];
      map[`${studio.id}:${tool.id}`] = {
        dimmerA: tool.dimmerA.defaultValue,
        dimmerB: tool.dimmerB.defaultValue,
        variantIndex: 0,
        actionCount: 0,
        holdActive: false,
        invertActive: false,
      };
    }
  }
  return map;
}

export const INITIAL_TV_STATE: TvState = {
  power: true,
  workstationMode: 'low-sensory',
  demoMode: true, // Default view starts with Left Knob at 0 straight down (6:00) on Welcome Intro
  studioIndex: 0,
  prevStudioIndex: 0,
  agentStudioIndex: 0, // Position 1 = SIGNATURES
  prevAgentStudioIndex: 0,
  agentToolByStudio: [0, 0, 0, 0, 0, 0],
  vaultDownToolIndex: 0, // Left knob down position defaults to Low Sensory screen
  vaultStepIndex: 0,
  agentDimmerA: 0.45,
  agentDimmerB: 0.16,
  agentSecretRevealed: false,
  agentHashAlgIndex: 0,
  agentVaultFilter: 'all',
  lowSensoryPresetIndex: 0,
  lowSensorySpeed: 0, // Dimmer A in default view = Page Scroll (0..1 -> 0%..100%)
  lowSensoryGlow: 0, // Dimmer B in default view = Zoom In (0..1 -> 100%..160%)
  browserToolIndex: 0, // Right Knob tool index (0..7) on Default CH 02 (Internet Browser)
  keyboardOpen: false,
  customText: '',
  voiceListening: false,
  voiceTranscript: '',
  talkBackEnabled: false,
  vaultAudioMuted: false,
  vaultChatStatus: 'idle',
  vaultChatMessages: [
    { role: 'system', text: 'VΛULT-OS v4.2 TTY0 [READ-ONLY] // GEMINI LINK ONLINE' },
    { role: 'system', text: 'PRESS PUSH-TO-TALK [MIC] TO SPEAK · MUTE TOGGLES VOICE' },
  ],
  recordingActive: false,
  hasRecordedAudio: false,
  uploadedFileName: '',
  uploadedFileKind: 'none',
  transitionId: 0,
  toolTransitionId: 0,
  degaussId: 0,
  audioEnabled: false,
  transportState: 'pause', // Starts paused on Welcome Screen until Play is pressed
  introStarted: false,
  introSlideIndex: 0,
  introRestartId: 0,
  cryptSetupOpen: false,
  cryptSetupMode: 'create',
  settingsOpen: false,
  authUser: null,
  copilotCommand: 'VΛULT CO-PILOT LINKED',
  copilotConfirmation: 'CO-PILOT ONLINE · SPEHERE TERMINAL READY FOR VOICE COMMANDS',
  copilotHistory: [
    'SYS :: VΛULT CO-PILOT INTEGRATED',
    'TERM :: READ-ONLY SPHERE TERMINAL ACTIVE',
    'CURSOR :: ΛV GLYPH LOCKED TO INPUT BUS',
  ],
  activeToolByStudio: [0, 0, 0, 0, 0, 0],
  toolParams: buildInitialToolParams(),
};

export const DOCUMENT_LIBRARY_BLUEPRINT_COUNT = 6;

/**
 * Returns the active default-view broadcast channel (0..6):
 * - 0 (Left Knob straight down at 6:00): Welcome Intro
 * - 1 (Position 1): Document Library (includes CH 111 Policies, Legal & About ΛV-PRIME)
 * - 2 (Position 2): Internet Browser (Right Knob selects 8 Browser Tools)
 * - 3 (Position 3): Open Channel 03
 * - 4 (Position 4): Open Channel 04
 * - 5 (Position 5): Open Channel 05
 * - 6 (Position 6): Contact & Community
 */
export function getDefaultBroadcastChannel(state: TvState): number {
  if (state.demoMode) return 0;
  return wrapIndex(state.studioIndex, STUDIOS.length) + 1;
}

/**
 * Rotary knobs are active in the default view (Left Knob selects 0 Down Welcome Intro
 * or Positions 1–6 CRT broadcast channels), during Vault Crypt Setup, in Global Studio,
 * and in Agent Studio.
 */
export function isKnobsLocked(_state: TvState): boolean {
  return false;
}

/**
 * In the default view, the Right Knob is active on:
 * - Position 1 (Document Library, channel 1): navigates the EPUB Channel Guide
 * - Position 2 (Internet Browser, channel 2): switches across the 8 Browser Tools
 * and locked on the remaining linear broadcast channels unless Vault Crypt Setup is active.
 */
export function isRightKnobLocked(state: TvState): boolean {
  if (state.cryptSetupOpen) return false;
  if (state.workstationMode === 'low-sensory') {
    const ch = getDefaultBroadcastChannel(state);
    return ch !== 1 && ch !== 2;
  }
  return false;
}

/**
 * Agent Studio remains locked until the user signs in via the Settings login flyout.
 */
export function isAgentStudioLocked(state: TvState): boolean {
  return !state.authUser;
}

export function getTransportTimeScale(transport: TransportState): number {
  switch (transport) {
    case 'pause':
      return 0;
    case 'rewind':
      return -2.2;
    case 'forward':
      return 2.6;
    case 'play':
    default:
      return 1;
  }
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((Math.trunc(index) % total) + total) % total;
}

export function getMainDialPosition(state: TvState): number {
  if (state.cryptSetupOpen) {
    return state.cryptSetupMode === 'import' ? 1 : 0;
  }
  if (state.demoMode) return MAIN_DIAL_DEMO_POS;
  if (state.workstationMode === 'agent-studio') {
    return wrapIndex(state.agentStudioIndex, AGENT_STUDIOS.length);
  }
  return wrapIndex(state.studioIndex, STUDIOS.length);
}

export function getActiveStudio(state: TvState): StudioDefinition {
  return STUDIOS[wrapIndex(state.studioIndex, STUDIOS.length)] ?? STUDIOS[0];
}

export function getActiveAgentStudio(state: TvState): AgentStudioDefinition {
  if (state.workstationMode === 'agent-studio' && state.demoMode) {
    return VAULT_DOWN_CHANNEL;
  }
  return AGENT_STUDIOS[wrapIndex(state.agentStudioIndex, AGENT_STUDIOS.length)] ?? AGENT_STUDIOS[0];
}

export function getActiveToolCount(state: TvState): number {
  if (state.cryptSetupOpen) {
    return 5;
  }
  if (state.workstationMode === 'low-sensory') {
    if (getDefaultBroadcastChannel(state) === 2) {
      return BROWSER_TOOL_COUNT;
    }
    return DOCUMENT_LIBRARY_BLUEPRINT_COUNT;
  }
  if (state.workstationMode === 'agent-studio') {
    const studio = getActiveAgentStudio(state);
    return Math.max(1, studio.tools.length);
  }
  return TOOLS_PER_STUDIO;
}

export function getActiveAgentToolIndex(state: TvState): number {
  if (state.workstationMode === 'agent-studio' && state.demoMode) {
    return wrapIndex(state.vaultDownToolIndex, VAULT_DOWN_CHANNEL.tools.length);
  }
  const sIdx = wrapIndex(state.agentStudioIndex, AGENT_STUDIOS.length);
  const studio = AGENT_STUDIOS[sIdx] ?? AGENT_STUDIOS[0];
  return wrapIndex(state.agentToolByStudio[sIdx] ?? 0, studio.tools.length);
}

export function getActiveAgentTool(state: TvState): AgentToolSpec {
  const studio = getActiveAgentStudio(state);
  const tIdx = getActiveAgentToolIndex(state);
  return studio.tools[tIdx] ?? studio.tools[0];
}

export function getActiveToolIndex(state: TvState): number {
  if (state.cryptSetupOpen) {
    return wrapIndex(state.agentHashAlgIndex, 5);
  }
  if (state.workstationMode === 'low-sensory') {
    if (getDefaultBroadcastChannel(state) === 2) {
      return wrapIndex(state.browserToolIndex, BROWSER_TOOL_COUNT);
    }
    return wrapIndex(state.lowSensoryPresetIndex, DOCUMENT_LIBRARY_BLUEPRINT_COUNT);
  }
  if (state.workstationMode === 'agent-studio') {
    return getActiveAgentToolIndex(state);
  }
  const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
  return wrapIndex(state.activeToolByStudio[sIdx] ?? 0, TOOLS_PER_STUDIO);
}

export function getActiveTool(state: TvState): StudioToolDefinition {
  const studio = getActiveStudio(state);
  const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
  const tIdx = wrapIndex(state.activeToolByStudio[sIdx] ?? 0, TOOLS_PER_STUDIO);
  return studio.tools[tIdx] ?? studio.tools[0];
}

export function getActiveToolParams(state: TvState): ToolParamState {
  const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
  const tIdx = wrapIndex(state.activeToolByStudio[sIdx] ?? 0, TOOLS_PER_STUDIO);
  const key = getToolKey(sIdx, tIdx);
  return (
    state.toolParams[key] ?? {
      dimmerA: 0.6,
      dimmerB: 0.08,
      variantIndex: 0,
      actionCount: 0,
      holdActive: false,
      invertActive: false,
    }
  );
}

/**
 * Returns the normalized 0..1 page scroll offset controlled by Dimmer A in the default view.
 */
export function getDefaultPageScroll(state: TvState): number {
  return clamp01(state.lowSensorySpeed);
}

/**
 * Returns the CRT viewport magnification multiplier (1.0x to 1.6x) controlled by Dimmer B in the default view.
 */
export function getDefaultZoomScale(state: TvState): number {
  return 1 + clamp01(state.lowSensoryGlow) * 0.6;
}

/**
 * Returns the normalized 0..1 retro glitch distortion intensity.
 * In the default view, glitch distortion is disabled (0) because Dimmer B controls Zoom In.
 */
export function getActiveGlitchLevel(state: TvState): number {
  if (state.workstationMode === 'low-sensory') {
    return 0;
  }
  if (state.workstationMode === 'agent-studio') {
    return clamp01(state.agentDimmerB);
  }
  return clamp01(getActiveToolParams(state).dimmerB);
}

export function getActiveLowSensoryPreset(state: TvState): LowSensoryPreset {
  return (
    LOW_SENSORY_PRESETS[wrapIndex(state.lowSensoryPresetIndex, LOW_SENSORY_PRESETS.length)] ??
    LOW_SENSORY_PRESETS[0]
  );
}

/**
 * Returns the active color palette for the global rotating mini-screen & hardware LEDs
 * so the restored blue rotating scene smoothly shifts color per studio mode.
 */
export function getActiveModePalette(state: TvState): {
  primaryHex: string;
  secondaryHex: string;
  spillHex: number;
} {
  if (state.workstationMode === 'low-sensory') {
    // Classic deep blue global appearance on launch / low sensory
    return {
      primaryHex: '#38bdf8',
      secondaryHex: '#0284c7',
      spillHex: 0x0ea5e9,
    };
  }
  if (state.workstationMode === 'agent-studio') {
    if (state.demoMode) {
      return {
        primaryHex: '#38bdf8',
        secondaryHex: '#06b6d4',
        spillHex: 0x0ea5e9,
      };
    }
    const agent = getActiveAgentStudio(state);
    return {
      primaryHex: agent.accentHex,
      secondaryHex: agent.secondaryHex,
      spillHex: agent.spillHex,
    };
  }
  const studio = getActiveStudio(state);
  return {
    primaryHex: studio.accentHex,
    secondaryHex: studio.secondaryHex,
    spillHex: studio.spillHex,
  };
}

export interface BezelColorProfile {
  label: string;
  baseHex: string;
  lightHex: string;
  darkHex: string;
  edgeHex: number;
  shellHex: number;
  innerHex: number;
  luminance: number;
}

const BEZEL_COLOR_STOPS: ReadonlyArray<{
  pos: number;
  label: string;
  rgb: [number, number, number];
}> = [
  { pos: 0.0, label: 'Obsidian Graphite', rgb: [15, 23, 35] },
  { pos: 0.19, label: 'Electric Cobalt', rgb: [56, 189, 248] },
  { pos: 0.385, label: 'Slate Titanium', rgb: [68, 92, 126] },
  { pos: 0.54, label: 'Royal Amethyst', rgb: [168, 85, 247] },
  { pos: 0.68, label: 'Crimson Pulse', rgb: [244, 63, 94] },
  { pos: 0.81, label: 'Amber Gold', rgb: [245, 158, 11] },
  { pos: 0.91, label: 'Emerald Neon', rgb: [16, 185, 129] },
  { pos: 1.0, label: 'Pure White', rgb: [255, 255, 255] },
];

function rgbToHexString(r: number, g: number, b: number): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return `#${cr.toString(16).padStart(2, '0')}${cg.toString(16).padStart(2, '0')}${cb.toString(16).padStart(2, '0')}`;
}

function rgbToHexNumber(r: number, g: number, b: number): number {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return (cr << 16) | (cg << 8) | cb;
}

/**
 * Maps a normalized 0..1 bezel color setting across the curated spectrum
 * of bezel edge colors (reserved for Art Studio default settings).
 */
export function computeBezelColorFromValue(value01: number): BezelColorProfile {
  const v = clamp01(value01);
  let lower = BEZEL_COLOR_STOPS[0];
  let upper = BEZEL_COLOR_STOPS[BEZEL_COLOR_STOPS.length - 1];
  for (let i = 0; i < BEZEL_COLOR_STOPS.length - 1; i++) {
    const a = BEZEL_COLOR_STOPS[i];
    const b = BEZEL_COLOR_STOPS[i + 1];
    if (v >= a.pos && v <= b.pos) {
      lower = a;
      upper = b;
      break;
    }
  }
  const span = Math.max(0.0001, upper.pos - lower.pos);
  const t = clamp01((v - lower.pos) / span);
  const r = lower.rgb[0] + (upper.rgb[0] - lower.rgb[0]) * t;
  const g = lower.rgb[1] + (upper.rgb[1] - lower.rgb[1]) * t;
  const b = lower.rgb[2] + (upper.rgb[2] - lower.rgb[2]) * t;

  const nearestLabel = t < 0.5 ? lower.label : upper.label;
  const edgeHex = rgbToHexNumber(r, g, b);
  const luminance = clamp01((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255);
  return {
    label: nearestLabel,
    baseHex: rgbToHexString(r, g, b),
    lightHex: rgbToHexString(r * 1.15 + 18, g * 1.15 + 18, b * 1.15 + 18),
    darkHex: rgbToHexString(r * 0.72, g * 0.72, b * 0.72),
    edgeHex,
    shellHex: 0xffffff,
    innerHex: edgeHex,
    luminance,
  };
}

export function getBezelColorProfile(_state: TvState): BezelColorProfile {
  return computeBezelColorFromValue(0.385);
}

export function formatDimmerValue(spec: DimmerSpec, value01: number): string {
  const v = clamp01(value01);
  const scaled = Math.round(spec.minDisplay + v * (spec.maxDisplay - spec.minDisplay));
  return spec.unit === '%' ? `${scaled}%` : `${scaled} ${spec.unit}`;
}

export function isToolButtonActive(
  params: ToolParamState,
  buttonIndex: number,
  audioEnabled: boolean,
  tool: StudioToolDefinition,
): boolean {
  if (buttonIndex >= 0 && buttonIndex <= 2) {
    return params.variantIndex === buttonIndex;
  }
  if (buttonIndex === 4) {
    return tool.buttons[4].controlsAudio ? audioEnabled : params.holdActive;
  }
  if (buttonIndex === 5) {
    return params.invertActive;
  }
  return false;
}

export type VoiceCommandIntent =
  | { kind: 'mode'; mode: WorkstationMode }
  | { kind: 'studio'; index: number }
  | { kind: 'agent-studio'; index: number; toolIndex?: number }
  | { kind: 'vault-down-tool'; toolIndex: number }
  | { kind: 'demo' }
  | { kind: 'keyboard'; open: boolean }
  | { kind: 'talk-back'; toggle: true }
  | { kind: 'next-tool' }
  | { kind: 'prev-tool' }
  | { kind: 'cycle-variant' }
  | { kind: 'clear-text' }
  | { kind: 'set-text'; text: string }
  | { kind: 'unknown' };

export function parseVoiceCommand(rawTranscript: string): VoiceCommandIntent {
  const text = rawTranscript.trim().toLowerCase();
  if (!text) return { kind: 'unknown' };

  if (
    text.includes('data-bank') ||
    text.includes('data bank') ||
    text.includes('databank') ||
    text.includes('currency') ||
    text.includes('valuation') ||
    text.includes('credit')
  ) {
    return { kind: 'vault-down-tool', toolIndex: 0 };
  }
  if (
    text.includes('registrar') ||
    text.includes('hosting') ||
    text.includes('domain') ||
    text.includes('tombstone') ||
    text.includes('revocation') ||
    text.includes('revoke') ||
    text.includes('kill switch') ||
    text.includes('holo') ||
    text.includes('contract editor') ||
    text.includes('dns') ||
    text.includes('tls') ||
    text.includes('assign') ||
    text.includes('deploy')
  ) {
    if (text.includes('tombstone') || text.includes('revocation') || text.includes('revoke') || text.includes('kill switch')) {
      return { kind: 'agent-studio', index: 3, toolIndex: 3 };
    }
    if (text.includes('deploy') || text.includes('holo') || text.includes('loading dock')) {
      return { kind: 'agent-studio', index: 3, toolIndex: 4 };
    }
    if (text.includes('dns') || text.includes('tls') || text.includes('routing')) {
      return { kind: 'agent-studio', index: 3, toolIndex: 2 };
    }
    if (text.includes('contract editor') || text.includes('wiring')) {
      return { kind: 'agent-studio', index: 3, toolIndex: 1 };
    }
    return { kind: 'agent-studio', index: 3 };
  }
  if (text.includes('contract')) {
    return { kind: 'vault-down-tool', toolIndex: 5 };
  }
  if (
    text.includes('communication log') ||
    text.includes('client email') ||
    text.includes('client thread')
  ) {
    return { kind: 'agent-studio', index: 1, toolIndex: 3 };
  }
  if (
    text.includes('message router') ||
    text.includes('sovereign mail') ||
    text.includes('email.av') ||
    text.includes('raw queue') ||
    text.includes('system alert') ||
    text.includes('alice@alice.av')
  ) {
    return { kind: 'vault-down-tool', toolIndex: 1 };
  }
  if (
    text.includes('two factor') ||
    text.includes('2fa') ||
    text.includes('totp') ||
    text.includes('authenticator')
  ) {
    return { kind: 'vault-down-tool', toolIndex: 2 };
  }
  if (text.includes('analog') || text.includes('paper') || text.includes('wet-ink')) {
    return { kind: 'vault-down-tool', toolIndex: 4 };
  }
  if (
    text.includes('digital sign') ||
    text.includes('digital') ||
    text.includes('signature') ||
    text.includes('sha')
  ) {
    return { kind: 'vault-down-tool', toolIndex: 3 };
  }
  if (text.includes('low sensory') || text.includes('calm') || text.includes('quiet')) {
    return { kind: 'mode', mode: 'low-sensory' };
  }
  if (
    text.includes('library') ||
    text.includes('librarian') ||
    text.includes('book') ||
    text.includes('member') ||
    text.includes('borrower') ||
    text.includes('statistics') ||
    text.includes('citation') ||
    text.includes('bibtex')
  ) {
    if (text.includes('book') || text.includes('catalog')) {
      return { kind: 'agent-studio', index: 0, toolIndex: 1 };
    }
    if (text.includes('stat') || text.includes('analytic') || text.includes('traffic')) {
      return { kind: 'agent-studio', index: 0, toolIndex: 2 };
    }
    if (text.includes('member') || text.includes('borrower') || text.includes('fine')) {
      return { kind: 'agent-studio', index: 0, toolIndex: 3 };
    }
    if (text.includes('help')) {
      return { kind: 'agent-studio', index: 0, toolIndex: 6 };
    }
    return { kind: 'agent-studio', index: 0 };
  }
  if (
    text.includes('crm') ||
    text.includes('contact') ||
    text.includes('pipeline') ||
    text.includes('relationship')
  ) {
    return { kind: 'agent-studio', index: 1 };
  }
  if (
    text.includes('erp') ||
    text.includes('project') ||
    text.includes('milestone') ||
    text.includes('budget') ||
    text.includes('kpi') ||
    text.includes('liquidity') ||
    text.includes('gross sales') ||
    text.includes('income')
  ) {
    return { kind: 'agent-studio', index: 2 };
  }
  if (text.includes('vault') || text.includes('agent studio')) {
    return { kind: 'vault-down-tool', toolIndex: 0 };
  }
  if (text.includes('global') || text.includes('creative studio') || text.includes('studio mode')) {
    return { kind: 'mode', mode: 'global-studio' };
  }
  if (text.includes('demo')) return { kind: 'demo' };
  if (text.includes('glitch')) return { kind: 'studio', index: 0 };
  if (text.includes('synth') || text.includes('audio')) return { kind: 'studio', index: 1 };
  if (text.includes('vector') || text.includes('cube')) return { kind: 'studio', index: 2 };
  if (text.includes('radar') || text.includes('sonar')) return { kind: 'studio', index: 3 };
  if (text.includes('horizon') || text.includes('skyline')) return { kind: 'studio', index: 4 };
  if (text.includes('type') || text.includes('poster')) return { kind: 'studio', index: 5 };
  if (text.includes('close keyboard') || text.includes('hide keyboard')) {
    return { kind: 'keyboard', open: false };
  }
  if (text.includes('keyboard') || text.includes('add text')) {
    return { kind: 'keyboard', open: true };
  }
  if (text.includes('clear text')) return { kind: 'clear-text' };
  if (text.startsWith('write ') || text.startsWith('text ')) {
    const payload = rawTranscript.trim().replace(/^(write|text)\s+/i, '').slice(0, 32);
    if (payload) return { kind: 'set-text', text: payload };
  }
  if (text.includes('talk back') || text.includes('talkback')) {
    return { kind: 'talk-back', toggle: true };
  }
  if (text.includes('next')) return { kind: 'next-tool' };
  if (text.includes('previous') || text.includes('back')) return { kind: 'prev-tool' };
  if (text.includes('invert') || text.includes('variant') || text.includes('mode')) {
    return { kind: 'cycle-variant' };
  }
  return { kind: 'unknown' };
}

export interface VaultSphereTerminalSnapshot {
  isVaultActive: boolean;
  targetZoom: number;
  header: string;
  channelLine: string;
  commandLine: string;
  confirmationLine: string;
  historyLines: string[];
  cursorPrompt: string;
  cursorGlyph: 'ΛV';
  chatStatus: VaultChatStatus;
  audioMuted: boolean;
  chatMessages: VaultChatMessage[];
  liveTranscript: string;
}

export function computeVaultTerminalSnapshot(state: TvState): VaultSphereTerminalSnapshot {
  const isVaultActive = state.workstationMode === 'agent-studio';
  const studio = getActiveAgentStudio(state);
  const toolIdx = getActiveAgentToolIndex(state);
  const tool = getActiveAgentTool(state);

  const commandText = state.voiceListening
    ? state.voiceTranscript
      ? `VOICE IN > "${state.voiceTranscript.toUpperCase()}"`
      : 'VOICE IN > LISTENING FOR CO-PILOT VOICE COMMAND...'
    : `CMD > ${(state.copilotCommand || state.voiceTranscript || 'VΛULT CO-PILOT STANDBY').toUpperCase()}`;

  const confirmationText = `CO-PILOT > ${(
    state.copilotConfirmation ||
    `CONFIRMED CH ${studio.number} ${studio.name} · TOOL 0${toolIdx + 1} ${tool.name}`
  ).toUpperCase()}`;

  const cursorPrompt = state.voiceListening || state.vaultChatStatus === 'listening'
    ? 'TTY0:REC> '
    : state.vaultChatStatus === 'transcribing'
      ? 'TTY0:DEC> '
      : state.vaultChatStatus === 'thinking'
        ? 'TTY0:AI > '
        : state.vaultChatStatus === 'speaking'
          ? 'TTY0:SPK> '
          : state.vaultChatStatus === 'error'
            ? 'TTY0:ERR> '
            : 'TTY0:RO > ';

  return {
    isVaultActive,
    targetZoom: isVaultActive ? 1 : 0,
    header: 'VΛULT // CO-PILOT TERMINAL [READ-ONLY]',
    channelLine: `CH ${studio.number} ${studio.name} :: 0${toolIdx + 1} ${tool.name.toUpperCase()}`,
    commandLine: commandText,
    confirmationLine: confirmationText,
    historyLines: state.copilotHistory.slice(-3),
    cursorPrompt,
    cursorGlyph: 'ΛV',
    chatStatus: state.voiceListening ? 'listening' : state.vaultChatStatus,
    audioMuted: state.vaultAudioMuted,
    chatMessages: state.vaultChatMessages.slice(-16),
    liveTranscript: state.voiceTranscript,
  };
}

export function executeCopilotVoiceCommand(
  state: TvState,
  rawTranscript: string,
): {
  nextState: TvState;
  confirmation: string;
  intent: VoiceCommandIntent;
} {
  const cleaned = rawTranscript.trim() || 'status check';
  const intent = parseVoiceCommand(cleaned);
  let next = tvReducer(state, { type: 'SET_VOICE_TRANSCRIPT', transcript: cleaned });
  let confirmation = `CO-PILOT CONFIRMED: "${cleaned.toUpperCase()}" EXECUTED IN VΛULT`;

  switch (intent.kind) {
    case 'vault-down-tool': {
      if (!isAgentStudioLocked(next)) {
        next = tvReducer(next, { type: 'SET_VAULT_DOWN_TOOL', toolIndex: intent.toolIndex });
      }
      const targetTl =
        VAULT_DOWN_CHANNEL.tools[wrapIndex(intent.toolIndex, VAULT_DOWN_CHANNEL.tools.length)] ??
        VAULT_DOWN_CHANNEL.tools[0];
      confirmation = `CO-PILOT CONFIRMED: VAULT CORE · ${targetTl.name.toUpperCase()}`;
      break;
    }
    case 'agent-studio': {
      if (state.workstationMode === 'agent-studio' && state.demoMode) {
        const lower = cleaned.toLowerCase();
        const mappedDownIdx =
          lower.includes('mail') || lower.includes('message router') || lower.includes('email')
            ? 1
            : lower.includes('2fa') || lower.includes('totp') || lower.includes('authenticator')
              ? 2
              : lower.includes('digital')
                ? 3
                : lower.includes('analog') || lower.includes('paper') || lower.includes('camera')
                  ? 4
                  : lower.includes('contract')
                    ? 5
                    : null;
        if (mappedDownIdx !== null) {
          next = tvReducer(next, { type: 'SET_VAULT_DOWN_TOOL', toolIndex: mappedDownIdx });
          const targetTl = VAULT_DOWN_CHANNEL.tools[mappedDownIdx] ?? VAULT_DOWN_CHANNEL.tools[0];
          confirmation = `CO-PILOT CONFIRMED: VAULT CORE · ${targetTl.name.toUpperCase()}`;
          break;
        }
      }
      const targetStudio = AGENT_STUDIOS[wrapIndex(intent.index, AGENT_STUDIOS.length)] ?? AGENT_STUDIOS[0];
      if (!isAgentStudioLocked(next)) {
        next = tvReducer(next, {
          type: 'SET_AGENT_STUDIO',
          index: intent.index,
          toolIndex: intent.toolIndex,
        });
      }
      const targetTool =
        typeof intent.toolIndex === 'number'
          ? targetStudio.tools[wrapIndex(intent.toolIndex, targetStudio.tools.length)]
          : getActiveAgentTool(next);
      confirmation = `CO-PILOT CONFIRMED: VΛULT CH ${targetStudio.number} ${targetStudio.name} · ${targetTool.name.toUpperCase()}`;
      break;
    }
    case 'next-tool': {
      next = tvReducer(next, { type: 'NEXT_TOOL' });
      const tool = getActiveAgentTool(next);
      confirmation = `CO-PILOT CONFIRMED: STEPPED TO TOOL ${tool.name.toUpperCase()}`;
      break;
    }
    case 'prev-tool': {
      next = tvReducer(next, { type: 'PREV_TOOL' });
      const tool = getActiveAgentTool(next);
      confirmation = `CO-PILOT CONFIRMED: RETURNED TO TOOL ${tool.name.toUpperCase()}`;
      break;
    }
    case 'cycle-variant': {
      next = tvReducer(next, { type: 'CYCLE_AGENT_HASH_ALG' });
      confirmation = `CO-PILOT CONFIRMED: CIPHER SUITE SHIFTED TO INDEX 0${next.agentHashAlgIndex + 1}`;
      break;
    }
    case 'talk-back': {
      next = tvReducer(next, { type: 'TOGGLE_TALK_BACK' });
      confirmation = `CO-PILOT CONFIRMED: TALK-BACK ${next.talkBackEnabled ? 'ENABLED' : 'MUTED'}`;
      break;
    }
    case 'set-text': {
      next = tvReducer(next, { type: 'SET_CUSTOM_TEXT', text: intent.text });
      confirmation = `CO-PILOT CONFIRMED: BUFFER UPDATED TO "${intent.text.toUpperCase()}"`;
      break;
    }
    case 'mode': {
      if (state.workstationMode === 'agent-studio' && intent.mode === 'low-sensory') {
        next = tvReducer(next, { type: 'SET_VAULT_DOWN_TOOL', toolIndex: 0 });
        confirmation = 'CO-PILOT CONFIRMED: VAULT CORE · LOW SENSORY';
      } else if (intent.mode === 'agent-studio') {
        confirmation = 'CO-PILOT CONFIRMED: VΛULT TERMINAL SYNCHRONIZED';
      } else {
        next = tvReducer(next, { type: 'SET_WORKSTATION_MODE', mode: intent.mode });
        confirmation = `CO-PILOT CONFIRMED: MODE SWITCHED TO ${intent.mode.toUpperCase()}`;
      }
      break;
    }
    case 'studio': {
      const st = STUDIOS[wrapIndex(intent.index, STUDIOS.length)] ?? STUDIOS[0];
      next = tvReducer(next, { type: 'SET_STUDIO', index: intent.index });
      confirmation = `CO-PILOT CONFIRMED: ROUTED TO ${st.name} STUDIO`;
      break;
    }
    default: {
      const st = getActiveAgentStudio(next);
      const tl = getActiveAgentTool(next);
      confirmation = `CO-PILOT CONFIRMED: "${cleaned.toUpperCase()}" -> ${st.name} :: ${tl.name.toUpperCase()}`;
      break;
    }
  }

  next = tvReducer(next, {
    type: 'SET_COPILOT_TERMINAL',
    command: cleaned,
    confirmation,
  });

  return { nextState: next, confirmation, intent };
}

export function tvReducer(state: TvState, action: TvAction): TvState {
  switch (action.type) {
    case 'TOGGLE_POWER':
      return { ...state, power: !state.power };
    case 'SET_POWER':
      return { ...state, power: action.value };

    case 'SET_WORKSTATION_MODE': {
      if (action.mode === 'agent-studio' && isAgentStudioLocked(state)) {
        return state;
      }
      if (state.workstationMode === action.mode) {
        return state;
      }
      const enteringVault = action.mode === 'agent-studio';
      const nextDemoMode =
        action.mode === 'low-sensory'
          ? true
          : enteringVault
            ? true
            : false;
      const nextVaultDownTool = enteringVault ? 0 : state.vaultDownToolIndex;
      const nextStatePreview: TvState = {
        ...state,
        workstationMode: action.mode,
        demoMode: nextDemoMode,
        vaultDownToolIndex: nextVaultDownTool,
      };
      const activeVaultSt = getActiveAgentStudio(nextStatePreview);
      const activeVaultTl = getActiveAgentTool(nextStatePreview);
      return {
        ...state,
        power: true,
        workstationMode: action.mode,
        keyboardOpen: enteringVault ? false : state.keyboardOpen,
        demoMode: nextDemoMode,
        vaultDownToolIndex: nextVaultDownTool,
        vaultStepIndex: enteringVault ? 0 : state.vaultStepIndex,
        copilotCommand: enteringVault ? 'ENTER VΛULT' : state.copilotCommand,
        copilotConfirmation: enteringVault
          ? `CO-PILOT LINKED · VΛULT ${activeVaultSt.name} :: ${activeVaultTl.name}`
          : state.copilotConfirmation,
        transportState:
          action.mode !== 'low-sensory'
            ? 'play'
            : state.introStarted
              ? state.transportState
              : 'pause',
        transitionId:
          action.mode !== 'low-sensory' ? state.transitionId + 1 : state.transitionId,
      };
    }

    case 'TOGGLE_GLOBAL_STUDIO': {
      const nextMode: WorkstationMode =
        state.workstationMode === 'global-studio' ? 'low-sensory' : 'global-studio';
      return {
        ...state,
        power: true,
        workstationMode: nextMode,
        demoMode: nextMode === 'low-sensory' ? true : false,
        introStarted: nextMode === 'low-sensory' ? false : state.introStarted,
        introSlideIndex: nextMode === 'low-sensory' ? 0 : state.introSlideIndex,
        transportState:
          nextMode === 'global-studio'
            ? 'play'
            : 'pause',
        transitionId:
          nextMode === 'global-studio' ? state.transitionId + 1 : state.transitionId,
      };
    }

    case 'TOGGLE_AGENT_STUDIO': {
      if (isAgentStudioLocked(state)) {
        return state;
      }
      const nextMode: WorkstationMode =
        state.workstationMode === 'agent-studio' ? 'low-sensory' : 'agent-studio';
      const enteringVault = nextMode === 'agent-studio';
      const nextDemo = true;
      const nextDownIdx = enteringVault ? 0 : state.vaultDownToolIndex;
      const previewState: TvState = {
        ...state,
        workstationMode: nextMode,
        demoMode: nextDemo,
        vaultDownToolIndex: nextDownIdx,
      };
      const activeVaultSt = getActiveAgentStudio(previewState);
      const activeVaultTl = getActiveAgentTool(previewState);
      return {
        ...state,
        power: true,
        workstationMode: nextMode,
        keyboardOpen: enteringVault ? false : state.keyboardOpen,
        demoMode: nextDemo,
        vaultDownToolIndex: nextDownIdx,
        vaultStepIndex: enteringVault ? 0 : state.vaultStepIndex,
        settingsOpen: enteringVault ? state.settingsOpen : false,
        copilotCommand: enteringVault ? 'ENTER VΛULT' : state.copilotCommand,
        copilotConfirmation: enteringVault
          ? `CO-PILOT LINKED · VΛULT ${activeVaultSt.name} :: ${activeVaultTl.name}`
          : state.copilotConfirmation,
        transportState: enteringVault ? 'play' : 'pause',
        transitionId: enteringVault ? state.transitionId + 1 : state.transitionId,
      };
    }

    case 'SET_AGENT_STUDIO': {
      if (isAgentStudioLocked(state)) {
        return state;
      }
      const nextIdx = wrapIndex(action.index, AGENT_STUDIOS.length);
      const targetSt = AGENT_STUDIOS[nextIdx] ?? AGENT_STUDIOS[0];
      const updatedTools = [...state.agentToolByStudio] as TvState['agentToolByStudio'];
      if (typeof action.toolIndex === 'number') {
        updatedTools[nextIdx] = wrapIndex(action.toolIndex, targetSt.tools.length);
      } else {
        updatedTools[nextIdx] = wrapIndex(updatedTools[nextIdx], targetSt.tools.length);
      }
      const targetTl = targetSt.tools[updatedTools[nextIdx]] ?? targetSt.tools[0];
      return {
        ...state,
        power: true,
        workstationMode: 'agent-studio',
        keyboardOpen: false,
        demoMode: false,
        prevAgentStudioIndex: state.agentStudioIndex,
        agentStudioIndex: nextIdx,
        agentToolByStudio: updatedTools,
        vaultStepIndex: 0,
        copilotCommand: `SELECT CH ${targetSt.number} ${targetSt.name}`,
        copilotConfirmation: `CO-PILOT CONFIRMED: CH ${targetSt.number} ${targetSt.name} :: ${targetTl.name}`,
        transitionId: state.transitionId + 1,
      };
    }

    case 'SET_VAULT_DOWN_TOOL': {
      if (isAgentStudioLocked(state)) {
        return state;
      }
      const nextTool = wrapIndex(action.toolIndex, VAULT_DOWN_CHANNEL.tools.length);
      const tl = VAULT_DOWN_CHANNEL.tools[nextTool] ?? VAULT_DOWN_CHANNEL.tools[0];
      return {
        ...state,
        power: true,
        workstationMode: 'agent-studio',
        keyboardOpen: false,
        demoMode: true,
        vaultDownToolIndex: nextTool,
        vaultStepIndex: 0,
        copilotCommand: `SELECT VAULT CORE :: ${tl.name}`,
        copilotConfirmation: `CO-PILOT CONFIRMED: VAULT CORE · ${tl.name}`,
        toolTransitionId: state.toolTransitionId + 1,
      };
    }

    case 'STEP_VAULT_PROCESS': {
      const nextStep = wrapIndex(state.vaultStepIndex + action.delta, 4);
      return {
        ...state,
        vaultStepIndex: nextStep,
      };
    }

    case 'SET_VAULT_STEP': {
      return {
        ...state,
        vaultStepIndex: wrapIndex(action.index, 4),
      };
    }

    case 'TOGGLE_AGENT_SECRET_REVEALED':
      return {
        ...state,
        agentSecretRevealed: !state.agentSecretRevealed,
        agentDimmerB: !state.agentSecretRevealed ? 0.85 : 0.15,
      };

    case 'CYCLE_AGENT_HASH_ALG': {
      const nextAlg = (state.agentHashAlgIndex + 1) % 5;
      return {
        ...state,
        agentHashAlgIndex: nextAlg,
        agentDimmerB: nextAlg / 4,
      };
    }

    case 'SET_AGENT_HASH_ALG_INDEX': {
      const nextAlg = wrapIndex(action.index, 5);
      return {
        ...state,
        agentHashAlgIndex: nextAlg,
        agentDimmerB: nextAlg / 4,
      };
    }

    case 'SET_DEMO':
      if (isKnobsLocked(state)) return state;
      if (state.cryptSetupOpen) {
        return {
          ...state,
          cryptSetupMode: action.value ? 'import' : 'create',
        };
      }
      if (state.demoMode === action.value) {
        return state;
      }
      return {
        ...state,
        power: true,
        workstationMode: state.workstationMode,
        demoMode: action.value,
        introStarted: state.workstationMode === 'low-sensory' ? false : state.introStarted,
        introSlideIndex: state.workstationMode === 'low-sensory' ? 0 : state.introSlideIndex,
        transportState: state.workstationMode === 'low-sensory' ? 'pause' : state.transportState,
        transitionId: state.transitionId + 1,
      };

    case 'SET_MAIN_DIAL_POSITION': {
      if (isKnobsLocked(state)) return state;
      if (state.cryptSetupOpen) {
        const nextMode: CryptSetupSeedMode = action.position % 2 !== 0 ? 'import' : 'create';
        return {
          ...state,
          power: true,
          cryptSetupMode: nextMode,
        };
      }
      const pos = wrapIndex(action.position, MAIN_DIAL_POSITIONS);

      // In default view (low-sensory), turning the Left Knob selects CRT video broadcast decks:
      // pos === MAIN_DIAL_DEMO_POS (6 -> 6:00 straight down) = Channel 0 (Welcome Intro)
      // pos === 0..5 = Channels 1..6 (1 Document Library, 2 Privacy Policy, 3 Terms of Service, 4 Disclaimer, 5 About Us, 6 Contact & Community)
      if (state.workstationMode === 'low-sensory') {
        if (pos === MAIN_DIAL_DEMO_POS) {
          if (state.demoMode) return state;
          return {
            ...state,
            power: true,
            demoMode: true,
            studioIndex: 0,
            introStarted: false,
            introSlideIndex: 0,
            transportState: 'pause',
            transitionId: state.transitionId + 1,
          };
        }
        const changedDefaultChannel = state.demoMode || pos !== state.studioIndex;
        if (!changedDefaultChannel) return state;
        return {
          ...state,
          power: true,
          demoMode: false,
          prevStudioIndex: state.studioIndex,
          studioIndex: pos,
          lowSensoryPresetIndex: 0,
          introStarted: false,
          introSlideIndex: 0,
          transportState: 'pause',
          transitionId: state.transitionId + 1,
        };
      }

      const targetMode: WorkstationMode =
        state.workstationMode === 'agent-studio' && !isAgentStudioLocked(state)
          ? 'agent-studio'
          : 'global-studio';

      if (pos === MAIN_DIAL_DEMO_POS) {
        if (state.demoMode && state.workstationMode === targetMode) return state;
        const downTl =
          VAULT_DOWN_CHANNEL.tools[wrapIndex(state.vaultDownToolIndex, VAULT_DOWN_CHANNEL.tools.length)] ??
          VAULT_DOWN_CHANNEL.tools[0];
        return {
          ...state,
          power: true,
          workstationMode: targetMode,
          demoMode: true,
          vaultStepIndex: 0,
          copilotCommand:
            targetMode === 'agent-studio' ? 'DIAL L -> VAULT CORE' : state.copilotCommand,
          copilotConfirmation:
            targetMode === 'agent-studio'
              ? `CO-PILOT CONFIRMED: VAULT CORE :: ${downTl.name}`
              : state.copilotConfirmation,
          transitionId: state.transitionId + 1,
        };
      }

      if (targetMode === 'agent-studio') {
        const changed = pos !== state.agentStudioIndex;
        const waking = state.workstationMode !== 'agent-studio';
        const targetSt = AGENT_STUDIOS[pos] ?? AGENT_STUDIOS[0];
        const targetTl =
          targetSt.tools[wrapIndex(state.agentToolByStudio[pos], targetSt.tools.length)] ??
          targetSt.tools[0];
        return {
          ...state,
          power: true,
          workstationMode: 'agent-studio',
          keyboardOpen: false,
          demoMode: false,
          prevAgentStudioIndex: changed ? state.agentStudioIndex : state.prevAgentStudioIndex,
          agentStudioIndex: pos,
          copilotCommand: `DIAL L -> CH ${targetSt.number} ${targetSt.name}`,
          copilotConfirmation: `CO-PILOT CONFIRMED: CH ${targetSt.number} ${targetSt.name} :: ${targetTl.name}`,
          transitionId:
            changed || state.demoMode || waking
              ? state.transitionId + 1
              : state.transitionId,
        };
      }

      const changedStudio = pos !== state.studioIndex;
      return {
        ...state,
        power: true,
        workstationMode: 'global-studio',
        demoMode: false,
        prevStudioIndex: changedStudio ? state.studioIndex : state.prevStudioIndex,
        studioIndex: pos,
        transitionId:
          changedStudio || state.demoMode
            ? state.transitionId + 1
            : state.transitionId,
      };
    }

    case 'STEP_MAIN_DIAL': {
      if (isKnobsLocked(state)) return state;
      if (state.cryptSetupOpen) {
        return {
          ...state,
          power: true,
          cryptSetupMode: state.cryptSetupMode === 'create' ? 'import' : 'create',
        };
      }
      const currPos = getMainDialPosition(state);
      const nextPos = wrapIndex(currPos + action.delta, MAIN_DIAL_POSITIONS);
      return tvReducer(state, { type: 'SET_MAIN_DIAL_POSITION', position: nextPos });
    }

    case 'SET_STUDIO': {
      const nextIndex = wrapIndex(action.index, STUDIOS.length);
      if (
        nextIndex === state.studioIndex &&
        state.workstationMode === 'global-studio' &&
        (!state.demoMode || action.keepDemo)
      ) {
        return state;
      }
      return {
        ...state,
        power: true,
        workstationMode: 'global-studio',
        demoMode: action.keepDemo ? state.demoMode : false,
        prevStudioIndex: state.studioIndex,
        studioIndex: nextIndex,
        transitionId: state.transitionId + 1,
      };
    }

    case 'NEXT_STUDIO': {
      const nextIndex = wrapIndex(state.studioIndex + 1, STUDIOS.length);
      return {
        ...state,
        power: true,
        workstationMode: 'global-studio',
        demoMode: false,
        prevStudioIndex: state.studioIndex,
        studioIndex: nextIndex,
        transitionId: state.transitionId + 1,
      };
    }

    case 'PREV_STUDIO': {
      const nextIndex = wrapIndex(state.studioIndex - 1, STUDIOS.length);
      return {
        ...state,
        power: true,
        workstationMode: 'global-studio',
        demoMode: false,
        prevStudioIndex: state.studioIndex,
        studioIndex: nextIndex,
        transitionId: state.transitionId + 1,
      };
    }

    case 'DEMO_ADVANCE': {
      if (!state.demoMode || !state.power) return state;
      if (state.workstationMode === 'agent-studio' || state.workstationMode === 'low-sensory') {
        // Left knob down position is stationary in Default View (Welcome Intro) and in VΛULT (VAULT CORE)
        return state;
      }
      const nextStudio = wrapIndex(state.studioIndex + 1, STUDIOS.length);
      const updatedTools = [...state.activeToolByStudio] as TvState['activeToolByStudio'];
      updatedTools[nextStudio] = wrapIndex(
        updatedTools[nextStudio] + 1,
        TOOLS_PER_STUDIO,
      );
      return {
        ...state,
        workstationMode: 'global-studio',
        prevStudioIndex: state.studioIndex,
        studioIndex: nextStudio,
        activeToolByStudio: updatedTools,
        transitionId: state.transitionId + 1,
      };
    }

    case 'SET_TOOL': {
      if (isRightKnobLocked(state)) return state;
      if (state.cryptSetupOpen) {
        const nextAlg = wrapIndex(action.index, 5);
        return {
          ...state,
          power: true,
          agentHashAlgIndex: nextAlg,
          agentDimmerB: nextAlg / 4,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      if (state.workstationMode === 'low-sensory') {
        if (getDefaultBroadcastChannel(state) === 2) {
          const nextBrowserTool = wrapIndex(action.index, BROWSER_TOOL_COUNT);
          if (state.browserToolIndex === nextBrowserTool) return state;
          return {
            ...state,
            power: true,
            browserToolIndex: nextBrowserTool,
            toolTransitionId: state.toolTransitionId + 1,
          };
        }
        const nextDoc = wrapIndex(action.index, DOCUMENT_LIBRARY_BLUEPRINT_COUNT);
        if (state.lowSensoryPresetIndex === nextDoc) return state;
        return {
          ...state,
          power: true,
          lowSensoryPresetIndex: nextDoc,
          introStarted: true,
          introSlideIndex: nextDoc,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      if (state.workstationMode === 'agent-studio') {
        if (state.demoMode) {
          const nextTool = wrapIndex(action.index, VAULT_DOWN_CHANNEL.tools.length);
          if (state.vaultDownToolIndex === nextTool) return state;
          const tl = VAULT_DOWN_CHANNEL.tools[nextTool] ?? VAULT_DOWN_CHANNEL.tools[0];
          return {
            ...state,
            power: true,
            vaultDownToolIndex: nextTool,
            vaultStepIndex: 0,
            copilotCommand: `DIAL R -> 0${nextTool + 1} ${tl.name}`,
            copilotConfirmation: `CO-PILOT CONFIRMED: VAULT CORE :: ${tl.name}`,
            toolTransitionId: state.toolTransitionId + 1,
          };
        }
        const aIdx = wrapIndex(state.agentStudioIndex, AGENT_STUDIOS.length);
        const st = AGENT_STUDIOS[aIdx] ?? AGENT_STUDIOS[0];
        const nextTool = wrapIndex(action.index, st.tools.length);
        if (state.agentToolByStudio[aIdx] === nextTool) return state;
        const updated = [...state.agentToolByStudio] as TvState['agentToolByStudio'];
        updated[aIdx] = nextTool;
        const tl = st.tools[nextTool] ?? st.tools[0];
        return {
          ...state,
          power: true,
          agentToolByStudio: updated,
          vaultStepIndex: 0,
          copilotCommand: `DIAL R -> 0${nextTool + 1} ${tl.name}`,
          copilotConfirmation: `CO-PILOT CONFIRMED: ${st.name} :: ${tl.name}`,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      const nextTool = wrapIndex(action.index, TOOLS_PER_STUDIO);
      const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
      if (state.activeToolByStudio[sIdx] === nextTool) return state;
      const updated = [...state.activeToolByStudio] as TvState['activeToolByStudio'];
      updated[sIdx] = nextTool;
      return {
        ...state,
        power: true,
        activeToolByStudio: updated,
        toolTransitionId: state.toolTransitionId + 1,
      };
    }

    case 'NEXT_TOOL': {
      if (isRightKnobLocked(state)) return state;
      if (state.cryptSetupOpen) {
        const nextAlg = wrapIndex(state.agentHashAlgIndex + 1, 5);
        return {
          ...state,
          power: true,
          agentHashAlgIndex: nextAlg,
          agentDimmerB: nextAlg / 4,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      if (state.workstationMode === 'low-sensory') {
        if (getDefaultBroadcastChannel(state) === 2) {
          const nextBrowserTool = wrapIndex(state.browserToolIndex + 1, BROWSER_TOOL_COUNT);
          return {
            ...state,
            power: true,
            browserToolIndex: nextBrowserTool,
            toolTransitionId: state.toolTransitionId + 1,
          };
        }
        const nextDoc = wrapIndex(
          state.lowSensoryPresetIndex + 1,
          DOCUMENT_LIBRARY_BLUEPRINT_COUNT,
        );
        return {
          ...state,
          power: true,
          lowSensoryPresetIndex: nextDoc,
          introStarted: true,
          introSlideIndex: nextDoc,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      if (state.workstationMode === 'agent-studio') {
        if (state.demoMode) {
          const nextTool = wrapIndex(state.vaultDownToolIndex + 1, VAULT_DOWN_CHANNEL.tools.length);
          const tl = VAULT_DOWN_CHANNEL.tools[nextTool] ?? VAULT_DOWN_CHANNEL.tools[0];
          return {
            ...state,
            power: true,
            vaultDownToolIndex: nextTool,
            vaultStepIndex: 0,
            copilotCommand: `NEXT TOOL -> 0${nextTool + 1} ${tl.name}`,
            copilotConfirmation: `CO-PILOT CONFIRMED: VAULT CORE :: ${tl.name}`,
            toolTransitionId: state.toolTransitionId + 1,
          };
        }
        const aIdx = wrapIndex(state.agentStudioIndex, AGENT_STUDIOS.length);
        const st = AGENT_STUDIOS[aIdx] ?? AGENT_STUDIOS[0];
        const nextTool = wrapIndex(state.agentToolByStudio[aIdx] + 1, st.tools.length);
        const updated = [...state.agentToolByStudio] as TvState['agentToolByStudio'];
        updated[aIdx] = nextTool;
        const tl = st.tools[nextTool] ?? st.tools[0];
        return {
          ...state,
          power: true,
          agentToolByStudio: updated,
          vaultStepIndex: 0,
          copilotCommand: `NEXT TOOL -> 0${nextTool + 1} ${tl.name}`,
          copilotConfirmation: `CO-PILOT CONFIRMED: ${st.name} :: ${tl.name}`,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
      const nextTool = wrapIndex(state.activeToolByStudio[sIdx] + 1, TOOLS_PER_STUDIO);
      const updated = [...state.activeToolByStudio] as TvState['activeToolByStudio'];
      updated[sIdx] = nextTool;
      return {
        ...state,
        power: true,
        activeToolByStudio: updated,
        toolTransitionId: state.toolTransitionId + 1,
      };
    }

    case 'PREV_TOOL': {
      if (isRightKnobLocked(state)) return state;
      if (state.cryptSetupOpen) {
        const nextAlg = wrapIndex(state.agentHashAlgIndex - 1, 5);
        return {
          ...state,
          power: true,
          agentHashAlgIndex: nextAlg,
          agentDimmerB: nextAlg / 4,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      if (state.workstationMode === 'low-sensory') {
        if (getDefaultBroadcastChannel(state) === 2) {
          const nextBrowserTool = wrapIndex(state.browserToolIndex - 1, BROWSER_TOOL_COUNT);
          return {
            ...state,
            power: true,
            browserToolIndex: nextBrowserTool,
            toolTransitionId: state.toolTransitionId + 1,
          };
        }
        const nextDoc = wrapIndex(
          state.lowSensoryPresetIndex - 1,
          DOCUMENT_LIBRARY_BLUEPRINT_COUNT,
        );
        return {
          ...state,
          power: true,
          lowSensoryPresetIndex: nextDoc,
          introStarted: true,
          introSlideIndex: nextDoc,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      if (state.workstationMode === 'agent-studio') {
        if (state.demoMode) {
          const nextTool = wrapIndex(state.vaultDownToolIndex - 1, VAULT_DOWN_CHANNEL.tools.length);
          const tl = VAULT_DOWN_CHANNEL.tools[nextTool] ?? VAULT_DOWN_CHANNEL.tools[0];
          return {
            ...state,
            power: true,
            vaultDownToolIndex: nextTool,
            vaultStepIndex: 0,
            copilotCommand: `PREV TOOL -> 0${nextTool + 1} ${tl.name}`,
            copilotConfirmation: `CO-PILOT CONFIRMED: VAULT CORE :: ${tl.name}`,
            toolTransitionId: state.toolTransitionId + 1,
          };
        }
        const aIdx = wrapIndex(state.agentStudioIndex, AGENT_STUDIOS.length);
        const st = AGENT_STUDIOS[aIdx] ?? AGENT_STUDIOS[0];
        const nextTool = wrapIndex(state.agentToolByStudio[aIdx] - 1, st.tools.length);
        const updated = [...state.agentToolByStudio] as TvState['agentToolByStudio'];
        updated[aIdx] = nextTool;
        const tl = st.tools[nextTool] ?? st.tools[0];
        return {
          ...state,
          power: true,
          agentToolByStudio: updated,
          vaultStepIndex: 0,
          copilotCommand: `PREV TOOL -> 0${nextTool + 1} ${tl.name}`,
          copilotConfirmation: `CO-PILOT CONFIRMED: ${st.name} :: ${tl.name}`,
          toolTransitionId: state.toolTransitionId + 1,
        };
      }
      const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
      const nextTool = wrapIndex(state.activeToolByStudio[sIdx] - 1, TOOLS_PER_STUDIO);
      const updated = [...state.activeToolByStudio] as TvState['activeToolByStudio'];
      updated[sIdx] = nextTool;
      return {
        ...state,
        power: true,
        activeToolByStudio: updated,
        toolTransitionId: state.toolTransitionId + 1,
      };
    }

    case 'SET_DIMMER_A': {
      const v = clamp01(action.value);
      if (state.workstationMode === 'low-sensory') {
        return { ...state, lowSensorySpeed: v };
      }
      if (state.workstationMode === 'agent-studio') {
        return { ...state, agentDimmerA: v };
      }
      const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
      const tIdx = wrapIndex(state.activeToolByStudio[sIdx] ?? 0, TOOLS_PER_STUDIO);
      const key = getToolKey(sIdx, tIdx);
      const prev = getActiveToolParams(state);
      return {
        ...state,
        toolParams: {
          ...state.toolParams,
          [key]: { ...prev, dimmerA: v },
        },
      };
    }

    case 'SET_DIMMER_B': {
      const v = clamp01(action.value);
      if (state.workstationMode === 'low-sensory') {
        return { ...state, lowSensoryGlow: v };
      }
      if (state.workstationMode === 'agent-studio') {
        const algIdx = Math.min(4, Math.floor(v * 5));
        const filter: VaultFilterMode = v < 0.34 ? 'all' : v < 0.67 ? 'analog' : 'digital';
        return {
          ...state,
          agentDimmerB: v,
          agentHashAlgIndex: algIdx,
          agentSecretRevealed: v >= 0.5,
          agentVaultFilter: filter,
        };
      }
      const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
      const tIdx = wrapIndex(state.activeToolByStudio[sIdx] ?? 0, TOOLS_PER_STUDIO);
      const key = getToolKey(sIdx, tIdx);
      const prev = getActiveToolParams(state);
      return {
        ...state,
        toolParams: {
          ...state.toolParams,
          [key]: { ...prev, dimmerB: v },
        },
      };
    }

    case 'CYCLE_TOOL_VARIANT_POLARITY': {
      const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
      const tIdx = wrapIndex(state.activeToolByStudio[sIdx] ?? 0, TOOLS_PER_STUDIO);
      const key = getToolKey(sIdx, tIdx);
      const prev = getActiveToolParams(state);
      const combined = (prev.invertActive ? 3 : 0) + prev.variantIndex;
      const nextCombined = (combined + 1) % 6;
      return {
        ...state,
        power: true,
        toolParams: {
          ...state.toolParams,
          [key]: {
            ...prev,
            variantIndex: nextCombined % 3,
            invertActive: nextCombined >= 3,
            actionCount: prev.actionCount + 1,
          },
        },
      };
    }

    case 'PRESS_TOOL_BUTTON': {
      const idx = Math.max(0, Math.min(5, Math.trunc(action.buttonIndex)));
      const tool = getActiveTool(state);
      const sIdx = wrapIndex(state.studioIndex, STUDIOS.length);
      const tIdx = wrapIndex(state.activeToolByStudio[sIdx] ?? 0, TOOLS_PER_STUDIO);
      const key = getToolKey(sIdx, tIdx);
      const prev = getActiveToolParams(state);
      const btnSpec = tool.buttons[idx];

      if (idx <= 2) {
        return {
          ...state,
          power: true,
          toolParams: {
            ...state.toolParams,
            [key]: { ...prev, variantIndex: idx },
          },
        };
      }

      if (idx === 3) {
        return {
          ...state,
          power: true,
          degaussId: btnSpec.triggersDegauss ? state.degaussId + 1 : state.degaussId,
          toolParams: {
            ...state.toolParams,
            [key]: { ...prev, actionCount: prev.actionCount + 1 },
          },
        };
      }

      if (idx === 4) {
        if (btnSpec.controlsAudio) {
          const nextAudio = !state.audioEnabled;
          return {
            ...state,
            power: true,
            audioEnabled: nextAudio,
            toolParams: {
              ...state.toolParams,
              [key]: { ...prev, holdActive: nextAudio },
            },
          };
        }
        return {
          ...state,
          power: true,
          toolParams: {
            ...state.toolParams,
            [key]: { ...prev, holdActive: !prev.holdActive },
          },
        };
      }

      return {
        ...state,
        power: true,
        toolParams: {
          ...state.toolParams,
          [key]: { ...prev, invertActive: !prev.invertActive },
        },
      };
    }

    case 'TOGGLE_KEYBOARD':
      if (state.workstationMode === 'agent-studio') {
        return { ...state, keyboardOpen: false };
      }
      return { ...state, power: true, keyboardOpen: !state.keyboardOpen };

    case 'SET_KEYBOARD_OPEN':
      if (state.workstationMode === 'agent-studio') {
        return { ...state, keyboardOpen: false };
      }
      return { ...state, power: true, keyboardOpen: action.open };

    case 'SET_CUSTOM_TEXT':
      return { ...state, customText: action.text.slice(0, 48) };

    case 'APPEND_CUSTOM_TEXT':
      return {
        ...state,
        customText: (state.customText + action.char).slice(0, 48),
      };

    case 'BACKSPACE_CUSTOM_TEXT':
      return { ...state, customText: state.customText.slice(0, -1) };

    case 'CLEAR_CUSTOM_TEXT':
      return { ...state, customText: '' };

    case 'SET_VOICE_LISTENING':
      return { ...state, voiceListening: action.listening };

    case 'SET_VOICE_TRANSCRIPT':
      return { ...state, voiceTranscript: action.transcript };

    case 'TOGGLE_TALK_BACK':
      return { ...state, talkBackEnabled: !state.talkBackEnabled };

    case 'SET_RECORDING_ACTIVE':
      return { ...state, recordingActive: action.active };

    case 'SET_HAS_RECORDED_AUDIO':
      return { ...state, hasRecordedAudio: action.hasAudio };

    case 'SET_UPLOADED_FILE':
      return {
        ...state,
        uploadedFileName: action.name,
        uploadedFileKind: action.kind,
      };

    case 'TRIGGER_DEGAUSS':
      return {
        ...state,
        power: true,
        degaussId: state.degaussId + 1,
      };

    case 'TOGGLE_AUDIO':
      return { ...state, audioEnabled: !state.audioEnabled };

    case 'SET_TRANSPORT_STATE': {
      if (state.workstationMode === 'low-sensory') {
        if (action.transport === 'play' || action.transport === 'forward') {
          return {
            ...state,
            power: true,
            introStarted: true,
            transportState: action.transport,
          };
        }
        if (action.transport === 'rewind' && !state.introStarted) {
          return {
            ...state,
            power: true,
            transportState: 'pause',
          };
        }
      }
      return {
        ...state,
        power: true,
        transportState: action.transport,
      };
    }

    case 'TOGGLE_PAUSE': {
      if (state.workstationMode === 'low-sensory' && !state.introStarted) {
        return { ...state, power: true, transportState: 'pause' };
      }
      return {
        ...state,
        power: true,
        transportState: state.transportState === 'pause' ? 'play' : 'pause',
      };
    }

    case 'SET_INTRO_STARTED':
      return {
        ...state,
        introStarted: action.started,
        introSlideIndex: action.started ? state.introSlideIndex : 0,
      };

    case 'SET_INTRO_SLIDE_INDEX':
      if (state.introSlideIndex === action.index) return state;
      return {
        ...state,
        introSlideIndex: Math.max(0, Math.min(9, Math.trunc(action.index))),
      };

    case 'RESTART_INTRO':
      return {
        ...state,
        power: true,
        workstationMode: 'low-sensory',
        cryptSetupOpen: false,
        settingsOpen: false,
        introStarted: true,
        introSlideIndex: 0,
        introRestartId: state.introRestartId + 1,
        transportState: 'play',
        degaussId: state.degaussId + 1,
      };

    case 'TOGGLE_CRYPT_SETUP': {
      const nextOpen = !state.cryptSetupOpen;
      return {
        ...state,
        power: true,
        cryptSetupOpen: nextOpen,
        keyboardOpen: nextOpen ? false : state.keyboardOpen,
      };
    }

    case 'SET_CRYPT_SETUP_OPEN':
      return {
        ...state,
        power: true,
        cryptSetupOpen: action.open,
        keyboardOpen: action.open ? false : state.keyboardOpen,
      };

    case 'SET_CRYPT_SETUP_MODE':
      return {
        ...state,
        power: true,
        cryptSetupMode: action.mode,
      };

    case 'TOGGLE_SETTINGS': {
      const nextOpen = !state.settingsOpen;
      return {
        ...state,
        power: true,
        settingsOpen: nextOpen,
        keyboardOpen: nextOpen ? false : state.keyboardOpen,
      };
    }

    case 'SET_SETTINGS_OPEN':
      return {
        ...state,
        power: true,
        settingsOpen: action.open,
        keyboardOpen: action.open ? false : state.keyboardOpen,
      };

    case 'SET_AUTH_USER': {
      const nextUser = action.user;
      if (!nextUser && state.workstationMode === 'agent-studio') {
        return {
          ...state,
          authUser: null,
          workstationMode: 'low-sensory',
          demoMode: true,
        };
      }
      return {
        ...state,
        authUser: nextUser,
      };
    }

    case 'SET_COPILOT_TERMINAL': {
      const nextCmd = action.command ? action.command.trim() : state.copilotCommand;
      const nextConf = action.confirmation.trim();
      const logEntry = nextCmd ? `${nextCmd.toUpperCase()} :: ${nextConf.toUpperCase()}` : nextConf.toUpperCase();
      return {
        ...state,
        copilotCommand: nextCmd,
        copilotConfirmation: nextConf,
        copilotHistory: [...state.copilotHistory.slice(-4), logEntry],
      };
    }

    case 'TOGGLE_VAULT_AUDIO_MUTE': {
      const nextMuted = !state.vaultAudioMuted;
      return {
        ...state,
        vaultAudioMuted: nextMuted,
        vaultChatStatus:
          nextMuted && state.vaultChatStatus === 'speaking' ? 'idle' : state.vaultChatStatus,
      };
    }

    case 'SET_VAULT_AUDIO_MUTED':
      return {
        ...state,
        vaultAudioMuted: action.muted,
        vaultChatStatus:
          action.muted && state.vaultChatStatus === 'speaking' ? 'idle' : state.vaultChatStatus,
      };

    case 'SET_VAULT_CHAT_STATUS':
      return {
        ...state,
        vaultChatStatus: action.status,
      };

    case 'APPEND_VAULT_CHAT_MESSAGE': {
      const clean = action.text.trim();
      if (!clean) return state;
      return {
        ...state,
        vaultChatMessages: [...state.vaultChatMessages.slice(-23), { role: action.role, text: clean }],
      };
    }

    default:
      return state;
  }
}

export interface TransitionGlitchProfile {
  progress: number;
  showIncoming: boolean;
  glitchIntensity: number;
  staticAmount: number;
  chromaSplit: number;
  done: boolean;
}

export function computeTransitionGlitch(
  elapsedSec: number,
  durationSec = 0.68,
): TransitionGlitchProfile {
  if (durationSec <= 0 || elapsedSec >= durationSec) {
    return {
      progress: 1,
      showIncoming: true,
      glitchIntensity: 0,
      staticAmount: 0,
      chromaSplit: 0,
      done: true,
    };
  }
  const t = clamp01(elapsedSec / durationSec);
  const peak = Math.sin(Math.PI * Math.pow(t, 0.85));
  const burst = Math.pow(peak, 1.25);
  const staticBurst = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 2.2);

  return {
    progress: t,
    showIncoming: t >= 0.46,
    glitchIntensity: clamp01(burst * 1.15),
    staticAmount: clamp01(staticBurst * 0.92),
    chromaSplit: clamp01(burst * 1.0),
    done: false,
  };
}

export function computeDegaussWave(elapsedSec: number, durationSec = 1.25): number {
  if (elapsedSec < 0 || elapsedSec >= durationSec) return 0;
  const t = elapsedSec / durationSec;
  return Math.exp(-3.8 * t) * Math.sin(t * Math.PI * 7.0);
}

export interface PowerEnvelope {
  scaleX: number;
  scaleY: number;
  flash: number;
  luminance: number;
}

export function computePowerEnvelope(progress: number): PowerEnvelope {
  const p = clamp01(progress);
  if (p <= 0.001) {
    return { scaleX: 0, scaleY: 0, flash: 0, luminance: 0 };
  }
  if (p >= 0.999) {
    return { scaleX: 1, scaleY: 1, flash: 0, luminance: 1 };
  }
  const horiz = clamp01(p / 0.45);
  const vert = clamp01((p - 0.38) / 0.62);
  const scaleX = Math.pow(horiz, 0.65);
  const scaleY = Math.max(0.014, Math.pow(vert, 1.4));
  const flash = Math.sin(Math.PI * clamp01((p - 0.15) / 0.55)) * 0.85;
  const luminance = clamp01(Math.pow(p, 0.55));
  return { scaleX, scaleY, flash: Math.max(0, flash), luminance };
}

export function computeContinuousKnobAngle(normalized01: number): number {
  const v = clamp01(normalized01);
  const maxArc = (Math.PI * 3) / 4; // 135 degrees
  return maxArc - v * (maxArc * 2);
}

export function computeDetentKnobAngle(index: number, totalSteps: number): number {
  if (totalSteps <= 1) return 0;
  const idx = wrapIndex(index, totalSteps);
  return computeContinuousKnobAngle(idx / (totalSteps - 1));
}

/**
 * Computes Three.js Z rotation for the Main Studio Dial:
 * - Positions 0..5 (Studios 01..06): 7:30 o'clock (+135°) clockwise to 4:30 o'clock (-135°)
 * - Position 6 (DEMO MODE): Straight down (6:00 o'clock = Math.PI radians)
 */
export function computeMainStudioKnobAngle(studioIndex: number, demoMode: boolean): number {
  if (demoMode) {
    return Math.PI;
  }
  return computeDetentKnobAngle(studioIndex, STUDIOS.length);
}

/**
 * Shortest angular interpolation helper so the main knob moves smoothly across the 6:00 DEMO wrap.
 */
export function lerpShortestAngle(current: number, target: number, alpha: number): number {
  const diff = ((((target - current) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * alpha;
}

export function computeDimmerY(normalized01: number, trackLength: number): number {
  const v = clamp01(normalized01);
  return (v - 0.5) * trackLength;
}

export interface TvFrameLayout {
  tvWidth: number;
  tvHeight: number;
  bevelOffsetX: number;
  bevelOffsetY: number;
  controlBayWidth: number;
  screenBayWidth: number;
  dimmerTrackHeight: number;
}

export function computeTvFrameLayout(
  viewportWidth: number,
  viewportHeight: number,
  baseHeight = 6.6,
): TvFrameLayout {
  const safeH = Math.max(viewportHeight, 1);
  const rawAspect = Math.max(viewportWidth, 1) / safeH;
  const clampedAspect = Math.max(1.28, Math.min(2.35, rawAspect));
  const tvHeight = baseHeight;
  const tvWidth = tvHeight * clampedAspect;
  const controlBayWidth = 2.52;
  const horizontalOverhead = 0.58;
  const screenBayWidth = Math.max(4.6, tvWidth - controlBayWidth - horizontalOverhead);

  return {
    tvWidth,
    tvHeight,
    bevelOffsetX: 0,
    bevelOffsetY: 0,
    controlBayWidth,
    screenBayWidth,
    dimmerTrackHeight: 0.76,
  };
}

export interface CrtAspectFit {
  scaleX: number;
  scaleY: number;
  displayAspect: number;
  canvasAspect: number;
}

/**
 * Computes canvas-space (scaleX, scaleY) factors that preserve exact 1:1 physical
 * proportions (so circles like the Play button never smoosh into ovals) and scale
 * the scene smaller uniformly as the CRT screen width decreases.
 */
export function computeCrtAspectFit(
  canvasWidth: number,
  canvasHeight: number,
  displayAspect: number,
): CrtAspectFit {
  const safeCanvasW = Math.max(1, canvasWidth);
  const safeCanvasH = Math.max(1, canvasHeight);
  const canvasAspect = safeCanvasW / safeCanvasH;
  const safeDisplayAspect = Number.isFinite(displayAspect)
    ? Math.max(0.35, Math.min(3.2, displayAspect))
    : canvasAspect;

  if (safeDisplayAspect <= canvasAspect) {
    // Screen width is the limiting dimension: fit full virtual width and scale Y to maintain 1:1 circles
    return {
      scaleX: 1,
      scaleY: safeDisplayAspect / canvasAspect,
      displayAspect: safeDisplayAspect,
      canvasAspect,
    };
  }

  // Ultrawide screen where height is the limiting dimension: fit full virtual height and scale X to maintain 1:1 circles
  return {
    scaleX: canvasAspect / safeDisplayAspect,
    scaleY: 1,
    displayAspect: safeDisplayAspect,
    canvasAspect,
  };
}

