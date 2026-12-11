import React, { useState, useEffect } from 'react';
import type { WorkstreamReceipt } from '../types/receipt.js';

export const ReceiptVerifierView: React.FC = () => {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [filter, setFilter] = useState<'all' | 'verified' | 'mismatch'>('all');

  const fetchReceipts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/receipts');
      const data = await res.json();
      setReceipts(data);
      if (data.length > 0 && !selectedReceipt) {
        setSelectedReceipt(data[0]);
      }
    } catch (err) {
      console.error('Failed to load receipts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceipts();
  }, []);

  const filteredReceipts = receipts.filter(r => {
    if (filter === 'verified') return r.allArtifactsMatch;
    if (filter === 'mismatch') return !r.allArtifactsMatch;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '1.25rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#f8fafc', marginBottom: '0.25rem' }}>
            🔒 Cryptographic Receipt & On-Tree Ground Truth Verifier
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Every attestation receipt in <code>artifacts/receipts/</code> is evaluated by re-hashing physical files on disk via native SHA-256.
          </p>
        </div>

        <button
          onClick={fetchReceipts}
          disabled={loading}
          style={{
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            padding: '0.5rem 1rem',
            fontSize: '0.85rem',
            fontWeight: '600',
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          {loading ? 'Re-hashing artifacts...' : '🔄 Re-Verify All Receipts'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1fr) 2fr', gap: '1.5rem' }}>
        {/* Left column: Receipts list */}
        <div style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '650px'
        }}>
          <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setFilter('all')}
              style={{
                flex: 1,
                background: filter === 'all' ? '#1e293b' : 'transparent',
                color: filter === 'all' ? '#38bdf8' : 'var(--text-muted)',
                border: '1px solid var(--border)',
                borderRadius: '4px',
                padding: '0.3rem',
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              All ({receipts.length})
            </button>
            <button
              onClick={() => setFilter('verified')}
              style={{
                flex: 1,
                background: filter === 'verified' ? '#064e3b' : 'transparent',
                color: filter === 'verified' ? '#34d399' : 'var(--text-muted)',
                border: '1px solid var(--border)',
                borderRadius: '4px',
                padding: '0.3rem',
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              Exact ({receipts.filter(r => r.allArtifactsMatch).length})
            </button>
          </div>

          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            {filteredReceipts.map(r => {
              const isSelected = selectedReceipt?.receiptFile === r.receiptFile;
              return (
                <div
                  key={r.receiptFile}
                  onClick={() => setSelectedReceipt(r)}
                  style={{
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid #1a2234',
                    background: isSelected ? '#1e293b' : 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.2rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '600', color: isSelected ? '#38bdf8' : '#f1f5f9' }}>
                      {r.receipt.workstream || r.receiptFile.replace('.json', '')}
                    </span>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: '700',
                      padding: '0.1rem 0.35rem',
                      borderRadius: '3px',
                      background: r.allArtifactsMatch ? '#064e3b' : '#451a03',
                      color: r.allArtifactsMatch ? '#34d399' : '#fbbf24'
                    }}>
                      {r.allArtifactsMatch ? '100% MATCH' : `${r.checks.filter((c: any) => c.matches).length}/${r.checks.length}`}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {r.receipt.title || r.receiptFile}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right column: Selected Receipt Details */}
        {selectedReceipt ? (
          <div style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            overflowY: 'auto',
            maxHeight: '650px'
          }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f8fafc' }}>
                  {selectedReceipt.receipt.title || selectedReceipt.receiptFile}
                </h3>
                <span style={{
                  padding: '0.25rem 0.6rem',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  background: selectedReceipt.allArtifactsMatch ? '#064e3b' : '#451a03',
                  color: selectedReceipt.allArtifactsMatch ? '#34d399' : '#fbbf24'
                }}>
                  {selectedReceipt.allArtifactsMatch ? '✅ ALL ARTIFACTS VERIFIED' : '⚠️ ADVANCED ACROSS RELEASES'}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Receipt SHA-256: <code>{selectedReceipt.receiptSha256}</code>
              </div>
            </div>

            {/* Artifacts Check Table */}
            <div>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--accent-primary)' }}>
                Physical On-Tree Artifact Verification ({selectedReceipt.checks.length} items)
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {selectedReceipt.checks.map((chk: any, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      background: '#090d16',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      padding: '0.6rem 0.8rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      fontSize: '0.8rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: '600', color: '#f1f5f9' }}>{chk.artifact}</span>
                      <span style={{
                        fontWeight: '700',
                        fontSize: '0.75rem',
                        color: chk.matches ? 'var(--accent-green)' : !chk.exists ? 'var(--accent-red)' : 'var(--accent-amber)'
                      }}>
                        {chk.matches ? '✅ MATCH' : !chk.exists ? '❌ FILE MISSING' : '⚡ ADVANCED'}
                      </span>
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      Expected: <code>{chk.expectedHash}</code>
                    </div>
                    {chk.actualHash && (
                      <div style={{ color: chk.matches ? '#34d399' : '#fbbf24', fontSize: '0.75rem' }}>
                        Actual: <code>{chk.actualHash}</code>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Formal proof & Kani results if present */}
            {selectedReceipt.receipt.formal_proofs?.audit && (
              <div style={{
                background: '#0c1322',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                padding: '0.75rem',
                fontSize: '0.8rem'
              }}>
                <div style={{ fontWeight: '600', color: 'var(--accent-green)', marginBottom: '0.25rem' }}>
                  Lean 4 Proof Status:
                </div>
                <div>Build: <code>{selectedReceipt.receipt.formal_proofs.audit.build}</code></div>
                <div>Sorry count: <strong>{selectedReceipt.receipt.formal_proofs.audit.sorry_count}</strong></div>
                <div>Result: {selectedReceipt.receipt.formal_proofs.audit.result}</div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            Select a receipt to inspect its SHA-256 verification tree.
          </div>
        )}
      </div>
    </div>
  );
};
