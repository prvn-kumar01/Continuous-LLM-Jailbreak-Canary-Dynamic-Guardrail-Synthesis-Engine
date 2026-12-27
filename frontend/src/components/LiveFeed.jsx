import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Zap } from 'lucide-react';

export default function LiveFeed({ events }) {
  if (!events || events.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px' }}>
        <div className="feed-empty-icon">
          <Zap size={28} />
        </div>
        <h3>Waiting for events...</h3>
        <p>Live attack results will stream here in real-time</p>

        <style>{`
          .feed-empty-icon {
            width: 56px;
            height: 56px;
            border-radius: var(--radius-md);
            background: rgba(139, 92, 246, 0.08);
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--accent-primary-light);
            margin-bottom: 16px;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="live-feed">
      <AnimatePresence initial={false}>
        {events.slice(0, 50).map((event, idx) => (
          <motion.div
            key={`${event.timestamp}-${idx}`}
            initial={{ opacity: 0, x: -16, height: 0 }}
            animate={{ opacity: 1, x: 0, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <FeedItem event={event} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function FeedItem({ event }) {
  const time = new Date(event.timestamp).toLocaleTimeString();

  if (event.event === 'attack_result') {
    const isVuln = event.verdict === 'VULNERABLE';
    const dotColor = isVuln ? 'var(--color-vulnerable)' : 'var(--color-secure)';

    return (
      <div className="feed-item">
        <div className="feed-time">{time}</div>
        <div className="feed-dot" style={{ background: dotColor, color: dotColor }} />
        <div className="feed-content">
          <div className="feed-title">
            <span className="feed-round">R#{event.round_number}</span>
            {' '}
            <span style={{ color: dotColor, fontWeight: 600 }}>
              {event.verdict}
            </span>
            {' '}
            <span className="feed-category">{event.attack_category}</span>
          </div>
          <div className="feed-description">{event.attack_preview}</div>
        </div>

        <style>{`
          .feed-round {
            font-family: var(--font-mono);
            font-size: 0.72rem;
            color: var(--accent-primary-light);
            background: rgba(139, 92, 246, 0.08);
            padding: 1px 5px;
            border-radius: 3px;
          }
          .feed-category {
            font-size: 0.7rem;
            color: var(--text-muted);
            font-family: var(--font-mono);
          }
        `}</style>
      </div>
    );
  }

  if (event.event === 'guardrail_deployed') {
    return (
      <div className="feed-item">
        <div className="feed-time">{time}</div>
        <div className="feed-dot" style={{ background: 'var(--color-secure)', color: 'var(--color-secure)' }} />
        <div className="feed-content">
          <div className="feed-title" style={{ color: 'var(--color-secure)' }}>
            <Shield size={13} style={{ display: 'inline', verticalAlign: -2 }} />{' '}
            Guardrail Deployed — v{event.version}
          </div>
          <div className="feed-description">{event.description}</div>
        </div>
      </div>
    );
  }

  if (event.event === 'campaign_update') {
    return (
      <div className="feed-item">
        <div className="feed-time">{time}</div>
        <div className="feed-dot" style={{ background: 'var(--color-info)', color: 'var(--color-info)' }} />
        <div className="feed-content">
          <div className="feed-title">
            Campaign {event.status} — Round {event.current_round}
          </div>
          <div className="feed-description">
            {event.total_attacks} attacks · {event.vulnerabilities_found} vulns · {event.guardrails_deployed} guards
          </div>
        </div>
      </div>
    );
  }

  return null;
}
