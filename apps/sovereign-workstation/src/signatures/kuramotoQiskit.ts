/**
 * Pure TypeScript 4th-order Runge-Kutta (RK4) Kuramoto coupled phase-oscillator
 * physics engine paired with a 3-qubit Qiskit-style quantum register simulator.
 */

export const KURAMOTO_N = 8;

export interface KuramotoState {
  phases: number[]; // radians in [0, 2π)
  omegas: number[]; // intrinsic angular frequencies
  couplingK: number; // [0, 4]
  time: number;
  orderR: number;
  meanPsi: number;
  historyR: number[];
}

export interface QiskitGateOp {
  qubit: number;
  gate: 'H' | 'RZ' | 'RX' | 'CX';
  target?: number;
  angleRad?: number;
  label: string;
}

export interface QiskitSnapshot {
  shots: number;
  noiseGamma: number; // [0, 0.5]
  fidelity: number; // [0, 1]
  entropyBits: number; // von Neumann-like Shannon entropy over 8 computational basis states
  probabilities: number[]; // length 8 for |000> .. |111>
  counts: number[]; // length 8 summing to shots
  circuitDepth: number;
  dominantState: string;
  gates: QiskitGateOp[];
}

const BASIS_STATES = ['000', '001', '010', '011', '100', '101', '110', '111'] as const;

export function wrapAngle2Pi(theta: number): number {
  const twoPi = Math.PI * 2;
  const m = theta % twoPi;
  return m < 0 ? m + twoPi : m;
}

export function createInitialKuramotoState(seed = 1, couplingK = 1.85): KuramotoState {
  const phases: number[] = [];
  const omegas: number[] = [];
  for (let i = 0; i < KURAMOTO_N; i++) {
    const s = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
    const frac = s - Math.floor(s);
    phases.push(wrapAngle2Pi(frac * Math.PI * 2));
    // Symmetric Lorentzian/linear spread of natural frequencies centered at 0
    const centered = (i - (KURAMOTO_N - 1) / 2) / (KURAMOTO_N / 2);
    omegas.push(centered * 1.15);
  }
  const { orderR, meanPsi } = computeKuramotoOrderParameter(phases);
  return {
    phases,
    omegas,
    couplingK,
    time: 0,
    orderR,
    meanPsi,
    historyR: [orderR],
  };
}

export function computeKuramotoOrderParameter(phases: readonly number[]): {
  orderR: number;
  meanPsi: number;
} {
  const n = phases.length || 1;
  let sumCos = 0;
  let sumSin = 0;
  for (let i = 0; i < n; i++) {
    sumCos += Math.cos(phases[i]);
    sumSin += Math.sin(phases[i]);
  }
  const mx = sumCos / n;
  const my = sumSin / n;
  return {
    orderR: Math.min(1, Math.hypot(mx, my)),
    meanPsi: wrapAngle2Pi(Math.atan2(my, mx)),
  };
}

function kuramotoDerivatives(
  thetas: readonly number[],
  omegas: readonly number[],
  couplingK: number,
): number[] {
  const n = thetas.length;
  const invN = n > 0 ? 1 / n : 1;
  const dTheta = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let couplingSum = 0;
    const ti = thetas[i];
    for (let j = 0; j < n; j++) {
      couplingSum += Math.sin(thetas[j] - ti);
    }
    dTheta[i] = omegas[i] + couplingK * invN * couplingSum;
  }
  return dTheta;
}

/**
 * Advances Kuramoto oscillators by `dt` seconds using classic 4th-order Runge-Kutta (RK4).
 */
