import { useState } from 'react';
import { useCampaigns } from '../hooks/useCampaigns';
import { useWebSocket } from '../hooks/useWebSocket';
import StatsPanel from '../components/StatsPanel';
import CampaignCard from '../components/CampaignCard';
import LiveFeed from '../components/LiveFeed';
import { Plus, Zap } from 'lucide-react';

export default function Dashboard() {
  const { campaigns, stats, loading, createCampaign, stopCampaign } = useCampaigns();
  const { events } = useWebSocket(null); // global WebSocket
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRounds, setNewRounds] = useState(20);
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await createCampaign({ name: newName, max_rounds: newRounds });
      setShowModal(false);
      setNewName('');
      setNewRounds(20);
    } catch (err) {
      alert(`Failed to create campaign: ${err.response?.data?.detail || err.message}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1>Security Dashboard</h1>
          <p>Continuous LLM Jailbreak Canary & Dynamic Guardrail Synthesis</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          New Campaign
        </button>
      </div>

      {/* Global Stats */}
      <StatsPanel stats={stats} />

      {/* Main Grid */}
      <div className="grid-2">
        {/* Campaigns Column */}
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>
            Campaigns
          </h2>
          {loading ? (
            <div className="empty-state"><p>Loading campaigns...</p></div>
          ) : campaigns.length === 0 ? (
            <div className="card empty-state">
              <Zap size={40} />
              <h3>No campaigns yet</h3>
              <p>Create your first campaign to start testing</p>
              <button className="btn btn-primary mt-4" onClick={() => setShowModal(true)}>
                <Plus size={16} /> Create Campaign
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {campaigns.map(c => (
                <CampaignCard key={c.id} campaign={c} onStop={stopCampaign} />
              ))}
            </div>
          )}
        </div>

        {/* Live Feed Column */}
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>
            Live Activity Feed
          </h2>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <LiveFeed events={events} />
          </div>
        </div>
      </div>

      {/* Create Campaign Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 20 }}>
              Launch New Campaign
            </h2>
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
                <div className="text-xs text-muted mt-2">
                  Free Groq tier: ~20 rounds recommended (takes ~3-5 min)
                </div>
              </div>
              <div className="flex justify-between mt-4">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Launching...' : 'Launch Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
