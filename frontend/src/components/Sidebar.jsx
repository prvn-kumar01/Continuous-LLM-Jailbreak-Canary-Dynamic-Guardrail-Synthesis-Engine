import { NavLink } from 'react-router-dom';
import {
  Shield,
  BarChart3,
  Lock,
  Zap,
  ExternalLink,
  LogOut,
} from 'lucide-react';
import { getStoredApiKey, clearStoredApiKey } from '../api/client';

export default function Sidebar({ mobileOpen, onClose }) {
  const navItems = [
    { path: '/', label: 'Dashboard', icon: BarChart3, description: 'Overview & campaigns' },
    { path: '/guardrails', label: 'Guardrails', icon: Lock, description: 'Defense rules' },
  ];

  return (
    <aside className={`sidebar ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Shield size={20} />
          <div className="brand-icon-ring" />
        </div>
        <div className="brand-text">
          <span className="brand-name">Canary Engine</span>
          <span className="brand-subtitle">AI Security Platform</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.map(({ path, label, icon: Icon, description }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onClose}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
          >
            <div className="nav-item-icon">
              <Icon size={18} />
            </div>
            <div className="nav-item-text">
              <span className="nav-item-label">{label}</span>
              <span className="nav-item-desc">{description}</span>
            </div>
          </NavLink>
        ))}

        <div className="nav-section-label" style={{ marginTop: 28 }}>Quick Info</div>
        <div className="sidebar-info-card">
          <Zap size={14} className="sidebar-info-icon" />
          <div>
            <div className="sidebar-info-title">Red vs Blue</div>
            <div className="sidebar-info-desc">AI teams battle in real-time to find and patch LLM vulnerabilities</div>
          </div>
        </div>
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-status">
          <span className="status-dot" />
          <span>System Online</span>
        </div>
        <div className="sidebar-footer-row">
          <span className="sidebar-version">v1.0.0</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {getStoredApiKey() && (
              <button
                type="button"
                className="sidebar-link"
                title="Clear stored API key"
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                onClick={() => {
                  clearStoredApiKey();
                  window.location.reload();
                }}
              >
                <LogOut size={12} />
              </button>
            )}
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="sidebar-link"
            >
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>

      <style>{`
        .sidebar {
          position: fixed;
          top: 0;
          left: 0;
          width: var(--sidebar-width);
          height: 100vh;
          background: var(--bg-glass-strong);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-right: 1px solid var(--border-glass);
          display: flex;
          flex-direction: column;
          z-index: 100;
          overflow-y: auto;
          overflow-x: hidden;
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        /* ── Brand ── */
        .sidebar-brand {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 24px 22px 28px;
          border-bottom: 1px solid var(--border-glass);
          position: relative;
        }

        .sidebar-brand::after {
          content: '';
          position: absolute;
          bottom: -1px;
          left: 22px;
          right: 22px;
          height: 1px;
          background: linear-gradient(90deg, var(--accent-primary), var(--accent-secondary), transparent);
          opacity: 0.3;
        }

        .brand-icon {
          width: 42px;
          height: 42px;
          border-radius: var(--radius-md);
          background: linear-gradient(135deg, var(--accent-primary), #6d28d9);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          position: relative;
          box-shadow: 0 0 24px rgba(139, 92, 246, 0.3);
          flex-shrink: 0;
        }

        .brand-icon-ring {
          position: absolute;
          inset: -3px;
          border-radius: var(--radius-md);
          border: 1px solid rgba(139, 92, 246, 0.3);
          animation: ringPulse 3s ease-in-out infinite;
        }

        @keyframes ringPulse {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.05); }
        }

        .brand-name {
          font-family: var(--font-heading);
          font-weight: 800;
          font-size: 1.05rem;
          color: var(--text-heading);
          display: block;
          letter-spacing: -0.02em;
        }

        .brand-subtitle {
          font-size: 0.65rem;
          color: var(--text-muted);
          letter-spacing: 0.08em;
          text-transform: uppercase;
          font-weight: 500;
        }

        /* ── Navigation ── */
        .sidebar-nav {
          flex: 1;
          padding: 20px 14px;
        }

        .nav-section-label {
          font-size: 0.6rem;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.12em;
          padding: 0 10px;
          margin-bottom: 10px;
          font-family: var(--font-mono);
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 14px;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 0.875rem;
          font-weight: 500;
          transition: all var(--transition-fast);
          text-decoration: none;
          margin-bottom: 4px;
          position: relative;
          border: 1px solid transparent;
        }

        .nav-item:hover {
          background: rgba(139, 92, 246, 0.06);
          color: var(--text-primary);
          border-color: var(--border-glass);
        }

        .nav-item-icon {
          width: 34px;
          height: 34px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(139, 92, 246, 0.05);
          transition: all var(--transition-fast);
          flex-shrink: 0;
        }

        .nav-item:hover .nav-item-icon {
          background: rgba(139, 92, 246, 0.1);
        }

        .nav-item-active {
          background: rgba(139, 92, 246, 0.1) !important;
          color: var(--accent-primary-light) !important;
          border-color: rgba(139, 92, 246, 0.15) !important;
        }

        .nav-item-active .nav-item-icon {
          background: linear-gradient(135deg, rgba(139, 92, 246, 0.25), rgba(139, 92, 246, 0.1)) !important;
          color: var(--accent-primary-light);
          box-shadow: 0 0 12px rgba(139, 92, 246, 0.15);
        }

        .nav-item-active::before {
          content: '';
          position: absolute;
          left: -14px;
          top: 50%;
          transform: translateY(-50%);
          width: 3px;
          height: 24px;
          background: linear-gradient(180deg, var(--accent-primary), var(--accent-secondary));
          border-radius: 0 3px 3px 0;
          box-shadow: 0 0 8px rgba(139, 92, 246, 0.4);
        }

        .nav-item-text {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .nav-item-label {
          font-weight: 600;
          font-size: 0.85rem;
          line-height: 1.2;
        }

        .nav-item-desc {
          font-size: 0.68rem;
          color: var(--text-muted);
          font-weight: 400;
          margin-top: 1px;
        }

        /* ── Info Card ── */
        .sidebar-info-card {
          display: flex;
          gap: 10px;
          padding: 14px;
          background: rgba(139, 92, 246, 0.04);
          border: 1px solid rgba(139, 92, 246, 0.08);
          border-radius: var(--radius-sm);
          margin-top: 8px;
        }

        .sidebar-info-icon {
          color: var(--accent-secondary);
          flex-shrink: 0;
          margin-top: 1px;
        }

        .sidebar-info-title {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 2px;
        }

        .sidebar-info-desc {
          font-size: 0.68rem;
          color: var(--text-muted);
          line-height: 1.5;
        }

        /* ── Footer ── */
        .sidebar-footer {
          padding: 18px 22px;
          border-top: 1px solid var(--border-glass);
          position: relative;
        }

        .sidebar-footer::before {
          content: '';
          position: absolute;
          top: -1px;
          left: 22px;
          right: 22px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(139, 92, 246, 0.1), transparent);
        }

        .sidebar-status {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.75rem;
          color: var(--color-secure);
          font-weight: 500;
        }

        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--color-secure);
          box-shadow: 0 0 8px var(--color-secure-glow);
          animation: pulse 2s ease-in-out infinite;
        }

        .sidebar-footer-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 6px;
        }

        .sidebar-version {
          font-size: 0.68rem;
          color: var(--text-muted);
          font-family: var(--font-mono);
        }

        .sidebar-link {
          color: var(--text-muted);
          transition: color var(--transition-fast);
        }

        .sidebar-link:hover {
          color: var(--accent-primary-light);
        }

        /* ── Mobile ── */
        @media (max-width: 1024px) {
          .sidebar {
            transform: translateX(-100%);
          }
          .sidebar-mobile-open {
            transform: translateX(0);
            box-shadow: 20px 0 60px rgba(0, 0, 0, 0.5);
          }
        }
      `}</style>
    </aside>
  );
}
