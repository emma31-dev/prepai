import { useAtom } from "jotai";
import { useNavigate } from "react-router-dom";
import { userAtom } from "../../store/authAtoms";
import { useStats } from "../../contexts/StatsContext";
import { useThemeColors } from "../../hooks/useTheme";
import { SkeletonLoader } from "../common";
import AttendanceCalendar from "./AttendanceCalendar";

const HomeContent = () => {
  const [user] = useAtom(userAtom);
  const navigate = useNavigate();
  const { stats, isLoading, error } = useStats();
  const colors = useThemeColors();
  
  // Handle "Go to Latest Test" button click
  const handleGoToLatestTest = () => {
    const testHistory = stats?.testHistory || [];
    
    if (testHistory.length === 0) {
      // No tests available, navigate to History tab to show empty state
      navigate('/dashboard/history');
    } else {
      // Navigate to history tab to show the latest test
      // In the future, this could navigate to a specific test review page
      navigate('/dashboard/history');
    }
  };

  // Get first name for greeting
  const firstName = user?.fullName?.split(' ')[0] || 'User';
  
  // Generate personalized welcome message based on user activity
  const getPersonalizedMessage = () => {
    const totalTests = stats?.testHistory?.length || 0;
    const streak = stats?.streakCount || 0;
    const averageScore = stats?.averageScore || 0;
    const thisWeekTests = stats?.thisMonthAttendance || 0; // Using monthly as proxy for weekly
    
    // New user - no tests yet
    if (totalTests === 0) {
      return {
        badge: "GET STARTED",
        message: "Ready to begin your learning journey? Take your first quiz and start building your knowledge base today!"
      };
    }
    
    // Inactive user - has tests but no recent activity
    if (totalTests > 0 && streak === 0 && thisWeekTests === 0) {
      return {
        badge: "WELCOME BACK",
        message: `We missed you! You've completed ${totalTests} test${totalTests > 1 ? 's' : ''} so far. Let's get back on track and continue your progress!`
      };
    }
    
    // Active user with streak
    if (streak >= 7) {
      if (averageScore >= 80) {
        return {
          badge: "OUTSTANDING",
          message: `Amazing ${streak}-day streak! With an ${averageScore}% average, you're crushing it. Keep this momentum going!`
        };
      } else if (averageScore >= 60) {
        return {
          badge: "KEEP GOING",
          message: `Impressive ${streak}-day streak! You're building great habits. Focus on improving that ${averageScore}% average!`
        };
      } else {
        return {
          badge: "STAY CONSISTENT",
          message: `${streak} days strong! Consistency is key. Keep practicing to boost your ${averageScore}% average score!`
        };
      }
    }
    
    // Active user with good performance
    if (averageScore >= 85) {
      return {
        badge: "EXCELLENT WORK",
        message: `Outstanding ${averageScore}% average across ${totalTests} test${totalTests > 1 ? 's' : ''}! You're mastering the material. Keep it up!`
      };
    }
    
    // Active user with moderate performance
    if (averageScore >= 70) {
      return {
        badge: "GOOD PROGRESS",
        message: `You're doing well with a ${averageScore}% average! ${thisWeekTests > 0 ? `${thisWeekTests} test${thisWeekTests > 1 ? 's' : ''} this month.` : ''} Keep practicing to reach excellence!`
      };
    }
    
    // Active user needing improvement
    if (averageScore >= 50) {
      return {
        badge: "KEEP PRACTICING",
        message: `You've completed ${totalTests} test${totalTests > 1 ? 's' : ''}. With focused practice, you can improve your ${averageScore}% average. You've got this!`
      };
    }
    
    // User struggling but trying
    return {
      badge: "NEVER GIVE UP",
      message: `Every expert was once a beginner. You've taken ${totalTests} test${totalTests > 1 ? 's' : ''}. Keep learning, keep growing!`
    };
  };
  
  const welcomeMessage = getPersonalizedMessage();
  
  // Use real test history data with fallback
  const recentActivity = stats?.testHistory?.slice(0, 3).map((test, index) => ({
    id: index + 1,
    title: test.title,
    time: formatTimeAgo(test.completedAt),
    questions: 20, // Default since we don't store question count in test results
    score: test.score,
    status: test.score >= 70 ? "exceeded" : test.score >= 60 ? "at-target" : "below",
    icon: getSubjectIcon(test.title),
    color: getScoreColor(test.score),
  })) || [];

  // Calculate subject mastery from backend stats
  const subjectMastery = calculateSubjectMastery();

  // Helper functions
  function formatTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    if (diffInHours < 48) return 'Yesterday';
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  }

  function getSubjectIcon(title: string): string {
    const titleLower = title.toLowerCase();
    if (titleLower.includes('math') || titleLower.includes('algebra') || titleLower.includes('calculus')) return "math";
    if (titleLower.includes('english') || titleLower.includes('literature') || titleLower.includes('writing')) return "book";
    if (titleLower.includes('science') || titleLower.includes('physics') || titleLower.includes('chemistry') || titleLower.includes('biology')) return "science";
    if (titleLower.includes('history') || titleLower.includes('geography')) return "history";
    return "book";
  }

  function getScoreColor(score: number): string {
    if (score >= 90) return "#16a34a";
    if (score >= 80) return "#2563eb";
    if (score >= 70) return "#f59e0b";
    if (score >= 60) return "#ea580c";
    return "#dc2626";
  }

  function calculateSubjectMastery(): Array<{subject: string, progress: number, color: string}> {
    // Use backend-calculated subject performance data if available
    const subjectPerformance = stats?.subjectPerformance;
    
    // Debug: Log the subject performance data
    console.log('Subject Performance Data:', subjectPerformance);
    console.log('Test History:', stats?.testHistory?.slice(0, 3));
    
    if (!subjectPerformance || Object.keys(subjectPerformance).length === 0) {
      console.log('No subject performance data available, returning default values');
      return [
        { subject: "Mathematics", progress: 0, color: "#581c87" },
        { subject: "English", progress: 0, color: "#ea580c" },
        { subject: "Science", progress: 0, color: "#2563eb" },
        { subject: "History", progress: 0, color: "#16a34a" },
      ];
    }

    // Map backend categories to display names and colors (with variations)
    const subjectMapping = {
      'math': { name: "Mathematics", color: "#581c87" },
      'mathematics': { name: "Mathematics", color: "#581c87" },
      'maths': { name: "Mathematics", color: "#581c87" },
      'algebra': { name: "Mathematics", color: "#581c87" },
      'calculus': { name: "Mathematics", color: "#581c87" },
      'geometry': { name: "Mathematics", color: "#581c87" },
      'english': { name: "English", color: "#ea580c" },
      'literature': { name: "English", color: "#ea580c" },
      'language': { name: "English", color: "#ea580c" },
      'writing': { name: "English", color: "#ea580c" },
      'science': { name: "Science", color: "#2563eb" },
      'physics': { name: "Science", color: "#2563eb" },
      'chemistry': { name: "Science", color: "#2563eb" },
      'biology': { name: "Science", color: "#2563eb" },
      'history': { name: "History", color: "#16a34a" },
      'geography': { name: "Geography", color: "#16a34a" },
      'other': { name: "Other", color: "#6b7280" },
    };

    // Convert backend data to display format
    const subjectMasteryData: Array<{subject: string, progress: number, color: string}> = [];
    
    // Always show the main subjects, even if no data
    const mainSubjects = ['math', 'mathematics', 'maths', 'english', 'science', 'history'];
    
    // Debug: Log what categories we have in the data
    console.log('Available categories:', Object.keys(subjectPerformance));
    
    mainSubjects.forEach(category => {
      const mapping = subjectMapping[category as keyof typeof subjectMapping];
      const performance = subjectPerformance[category];
      
      if (performance && performance.scores.length > 0) {
        const averageScore = Math.round(
          performance.scores.reduce((sum, score) => sum + score, 0) / performance.scores.length
        );
        
        // Debug: Log what we're adding
        console.log(`Adding ${mapping.name}: ${averageScore}% from category ${category}`);
        
        // Check if we already have this subject (to avoid duplicates)
        const existingIndex = subjectMasteryData.findIndex(item => item.subject === mapping.name);
        if (existingIndex >= 0) {
          // Update existing entry with higher score or combine scores
          const existingScore = subjectMasteryData[existingIndex].progress;
          subjectMasteryData[existingIndex].progress = Math.max(existingScore, averageScore);
        } else {
          subjectMasteryData.push({
            subject: mapping.name,
            progress: averageScore,
            color: mapping.color
          });
        }
      }
    });
    
    // Ensure we always have the main 4 subjects, even with 0%
    const requiredSubjects = [
      { name: "Mathematics", color: "#581c87" },
      { name: "English", color: "#ea580c" },
      { name: "Science", color: "#2563eb" },
      { name: "History", color: "#16a34a" },
    ];
    
    requiredSubjects.forEach(required => {
      if (!subjectMasteryData.find(item => item.subject === required.name)) {
        subjectMasteryData.push({
          subject: required.name,
          progress: 0,
          color: required.color
        });
      }
    });

    // Add any additional subjects that have data but aren't in main subjects
    Object.entries(subjectPerformance).forEach(([category, performance]) => {
      if (!mainSubjects.includes(category) && performance.scores.length > 0) {
        // Try to find a mapping by partial match
        let mapping = subjectMapping[category as keyof typeof subjectMapping];
        
        if (!mapping) {
          // Try partial matching for categories not in our mapping
          const categoryLower = category.toLowerCase();
          if (categoryLower.includes('math') || categoryLower.includes('algebra') || categoryLower.includes('calculus')) {
            mapping = subjectMapping.math;
          } else if (categoryLower.includes('english') || categoryLower.includes('literature') || categoryLower.includes('language')) {
            mapping = subjectMapping.english;
          } else if (categoryLower.includes('science') || categoryLower.includes('physics') || categoryLower.includes('chemistry') || categoryLower.includes('biology')) {
            mapping = subjectMapping.science;
          } else if (categoryLower.includes('history')) {
            mapping = subjectMapping.history;
          } else if (categoryLower.includes('geography')) {
            mapping = subjectMapping.geography;
          } else {
            mapping = subjectMapping.other;
          }
        }
        
        const averageScore = Math.round(
          performance.scores.reduce((sum, score) => sum + score, 0) / performance.scores.length
        );
        
        console.log(`Adding additional subject ${mapping.name}: ${averageScore}% from category ${category}`);
        
        // Check if we already have this subject
        const existingIndex = subjectMasteryData.findIndex(item => item.subject === mapping.name);
        if (existingIndex >= 0) {
          // Update existing entry with combined average
          const existingScore = subjectMasteryData[existingIndex].progress;
          const existingCount = 1; // We don't track count here, so assume 1
          const newCount = 1;
          const combinedAverage = Math.round(((existingScore * existingCount) + (averageScore * newCount)) / (existingCount + newCount));
          subjectMasteryData[existingIndex].progress = combinedAverage;
        } else {
          subjectMasteryData.push({
            subject: mapping.name,
            progress: averageScore,
            color: mapping.color
          });
        }
      }
    });

    console.log('Final subject mastery data:', subjectMasteryData);
    return subjectMasteryData;
  }

  // Loading state - show elegant skeleton
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Bento Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4 md:gap-6">
          
          {/* Welcome Banner Skeleton */}
          <div className="md:col-span-6 lg:col-span-8">
            <div
              className="rounded-2xl p-6 md:p-8 animate-pulse"
              style={{ background: "linear-gradient(135deg, #581c87 0%, #7c3aed 100%)" }}
            >
              <div className="max-w-lg space-y-4">
                <div className="w-24 h-6 bg-white/20 rounded-full"></div>
                <div className="w-64 h-8 bg-white/20 rounded"></div>
                <div className="w-80 h-4 bg-white/20 rounded"></div>
                <div className="w-32 h-10 bg-white/20 rounded-xl"></div>
              </div>
            </div>
          </div>

          {/* Overall Score Skeleton */}
          <div className="md:col-span-3 lg:col-span-4">
            <SkeletonLoader variant="stat" />
          </div>

          {/* Quick Actions Skeleton */}
          {[...Array(4)].map((_, i) => (
            <div key={i} className="md:col-span-3 lg:col-span-3">
              <div className="bg-gray-100 rounded-2xl p-6 animate-pulse flex flex-col items-center justify-center gap-3 h-full">
                <div className="w-8 h-8 bg-gray-200 rounded"></div>
                <div className="w-20 h-4 bg-gray-200 rounded"></div>
              </div>
            </div>
          ))}

          {/* Subject Mastery Skeleton */}
          <div className="md:col-span-6 lg:col-span-4">
            <div className="bg-white rounded-2xl p-6 shadow-sm animate-pulse space-y-4">
              <div className="w-32 h-4 bg-gray-200 rounded"></div>
              {[...Array(4)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between">
                    <div className="w-20 h-3 bg-gray-200 rounded"></div>
                    <div className="w-8 h-3 bg-gray-200 rounded"></div>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full"></div>
                </div>
              ))}
            </div>
          </div>

          {/* Streak Card Skeleton */}
          <div className="md:col-span-6 lg:col-span-4">
            <div
              className="rounded-2xl p-6 animate-pulse"
              style={{ background: "linear-gradient(135deg, #ea580c 0%, #f97316 100%)" }}
            >
              <div className="space-y-4">
                <div className="w-24 h-4 bg-white/20 rounded"></div>
                <div className="flex flex-col items-center py-4">
                  <div className="w-12 h-12 bg-white/20 rounded-full mb-2"></div>
                  <div className="w-24 h-8 bg-white/20 rounded mb-1"></div>
                  <div className="w-32 h-4 bg-white/20 rounded"></div>
                </div>
                <div className="flex justify-between pt-4 border-t border-white/20">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="space-y-1">
                      <div className="w-12 h-3 bg-white/20 rounded"></div>
                      <div className="w-8 h-4 bg-white/20 rounded"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity Skeleton */}
          <div className="md:col-span-6 lg:col-span-12">
            <div className="flex items-center justify-between mb-4">
              <div className="w-32 h-6 bg-gray-200 rounded animate-pulse"></div>
              <div className="w-16 h-4 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-4 border border-gray-200 animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-xl"></div>
                    <div className="flex-1 space-y-2">
                      <div className="w-48 h-4 bg-gray-200 rounded"></div>
                      <div className="w-32 h-3 bg-gray-200 rounded"></div>
                    </div>
                    <div className="w-16 h-4 bg-gray-200 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    );
  }

  // Error state - show dashboard with default data
  if (error) {
    console.warn('Dashboard showing with limited data due to:', error);
  }

  // Circular Progress Component
  const CircularProgress = ({
    percentage,
    color,
    size = 128,
    label,
    sublabel,
  }: {
    percentage: number;
    color: string;
    size?: number;
    label: string;
    sublabel: string;
  }) => {
    const strokeWidth = 8;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percentage / 100) * circumference;

    return (
      <div className="flex flex-col items-center">
        <div className="relative" style={{ width: size, height: size }}>
          <svg className="transform -rotate-90" width={size} height={size}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={colors.border}
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={color}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold" style={{ color: colors.text }}>
              {percentage}%
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs font-medium" style={{ color: colors.textSecondary }}>
          {label} • <span style={{ color }}>{sublabel}</span>
        </p>
      </div>
    );
  };

  // Activity Icon Component
  const ActivityIcon = ({ type, color }: { type: string; color: string }) => {
    const icons: Record<string, React.ReactNode> = {
      math: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      ),
      book: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      ),
      science: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 3h6v2H9zM12 8v5M7 21h10a2 2 0 0 0 1.67-3.1L14 12V8h-4v4l-4.67 5.9A2 2 0 0 0 7 21z" />
        </svg>
      ),
    };
    return (
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}15`, color }}
      >
        {icons[type] || icons.book}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4 md:gap-6">
        
        {/* Welcome Banner - Large spanning card */}
        <section
          className="md:col-span-6 lg:col-span-8 rounded-2xl p-6 md:p-8 relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryHover} 100%)`,
          }}
        >
          <div className="relative z-10 max-w-lg">
            <span
              className="inline-block px-3 py-1 text-xs font-semibold rounded-full mb-4"
              style={{ backgroundColor: "rgba(255,255,255,0.2)", color: "#ffffff" }}
            >
              {welcomeMessage.badge}
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Welcome back, {firstName}!</h2>
            <p className="text-white opacity-90 mb-6">
              {welcomeMessage.message}
            </p>
            <button
              onClick={handleGoToLatestTest}
              className="px-6 py-2.5 font-bold rounded-xl transition-all hover:shadow-lg"
              style={{ backgroundColor: "#ffffff", color: colors.primary }}
            >
              {(stats?.testHistory?.length || 0) > 0 ? "Go to Latest Test" : "Start Your First Quiz"}
            </button>
          </div>

          {/* Homepage Illustration */}
          <div className="absolute right-0 top-0 bottom-0 w-48 md:w-64 lg:w-80 hidden sm:flex items-end">
            <img 
              src="/homepageillustration.png" 
              alt="Welcome illustration" 
              className="w-full h-full object-contain object-bottom"
            />
          </div>
        </section>

        {/* Overall Score - Tall card */}
        <div
          className="md:col-span-3 lg:col-span-4 rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm"
          style={{ backgroundColor: colors.surface }}
        >
          <h3 className="text-sm font-semibold mb-4 self-start" style={{ color: colors.textSecondary }}>
            {(stats?.todaysTestCount || 0) > 0 ? "Today's Performance" : "Your score looks good!"}
          </h3>
          <CircularProgress 
            percentage={stats?.todaysAverageScore || 0} 
            color={colors.primary} 
            label="Overall Score" 
            sublabel={
              (stats?.todaysTestCount || 0) > 0 
                ? `${stats?.todaysTestCount} test${(stats?.todaysTestCount || 0) > 1 ? 's' : ''} today`
                : "No tests today"
            } 
          />
        </div>

        {/* Quick Actions - 4 small cards */}
        {[
          { 
            label: "Start Mock Test", 
            icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
            ), 
            color: "#ea580c", 
            bg: "#fff7ed",
            onClick: () => navigate('/dashboard/create-quiz')
          },
          { 
            label: "Create Quiz", 
            icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            ), 
            color: "#581c87", 
            bg: "#faf5ff",
            onClick: () => navigate('/dashboard/create-quiz')
          },
          { 
            label: "View Resources", 
            icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
              </svg>
            ), 
            color: "#2563eb", 
            bg: "#eff6ff",
            onClick: () => navigate('/dashboard/resources')
          },
          { 
            label: "Check Analytics", 
            icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
            ), 
            color: "#16a34a", 
            bg: "#f0fdf4",
            onClick: () => navigate('/dashboard/history')
          },
        ].map((action, index) => (
          <button
            key={index}
            onClick={action.onClick}
            className="md:col-span-3 lg:col-span-3 p-6 rounded-2xl flex flex-col items-center justify-center gap-3 transition-all hover:scale-105 hover:shadow-lg"
            style={{ backgroundColor: action.bg }}
          >
            <span style={{ color: action.color }}>{action.icon}</span>
            <span className="text-sm font-semibold text-center" style={{ color: action.color }}>
              {action.label}
            </span>
          </button>
        ))}

        {/* Subject Mastery - Medium card */}
        <div
          className="md:col-span-6 lg:col-span-4 rounded-2xl p-6 shadow-sm"
          style={{ backgroundColor: colors.surface }}
        >
          <h3 className="text-sm font-semibold mb-6" style={{ color: colors.textSecondary }}>
            Subject Mastery
          </h3>
          <div className="space-y-4">
            {subjectMastery.map((item, index) => (
              <div key={index}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium" style={{ color: colors.text }}>
                    {item.subject}
                  </span>
                  <span style={{ color: colors.textSecondary }}>{item.progress}%</span>
                </div>
                <div className="w-full h-2 rounded-full" style={{ backgroundColor: colors.border }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${item.progress}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Streak Card - Medium card */}
        <div
          className="md:col-span-6 lg:col-span-4 rounded-2xl p-6"
          style={{
            background: "linear-gradient(135deg, #ea580c 0%, #f97316 100%)",
          }}
        >
          <h3 className="text-xs font-bold uppercase tracking-wider mb-4 text-orange-100">Your Streak</h3>
          <div className="text-center py-4">
            <div className="mb-2">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto text-white">
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
              </svg>
            </div>
            <div className="text-4xl font-bold text-white mb-1">
              {stats?.streakCount || 0} Days
            </div>
            <p className="text-orange-100 text-sm">
              {stats?.streakCount ? "Keep going! You're on fire!" : "Start your streak today!"}
            </p>
          </div>
          <div className="flex justify-between text-sm text-white mt-4 pt-4 border-t border-orange-400/30">
            <div>
              <div className="text-orange-100 text-xs">Best</div>
              <div className="font-bold">{stats?.bestStreak || 0}d</div>
            </div>
            <div>
              <div className="text-orange-100 text-xs">Month</div>
              <div className="font-bold">{stats?.thisMonthAttendance || 0}</div>
            </div>
            <div>
              <div className="text-orange-100 text-xs">Avg</div>
              <div className="font-bold">{stats?.averageScore || 0}%</div>
            </div>
          </div>
        </div>

        {/* Attendance Calendar - Medium card */}
        <div className="md:col-span-6 lg:col-span-4">
          <AttendanceCalendar 
            attendanceDates={stats?.testHistory?.map(test => test.completedAt) || []}
            compact={true}
          />
        </div>

        {/* Recent Activity - Full width */}
        <section className="md:col-span-6 lg:col-span-12">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold" style={{ color: colors.text }}>
              Recent Activity
            </h3>
            <button 
              onClick={() => navigate('/dashboard/history')}
              className="text-sm font-semibold" 
              style={{ color: "#ea580c" }}
            >
              View all
            </button>
          </div>

          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="p-4 rounded-xl flex items-center justify-between transition-all hover:shadow-md group border"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <div className="flex items-center gap-4">
                  <ActivityIcon type={activity.icon} color={activity.color} />
                  <div>
                    <h4 className="font-bold text-sm" style={{ color: colors.text }}>
                      {activity.title}
                    </h4>
                    <p className="text-xs" style={{ color: colors.textSecondary }}>
                      Generated {activity.time} • {activity.questions} Questions
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-bold" style={{ color: colors.text }}>
                      {activity.score}% Score
                    </p>
                    <p
                      className="text-xs"
                      style={{
                        color:
                          activity.status === "exceeded"
                            ? "#16a34a"
                            : activity.status === "at-target"
                              ? "#ea580c"
                              : "#dc2626",
                      }}
                    >
                      {activity.status === "exceeded"
                        ? "Exceeded target"
                        : activity.status === "at-target"
                          ? "At target"
                          : "Below target"}
                    </p>
                  </div>
                  <button className="opacity-30 group-hover:opacity-100 transition-opacity" style={{ color: colors.textSecondary }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                      <circle cx="12" cy="12" r="2" />
                      <circle cx="19" cy="12" r="2" />
                      <circle cx="5" cy="12" r="2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};

export default HomeContent;
