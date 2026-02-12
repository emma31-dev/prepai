import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { googleOAuthClient, GOOGLE_CONFIG } from './googleOAuth';
import { tokenManager } from './tokenManager';
import { supabase } from './supabase';

/**
 * Options for uploading a file to Google Drive
 */
export interface DriveUploadOptions {
  userId: string;
  file: Buffer;
  fileName: string;
  mimeType: string;
}

/**
 * Response from a successful file upload
 */
export interface DriveUploadResponse {
  fileId: string;
  name: string;
  webViewLink: string;
  size: number;
}

/**
 * Options for downloading a file from Google Drive
 */
export interface DriveDownloadOptions {
  userId: string;
  fileId: string;
}

/**
 * Metadata for a file stored in Google Drive
 */
export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  webViewLink: string;
  createdTime: string;
}

/**
 * GoogleDriveService handles all interactions with Google Drive API
 * Manages file uploads, downloads, listing, and deletion
 */
export class GoogleDriveService {
  private readonly APP_FOLDER_NAME = 'StudyApp';

  /**
   * Creates an authenticated Google Drive client for a specific user
   * 
   * @param userId - The user's ID in the database
   * @returns Authenticated OAuth2Client
   * @throws Error if user tokens are invalid or missing
   */
  private async getAuthClient(userId: string): Promise<OAuth2Client> {
    // Get valid access token (will refresh if needed)
    const accessToken = await tokenManager.ensureValidToken(userId);

    // Fetch user's refresh token from database
    const { data: user, error } = await supabase
      .from('users')
      .select('google_refresh_token')
      .eq('id', userId)
      .single();

    if (error || !user || !user.google_refresh_token) {
      throw new Error('User has not authorized Google Drive access');
    }

    // Create a new OAuth2Client instance with user's credentials
    const authClient = new OAuth2Client(
      googleOAuthClient._clientId,
      googleOAuthClient._clientSecret,
      GOOGLE_CONFIG.redirectUri
    );

    // Set the credentials
    authClient.setCredentials({
      access_token: accessToken,
      refresh_token: user.google_refresh_token,
    });

    return authClient;
  }

