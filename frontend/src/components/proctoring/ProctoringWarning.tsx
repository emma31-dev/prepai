import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { ProctoringViolation } from '../../contexts/ProctoringContext';

interface ProctoringWarningProps {
  violation: ProctoringViolation;
  warningCount: number;
  maxWarnings: number;
  onDismiss: () => void;
}

export const ProctoringWarning: React.FC<ProctoringWarningProps> = ({
  violation,
  warningCount,
  maxWarnings,
  onDismiss
}) => {
  const remainingWarnings = maxWarnings - warningCount;
  const isLastWarning = remainingWarnings <= 0;
  const isFinalWarning = remainingWarnings === 1;

  const getSeverityColor = () => {
    if (isLastWarning) return 'red';
    if (isFinalWarning) return 'orange';
    return 'yellow';
  };

  const severityColor = getSeverityColor();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div 
        className={`bg-white rounded-lg p-6 max-w-md mx-4 border-2 ${
          severityColor === 'red' ? 'border-red-500' : 
          severityColor === 'orange' ? 'border-orange-500' : 
          'border-yellow-500'
        }`}
      >
        <div className="flex items-center mb-4">
          <AlertTriangle 
            className={`w-6 h-6 mr-2 ${
              severityColor === 'red' ? 'text-red-500' : 
              severityColor === 'orange' ? 'text-orange-500' : 
              'text-yellow-500'
            }`} 
          />
          <h3 className="text-lg font-semibold">
            {isLastWarning ? 'Test Will Be Auto-Submitted' : 
             isFinalWarning ? 'Final Warning' : 
             'Proctoring Alert'}
          </h3>
        </div>
        
        <p className="text-gray-700 mb-4">{violation.description}</p>
        
        <div 
          className={`p-3 rounded mb-4 ${
            severityColor === 'red' ? 'bg-red-50 text-red-800' : 
            severityColor === 'orange' ? 'bg-orange-50 text-orange-800' : 
            'bg-yellow-50 text-yellow-800'
          }`}
        >
          {isLastWarning ? (
            <p className="font-medium">
              You have exceeded the maximum number of warnings. Your test will be automatically submitted in a few seconds.
            </p>
          ) : isFinalWarning ? (
            <p className="font-medium">
              This is your final warning. Any additional violations will result in automatic test submission.
            </p>
          ) : (
            <p>
              Warning {warningCount} of {maxWarnings}. 
              {remainingWarnings > 1 ? ` ${remainingWarnings} warnings remaining.` : ' 1 warning remaining.'}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            onClick={onDismiss}
            className={`px-4 py-2 rounded font-medium ${
              severityColor === 'red' 
                ? 'bg-red-500 hover:bg-red-600 text-white' : 
              severityColor === 'orange'
                ? 'bg-orange-500 hover:bg-orange-600 text-white' :
                'bg-yellow-500 hover:bg-yellow-600 text-white'
            }`}
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};