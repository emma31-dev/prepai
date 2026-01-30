import { Link } from 'react-router-dom';

const DownloadIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7,10 12,15 17,10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const UsersIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);

const TrendingUpIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="23,6 13.5,15.5 8.5,10.5 1,18"/>
    <polyline points="17,6 23,6 23,12"/>
  </svg>
);

const ZapIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="13,2 3,14 12,14 11,22 21,10 12,10 13,2"/>
  </svg>
);

const PremiumFeaturesSection = () => {
  const features = [
    {
      icon: <DownloadIcon />,
      title: "PDF Export",
      description: "Generate professional PDF quizzes with customizable layouts, answer sheets, and branding options for offline practice.",
      benefits: ["Multiple export formats", "Custom templates", "Answer key generation", "Print optimization"]
    },
    {
      icon: <UsersIcon />,
      title: "Team Collaboration",
      description: "Share quizzes with team members, collaborate on question banks, and manage group assessments seamlessly.",
      benefits: ["Shared workspaces", "Permission management", "Real-time collaboration", "Team analytics"]
    },
    {
      icon: <TrendingUpIcon />,
      title: "Advanced Analytics",
      description: "Deep insights into performance trends, question difficulty analysis, and comprehensive progress tracking.",
      benefits: ["Performance dashboards", "Trend analysis", "Custom reports", "Data export"]
    },
    {
      icon: <ZapIcon />,
      title: "Bulk Operations",
      description: "Process multiple quizzes simultaneously, batch export to various formats, and automate repetitive tasks.",
      benefits: ["Batch processing", "Automated workflows", "Mass export", "Time-saving tools"]
    }
  ];

  return (
    <section className="py-32 relative overflow-hidden">
      {/* Background Gradient */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(99, 102, 241, 0.1) 50%, rgba(79, 70, 229, 0.1) 100%)'
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section Header */}
        <div className="text-center mb-20">
          <div 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider mb-6"
            style={{ 
              background: 'rgba(139, 92, 246, 0.1)',
              border: '1px solid rgba(139, 92, 246, 0.2)',
              color: '#8B5CF6',
            }}
          >
            <span className="flex h-2 w-2 rounded-full bg-purple-500 animate-pulse" />
            Premium Features
          </div>
          
          <h2 className="text-4xl lg:text-5xl font-bold mb-6" style={{ color: '#2D1B69' }}>
            Unlock Advanced Capabilities
          </h2>
          <p className="text-lg max-w-3xl mx-auto" style={{ color: '#64748b' }}>
            Take your quiz creation to the next level with powerful features designed for 
            educators, trainers, and organizations who demand more.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid lg:grid-cols-2 gap-8 mb-16">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="group p-8 rounded-3xl relative overflow-hidden transition-all duration-400"
              style={{ 
                background: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(199, 210, 254, 0.5)',
                boxShadow: '0 10px 30px -5px rgba(45, 27, 105, 0.05)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.8)';
                e.currentTarget.style.border = '1px solid rgba(139, 92, 246, 0.4)';
                e.currentTarget.style.transform = 'translateY(-5px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.6)';
                e.currentTarget.style.border = '1px solid rgba(199, 210, 254, 0.5)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              {/* Feature Header */}
              <div className="flex items-start mb-6">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center mr-4 flex-shrink-0"
                  style={{ 
                    background: 'rgba(139, 92, 246, 0.1)',
                    color: '#8B5CF6',
                  }}
                >
                  {feature.icon}
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2" style={{ color: '#2D1B69' }}>
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: '#64748b' }}>
                    {feature.description}
                  </p>
                </div>
              </div>

              {/* Benefits List */}
              <div className="grid grid-cols-2 gap-2">
                {feature.benefits.map((benefit, benefitIndex) => (
                  <div key={benefitIndex} className="flex items-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-purple-500 mr-2" />
                    <span className="text-xs" style={{ color: '#64748b' }}>
                      {benefit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* CTA Section */}
        <div 
          className="text-center p-12 rounded-3xl relative overflow-hidden"
          style={{ 
            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(99, 102, 241, 0.1) 100%)',
            border: '1px solid rgba(139, 92, 246, 0.2)',
          }}
        >
          <div 
            className="absolute -top-20 -right-20 w-40 h-40 rounded-full opacity-20"
            style={{ background: '#8B5CF6', filter: 'blur(40px)' }}
          />
          <div 
            className="absolute -bottom-20 -left-20 w-40 h-40 rounded-full opacity-20"
            style={{ background: '#6366F1', filter: 'blur(40px)' }}
          />

          <div className="relative z-10">
            <h3 className="text-3xl font-bold mb-4" style={{ color: '#2D1B69' }}>
              Ready to Get Started?
            </h3>
            <p className="text-lg mb-8 max-w-2xl mx-auto" style={{ color: '#64748b' }}>
              Join thousands of educators and organizations who trust our platform 
              for their assessment needs. Start creating professional quizzes today.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/auth/signup"
                className="px-8 py-4 rounded-xl font-bold text-lg transition-all text-white no-underline"
                style={{ 
                  background: 'linear-gradient(to right, #8B5CF6, #6366F1)',
                  boxShadow: '0 4px 14px 0 rgba(139, 92, 246, 0.3)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                Get Started Free
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="flex items-center justify-center gap-8 mt-8 text-sm" style={{ color: '#64748b' }}>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                No credit card required
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                Free to use
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                Premium integrations available
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PremiumFeaturesSection;