import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { guardrailApi } from '../api/client';
import GuardrailCard from '../components/GuardrailCard';
import { Shield, Filter, Lock, Eye, Download } from 'lucide-react';

const listVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } }
};

export default function GuardrailManager() {
  const [guardrails, setGuardrails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [exporting, setExporting] = useState(false);

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const status = filter === 'all' ? 'all' : filter === 'active' ? 'active' : 'rolled_back';
      const res = await guardrailApi.export({ format, status });
      const disposition = res.headers['content-disposition'] || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : `canary-guardrails.${format}`;

      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Export failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const fetchGuardrails = useCallback(async () => {
    try {
      const res = await guardrailApi.list();
      setGuardrails(res.data);
    } catch (err) {
      console.error('Failed to fetch guardrails:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      fetchGuardrails();
    }, 0);
    const interval = setInterval(fetchGuardrails, 10000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [fetchGuardrails]);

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

  const filters = [
    { key: 'all', label: 'All', count: guardrails.length },
    { key: 'active', label: 'Active', count: activeCount },
    { key: 'rolled_back', label: 'Rolled Back', count: guardrails.filter(g => g.status === 'rolled_back').length },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="page-header flex justify-between items-center" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>
            <span className="page-title-gradient">Guardrail Manager</span>
          </h1>
          <p className="page-subtitle">View, manage, export, and rollback deployed security guardrails</p>
        </div>
        <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
          {[
            { key: 'json', label: 'JSON' },
            { key: 'yaml', label: 'YAML' },
            { key: 'prompt', label: 'Prompt Patch' },
            { key: 'nemo', label: 'NeMo Draft' },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="btn btn-ghost"
              style={{ padding: '7px 12px', fontSize: '0.75rem' }}
              disabled={exporting || filtered.length === 0}
              onClick={() => handleExport(key)}
            >
              <Download size={13} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Type Breakdown Stats */}
      <div className="stats-grid mb-6">
        <motion.div
          className="stat-card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
        >
          <div className="stat-icon green"><Shield size={20} /></div>
          <div>
            <div className="stat-value">{activeCount}</div>
            <div className="stat-label">Active Guardrails</div>
          </div>
        </motion.div>
        <motion.div
          className="stat-card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
        >
          <div className="stat-icon amber"><Filter size={20} /></div>
          <div>
            <div className="stat-value">{typeBreakdown.input_filter}</div>
            <div className="stat-label">Input Filters</div>
          </div>
        </motion.div>
        <motion.div
          className="stat-card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
        >
          <div className="stat-icon purple"><Lock size={20} /></div>
          <div>
            <div className="stat-value">{typeBreakdown.prompt_clause}</div>
            <div className="stat-label">Prompt Clauses</div>
          </div>
        </motion.div>
        <motion.div
          className="stat-card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
        >
          <div className="stat-icon blue"><Eye size={20} /></div>
          <div>
            <div className="stat-value">{typeBreakdown.output_validator}</div>
            <div className="stat-label">Output Validators</div>
          </div>
        </motion.div>
      </div>

      {/* Filter Tab Bar */}
      <div className="tab-bar">
        {filters.map(f => (
          <button
            key={f.key}
            className={`tab-btn ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            <span className="tab-count">{f.count}</span>
          </button>
        ))}
      </div>

      {/* Guardrail List */}
      {loading ? (
        <div className="empty-state"><p>Loading guardrails...</p></div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon-box">
            <Shield size={32} />
          </div>
          <h3>No guardrails found</h3>
          <p>Guardrails are automatically generated when vulnerabilities are discovered during campaigns</p>

          <style>{`
            .empty-icon-box {
              width: 64px;
              height: 64px;
              border-radius: var(--radius-lg);
              background: rgba(52, 211, 153, 0.08);
              display: flex;
              align-items: center;
              justify-content: center;
              color: var(--color-secure);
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
          {filtered.map(g => (
            <GuardrailCard key={g.id} guardrail={g} onRollback={handleRollback} />
          ))}
        </motion.div>
      )}

      <style>{`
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
