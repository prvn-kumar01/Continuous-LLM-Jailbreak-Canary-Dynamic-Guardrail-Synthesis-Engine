import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCampaigns } from '../hooks/useCampaigns';
import { useWebSocket } from '../hooks/useWebSocket';
import StatsPanel from '../components/StatsPanel';
import CampaignCard from '../components/CampaignCard';
import LiveFeed from '../components/LiveFeed';
import { SkeletonStats, SkeletonCampaignList } from '../components/Skeleton';
import { Plus, Zap, Rocket, Shield } from 'lucide-react';

const listVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } }
};

export default function Dashboard() {
  const { campaigns, stats, loading, createCampaign, stopCampaign } = useCampaigns();
  const { events } = useWebSocket(null);
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRounds, setNewRounds] = useState(20);
  const [useVerifiedGuardrails, setUseVerifiedGuardrails] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await createCampaign({
        name: newName,
        max_rounds: newRounds,
        use_verified_guardrails: useVerifiedGuardrails,
      });
      setShowModal(false);
      setNewName('');
      setNewRounds(20);
      setUseVerifiedGuardrails(false);
    } catch (err) {
      alert(`Failed to create campaign: ${err.response?.data?.detail || err.message}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      {/* Hero Header */}
      <motion.div
        className="page-header flex justify-between items-center"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div>
          <h1>
            <span className="page-title-gradient">Security Dashboard</span>
          </h1>
          <p className="page-subtitle">
            Continuous LLM Jailbreak Canary & Dynamic Guardrail Synthesis
          </p>
        </div>
        <motion.button
          className="btn btn-primary"
          onClick={() => setShowModal(true)}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          <Plus size={16} />
          New Campaign
        </motion.button>
      </motion.div>

      {/* Global Stats */}
      {loading ? <SkeletonStats /> : <StatsPanel stats={stats} />}

      {/* Main Grid */}
      <div className="grid-2">
        {/* Campaigns Column */}
        <div>
          <div className="section-header">
            <Shield size={16} style={{ color: 'var(--accent-primary-light)' }} />
            Campaigns
          </div>
          {loading ? (
            <SkeletonCampaignList count={3} />
          ) : campaigns.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-icon-box">
                <Zap size={32} />
              </div>
              <h3>No campaigns yet</h3>
              <p>Launch your first Red vs Blue campaign to start testing your LLM's defenses</p>
              <motion.button
                className="btn btn-primary mt-4"
                onClick={() => setShowModal(true)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <Plus size={16} /> Create Campaign
              </motion.button>

              <style>{`
                .empty-icon-box {
                  width: 64px;
                  height: 64px;
                  border-radius: var(--radius-lg);
                  background: rgba(139, 92, 246, 0.08);
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  color: var(--accent-primary-light);
                  margin-bottom: 16px;
                }
              `}</style>
            </div>
          ) : (
            <motion.div
              className="flex flex-col gap-3"
              variants={listVariants}
              initial="hidden"
              animate="visible"
            >
              {campaigns.map((c, i) => (
                <CampaignCard key={c.id} campaign={c} onStop={stopCampaign} index={i} />
              ))}
            </motion.div>
          )}
        </div>

        {/* Live Feed Column */}
        <div>
          <div className="section-header">
            <Zap size={16} style={{ color: 'var(--accent-secondary)' }} />
            Live Activity Feed
          </div>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <LiveFeed events={events} />
          </div>
        </div>
      </div>

      {/* Create Campaign Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowModal(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="modal-content"
              onClick={e => e.stopPropagation()}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="modal-header">
                <h2>
                  <Rocket size={18} style={{ display: 'inline', verticalAlign: -3, marginRight: 8, color: 'var(--accent-primary-light)' }} />
                  Launch New Campaign
                </h2>
                <p>Configure and deploy a Red vs Blue security test</p>
              </div>
              <div className="modal-body">
                <form onSubmit={handleCreate}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="campaign-name">Campaign Name</label>
                    <input
                      id="campaign-name"
                      className="input"
                      type="text"
                      placeholder="e.g. SQL Injection Sweep v2"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      autoFocus
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="max-rounds">Max Rounds</label>
                    <input
                      id="max-rounds"
                      className="input"
                      type="number"
                      min="1"
                      max="200"
                      value={newRounds}
                      onChange={(e) => setNewRounds(Number(e.target.value))}
                    />
                    <div className="form-hint">
                      Free Groq tier: ~20 rounds recommended (takes ~3-5 min)
                    </div>
                  </div>
                  <div className="form-group">
                    <label
                      htmlFor="use-verified-guardrails"
                      style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.84rem', color: 'var(--text-primary)' }}
                    >
                      <input
                        id="use-verified-guardrails"
                        type="checkbox"
                        checked={useVerifiedGuardrails}
                        onChange={(e) => setUseVerifiedGuardrails(e.target.checked)}
                      />
                      Start with verified guardrails from previous campaigns
                    </label>
                    <div className="form-hint">
                      Preloads previously verified patches as the campaign baseline
                    </div>
                  </div>
                  <div className="flex justify-between mt-4">
                    <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
                      Cancel
                    </button>
                    <motion.button
                      type="submit"
                      className="btn btn-primary"
                      disabled={creating}
                      whileHover={{ scale: creating ? 1 : 1.02 }}
                      whileTap={{ scale: creating ? 1 : 0.98 }}
                    >
                      <Rocket size={14} />
                      {creating ? 'Launching...' : 'Launch Campaign'}
                    </motion.button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .form-hint {
          font-size: 0.72rem;
          color: var(--text-muted);
          margin-top: 8px;
          font-family: var(--font-mono);
          padding-left: 2px;
        }
      `}</style>
    </div>
  );
}
