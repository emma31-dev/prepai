import { useState } from "react";
import { useStats } from "../../contexts/StatsContext";
import KnowledgeMap from "./KnowledgeMap";
import { useThemeColors } from "../../hooks/useTheme";
import { deleteQuiz } from "../../services/quizService";

interface FilterOption {
  id: string;
  label: string;
  value: string;
}

const HistoryContent = () => {
  const { stats, isLoading, error, refreshStats } = useStats();
  const colors = useThemeColors();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('recent');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [deletingTestId, setDeletingTestId] = useState<string | null>(null);

  const filterOptions: FilterOption[] = [
    { id: 'all', label: 'All Tests', value: 'all' },
    { id: 'passed', label: 'Passed (≥70%)', value: 'passed' },
    { id: 'failed', label: 'Failed (<70%)', value: 'failed' },
    { id: 'excellent', label: 'Excellent (≥90%)', value: 'excellent' },
  ];

  const sortOptions: FilterOption[] = [
    { id: 'recent', label: 'Most Recent', value: 'recent' },
    { id: 'oldest', label: 'Oldest First', value: 'oldest' },
    { id: 'highest', label: 'Highest Score', value: 'highest' },
    { id: 'lowest', label: 'Lowest Score', value: 'lowest' },
  ];

  // Filter and sort test history
  const getFilteredAndSortedTests = () => {
    if (!stats?.testHistory) return [];

    let filtered = [...stats.testHistory];

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(test => 
        test.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply score filter
    switch (selectedFilter) {
      case 'passed':
        filtered = filtered.filter(test => test.score >= 70);
        break;
      case 'failed':
        filtered = filtered.filter(test => test.score < 70);
        break;
      case 'excellent':
        filtered = filtered.filter(test => test.score >= 90);
        break;
    }

    // Apply sorting
    switch (sortBy) {
      case 'oldest':
        filtered.sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());
        break;
      case 'highest':
        filtered.sort((a, b) => b.score - a.score);
        break;
      case 'lowest':
        filtered.sort((a, b) => a.score - b.score);
        break;
      default: // recent
        filtered.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    }

    return filtered;
  };

  const filteredTests = getFilteredAndSortedTests();

  // Generate knowledge map data from test history
  const generateKnowledgeMapData = () => {
    if (!stats?.testHistory || stats.testHistory.length === 0) return [];

    // Group tests by topic/title
    const topicMap = new Map<string, { scores: number[]; category: string }>();
    
    stats.testHistory.forEach((test) => {
      const existing = topicMap.get(test.title);
      // Extract category from title or use a default
      const category = test.title.toLowerCase().includes('math') ? 'Mathematics' :
                      test.title.toLowerCase().includes('english') ? 'English' :
                      test.title.toLowerCase().includes('science') ? 'Science' :
                      test.title.toLowerCase().includes('history') ? 'History' : 'Other';
      
      if (existing) {
        existing.scores.push(test.score);
      } else {
        topicMap.set(test.title, { scores: [test.score], category });
      }
    });

    // Convert to knowledge map nodes with positioning
    const topics = Array.from(topicMap.entries()).map(([name, data], index) => {
      const avgScore = data.scores.reduce((a, b) => a + b, 0) / data.scores.length;
      
      // Position nodes in a circular/cluster pattern by category
      const categoryIndex = ['Mathematics', 'English', 'Science', 'History', 'Other'].indexOf(data.category);
      const angle = (categoryIndex * Math.PI * 2) / 5 + (index * 0.3);
      const radius = 150 + (Math.random() * 50);
      
      return {
        id: `topic-${index}`,
        name,
        category: data.category,
        mastery: Math.round(avgScore),
        testCount: data.scores.length,
        averageScore: Math.round(avgScore),
        x: 400 + Math.cos(angle) * radius,
        y: 250 + Math.sin(angle) * radius,
      };
    });

    return topics;
  };

  const knowledgeMapData = generateKnowledgeMapData();

  // Calculate comprehensive statistics using real data
  const calculateStats = () => {
    if (!stats?.testHistory || stats.testHistory.length === 0) {
      return {
        totalTests: 0,
        avgScore: 0,
        passRate: 0,
        totalTime: "0h 0m",
        bestStreak: 0,
        currentStreak: 0,
        excellentCount: 0,
        improvementTrend: 0,
      };
    }

    // Use backend calculated values when available, otherwise calculate
    const totalTests = stats.totalTestsCompleted || stats.testHistory.length;
    const avgScore = stats.averageScore || 0;
    const passRate = stats.passRate || Math.round((stats.testHistory.filter(test => test.score >= 70).length / totalTests) * 100);
    const excellentCount = stats.excellentCount || stats.testHistory.filter(test => test.score >= 90).length;
    const improvementTrend = stats.improvementTrend || 0;
    
    // Format total time spent
    const totalTimeSeconds = stats.totalTimeSpent || 0;
    const hours = Math.floor(totalTimeSeconds / 3600);
    const minutes = Math.floor((totalTimeSeconds % 3600) / 60);
    const totalTime = `${hours}h ${minutes}m`;

    return {
      totalTests,
      avgScore,
      passRate,
      totalTime,
      bestStreak: stats.bestStreak || 0,
      currentStreak: stats.streakCount || 0,
      excellentCount,
      improvementTrend,
    };
  };

  const statsData = calculateStats();

  const handleDeleteTest = async (testId: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent card click
    
    if (!confirm('Are you sure you want to delete this test? This action cannot be undone.')) {
      return;
    }

    setDeletingTestId(testId);
    
    try {
      await deleteQuiz(testId);
      // Refresh stats to update the UI
      await refreshStats();
    } catch (err) {
      console.error('Failed to delete test:', err);
      alert(err instanceof Error ? err.message : 'Failed to delete test');
    } finally {
      setDeletingTestId(null);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return '#16a34a'; // Green
    if (score >= 80) return '#2563eb'; // Blue
    if (score >= 70) return '#f59e0b'; // Orange
    if (score >= 60) return '#ea580c'; // Dark orange
    return '#dc2626'; // Red
  };

  const getScoreIcon = (score: number) => {
    if (score >= 90) {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 9l6 6 6-6"/>
        </svg>
      );
    }
    if (score >= 80) {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <path d="M9 12l2 2 4-4"/>
        </svg>
      );
    }
    if (score >= 70) {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
      );
    }
    if (score >= 60) {
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="7" y1="17" x2="17" y2="7"/>
          <polyline points="17,7 17,13 11,7"/>
        </svg>
      );
    }
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    );
  };

  const getScoreBadge = (score: number) => {
    if (score >= 90) return { text: 'Excellent', color: '#16a34a', bg: '#dcfce7' };
    if (score >= 80) return { text: 'Good', color: '#2563eb', bg: '#dbeafe' };
    if (score >= 70) return { text: 'Passed', color: '#f59e0b', bg: '#fef3c7' };
    if (score >= 60) return { text: 'Fair', color: '#ea580c', bg: '#fed7aa' };
    return { text: 'Failed', color: '#dc2626', bg: '#fecaca' };
  };

  // Loading state - faster, more specific skeleton
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="w-32 h-8 bg-gray-200 rounded animate-pulse"></div>
        </div>
        
        {/* Stats grid skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse">
              <div className="w-12 h-6 bg-gray-200 rounded mb-2"></div>
              <div className="w-16 h-4 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
        
        {/* Filters skeleton */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex gap-4">
            <div className="w-32 h-10 bg-gray-200 rounded animate-pulse"></div>
            <div className="w-32 h-10 bg-gray-200 rounded animate-pulse"></div>
            <div className="flex-1 h-10 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>

        {/* List skeleton - fewer items for faster loading */}
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg p-4 shadow-sm animate-pulse">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                  <div>
                    <div className="w-48 h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="w-32 h-3 bg-gray-200 rounded"></div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="w-16 h-6 bg-gray-200 rounded mb-1"></div>
                  <div className="w-12 h-4 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="text-red-500 text-6xl mb-4">
          <svg className="w-16 h-16" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold mb-2" style={{ color: '#171717' }}>
          Failed to load test history
        </h3>
        <p className="text-sm text-center mb-6" style={{ color: '#737373' }}>
          {error}
        </p>
        <button
          className="px-6 py-2 rounded-lg text-sm font-medium text-white transition-colors"
          style={{ backgroundColor: '#581c87' }}
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    );
  }

  // Empty state
  if (!stats?.testHistory || stats.testHistory.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div 
          className="w-24 h-24 rounded-full flex items-center justify-center mb-6"
          style={{ backgroundColor: '#f3e8ff' }}
        >
          <svg 
            className="w-12 h-12" 
            style={{ color: '#581c87' }} 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={1.5} 
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
            />
          </svg>
        </div>
        <h3 className="text-xl font-semibold mb-3" style={{ color: '#171717' }}>
          No test history yet
        </h3>
        <p className="text-sm text-center max-w-md mb-8" style={{ color: '#737373' }}>
          Start taking quizzes to build your test history! All your completed tests will appear here with detailed analytics and performance insights.
        </p>
        <button
          className="px-8 py-3 rounded-lg text-sm font-medium text-white transition-colors"
          style={{ backgroundColor: '#581c87' }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#6b21a8'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#581c87'}
        >
          Take Your First Quiz
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with View Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: colors.text }}>
            Test History
          </h1>
          <p className="text-lg mt-2" style={{ color: colors.textSecondary }}>
            Track your progress and identify areas for improvement
          </p>
        </div>
        
        {/* View Mode Toggle */}
        <div className="flex gap-2 p-1 rounded-xl" style={{ backgroundColor: colors.surface }}>
          <button
            onClick={() => setViewMode('map')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all"
            style={{
              backgroundColor: viewMode === 'map' ? colors.primary : 'transparent',
              color: viewMode === 'map' ? '#ffffff' : colors.textSecondary,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <circle cx="12" cy="5" r="2" />
              <circle cx="5" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
            Knowledge Map
          </button>
          <button
            onClick={() => setViewMode('list')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all"
            style={{
              backgroundColor: viewMode === 'list' ? colors.primary : 'transparent',
              color: viewMode === 'list' ? '#ffffff' : colors.textSecondary,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
            List View
          </button>
        </div>
      </div>

      {/* Knowledge Map View */}
      {viewMode === 'map' && knowledgeMapData.length > 0 && (
        <KnowledgeMap topics={knowledgeMapData} />
      )}

      {/* Bento Grid List View */}
      {viewMode === 'list' && (
        <>
          {/* Bento Grid Layout */}
          <div className="grid grid-cols-12 gap-4 auto-rows-[minmax(120px,auto)]">
            {/* Large Stats Card - Spans 2 rows, 4 columns */}
            <div 
              className="col-span-12 md:col-span-4 md:row-span-2 rounded-2xl p-6 relative overflow-hidden"
              style={{ 
                background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryHover} 100%)`,
              }}
            >
              <div className="relative z-10">
                <h3 className="text-sm font-semibold text-white opacity-90 mb-2">
                  Overall Performance
                </h3>
                <div className="text-5xl font-bold text-white mb-2">
                  {statsData.avgScore}%
                </div>
                <p className="text-white opacity-75 text-sm mb-4">
                  Average Score
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-white text-sm">
                    <span className="opacity-75">Total Tests:</span>
                    <span className="font-semibold">{statsData.totalTests}</span>
                  </div>
                  <div className="flex items-center justify-between text-white text-sm">
                    <span className="opacity-75">Pass Rate:</span>
                    <span className="font-semibold">{statsData.passRate}%</span>
                  </div>
                  <div className="flex items-center justify-between text-white text-sm">
                    <span className="opacity-75">Excellent:</span>
                    <span className="font-semibold">{statsData.excellentCount}</span>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-10 -right-10 w-40 h-40 rounded-full bg-white opacity-10" />
            </div>

            {/* Streak Card */}
            <div 
              className="col-span-6 md:col-span-4 rounded-2xl p-6"
              style={{ backgroundColor: colors.surface }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: '#ea580c20' }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ea580c" strokeWidth="2">
                    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
                  </svg>
                </div>
                <div>
                  <div className="text-2xl font-bold" style={{ color: colors.text }}>
                    {statsData.currentStreak}
                  </div>
                  <div className="text-xs" style={{ color: colors.textSecondary }}>
                    Day Streak
                  </div>
                </div>
              </div>
            </div>

            {/* Trend Card */}
            <div 
              className="col-span-6 md:col-span-4 rounded-2xl p-6"
              style={{ backgroundColor: colors.surface }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ 
                    backgroundColor: statsData.improvementTrend >= 0 ? '#16a34a20' : '#dc262620' 
                  }}
                >
                  {statsData.improvementTrend >= 0 ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2">
                      <line x1="7" y1="17" x2="17" y2="7"/>
                      <polyline points="17,7 17,13 11,7"/>
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
                      <line x1="17" y1="7" x2="7" y2="17"/>
                      <polyline points="7,17 7,11 13,17"/>
                    </svg>
                  )}
                </div>
                <div>
                  <div 
                    className="text-2xl font-bold"
                    style={{ 
                      color: statsData.improvementTrend >= 0 ? '#16a34a' : '#dc2626' 
                    }}
                  >
                    {statsData.improvementTrend >= 0 ? '+' : ''}{statsData.improvementTrend}%
                  </div>
                  <div className="text-xs" style={{ color: colors.textSecondary }}>
                    Trend
                  </div>
                </div>
              </div>
            </div>

            {/* Search and Filters - Spans full width */}
            <div 
              className="col-span-12 md:col-span-8 rounded-2xl p-6"
              style={{ backgroundColor: colors.surface }}
            >
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="Search tests..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-2 pl-10 rounded-lg text-sm focus:outline-none focus:ring-2"
                    style={{ 
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    }}
                  />
                  <svg
                    className="absolute left-3 top-2.5 w-4 h-4"
                    style={{ color: colors.textSecondary }}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <select
                  value={selectedFilter}
                  onChange={(e) => setSelectedFilter(e.target.value)}
                  className="px-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2"
                  style={{ 
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  }}
                >
                  {filterOptions.map(option => (
                    <option key={option.id} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2"
                  style={{ 
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  }}
                >
                  {sortOptions.map(option => (
                    <option key={option.id} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-3 text-sm" style={{ color: colors.textSecondary }}>
                Showing {filteredTests.length} of {stats?.testHistory?.length || 0} tests
              </div>
            </div>

            {/* Recent Tests - Spans remaining space */}
            <div 
              className="col-span-12 rounded-2xl p-6"
              style={{ backgroundColor: colors.surface }}
            >
              <h3 className="text-lg font-semibold mb-4" style={{ color: colors.text }}>
                Recent Tests
              </h3>
              
              {filteredTests.length === 0 ? (
                <div className="text-center py-12">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto mb-4" style={{ color: colors.textMuted }}>
                    <circle cx="11" cy="11" r="8"/>
                    <path d="M21 21l-4.35-4.35"/>
                  </svg>
                  <h4 className="text-lg font-semibold mb-2" style={{ color: colors.text }}>
                    No tests found
                  </h4>
                  <p className="text-sm" style={{ color: colors.textSecondary }}>
                    Try adjusting your filters or search query
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTests.slice(0, 9).map((test, index) => {
                    const badge = getScoreBadge(test.score);
                    const isDeleting = deletingTestId === test.id;
                    return (
                      <div
                        key={`${test.id}-${index}`}
                        className="rounded-xl p-4 border transition-all duration-200 hover:shadow-lg cursor-pointer relative group"
                        style={{ 
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                          opacity: isDeleting ? 0.5 : 1,
                        }}
                      >
                        {/* Delete Button */}
                        <button
                          onClick={(e) => handleDeleteTest(test.id, e)}
                          disabled={isDeleting}
                          className="absolute top-2 right-2 w-8 h-8 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:cursor-not-allowed"
                          style={{ 
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                          }}
                          title="Delete test"
                        >
                          {isDeleting ? (
                            <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                            </svg>
                          ) : (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              <line x1="10" y1="11" x2="10" y2="17" />
                              <line x1="14" y1="11" x2="14" y2="17" />
                            </svg>
                          )}
                        </button>

                        <div className="flex items-start justify-between mb-3">
                          <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center text-xl font-bold"
                            style={{ 
                              backgroundColor: `${getScoreColor(test.score)}20`,
                              color: getScoreColor(test.score)
                            }}
                          >
                            {getScoreIcon(test.score)}
                          </div>
                          <span
                            className="px-2 py-1 rounded-full text-xs font-medium"
                            style={{ 
                              backgroundColor: badge.bg,
                              color: badge.color
                            }}
                          >
                            {badge.text}
                          </span>
                        </div>
                        <h5 className="font-semibold mb-1 truncate" style={{ color: colors.text }}>
                          {test.title}
                        </h5>
                        <p className="text-xs mb-3" style={{ color: colors.textSecondary }}>
                          {formatDate(test.completedAt)}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs" style={{ color: colors.textSecondary }}>
                            Score
                          </span>
                          <span
                            className="text-2xl font-bold"
                            style={{ color: getScoreColor(test.score) }}
                          >
                            {test.score}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              
              {filteredTests.length > 9 && (
                <button
                  className="mt-4 w-full py-3 rounded-xl font-semibold transition-all hover:opacity-90"
                  style={{ 
                    backgroundColor: colors.primary,
                    color: '#ffffff',
                  }}
                >
                  View All {filteredTests.length} Tests
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default HistoryContent;