import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSetAtom } from 'jotai';
import { authAtom } from '../store/authAtoms';
import { authService } from '../services/authService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { GoogleAuthError, type GoogleAuthErrorCode } from '../components/auth/GoogleAuthError';

/**
 * GoogleCallback component handles the OAuth callback from Google
 * Extracts the authorization code, exchanges it for tokens, and redirects appropriately
 */
const GoogleCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setAuth = useSetAtom(authAtom);
  const [error, setError] = useState<{ code: GoogleAuthErrorCode; message: string } | null>(null);

  const handleRetry = () => {
    navigate('/auth/login');
  };

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Extract authorization code from URL parameters
        const code = searchParams.get('code');
        const errorParam = searchParams.get('error');

        // Handle OAuth errors (user denied permissions, etc.)
        if (errorParam) {
          if (errorParam === 'access_denied') {
            setError({
              code: 'ACCESS_DENIED',
              message: 'You denied access to Google. Please grant permissions to continue.',
            });
          } else {
            setError({
              code: 'UNKNOWN_ERROR',
              message: 'Authentication was cancelled or failed. Please try again.',
            });
          }
          return;
        }

        // Validate that we have an authorization code
        if (!code) {
          setError({
            code: 'INVALID_GRANT',
            message: 'No authorization code received. Please try again.',
          });
          return;
        }

        // Exchange authorization code for tokens and user data
        const response = await authService.googleCallback(code);

        if (!response.success) {
          // Map backend error codes to frontend error codes
          const errorCode = (response as any).errorCode as GoogleAuthErrorCode || 'UNKNOWN_ERROR';
          setError({
            code: errorCode,
            message: response.message || 'Authentication failed. Please try again.',
          });
          return;
        }

        // Update auth atom with user and session data
        if (response.user && response.session) {
          setAuth({
            isAuthenticated: true,
            isLoading: false,
            user: {
              ...response.user,
              isGoogleAuth: true, // Mark as Google-authenticated user
            },
            accessToken: response.session.accessToken,
            refreshToken: response.session.refreshToken,
          });

          // Redirect based on profile completion status
          if (response.needsProfileCompletion) {
            // New user needs to complete profile (age and plan selection)
            navigate('/auth/signup?step=profile');
          } else {
            // Existing user or completed profile - go to dashboard
            navigate('/dashboard');
          }
        } else {
          setError({
            code: 'UNKNOWN_ERROR',
            message: 'Invalid response from server. Please try again.',
          });
        }
      } catch (err: any) {
        console.error('Google callback error:', err);
        
        // Handle network errors
        if (err.message?.includes('fetch') || err.message?.includes('network')) {
          setError({
            code: 'NETWORK_ERROR',
            message: 'Unable to connect to the server. Please check your connection and try again.',
          });
        } else {
          setError({
            code: 'UNKNOWN_ERROR',
            message: 'An unexpected error occurred. Please try again.',
          });
        }
      }
    };

    handleCallback();
  }, [searchParams, navigate, setAuth]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="text-center max-w-md w-full px-4">
        {error ? (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <GoogleAuthError
              errorCode={error.code}
              message={error.message}
              onRetry={handleRetry}
              showRetry={true}
            />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <LoadingSpinner size="xl" variant="primary" />
            <h2 className="text-xl font-semibold text-gray-900 mt-6 mb-2">
              Completing Sign In
            </h2>
            <p className="text-gray-600">
              Please wait while we set up your account...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GoogleCallback;
