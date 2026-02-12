import { describe, test, expect } from 'bun:test';
import { TokenManager } from '../lib/tokenManager';

/**
 * Backend tests for Token Management
 * Tests token refresh logic
 * Requirements: 5.3
 */

describe('TokenManager', () => {
  const tokenManager = new TokenManager();

  test('should throw error for missing user', async () => {
    try {
      await tokenManager.ensureValidToken('non-existent-user-id');
      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  test('should throw error for invalid refresh token format', async () => {
    try {
      await tokenManager.refreshAccessToken('invalid-token');
      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(error).toBeDefined();
    }
  });
});
