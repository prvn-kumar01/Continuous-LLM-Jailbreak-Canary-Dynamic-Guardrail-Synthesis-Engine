import { NavLink, useLocation } from 'react-router-dom';
import {
  Shield,
  BarChart3,
  Swords,
  Lock,
  Activity,
  Zap,
} from 'lucide-react';

export default function Sidebar() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: BarChart3 },
    { path: '/guardrails', label: 'Guardrails', icon: Lock },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Shield size={22} />
        </div>
        <div className="brand-text">
          <span className="brand-name">Canary Engine</span>
          <span className="brand-subtitle">AI Security</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-status">
          <Activity size={14} />
          <span>System Active</span>
        </div>
        <div className="sidebar-version">v1.0.0</div>
      </div>

      <style>{`
        .sidebar {
          position: fixed;
          top: 0;
          left: 0;
          width: var(--sidebar-width);
          height: 100vh;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          z-index: 100;
          overflow-y: auto;
        }

        .sidebar-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 20px 20px 24px;
          border-bottom: 1px solid var(--border-color);
        }

        .brand-icon {
          width: 38px;
          height: 38px;
          border-radius: var(--radius-sm);
          background: linear-gradient(135deg, var(--accent-primary), #5b3fcc);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 0 16px var(--accent-primary-glow);
        }

        .brand-name {
          font-weight: 700;
          font-size: 1rem;
          color: var(--text-primary);
          display: block;
          letter-spacing: -0.02em;
        }

        .brand-subtitle {
          font-size: 0.7rem;
          color: var(--text-muted);
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .sidebar-nav {
          flex: 1;
          padding: 16px 12px;
        }

        .nav-section-label {
          font-size: 0.65rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.1em;
          padding: 0 10px;
          margin-bottom: 8px;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 0.875rem;
          font-weight: 500;
          transition: all var(--transition-fast);
          text-decoration: none;
          margin-bottom: 2px;
        }

        .nav-item:hover {
          background: var(--bg-tertiary);
          color: var(--text-primary);
        }

        .nav-item-active {
          background: rgba(124, 92, 255, 0.12) !important;
          color: var(--accent-primary) !important;
        }

        .nav-item-active::before {
          content: '';
          position: absolute;
          left: 0;
          width: 3px;
          height: 24px;
          background: var(--accent-primary);
          border-radius: 0 3px 3px 0;
        }

        .sidebar-footer {
          padding: 16px 20px;
          border-top: 1px solid var(--border-color);
        }

        .sidebar-status {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          color: var(--color-secure);
        }

        .sidebar-version {
          font-size: 0.7rem;
          color: var(--text-muted);
          margin-top: 4px;
          font-family: var(--font-mono);
        }

        @media (max-width: 1024px) {
          .sidebar { display: none; }
        }
      `}</style>
    </aside>
  );
}
