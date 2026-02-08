import { Elysia, t } from 'elysia';
import { supabase } from './supabase';
import { processImageStandard, validateImageFile, generateImageFilename } from './imageProcessor';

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

export const imageUploadRoutes = new Elysia({ prefix: '/upload' })
  // POST /upload/image - Upload and process a single image to 500x500
  .post(
    '/image',
    async ({ headers, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { file, resourceId } = body;

      if (!file) {
        set.status = 400;
        return { success: false, message: 'No file provided' };
      }

      try {
        // Validate the file
        validateImageFile(file, 10 * 1024 * 1024); // 10MB limit

        // Convert file to buffer
        const buffer = Buffer.from(await file.arrayBuffer());

        // Process image to standard 500x500 size
        const processedImage = await processImageStandard(buffer);

        // Generate unique filename
        const filename = generateImageFilename(file.name);
        const filePath = resourceId 
          ? `${auth.userId}/${resourceId}/${filename}`
          : `${auth.userId}/${filename}`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('resources')
          .upload(filePath, processedImage.buffer, {
            contentType: `image/${processedImage.format}`,
            upsert: true
          });

        if (uploadError) {
          console.error('Failed to upload image:', uploadError);
          throw new Error(`Failed to upload image: ${uploadError.message}`);
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('resources')
          .getPublicUrl(filePath);

        return {
          success: true,
          message: 'Image uploaded and processed successfully',
          image: {
            filename,
            path: filePath,
            url: urlData.publicUrl,
            width: processedImage.width,
            height: processedImage.height,
            size: processedImage.size,
            format: processedImage.format
          },
          originalSize: buffer.length,
          compressionRatio: Math.round((1 - (processedImage.size / buffer.length)) * 100)
        };

      } catch (error) {
        console.error('Image upload error:', error);
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Failed to process image'
        };
      }
    },
    {
      body: t.Object({
        file: t.File(),
        resourceId: t.Optional(t.String())
      })
    }
  )

  // POST /upload/images - Upload and process multiple images to 500x500
  .post(
    '/images',
    async ({ headers, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { files, resourceId } = body;

      if (!files || !Array.isArray(files) || files.length === 0) {
        set.status = 400;
        return { success: false, message: 'No files provided' };
      }

      if (files.length > 10) {
        set.status = 400;
        return { success: false, message: 'Maximum 10 files allowed per upload' };
      }

      const results = [];
      const errors = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        try {
          // Validate the file
          validateImageFile(file, 10 * 1024 * 1024); // 10MB limit

          // Convert file to buffer
          const buffer = Buffer.from(await file.arrayBuffer());

          // Process image to standard 500x500 size
          const processedImage = await processImageStandard(buffer);

          // Generate unique filename
          const filename = generateImageFilename(file.name, `img${i + 1}`);
          const filePath = resourceId 
            ? `${auth.userId}/${resourceId}/${filename}`
            : `${auth.userId}/${filename}`;

          // Upload to Supabase Storage
          const { error: uploadError } = await supabase.storage
            .from('resources')
            .upload(filePath, processedImage.buffer, {
              contentType: `image/${processedImage.format}`,
              upsert: true
            });

          if (uploadError) {
            throw new Error(`Failed to upload image ${i + 1}: ${uploadError.message}`);
          }

          // Get public URL
          const { data: urlData } = supabase.storage
            .from('resources')
            .getPublicUrl(filePath);

          results.push({
            index: i,
            originalFilename: file.name,
            success: true,
            image: {
              filename,
              path: filePath,
              url: urlData.publicUrl,
              width: processedImage.width,
              height: processedImage.height,
              size: processedImage.size,
              format: processedImage.format
            },
            originalSize: buffer.length,
            compressionRatio: Math.round((1 - (processedImage.size / buffer.length)) * 100)
          });

        } catch (error) {
          console.error(`Error processing file ${i + 1}:`, error);
          errors.push({
            index: i,
            filename: file.name,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      return {
        success: errors.length === 0,
        message: errors.length === 0 
          ? 'All images uploaded and processed successfully'
          : `${results.length} images processed successfully, ${errors.length} failed`,
        results,
        errors: errors.length > 0 ? errors : undefined,
        totalProcessed: results.length,
        totalErrors: errors.length
      };
    },
    {
      body: t.Object({
        files: t.Array(t.File()),
        resourceId: t.Optional(t.String())
      })
    }
  )

  // POST /upload/avatar - Upload and process profile avatar to 500x500
  .post(
    '/avatar',
    async ({ headers, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { file } = body;

      if (!file) {
        set.status = 400;
        return { success: false, message: 'No file provided' };
      }

      try {
        // Validate the file (smaller limit for avatars)
        validateImageFile(file, 5 * 1024 * 1024); // 5MB limit

        // Convert file to buffer
        const buffer = Buffer.from(await file.arrayBuffer());

        // Process avatar to standard 500x500 size
        const processedImage = await processImageStandard(buffer);

        // Generate filename
        const filename = `avatar_${Date.now()}.jpg`;
        const filePath = `${auth.userId}/${filename}`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, processedImage.buffer, {
            contentType: 'image/jpeg',
            upsert: true
          });

        if (uploadError) {
          throw new Error(`Failed to upload avatar: ${uploadError.message}`);
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        return {
          success: true,
          message: 'Avatar uploaded and processed successfully',
          avatarUrl: urlData.publicUrl,
          image: {
            filename,
            path: filePath,
            url: urlData.publicUrl,
            width: processedImage.width,
            height: processedImage.height,
            size: processedImage.size,
            format: processedImage.format
          },
          originalSize: buffer.length,
          compressionRatio: Math.round((1 - (processedImage.size / buffer.length)) * 100)
        };

      } catch (error) {
        console.error('Avatar upload error:', error);
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Failed to process avatar'
        };
      }
    },
    {
      body: t.Object({
        file: t.File()
      })
    }
  );