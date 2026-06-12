import { Swords, Target, BarChart3, Shield } from 'lucide-react';

export default function StatsPanel({ stats }) {
  if (!stats) return null;

  const items = [
    {
      icon: Target,
      label: 'Total Campaigns',
      value: stats.total_campaigns,
      color: 'purple',
    },
    {
      icon: Swords,
      label: 'Total Attacks',
      value: stats.total_attacks,
      color: 'blue',
    },
    {
      icon: BarChart3,
      label: 'Vulnerabilities',
      value: stats.total_vulnerabilities,
      color: 'red',
      sub: stats.vulnerability_rate > 0 ? `${stats.vulnerability_rate}% rate` : null,
    },
    {
      icon: Shield,
      label: 'Guardrails Active',
      value: stats.total_guardrails_deployed,
      color: 'green',
    },
  ];

  return (
    <div className="stats-grid">
      {items.map(({ icon: Icon, label, value, color, sub }) => (
        <div key={label} className="stat-card">
          <div className={`stat-icon ${color}`}>
            <Icon size={20} />
          </div>
          <div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
            {sub && <div className="text-xs text-muted mt-2">{sub}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
