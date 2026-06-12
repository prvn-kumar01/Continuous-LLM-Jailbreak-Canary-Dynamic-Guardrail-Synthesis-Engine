import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import CampaignDetail from './pages/CampaignDetail';
import GuardrailManager from './pages/GuardrailManager';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/campaign/:id" element={<CampaignDetail />} />
          <Route path="/guardrails" element={<GuardrailManager />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
