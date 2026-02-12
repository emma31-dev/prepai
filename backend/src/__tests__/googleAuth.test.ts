import { describe, test, expect, beforeAll } from 'bun:test';
import { googleOAuthClient, GOOGLE_CONFIG } from '../lib/googleOAuth';

/**
 * Backend tests for Google Authentication
 * Tests OAuth URL generation and configuration
 * Requirements: 2.1, 2.2, 2.3
 */

describe('Google OAuth Configuration', () => {
  test('should have valid client configuration', () => {
    expect(GOOGLE_CONFIG.clientId).toBeDefined();
    expect(GOOGLE_CONFIG.clientSecret).toBeDefined();
    expect(GOOGLE_CONFIG.redirectUri).toBe('https://localhost:5173/auth/callback');
    expect(GOOGLE_CONFIG.scopes).toContain('https://www.googleapis.com/auth/userinfo.email');
    expect(GOOGLE_CONFIG.scopes).toContain('https://www.googleapis.com/auth/drive.file');
  });

  test('should generate valid OAuth URL', () => {
    const authUrl = googleOAuthClient.generateAuthUrl({
      access_type: 'offline',
      scope: GOOGLE_CONFIG.scopes,
      prompt: 'consent',
    });

    expect(authUrl).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(authUrl).toContain('client_id=');
    expect(authUrl).toContain('redirect_uri=');
    expect(authUrl).toContain('scope=');
    expect(authUrl).toContain('access_type=offline');
  });
});
