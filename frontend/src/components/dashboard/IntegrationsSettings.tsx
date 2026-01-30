import React, { useState } from 'react';
import { useThemeColors } from '../../hooks/useTheme';

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24">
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
  <div className="w-5 h-5 bg-black rounded flex items-center justify-center">
    <span className="text-white text-xs font-bold">N</span>
  </div>
);

const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

const IntegrationsSettings = () => {
  const colors = useThemeColors();
  const [googleConnected, setGoogleConnected] = useState(false);
  const [notionConnected, setNotionConnected] = useState(false);
  const [proctoringEnabled, setProctoringEnabled] = useState(false);
  const [proctoringSettings, setProctoringSettings] = useState({
    maxWarnings: 3,
    strictMode: false,
    enabledByDefault: false
  });

  const handleGoogleConnect = () => {
    if (googleConnected) {
      // Disconnect logic
      setGoogleConnected(false);
    } else {
      // Connect logic - would redirect to Google OAuth
      console.log('Connecting to Google Drive...');
      // For demo purposes, just set as connected
      setGoogleConnected(true);
    }
  };

  const handleNotionConnect = () => {
    if (notionConnected) {
      // Disconnect logic
      setNotionConnected(false);
    } else {
      // Connect logic - would redirect to Notion OAuth
      console.log('Connecting to Notion...');
      // For demo purposes, just set as connected
      setNotionConnected(true);
    }
  };

  return (
    <div className="rounded-2xl p-6 shadow-sm" style={{ backgroundColor: colors.surface }}>
      <h2 className="text-xl font-semibold mb-4" style={{ color: colors.text }}>
        Integrations & Features
      </h2>
      
      <div className="space-y-6">
        {/* Google Drive Integration */}
        <div className="p-4 rounded-lg border" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <GoogleIcon />
              <div>
                <h3 className="font-medium" style={{ color: colors.text }}>
                  Google Drive
                </h3>
                <p className="text-sm" style={{ color: colors.textSecondary }}>
                  {googleConnected ? 'Connected - Auto backup enabled' : 'Connect for cloud storage and backup'}
                </p>
              </div>
            </div>
            <button
              onClick={handleGoogleConnect}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                googleConnected 
                  ? 'text-red-600 hover:bg-red-50' 
                  : 'text-blue-600 hover:bg-blue-50'
              }`}
              style={{ 
                border: `1px solid ${googleConnected ? '#fecaca' : '#93c5fd'}`,
                backgroundColor: googleConnected ? '#fef2f2' : '#eff6ff'
              }}
            >
              {googleConnected ? 'Disconnect' : 'Connect'}
            </button>
          </div>
          
          {googleConnected && (
            <div className="space-y-2 text-sm" style={{ color: colors.textSecondary }}>
              <div className="flex items-center justify-between">
                <span>Storage used:</span>
                <span>2.3GB / 15GB</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Auto backup:</span>
                <span className="text-green-600">Enabled</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last sync:</span>
                <span>2 minutes ago</span>
              </div>
            </div>
          )}
        </div>

        {/* Notion Integration */}
        <div className="p-4 rounded-lg border" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <NotionIcon />
              <div>
                <h3 className="font-medium" style={{ color: colors.text }}>
                  Notion
                </h3>
                <p className="text-sm" style={{ color: colors.textSecondary }}>
                  {notionConnected ? 'Connected - Workspace sync enabled' : 'Connect for workspace organization'}
                </p>
              </div>
            </div>
            <button
              onClick={handleNotionConnect}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                notionConnected 
                  ? 'text-red-600 hover:bg-red-50' 
                  : 'text-gray-800 hover:bg-gray-50'
              }`}
              style={{ 
                border: `1px solid ${notionConnected ? '#fecaca' : '#d1d5db'}`,
                backgroundColor: notionConnected ? '#fef2f2' : '#f9fafb'
              }}
            >
              {notionConnected ? 'Disconnect' : 'Connect'}
            </button>
          </div>
          
          {notionConnected && (
            <div className="space-y-2 text-sm" style={{ color: colors.textSecondary }}>
              <div className="flex items-center justify-between">
                <span>Workspace:</span>
                <span>My Study Space</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Databases created:</span>
                <span>2</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last sync:</span>
                <span>5 minutes ago</span>
              </div>
            </div>
          )}
        </div>

        {/* Proctoring Settings */}
        <div className="p-4 rounded-lg border" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="p-1 rounded" style={{ backgroundColor: 'rgba(220, 38, 38, 0.1)' }}>
                <ShieldIcon />
              </div>
              <div>
                <h3 className="font-medium" style={{ color: colors.text }}>
                  Proctoring System
                </h3>
                <p className="text-sm" style={{ color: colors.textSecondary }}>
                  Anti-cheating and test security features
                </p>
              </div>
            </div>
            <button
              onClick={() => setProctoringEnabled(!proctoringEnabled)}
              className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
              style={{ backgroundColor: proctoringEnabled ? colors.primary : colors.border }}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  proctoringEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {proctoringEnabled && (
            <div className="space-y-4 pt-4 border-t" style={{ borderColor: colors.border }}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-sm" style={{ color: colors.text }}>
                    Enable by Default
                  </h4>
                  <p className="text-xs" style={{ color: colors.textSecondary }}>
                    Automatically enable proctoring for new tests
                  </p>
                </div>
                <button
                  onClick={() => setProctoringSettings(prev => ({ ...prev, enabledByDefault: !prev.enabledByDefault }))}
                  className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
                  style={{ backgroundColor: proctoringSettings.enabledByDefault ? colors.primary : colors.border }}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      proctoringSettings.enabledByDefault ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-sm" style={{ color: colors.text }}>
                    Strict Mode
                  </h4>
                  <p className="text-xs" style={{ color: colors.textSecondary }}>
                    Lower tolerance for violations
                  </p>
                </div>
                <button
                  onClick={() => setProctoringSettings(prev => ({ ...prev, strictMode: !prev.strictMode }))}
                  className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
                  style={{ backgroundColor: proctoringSettings.strictMode ? colors.primary : colors.border }}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      proctoringSettings.strictMode ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: colors.text }}>
                  Maximum Warnings: {proctoringSettings.maxWarnings}
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={proctoringSettings.maxWarnings}
                  onChange={(e) => setProctoringSettings(prev => ({ ...prev, maxWarnings: parseInt(e.target.value) }))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                  style={{ backgroundColor: colors.border }}
                />
                <div className="flex justify-between text-xs mt-1" style={{ color: colors.textSecondary }}>
                  <span>1 (Strict)</span>
                  <span>5 (Lenient)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Integration Benefits */}
        <div className="p-4 rounded-lg" style={{ backgroundColor: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
          <h4 className="font-medium text-sm mb-2" style={{ color: '#2563eb' }}>
            Integration Benefits
          </h4>
          <ul className="text-xs space-y-1" style={{ color: '#3b82f6' }}>
            <li>• Google Drive: 15GB free storage, automatic backup, cross-device sync</li>
            <li>• Notion: Workspace organization, progress tracking, team collaboration</li>
            <li>• Proctoring: Secure testing, violation detection, integrity scoring</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default IntegrationsSettings;