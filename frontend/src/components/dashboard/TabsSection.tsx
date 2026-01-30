import { useState } from 'react';
import { useAtom } from 'jotai';
import { userAtom } from '../../store/authAtoms';
import TestHistory from './TestHistory';

interface Tab {
  id: string;
  label: string;
}

const tabs: Tab[] = [
  { id: "progress", label: "Test History" },
  { id: "attendance", label: "Attendance" },
  { id: "integrations", label: "Integrations" },
];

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

// Attendance Component (placeholder)
const AttendanceHistory = () => {
  return (
    <div className="space-y-4">
      <div 
        className="p-6 rounded-xl text-center"
        style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e5e5' }}
      >
        <h3 className="font-semibold mb-2" style={{ color: '#171717' }}>
          Attendance Tracking
        </h3>
        <p className="text-sm" style={{ color: '#737373' }}>
          Track your study sessions and quiz participation here.
        </p>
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
        {activeTab === "attendance" && <AttendanceHistory />}
        {activeTab === "integrations" && <IntegrationsOverview />}
      </div>
    </div>
  );
};

export default TabsSection;