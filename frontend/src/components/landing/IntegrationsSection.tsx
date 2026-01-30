const GoogleIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const NotionIcon = () => (
  <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
    <span className="text-white text-lg font-bold">N</span>
  </div>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="20,6 9,17 4,12"/>
  </svg>
);

const IntegrationsSection = () => {
  return (
    <section className="py-32 relative overflow-hidden">
      {/* Background Elements */}
      <div 
        className="absolute w-[600px] h-[600px] top-[10%] left-[-200px] rounded-full opacity-20"
        style={{ background: '#8B5CF6', filter: 'blur(120px)', zIndex: -1 }}
      />
      <div 
        className="absolute w-[500px] h-[500px] bottom-[10%] right-[-150px] rounded-full opacity-20"
        style={{ background: '#6366F1', filter: 'blur(120px)', zIndex: -1 }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-20">
          <div 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider mb-6"
            style={{ 
              background: 'rgba(245, 243, 255, 0.4)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(224, 231, 255, 0.6)',
              color: '#4F46E5',
            }}
          >
            <span className="flex h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
            Premium Integrations
          </div>
          
          <h2 className="text-4xl lg:text-5xl font-bold mb-6" style={{ color: '#2D1B69' }}>
            Connect Your Favorite Tools
          </h2>
          <p className="text-lg max-w-3xl mx-auto" style={{ color: '#64748b' }}>
            Seamlessly integrate with Google Drive and Notion to supercharge your workflow 
            with automatic backup, organization, and collaboration features.
          </p>
        </div>

        {/* Integration Cards */}
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Google Drive Integration */}
          <div 
            className="p-8 rounded-3xl relative overflow-hidden"
            style={{ 
              background: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(199, 210, 254, 0.5)',
              boxShadow: '0 20px 40px -10px rgba(45, 27, 105, 0.1)',
            }}
          >
            <div className="flex items-center mb-6">
              <GoogleIcon />
              <div className="ml-4">
                <h3 className="text-2xl font-bold" style={{ color: '#2D1B69' }}>
                  Google Drive
                </h3>
                <p className="text-sm" style={{ color: '#64748b' }}>
                  Cloud Storage & Sync
                </p>
              </div>
              <div className="ml-auto">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
                  15GB Free
                </span>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {[
                'Automatic backup of all uploaded images',
                'Cross-device synchronization',
                'Organized folder structure',
                'PDF storage and sharing',
                'Enhanced storage quotas'
              ].map((feature, index) => (
                <div key={index} className="flex items-center">
                  <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center mr-3">
                    <CheckIcon />
                  </div>
                  <span className="text-sm" style={{ color: '#64748b' }}>{feature}</span>
                </div>
              ))}
            </div>

            {/* Removed Learn More button - integration details are self-explanatory */}
          </div>

          {/* Notion Integration */}
          <div 
            className="p-8 rounded-3xl relative overflow-hidden"
            style={{ 
              background: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(199, 210, 254, 0.5)',
              boxShadow: '0 20px 40px -10px rgba(45, 27, 105, 0.1)',
            }}
          >
            <div className="flex items-center mb-6">
              <NotionIcon />
              <div className="ml-4">
                <h3 className="text-2xl font-bold" style={{ color: '#2D1B69' }}>
                  Notion
                </h3>
                <p className="text-sm" style={{ color: '#64748b' }}>
                  Workspace Organization
                </p>
              </div>
              <div className="ml-auto">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-gray-800 to-gray-600 text-white">
                  Pro Feature
                </span>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {[
                'Automated database creation',
                'Progress tracking and analytics',
                'Collaborative study materials',
                'Interactive charts and insights',
                'Team workspace integration'
              ].map((feature, index) => (
                <div key={index} className="flex items-center">
                  <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center mr-3">
                    <CheckIcon />
                  </div>
                  <span className="text-sm" style={{ color: '#64748b' }}>{feature}</span>
                </div>
              ))}
            </div>

            {/* Removed Learn More button - integration details are self-explanatory */}
          </div>
        </div>

        {/* Integration Benefits */}
        <div className="mt-20 text-center">
          <div 
            className="inline-flex items-center gap-8 px-8 py-6 rounded-2xl"
            style={{ 
              background: 'rgba(245, 243, 255, 0.4)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(224, 231, 255, 0.6)',
            }}
          >
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: '#2D1B69' }}>15GB</div>
              <div className="text-sm" style={{ color: '#64748b' }}>Free Storage</div>
            </div>
            <div className="w-px h-12 bg-gray-300" />
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: '#2D1B69' }}>∞</div>
              <div className="text-sm" style={{ color: '#64748b' }}>Sync Devices</div>
            </div>
            <div className="w-px h-12 bg-gray-300" />
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: '#2D1B69' }}>24/7</div>
              <div className="text-sm" style={{ color: '#64748b' }}>Auto Backup</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default IntegrationsSection;