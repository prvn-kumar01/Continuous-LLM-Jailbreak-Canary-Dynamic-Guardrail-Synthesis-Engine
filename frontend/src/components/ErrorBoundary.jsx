import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary-card">
            <div className="error-icon-container">
              <AlertTriangle size={36} />
              <div className="error-icon-ring" />
            </div>
            <h2>Something went wrong</h2>
            <p className="error-subtitle">An unexpected error occurred in the application</p>
            <div className="error-message">
              {this.state.error?.message || 'Unknown error'}
            </div>
            <button className="btn btn-primary" onClick={this.handleReset}>
              <RefreshCw size={15} />
              Try Again
            </button>
          </div>

          <style>{`
            .error-boundary {
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 60vh;
              padding: 40px;
            }

            .error-boundary-card {
              text-align: center;
              max-width: 460px;
              background: var(--bg-card);
              backdrop-filter: blur(20px);
              border: 1px solid var(--border-glass);
              border-radius: var(--radius-xl);
              padding: 48px 40px;
              box-shadow: var(--shadow-lg);
              position: relative;
              overflow: hidden;
            }

            .error-boundary-card::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              height: 3px;
              background: linear-gradient(90deg, var(--color-vulnerable), var(--color-warning));
            }

            .error-icon-container {
              width: 72px;
              height: 72px;
              border-radius: var(--radius-lg);
              background: var(--color-vulnerable-bg);
              display: flex;
              align-items: center;
              justify-content: center;
              color: var(--color-vulnerable);
              margin: 0 auto 24px;
              position: relative;
            }

            .error-icon-ring {
              position: absolute;
              inset: -4px;
              border-radius: var(--radius-lg);
              border: 1px solid rgba(255, 77, 106, 0.2);
              animation: ringPulse 3s ease-in-out infinite;
            }

            @keyframes ringPulse {
              0%, 100% { opacity: 0.3; transform: scale(1); }
              50% { opacity: 0.6; transform: scale(1.06); }
            }

            .error-boundary-card h2 {
              font-family: var(--font-heading);
              font-size: 1.4rem;
              font-weight: 700;
              color: var(--text-heading);
              margin-bottom: 6px;
            }

            .error-subtitle {
              font-size: 0.88rem;
              color: var(--text-secondary);
              margin-bottom: 20px;
            }

            .error-message {
              font-size: 0.82rem;
              color: var(--text-secondary);
              margin-bottom: 28px;
              font-family: var(--font-mono);
              background: rgba(4, 6, 14, 0.5);
              padding: 14px 18px;
              border-radius: var(--radius-sm);
              border: 1px solid rgba(255, 77, 106, 0.1);
              word-break: break-word;
              text-align: left;
              line-height: 1.6;
            }
          `}</style>
        </div>
      );
    }

    return this.props.children;
  }
}
