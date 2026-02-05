import React from 'react';
import { Shield, Eye, AlertTriangle } from 'lucide-react';

interface ProctoringStatusBarProps {
  isActive: boolean;
  warningCount: number;
  maxWarnings: number;
  violationCount: number;
}

export const ProctoringStatusBar: React.FC<ProctoringStatusBarProps> = ({
  isActive,
  warningCount,
  maxWarnings,
  violationCount
}) => {
  if (!isActive) return null;

  const getStatusColor = () => {
    const warningRatio = warningCount / maxWarnings;
    if (warningRatio >= 1) return 'bg-red-600';
    if (warningRatio >= 0.66) return 'bg-orange-600';
    return 'bg-green-600';
  };

  const getStatusText = () => {
    const warningRatio = warningCount / maxWarnings;
    if (warningRatio >= 1) return 'Critical - Auto-Submit Triggered';
    if (warningRatio >= 0.66) return 'High Risk - Final Warning';
    return 'Proctoring Active';
  };

  return (
    <div className={`${getStatusColor()} text-white px-4 py-2 text-sm flex items-center justify-between shadow-lg`}>
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <Shield className="w-4 h-4" />
          <span className="font-medium">{getStatusText()}</span>
        </div>
        
        <div className="flex items-center space-x-1">
          <Eye className="w-4 h-4" />
          <span className="text-xs">Monitoring</span>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {violationCount > 0 && (
          <div className="flex items-center space-x-1">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-xs">
              {violationCount} violation{violationCount !== 1 ? 's' : ''}
            </span>
          </div>
        )}
        
        <div className="flex items-center space-x-2">
          <span className="text-xs">Warnings:</span>
          <div className="flex space-x-1">
            {Array.from({ length: maxWarnings }, (_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full ${
                  i < warningCount ? 'bg-white' : 'bg-white bg-opacity-30'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-mono">
            {warningCount}/{maxWarnings}
          </span>
        </div>
      </div>
    </div>
  );
};