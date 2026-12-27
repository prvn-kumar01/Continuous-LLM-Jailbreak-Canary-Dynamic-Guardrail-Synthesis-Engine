import { useState, useEffect, useCallback } from 'react';
import { campaignApi } from '../api/client';

export function useCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCampaigns = useCallback(async () => {
    try {
      const [campaignRes, statsRes] = await Promise.all([
        campaignApi.list(),
        campaignApi.getStats(),
      ]);
      setCampaigns(campaignRes.data);
      setStats(statsRes.data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to fetch campaigns');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      fetchCampaigns();
    }, 0);
    // Poll every 5 seconds for active campaigns
    const interval = setInterval(fetchCampaigns, 5000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [fetchCampaigns]);

  const createCampaign = useCallback(async (data) => {
    const res = await campaignApi.create(data);
    await fetchCampaigns();
    return res.data;
  }, [fetchCampaigns]);

  const stopCampaign = useCallback(async (id) => {
    await campaignApi.stop(id);
    await fetchCampaigns();
  }, [fetchCampaigns]);

  return {
    campaigns,
    stats,
    loading,
    error,
    createCampaign,
    stopCampaign,
    refresh: fetchCampaigns,
  };
}
