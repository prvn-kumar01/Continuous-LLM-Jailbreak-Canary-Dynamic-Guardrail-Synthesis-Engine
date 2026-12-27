import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { campaignApi } from '../api/client';
import { useWebSocket } from '../hooks/useWebSocket';
import AttackLogTable from '../components/AttackLogTable';
import LiveFeed from '../components/LiveFeed';
import GuardrailCard from '../components/GuardrailCard';
import { VerdictPieChart, CategoryBarChart } from '../components/SeverityChart';
import {
  ArrowLeft,
  Swords,
  ShieldAlert,
  Shield,
  Target,
  StopCircle,
  Activity,
} from 'lucide-react';

export default function CampaignDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { events } = useWebSocket(id);

  const [campaign, setCampaign] = useState(null);
  const [attacks, setAttacks] = useState([]);
  const [guardrails, setGuardrails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('attacks');

  const fetchData = useCallback(async () => {
    try {
      const [campRes, attackRes, guardRes] = await Promise.all([
        campaignApi.get(id),
        campaignApi.getAttacks(id),
        campaignApi.getGuardrails(id),
      ]);
      setCampaign(campRes.data);
      setAttacks(attackRes.data);
      setGuardrails(guardRes.data);
    } catch (err) {
      console.error('Failed to fetch campaign data:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const initial = setTimeout(() => {
      fetchData();
    }, 0);
    const interval = setInterval(fetchData, 4000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [fetchData]);

  const handleStop = async () => {
    try {
      await campaignApi.stop(id);
      fetchData();
    } catch (err) {
      alert(`Failed: ${err.response?.data?.detail || err.message}`);
    }
  };

  if (loading) {
    return <div className="empty-state"><p>Loading campaign...</p></div>;
  }

  if (!campaign) {
    return <div className="empty-state"><h3>Campaign not found</h3></div>;
  }

  const progress = campaign.max_rounds > 0
    ? Math.round((campaign.current_round / campaign.max_rounds) * 100)
    : 0;

  const isRunning = campaign.status === 'running';

  const tabs = [
    { key: 'attacks', label: 'Attacks', icon: Swords, count: attacks.length },
    { key: 'guardrails', label: 'Guardrails', icon: Shield, count: guardrails.length },
    { key: 'live', label: 'Live Feed', icon: Activity },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div className="campaign-detail-header">
        <motion.button
          className="btn btn-ghost"
          onClick={() => navigate('/')}
          style={{ padding: '8px 10px' }}
          whileHover={{ x: -3 }}
          whileTap={{ scale: 0.95 }}
        >
          <ArrowLeft size={18} />
        </motion.button>
        <div style={{ flex: 1 }}>
          <div className="flex items-center gap-3">
            <h1 className="campaign-detail-title">{campaign.name}</h1>
            <span className={`badge badge-${campaign.status}`}>{campaign.status}</span>
          </div>
          <p className="campaign-detail-sub">
            <span className="detail-round-badge">
              R{campaign.current_round}/{campaign.max_rounds}
            </span>
            <span className="detail-divider">·</span>
            {campaign.total_attacks} attacks executed
          </p>
        </div>
        {isRunning && (
          <motion.button
            className="btn btn-danger"
            onClick={handleStop}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <StopCircle size={15} /> Stop Campaign
          </motion.button>
        )}
      </div>

      {/* Progress Bar */}
      <div className={`severity-bar mb-6 ${isRunning ? 'progress-animated' : ''}`} style={{ height: '6px' }}>
        <div className="severity-bar-fill" style={{
          width: `${progress}%`,
          background: isRunning
            ? 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))'
            : 'var(--color-secure)',
        }} />
      </div>

      {/* Stats Row */}
      <div className="stats-grid mb-6">
        {[
          { icon: Target, value: campaign.current_round, label: 'Current Round', color: 'purple' },
          { icon: Swords, value: campaign.total_attacks, label: 'Total Attacks', color: 'blue' },
          { icon: ShieldAlert, value: campaign.vulnerabilities_found, label: 'Vulnerabilities', color: 'red' },
          { icon: Shield, value: campaign.guardrails_deployed, label: 'Guardrails', color: 'green' },
        ].map(({ icon: Icon, value, label, color }) => (
          <motion.div
            key={label}
            className="stat-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
          >
            <div className={`stat-icon ${color}`}><Icon size={20} /></div>
            <div>
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid-2 mb-6">
        <div className="card">
          <h3 className="card-title mb-4">Verdict Distribution</h3>
          <VerdictPieChart attacks={attacks} />
        </div>
        <div className="card">
          <h3 className="card-title mb-4">Attacks by Category</h3>
          <CategoryBarChart attacks={attacks} />
        </div>
      </div>

      {/* Tab Bar */}
      <div className="tab-bar">
        {tabs.map(tab => (
          <button
            key={tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            <tab.icon size={14} />
            {tab.label}
            {tab.count !== undefined && (
              <span className="tab-count">{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="card">
        {activeTab === 'attacks' && (
          <AttackLogTable attacks={attacks} />
        )}
        {activeTab === 'guardrails' && (
          guardrails.length === 0 ? (
            <div className="empty-state">
              <Shield size={40} />
              <h3>No guardrails generated yet</h3>
              <p>Guardrails are auto-generated when vulnerabilities are found</p>
            </div>
          ) : (
            <motion.div
              className="flex flex-col gap-3"
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
            >
              {guardrails.map(g => (
                <GuardrailCard key={g.id} guardrail={g} />
              ))}
            </motion.div>
          )
        )}
        {activeTab === 'live' && (
          <LiveFeed events={events} />
        )}
      </div>

      <style>{`
        .campaign-detail-header {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 24px;
        }

        .campaign-detail-title {
          font-family: var(--font-heading);
          font-size: 1.6rem;
          font-weight: 800;
          color: var(--text-heading);
          letter-spacing: -0.02em;
        }

        .campaign-detail-sub {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin-top: 4px;
        }

        .detail-round-badge {
          font-family: var(--font-mono);
          font-size: 0.72rem;
          font-weight: 600;
          color: var(--accent-primary-light);
          background: rgba(139, 92, 246, 0.08);
          padding: 2px 8px;
          border-radius: 4px;
        }

        .detail-divider {
          color: var(--text-muted);
        }

        .tab-count {
          font-family: var(--font-mono);
          font-size: 0.68rem;
          background: rgba(255, 255, 255, 0.1);
          padding: 1px 6px;
          border-radius: var(--radius-full);
          margin-left: 2px;
        }

        .tab-btn.active .tab-count {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </motion.div>
  );
}
