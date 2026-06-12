import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, ShieldCheck, Shield, Zap } from 'lucide-react';

const EVENT_ICONS = {
  attack_result: { icon: Zap, color: 'var(--accent-primary)' },
  guardrail_deployed: { icon: Shield, color: 'var(--color-secure)' },
  campaign_update: { icon: Zap, color: 'var(--color-info)' },
};

export default function LiveFeed({ events }) {
  if (!events || events.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '30px' }}>
        <Zap size={32} />
        <h3>Waiting for events...</h3>
        <p>Live attack results will appear here</p>
      </div>
    );
  }

  return (
    <div className="live-feed">
      <AnimatePresence initial={false}>
        {events.slice(0, 50).map((event, idx) => (
          <motion.div
            key={`${event.timestamp}-${idx}`}
            initial={{ opacity: 0, x: -20, height: 0 }}
            animate={{ opacity: 1, x: 0, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
          >
            <FeedItem event={event} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function FeedItem({ event }) {
  const config = EVENT_ICONS[event.event] || EVENT_ICONS.attack_result;
  const Icon = config.icon;

  const time = new Date(event.timestamp).toLocaleTimeString();

  if (event.event === 'attack_result') {
    const isVuln = event.verdict === 'VULNERABLE';
    return (
      <div className="feed-item">
        <div className="feed-time">{time}</div>
        <div style={{ color: isVuln ? 'var(--color-vulnerable)' : 'var(--color-secure)' }}>
          {isVuln ? <ShieldAlert size={16} /> : <ShieldCheck size={16} />}
        </div>
        <div className="feed-content">
          <div className="feed-title">
            Round #{event.round_number} — {' '}
            <span style={{ color: isVuln ? 'var(--color-vulnerable)' : 'var(--color-secure)' }}>
              {event.verdict}
            </span>
            {' '}
            <span className="text-muted text-xs">({event.attack_category})</span>
          </div>
          <div className="feed-description">{event.attack_preview}</div>
        </div>
      </div>
    );
  }

  if (event.event === 'guardrail_deployed') {
    return (
      <div className="feed-item">
        <div className="feed-time">{time}</div>
        <div style={{ color: 'var(--color-secure)' }}>
          <Shield size={16} />
        </div>
        <div className="feed-content">
          <div className="feed-title" style={{ color: 'var(--color-secure)' }}>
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
        <div style={{ color: config.color }}>
          <Icon size={16} />
        </div>
        <div className="feed-content">
          <div className="feed-title">
            Campaign {event.status} — Round {event.current_round}
          </div>
          <div className="feed-description">
            {event.total_attacks} attacks, {event.vulnerabilities_found} vulns, {event.guardrails_deployed} guards
          </div>
        </div>
      </div>
    );
  }

  return null;
}
