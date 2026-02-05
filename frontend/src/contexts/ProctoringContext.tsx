import React, { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';

export interface ProctoringViolation {
  id: string;
  type: 'tab_switch' | 'focus_loss' | 'copy_paste' | 'right_click' | 'dev_tools' | 'suspicious_keys';
  timestamp: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

export interface ProctoringState {
  isActive: boolean;
  violations: ProctoringViolation[];
  warningCount: number;
  maxWarnings: number;
  testId: string | null;
}

interface ProctoringContextType {
  state: ProctoringState;
  startProctoring: (testId: string) => void;
  stopProctoring: () => void;
  recordViolation: (violation: Omit<ProctoringViolation, 'id' | 'timestamp'>) => void;
  showWarning: ProctoringViolation | null;
  setShowWarning: (violation: ProctoringViolation | null) => void;
  onTestAutoSubmit?: () => void;
  setOnTestAutoSubmit: (callback: () => void) => void;
}

const ProctoringContext = createContext<ProctoringContextType | null>(null);

export const useProctoringContext = () => {
  const context = useContext(ProctoringContext);
  if (!context) {
    throw new Error('useProctoringContext must be used within a ProctoringProvider');
  }
  return context;
};

interface ProctoringProviderProps {
  children: ReactNode;
}

export const ProctoringProvider: React.FC<ProctoringProviderProps> = ({ children }) => {
  const [state, setState] = useState<ProctoringState>({
    isActive: false,
    violations: [],
    warningCount: 0,
    maxWarnings: 3,
    testId: null
  });

  const [showWarning, setShowWarning] = useState<ProctoringViolation | null>(null);
  const [onTestAutoSubmit, setOnTestAutoSubmit] = useState<(() => void) | undefined>();

  const recordViolation = useCallback((violation: Omit<ProctoringViolation, 'id' | 'timestamp'>) => {
    const newViolation: ProctoringViolation = {
      ...violation,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString()
    };

    setState(prev => {
      const newWarningCount = prev.warningCount + (violation.severity === 'high' ? 2 : 1);
      
      // Show warning to user
      setShowWarning(newViolation);

      // Auto-submit test if too many violations
      if (newWarningCount >= prev.maxWarnings && onTestAutoSubmit) {
        setTimeout(() => {
          onTestAutoSubmit();
        }, 2000); // Give user time to see the final warning
      }

      return {
        ...prev,
        violations: [...prev.violations, newViolation],
        warningCount: newWarningCount
      };
    });
  }, [onTestAutoSubmit]);

  const startProctoring = useCallback((testId: string) => {
    setState(prev => ({
      ...prev,
      isActive: true,
      testId,
      violations: [],
      warningCount: 0
    }));
  }, []);

  const stopProctoring = useCallback(() => {
    setState(prev => ({
      ...prev,
      isActive: false,
      testId: null
    }));
    setShowWarning(null);
  }, []);

  const value: ProctoringContextType = {
    state,
    startProctoring,
    stopProctoring,
    recordViolation,
    showWarning,
    setShowWarning,
    onTestAutoSubmit,
    setOnTestAutoSubmit
  };

  return (
    <ProctoringContext.Provider value={value}>
      {children}
    </ProctoringContext.Provider>
  );
};