  /**
   * Ensures the application folder exists in user's Google Drive
   * Creates the folder if it doesn't exist, or returns existing folder ID
   * 
   * @param drive - Authenticated Google Drive API instance
   * @returns Folder ID of the application folder
   * @throws Error if folder creation or lookup fails
   */
  private async ensureAppFolder(drive: any): Promise<string> {
    try {
      // Search for existing app folder
      const response = await drive.files.list({
        q: `name='${this.APP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
        fields: 'files(id, name)',
        spaces: 'drive',
      });

      // If folder exists, return its ID
      if (response.data.files && response.data.files.length > 0) {
        console.log(`Found existing app folder: ${response.data.files[0].id}`);
        return response.data.files[0].id;
      }

      // Create new folder
      console.log(`Creating new app folder: ${this.APP_FOLDER_NAME}`);
      const folderMetadata = {
        name: this.APP_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      };

      const folder = await drive.files.create({
        requestBody: folderMetadata,
        fields: 'id',
      });

      console.log(`Created app folder with ID: ${folder.data.id}`);
      return folder.data.id;
    } catch (error) {
      console.error('Failed to ensure app folder:', error);
      throw new Error(
        `Failed to create or find app folder: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  /**
   * Uploads a file to the user's Google Drive
   * 
   * @param options - Upload options including user ID, file data, name, and MIME type
   * @returns Upload response with file metadata
   * @throws Error if upload fails
   */
  async uploadFile(options: DriveUploadOptions): Promise<DriveUploadResponse> {
    const { userId, file, fileName, mimeType } = options;

    try {
      // Get authenticated client
      const authClient = await this.getAuthClient(userId);

      // Create Drive API instance
      const drive = google.drive({ version: 'v3', auth: authClient });

      // Ensure app folder exists
      const folderId = await this.ensureAppFolder(drive);

      // Prepare file metadata
      const fileMetadata = {
        name: fileName,
        parents: [folderId],
      };

      // Upload file
      console.log(`Uploading file: ${fileName} for user: ${userId}`);
      const response = await drive.files.create({
        requestBody: fileMetadata,
        media: {
          mimeType: mimeType,
          body: Buffer.from(file),
        },
        fields: 'id, name, webViewLink, size',
      });

      if (!response.data.id) {
        throw new Error('File upload succeeded but no file ID returned');
      }

      console.log(`File uploaded successfully: ${response.data.id}`);

      return {
        fileId: response.data.id,
        name: response.data.name || fileName,
        webViewLink: response.data.webViewLink || '',
        size: parseInt(response.data.size || '0', 10),
      };
    } catch (error: any) {
      console.error('File upload failed:', error);
      
      // Handle specific Drive API errors
      if (error.code === 403) {
        throw new Error('Permission denied: User does not have access to Google Drive');
      }
      
      if (error.code === 401) {
        throw new Error('REFRESH_TOKEN_INVALID: Authentication failed');
      }
      
      if (error.message?.includes('quota') || error.message?.includes('storage')) {
        throw new Error('Insufficient storage space in Google Drive');
      }
      
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw new Error('Network error: Unable to connect to Google Drive');
      }
      
      if (error.code === 'ETIMEDOUT') {
        throw new Error('Timeout error: Request to Google Drive timed out');
      }
      
      throw new Error(
        `Failed to upload file to Google Drive: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  /**
   * Downloads a file from the user's Google Drive
   * 
   * @param options - Download options including user ID and file ID
   * @returns File content as Buffer
   * @throws Error if download fails
   */
  async downloadFile(options: DriveDownloadOptions): Promise<Buffer> {
    const { userId, fileId } = options;

    try {
      // Get authenticated client
      const authClient = await this.getAuthClient(userId);

      // Create Drive API instance
      const drive = google.drive({ version: 'v3', auth: authClient });

      // Download file
      console.log(`Downloading file: ${fileId} for user: ${userId}`);
      const response = await drive.files.get(
        {
          fileId: fileId,
          alt: 'media',
        },
        { responseType: 'arraybuffer' }
      );

      console.log(`File downloaded successfully: ${fileId}`);
      return Buffer.from(response.data as ArrayBuffer);
    } catch (error: any) {
      console.error('File download failed:', error);
      
      // Handle specific Drive API errors
      if (error.code === 404) {
        throw new Error('File not found in Google Drive');
      }
      
      if (error.code === 403) {
        throw new Error('Permission denied: User does not have access to this file');
      }
      
      if (error.code === 401) {
        throw new Error('REFRESH_TOKEN_INVALID: Authentication failed');
      }
      
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw new Error('Network error: Unable to connect to Google Drive');
      }
      
      if (error.code === 'ETIMEDOUT') {
        throw new Error('Timeout error: Request to Google Drive timed out');
      }
      
      throw new Error(
        `Failed to download file from Google Drive: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  /**
   * Lists all files in the user's app folder
   * 
   * @param userId - The user's ID in the database
   * @returns Array of file metadata
   * @throws Error if listing fails
   */
  async listFiles(userId: string): Promise<DriveFile[]> {
    try {
      // Get authenticated client
      const authClient = await this.getAuthClient(userId);

      // Create Drive API instance
      const drive = google.drive({ version: 'v3', auth: authClient });

      // Ensure app folder exists
      const folderId = await this.ensureAppFolder(drive);

      // List files in app folder
      console.log(`Listing files for user: ${userId}`);
      const response = await drive.files.list({
        q: `'${folderId}' in parents and trashed=false`,
        fields: 'files(id, name, mimeType, size, webViewLink, createdTime)',
        orderBy: 'createdTime desc',
      });

      const files = response.data.files || [];
      console.log(`Found ${files.length} files for user: ${userId}`);

      return files.map((file) => ({
        id: file.id || '',
        name: file.name || '',
        mimeType: file.mimeType || '',
        size: parseInt(file.size || '0', 10),
        webViewLink: file.webViewLink || '',
        createdTime: file.createdTime || '',
      }));
    } catch (error: any) {
      console.error('File listing failed:', error);
      
      // Handle specific Drive API errors
      if (error.code === 403) {
        throw new Error('Permission denied: User does not have access to Google Drive');
      }
      
      if (error.code === 401) {
        throw new Error('REFRESH_TOKEN_INVALID: Authentication failed');
      }
      
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw new Error('Network error: Unable to connect to Google Drive');
      }
      
      if (error.code === 'ETIMEDOUT') {
        throw new Error('Timeout error: Request to Google Drive timed out');
      }
      
      throw new Error(
        `Failed to list files from Google Drive: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  /**
   * Deletes a file from the user's Google Drive
   * 
   * @param userId - The user's ID in the database
   * @param fileId - The Google Drive file ID to delete
   * @returns True if deletion was successful
   * @throws Error if deletion fails
   */
  async deleteFile(userId: string, fileId: string): Promise<boolean> {
    try {
      // Get authenticated client
      const authClient = await this.getAuthClient(userId);

      // Create Drive API instance
      const drive = google.drive({ version: 'v3', auth: authClient });

      // Delete file
      console.log(`Deleting file: ${fileId} for user: ${userId}`);
      await drive.files.delete({
        fileId: fileId,
      });

      console.log(`File deleted successfully: ${fileId}`);
      return true;
    } catch (error: any) {
      console.error('File deletion failed:', error);
      
      // Handle specific Drive API errors
      if (error.code === 404) {
        throw new Error('File not found in Google Drive');
      }
      
      if (error.code === 403) {
        throw new Error('Permission denied: User does not have access to delete this file');
      }
      
      if (error.code === 401) {
        throw new Error('REFRESH_TOKEN_INVALID: Authentication failed');
      }
      
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw new Error('Network error: Unable to connect to Google Drive');
      }
      
      if (error.code === 'ETIMEDOUT') {
        throw new Error('Timeout error: Request to Google Drive timed out');
      }
      
      throw new Error(
        `Failed to delete file from Google Drive: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }
}

// Export a singleton instance for convenience
export const googleDriveService = new GoogleDriveService();
