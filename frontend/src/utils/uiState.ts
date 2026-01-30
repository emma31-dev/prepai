// UI state management utilities for password reset components

export interface LoadingState {
  isLoading: boolean;
  operation?: string;
  progress?: number;
  message?: string;
}

export interface ErrorState {
  hasError: boolean;
  message?: string;
  type?: 'validation' | 'network' | 'server' | 'timeout';
  field?: string;
  retryable?: boolean;
}

export interface SuccessState {
  hasSuccess: boolean;
  message?: string;
  autoHide?: boolean;
  duration?: number;
}

// Loading state manager
export class LoadingStateManager {
  private static readonly DEFAULT_MESSAGES = {
    initiating: 'Sending request...',
    validating: 'Verifying your answer...',
    resetting: 'Updating your password...',
    default: 'Processing...'
  };

  static createLoadingState(
    operation?: keyof typeof LoadingStateManager.DEFAULT_MESSAGES,
    progress?: number
  ): LoadingState {
    return {
      isLoading: true,
      operation,
      progress,
      message: operation ? this.DEFAULT_MESSAGES[operation] : this.DEFAULT_MESSAGES.default
    };
  }

  static createIdleState(): LoadingState {
    return {
      isLoading: false
    };
  }

  static getLoadingMessage(operation?: string): string {
    switch (operation) {
      case 'initiate':
        return 'Sending request...';
      case 'validate':
        return 'Verifying your answer...';
      case 'reset':
        return 'Updating your password...';
      default:
        return 'Processing...';
    }
  }
}

// Error state manager
export class ErrorStateManager {
  private static readonly ERROR_MESSAGES = {
    network: 'Network error. Please check your connection and try again.',
    timeout: 'Request timed out. Please try again.',
    server: 'Server error. Please try again later.',
    validation: 'Please check your input and try again.',
    rateLimit: 'Too many attempts. Please wait before trying again.',
    unauthorized: 'Session expired. Please start over.',
    notFound: 'Account not found. Please check your email address.',
    default: 'An unexpected error occurred. Please try again.'
  };

  static createErrorState(
    message: string,
    type: ErrorState['type'] = 'server',
    field?: string,
    retryable: boolean = true
  ): ErrorState {
    return {
      hasError: true,
      message,
      type,
      field,
      retryable
    };
  }

  static createNoErrorState(): ErrorState {
    return {
      hasError: false
    };
  }

  static getErrorMessage(error: any): string {
    if (typeof error === 'string') {
      return error;
    }

    if (error?.message) {
      return error.message;
    }

    if (error?.response?.data?.error) {
      return error.response.data.error;
    }

    return this.ERROR_MESSAGES.default;
  }

  static getErrorType(error: any): ErrorState['type'] {
    if (error?.code === 'NETWORK_ERROR' || error?.name === 'NetworkError') {
      return 'network';
    }

    if (error?.code === 'TIMEOUT_ERROR' || error?.name === 'TimeoutError') {
      return 'timeout';
    }

    if (error?.response?.status === 400) {
      return 'validation';
    }

    if (error?.response?.status === 401) {
      return 'server';
    }

    if (error?.response?.status === 429) {
      return 'server';
    }

    if (error?.response?.status >= 500) {
      return 'server';
    }

    return 'server';
  }

  static isRetryable(error: any): boolean {
    const type = this.getErrorType(error);
    return type === 'network' || type === 'timeout' || type === 'server';
  }
}

// Success state manager
export class SuccessStateManager {
  static createSuccessState(
    message: string,
    autoHide: boolean = false,
    duration: number = 3000
  ): SuccessState {
    return {
      hasSuccess: true,
      message,
      autoHide,
      duration
    };
  }

  static createNoSuccessState(): SuccessState {
    return {
      hasSuccess: false
    };
  }
}

// Form state manager combining all states
export class FormStateManager {
  private loadingState: LoadingState = LoadingStateManager.createIdleState();
  private errorState: ErrorState = ErrorStateManager.createNoErrorState();
  private successState: SuccessState = SuccessStateManager.createNoSuccessState();
  private fieldErrors: Record<string, string> = {};

  // Loading state methods
  setLoading(operation?: string, progress?: number): void {
    this.loadingState = LoadingStateManager.createLoadingState(operation as any, progress);
    this.clearError();
    this.clearSuccess();
  }

  clearLoading(): void {
    this.loadingState = LoadingStateManager.createIdleState();
  }

  isLoading(): boolean {
    return this.loadingState.isLoading;
  }

  getLoadingMessage(): string | undefined {
    return this.loadingState.message;
  }

  // Error state methods
  setError(message: string, type?: ErrorState['type'], field?: string): void {
    this.errorState = ErrorStateManager.createErrorState(message, type, field);
    this.clearLoading();
    this.clearSuccess();
  }

  clearError(): void {
    this.errorState = ErrorStateManager.createNoErrorState();
  }

  hasError(): boolean {
    return this.errorState.hasError;
  }

  getError(): ErrorState {
    return this.errorState;
  }

  // Success state methods
  setSuccess(message: string, autoHide?: boolean, duration?: number): void {
    this.successState = SuccessStateManager.createSuccessState(message, autoHide, duration);
    this.clearLoading();
    this.clearError();
  }

  clearSuccess(): void {
    this.successState = SuccessStateManager.createNoSuccessState();
  }

  hasSuccess(): boolean {
    return this.successState.hasSuccess;
  }

  getSuccess(): SuccessState {
    return this.successState;
  }

  // Field error methods
  setFieldError(field: string, error: string): void {
    this.fieldErrors[field] = error;
  }

  clearFieldError(field: string): void {
    delete this.fieldErrors[field];
  }

  clearAllFieldErrors(): void {
    this.fieldErrors = {};
  }

  getFieldError(field: string): string | undefined {
    return this.fieldErrors[field];
  }

  hasFieldErrors(): boolean {
    return Object.keys(this.fieldErrors).length > 0;
  }

  getFieldErrors(): Record<string, string> {
    return { ...this.fieldErrors };
  }

  // Combined state methods
  reset(): void {
    this.clearLoading();
    this.clearError();
    this.clearSuccess();
    this.clearAllFieldErrors();
  }

  getState() {
    return {
      loading: this.loadingState,
      error: this.errorState,
      success: this.successState,
      fieldErrors: this.fieldErrors
    };
  }
}

// Retry mechanism
export class RetryManager {
  private retryCount: number = 0;
  private maxRetries: number = 3;
  private retryDelay: number = 1000;

  constructor(maxRetries: number = 3, retryDelay: number = 1000) {
    this.maxRetries = maxRetries;
    this.retryDelay = retryDelay;
  }

  async executeWithRetry<T>(
    operation: () => Promise<T>,
    shouldRetry: (error: any) => boolean = ErrorStateManager.isRetryable
  ): Promise<T> {
    try {
      const result = await operation();
      this.retryCount = 0; // Reset on success
      return result;
    } catch (error) {
      if (this.retryCount < this.maxRetries && shouldRetry(error)) {
        this.retryCount++;
        await this.delay(this.retryDelay * this.retryCount); // Exponential backoff
        return this.executeWithRetry(operation, shouldRetry);
      }
      throw error;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  reset(): void {
    this.retryCount = 0;
  }

  getRetryCount(): number {
    return this.retryCount;
  }

  canRetry(): boolean {
    return this.retryCount < this.maxRetries;
  }
}