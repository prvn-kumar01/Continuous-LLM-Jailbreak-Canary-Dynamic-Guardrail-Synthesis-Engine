import { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { campaignApi, setStoredApiKey, clearStoredApiKey } from '../api/client';

export default function ApiKeyGate({ children }) {
  const [locked, setLocked] = useState(false);
  const [sessionEpoch, setSessionEpoch] = useState(0);
  const [apiKey, setApiKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleUnauthorized = () => setLocked(true);
    window.addEventListener('canary:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('canary:unauthorized', handleUnauthorized);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError('');
    setStoredApiKey(trimmed);

    try {
      await campaignApi.getStats({ _skipAuthEvent: true });
      setApiKey('');
      setLocked(false);
      setSessionEpoch((n) => n + 1);
    } catch (err) {
      clearStoredApiKey();
      setError(
        err.response?.status === 401
          ? 'Invalid API key. Check CANARY_API_KEY and try again.'
          : `Connection failed: ${err.message}`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!locked) {
    return <div key={sessionEpoch}>{children}</div>;
  }

  return (
    <div className="api-key-overlay">
      <div className="api-key-card card">
        <div className="api-key-icon">
          <KeyRound size={26} />
        </div>
        <h2>API Key Required</h2>
        <p>
          This Canary Engine instance is protected by <code>CANARY_API_KEY</code>.
          Enter your key to unlock the dashboard for this session.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="canary-api-key-input">API Key</label>
            <input
              id="canary-api-key-input"
              className="input"
              type="password"
              placeholder="Enter CANARY_API_KEY"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoFocus
              required
            />
          </div>
          {error && <div className="api-key-error">{error}</div>}
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            disabled={submitting}
          >
            <ShieldCheck size={15} />
            {submitting ? 'Verifying...' : 'Unlock Dashboard'}
          </button>
        </form>
      </div>

      <style>{`
        .api-key-overlay {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
        }
        .api-key-card {
          width: 100%;
          max-width: 420px;
          text-align: center;
          padding: 36px 32px;
        }
        .api-key-icon {
          width: 56px;
          height: 56px;
          border-radius: var(--radius-md);
          background: rgba(139, 92, 246, 0.12);
          color: var(--accent-primary-light);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 18px;
        }
        .api-key-card h2 {
          font-family: var(--font-heading);
          color: var(--text-heading);
          margin-bottom: 8px;
        }
        .api-key-card p {
          font-size: 0.84rem;
          color: var(--text-secondary);
          line-height: 1.5;
          margin-bottom: 22px;
        }
        .api-key-card .form-group {
          text-align: left;
        }
        .api-key-error {
          font-size: 0.78rem;
          color: var(--color-vulnerable);
          background: var(--color-vulnerable-bg);
          padding: 10px 12px;
          border-radius: var(--radius-sm);
          margin-bottom: 14px;
          text-align: left;
        }
      `}</style>
    </div>
  );
}
