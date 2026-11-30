import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.js';
import { ClaimMatrix } from './components/ClaimMatrix.js';
import { ModelLearningWizard } from './components/ModelLearningWizard.js';
import { AxiomLedgerView } from './components/AxiomLedgerView.js';
import { ModelLifecycleDAG } from './components/ModelLifecycleDAG.js';
import { ReceiptVerifierView } from './components/ReceiptVerifierView.js';
import { TerminalConsole } from './components/TerminalConsole.js';
import type { ClaimTableData } from '../types/claim.js';
import type { AxiomLedgerData } from '../types/axiom.js';
import type { ModelLifecycleData } from '../types/lifecycle.js';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [claimData, setClaimData] = useState<ClaimTableData | null>(null);
  const [ledgerData, setLedgerData] = useState<AxiomLedgerData | null>(null);
  const [lifecycleData, setLifecycleData] = useState<ModelLifecycleData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [claimRes, ledgerRes, lifecycleRes] = await Promise.all([
          fetch('/api/claims'),
          fetch('/api/ledger'),
          fetch('/api/lifecycle')
        ]);

        if (!claimRes.ok || !ledgerRes.ok || !lifecycleRes.ok) {
          throw new Error('Failed to load governance dataset from server');
        }

        const [claims, ledger, lifecycle] = await Promise.all([
          claimRes.json(),
          ledgerRes.json(),
          lifecycleRes.json()
        ]);

        setClaimData(claims);
        setLedgerData(ledger);
        setLifecycleData(lifecycle);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        claimData={claimData}
        ledgerData={ledgerData}
      />

      <main style={{ flex: 1, padding: '1.5rem', maxWidth: '1440px', width: '100%', margin: '0 auto' }}>
        {loading && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Loading Multiplicity Governance Substrate...
          </div>
        )}

        {error && (
          <div style={{
            background: '#4c0519',
            border: '1px solid #e11d48',
            borderRadius: '8px',
            padding: '1rem',
            color: '#f43f5e',
            marginBottom: '1rem'
          }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && !error && (
          <>
            {activeTab === 'dashboard' && claimData && (
              <ClaimMatrix data={claimData} />
            )}
            {activeTab === 'wizard' && (
              <ModelLearningWizard />
            )}
            {activeTab === 'ledger' && ledgerData && (
              <AxiomLedgerView data={ledgerData} />
            )}
            {activeTab === 'lifecycle' && lifecycleData && (
              <ModelLifecycleDAG data={lifecycleData} />
            )}
            {activeTab === 'receipts' && (
              <ReceiptVerifierView />
            )}
            {activeTab === 'terminal' && (
              <TerminalConsole />
            )}
          </>
        )}
      </main>

      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '1rem 1.5rem',
        textAlign: 'center',
        fontSize: '0.8rem',
        color: 'var(--text-muted)'
      }}>
        Multiplicity Governance & Verification Substrate · ADR-0194 Compliant · Zero-Mathlib / Zero-Sorry Verified Core
      </footer>
    </div>
  );
};
