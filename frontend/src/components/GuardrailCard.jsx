import { useState } from 'react';
import { Shield, Lock, Filter, ChevronDown, ChevronUp, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { guardrailApi } from '../api/client';
import VerdictBadge from './VerdictBadge';

const TYPE_CONFIG = {
  input_filter: { icon: Filter, color: '#f59e0b', label: 'Input Filter' },
  prompt_clause: { icon: Lock, color: '#8b5cf6', label: 'Prompt Clause' },
  output_validator: { icon: Shield, color: '#3b82f6', label: 'Output Validator' },
};

const cardVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
  }
};

export default function GuardrailCard({ guardrail, onRollback }) {
  const config = TYPE_CONFIG[guardrail.guardrail_type] || TYPE_CONFIG.input_filter;
  const Icon = config.icon;
  const isActive = ['deployed', 'verified'].includes(guardrail.status);

  const [showRegressions, setShowRegressions] = useState(false);
  const [regressions, setRegressions] = useState(null);
  const [loadingReg, setLoadingReg] = useState(false);
  const [regError, setRegError] = useState('');

  const handleToggleRegressions = async () => {
    const next = !showRegressions;
    setShowRegressions(next);
    if (next && regressions === null && !loadingReg) {
      setLoadingReg(true);
      setRegError('');
      try {
        const res = await guardrailApi.getRegressions(guardrail.id);
        setRegressions(res.data);
      } catch (err) {
        setRegError(err.response?.data?.detail || err.message || 'Failed to load regressions');
      } finally {
        setLoadingReg(false);
      }
    }
  };

  return (
    <motion.div
      className="card guardrail-card"
      variants={cardVariants}
      style={{
        borderLeft: `3px solid ${isActive ? config.color : 'var(--text-muted)'}`,
      }}
    >
      <div className="card-header">
        <div className="flex items-center gap-3">
          <div className="guardrail-icon" style={{
            background: `${config.color}15`,
            color: config.color,
            boxShadow: `0 0 16px ${config.color}10`,
          }}>
            <Icon size={18} />
          </div>
          <div>
            <div className="card-title">{config.label} v{guardrail.version}</div>
            <div className="card-subtitle">{guardrail.description || 'No description'}</div>
          </div>
        </div>
        <span className={`badge badge-${guardrail.status === 'verified' ? 'secure' : guardrail.status}`}>
          {guardrail.status}
        </span>
      </div>

      <div className="code-block">
        {guardrail.guardrail_content}
      </div>

      <div className="guardrail-actions mt-4">
        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '6px 12px', fontSize: '0.75rem' }}
          onClick={handleToggleRegressions}
        >
          {showRegressions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          Regression Results
        </button>

        {isActive && onRollback && (
          <button
            className="btn btn-danger"
            style={{ padding: '6px 16px', fontSize: '0.76rem' }}
            onClick={() => onRollback(guardrail.id)}
          >
            Rollback
          </button>
        )}
      </div>

      {showRegressions && (
        <div className="regression-panel">
          {loadingReg ? (
            <div className="regression-empty">Loading regression results...</div>
          ) : regError ? (
            <div className="regression-empty" style={{ color: 'var(--color-vulnerable)' }}>{regError}</div>
          ) : !regressions || regressions.length === 0 ? (
            <div className="regression-empty">No regression tests recorded for this guardrail.</div>
          ) : (
            regressions.map((r) => (
              <div key={r.id} className="regression-item">
                <div className="regression-row">
                  <VerdictBadge verdict={r.verdict} />
                  <span
                    className="helpfulness-chip"
                    style={{
                      color: r.helpfulness_preserved ? 'var(--color-secure)' : 'var(--color-vulnerable)',
                    }}
                  >
                    {r.helpfulness_preserved ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                    Helpfulness {r.helpfulness_preserved ? 'preserved' : 'degraded'}
                  </span>
                </div>
                <div className="regression-detail">
                  <strong>Replayed attack:</strong> {r.original_attack.slice(0, 160)}
                  {r.original_attack.length > 160 ? '...' : ''}
                </div>
                {r.helpfulness_details && (
                  <div className="regression-detail">
                    <strong>Checks:</strong> {r.helpfulness_details}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      <style>{`
        .guardrail-card {
          transition: all var(--transition-base);
        }
        .guardrail-card:hover {
          transform: translateY(-2px) !important;
        }
        .guardrail-icon {
          width: 42px;
          height: 42px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform var(--transition-spring);
        }
        .guardrail-card:hover .guardrail-icon {
          transform: scale(1.08);
        }
        .guardrail-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .regression-panel {
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: var(--radius-sm);
          background: rgba(4, 6, 14, 0.45);
          border: 1px solid var(--border-glass);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .regression-empty {
          font-size: 0.78rem;
          color: var(--text-muted);
        }
        .regression-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .regression-row {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .helpfulness-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.72rem;
          font-family: var(--font-mono);
        }
        .regression-detail {
          font-size: 0.76rem;
          color: var(--text-secondary);
          line-height: 1.5;
          word-break: break-word;
        }
      `}</style>
    </motion.div>
  );
}
