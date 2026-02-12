const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Request/Response interfaces
 */
export interface SignupRequest {
  email: string;
  password: string;
  fullName: string;
}

export interface SignupResponse {
  success: boolean;
  message: string;
  userId?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    age: number | null;
    planType: 'free' | 'pro' | 'premium';
    emailVerified: boolean;
  };
  session?: {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
  };
}

export interface SignoutResponse {
  success: boolean;
  message: string;
}

export interface UpdateProfileRequest {
  userId: string;
  age?: number;
  avatarUrl?: string;
  planType?: 'free' | 'pro' | 'premium';
  fullName?: string;
}

export interface UpdateProfileResponse {
  success: boolean;
  message: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    age: number | null;
    planType: 'free' | 'pro' | 'premium';
    emailVerified: boolean;
  };
}

export interface SessionResponse {
  success: boolean;
  message: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    age: number | null;
    planType: 'free' | 'pro' | 'premium';
    emailVerified: boolean;
    isGoogleAuth?: boolean;
  };
}

export interface ResendVerificationResponse {
  success: boolean;
  message: string;
}

export interface GoogleAuthUrlResponse {
  url: string;
}

export interface GoogleCallbackRequest {
  code: string;
}

export interface GoogleCallbackResponse {
  success: boolean;
  message: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    age: number | null;
    planType: 'free' | 'pro' | 'premium';
    emailVerified: boolean;
  };
  session?: {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
  };
  needsProfileCompletion?: boolean;
}

/**
 * Auth service for communicating with backend authentication endpoints
 */
export const authService = {
  /**
   * Register a new user account
   */
  signup: async (data: SignupRequest): Promise<SignupResponse> => {
    const response = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  /**
   * Authenticate user and get session tokens
   */
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  /**
   * Sign out and invalidate current session
   */
  signout: async (accessToken: string): Promise<SignoutResponse> => {
    const response = await fetch(`${API_BASE}/auth/signout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    return response.json();
  },

  /**
   * Update user profile information
   */
  updateProfile: async (data: UpdateProfileRequest, accessToken: string): Promise<UpdateProfileResponse> => {
    const response = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  /**
   * Validate current session and get user profile
   * Supports both Supabase and Google-authenticated sessions
   * Google tokens are prefixed with "google:" for identification
   */
  getSession: async (accessToken: string): Promise<SessionResponse> => {
    const response = await fetch(`${API_BASE}/auth/session`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    return response.json();
  },

  /**
   * Resend email verification link
   */
  resendVerification: async (email: string): Promise<ResendVerificationResponse> => {
    const response = await fetch(`${API_BASE}/auth/resend-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });
    return response.json();
  },

  /**
   * Get Google OAuth URL
   */
  getGoogleAuthUrl: async (): Promise<GoogleAuthUrlResponse> => {
    try {
      const response = await fetch(`${API_BASE}/auth/google/url`, {
        method: 'GET',
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        const error: any = new Error(data.message || 'Failed to get Google OAuth URL');
        error.errorCode = data.errorCode || 'UNKNOWN_ERROR';
        throw error;
      }
      
      return data;
    } catch (err: any) {
      // Preserve error code if it exists
      if (err.errorCode) {
        throw err;
      }
      
      // Handle network errors
      if (err.message?.includes('fetch') || err.message?.includes('Failed to fetch')) {
        const error: any = new Error('Unable to connect to the server');
        error.errorCode = 'NETWORK_ERROR';
        throw error;
      }
      
      throw err;
    }
  },

  /**
   * Handle Google OAuth callback
   */
  googleCallback: async (code: string): Promise<GoogleCallbackResponse> => {
    try {
      const response = await fetch(`${API_BASE}/auth/google/callback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });
      
      const data = await response.json();
      
      // Return the response even if not ok, so we can handle error codes
      return data;
    } catch (err: any) {
      // Handle network errors
      if (err.message?.includes('fetch') || err.message?.includes('Failed to fetch')) {
        return {
          success: false,
          message: 'Unable to connect to the server',
          errorCode: 'NETWORK_ERROR',
        } as any;
      }
      
      return {
        success: false,
        message: err.message || 'An unexpected error occurred',
        errorCode: 'UNKNOWN_ERROR',
      } as any;
    }
  },
};
