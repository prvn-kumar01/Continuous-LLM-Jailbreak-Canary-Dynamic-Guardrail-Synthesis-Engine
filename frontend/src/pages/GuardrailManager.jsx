import { useState, useEffect } from 'react';
import { guardrailApi } from '../api/client';
import GuardrailCard from '../components/GuardrailCard';
import { Shield, Filter, Lock, Eye } from 'lucide-react';

export default function GuardrailManager() {
  const [guardrails, setGuardrails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, active, rolled_back

  const fetchGuardrails = async () => {
    try {
      const res = await guardrailApi.list();
      setGuardrails(res.data);
    } catch (err) {
      console.error('Failed to fetch guardrails:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuardrails();
    const interval = setInterval(fetchGuardrails, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleRollback = async (id) => {
    if (!confirm('Are you sure you want to rollback this guardrail?')) return;
    try {
      await guardrailApi.rollback(id);
      fetchGuardrails();
    } catch (err) {
      alert(`Rollback failed: ${err.response?.data?.detail || err.message}`);
    }
  };

  const filtered = guardrails.filter(g => {
    if (filter === 'active') return ['deployed', 'verified'].includes(g.status);
    if (filter === 'rolled_back') return g.status === 'rolled_back';
    return true;
  });

  const activeCount = guardrails.filter(g => ['deployed', 'verified'].includes(g.status)).length;
  const typeBreakdown = {
    input_filter: guardrails.filter(g => g.guardrail_type === 'input_filter').length,
    prompt_clause: guardrails.filter(g => g.guardrail_type === 'prompt_clause').length,
    output_validator: guardrails.filter(g => g.guardrail_type === 'output_validator').length,
  };

  return (
    <div>
      <div className="page-header">
        <h1>Guardrail Manager</h1>
        <p>View, manage, and rollback deployed security guardrails</p>
      </div>

      {/* Type Breakdown Stats */}
      <div className="stats-grid mb-6">
        <div className="stat-card">
          <div className="stat-icon green"><Shield size={20} /></div>
          <div>
            <div className="stat-value">{activeCount}</div>
            <div className="stat-label">Active Guardrails</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><Filter size={20} /></div>
          <div>
            <div className="stat-value">{typeBreakdown.input_filter}</div>
            <div className="stat-label">Input Filters</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Lock size={20} /></div>
          <div>
            <div className="stat-value">{typeBreakdown.prompt_clause}</div>
            <div className="stat-label">Prompt Clauses</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><Eye size={20} /></div>
          <div>
            <div className="stat-value">{typeBreakdown.output_validator}</div>
            <div className="stat-label">Output Validators</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4">
        {['all', 'active', 'rolled_back'].map(f => (
          <button
            key={f}
            className={`btn ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter(f)}
            style={{ textTransform: 'capitalize' }}
          >
            {f.replace('_', ' ')} ({f === 'all' ? guardrails.length : filtered.length})
          </button>
        ))}
      </div>

      {/* Guardrail List */}
      {loading ? (
        <div className="empty-state"><p>Loading guardrails...</p></div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <Shield size={48} />
          <h3>No guardrails found</h3>
          <p>Guardrails are automatically generated when vulnerabilities are discovered during campaigns</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map(g => (
            <GuardrailCard key={g.id} guardrail={g} onRollback={handleRollback} />
          ))}
        </div>
      )}
    </div>
  );
}
