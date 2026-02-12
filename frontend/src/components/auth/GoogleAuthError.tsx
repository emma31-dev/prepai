import { AlertCircle, RefreshCw, XCircle } from 'lucide-react';
import { Button } from '../ui/button';

export type GoogleAuthErrorCode =
  | 'INVALID_GRANT'
  | 'ACCESS_DENIED'
  | 'TOKEN_EXCHANGE_FAILED'
  | 'MISSING_TOKENS'
  | 'MISSING_EMAIL'
  | 'USER_EXISTS'
  | 'USER_CREATION_FAILED'
  | 'PROFILE_CREATION_FAILED'
  | 'PROFILE_UPDATE_FAILED'
  | 'GOOGLE_ACCOUNT_LINKED'
  | 'PROFILE_FETCH_FAILED'
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'REAUTH_REQUIRED'
  | 'NOT_AUTHORIZED'
  | 'FILE_NOT_FOUND'
  | 'INSUFFICIENT_STORAGE'
  | 'UPLOAD_FAILED'
  | 'DOWNLOAD_FAILED'
  | 'DELETE_FAILED'
  | 'LIST_FAILED'
  | 'UNKNOWN_ERROR';

interface GoogleAuthErrorProps {
  errorCode?: GoogleAuthErrorCode;
  message?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  showRetry?: boolean;
}

const errorDetails: Record<GoogleAuthErrorCode, { title: string; description: string; canRetry: boolean }> = {
  INVALID_GRANT: {
    title: 'Invalid Authorization',
    description: 'The authorization code has expired or is invalid. Please try signing in again.',
    canRetry: true,
  },
  ACCESS_DENIED: {
    title: 'Access Denied',
    description: 'You denied access to Google Drive. This permission is required for file storage.',
    canRetry: true,
  },
  TOKEN_EXCHANGE_FAILED: {
    title: 'Authentication Failed',
    description: 'Failed to complete authentication with Google. Please try again.',
    canRetry: true,
  },
  MISSING_TOKENS: {
    title: 'Authentication Incomplete',
    description: 'Google did not provide the necessary access tokens. Please try again.',
    canRetry: true,
  },
  MISSING_EMAIL: {
    title: 'Email Required',
    description: 'Google did not provide your email address. Please ensure email permissions are granted.',
    canRetry: true,
  },
  USER_EXISTS: {
    title: 'Account Already Exists',
    description: 'An account with this email already exists. Please sign in instead.',
    canRetry: false,
  },
  USER_CREATION_FAILED: {
    title: 'Account Creation Failed',
    description: 'Failed to create your account. Please try again or contact support.',
    canRetry: true,
  },
  PROFILE_CREATION_FAILED: {
    title: 'Profile Creation Failed',
    description: 'Failed to create your profile. Please try again.',
    canRetry: true,
  },
  PROFILE_UPDATE_FAILED: {
    title: 'Profile Update Failed',
    description: 'Failed to update your profile with Google information. Please try again.',
    canRetry: true,
  },
  GOOGLE_ACCOUNT_LINKED: {
    title: 'Account Already Linked',
    description: 'This Google account is already linked to another user account.',
    canRetry: false,
  },
  PROFILE_FETCH_FAILED: {
    title: 'Profile Retrieval Failed',
    description: 'Failed to retrieve your profile from Google. Please try again.',
    canRetry: true,
  },
  NETWORK_ERROR: {
    title: 'Connection Error',
    description: 'Unable to connect to Google services. Please check your internet connection and try again.',
    canRetry: true,
  },
  TIMEOUT_ERROR: {
    title: 'Request Timeout',
    description: 'The request to Google services timed out. Please try again.',
    canRetry: true,
  },
  REAUTH_REQUIRED: {
    title: 'Re-authorization Required',
    description: 'Your Google Drive authorization has expired. Please sign in again to restore access.',
    canRetry: true,
  },
  NOT_AUTHORIZED: {
    title: 'Not Authorized',
    description: 'You have not authorized Google Drive access. Please sign in with Google to enable file storage.',
    canRetry: true,
  },
  FILE_NOT_FOUND: {
    title: 'File Not Found',
    description: 'The requested file could not be found in Google Drive.',
    canRetry: false,
  },
  INSUFFICIENT_STORAGE: {
    title: 'Storage Full',
    description: 'Your Google Drive storage is full. Please free up space and try again.',
    canRetry: false,
  },
  UPLOAD_FAILED: {
    title: 'Upload Failed',
    description: 'Failed to upload file to Google Drive. Please try again.',
    canRetry: true,
  },
  DOWNLOAD_FAILED: {
    title: 'Download Failed',
    description: 'Failed to download file from Google Drive. Please try again.',
    canRetry: true,
  },
  DELETE_FAILED: {
    title: 'Delete Failed',
    description: 'Failed to delete file from Google Drive. Please try again.',
    canRetry: true,
  },
  LIST_FAILED: {
    title: 'Failed to Load Files',
    description: 'Failed to retrieve your files from Google Drive. Please try again.',
    canRetry: true,
  },
  UNKNOWN_ERROR: {
    title: 'Unexpected Error',
    description: 'An unexpected error occurred. Please try again or contact support.',
    canRetry: true,
  },
};

export const GoogleAuthError: React.FC<GoogleAuthErrorProps> = ({
  errorCode = 'UNKNOWN_ERROR',
  message,
  onRetry,
  onDismiss,
  showRetry = true,
}) => {
  const details = errorDetails[errorCode];
  const displayMessage = message || details.description;
  const canRetry = details.canRetry && showRetry;

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          {errorCode === 'REAUTH_REQUIRED' || errorCode === 'NOT_AUTHORIZED' ? (
            <AlertCircle className="w-5 h-5 text-orange-500" />
          ) : (
            <XCircle className="w-5 h-5 text-red-500" />
          )}
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900 mb-1">
            {details.title}
          </h3>
          <p className="text-sm text-red-700 mb-3">
            {displayMessage}
          </p>
          <div className="flex gap-2">
            {canRetry && onRetry && (
              <Button
                size="sm"
                variant="outline"
                onClick={onRetry}
                className="text-red-700 border-red-300 hover:bg-red-100"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Try Again
              </Button>
            )}
            {onDismiss && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onDismiss}
                className="text-red-700 hover:bg-red-100"
              >
                Dismiss
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Inline error display for smaller contexts
export const GoogleAuthErrorInline: React.FC<GoogleAuthErrorProps> = ({
  errorCode = 'UNKNOWN_ERROR',
  message,
}) => {
  const details = errorDetails[errorCode];
  const displayMessage = message || details.description;

  return (
    <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
      <XCircle className="w-4 h-4 flex-shrink-0" />
      <span>{displayMessage}</span>
    </div>
  );
};
