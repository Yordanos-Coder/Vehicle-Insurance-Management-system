import { useState, useEffect, useCallback } from 'react';

const useSystemStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSystemStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${API_BASE}/system/statistics`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setStats(data.data);
      } else {
        throw new Error(data.error_msg || 'Failed to fetch statistics');
      }
    } catch (err) {
      console.error('Error fetching system statistics:', err);
      setError(err.message);
      
      // Fallback to default stats if API fails
      setStats({
        mainStats: {
          happyCustomers: '1,000+',
          vehiclesInsured: '2,500+',
          claimsProcessed: '500+',
          customerSatisfaction: '98.5%'
        },
        users: {
          total: 1000,
          active: 950,
          customers: 900
        },
        contracts: {
          total: 2500,
          active: 2200
        },
        accidents: {
          approved: 500
        }
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSystemStats();
  }, [fetchSystemStats]);

  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M+';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(0) + 'K+';
    } else {
      return num.toString() + '+';
    }
  };

  const getFormattedStats = () => {
    if (!stats) return null;

    return {
      happyCustomers: formatNumber(stats.users?.customers || 0),
      vehiclesInsured: formatNumber(stats.contracts?.active || 0),
      claimsProcessed: formatNumber(stats.accidents?.approved || 0),
      customerSatisfaction: stats.mainStats?.customerSatisfaction || '99.5%'
    };
  };

  return {
    stats,
    formattedStats: getFormattedStats(),
    loading,
    error,
    refetch: fetchSystemStats
  };
};

export default useSystemStats;
