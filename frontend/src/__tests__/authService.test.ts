import { describe, test, expect } from 'vitest';
import { authService } from '../services/authService';

/**
 * Frontend tests for auth service Google methods
 * Tests Google OAuth URL fetching and callback handling
 * Requirements: 2.2, 2.3
 */

describe('authService Google methods', () => {
  test('should have getGoogleAuthUrl method', () => {
    expect(authService.getGoogleAuthUrl).toBeDefined();
    expect(typeof authService.getGoogleAuthUrl).toBe('function');
  });

  test('should have googleCallback method', () => {
    expect(authService.googleCallback).toBeDefined();
    expect(typeof authService.googleCallback).toBe('function');
  });

  test('should return proper structure from googleCallback on network error', async () => {
    // Test with invalid code to trigger error handling
    const result = await authService.googleCallback('');
    
    expect(result).toBeDefined();
    expect(result.success).toBeDefined();
    expect(result.message).toBeDefined();
  });
});
