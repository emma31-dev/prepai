import React, { useState } from 'react';
import { Shield, Eye, AlertTriangle, Monitor, Lock, Clock } from 'lucide-react';

interface ProctoringSetupProps {
  onStartTest: () => void;
  testTitle: string;
  questionCount: number;
  timeLimit: number;
}

export const ProctoringSetup: React.FC<ProctoringSetupProps> = ({
  onStartTest,
  testTitle,
  questionCount,
  timeLimit
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const [fullscreenSupported] = useState(!!document.documentElement.requestFullscreen);

  const handleStartTest = () => {
    if (!acknowledged) return;
    onStartTest();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{ backgroundColor: "#f8fafc" }}>
      {/* Background Blobs */}
      <div className="fixed -top-20 -left-20 w-125 h-125 rounded-full opacity-15 blur-[80px]" style={{ backgroundColor: "#581c87" }} />
      <div className="fixed -bottom-20 -right-20 w-100 h-100 rounded-full opacity-15 blur-[80px]" style={{ backgroundColor: "#581c87" }} />

      <div
        className="w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden"
        style={{
          background: "rgba(255, 255, 255, 0.9)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255, 255, 255, 0.4)",
        }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
          <div className="flex items-center space-x-3 mb-2">
            <Shield className="w-8 h-8" />
            <h1 className="text-2xl font-bold">Proctored Test Environment</h1>
          </div>
          <p className="text-blue-100">
            {testTitle} • {questionCount} Questions • {timeLimit} Minutes
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Test Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-3 p-4 bg-blue-50 rounded-lg">
              <Monitor className="w-6 h-6 text-blue-600" />
              <div>
                <div className="font-semibold text-blue-900">Questions</div>
                <div className="text-blue-700">{questionCount}</div>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-4 bg-purple-50 rounded-lg">
              <Clock className="w-6 h-6 text-purple-600" />
              <div>
                <div className="font-semibold text-purple-900">Time Limit</div>
                <div className="text-purple-700">{timeLimit} minutes</div>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-4 bg-orange-50 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-orange-600" />
              <div>
                <div className="font-semibold text-orange-900">Max Warnings</div>
                <div className="text-orange-700">3 violations</div>
              </div>
            </div>
          </div>

          {/* Proctoring Rules */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center text-red-800">
              <Eye className="w-5 h-5 mr-2" />
              Proctoring Rules & Monitoring
            </h2>
            
            <div className="space-y-4 text-sm text-red-700">
              <p className="font-medium">
                This test is monitored to ensure academic integrity. The following activities are <strong>strictly prohibited</strong>:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ul className="space-y-2">
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Switching tabs or applications</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Opening developer tools (F12, Ctrl+Shift+I)</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Copy/paste operations (Ctrl+C, Ctrl+V)</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Right-clicking or context menus</span>
                  </li>
                </ul>
                <ul className="space-y-2">
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Minimizing the browser window</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Refreshing the page (F5, Ctrl+R)</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Printing or taking screenshots</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Exiting fullscreen mode</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Warning System */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
            <h3 className="font-semibold text-orange-800 mb-3 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Warning System
            </h3>
            <div className="space-y-2 text-sm text-orange-700">
              <p>• You will receive up to <strong>3 warnings</strong> for violations</p>
              <p>• High-severity violations count as <strong>2 warnings</strong></p>
              <p>• Exceeding the limit will result in <strong>automatic test submission</strong></p>
              <p>• Your current progress will be saved and graded</p>
            </div>
          </div>

          {/* System Requirements */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="font-semibold text-blue-800 mb-3 flex items-center">
              <Lock className="w-5 h-5 mr-2" />
              System Requirements
            </h3>
            <div className="space-y-2 text-sm text-blue-700">
              <p>• {fullscreenSupported ? '✅' : '❌'} Fullscreen mode {fullscreenSupported ? 'supported' : 'not supported'}</p>
              <p>• ✅ JavaScript enabled</p>
              <p>• ✅ Stable internet connection required</p>
              <p>• ⚠️ Close all other applications and browser tabs</p>
            </div>
          </div>

          {/* Acknowledgment */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
            <label className="flex items-start space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div className="text-sm text-gray-700">
                <p className="font-medium mb-1">I acknowledge and agree to the following:</p>
                <ul className="space-y-1 text-xs">
                  <li>• I understand the proctoring rules and monitoring system</li>
                  <li>• I will not engage in any prohibited activities during the test</li>
                  <li>• I understand that violations may result in automatic test submission</li>
                  <li>• I consent to the monitoring of my test-taking behavior</li>
                </ul>
              </div>
            </label>
          </div>

          {/* Start Button */}
          <div className="flex justify-center pt-4">
            <button
              onClick={handleStartTest}
              disabled={!acknowledged}
              className={`px-8 py-4 rounded-xl font-bold text-lg shadow-lg transition-all ${
                acknowledged
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white transform hover:scale-105'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {acknowledged ? 'Start Proctored Test' : 'Please Acknowledge Terms Above'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};