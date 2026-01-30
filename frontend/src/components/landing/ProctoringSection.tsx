const ShieldIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

const EyeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const AlertTriangleIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const BarChartIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="20" x2="12" y2="10"/>
    <line x1="18" y1="20" x2="18" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="16"/>
  </svg>
);

const ProctoringSection = () => {
  const features = [
    {
      icon: <EyeIcon />,
      title: "Real-time Monitoring",
      description: "Advanced tab switching and window focus detection"
    },
    {
      icon: <AlertTriangleIcon />,
      title: "Violation Tracking",
      description: "Comprehensive logging of suspicious activities"
    },
    {
      icon: <BarChartIcon />,
      title: "Integrity Scoring",
      description: "AI-powered assessment of test authenticity"
    }
  ];

  return (
    <section className="py-32 relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%234F46E5' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Content */}
          <div>
            <div 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider mb-6"
              style={{ 
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: '#DC2626',
              }}
            >
              <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              Secure Testing
            </div>

            <h2 className="text-4xl lg:text-5xl font-bold mb-6" style={{ color: '#2D1B69' }}>
              Advanced Proctoring System
            </h2>
            
            <p className="text-lg mb-8" style={{ color: '#64748b' }}>
              Ensure academic integrity with our comprehensive anti-cheating system. 
              Monitor test-takers in real-time and maintain the highest standards of assessment security.
            </p>

            <div className="space-y-6 mb-8">
              {features.map((feature, index) => (
                <div key={index} className="flex items-start">
                  <div 
                    className="w-12 h-12 rounded-xl flex items-center justify-center mr-4 flex-shrink-0"
                    style={{ 
                      background: 'rgba(239, 68, 68, 0.1)',
                      color: '#DC2626',
                    }}
                  >
                    {feature.icon}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: '#2D1B69' }}>
                      {feature.title}
                    </h3>
                    <p style={{ color: '#64748b' }}>
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              {/* Removed Learn More button - content speaks for itself */}
            </div>
          </div>

          {/* Proctoring Dashboard Mockup */}
          <div className="relative">
            <div 
              className="p-6 rounded-2xl relative overflow-hidden"
              style={{ 
                background: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(199, 210, 254, 0.5)',
                boxShadow: '0 20px 40px -10px rgba(45, 27, 105, 0.1)',
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center mr-3"
                    style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#DC2626' }}
                  >
                    <ShieldIcon />
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: '#2D1B69' }}>
                      Proctoring Active
                    </h3>
                    <p className="text-sm" style={{ color: '#64748b' }}>
                      Mathematics Quiz - 45 min
                    </p>
                  </div>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse" />
                  <span className="text-sm font-medium text-green-600">Monitoring</span>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div 
                  className="p-4 rounded-xl"
                  style={{ background: 'rgba(34, 197, 94, 0.1)' }}
                >
                  <div className="text-2xl font-bold text-green-600">98%</div>
                  <div className="text-sm" style={{ color: '#64748b' }}>Integrity Score</div>
                </div>
                <div 
                  className="p-4 rounded-xl"
                  style={{ background: 'rgba(249, 115, 22, 0.1)' }}
                >
                  <div className="text-2xl font-bold text-orange-600">2</div>
                  <div className="text-sm" style={{ color: '#64748b' }}>Minor Violations</div>
                </div>
              </div>

              {/* Activity Log */}
              <div>
                <h4 className="font-medium mb-3" style={{ color: '#2D1B69' }}>
                  Recent Activity
                </h4>
                <div className="space-y-2">
                  {[
                    { time: '14:32', event: 'Test started', status: 'success' },
                    { time: '14:35', event: 'Tab switch detected', status: 'warning' },
                    { time: '14:38', event: 'Focus restored', status: 'success' },
                    { time: '14:42', event: 'Copy attempt blocked', status: 'warning' },
                  ].map((activity, index) => (
                    <div key={index} className="flex items-center justify-between py-2">
                      <div className="flex items-center">
                        <div 
                          className={`w-2 h-2 rounded-full mr-3 ${
                            activity.status === 'success' ? 'bg-green-500' : 'bg-orange-500'
                          }`}
                        />
                        <span className="text-sm" style={{ color: '#64748b' }}>
                          {activity.event}
                        </span>
                      </div>
                      <span className="text-xs" style={{ color: '#9CA3AF' }}>
                        {activity.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating Alert */}
            <div 
              className="absolute -top-4 -right-4 p-3 rounded-xl shadow-lg"
              style={{ 
                background: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(249, 115, 22, 0.3)',
              }}
            >
              <div className="flex items-center">
                <AlertTriangleIcon />
                <div className="ml-2">
                  <div className="text-xs font-medium text-orange-600">Warning</div>
                  <div className="text-xs" style={{ color: '#64748b' }}>Tab switch detected</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProctoringSection;