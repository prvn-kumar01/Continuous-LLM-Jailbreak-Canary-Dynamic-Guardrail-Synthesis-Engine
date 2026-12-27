/**
 * Skeleton loading components — premium glass shimmer placeholders.
 */

export function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-header">
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-badge" />
      </div>
      <div className="skeleton-bar" />
      <div className="skeleton-row">
        <div className="skeleton-line skeleton-stat" />
        <div className="skeleton-line skeleton-stat" />
        <div className="skeleton-line skeleton-stat" />
      </div>
    </div>
  );
}

export function SkeletonStatCard() {
  return (
    <div className="stat-card skeleton-stat-card">
      <div className="skeleton-icon" />
      <div>
        <div className="skeleton-line" style={{ width: 56, height: 24, marginBottom: 8 }} />
        <div className="skeleton-line" style={{ width: 88, height: 12 }} />
      </div>
    </div>
  );
}

export function SkeletonStats() {
  return (
    <div className="stats-grid">
      {[1, 2, 3, 4].map(i => <SkeletonStatCard key={i} />)}
    </div>
  );
}

export function SkeletonCampaignList({ count = 3 }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}

      <style>{`
        .skeleton-card {
          background: var(--bg-card);
          backdrop-filter: blur(16px);
          border: 1px solid var(--border-glass);
          border-radius: var(--radius-lg);
          padding: 24px;
          box-shadow: var(--shadow-card);
        }

        .skeleton-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 18px;
        }

        .skeleton-line {
          background: linear-gradient(
            90deg,
            rgba(139, 92, 246, 0.04) 25%,
            rgba(139, 92, 246, 0.08) 50%,
            rgba(139, 92, 246, 0.04) 75%
          );
          background-size: 200% 100%;
          animation: shimmer 1.8s ease-in-out infinite;
          border-radius: 6px;
        }

        .skeleton-title {
          width: 180px;
          height: 16px;
        }

        .skeleton-badge {
          width: 64px;
          height: 24px;
          border-radius: var(--radius-full);
          background: linear-gradient(
            90deg,
            rgba(139, 92, 246, 0.04) 25%,
            rgba(139, 92, 246, 0.08) 50%,
            rgba(139, 92, 246, 0.04) 75%
          );
          background-size: 200% 100%;
          animation: shimmer 1.8s ease-in-out infinite;
        }

        .skeleton-bar {
          height: 4px;
          border-radius: var(--radius-full);
          background: linear-gradient(
            90deg,
            rgba(139, 92, 246, 0.04) 25%,
            rgba(139, 92, 246, 0.08) 50%,
            rgba(139, 92, 246, 0.04) 75%
          );
          background-size: 200% 100%;
          animation: shimmer 1.8s ease-in-out infinite;
          margin-bottom: 18px;
        }

        .skeleton-row {
          display: flex;
          gap: 24px;
        }

        .skeleton-stat {
          width: 76px;
          height: 14px;
        }

        .skeleton-stat-card .skeleton-icon,
        .skeleton-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          background: linear-gradient(
            90deg,
            rgba(139, 92, 246, 0.04) 25%,
            rgba(139, 92, 246, 0.08) 50%,
            rgba(139, 92, 246, 0.04) 75%
          );
          background-size: 200% 100%;
          animation: shimmer 1.8s ease-in-out infinite;
          flex-shrink: 0;
        }

        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}
