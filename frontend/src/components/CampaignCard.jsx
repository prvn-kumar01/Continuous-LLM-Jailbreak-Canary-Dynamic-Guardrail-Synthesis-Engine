import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Swords, ShieldAlert, Shield, ChevronRight } from 'lucide-react';

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
  }
};

export default function CampaignCard({ campaign, onStop }) {
  const navigate = useNavigate();

  const statusClass = `badge badge-${campaign.status}`;

  const progress =
    campaign.max_rounds > 0
      ? Math.round((campaign.current_round / campaign.max_rounds) * 100)
      : 0;

  const timeAgo = getTimeAgo(campaign.created_at);
  const isRunning = campaign.status === 'running';

  return (
    <motion.div
      className="campaign-card card"
      onClick={() => navigate(`/campaign/${campaign.id}`)}
      variants={cardVariants}
      whileHover={{ y: -3 }}
      style={{ cursor: 'pointer' }}
    >
      {/* Gradient top accent for running campaigns */}
      {isRunning && <div className="campaign-card-accent" />}

      <div className="card-header">
        <div>
          <h3 className="card-title">{campaign.name}</h3>
          <div className="card-subtitle flex items-center gap-2">
            <Clock size={11} />
            {timeAgo}
            <span className="card-round-info">
              R{campaign.current_round}/{campaign.max_rounds}
            </span>
            {campaign.baseline_guardrail_count > 0 && (
              <span className="card-round-info" style={{ color: 'var(--color-secure)', background: 'rgba(52, 211, 153, 0.1)' }}>
                +{campaign.baseline_guardrail_count} base
              </span>
            )}
          </div>
        </div>
        <span className={statusClass}>{campaign.status}</span>
      </div>

      {/* Progress bar */}
      <div className={`severity-bar mb-4 ${isRunning ? 'progress-animated' : ''}`} style={{ height: '4px' }}>
        <div
          className="severity-bar-fill"
          style={{
            width: `${progress}%`,
            background: isRunning
              ? 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))'
              : 'var(--color-secure)',
          }}
        />
      </div>

      {/* Metrics row */}
      <div className="campaign-metrics">
        <div className="campaign-metric">
          <Swords size={13} />
          <span className="campaign-metric-value">{campaign.total_attacks}</span>
          <span className="campaign-metric-label">attacks</span>
        </div>
        <div className={`campaign-metric ${campaign.vulnerabilities_found > 0 ? 'metric-danger' : ''}`}>
          <ShieldAlert size={13} />
          <span className="campaign-metric-value">{campaign.vulnerabilities_found}</span>
          <span className="campaign-metric-label">vulns</span>
        </div>
        <div className="campaign-metric metric-safe">
          <Shield size={13} />
          <span className="campaign-metric-value">{campaign.guardrails_deployed}</span>
          <span className="campaign-metric-label">guards</span>
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          {isRunning && (
            <button
              className="btn btn-danger"
              style={{ padding: '5px 12px', fontSize: '0.72rem' }}
              onClick={(e) => {
                e.stopPropagation();
                onStop(campaign.id);
              }}
            >
              Stop
            </button>
          )}
          <div className="campaign-arrow">
            <ChevronRight size={16} />
          </div>
        </div>
      </div>

      <style>{`
        .campaign-card {
          position: relative;
        }

        .campaign-card-accent {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, var(--accent-primary), var(--accent-secondary));
          border-radius: var(--radius-lg) var(--radius-lg) 0 0;
        }

        .card-round-info {
          font-family: var(--font-mono);
          font-size: 0.68rem;
          color: var(--accent-primary-light);
          background: rgba(139, 92, 246, 0.08);
          padding: 1px 6px;
          border-radius: 4px;
          margin-left: 4px;
        }

        .campaign-metrics {
          display: flex;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
        }

        .campaign-metric {
          display: flex;
          align-items: center;
          gap: 5px;
          color: var(--text-secondary);
          font-size: 0.8rem;
        }

        .campaign-metric-value {
          font-family: var(--font-mono);
          font-weight: 600;
          color: var(--text-primary);
          font-size: 0.82rem;
        }

        .campaign-metric-label {
          font-size: 0.72rem;
          color: var(--text-muted);
        }

        .metric-danger {
          color: var(--color-vulnerable);
        }

        .metric-danger .campaign-metric-value {
          color: var(--color-vulnerable);
        }

        .metric-safe {
          color: var(--color-secure);
        }

        .metric-safe .campaign-metric-value {
          color: var(--color-secure);
        }

        .campaign-arrow {
          color: var(--text-muted);
          transition: all var(--transition-fast);
        }

        .campaign-card:hover .campaign-arrow {
          color: var(--accent-primary-light);
          transform: translateX(3px);
        }
      `}</style>
    </motion.div>
  );
}

function getTimeAgo(dateStr) {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
