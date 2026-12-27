import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import ApiKeyGate from './components/ApiKeyGate';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import CampaignDetail from './pages/CampaignDetail';
import GuardrailManager from './pages/GuardrailManager';

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ApiKeyGate>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/campaign/:id" element={<CampaignDetail />} />
              <Route path="/guardrails" element={<GuardrailManager />} />
            </Routes>
          </Layout>
        </ApiKeyGate>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;

