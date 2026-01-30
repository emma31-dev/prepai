import { useStats } from '../contexts/StatsContext';

export const useStatsRefresh = () => {
  const { refreshStats } = useStats();
  
  return {
    refreshStats,
  };
};