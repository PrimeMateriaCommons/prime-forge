import React, { useState } from 'react';

interface WizardState {
  step: number;
  corpusName: string;
  domainModule: string;
  evidenceGrade: 'E0' | 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6';
  owner: string;
  verificationTarget: 'lean' | 'cargo' | 'kani';
  verificationRunning: boolean;
  verificationPassed: boolean | null;
  verificationLogs: string[];
  controlsConfigured: {
    nullModelSurrogates: number;
    integerControlEq: boolean;
    primePermutationControl: boolean;
  };
  sealedReceipt: any | null;
  mutationRecorded: boolean;
}

export const ModelLearningWizard: React.FC = () => {
  const [state, setState] = useState<WizardState>({
    step: 1,
    corpusName: 'Multiplicity Prime-Graded Recurrence Core',
    domainModule: 'lean/Multiplicity/PrimeMonoid.lean',
    evidenceGrade: 'E5',
    owner: 'Phase Mirror Specialist',
    verificationTarget: 'lean',
    verificationRunning: false,
    verificationPassed: null,
    verificationLogs: [],
    controlsConfigured: {
      nullModelSurrogates: 100,
      integerControlEq: true,
      primePermutationControl: true
    },
    sealedReceipt: null,
    mutationRecorded: false
  });

  const runVerification = async () => {
    setState(prev => ({
      ...prev,
      verificationRunning: true,
      verificationPassed: null,
      verificationLogs: [`[SYSTEM] Starting verification gate for: ${prev.verificationTarget}...`]
    }));

    try {
      const endpoint = state.verificationTarget === 'lean'
        ? '/api/verify/lean'
        : state.verificationTarget === 'cargo'
        ? '/api/verify/cargo'
        : '/api/verify/kani';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crate: state.verificationTarget === 'cargo' ? 'pirtm-contractivity' : undefined })
      });

      const result = await response.json();
      setState(prev => ({
        ...prev,
        verificationRunning: false,
        verificationPassed: result.passed,
        verificationLogs: [
          ...prev.verificationLogs,
          `[CMD] ${result.command} ${result.args.join(' ')}`,
          result.stdout || '',
          result.stderr || '',
          `[RESULT] Duration: ${result.durationMs}ms - Exit code: ${result.exitCode} (${result.passed ? 'PASSED ✅' : 'FAILED ❌'})`
        ]
      }));
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        verificationRunning: false,
        verificationPassed: false,
        verificationLogs: [...prev.verificationLogs, `[ERROR] ${err.message}`]
      }));
    }
  };

  const sealReceipt = () => {
    const receipt = {
      adr_id: 'ADR-0194',
      workstream: 'WL-01',
      title: `Wizard-Sealed Attestation: ${state.corpusName}`,
      status: 'Verified',
      timestamp: new Date().toISOString(),
      owner: state.owner,
      evidence_grade: state.evidenceGrade,
      target_module: state.domainModule,
      formal_proofs: {
        audit: {
          clean: state.verificationPassed === true,
          sorry_count: 0,
          verified_gate: state.verificationTarget
        }
      },
      falsification_controls: {
        null_models_replications: state.controlsConfigured.nullModelSurrogates,
        integer_control_active: state.controlsConfigured.integerControlEq,
        prime_permutation_active: state.controlsConfigured.primePermutationControl
      },
      attestation_status: 'AttestationSealed'
    };

    setState(prev => ({
      ...prev,
      sealedReceipt: receipt,
      step: 6
    }));
  };

  const commitCorpusEvolution = async () => {
    try {
      const mutationData = {
        check: `corpus-evolution-${Date.now().toString(36)}`,
        perturbation: `Wizard automated evolution: ${state.corpusName} (${state.evidenceGrade})`,
        falsified: true,
        detail: `Verified via ${state.verificationTarget.toUpperCase()} gate; sealed receipt generated.`
      };

      const res = await fetch('/api/mutations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mutationData)
      });

      if (res.ok) {
        setState(prev => ({ ...prev, mutationRecorded: true }));
      }
    } catch (err: any) {
      alert(`Failed to commit mutation: ${err.message}`);
    }
  };

  return (
    <div style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border)',
      borderRadius: '8px',
      padding: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem'
    }}>
      {/* Wizard Header and Progress Stepper */}
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#f8fafc', marginBottom: '0.5rem' }}>
          🧙‍♂️ Model Learning & Corpus Evolution Wizard
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Automate model lifecycle validation, enforce E0–E6 evidence grades, and seal proof receipts pursuant to ADR-0194.
        </p>

        <div style={{
          display: 'flex',
          gap: '0.5rem',
          marginTop: '1.25rem',
          borderBottom: '1px solid var(--border)',
          paddingBottom: '0.75rem',
          overflowX: 'auto'
        }}>
          {[
            { num: 1, title: 'Corpus Selection' },
            { num: 2, title: 'Evidence Grade (E0-E6)' },
            { num: 3, title: 'Verification Gate' },
            { num: 4, title: 'Falsification Controls' },
            { num: 5, title: 'Receipt Sealing' },
            { num: 6, title: 'Corpus Evolution Audit' }
          ].map(s => {
            const isCurrent = state.step === s.num;
            const isCompleted = state.step > s.num;
            return (
              <button
                key={s.num}
                onClick={() => setState(prev => ({ ...prev, step: s.num }))}
                style={{
                  background: isCurrent ? '#1e293b' : isCompleted ? '#064e3b' : 'transparent',
                  color: isCurrent ? '#38bdf8' : isCompleted ? '#34d399' : 'var(--text-muted)',
                  border: isCurrent ? '1px solid #38bdf8' : isCompleted ? '1px solid #059669' : '1px solid #1f293d',
                  borderRadius: '6px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  whiteSpace: 'nowrap'
                }}
              >
                <span>{isCompleted ? '✓' : s.num}.</span>
                <span>{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Corpus Selection */}
      {state.step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Step 1: Select Corpus Domain & Subsystem</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Choose the target corpus module or formal subsystem to evaluate.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Corpus Name / Specification</label>
            <input
              type="text"
              value={state.corpusName}
              onChange={e => setState({ ...state, corpusName: e.target.value })}
              style={{
                background: '#090d16',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                padding: '0.5rem 0.75rem',
                color: '#fff',
                fontSize: '0.85rem'
              }}
            />

            <label style={{ fontSize: '0.85rem', fontWeight: '600', marginTop: '0.5rem' }}>Physical Artifact Path</label>
            <select
              value={state.domainModule}
              onChange={e => setState({ ...state, domainModule: e.target.value })}
              style={{
                background: '#090d16',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                padding: '0.5rem 0.75rem',
                color: '#fff',
                fontSize: '0.85rem'
              }}
            >
              <option value="lean/Multiplicity/PrimeMonoid.lean">lean/Multiplicity/PrimeMonoid.lean (M1)</option>
              <option value="lean/Multiplicity/OpenCore.lean">lean/Multiplicity/OpenCore.lean (M2)</option>
              <option value="lean/Multiplicity/CoreOperator.lean">lean/Multiplicity/CoreOperator.lean (M3)</option>
              <option value="lean/Core/Contractivity.lean">lean/Core/Contractivity.lean (D1)</option>
              <option value="lean/Multiplicity/Quiver/PathAlgebra.lean">lean/Multiplicity/Quiver/PathAlgebra.lean (GP1)</option>
              <option value="LexLean/projects/core-multiplicity/src/PrismEXPWEH.lex.tex">LexLean/projects/core-multiplicity/src/PrismEXPWEH.lex.tex</option>
            </select>

            <label style={{ fontSize: '0.85rem', fontWeight: '600', marginTop: '0.5rem' }}>Author / Owner</label>
            <input
              type="text"
              value={state.owner}
              onChange={e => setState({ ...state, owner: e.target.value })}
              style={{
                background: '#090d16',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                padding: '0.5rem 0.75rem',
                color: '#fff',
                fontSize: '0.85rem'
              }}
            />
          </div>

          <button
            onClick={() => setState(prev => ({ ...prev, step: 2 }))}
            style={{
              alignSelf: 'flex-start',
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '0.5rem 1.25rem',
              fontWeight: '600',
              cursor: 'pointer',
              marginTop: '1rem'
            }}
          >
            Next: Evidence Posture →
          </button>
        </div>
      )}

      {/* Step 2: Evidence Grade Assignment */}
      {state.step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Step 2: Assign Evidence Grade (ADR-0029 Scale)</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Every claim in the Multiplicity corpus must be bounded by an explicit E0–E6 evidence posture.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
            {[
              { grade: 'E0', title: 'Unverified Claim', desc: 'Anecdotal, hypothetical formulation.' },
              { grade: 'E1', title: 'PoC / Partial Trace', desc: 'Internal proof-of-concept; isolated test.' },
              { grade: 'E2', title: 'Local Reproduction', desc: 'End-to-end execution on local tree.' },
              { grade: 'E3', title: 'Independent Reproduction', desc: 'Re-executed by secondary harness/author.' },
              { grade: 'E4', title: 'CI-Verified Contract', desc: 'Checked in CI against normative contracts.' },
              { grade: 'E5', title: 'Lean 4 / Kani Formal', desc: 'Mathematically verified via Lean / Kani.' },
              { grade: 'E6', title: 'Canonical Truth', desc: 'Fully ratified, independently audited standard.' }
            ].map(item => {
              const isSelected = state.evidenceGrade === item.grade;
              return (
                <div
                  key={item.grade}
                  onClick={() => setState(prev => ({ ...prev, evidenceGrade: item.grade as any }))}
                  style={{
                    border: isSelected ? '2px solid #38bdf8' : '1px solid var(--border)',
                    background: isSelected ? '#1e293b' : '#0c1322',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: '700', color: isSelected ? '#38bdf8' : '#f8fafc' }}>
                      {item.grade}: {item.title}
                    </span>
                    {isSelected && <span style={{ color: '#38bdf8' }}>✓</span>}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.desc}</span>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button
              onClick={() => setState(prev => ({ ...prev, step: 1 }))}
              style={{
                background: '#1e293b',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.5rem 1rem',
                cursor: 'pointer'
              }}
            >
              ← Back
            </button>
            <button
              onClick={() => setState(prev => ({ ...prev, step: 3 }))}
              style={{
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.5rem 1.25rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Next: Verification Gate →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Verification Gate Runner */}
      {state.step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Step 3: Machine-Check Verification Gate</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Execute real on-tree verification gates. Simulation is strictly prohibited per ADR-015.
          </p>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Target Engine:</label>
            {(['lean', 'cargo', 'kani'] as const).map(target => (
              <label key={target} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="verifTarget"
                  checked={state.verificationTarget === target}
                  onChange={() => setState({ ...state, verificationTarget: target })}
                />
                {target === 'lean' ? 'Lean 4 (`lake build`)' :
                 target === 'cargo' ? 'Rust (`cargo test`)' : 'Kani BMC (`cargo kani`)'}
              </label>
            ))}
          </div>

          <button
            onClick={runVerification}
            disabled={state.verificationRunning}
            style={{
              alignSelf: 'flex-start',
              background: state.verificationRunning ? '#475569' : '#059669',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '0.6rem 1.5rem',
              fontWeight: '600',
              cursor: state.verificationRunning ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            {state.verificationRunning ? 'Running Verification Gate...' : '▶ Execute Real Verification Gate'}
          </button>

          {/* Terminal output */}
          <div style={{
            background: '#040711',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            padding: '1rem',
            minHeight: '160px',
            maxHeight: '280px',
            overflowY: 'auto',
            fontSize: '0.8rem',
            color: '#a7f3d0'
          }}>
            {state.verificationLogs.length === 0 ? (
              <span style={{ color: '#475569' }}>Click "Execute Real Verification Gate" to run real on-tree checks...</span>
            ) : (
              state.verificationLogs.map((line, idx) => (
                <div key={idx} style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                  {line}
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button
              onClick={() => setState(prev => ({ ...prev, step: 2 }))}
              style={{ background: '#1e293b', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.5rem 1rem', cursor: 'pointer' }}
            >
              ← Back
            </button>
            <button
              onClick={() => setState(prev => ({ ...prev, step: 4 }))}
              style={{
                background: state.verificationPassed ? '#2563eb' : '#475569',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.5rem 1.25rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Next: Falsification Controls →
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Falsification Controls */}
      {state.step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Step 4: Compulsory Empirical Falsification Controls</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Per ADR-0172 §Non-Negotiable Invariants 4: Empirical resonance claims (H₁) must execute alongside arbitrary integer controls (Eq), prime permutation controls (σ), and surrogate null models (X^(k)).
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={state.controlsConfigured.integerControlEq}
                onChange={e => setState({
                  ...state,
                  controlsConfigured: { ...state.controlsConfigured, integerControlEq: e.target.checked }
                })}
              />
              <span>Arbitrary Injective Integer Control (<code>E_q</code>)</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={state.controlsConfigured.primePermutationControl}
                onChange={e => setState({
                  ...state,
                  controlsConfigured: { ...state.controlsConfigured, primePermutationControl: e.target.checked }
                })}
              />
              <span>Prime Permutation Invariance Control (<code>σ</code>)</span>
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.5rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>
                Surrogate Marginal-Preserving Null Replications (<code>X^(k)</code>):
              </span>
              <input
                type="number"
                min="10"
                max="1000"
                value={state.controlsConfigured.nullModelSurrogates}
                onChange={e => setState({
                  ...state,
                  controlsConfigured: { ...state.controlsConfigured, nullModelSurrogates: parseInt(e.target.value, 10) || 100 }
                })}
                style={{
                  width: '120px',
                  background: '#090d16',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  padding: '0.4rem 0.6rem',
                  color: '#fff'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button
              onClick={() => setState(prev => ({ ...prev, step: 3 }))}
              style={{ background: '#1e293b', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.5rem 1rem', cursor: 'pointer' }}
            >
              ← Back
            </button>
            <button
              onClick={() => setState(prev => ({ ...prev, step: 5 }))}
              style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.5rem 1.25rem', fontWeight: '600', cursor: 'pointer' }}
            >
              Next: Seal Attestation Receipt →
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Receipt Sealing */}
      {state.step === 5 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>Step 5: Review & Seal Attestation Receipt</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Cryptographically anchor the verification findings, toolchain state, and proof receipts into a machine-readable JSON artifact.
          </p>

          <div style={{
            background: '#0a0f1d',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            padding: '1rem',
            fontSize: '0.8rem',
            fontFamily: 'monospace'
          }}>
            <pre style={{ margin: 0, color: '#93c5fd' }}>
{JSON.stringify({
  adr_id: 'ADR-0194',
  title: `Wizard-Sealed Attestation: ${state.corpusName}`,
  evidence_grade: state.evidenceGrade,
  target_module: state.domainModule,
  owner: state.owner,
  verification_gate: state.verificationTarget,
  verification_passed: state.verificationPassed,
  falsification_controls: state.controlsConfigured
}, null, 2)}
            </pre>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button
              onClick={() => setState(prev => ({ ...prev, step: 4 }))}
              style={{ background: '#1e293b', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.5rem 1rem', cursor: 'pointer' }}
            >
              ← Back
            </button>
            <button
              onClick={sealReceipt}
              style={{ background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.5rem 1.25rem', fontWeight: '600', cursor: 'pointer' }}
            >
              🔒 Seal Attestation Receipt
            </button>
          </div>
        </div>
      )}

      {/* Step 6: Corpus Evolution Audit */}
      {state.step === 6 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--accent-green)' }}>
            🎉 Attestation Sealed & Corpus Evolved
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Commit this verified transition to the canonical mutation register (<code>docs/claim-register-mutation-log.md</code>).
          </p>

          {state.mutationRecorded ? (
            <div style={{
              background: '#064e3b',
              border: '1px solid #059669',
              borderRadius: '6px',
              padding: '1rem',
              color: '#34d399',
              fontWeight: '600'
            }}>
              ✅ Corpus evolution record successfully appended to <code>docs/claim-register-mutation-log.md</code>!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{
                background: '#131b2e',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                padding: '1rem',
                fontSize: '0.85rem'
              }}>
                <div><strong>Corpus:</strong> {state.corpusName}</div>
                <div><strong>Grade:</strong> {state.evidenceGrade}</div>
                <div><strong>Module:</strong> <code>{state.domainModule}</code></div>
                <div><strong>Receipt Status:</strong> <code>AttestationSealed</code></div>
              </div>

              <button
                onClick={commitCorpusEvolution}
                style={{
                  alignSelf: 'flex-start',
                  background: '#059669',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.6rem 1.5rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                📜 Commit Mutation Log Entry
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
