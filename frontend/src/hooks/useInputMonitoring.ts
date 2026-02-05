import { useEffect } from 'react';
import type { ProctoringViolation } from '../contexts/ProctoringContext';

export const useInputMonitoring = (
  recordViolation: (violation: Omit<ProctoringViolation, 'id' | 'timestamp'>) => void,
  isActive: boolean
) => {
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Detect suspicious key combinations
      const suspiciousKeys = [
        { keys: ['F12'], description: 'Developer tools shortcut (F12)' },
        { keys: ['Control', 'Shift', 'I'], description: 'Developer tools shortcut (Ctrl+Shift+I)' },
        { keys: ['Control', 'Shift', 'J'], description: 'Console shortcut (Ctrl+Shift+J)' },
        { keys: ['Control', 'U'], description: 'View source shortcut (Ctrl+U)' },
        { keys: ['Control', 'Shift', 'C'], description: 'Inspect element shortcut (Ctrl+Shift+C)' },
        { keys: ['Alt', 'Tab'], description: 'Alt+Tab window switching' },
        { keys: ['Control', 'Tab'], description: 'Ctrl+Tab tab switching' },
        { keys: ['Control', 'Shift', 'Delete'], description: 'Clear browsing data shortcut' },
        { keys: ['Control', 'H'], description: 'History shortcut (Ctrl+H)' },
        { keys: ['Control', 'J'], description: 'Downloads shortcut (Ctrl+J)' }
      ];

      for (const combo of suspiciousKeys) {
        const isComboPressed = combo.keys.every(key => {
          if (key === 'Control') return e.ctrlKey;
          if (key === 'Shift') return e.shiftKey;
          if (key === 'Alt') return e.altKey;
          return e.key === key;
        });

        if (isComboPressed) {
          e.preventDefault();
          recordViolation({
            type: 'suspicious_keys',
            description: combo.description,
            severity: 'high'
          });
          return;
        }
      }

      // Detect copy/paste attempts
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        const actionMap: Record<string, string> = {
          'c': 'Copy',
          'v': 'Paste',
          'x': 'Cut',
          'a': 'Select All'
        };
        recordViolation({
          type: 'copy_paste',
          description: `${actionMap[e.key.toLowerCase()]} attempt (Ctrl+${e.key.toUpperCase()})`,
          severity: 'medium'
        });
      }

      // Detect refresh attempts
      if ((e.ctrlKey && e.key === 'r') || e.key === 'F5') {
        e.preventDefault();
        recordViolation({
          type: 'suspicious_keys',
          description: 'Page refresh attempt',
          severity: 'high'
        });
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordViolation({
        type: 'right_click',
        description: 'Right-click context menu attempt',
        severity: 'low'
      });
    };

    const handleDevToolsOpen = () => {
      const threshold = 160;
      const heightDiff = window.outerHeight - window.innerHeight;
      const widthDiff = window.outerWidth - window.innerWidth;
      
      if (heightDiff > threshold || widthDiff > threshold) {
        recordViolation({
          type: 'dev_tools',
          description: 'Developer tools detected (window size change)',
          severity: 'high'
        });
      }
    };

    const handlePrint = (e: Event) => {
      e.preventDefault();
      recordViolation({
        type: 'suspicious_keys',
        description: 'Print attempt detected',
        severity: 'medium'
      });
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      recordViolation({
        type: 'focus_loss',
        description: 'Attempted to leave the page',
        severity: 'high'
      });
      e.preventDefault();
      e.returnValue = 'Are you sure you want to leave? Your test progress may be lost.';
      return e.returnValue;
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('beforeprint', handlePrint);
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    // Check for dev tools every 2 seconds
    const devToolsInterval = setInterval(handleDevToolsOpen, 2000);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('beforeprint', handlePrint);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      clearInterval(devToolsInterval);
    };
  }, [isActive, recordViolation]);
};