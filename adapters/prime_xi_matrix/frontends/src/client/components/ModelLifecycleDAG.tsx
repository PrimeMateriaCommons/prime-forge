import React from 'react';
import type { ModelLifecycleData } from '../types/lifecycle.js';

interface ModelLifecycleDAGProps {
  data: ModelLifecycleData;
}

export const ModelLifecycleDAG: React.FC<ModelLifecycleDAGProps> = ({ data }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Current Truth Card */}
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '1.25rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '1.2rem' }}>🎯</span>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f8fafc' }}>
            Current Truth & Operating Direction (ADR-0005 / Geometric Programme)
          </h2>
        </div>
        <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
          {data.currentTruth}
        </p>
      </div>

      {/* Held-Out Evidence Benchmarks */}
      <div>
        <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--accent-primary)' }}>
          📊 Frozen Held-Out Separation Benchmarks
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {data.evidenceItems.map(item => (
            <div
              key={item.id}
              style={{
                background: 'var(--card-bg)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: '700', color: '#38bdf8' }}><code>{item.id}</code></span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: '700',
                  padding: '0.15rem 0.4rem',
                  borderRadius: '4px',
                  background: item.status === 'ESTABLISHED' ? '#064e3b' :
                             item.status === 'QUALIFIED' ? '#1e3a8a' :
                             item.status === 'REJECTED' ? '#4c0519' : '#1e293b',
                  color: item.status === 'ESTABLISHED' ? '#34d399' :
                         item.status === 'QUALIFIED' ? '#60a5fa' :
                         item.status === 'REJECTED' ? '#f43f5e' : '#94a3b8'
                }}>
                  {item.status} ({item.evidenceGrade})
                </span>
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: '600', color: '#f1f5f9' }}>
                {item.name}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {item.metric}: <strong style={{ color: '#fff' }}>{item.value}</strong>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', lineHeight: '1.4' }}>
                {item.description}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pipeline Stages DAG */}
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '1.25rem'
      }}>
        <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.5rem', color: '#f8fafc' }}>
          🧬 Route-Native Target Lifecycle Pipeline (31 Stages)
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          Gated architectural path enforcing that identity coordinates remain unpolluted by floating-point simulation before quantized/table lowering.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {data.stages.map((stage, idx) => {
            const isLast = idx === data.stages.length - 1;
            return (
              <div key={stage.id} style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  background: stage.status === 'Rejected' ? '#170c13' : '#0c1322',
                  border: stage.status === 'Rejected' ? '1px solid #4c0519' : '1px solid #1a2234',
                  borderRadius: '6px',
                  padding: '0.6rem 0.85rem'
                }}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: stage.status === 'Rejected' ? '#e11d48' :
                               stage.status === 'Active' ? '#2563eb' : '#059669',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    flexShrink: 0
                  }}>
                    {stage.stepNumber}
                  </div>

                  <div style={{ flex: 1, fontSize: '0.85rem', color: stage.status === 'Rejected' ? '#fca5a5' : '#e2e8f0', fontFamily: 'monospace' }}>
                    {stage.name}
                  </div>

                  <span style={{
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    padding: '0.2rem 0.5rem',
                    borderRadius: '4px',
                    background: stage.status === 'Rejected' ? '#4c0519' :
                               stage.status === 'Active' ? '#1e3a8a' : '#064e3b',
                    color: stage.status === 'Rejected' ? '#f43f5e' :
                           stage.status === 'Active' ? '#60a5fa' : '#34d399'
                  }}>
                    {stage.status.toUpperCase()}
                  </span>
                </div>

                {!isLast && (
                  <div style={{
                    width: '2px',
                    height: '14px',
                    background: '#1e293b',
                    marginLeft: '19px'
                  }} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
