import React, { useState } from 'react';
import type { AxiomLedgerData } from '../types/axiom.js';

interface AxiomLedgerViewProps {
  data: AxiomLedgerData;
}

export const AxiomLedgerView: React.FC<AxiomLedgerViewProps> = ({ data }) => {
  const [tab, setTab] = useState<'open' | 'retired' | 'enforcement'>('open');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '1.25rem'
      }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#f8fafc', marginBottom: '0.5rem' }}>
          ⚖️ PIRTM Axiom Ledger & Proof Debts
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Canonical register of proof debts (<code>AX-*</code>) and enforcement gaps (<code>ENF-*</code>) pursuant to ADR-015 On-Tree Ground Truth. Zero unacknowledged <code>sorry</code> admitted.
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button
            onClick={() => setTab('open')}
            style={{
              background: tab === 'open' ? '#e11d48' : '#1e293b',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '0.45rem 0.9rem',
              fontSize: '0.85rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            🚨 Open Proof Debts ({data.openDebts.length})
          </button>
          <button
            onClick={() => setTab('retired')}
            style={{
              background: tab === 'retired' ? '#059669' : '#1e293b',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '0.45rem 0.9rem',
              fontSize: '0.85rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            ✅ Retired & Closed Debts ({data.retiredDebts.length})
          </button>
          <button
            onClick={() => setTab('enforcement')}
            style={{
              background: tab === 'enforcement' ? '#2563eb' : '#1e293b',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '0.45rem 0.9rem',
              fontSize: '0.85rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            🛡️ Enforcement Gaps ({data.enforcementGaps.length})
          </button>
        </div>
      </div>

      {tab === 'open' && (
        <div style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          overflow: 'hidden'
        }}>
          <div style={{ padding: '0.75rem 1rem', background: '#170c13', borderBottom: '1px solid #4c0519' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '600', color: '#f43f5e' }}>
              Acknowledged Open Proof Debts (Out of L0 Core Path)
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: '#0c1322', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.6rem 0.8rem', width: '90px' }}>ID</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '220px' }}>Declaration</th>
                  <th style={{ padding: '0.6rem 0.8rem' }}>Obligation</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '250px' }}>Blocker</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '80px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.openDebts.map((debt, idx) => (
                  <tr key={debt.id} style={{ borderBottom: '1px solid #1a2234', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                    <td style={{ padding: '0.6rem 0.8rem', fontWeight: '700', color: '#f43f5e' }}>
                      <code>{debt.id}</code>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <div style={{ fontWeight: '600' }}>{debt.declaration}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}><code>{debt.location}</code></div>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', color: '#cbd5e1' }}>
                      <code>{debt.obligation}</code>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {debt.blocker}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <span style={{
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        background: '#4c0519',
                        color: '#f43f5e'
                      }}>
                        OPEN
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'retired' && (
        <div style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          overflow: 'hidden'
        }}>
          <div style={{ padding: '0.75rem 1rem', background: '#0a1d17', borderBottom: '1px solid #064e3b' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '600', color: '#34d399' }}>
              Retired & Discharged Proof Debts
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: '#0c1322', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.6rem 0.8rem', width: '100px' }}>ID</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '220px' }}>Declaration</th>
                  <th style={{ padding: '0.6rem 0.8rem' }}>Resolution</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '220px' }}>Evidence</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '90px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.retiredDebts.map((debt, idx) => (
                  <tr key={debt.id} style={{ borderBottom: '1px solid #1a2234', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                    <td style={{ padding: '0.6rem 0.8rem', fontWeight: '700', color: '#34d399' }}>
                      <code>{debt.id}</code>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', fontWeight: '600' }}>
                      {debt.declaration}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', color: '#cbd5e1', fontSize: '0.8rem', lineHeight: '1.4' }}>
                      {debt.resolution}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      <code>{debt.evidence}</code>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <span style={{
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        background: '#064e3b',
                        color: '#34d399'
                      }}>
                        {debt.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'enforcement' && (
        <div style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          overflow: 'hidden'
        }}>
          <div style={{ padding: '0.75rem 1rem', background: '#0e172a', borderBottom: '1px solid #1e293b' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '600', color: '#38bdf8' }}>
              Enforcement Gaps & Automated Governance Controls
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: '#0c1322', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.6rem 0.8rem', width: '100px' }}>ID</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '280px' }}>Gap Description</th>
                  <th style={{ padding: '0.6rem 0.8rem' }}>Required Governance Control</th>
                  <th style={{ padding: '0.6rem 0.8rem', width: '90px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.enforcementGaps.map((gap, idx) => (
                  <tr key={gap.id} style={{ borderBottom: '1px solid #1a2234', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                    <td style={{ padding: '0.6rem 0.8rem', fontWeight: '700', color: '#38bdf8' }}>
                      <code>{gap.id}</code>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', fontSize: '0.85rem' }}>
                      {gap.gap}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', color: '#cbd5e1', fontSize: '0.8rem' }}>
                      {gap.requiredControl}
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <span style={{
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        background: '#064e3b',
                        color: '#34d399'
                      }}>
                        {gap.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
