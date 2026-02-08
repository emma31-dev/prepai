import { useState, useEffect } from 'react';
import { useAtom } from 'jotai';
import { userAtom, accessTokenAtom } from '../../store/authAtoms';
import TestHistory from './TestHistory';
import AttendanceCalendar from './AttendanceCalendar';
import { AlertTriangle, Clock, Eye, Shield, TrendingUp, TrendingDown } from 'lucide-react';
import type { TestResult, ProctoringViolation } from '../../types/quiz';
import { useStats } from '../../contexts/StatsContext';

interface Tab {
  id: string;
  label: string;
}

const tabs: Tab[] = [
  { id: "progress", label: "Test History" },
  { id: "proctoring", label: "Proctoring Reports" },
  { id: "attendance", label: "Attendance" },
  { id: "integrations", label: "Integrations" },
];

// Proctoring Reports Component
const ProctoringReports = () => {
  const [accessToken] = useAtom(accessTokenAtom);
  const [proctoredTests, setProctoredTests] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTest, setSelectedTest] = useState<TestResult | null>(null);

  useEffect(() => {
    const fetchProctoredTests = async () => {
      if (!accessToken) return;
      
      try {
        setLoading(true);
        // This would need to be implemented in the backend
        // For now, we'll use mock data or empty array
        setProctoredTests([]);
      } catch (error) {
        console.error('Failed to fetch proctored tests:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProctoredTests();
  }, [accessToken]);

  const getViolationIcon = (type: ProctoringViolation['type']) => {
    switch (type) {
      case 'tab_switch':
        return <Eye className="w-4 h-4" />;
      case 'focus_loss':
        return <Clock className="w-4 h-4" />;
      case 'dev_tools':
        return <Shield className="w-4 h-4" />;
      case 'copy_paste':
        return <TrendingUp className="w-4 h-4" />;
      case 'right_click':
        return <TrendingDown className="w-4 h-4" />;
      case 'suspicious_keys':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getSeverityColor = (severity: ProctoringViolation['severity']) => {
    switch (severity) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'low':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getIntegrityStatus = (score: number) => {
    if (score >= 90) return { text: 'Excellent', color: 'text-green-600 bg-green-50' };
    if (score >= 70) return { text: 'Good', color: 'text-blue-600 bg-blue-50' };
    if (score >= 50) return { text: 'Fair', color: 'text-orange-600 bg-orange-50' };
    return { text: 'Poor', color: 'text-red-600 bg-red-50' };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (proctoredTests.length === 0) {
    return (
      <div className="text-center py-12">
        <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Proctored Tests Yet</h3>
        <p className="text-gray-600 mb-4">
          Take a quiz in proctored mode to see your integrity reports here.
        </p>
        <button
          onClick={() => window.location.href = '/dashboard/quizzes'}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
        >
          Browse Quizzes
        </button>
      </div>
    );
  }

  if (selectedTest) {
    const violations = selectedTest.proctoring_violations || [];
    const proctoringScore = selectedTest.proctoring_score || 100;
    const integrityStatus = getIntegrityStatus(proctoringScore);

    return (
      <div className="space-y-6">
        {/* Back Button */}
        <button
          onClick={() => setSelectedTest(null)}
          className="flex items-center text-purple-600 hover:text-purple-700 transition-colors"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Reports
        </button>

        {/* Report Header */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Shield className="w-5 h-5 mr-2 text-blue-600" />
              Proctoring Report
            </h3>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${integrityStatus.color}`}>
              {integrityStatus.text}
            </span>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{violations.length}</div>
              <div className="text-sm text-gray-600">Total Violations</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{proctoringScore}/100</div>
              <div className="text-sm text-gray-600">Integrity Score</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {violations.filter(v => v.severity === 'high').length}
              </div>
              <div className="text-sm text-gray-600">High Severity</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {Math.round(selectedTest.time_taken_seconds / 60)}m
              </div>
              <div className="text-sm text-gray-600">Test Duration</div>
            </div>
          </div>
        </div>

        {/* Violations Timeline */}
        {violations.length > 0 ? (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="text-md font-semibold text-gray-900 mb-4">Violation Timeline</h4>
            <div className="space-y-3">
              {violations.map((violation) => (
                <div key={violation.id} className={`flex items-start space-x-3 p-3 rounded-lg border ${getSeverityColor(violation.severity)}`}>
                  <div className="p-2 rounded-full bg-white">
                    {getViolationIcon(violation.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 capitalize">
                        {violation.type.replace('_', ' ')}
                      </p>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-white">
                        {violation.severity}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{violation.description}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(violation.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <Shield className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <h4 className="text-md font-semibold text-green-900 mb-1">Clean Test Session</h4>
            <p className="text-sm text-green-700">No violations detected during this test.</p>
          </div>
        )}
      </div>
    );
  }

  // Test list view
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Your Proctored Tests</h3>
        <span className="text-sm text-gray-600">{proctoredTests.length} tests</span>
      </div>

      <div className="space-y-3">
        {proctoredTests.map((test) => {
          const violations = test.proctoring_violations || [];
          const proctoringScore = test.proctoring_score || 100;
          const integrityStatus = getIntegrityStatus(proctoringScore);

          return (
            <div
              key={test.id}
              onClick={() => setSelectedTest(test)}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:border-purple-300 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900">Test #{test.id.slice(0, 8)}</h4>
                  <p className="text-sm text-gray-600">
                    Score: {Math.round(test.score)}% • {violations.length} violations
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(test.completed_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${integrityStatus.color}`}>
                    {integrityStatus.text}
                  </span>
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Integrations Overview Component
const IntegrationsOverview = () => {
  const [user] = useAtom(userAtom);
  
  const integrations = [
    {
      name: 'Google Drive',
      connected: user?.integrations?.google?.connected || false,
      icon: 'Google',
      description: 'Cloud storage and automatic backup',
      benefits: ['15GB free storage', 'Auto backup', 'Cross-device sync']
    },
    {
      name: 'Notion',
      connected: user?.integrations?.notion?.connected || false,
      icon: '⚫',
      description: 'Workspace organization and analytics',
      benefits: ['Database creation', 'Progress tracking', 'Team collaboration']
    }
  ];

  return (
    <div className="space-y-4">
      {/* Integration Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((integration, index) => (
          <div 
            key={index}
            className="p-4 rounded-xl border"
            style={{ 
              borderColor: integration.connected ? '#22c55e' : '#e5e5e5',
              backgroundColor: integration.connected ? '#f0fdf4' : '#f9fafb'
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">{integration.icon}</span>
                <h3 className="font-semibold" style={{ color: '#171717' }}>
                  {integration.name}
                </h3>
              </div>
              <span 
                className={`px-2 py-1 text-xs font-medium rounded-full ${
                  integration.connected 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {integration.connected ? 'Connected' : 'Not Connected'}
              </span>
            </div>
            
            <p className="text-sm mb-3" style={{ color: '#737373' }}>
              {integration.description}
            </p>
            
            <div className="space-y-1">
              {integration.benefits.map((benefit, benefitIndex) => (
                <div key={benefitIndex} className="flex items-center text-xs" style={{ color: '#737373' }}>
                  <span className="w-1 h-1 bg-gray-400 rounded-full mr-2" />
                  {benefit}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Integration CTA */}
      <div 
        className="p-6 rounded-xl text-center"
        style={{ backgroundColor: '#eff6ff', border: '1px solid #93c5fd' }}
      >
        <h3 className="font-semibold mb-2" style={{ color: '#1e40af' }}>
          Enhance Your Experience
        </h3>
        <p className="text-sm mb-4" style={{ color: '#3b82f6' }}>
          Connect your favorite tools to unlock powerful features like automatic backup, 
          workspace organization, and advanced analytics.
        </p>
        <button 
          className="px-4 py-2 rounded-lg font-medium text-white"
          style={{ backgroundColor: '#2563eb' }}
        >
          Manage Integrations
        </button>
      </div>
    </div>
  );
};

// Attendance Component with Calendar
const AttendanceHistory = () => {
  const { stats } = useStats();
  
  return (
    <div className="space-y-6">
      <AttendanceCalendar 
        attendanceDates={stats?.testHistory?.map(test => test.completedAt) || []}
        compact={false}
      />
      
      {/* Attendance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl" style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <div className="text-2xl font-bold" style={{ color: '#16a34a' }}>
            {stats?.streakCount || 0}
          </div>
          <div className="text-sm" style={{ color: '#15803d' }}>
            Current Streak
          </div>
        </div>
        
        <div className="p-4 rounded-xl" style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
          <div className="text-2xl font-bold" style={{ color: '#2563eb' }}>
            {stats?.thisMonthAttendance || 0}
          </div>
          <div className="text-sm" style={{ color: '#1e40af' }}>
            Days This Month
          </div>
        </div>
        
        <div className="p-4 rounded-xl" style={{ backgroundColor: '#faf5ff', border: '1px solid #e9d5ff' }}>
          <div className="text-2xl font-bold" style={{ color: '#7c3aed' }}>
            {stats?.totalTestsTaken || 0}
          </div>
          <div className="text-sm" style={{ color: '#6b21a8' }}>
            Total Tests
          </div>
        </div>
      </div>
    </div>
  );
};

const TabsSection = () => {
  const [activeTab, setActiveTab] = useState("progress");

  return (
    <div className="rounded-2xl p-6 shadow-sm" style={{ backgroundColor: '#ffffff' }}>
      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-6 p-1 rounded-lg" style={{ backgroundColor: '#f1f5f9' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
              activeTab === tab.id
                ? 'text-white shadow-sm'
                : 'hover:bg-white/50'
            }`}
            style={{
              backgroundColor: activeTab === tab.id ? '#581c87' : 'transparent',
              color: activeTab === tab.id ? '#ffffff' : '#64748b',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === "progress" && <TestHistory />}
        {activeTab === "proctoring" && <ProctoringReports />}
        {activeTab === "attendance" && <AttendanceHistory />}
        {activeTab === "integrations" && <IntegrationsOverview />}
      </div>
    </div>
  );
};

export default TabsSection;