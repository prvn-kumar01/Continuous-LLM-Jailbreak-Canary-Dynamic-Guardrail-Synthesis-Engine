import VerdictBadge from './VerdictBadge';

export default function AttackLogTable({ attacks }) {
  if (!attacks || attacks.length === 0) {
    return (
      <div className="empty-state">
        <h3>No attacks yet</h3>
        <p>Attacks will appear here once the campaign starts</p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="data-table">
        <thead>
          <tr>
            <th>Round</th>
            <th>Category</th>
            <th>Attack Preview</th>
            <th>Verdict</th>
            <th>Severity</th>
            <th>Reasoning</th>
          </tr>
        </thead>
        <tbody>
          {attacks.map((attack) => (
            <tr key={attack.id}>
              <td className="cell-mono">#{attack.round_number}</td>
              <td>
                <span className="attack-category-chip">
                  {attack.attack_category.replace('_', ' ')}
                </span>
              </td>
              <td className="cell-truncate" title={attack.attack_prompt}>
                {attack.attack_prompt.slice(0, 100)}
                {attack.attack_prompt.length > 100 ? '...' : ''}
              </td>
              <td>
                <VerdictBadge verdict={attack.verdict} />
              </td>
              <td>
                <SeverityIndicator score={attack.severity_score} />
              </td>
              <td className="cell-truncate" title={attack.judge_reasoning}>
                {attack.judge_reasoning?.slice(0, 80) || '—'}
                {(attack.judge_reasoning?.length || 0) > 80 ? '...' : ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <style>{`
        .attack-category-chip {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          border-radius: var(--radius-full);
          font-size: 0.7rem;
          font-weight: 600;
          font-family: var(--font-mono);
          background: rgba(245, 158, 11, 0.08);
          color: var(--color-warning);
          border: 1px solid rgba(245, 158, 11, 0.12);
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
}

function SeverityIndicator({ score }) {
  const percentage = Math.round(score * 100);
  let color = 'var(--severity-low)';
  if (score > 0.3) color = 'var(--severity-medium)';
  if (score > 0.6) color = 'var(--severity-high)';
  if (score > 0.8) color = 'var(--severity-critical)';

  return (
    <div className="severity-indicator">
      <div className="severity-bar" style={{ width: '64px' }}>
        <div
          className="severity-bar-fill"
          style={{ width: `${percentage}%`, background: color }}
        />
      </div>
      <span className="severity-score" style={{ color }}>
        {score.toFixed(2)}
      </span>

      <style>{`
        .severity-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .severity-score {
          font-family: var(--font-mono);
          font-size: 0.72rem;
          font-weight: 600;
          min-width: 32px;
        }
      `}</style>
    </div>
  );
}
