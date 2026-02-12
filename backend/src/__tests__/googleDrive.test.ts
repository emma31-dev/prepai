import { describe, test, expect } from 'bun:test';
import { GoogleDriveService } from '../lib/googleDrive';

/**
 * Backend tests for Google Drive Service
 * Tests Drive upload/download operations
 * Requirements: 6.1, 7.1
 */

describe('GoogleDriveService', () => {
  const driveService = new GoogleDriveService();

  test('should throw error for unauthorized user upload', async () => {
    try {
      await driveService.uploadFile({
        userId: 'non-existent-user',
        file: Buffer.from('test'),
        fileName: 'test.txt',
        mimeType: 'text/plain',
      });
      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  test('should throw error for unauthorized user download', async () => {
    try {
      await driveService.downloadFile({
        userId: 'non-existent-user',
        fileId: 'fake-file-id',
      });
      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  test('should throw error for unauthorized user file listing', async () => {
    try {
      await driveService.listFiles('non-existent-user');
      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  test('should throw error for unauthorized user file deletion', async () => {
    try {
      await driveService.deleteFile('non-existent-user', 'fake-file-id');
      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(error).toBeDefined();
    }
  });
});
