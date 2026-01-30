import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAtom } from 'jotai';
import { accessTokenAtom } from '../store/authAtoms';
import { userStatsService, type UserStats } from '../services/userStatsService';

interface StatsContextType {
  stats: UserStats | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  refreshStats: () => Promise<void>;
}

const StatsContext = createContext<StatsContextType | undefined>(undefined);

export const StatsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accessToken] = useAtom(accessTokenAtom);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);

  const fetchStats = async () => {
    if (!accessToken) {
      console.log('StatsContext: No access token, skipping fetch');
      setIsLoading(false);
      return;
    }

    // Prevent multiple simultaneous fetches
    if (isFetching) {
      console.log('StatsContext: Already fetching, skipping duplicate request');
      return;
    }

    console.log('StatsContext: Fetching stats...');
    try {
      setIsFetching(true);
      setIsLoading(true);
      setError(null);
      
      // Set a timeout to prevent hanging on database issues
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 5000)
      );
      
      const statsPromise = userStatsService.getUserStats(accessToken);
      
      const response = await Promise.race([statsPromise, timeoutPromise]) as any;
      
      if (response.success && response.stats) {
        console.log('StatsContext: Stats fetched successfully', response.stats);
        setStats(response.stats);
      } else {
        console.warn('StatsContext: Using default stats due to response:', response.message);
        // Set default stats instead of showing error for better UX
        setStats({
          streakCount: 0,
          bestStreak: 0,
          totalTestsTaken: 0,
          attendanceDays: [],
          thisMonthAttendance: 0,
          averageScore: 0,
          todaysAverageScore: 0,
          todaysTestCount: 0,
          totalTestsCompleted: 0,
          testHistory: [],
          subjectPerformance: {}
        });
      }
    } catch (err) {
      console.warn('StatsContext: Using default stats due to error:', err);
      // Set default stats for better UX instead of showing error
      setStats({
        streakCount: 0,
        bestStreak: 0,
        totalTestsTaken: 0,
        attendanceDays: [],
        thisMonthAttendance: 0,
        averageScore: 0,
        todaysAverageScore: 0,
        todaysTestCount: 0,
        totalTestsCompleted: 0,
        testHistory: [],
        subjectPerformance: {}
      });
    } finally {
      setIsFetching(false);
      setIsLoading(false);
      console.log('StatsContext: Fetch completed');
    }
  };

  useEffect(() => {
    console.log('StatsContext: Access token changed, fetching stats');
    fetchStats();
  }, [accessToken]);

  const refreshStats = async () => {
    await fetchStats();
  };

  const value: StatsContextType = {
    stats,
    isLoading,
    error,
    refetch: fetchStats,
    refreshStats,
  };

  return (
    <StatsContext.Provider value={value}>
      {children}
    </StatsContext.Provider>
  );
};

export const useStats = (): StatsContextType => {
  const context = useContext(StatsContext);
  if (context === undefined) {
    throw new Error('useStats must be used within a StatsProvider');
  }
  return context;
};