import { useEffect } from 'react';
import type { ProctoringViolation } from '../contexts/ProctoringContext';

export const useFocusMonitoring = (
  recordViolation: (violation: Omit<ProctoringViolation, 'id' | 'timestamp'>) => void,
  isActive: boolean
) => {
  useEffect(() => {
    if (!isActive) return;

    let focusLostTime: number | null = null;
    let tabSwitchCount = 0;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        focusLostTime = Date.now();
        tabSwitchCount++;
        
        recordViolation({
          type: 'tab_switch',
          description: `Tab switched or window minimized (occurrence #${tabSwitchCount})`,
          severity: tabSwitchCount > 2 ? 'high' : 'medium'
        });
      } else if (focusLostTime) {
        const timeAway = Date.now() - focusLostTime;
        if (timeAway > 5000) { // More than 5 seconds away
          recordViolation({
            type: 'focus_loss',
            description: `Extended focus loss: ${Math.round(timeAway / 1000)} seconds`,
            severity: 'high'
          });
        }
        focusLostTime = null;
      }
    };

    const handleWindowBlur = () => {
      recordViolation({
        type: 'focus_loss',
        description: 'Window lost focus',
        severity: 'medium'
      });
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        recordViolation({
          type: 'focus_loss',
          description: 'Exited fullscreen mode',
          severity: 'high'
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isActive, recordViolation]);
};