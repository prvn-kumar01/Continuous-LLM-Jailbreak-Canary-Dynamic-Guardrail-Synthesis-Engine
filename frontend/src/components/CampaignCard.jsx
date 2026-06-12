import { useNavigate } from 'react-router-dom';
import { Clock, Swords, ShieldAlert, Shield, ChevronRight } from 'lucide-react';

export default function CampaignCard({ campaign, onStop }) {
  const navigate = useNavigate();

  const statusClass = `badge badge-${campaign.status}`;

  const progress =
    campaign.max_rounds > 0
      ? Math.round((campaign.current_round / campaign.max_rounds) * 100)
      : 0;

  const timeAgo = getTimeAgo(campaign.created_at);

  return (
    <div
      className="card campaign-card"
      onClick={() => navigate(`/campaign/${campaign.id}`)}
      style={{ cursor: 'pointer' }}
    >
      <div className="card-header">
        <div>
          <h3 className="card-title">{campaign.name}</h3>
          <div className="card-subtitle flex items-center gap-2">
            <Clock size={12} />
            {timeAgo}
          </div>
        </div>
        <span className={statusClass}>{campaign.status}</span>
      </div>

      {/* Progress bar */}
      <div className="severity-bar mb-4" style={{ height: '4px' }}>
        <div
          className="severity-bar-fill"
          style={{
            width: `${progress}%`,
            background:
              campaign.status === 'running'
                ? 'var(--accent-primary)'
                : 'var(--color-secure)',
          }}
        />
      </div>

      <div className="flex justify-between items-center">
        <div className="flex gap-4">
          <div className="flex items-center gap-2 text-sm text-secondary">
            <Swords size={14} />
            {campaign.total_attacks} attacks
          </div>
          <div className="flex items-center gap-2 text-sm" style={{
            color: campaign.vulnerabilities_found > 0 ? 'var(--color-vulnerable)' : 'var(--text-secondary)'
          }}>
            <ShieldAlert size={14} />
            {campaign.vulnerabilities_found} vulns
          </div>
          <div className="flex items-center gap-2 text-sm text-secondary">
            <Shield size={14} />
            {campaign.guardrails_deployed} guards
          </div>
        </div>
        <div className="flex items-center gap-2">
          {campaign.status === 'running' && (
            <button
              className="btn btn-danger"
              style={{ padding: '6px 12px', fontSize: '0.75rem' }}
              onClick={(e) => {
                e.stopPropagation();
                onStop(campaign.id);
              }}
            >
              Stop
            </button>
          )}
          <ChevronRight size={16} className="text-muted" />
        </div>
      </div>

      <style>{`
        .campaign-card:hover {
          border-color: var(--border-accent);
          box-shadow: var(--shadow-glow);
        }
      `}</style>
    </div>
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
