// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Password validation regex - at least one lowercase, uppercase, and digit
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

// Session ID format - 32 hex characters
const SESSION_ID_REGEX = /^[a-f0-9]{32}$/;

// Reset token format - 64 hex characters
const RESET_TOKEN_REGEX = /^[a-f0-9]{64}$/;

// Validation result types
export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Input validation utilities
export class InputValidator {
  /**
   * Validate email input
   */
  static validateEmail(email: unknown): ValidationResult<string> {
    if (typeof email !== 'string') {
      return { success: false, error: 'Email must be a string' };
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedEmail.length === 0) {
      return { success: false, error: 'Email is required' };
    }

    if (trimmedEmail.length > 254) {
      return { success: false, error: 'Email is too long' };
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return { success: false, error: 'Invalid email format' };
    }

    return { success: true, data: trimmedEmail };
  }

  /**
   * Validate password input
   */
  static validatePassword(password: unknown): ValidationResult<string> {
    if (typeof password !== 'string') {
      return { success: false, error: 'Password must be a string' };
    }

    if (password.length < 8) {
      return { success: false, error: 'Password must be at least 8 characters long' };
    }

    if (password.length > 128) {
      return { success: false, error: 'Password is too long' };
    }

    if (!PASSWORD_REGEX.test(password)) {
      return { success: false, error: 'Password must contain at least one lowercase letter, one uppercase letter, and one number' };
    }

    return { success: true, data: password };
  }

  /**
   * Validate and sanitize security question answer
   */
  static validateSecurityAnswer(answer: unknown): ValidationResult<string> {
    if (typeof answer !== 'string') {
      return { success: false, error: 'Answer must be a string' };
    }

    const trimmedAnswer = answer.trim();

    if (trimmedAnswer.length === 0) {
      return { success: false, error: 'Answer is required' };
    }

    if (trimmedAnswer.length > 500) {
      return { success: false, error: 'Answer is too long' };
    }

    return { success: true, data: trimmedAnswer };
  }

  /**
   * Validate session ID format
   */
  static validateSessionId(sessionId: unknown): ValidationResult<string> {
    if (typeof sessionId !== 'string') {
      return { success: false, error: 'Session ID must be a string' };
    }

    if (!SESSION_ID_REGEX.test(sessionId)) {
      return { success: false, error: 'Invalid session ID format' };
    }

    return { success: true, data: sessionId };
  }

  /**
   * Validate reset token format
   */
  static validateResetToken(token: unknown): ValidationResult<string> {
    if (typeof token !== 'string') {
      return { success: false, error: 'Reset token must be a string' };
    }

    if (!RESET_TOKEN_REGEX.test(token)) {
      return { success: false, error: 'Invalid reset token format' };
    }

    return { success: true, data: token };
  }
}

// Sanitization utilities
export class InputSanitizer {
  /**
   * Sanitize security question answer for comparison
   * Removes extra whitespace, normalizes case for text answers
   */
  static sanitizeSecurityAnswer(answer: string, questionType: 'lastQuiz' | 'age' | 'quizCount'): string {
    // Basic sanitization - trim whitespace
    let sanitized = answer.trim();

    switch (questionType) {
      case 'lastQuiz':
        // For quiz names, normalize case and remove extra spaces
        sanitized = sanitized.toLowerCase().replace(/\s+/g, ' ');
        break;
      
      case 'age':
      case 'quizCount':
        // For numeric answers, remove any non-digit characters
        sanitized = sanitized.replace(/\D/g, '');
        break;
    }

    return sanitized;
  }

  /**
   * Sanitize email input
   */
  static sanitizeEmail(email: string): string {
    return email.toLowerCase().trim();
  }

  /**
   * Remove potentially dangerous characters from user input
   */
  static sanitizeUserInput(input: string): string {
    return input
      .trim()
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/['"]/g, '') // Remove quotes that could cause issues
      .substring(0, 1000); // Limit length
  }
}

// Rate limiting validation
export class RateLimitValidator {
  /**
   * Validate rate limit parameters
   */
  static validateRateLimitConfig(attempts: number, windowHours: number): boolean {
    return attempts > 0 && attempts <= 100 && windowHours > 0 && windowHours <= 24;
  }

  /**
   * Check if rate limit window is valid
   */
  static isValidRateLimitWindow(windowStart: Date): boolean {
    const now = new Date();
    const maxWindow = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    return (now.getTime() - windowStart.getTime()) <= maxWindow;
  }
}