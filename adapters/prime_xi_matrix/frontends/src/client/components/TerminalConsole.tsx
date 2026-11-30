import React, { useState } from 'react';

export const TerminalConsole: React.FC = () => {
  const [target, setTarget] = useState<'lean' | 'cargo' | 'kani'>('lean');
  const [crate, setCrate] = useState<string>('');
  const [running, setRunning] = useState<boolean>(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const executeRunner = async () => {
    setRunning(true);
    setStatus('Running verification gate...');
    setLogs([`$ Starting ${target.toUpperCase()} verification gate...`]);

    try {
      const endpoint = target === 'lean'
        ? '/api/verify/lean'
        : target === 'cargo'
        ? '/api/verify/cargo'
        : '/api/verify/kani';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crate: crate ? crate.trim() : undefined })
      });

      const data = await res.json();
      const output = [];
      output.push(`$ ${data.command} ${data.args.join(' ')}`);
      output.push(`[CWD] ${data.cwd}`);
      if (data.stdout) output.push(data.stdout);
      if (data.stderr) output.push(data.stderr);
      output.push(`\nProcess finished with exit code ${data.exitCode} (${data.durationMs}ms)`);

      setLogs(output);
      setStatus(data.passed ? 'PASSED ✅' : 'FAILED ❌');
    } catch (err: any) {
      setLogs(prev => [...prev, `[ERROR] ${err.message}`]);
      setStatus('ERROR ❌');
    } finally {
      setRunning(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
    setStatus(null);
  };

  return (
    <div style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border)',
      borderRadius: '8px',
      padding: '1.25rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem'
    }}>
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#f8fafc', marginBottom: '0.25rem' }}>
          💻 Live Verification Console & Machine-Check Gate
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Run machine-checkable verification suites on the active tree. Zero simulation permitted.
        </p>
      </div>

      {/* Control bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        alignItems: 'center',
        background: '#090d16',
        border: '1px solid var(--border)',
        borderRadius: '6px',
        padding: '0.75rem 1rem'
      }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Gate:</span>
          {(['lean', 'cargo', 'kani'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTarget(t)}
              style={{
                background: target === t ? '#2563eb' : '#1e293b',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '0.35rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {t === 'lean' ? 'Lean 4 Proofs' : t === 'cargo' ? 'Cargo Tests' : 'Kani BMC'}
            </button>
          ))}
        </div>

        {target !== 'lean' && (
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Crate (optional):</span>
            <input
              type="text"
              placeholder="e.g. pirtm-contractivity"
              value={crate}
              onChange={e => setCrate(e.target.value)}
              style={{
                background: '#131b2e',
                border: '1px solid var(--border)',
                borderRadius: '4px',
                padding: '0.35rem 0.6rem',
                color: '#fff',
                fontSize: '0.8rem',
                width: '180px'
              }}
            />
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
          <button
            onClick={clearLogs}
            style={{
              background: '#334155',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              padding: '0.4rem 0.8rem',
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            Clear
          </button>
          <button
            onClick={executeRunner}
            disabled={running}
            style={{
              background: running ? '#475569' : '#059669',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              padding: '0.4rem 1.25rem',
              fontSize: '0.85rem',
              fontWeight: '700',
              cursor: running ? 'not-allowed' : 'pointer'
            }}
          >
            {running ? 'Executing...' : '▶ Run Gate'}
          </button>
        </div>
      </div>

      {status && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.85rem',
          fontWeight: '600'
        }}>
          <span>Verification Status:</span>
          <span style={{
            color: status.includes('PASSED') ? 'var(--accent-green)' :
                   status.includes('FAILED') ? 'var(--accent-red)' : 'var(--accent-amber)'
          }}>
            {status}
          </span>
        </div>
      )}

      {/* Terminal Output */}
      <div style={{
        background: '#040711',
        border: '1px solid var(--border)',
        borderRadius: '6px',
        padding: '1rem',
        minHeight: '350px',
        maxHeight: '500px',
        overflowY: 'auto',
        fontFamily: 'monospace',
        fontSize: '0.8rem',
        color: '#f1f5f9',
        whiteSpace: 'pre-wrap',
        lineHeight: '1.4'
      }}>
        {logs.length === 0 ? (
          <span style={{ color: '#475569' }}>Terminal ready. Select a verification gate and click "Run Gate".</span>
        ) : (
          logs.map((log, i) => (
            <div key={i}>{log}</div>
          ))
        )}
      </div>
    </div>
  );
};
