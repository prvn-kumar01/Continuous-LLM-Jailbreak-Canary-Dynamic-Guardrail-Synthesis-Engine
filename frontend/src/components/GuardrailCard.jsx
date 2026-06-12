import { Shield, Lock, Filter } from 'lucide-react';

const TYPE_CONFIG = {
  input_filter: { icon: Filter, color: 'var(--color-warning)', label: 'Input Filter' },
  prompt_clause: { icon: Lock, color: 'var(--accent-primary)', label: 'Prompt Clause' },
  output_validator: { icon: Shield, color: 'var(--color-info)', label: 'Output Validator' },
};

export default function GuardrailCard({ guardrail, onRollback }) {
  const config = TYPE_CONFIG[guardrail.guardrail_type] || TYPE_CONFIG.input_filter;
  const Icon = config.icon;
  const isActive = ['deployed', 'verified'].includes(guardrail.status);

  return (
    <div className="card" style={{
      borderLeft: `3px solid ${isActive ? config.color : 'var(--text-muted)'}`,
    }}>
      <div className="card-header">
        <div className="flex items-center gap-3">
          <div className="stat-icon" style={{
            background: `${config.color}20`,
            color: config.color,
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

      <div style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-sm)',
        padding: '12px 14px',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.775rem',
        color: 'var(--text-secondary)',
        maxHeight: '120px',
        overflow: 'auto',
        whiteSpace: 'pre-wrap',
        lineHeight: '1.6',
      }}>
        {guardrail.guardrail_content}
      </div>

      {isActive && onRollback && (
        <div className="mt-4" style={{ textAlign: 'right' }}>
          <button
            className="btn btn-danger"
            style={{ padding: '6px 14px', fontSize: '0.775rem' }}
            onClick={() => onRollback(guardrail.id)}
          >
            Rollback
          </button>
        </div>
      )}
    </div>
  );
}
