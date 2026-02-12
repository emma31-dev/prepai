import { OAuth2Client } from 'google-auth-library';

/**
 * Google OAuth Configuration
 * Contains client credentials and settings for Google OAuth 2.0 authentication
 * Credentials are loaded from environment variables for security
 */
export const GOOGLE_CONFIG = {
  clientId: process.env.GOOGLE_CLIENT_ID || '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5173/auth/callback',
  scopes: [
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/drive.file',
  ],
};

/**
 * Configured Google OAuth2 Client
 * Used for authentication and authorization with Google services
 */
export const googleOAuthClient = new OAuth2Client(
  GOOGLE_CONFIG.clientId,
  GOOGLE_CONFIG.clientSecret,
  GOOGLE_CONFIG.redirectUri
);