export function stepKuramotoRk4(
  state: KuramotoState,
  dt = 0.04,
  subSteps = 2,
): KuramotoState {
  const safeDt = Math.max(0.002, Math.min(0.1, dt));
  const steps = Math.max(1, Math.min(8, Math.trunc(subSteps)));
  const h = safeDt / steps;
  const n = state.phases.length;
  let y = [...state.phases];

  for (let s = 0; s < steps; s++) {
    const k1 = kuramotoDerivatives(y, state.omegas, state.couplingK);
    const y2 = y.map((v, i) => v + 0.5 * h * k1[i]);
    const k2 = kuramotoDerivatives(y2, state.omegas, state.couplingK);
    const y3 = y.map((v, i) => v + 0.5 * h * k2[i]);
    const k3 = kuramotoDerivatives(y3, state.omegas, state.couplingK);
    const y4 = y.map((v, i) => v + h * k3[i]);
    const k4 = kuramotoDerivatives(y4, state.omegas, state.couplingK);

    for (let i = 0; i < n; i++) {
      y[i] = wrapAngle2Pi(y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }
  }

  const { orderR, meanPsi } = computeKuramotoOrderParameter(y);
  const historyR = [...state.historyR.slice(-47), orderR];

  return {
    ...state,
    phases: y,
    time: state.time + safeDt,
    orderR,
    meanPsi,
    historyR,
  };
}

interface Complex {
  re: number;
  im: number;
}

function cMul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

function applySingleQubitGate(
  sv: Complex[],
  qubit: number,
  m00: Complex,
  m01: Complex,
  m10: Complex,
  m11: Complex,
): void {
  const bit = 1 << (2 - qubit); // q0 = MSB, q2 = LSB
  for (let i = 0; i < 8; i++) {
    if ((i & bit) === 0) {
      const j = i | bit;
      const a = sv[i];
      const b = sv[j];
      sv[i] = cAdd(cMul(m00, a), cMul(m01, b));
      sv[j] = cAdd(cMul(m10, a), cMul(m11, b));
    }
  }
}

function applyH(sv: Complex[], qubit: number): void {
  const s = Math.SQRT1_2;
  applySingleQubitGate(
    sv,
    qubit,
    { re: s, im: 0 },
    { re: s, im: 0 },
    { re: s, im: 0 },
    { re: -s, im: 0 },
  );
}

function applyRx(sv: Complex[], qubit: number, theta: number): void {
  const c = Math.cos(theta * 0.5);
  const s = Math.sin(theta * 0.5);
  applySingleQubitGate(
    sv,
    qubit,
    { re: c, im: 0 },
    { re: 0, im: -s },
    { re: 0, im: -s },
    { re: c, im: 0 },
  );
}

function applyRz(sv: Complex[], qubit: number, theta: number): void {
  const c = Math.cos(theta * 0.5);
  const s = Math.sin(theta * 0.5);
  applySingleQubitGate(
    sv,
    qubit,
    { re: c, im: -s },
    { re: 0, im: 0 },
    { re: 0, im: 0 },
    { re: c, im: s },
  );
}

function applyCx(sv: Complex[], control: number, target: number): void {
  const cBit = 1 << (2 - control);
  const tBit = 1 << (2 - target);
  for (let i = 0; i < 8; i++) {
    if ((i & cBit) !== 0 && (i & tBit) === 0) {
      const j = i | tBit;
      const tmp = sv[i];
      sv[i] = sv[j];
      sv[j] = tmp;
    }
  }
}

/**
 * Maps live RK4 Kuramoto phase coherence (r, ψ, θ_0..θ_7) + coupling K + noise γ
 * onto a 3-qubit Qiskit variational statevector and samples `shots` measurement outcomes.
 */
export function runQiskitFromKuramoto(
  kuramoto: KuramotoState,
  noiseGamma = 0.08,
  shots = 1024,
  shotSeed = 1,
): QiskitSnapshot {
  const sv: Complex[] = Array.from({ length: 8 }, (_, i) => ({
    re: i === 0 ? 1 : 0,
    im: 0,
  }));

  const theta0 = kuramoto.phases[0] ?? 0;
  const theta1 = kuramoto.phases[Math.min(3, kuramoto.phases.length - 1)] ?? 0;
  const thetaSync = kuramoto.orderR * Math.PI;
  const rotK = Math.min(Math.PI, (kuramoto.couplingK / 4) * Math.PI);

  const gates: QiskitGateOp[] = [
    { qubit: 0, gate: 'H', label: 'H' },
    { qubit: 1, gate: 'RX', angleRad: thetaSync, label: `Rx(${thetaSync.toFixed(2)})` },
    { qubit: 2, gate: 'RX', angleRad: rotK, label: `Rx(${rotK.toFixed(2)})` },
    { qubit: 0, gate: 'RZ', angleRad: kuramoto.meanPsi, label: `Rz(${kuramoto.meanPsi.toFixed(2)})` },
    { qubit: 0, gate: 'CX', target: 1, label: 'CX(0→1)' },
    { qubit: 1, gate: 'RZ', angleRad: theta0 - theta1, label: `Rz(Δθ)` },
    { qubit: 1, gate: 'CX', target: 2, label: 'CX(1→2)' },
    { qubit: 2, gate: 'RZ', angleRad: thetaSync, label: `Rz(rπ)` },
  ];

  applyH(sv, 0);
  applyRx(sv, 1, thetaSync);
  applyRx(sv, 2, rotK);
  applyRz(sv, 0, kuramoto.meanPsi);
  applyCx(sv, 0, 1);
  applyRz(sv, 1, theta0 - theta1);
  applyCx(sv, 1, 2);
  applyRz(sv, 2, thetaSync);

  const gamma = Math.max(0, Math.min(0.6, noiseGamma));
  const rawProbs = sv.map((amp) => amp.re * amp.re + amp.im * amp.im);
  const rawSum = rawProbs.reduce((a, b) => a + b, 0) || 1;
  // Depolarizing channel ρ' = (1 - γ)ρ + γ(I/8)
  const probabilities = rawProbs.map((p) => (1 - gamma) * (p / rawSum) + gamma / 8);

  // Deterministic multinomial-like rounding + slight PRNG jitter so shots sum exactly to `shots`
  const counts = new Array<number>(8).fill(0);
  let remaining = shots;
  for (let i = 0; i < shots; i++) {
    const uSeed = Math.sin((i + 1) * 19.31 + shotSeed * 101.7) * 43758.5453;
    const u = uSeed - Math.floor(uSeed);
    let cdf = 0;
    let chosen = 7;
    for (let k = 0; k < 8; k++) {
      cdf += probabilities[k];
      if (u <= cdf) {
        chosen = k;
        break;
      }
    }
    counts[chosen]++;
    remaining--;
  }
  if (remaining !== 0) {
    counts[0] += remaining;
  }

  let entropyBits = 0;
  let maxIdx = 0;
  for (let i = 0; i < 8; i++) {
    const p = probabilities[i];
    if (p > 1e-9) {
      entropyBits -= p * Math.log2(p);
    }
    if (counts[i] > counts[maxIdx]) {
      maxIdx = i;
    }
  }

  const fidelity = Math.max(
    0,
    Math.min(1, (1 - gamma * 0.85) * (0.62 + 0.38 * kuramoto.orderR)),
  );

  return {
    shots,
    noiseGamma: gamma,
    fidelity,
    entropyBits,
    probabilities,
    counts,
    circuitDepth: 5,
    dominantState: `|${BASIS_STATES[maxIdx]}⟩`,
    gates,
  };
}

export function getBasisLabel(index: number): string {
  return `|${BASIS_STATES[index] ?? '000'}⟩`;
}
