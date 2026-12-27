import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Swords, Target, BarChart3, Shield } from 'lucide-react';

function AnimatedCounter({ value, duration = 1.2 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const target = Number(value) || 0;
    const startTime = performance.now();
    const step = (now) => {
      if (target === 0) {
        setDisplay(0);
        return;
      }
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / (duration * 1000), 1);
      // ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.floor(eased * target));
      if (progress < 1) {
        ref.current = requestAnimationFrame(step);
      } else {
        setDisplay(target);
      }
    };
    ref.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(ref.current);
  }, [value, duration]);

  return <>{display}</>;
}

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.95 },
  visible: {
    opacity: 1, y: 0, scale: 1,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
  }
};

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
    <motion.div
      className="stats-grid"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {items.map(({ icon: Icon, label, value, color, sub }) => (
        <motion.div key={label} className="stat-card" variants={itemVariants}>
          <div className={`stat-icon ${color}`}>
            <Icon size={20} />
          </div>
          <div>
            <div className="stat-value">
              <AnimatedCounter value={value} />
            </div>
            <div className="stat-label">{label}</div>
            {sub && (
              <div className="stat-sub">
                <span className="stat-sub-dot" style={{ background: 'var(--color-vulnerable)' }} />
                {sub}
              </div>
            )}
          </div>
        </motion.div>
      ))}

      <style>{`
        .stat-sub {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 0.7rem;
          color: var(--text-muted);
          margin-top: 6px;
          font-family: var(--font-mono);
        }
        .stat-sub-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
        }
      `}</style>
    </motion.div>
  );
}
