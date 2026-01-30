// Frontend validation utilities for password reset functionality

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  warnings?: string[];
}

export interface PasswordStrength {
  score: number; // 0-4 (weak to very strong)
  feedback: string[];
  isValid: boolean;
}

// Email validation
export class EmailValidator {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  private static readonly MAX_EMAIL_LENGTH = 254;

  static validate(email: string): ValidationResult {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      return { isValid: false, error: 'Email is required' };
    }

    if (trimmedEmail.length > this.MAX_EMAIL_LENGTH) {
      return { isValid: false, error: 'Email is too long' };
    }

    if (!this.EMAIL_REGEX.test(trimmedEmail)) {
      return { isValid: false, error: 'Please enter a valid email address' };
    }

    return { isValid: true };
  }

  static sanitize(email: string): string {
    return email.toLowerCase().trim();
  }
}

// Password validation with strength checking
export class PasswordValidator {
  private static readonly MIN_LENGTH = 8;
  private static readonly MAX_LENGTH = 128;

  static validate(password: string): ValidationResult {
    if (!password) {
      return { isValid: false, error: 'Password is required' };
    }

    if (password.length < this.MIN_LENGTH) {
      return { isValid: false, error: `Password must be at least ${this.MIN_LENGTH} characters long` };
    }

    if (password.length > this.MAX_LENGTH) {
      return { isValid: false, error: 'Password is too long' };
    }

    if (!/[A-Z]/.test(password)) {
      return { isValid: false, error: 'Password must contain at least one uppercase letter' };
    }

    if (!/[a-z]/.test(password)) {
      return { isValid: false, error: 'Password must contain at least one lowercase letter' };
    }

    if (!/\d/.test(password)) {
      return { isValid: false, error: 'Password must contain at least one number' };
    }

    return { isValid: true };
  }

  static checkStrength(password: string): PasswordStrength {
    let score = 0;
    const feedback: string[] = [];

    if (!password) {
      return { score: 0, feedback: ['Password is required'], isValid: false };
    }

    // Length check
    if (password.length >= 8) score++;
    else feedback.push('Use at least 8 characters');

    if (password.length >= 12) score++;
    else if (password.length >= 8) feedback.push('Consider using 12+ characters for better security');

    // Character variety
    if (/[a-z]/.test(password)) score++;
    else feedback.push('Add lowercase letters');

    if (/[A-Z]/.test(password)) score++;
    else feedback.push('Add uppercase letters');

    if (/\d/.test(password)) score++;
    else feedback.push('Add numbers');

    if (/[^A-Za-z0-9]/.test(password)) {
      score++;
      if (feedback.length === 0) feedback.push('Great! Your password includes special characters');
    } else {
      feedback.push('Consider adding special characters (!@#$%^&*)');
    }

    // Common patterns check
    if (/(.)\1{2,}/.test(password)) {
      score = Math.max(0, score - 1);
      feedback.push('Avoid repeating characters');
    }

    if (/123|abc|qwe|password|admin/i.test(password)) {
      score = Math.max(0, score - 1);
      feedback.push('Avoid common patterns and words');
    }

    const isValid = score >= 3; // Minimum score for acceptance

    return { score: Math.min(score, 4), feedback, isValid };
  }

  static validateConfirmation(password: string, confirmPassword: string): ValidationResult {
    if (!confirmPassword) {
      return { isValid: false, error: 'Please confirm your password' };
    }

    if (password !== confirmPassword) {
      return { isValid: false, error: 'Passwords do not match' };
    }

    return { isValid: true };
  }
}

// Security answer validation
export class SecurityAnswerValidator {
  private static readonly MAX_ANSWER_LENGTH = 500;

  static validate(answer: string, questionType?: string): ValidationResult {
    const trimmedAnswer = answer.trim();

    if (!trimmedAnswer) {
      return { isValid: false, error: 'Answer is required' };
    }

    if (trimmedAnswer.length > this.MAX_ANSWER_LENGTH) {
      return { isValid: false, error: 'Answer is too long' };
    }

    // Type-specific validation
    if (questionType === 'age' || questionType === 'quizCount') {
      if (!/^\d+$/.test(trimmedAnswer)) {
        return { isValid: false, error: 'Please enter a valid number' };
      }

      const num = parseInt(trimmedAnswer, 10);
      if (questionType === 'age' && (num < 1 || num > 150)) {
        return { isValid: false, error: 'Please enter a valid age' };
      }

      if (questionType === 'quizCount' && num < 0) {
        return { isValid: false, error: 'Quiz count cannot be negative' };
      }
    }

    return { isValid: true };
  }

  static sanitize(answer: string): string {
    return answer.trim();
  }
}

// Form validation utilities
export class FormValidator {
  static validateField(
    value: string,
    fieldType: 'email' | 'password' | 'confirmPassword' | 'securityAnswer',
    additionalData?: { password?: string; questionType?: string }
  ): ValidationResult {
    switch (fieldType) {
      case 'email':
        return EmailValidator.validate(value);
      
      case 'password':
        return PasswordValidator.validate(value);
      
      case 'confirmPassword':
        if (!additionalData?.password) {
          return { isValid: false, error: 'Original password is required for confirmation' };
        }
        return PasswordValidator.validateConfirmation(additionalData.password, value);
      
      case 'securityAnswer':
        return SecurityAnswerValidator.validate(value, additionalData?.questionType);
      
      default:
        return { isValid: false, error: 'Unknown field type' };
    }
  }

  static validateForm(fields: Record<string, string>, fieldTypes: Record<string, string>): Record<string, ValidationResult> {
    const results: Record<string, ValidationResult> = {};

    for (const [fieldName, fieldValue] of Object.entries(fields)) {
      const fieldType = fieldTypes[fieldName];
      if (fieldType) {
        results[fieldName] = this.validateField(
          fieldValue,
          fieldType as any,
          fieldName === 'confirmPassword' ? { password: fields.password } : undefined
        );
      }
    }

    return results;
  }
}

// Real-time validation debouncing
export class ValidationDebouncer {
  private static timers: Record<string, number> = {};

  static debounce(
    key: string,
    callback: () => void,
    delay: number = 300
  ): void {
    if (this.timers[key]) {
      clearTimeout(this.timers[key]);
    }

    this.timers[key] = setTimeout(() => {
      callback();
      delete this.timers[key];
    }, delay);
  }

  static clearDebounce(key: string): void {
    if (this.timers[key]) {
      clearTimeout(this.timers[key]);
      delete this.timers[key];
    }
  }
}