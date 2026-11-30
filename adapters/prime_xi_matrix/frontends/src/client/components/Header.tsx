import React from 'react';
import type { ClaimTableData } from '../types/claim.js';
import type { AxiomLedgerData } from '../types/axiom.js';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  claimData?: ClaimTableData | null;
  ledgerData?: AxiomLedgerData | null;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, claimData, ledgerData }) => {
  return (
    <header style={{
      borderBottom: '1px solid var(--border)',
      background: 'rgba(16, 22, 38, 0.8)',
      backdropFilter: 'blur(8px)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      padding: '0.75rem 1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, #38bdf8 0%, #a855f7 100%)',
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: '18px',
            color: '#fff'
          }}>
            ⚡
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: '700', letterSpacing: '-0.025em' }}>
              Multiplicity Stack
            </h1>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Model Learning Wizard & Corpus Evolution Auditor (ADR-0194)
            </span>
          </div>
        </div>

        {claimData && (
          <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem' }}>
            <div style={{
              background: '#064e3b',
              color: '#34d399',
              padding: '0.3rem 0.6rem',
              borderRadius: '6px',
              border: '1px solid #059669',
              fontWeight: '600'
            }}>
              ✅ {claimData.completeCount} Complete
            </div>
            {claimData.inProgressCount > 0 && (
              <div style={{
                background: '#451a03',
                color: '#fbbf24',
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid #d97706',
                fontWeight: '600'
              }}>
                ⏳ {claimData.inProgressCount} In Progress
              </div>
            )}
            {ledgerData && (
              <div style={{
                background: '#4c0519',
                color: '#f43f5e',
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid #e11d48',
                fontWeight: '600'
              }}>
                ⚖️ {ledgerData.openDebts.length} Proof Debts
              </div>
            )}
          </div>
        )}
      </div>

      <nav style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto' }}>
        {[
          { id: 'dashboard', label: '📊 Corpus Evolution Dashboard' },
          { id: 'wizard', label: '🧙‍♂️ Model Learning Wizard' },
          { id: 'ledger', label: '⚖️ Axiom Ledger & Debts' },
          { id: 'lifecycle', label: '🧬 Model Lifecycle DAG' },
          { id: 'receipts', label: '🔒 Receipt & Ground Truth Verifier' },
          { id: 'terminal', label: '💻 Verification Runner' }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: isActive ? '#1e293b' : 'transparent',
                color: isActive ? '#38bdf8' : 'var(--text-muted)',
                border: isActive ? '1px solid #38bdf8' : '1px solid transparent',
                borderRadius: '6px',
                padding: '0.5rem 1rem',
                fontSize: '0.85rem',
                fontWeight: isActive ? '600' : '500',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
