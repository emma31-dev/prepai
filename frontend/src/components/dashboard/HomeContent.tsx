import { useAtom } from "jotai";
import { useNavigate } from "react-router-dom";
import { userAtom } from "../../store/authAtoms";
import { useStats } from "../../contexts/StatsContext";

const HomeContent = () => {
  const [user] = useAtom(userAtom);
  const navigate = useNavigate();
  const { stats, isLoading, error } = useStats();
  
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

  // Loading state - show a faster, simpler skeleton
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Welcome Banner Skeleton */}
        <div
          className="rounded-2xl p-6 md:p-8 animate-pulse"
          style={{ background: "linear-gradient(135deg, #581c87 0%, #7c3aed 100%)" }}
        >
          <div className="max-w-lg">
            <div className="w-24 h-6 bg-white/20 rounded mb-4"></div>
            <div className="w-64 h-8 bg-white/20 rounded mb-2"></div>
            <div className="w-80 h-4 bg-white/20 rounded mb-6"></div>
            <div className="w-32 h-10 bg-white/20 rounded"></div>
          </div>
        </div>

        {/* Quick skeleton for stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 animate-pulse">
              <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-4"></div>
              <div className="w-20 h-4 bg-gray-200 rounded mx-auto"></div>
            </div>
          ))}
        </div>

        {/* Quick actions skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-100 rounded-xl p-4 animate-pulse">
              <div className="w-8 h-8 bg-gray-200 rounded mx-auto mb-2"></div>
              <div className="w-16 h-4 bg-gray-200 rounded mx-auto"></div>
            </div>
          ))}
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
              stroke="#e5e5e5"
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
            <span className="text-2xl font-bold" style={{ color: "#171717" }}>
              {percentage}%
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs font-medium" style={{ color: "#737373" }}>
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
      {/* Welcome Banner */}
      <section
        className="rounded-2xl p-6 md:p-8 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #581c87 0%, #7c3aed 100%)",
        }}
      >
        <div className="relative z-10 max-w-lg">
          <span
            className="inline-block px-3 py-1 text-xs font-semibold rounded-full mb-4"
            style={{ backgroundColor: "rgba(255,255,255,0.2)", color: "#ffffff" }}
          >
            AI TEST READY
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Welcome back, {firstName}!</h2>
          <p className="text-purple-100 mb-6">
            Your personalized study plan is ready. You've completed 12 mock tests this week. Keep it up!
          </p>
          <button
            onClick={handleGoToLatestTest}
            className="px-6 py-2.5 font-bold rounded-xl transition-all hover:shadow-lg"
            style={{ backgroundColor: "#ffffff", color: "#581c87" }}
          >
            {(stats?.testHistory?.length || 0) > 0 ? "Go to Latest Test" : "View Test History"}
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

      {/* Stats Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Goal */}
        <div
          className="rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm"
          style={{ backgroundColor: "#ffffff" }}
        >
          <h3 className="text-sm font-semibold mb-4 self-start" style={{ color: "#737373" }}>
            Today's Goal
          </h3>
          <CircularProgress percentage={85} color="#ea580c" label="Today's goal" sublabel="Progress" />
        </div>

        {/* Overall Score */}
        <div
          className="rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm"
          style={{ backgroundColor: "#ffffff" }}
        >
          <h3 className="text-sm font-semibold mb-4 self-start" style={{ color: "#737373" }}>
            {(stats?.todaysTestCount || 0) > 0 ? "Today's Performance" : "Your score looks good!"}
          </h3>
          <CircularProgress 
            percentage={stats?.todaysAverageScore || 0} 
            color="#581c87" 
            label="Overall Score" 
            sublabel={
              (stats?.todaysTestCount || 0) > 0 
                ? `${stats?.todaysTestCount} test${(stats?.todaysTestCount || 0) > 1 ? 's' : ''} today`
                : "No tests today"
            } 
          />
        </div>

        {/* Subject Mastery */}
        <div
          className="rounded-2xl p-6 shadow-sm"
          style={{ backgroundColor: "#ffffff" }}
        >
          <h3 className="text-sm font-semibold mb-6" style={{ color: "#737373" }}>
            Subject Mastery
          </h3>
          <div className="space-y-4">
            {subjectMastery.map((item, index) => (
              <div key={index}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium" style={{ color: "#171717" }}>
                    {item.subject}
                  </span>
                  <span style={{ color: "#737373" }}>{item.progress}%</span>
                </div>
                <div className="w-full h-2 rounded-full" style={{ backgroundColor: "#e5e5e5" }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${item.progress}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { 
            label: "Start Mock Test", 
            icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
            className="p-4 rounded-xl flex flex-col items-center gap-2 transition-all hover:scale-105"
            style={{ backgroundColor: action.bg }}
          >
            <span style={{ color: action.color }}>{action.icon}</span>
            <span className="text-sm font-semibold" style={{ color: action.color }}>
              {action.label}
            </span>
          </button>
        ))}
      </section>

      {/* Recent Activity */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold" style={{ color: "#171717" }}>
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
              style={{ backgroundColor: "#ffffff", borderColor: "#f5f5f5" }}
            >
              <div className="flex items-center gap-4">
                <ActivityIcon type={activity.icon} color={activity.color} />
                <div>
                  <h4 className="font-bold text-sm" style={{ color: "#171717" }}>
                    {activity.title}
                  </h4>
                  <p className="text-xs" style={{ color: "#737373" }}>
                    Generated {activity.time} • {activity.questions} Questions
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold" style={{ color: "#171717" }}>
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
                <button className="opacity-30 group-hover:opacity-100 transition-opacity" style={{ color: "#737373" }}>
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

      {/* Upcoming & Streak */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Up Next */}
        <div
          className="rounded-2xl p-6 shadow-sm"
          style={{ backgroundColor: "#ffffff" }}
        >
          <h3 className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: "#737373" }}>
            Up Next Today
          </h3>
          <div className="p-5 rounded-2xl shadow-sm" style={{ backgroundColor: "#ffffff", border: "1px solid #f5f5f5" }}>
            <h4 className="font-bold text-sm mb-2" style={{ color: "#171717" }}>
              Modern JavaScript Bootcamp
            </h4>
            <p className="text-xs mb-4 leading-relaxed" style={{ color: "#737373" }}>
              The most up-to-date JS resource online! Master JavaScript by building a beautiful portfolio.
            </p>
            <div className="flex items-center gap-4 text-xs font-bold mb-4" style={{ color: "#737373" }}>
              <div className="flex items-center gap-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12,6 12,12 16,14" />
                </svg>
                4h 30'
              </div>
              <div className="flex items-center gap-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="5,3 19,12 5,21 5,3" />
                </svg>
                7 lectures
              </div>
            </div>
            <div className="flex gap-3">
              <button
                className="flex-1 py-2 text-xs font-bold rounded-lg transition-colors"
                style={{ border: "1px solid #ea580c", color: "#ea580c" }}
              >
                Reschedule
              </button>
              <button
                className="flex-1 py-2 text-xs font-bold text-white rounded-lg shadow-md"
                style={{ backgroundColor: "#ea580c" }}
              >
                Start Now
              </button>
            </div>
          </div>
        </div>

        {/* Streak Card */}
        <div
          className="rounded-2xl p-6"
          style={{
            background: "linear-gradient(135deg, #ea580c 0%, #f97316 100%)",
          }}
        >
          <h3 className="text-xs font-bold uppercase tracking-wider mb-4 text-orange-100">Your Streak</h3>
          <div className="text-center py-6">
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
              <div className="text-orange-100 text-xs">Best Streak</div>
              <div className="font-bold">{stats?.bestStreak || 0} Days</div>
            </div>
            <div>
              <div className="text-orange-100 text-xs">This Month</div>
              <div className="font-bold">{stats?.thisMonthAttendance || 0} Tests</div>
            </div>
            <div>
              <div className="text-orange-100 text-xs">Avg Score</div>
              <div className="font-bold">{stats?.averageScore || 0}%</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeContent;
