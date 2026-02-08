// Error logging utilities for password reset functionality
export interface ErrorLogEntry {
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'debug';
  operation: string;
  userId?: string;
  email?: string;
  sessionId?: string;
  error?: string;
  details?: Record<string, any>;
}

export class ErrorLogger {
  /**
   * Log password reset operation events
   */
  static log(entry: Omit<ErrorLogEntry, 'timestamp'>): void {
    const logEntry: ErrorLogEntry = {
      ...entry,
      timestamp: new Date()
    };

    // Format log message
    const message = this.formatLogMessage(logEntry);

    // Log to console with appropriate level
    switch (entry.level) {
      case 'error':
        console.error(message);
        break;
      case 'warn':
        console.warn(message);
        break;
      case 'info':
        console.info(message);
        break;
      case 'debug':
        console.debug(message);
        break;
    }

    // In production, you might want to send logs to external service
    if (process.env.NODE_ENV === 'production' && entry.level === 'error') {
      this.sendToExternalLogger(logEntry);
    }
  }

  /**
   * Log password reset initiation
   */
  static logResetInitiation(email: string, success: boolean, error?: string): void {
    this.log({
      level: success ? 'info' : 'warn',
      operation: 'password_reset_initiation',
      email: this.maskEmail(email),
      error,
      details: { success }
    });
  }

  /**
   * Log security question validation
   */
  static logSecurityValidation(sessionId: string, success: boolean, questionType: string, error?: string): void {
    this.log({
      level: success ? 'info' : 'warn',
      operation: 'security_question_validation',
      sessionId,
      error,
      details: { success, questionType }
    });
  }

  /**
   * Log password reset completion
   */
  static logPasswordReset(userId: string, success: boolean, error?: string): void {
    this.log({
      level: success ? 'info' : 'error',
      operation: 'password_reset_completion',
      userId,
      error,
      details: { success }
    });
  }

  /**
   * Log rate limiting events
   */
  static logRateLimit(email: string, attempts: number, allowed: boolean): void {
    this.log({
      level: allowed ? 'info' : 'warn',
      operation: 'rate_limit_check',
      email: this.maskEmail(email),
      details: { attempts, allowed }
    });
  }

  /**
   * Log validation errors
   */
  static logValidationError(operation: string, field: string, error: string, value?: string): void {
    this.log({
      level: 'warn',
      operation: 'validation_error',
      error: `${field}: ${error}`,
      details: { 
        operation, 
        field, 
        valueLength: value?.length || 0 
      }
    });
  }

  /**
   * Log database errors
   */
  static logDatabaseError(operation: string, error: string, details?: Record<string, any>): void {
    this.log({
      level: 'error',
      operation: 'database_error',
      error,
      details: { operation, ...details }
    });
  }

  /**
   * Log security events
   */
  static logSecurityEvent(event: string, details: Record<string, any>): void {
    this.log({
      level: 'warn',
      operation: 'security_event',
      error: event,
      details
    });
  }

  /**
   * Format log message for console output
   */
  private static formatLogMessage(entry: ErrorLogEntry): string {
    const timestamp = entry.timestamp.toISOString();
    const level = entry.level.toUpperCase().padEnd(5);
    const operation = entry.operation.padEnd(30);
    
    let message = `[${timestamp}] ${level} ${operation}`;
    
    if (entry.userId) {
      message += ` userId=${entry.userId}`;
    }
    
    if (entry.email) {
      message += ` email=${entry.email}`;
    }
    
    if (entry.sessionId) {
      message += ` sessionId=${entry.sessionId}`;
    }
    
    if (entry.error) {
      message += ` error="${entry.error}"`;
    }
    
    if (entry.details && Object.keys(entry.details).length > 0) {
      message += ` details=${JSON.stringify(entry.details)}`;
    }
    
    return message;
  }

  /**
   * Mask email for privacy in logs
   */
  private static maskEmail(email: string): string {
    const [localPart, domain] = email.split('@');
    if (!domain) return '***@***';
    
    const maskedLocal = localPart.length > 2 
      ? localPart.substring(0, 2) + '*'.repeat(localPart.length - 2)
      : '**';
    
    return `${maskedLocal}@${domain}`;
  }

  /**
   * Send critical errors to external logging service
   * This is a placeholder for production logging integration
   */
  private static sendToExternalLogger(entry: ErrorLogEntry): void {
    // In production, integrate with services like:
    // - Sentry
    // - LogRocket
    // - DataDog
    // - CloudWatch
    
    // For now, just ensure it's logged to console
    console.error('CRITICAL ERROR:', JSON.stringify(entry, null, 2));
  }
}

// Error response utilities
export class ErrorResponseBuilder {
  /**
   * Build standardized error response
   */
  static buildErrorResponse(
    statusCode: number, 
    message: string, 
    operation: string,
    details?: Record<string, any>
  ): { success: false; error: string; code: number } {
    
    // Log the error
    ErrorLogger.log({
      level: 'error',
      operation,
      error: message,
      details: { statusCode, ...details }
    });

    return {
      success: false,
      error: message,
      code: statusCode
    };
  }

  /**
   * Build validation error response
   */
  static buildValidationError(field: string, message: string): { success: false; error: string; code: number } {
    ErrorLogger.logValidationError('input_validation', field, message);
    
    return {
      success: false,
      error: message,
      code: 400
    };
  }

  /**
   * Build rate limit error response
   */
  static buildRateLimitError(remainingAttempts: number): { success: false; error: string; code: number; remainingAttempts: number } {
    return {
      success: false,
      error: 'Too many reset attempts. Please try again later.',
      code: 429,
      remainingAttempts
    };
  }
}