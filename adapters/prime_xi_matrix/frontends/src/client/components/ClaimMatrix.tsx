import React, { useState } from 'react';
import type { ClaimTableData, ClaimStatus } from '../types/claim.js';

interface ClaimMatrixProps {
  data: ClaimTableData;
  onSelectClaim?: (claimId: string) => void;
}

export const ClaimMatrix: React.FC<ClaimMatrixProps> = ({ data, onSelectClaim }) => {
  const [filter, setFilter] = useState<'All' | ClaimStatus>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('All');

  const filteredWorkstreams = data.workstreams.map(ws => {
    if (selectedSection !== 'All' && ws.adrId !== selectedSection) {
      return { ...ws, claims: [] };
    }

    const matchingClaims = ws.claims.filter(claim => {
      const matchesFilter = filter === 'All' || claim.status === filter;
      const term = searchTerm.toLowerCase();
      const matchesSearch = !term ||
        claim.id.toLowerCase().includes(term) ||
        claim.subsystem.toLowerCase().includes(term) ||
        claim.claim.toLowerCase().includes(term) ||
        (claim.leanCore?.path && claim.leanCore.path.toLowerCase().includes(term)) ||
        (claim.runtimeCrate?.path && claim.runtimeCrate.path.toLowerCase().includes(term));
      return matchesFilter && matchesSearch;
    });

    return { ...ws, claims: matchingClaims };
  }).filter(ws => ws.claims.length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Toolchain & Gates Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
        <div style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          padding: '1rem'
        }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--accent-primary)' }}>
            🔒 Toolchain Lock Invariants
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
            {data.toolchain.map((t, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1a2234', paddingBottom: '0.25rem' }}>
                <span style={{ fontWeight: '500' }}>{t.component}</span>
                <span style={{ color: 'var(--text-muted)' }}><code>{t.pinnedValue}</code></span>
              </div>
            ))}
          </div>
        </div>

        <div style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          padding: '1rem'
        }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--accent-green)' }}>
            🛡️ Program Gates Status
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
            {data.programGates.slice(0, 4).map((g, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1a2234', paddingBottom: '0.25rem' }}>
                <span style={{ fontWeight: '500' }}>{g.gate}</span>
                <span style={{ color: g.passed ? 'var(--accent-green)' : 'var(--accent-red)', fontWeight: '600' }}>
                  {g.passed ? '✅ PASSED' : '❌ FAILED'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '0.75rem 1rem'
      }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {(['All', 'Complete', 'InProgress', 'Partial', 'Broken'] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              style={{
                background: filter === status ? '#2563eb' : '#1e293b',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.4rem 0.8rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {status === 'All' ? `All (${data.totalClaims})` : `${status} (${
                status === 'Complete' ? data.completeCount :
                status === 'InProgress' ? data.inProgressCount :
                status === 'Partial' ? data.partialCount : data.brokenCount
              })`}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flex: '1', maxWidth: '400px' }}>
          <input
            type="text"
            placeholder="Search claims, subsystems, paths..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              background: '#090d16',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              padding: '0.45rem 0.75rem',
              color: '#fff',
              fontSize: '0.85rem',
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* Claims by Workstream */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {filteredWorkstreams.map(ws => (
          <div
            key={ws.adrId}
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              overflow: 'hidden'
            }}
          >
            <div style={{
              background: '#131b2e',
              borderBottom: '1px solid var(--border)',
              padding: '0.75rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: '600', color: '#f8fafc' }}>
                  {ws.title}
                </h3>
                {ws.sha256 && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    SHA-256: <code>{ws.sha256.substring(0, 16)}...</code>
                  </span>
                )}
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {ws.claims.length} claims
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#0c1322', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.6rem 0.8rem', width: '60px' }}>ID</th>
                    <th style={{ padding: '0.6rem 0.8rem', width: '180px' }}>Subsystem</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>Claim Specification</th>
                    <th style={{ padding: '0.6rem 0.8rem', width: '100px' }}>Status</th>
                    <th style={{ padding: '0.6rem 0.8rem', width: '220px' }}>On-Tree Verification</th>
                  </tr>
                </thead>
                <tbody>
                  {ws.claims.map((claim, idx) => (
                    <tr
                      key={claim.id}
                      style={{
                        borderBottom: '1px solid #1a2234',
                        background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                        transition: 'background 0.1s ease'
                      }}
                    >
                      <td style={{ padding: '0.6rem 0.8rem', fontWeight: '700', color: 'var(--accent-primary)' }}>
                        <code>{claim.id}</code>
                      </td>
                      <td style={{ padding: '0.6rem 0.8rem', fontWeight: '600' }}>
                        {claim.subsystem}
                      </td>
                      <td style={{ padding: '0.6rem 0.8rem', color: '#cbd5e1', lineHeight: '1.4' }}>
                        <div>{claim.claim}</div>
                        {claim.leanCore?.path && (
                          <div style={{ fontSize: '0.75rem', color: '#93c5fd', marginTop: '0.25rem' }}>
                            Lean: <code>{claim.leanCore.path}</code>
                          </div>
                        )}
                        {claim.runtimeCrate?.path && (
                          <div style={{ fontSize: '0.75rem', color: '#fca5a5', marginTop: '0.15rem' }}>
                            Rust: <code>{claim.runtimeCrate.path}</code>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem 0.8rem' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          background: claim.status === 'Complete' ? '#064e3b' :
                                     claim.status === 'InProgress' ? '#451a03' :
                                     claim.status === 'Partial' ? '#78350f' : '#7f1d1d',
                          color: claim.status === 'Complete' ? '#34d399' :
                                 claim.status === 'InProgress' ? '#fbbf24' :
                                 claim.status === 'Partial' ? '#fcd34d' : '#f87171'
                        }}>
                          {claim.status === 'Complete' ? '✅ Complete' :
                           claim.status === 'InProgress' ? '⏳ In Progress' :
                           claim.status === 'Partial' ? '⚠️ Partial' : '❌ Broken'}
                        </span>
                      </td>
                      <td style={{ padding: '0.6rem 0.8rem', fontSize: '0.8rem' }}>
                        <div style={{ color: 'var(--text-muted)' }}>{claim.verification}</div>
                        {claim.receipt?.name && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--accent-purple)', marginTop: '0.2rem' }}>
                            Receipt: <code>{claim.receipt.name}</code>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
