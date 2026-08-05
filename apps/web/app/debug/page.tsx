'use client';

import { useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { apiFetch } from '../../../lib/api';

export default function DebugPage() {
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runDiagnostics = async () => {
    setLoading(true);
    const log: any = {};

    // Step 1: Check Supabase session
    try {
      const { data: { session } } = await supabase.auth.getSession();
      log.supabase_session = session ? {
        email: session.user.email,
        has_token: !!session.access_token,
        token_preview: session.access_token?.substring(0, 30) + '...',
        full_name_in_metadata: session.user.user_metadata?.full_name,
      } : 'NO SESSION FOUND';
    } catch (e: any) {
      log.supabase_session = `ERROR: ${e.message}`;
    }

    // Step 2: Check what API URL is being used
    log.api_url = process.env.NEXT_PUBLIC_API_URL || 'MISSING (fallback to localhost)';

    // Step 3: Test backend health (no auth)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001'}/health`);
      const data = await res.json();
      log.backend_health = data;
    } catch (e: any) {
      log.backend_health = `ERROR: ${e.message}`;
    }

    // Step 4: Test authenticated ping endpoint
    try {
      const data = await apiFetch('/users/ping');
      log.backend_auth_ping = data;
    } catch (e: any) {
      log.backend_auth_ping = `ERROR: ${e.message}`;
    }

    // Step 5: Test /users/me
    try {
      const data = await apiFetch('/users/me');
      log.backend_users_me = {
        fullName: data.fullName,
        email: data.email,
        hasWallet: !!data.wallet,
      };
    } catch (e: any) {
      log.backend_users_me = `ERROR: ${e.message}`;
    }

    setResults(log);
    setLoading(false);
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'monospace', background: '#0f172a', minHeight: '100vh', color: '#e2e8f0' }}>
      <h1 style={{ color: '#38bdf8', marginBottom: '1rem' }}>🔧 Backend Diagnostics</h1>
      <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>Run this to diagnose why the backend isn't connecting</p>
      
      <button 
        onClick={runDiagnostics}
        disabled={loading}
        style={{ 
          background: '#3b82f6', color: 'white', border: 'none', 
          padding: '12px 24px', borderRadius: '8px', cursor: 'pointer',
          fontSize: '16px', fontWeight: 'bold', marginBottom: '2rem'
        }}
      >
        {loading ? 'Running...' : '▶ Run Diagnostics'}
      </button>

      {results && (
        <div>
          {Object.entries(results).map(([key, value]) => (
            <div key={key} style={{ 
              marginBottom: '1.5rem', 
              background: '#1e293b', 
              padding: '1rem', 
              borderRadius: '8px',
              border: `1px solid ${JSON.stringify(value).includes('ERROR') ? '#ef4444' : '#22c55e'}`
            }}>
              <div style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px', textTransform: 'uppercase' }}>{key}</div>
              <pre style={{ color: JSON.stringify(value).includes('ERROR') ? '#f87171' : '#86efac', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {JSON.stringify(value, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
