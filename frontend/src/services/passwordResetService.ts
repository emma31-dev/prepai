const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Request/Response interfaces for password reset flow
 */
export interface InitiateResetRequest {
  email: string;
}

export interface InitiateResetResponse {
  success: boolean;
  question?: string;
  questionType?: 'lastQuiz' | 'age' | 'quizCount';
  sessionId?: string;
  message?: string;
}

export interface ValidateAnswerRequest {
  sessionId: string;
  answer: string;
}

export interface ValidateAnswerResponse {
  success: boolean;
  resetToken?: string;
  message?: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message?: string;
}

/**
 * Error handling utility for password reset API responses
 */
const handleApiError = (response: any): string => {
  // Handle specific error messages from backend
  if (response.message) {
    return response.message;
  }
  
  // Handle common HTTP status codes
  if (response.status === 400) {
    return 'Invalid request. Please check your input and try again.';
  }
  if (response.status === 401) {
    return 'Invalid or expired reset token. Please start the password reset process again.';
  }
  if (response.status === 404) {
    return 'No account found with this email address.';
  }
  if (response.status === 429) {
    return 'Too many reset attempts. Please try again later.';
  }
  if (response.status >= 500) {
    return 'Server error. Please try again later.';
  }
  
  return 'An unexpected error occurred. Please try again.';
};

/**
 * Password reset service for communicating with backend password reset endpoints
 */
export const passwordResetService = {
  /**
   * Initiate password reset process by providing email
   * Returns security question for user verification
   */
  initiateReset: async (data: InitiateResetRequest): Promise<InitiateResetResponse> => {
    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: handleApiError({ ...result, status: response.status }),
        };
      }

      return result;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please check your connection and try again.',
      };
    }
  },

  /**
   * Validate security question answer
   * Returns reset token on successful validation
   */
  validateAnswer: async (data: ValidateAnswerRequest): Promise<ValidateAnswerResponse> => {
    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: handleApiError({ ...result, status: response.status }),
        };
      }

      return result;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please check your connection and try again.',
      };
    }
  },

  /**
   * Reset password using valid reset token
   * Updates user password in the system
   */
  resetPassword: async (data: ResetPasswordRequest): Promise<ResetPasswordResponse> => {
    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password/reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: handleApiError({ ...result, status: response.status }),
        };
      }

      return result;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please check your connection and try again.',
      };
    }
  },
};