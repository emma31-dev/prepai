import { Elysia, t } from 'elysia';
import { supabase } from './lib/supabase';
import { googleDriveService } from './lib/googleDrive';

// Helper to validate auth token
const validateAuth = async (authHeader: string | undefined) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false, userId: null, error: 'No access token provided' };
  }

  const accessToken = authHeader.replace('Bearer ', '');
  const { data, error } = await supabase.auth.getUser(accessToken);

  if (error || !data.user) {
    return { valid: false, userId: null, error: 'Invalid or expired session' };
  }

  return { valid: true, userId: data.user.id, error: null };
};

export const driveRoutes = new Elysia({ prefix: '/drive' })
  // POST /drive/upload - Upload file to Google Drive
  .post(
    '/upload',
    async ({ headers, body, set }) => {
      const auth = await validateAuth(headers.authorization);

      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { file, fileName, mimeType } = body;

      if (!file) {
        set.status = 400;
        return { success: false, message: 'No file provided' };
      }

      if (!fileName) {
        set.status = 400;
        return { success: false, message: 'File name is required' };
      }

      try {
        // Convert file to buffer
        const buffer = Buffer.from(await file.arrayBuffer());

        // Upload to Google Drive
        const result = await googleDriveService.uploadFile({
          userId: auth.userId!,
          file: buffer,
          fileName: fileName,
          mimeType: mimeType || file.type || 'application/octet-stream',
        });

        return {
          success: true,
          message: 'File uploaded successfully',
          file: result,
        };
      } catch (error: any) {
        console.error('Drive upload error:', error);
        
        // Handle specific error types
        if (error.message?.includes('REFRESH_TOKEN_INVALID')) {
          set.status = 401;
          return {
            success: false,
            message: 'Google Drive authorization has expired. Please re-authorize.',
            errorCode: 'REAUTH_REQUIRED',
          };
        }
        
        if (error.message?.includes('User has not authorized')) {
          set.status = 403;
          return {
            success: false,
            message: 'Google Drive access not authorized',
            errorCode: 'NOT_AUTHORIZED',
          };
        }
        
        if (error.message?.includes('quota') || error.message?.includes('storage')) {
          set.status = 507;
          return {
            success: false,
            message: 'Insufficient storage space in Google Drive',
            errorCode: 'INSUFFICIENT_STORAGE',
          };
        }
        
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
          set.status = 503;
          return {
            success: false,
            message: 'Unable to connect to Google Drive',
            errorCode: 'NETWORK_ERROR',
          };
        }
        
        if (error.code === 'ETIMEDOUT') {
          set.status = 504;
          return {
            success: false,
            message: 'Request to Google Drive timed out',
            errorCode: 'TIMEOUT_ERROR',
          };
        }
        
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Failed to upload file',
          errorCode: 'UPLOAD_FAILED',
        };
      }
    },
    {
      body: t.Object({
        file: t.File(),
        fileName: t.String(),
        mimeType: t.Optional(t.String()),
      }),
    }
  )

  // GET /drive/files - List user's files from Google Drive
  .get('/files', async ({ headers, set }) => {
    const auth = await validateAuth(headers.authorization);

    if (!auth.valid) {
      set.status = 401;
      return { success: false, message: auth.error };
    }

    try {
      const files = await googleDriveService.listFiles(auth.userId!);

      return {
        success: true,
        files: files,
      };
    } catch (error: any) {
      console.error('Drive list files error:', error);
      
      // Handle specific error types
      if (error.message?.includes('REFRESH_TOKEN_INVALID')) {
        set.status = 401;
        return {
          success: false,
          message: 'Google Drive authorization has expired. Please re-authorize.',
          errorCode: 'REAUTH_REQUIRED',
        };
      }
      
      if (error.message?.includes('User has not authorized')) {
        set.status = 403;
        return {
          success: false,
          message: 'Google Drive access not authorized',
          errorCode: 'NOT_AUTHORIZED',
        };
      }
      
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        set.status = 503;
        return {
          success: false,
          message: 'Unable to connect to Google Drive',
          errorCode: 'NETWORK_ERROR',
        };
      }
      
      set.status = 500;
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to list files',
        errorCode: 'LIST_FAILED',
      };
    }
  })

  // GET /drive/download/:fileId - Download file from Google Drive
  .get(
    '/download/:fileId',
    async ({ headers, params, set }) => {
      const auth = await validateAuth(headers.authorization);

      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { fileId } = params;

      if (!fileId) {
        set.status = 400;
        return { success: false, message: 'File ID is required' };
      }

      try {
        const fileBuffer = await googleDriveService.downloadFile({
          userId: auth.userId!,
          fileId: fileId,
        });

        // Set response headers for file download
        set.headers = {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="download"`,
        };

        // Return the buffer directly
        return fileBuffer;
      } catch (error: any) {
        console.error('Drive download error:', error);
        
        // Handle specific error types
        if (error.message?.includes('REFRESH_TOKEN_INVALID')) {
          set.status = 401;
          return {
            success: false,
            message: 'Google Drive authorization has expired. Please re-authorize.',
            errorCode: 'REAUTH_REQUIRED',
          };
        }
        
        if (error.message?.includes('User has not authorized')) {
          set.status = 403;
          return {
            success: false,
            message: 'Google Drive access not authorized',
            errorCode: 'NOT_AUTHORIZED',
          };
        }
        
        if (error.message?.includes('File not found') || error.response?.status === 404) {
          set.status = 404;
          return {
            success: false,
            message: 'File not found in Google Drive',
            errorCode: 'FILE_NOT_FOUND',
          };
        }
        
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
          set.status = 503;
          return {
            success: false,
            message: 'Unable to connect to Google Drive',
            errorCode: 'NETWORK_ERROR',
          };
        }
        
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Failed to download file',
          errorCode: 'DOWNLOAD_FAILED',
        };
      }
    }
  )

  // DELETE /drive/files/:fileId - Delete file from Google Drive
  .delete(
    '/files/:fileId',
    async ({ headers, params, set }) => {
      const auth = await validateAuth(headers.authorization);

      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { fileId } = params;

      if (!fileId) {
        set.status = 400;
        return { success: false, message: 'File ID is required' };
      }

      try {
        await googleDriveService.deleteFile(auth.userId!, fileId);

        return {
          success: true,
          message: 'File deleted successfully',
        };
      } catch (error: any) {
        console.error('Drive delete error:', error);
        
        // Handle specific error types
        if (error.message?.includes('REFRESH_TOKEN_INVALID')) {
          set.status = 401;
          return {
            success: false,
            message: 'Google Drive authorization has expired. Please re-authorize.',
            errorCode: 'REAUTH_REQUIRED',
          };
        }
        
        if (error.message?.includes('User has not authorized')) {
          set.status = 403;
          return {
            success: false,
            message: 'Google Drive access not authorized',
            errorCode: 'NOT_AUTHORIZED',
          };
        }
        
        if (error.message?.includes('File not found') || error.response?.status === 404) {
          set.status = 404;
          return {
            success: false,
            message: 'File not found in Google Drive',
            errorCode: 'FILE_NOT_FOUND',
          };
        }
        
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
          set.status = 503;
          return {
            success: false,
            message: 'Unable to connect to Google Drive',
            errorCode: 'NETWORK_ERROR',
          };
        }
        
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Failed to delete file',
          errorCode: 'DELETE_FAILED',
        };
      }
    }
  );
