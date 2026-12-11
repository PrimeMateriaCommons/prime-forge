import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KURAMOTO_N,
  computeKuramotoOrderParameter,
  createInitialKuramotoState,
  runQiskitFromKuramoto,
  stepKuramotoRk4,
} from './kuramotoQiskit';

test('RK4 Kuramoto integrator tracks oscillator count, finite order parameter, and synchronization with strong coupling', () => {
  let weak = createInitialKuramotoState(1, 0.2);
  let strong = createInitialKuramotoState(1, 4.2);

  assert.equal(weak.phases.length, KURAMOTO_N);
  const initialOrder = computeKuramotoOrderParameter(strong.phases);
  assert.ok(initialOrder.orderR >= 0 && initialOrder.orderR <= 1);

  for (let i = 0; i < 240; i++) {
    weak = stepKuramotoRk4(weak, 0.03);
    strong = stepKuramotoRk4(strong, 0.03);
  }

  assert.ok(
    strong.orderR > 0.8,
    `expected strong coupling orderR > 0.8 after 240 RK4 steps, got ${strong.orderR}`,
  );
  assert.ok(
    strong.orderR > weak.orderR + 0.15,
    `expected strong coupling (${strong.orderR}) to synchronize well above weak coupling (${weak.orderR})`,
  );
  assert.ok(strong.historyR.length > 0 && strong.historyR.length <= 48);
});

test('3-qubit Qiskit simulator maps Kuramoto phases to normalized statevector and 1024-shot distribution', () => {
  let sim = createInitialKuramotoState(1, 2.4);
  for (let i = 0; i < 40; i++) {
    sim = stepKuramotoRk4(sim, 0.03);
  }

  const qiskit = runQiskitFromKuramoto(sim, 0.15, 1024, 1);
  assert.equal(qiskit.gates.length, 8);
  assert.equal(qiskit.probabilities.length, 8);
  assert.equal(qiskit.counts.length, 8);

  const probSum = qiskit.probabilities.reduce((acc, p) => acc + p, 0);
  const shotSum = qiskit.counts.reduce((acc, c) => acc + c, 0);

  assert.ok(Math.abs(probSum - 1) < 1e-6, `expected probability sum = 1, got ${probSum}`);
  assert.equal(shotSum, qiskit.shots);
  assert.equal(qiskit.shots, 1024);
  assert.ok(qiskit.entropyBits >= 0 && qiskit.entropyBits <= 3.01);
  assert.ok(qiskit.fidelity >= 0 && qiskit.fidelity <= 1);
});
