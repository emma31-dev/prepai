import { googleOAuthClient } from './googleOAuth';
import { supabase } from './supabase';

/**
 * TokenManager handles Google OAuth token lifecycle management
 * Ensures tokens are valid and automatically refreshes them when needed
 */
export class TokenManager {
  /**
   * Ensures the user has a valid access token
   * Automatically refreshes the token if it expires within 5 minutes
   * 
   * @param userId - The user's ID in the database
   * @returns Valid access token
   * @throws Error if token refresh fails or user not found
   */
  async ensureValidToken(userId: string): Promise<string> {
    // Fetch user's Google tokens from database
    const { data: user, error } = await supabase
      .from('users')
      .select('google_refresh_token, google_token_expires_at')
      .eq('id', userId)
      .single();

    if (error || !user) {
      console.error('Failed to fetch user data:', error);
      throw new Error('User not found or failed to fetch user data');
    }

    if (!user.google_refresh_token) {
      throw new Error('User has not authorized Google Drive access. Re-authorization required.');
    }

    const now = Date.now();
    const expiresAt = user.google_token_expires_at || 0;
    const fiveMinutesInMs = 5 * 60 * 1000; // 5 minutes in milliseconds

    // Check if token expires within 5 minutes
    if (expiresAt - now < fiveMinutesInMs) {
      console.log(`Token for user ${userId} expires soon, refreshing...`);
      
      try {
        // Refresh the access token
        const { accessToken, expiresAt: newExpiresAt } = await this.refreshAccessToken(
          user.google_refresh_token
        );

        // Update database with new token and expiry
        const { error: updateError } = await supabase
          .from('users')
          .update({
            google_token_expires_at: newExpiresAt,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId);

        if (updateError) {
          console.error('Failed to update token in database:', updateError);
          throw new Error('Failed to update access token in database');
        }

        console.log(`Token refreshed successfully for user ${userId}`);
        return accessToken;
      } catch (refreshError) {
        // If refresh fails, it might be because the refresh token is invalid
        if (refreshError instanceof Error && refreshError.message.includes('invalid_grant')) {
          throw new Error('REFRESH_TOKEN_INVALID: User needs to re-authorize Google Drive access');
        }
        throw refreshError;
      }
    }

    // Token is still valid, but we need to get it from the OAuth client
    // Set the refresh token to get the current access token
    try {
      googleOAuthClient.setCredentials({
        refresh_token: user.google_refresh_token,
      });

      // Get the current access token
      const { credentials } = await googleOAuthClient.refreshAccessToken();
      
      if (!credentials.access_token) {
        throw new Error('Failed to retrieve access token');
      }

      return credentials.access_token;
    } catch (error) {
      console.error('Failed to get access token:', error);
      
      // Check if refresh token is invalid
      if (error instanceof Error && error.message.includes('invalid_grant')) {
        throw new Error('REFRESH_TOKEN_INVALID: User needs to re-authorize Google Drive access');
      }
      
      throw new Error('Failed to retrieve valid access token');
    }
  }

  /**
   * Refreshes the Google access token using the refresh token
   * 
   * @param refreshToken - The user's Google refresh token
   * @returns Object containing new access token and expiry time
   * @throws Error if token refresh fails
   */
  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    expiresAt: number;
  }> {
    try {
      // Set the refresh token in the OAuth client
      googleOAuthClient.setCredentials({
        refresh_token: refreshToken,
      });

      // Request new access token
      const { credentials } = await googleOAuthClient.refreshAccessToken();

      if (!credentials.access_token) {
        throw new Error('No access token received from Google');
      }

      // Calculate expiry time (default to 1 hour if not provided)
      const expiresAt = credentials.expiry_date || Date.now() + 3600000;

      return {
        accessToken: credentials.access_token,
        expiresAt,
      };
    } catch (error: any) {
      console.error('Token refresh failed:', error);
      
      // Check for specific error types
      if (error.response?.data?.error === 'invalid_grant') {
        throw new Error('invalid_grant: Refresh token is invalid or has been revoked');
      }
      
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw new Error('Network error: Unable to connect to Google services');
      }
      
      if (error.code === 'ETIMEDOUT') {
        throw new Error('Timeout error: Request to Google services timed out');
      }
      
      throw new Error(
        `Failed to refresh Google access token: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  /**
   * Gets a valid access token for a user, refreshing if necessary
   * This is a convenience method that wraps ensureValidToken
   * 
   * @param userId - The user's ID in the database
   * @returns Valid access token
   */
  async getValidToken(userId: string): Promise<string> {
    return this.ensureValidToken(userId);
  }
}

// Export a singleton instance for convenience
export const tokenManager = new TokenManager();
