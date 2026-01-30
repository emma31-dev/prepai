// Accessibility utilities for password reset components

export interface AriaAttributes {
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
  'aria-live'?: 'polite' | 'assertive' | 'off';
  'aria-disabled'?: boolean;
  'role'?: string;
  'id'?: string;
}

export class AccessibilityHelper {
  /**
   * Generate ARIA attributes for form fields
   */
  static getFieldAriaAttributes(
    fieldId: string,
    hasError: boolean,
    isRequired: boolean = true,
    description?: string
  ): AriaAttributes {
    const attributes: AriaAttributes = {
      'aria-required': isRequired,
      'aria-invalid': hasError
    };

    if (hasError) {
      attributes['aria-describedby'] = `${fieldId}-error`;
    } else if (description) {
      attributes['aria-describedby'] = `${fieldId}-description`;
    }

    return attributes;
  }

  /**
   * Generate ARIA attributes for error messages
   */
  static getErrorAriaAttributes(fieldId: string): AriaAttributes {
    return {
      'id': `${fieldId}-error`,
      'role': 'alert',
      'aria-live': 'polite'
    };
  }

  /**
   * Generate ARIA attributes for loading states
   */
  static getLoadingAriaAttributes(isLoading: boolean, loadingText: string = 'Loading'): AriaAttributes {
    if (!isLoading) return {};

    return {
      'aria-live': 'polite',
      'aria-label': loadingText
    };
  }

  /**
   * Generate ARIA attributes for password strength indicators
   */
  static getPasswordStrengthAriaAttributes(strength: number, feedback: string[]): AriaAttributes {
    const strengthLabels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
    const strengthLabel = strengthLabels[Math.min(strength, 4)];
    
    return {
      'role': 'status',
      'aria-live': 'polite',
      'aria-label': `Password strength: ${strengthLabel}. ${feedback.join('. ')}`
    };
  }

  /**
   * Generate ARIA attributes for step indicators
   */
  static getStepAriaAttributes(currentStep: number, totalSteps: number, stepName: string): AriaAttributes {
    return {
      'role': 'region',
      'aria-label': `Step ${currentStep} of ${totalSteps}: ${stepName}`
    };
  }

  /**
   * Generate ARIA attributes for buttons with loading states
   */
  static getButtonAriaAttributes(isLoading: boolean, loadingText?: string, defaultText?: string): AriaAttributes {
    const attributes: AriaAttributes = {};

    if (isLoading) {
      attributes['aria-label'] = loadingText || 'Loading, please wait';
      attributes['aria-disabled'] = true;
    } else if (defaultText) {
      attributes['aria-label'] = defaultText;
    }

    return attributes;
  }
}

// Screen reader announcements
export class ScreenReaderAnnouncer {
  private static announceElement: HTMLElement | null = null;

  /**
   * Initialize the screen reader announcer
   */
  static initialize(): void {
    if (this.announceElement) return;

    this.announceElement = document.createElement('div');
    this.announceElement.setAttribute('aria-live', 'polite');
    this.announceElement.setAttribute('aria-atomic', 'true');
    this.announceElement.style.position = 'absolute';
    this.announceElement.style.left = '-10000px';
    this.announceElement.style.width = '1px';
    this.announceElement.style.height = '1px';
    this.announceElement.style.overflow = 'hidden';
    
    document.body.appendChild(this.announceElement);
  }

  /**
   * Announce a message to screen readers
   */
  static announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    if (!this.announceElement) {
      this.initialize();
    }

    if (this.announceElement) {
      this.announceElement.setAttribute('aria-live', priority);
      this.announceElement.textContent = message;
      
      // Clear after announcement to allow repeated messages
      setTimeout(() => {
        if (this.announceElement) {
          this.announceElement.textContent = '';
        }
      }, 1000);
    }
  }

  /**
   * Announce form validation errors
   */
  static announceValidationError(fieldName: string, error: string): void {
    this.announce(`${fieldName} error: ${error}`, 'assertive');
  }

  /**
   * Announce successful actions
   */
  static announceSuccess(message: string): void {
    this.announce(message, 'polite');
  }

  /**
   * Announce step changes
   */
  static announceStepChange(stepName: string, stepNumber: number, totalSteps: number): void {
    this.announce(`Now on step ${stepNumber} of ${totalSteps}: ${stepName}`, 'polite');
  }
}

// Focus management utilities
export class FocusManager {
  /**
   * Set focus to the first error field
   */
  static focusFirstError(formElement: HTMLFormElement): void {
    const errorField = formElement.querySelector('[aria-invalid="true"]') as HTMLElement;
    if (errorField) {
      errorField.focus();
    }
  }

  /**
   * Set focus to a specific element with error handling
   */
  static setFocus(elementId: string, delay: number = 0): void {
    setTimeout(() => {
      const element = document.getElementById(elementId);
      if (element) {
        element.focus();
      }
    }, delay);
  }

  /**
   * Trap focus within a modal or dialog
   */
  static trapFocus(containerElement: HTMLElement): () => void {
    const focusableElements = containerElement.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ) as NodeListOf<HTMLElement>;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    };

    containerElement.addEventListener('keydown', handleTabKey);

    // Return cleanup function
    return () => {
      containerElement.removeEventListener('keydown', handleTabKey);
    };
  }
}

// Keyboard navigation utilities
export class KeyboardNavigation {
  /**
   * Handle escape key to close modals
   */
  static handleEscapeKey(callback: () => void): (e: KeyboardEvent) => void {
    return (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        callback();
      }
    };
  }

  /**
   * Handle enter key for form submission
   */
  static handleEnterKey(callback: () => void): (e: KeyboardEvent) => void {
    return (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        callback();
      }
    };
  }
}