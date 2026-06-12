import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
  Clock,
  Target,
  StopCircle,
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

  const fetchData = async () => {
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
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, [id]);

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

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button className="btn btn-ghost" onClick={() => navigate('/')} style={{ padding: '8px' }}>
          <ArrowLeft size={18} />
        </button>
        <div style={{ flex: 1 }}>
          <div className="flex items-center gap-3">
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{campaign.name}</h1>
            <span className={`badge badge-${campaign.status}`}>{campaign.status}</span>
          </div>
          <p className="text-sm text-secondary mt-2">
            Round {campaign.current_round} / {campaign.max_rounds} • {campaign.total_attacks} attacks
          </p>
        </div>
        {campaign.status === 'running' && (
          <button className="btn btn-danger" onClick={handleStop}>
            <StopCircle size={16} /> Stop Campaign
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="severity-bar mb-6" style={{ height: '6px' }}>
        <div className="severity-bar-fill" style={{
          width: `${progress}%`,
          background: campaign.status === 'running'
            ? 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))'
            : 'var(--color-secure)',
          transition: 'width 0.5s ease',
        }} />
      </div>

      {/* Stats Row */}
      <div className="stats-grid mb-6">
        <div className="stat-card">
          <div className="stat-icon purple"><Target size={20} /></div>
          <div>
            <div className="stat-value">{campaign.current_round}</div>
            <div className="stat-label">Current Round</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><Swords size={20} /></div>
          <div>
            <div className="stat-value">{campaign.total_attacks}</div>
            <div className="stat-label">Total Attacks</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red"><ShieldAlert size={20} /></div>
          <div>
            <div className="stat-value">{campaign.vulnerabilities_found}</div>
            <div className="stat-label">Vulnerabilities</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><Shield size={20} /></div>
          <div>
            <div className="stat-value">{campaign.guardrails_deployed}</div>
            <div className="stat-label">Guardrails</div>
          </div>
        </div>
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

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {['attacks', 'guardrails', 'live'].map(tab => (
          <button
            key={tab}
            className={`btn ${activeTab === tab ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveTab(tab)}
            style={{ textTransform: 'capitalize' }}
          >
            {tab === 'attacks' && <Swords size={14} />}
            {tab === 'guardrails' && <Shield size={14} />}
            {tab === 'live' && <Clock size={14} />}
            {tab} {tab === 'attacks' ? `(${attacks.length})` : tab === 'guardrails' ? `(${guardrails.length})` : ''}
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
            <div className="flex flex-col gap-3">
              {guardrails.map(g => (
                <GuardrailCard key={g.id} guardrail={g} />
              ))}
            </div>
          )
        )}
        {activeTab === 'live' && (
          <LiveFeed events={events} />
        )}
      </div>
    </div>
  );
}
