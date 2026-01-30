const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface TestHistoryItem {
  id: string;
  title: string;
  completedAt: string;
  score: number;
  category?: string;
  topic?: string;
  difficulty?: string;
  timeTaken?: number;
  correctAnswers?: number;
  totalQuestions?: number;
}

export interface SubjectPerformance {
  [subject: string]: {
    scores: number[];
    count: number;
  };
}

export interface DifficultyPerformance {
  [difficulty: string]: {
    averageScore: number;
    testCount: number;
  };
}

export interface RecentActivity {
  testsCompleted: number;
  averageScore: number;
  timeSpent: number;
}

export interface UserStats {
  // Basic stats
  streakCount: number;
  bestStreak: number;
  totalTestsTaken: number;
  attendanceDays: Date[];
  thisMonthAttendance: number;
  averageScore: number;
  todaysAverageScore?: number;
  todaysTestCount?: number;
  totalTestsCompleted: number;
  testHistory: TestHistoryItem[];
  
  // Advanced calculated metrics
  passRate?: number;
  excellentCount?: number;
  improvementTrend?: number;
  totalTimeSpent?: number;
  averageTimePerTest?: number;
  subjectPerformance?: SubjectPerformance;
  recentActivity?: RecentActivity;
  difficultyPerformance?: DifficultyPerformance;
}

export interface UserStatsResponse {
  success: boolean;
  stats?: UserStats;
  message?: string;
}

class UserStatsService {
  async getUserStats(accessToken: string): Promise<UserStatsResponse> {
    try {
      // Add timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
      
      const response = await fetch(`${API_BASE_URL}/auth/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch user statistics');
      }

      // Convert date strings back to Date objects
      if (data.stats?.attendanceDays) {
        data.stats.attendanceDays = data.stats.attendanceDays.map((dateStr: string) => new Date(dateStr));
      }

      return data;
    } catch (error) {
      console.warn('Stats service error:', error);
      
      // Return default stats for better UX
      return {
        success: true,
        stats: {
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
        }
      };
    }
  }
}

export const userStatsService = new UserStatsService();