import { Elysia, t } from 'elysia';
import { supabase } from './lib/supabase';
import { processImageStandard, validateImageFile, generateImageFilename } from './lib/imageProcessor';

// Valid categories
const VALID_CATEGORIES = ['math', 'english', 'science', 'history', 'geography', 'other'] as const;
type ResourceCategory = typeof VALID_CATEGORIES[number];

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

export const resourceRoutes = new Elysia({ prefix: '/resources' })
  // GET /resources - Fetch user's resources with optional filters
  .get(
    '/',
    async ({ headers, query, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { category, sortBy = 'created_at', sortOrder = 'desc' } = query;

      let dbQuery = supabase
        .from('resources')
        .select('*')
        .eq('user_id', auth.userId);

      // Apply category filter
      if (category && VALID_CATEGORIES.includes(category as ResourceCategory)) {
        dbQuery = dbQuery.eq('category', category);
      }

      // Apply sorting
      const validSortBy = ['created_at', 'title'].includes(sortBy) ? sortBy : 'created_at';
      const ascending = sortOrder === 'asc';
      dbQuery = dbQuery.order(validSortBy, { ascending });

      const { data, error } = await dbQuery;

      if (error) {
        set.status = 500;
        return { success: false, message: `Failed to fetch resources: ${error.message}` };
      }

      return { success: true, resources: data || [] };
    },
    {
      query: t.Object({
        category: t.Optional(t.String()),
        sortBy: t.Optional(t.String()),
        sortOrder: t.Optional(t.String()),
      }),
    }
  )


  // GET /resources/:id - Get single resource by ID
  .get(
    '/:id',
    async ({ headers, params, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .eq('id', params.id)
        .eq('user_id', auth.userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          set.status = 404;
          return { success: false, message: 'Resource not found' };
        }
        set.status = 500;
        return { success: false, message: `Failed to fetch resource: ${error.message}` };
      }

      return { success: true, resource: data };
    },
    {
      params: t.Object({
        id: t.String(),
      }),
    }
  )

  // POST /resources - Create a new resource
  .post(
    '/',
    async ({ headers, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { title, category, topic, description, images, files, resource_type } = body;

      console.log('Create resource request:', { title, category, topic, imagesCount: images?.length, filesCount: files?.length, resource_type });

      // Validate category
      if (!VALID_CATEGORIES.includes(category as ResourceCategory)) {
        set.status = 400;
        return { success: false, message: 'Invalid category' };
      }

      // Validate title
      if (!title || title.trim().length === 0 || title.length > 255) {
        set.status = 400;
        return { success: false, message: 'Title is required and must be 255 characters or less' };
      }

      // Validate topic
      if (!topic || topic.trim().length === 0 || topic.length > 255) {
        set.status = 400;
        return { success: false, message: 'Topic is required and must be 255 characters or less' };
      }

      // Validate description
      if (description && description.length > 1000) {
        set.status = 400;
        return { success: false, message: 'Description must be 1000 characters or less' };
      }

      // Validate resource_type
      const validResourceTypes = ['image', 'pdf', 'video', 'audio'];
      const finalResourceType = resource_type && validResourceTypes.includes(resource_type) ? resource_type : 'image';

      const { data, error } = await supabase
        .from('resources')
        .insert({
          user_id: auth.userId,
          title: title.trim(),
          category,
          topic: topic.trim(),
          description: description?.trim() || null,
          resource_type: finalResourceType,
          images: images || [],
          files: files || [],
          status: 'pending',
        })
        .select()
        .single();

      if (error) {
        console.error('Failed to create resource:', error);
        set.status = 500;
        return { success: false, message: `Failed to create resource: ${error.message}` };
      }

      return { success: true, resource: data };
    },
    {
      body: t.Object({
        title: t.String(),
        category: t.String(),
        topic: t.String(),
        description: t.Optional(t.Union([t.String(), t.Null()])),
        images: t.Optional(t.Array(t.Any())),
        files: t.Optional(t.Array(t.Any())),
        resource_type: t.Optional(t.String()),
      }),
    }
  )

  // POST /resources/with-images - Create resource with file uploads
  .post(
    '/with-images',
    async ({ headers, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { title, category, topic, description, files } = body;

      console.log('Create resource with images:', { title, category, topic, filesCount: files?.length });

      // Validate category
      if (!VALID_CATEGORIES.includes(category as ResourceCategory)) {
        set.status = 400;
        return { success: false, message: 'Invalid category' };
      }

      // Validate title
      if (!title || title.trim().length === 0 || title.length > 255) {
        set.status = 400;
        return { success: false, message: 'Title is required and must be 255 characters or less' };
      }

      // Validate topic
      if (!topic || topic.trim().length === 0 || topic.length > 255) {
        set.status = 400;
        return { success: false, message: 'Topic is required and must be 255 characters or less' };
      }

      // Validate description
      if (description && description.length > 1000) {
        set.status = 400;
        return { success: false, message: 'Description must be 1000 characters or less' };
      }

      // Validate files
      if (files && files.length > 10) {
        set.status = 400;
        return { success: false, message: 'Maximum 10 images allowed per resource' };
      }

      try {
        // First create the resource
        const { data: resource, error: resourceError } = await supabase
          .from('resources')
          .insert({
            user_id: auth.userId,
            title: title.trim(),
            category,
            topic: topic.trim(),
            description: description?.trim() || null,
            images: [],
            status: 'pending',
          })
          .select()
          .single();

        if (resourceError) {
          throw new Error(`Failed to create resource: ${resourceError.message}`);
        }

        const processedImages = [];

        // Process and upload images if provided
        if (files && files.length > 0) {
          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            
            try {
              // Validate the file
              validateImageFile(file, 10 * 1024 * 1024); // 10MB limit

              // Convert file to buffer
              const buffer = Buffer.from(await file.arrayBuffer());

              // Process image to standard 500x500 size
              const processed = await processImageStandard(buffer);

              // Generate filename
              const filename = generateImageFilename(file.name, `img${i + 1}`);
              const filePath = `${auth.userId}/${resource.id}/${filename}`;

              // Upload to Supabase Storage
              const { error: uploadError } = await supabase.storage
                .from('resources')
                .upload(filePath, processed.buffer, {
                  contentType: `image/${processed.format}`,
                  upsert: true
                });

              if (uploadError) {
                throw new Error(`Failed to upload image ${i + 1}: ${uploadError.message}`);
              }

              // Get public URL
              const { data: urlData } = supabase.storage
                .from('resources')
                .getPublicUrl(filePath);

              processedImages.push({
                id: i + 1,
                filename,
                originalName: file.name,
                path: filePath,
                url: urlData.publicUrl,
                width: processed.width,
                height: processed.height,
                size: processed.size,
                format: processed.format,
                originalSize: buffer.length,
                compressionRatio: Math.round((1 - (processed.size / buffer.length)) * 100)
              });

            } catch (imageError) {
              console.error(`Error processing image ${i + 1}:`, imageError);
              // Continue with other images, but log the error
            }
          }

          // Update resource with processed images
          if (processedImages.length > 0) {
            const { error: updateError } = await supabase
              .from('resources')
              .update({ images: processedImages })
              .eq('id', resource.id);

            if (updateError) {
              console.error('Failed to update resource with images:', updateError);
            }
          }
        }

        return {
          success: true,
          resource: {
            ...resource,
            images: processedImages
          },
          imageProcessing: {
            totalFiles: files?.length || 0,
            processedSuccessfully: processedImages.length,
            totalOriginalSize: processedImages.reduce((sum, img) => sum + img.originalSize, 0),
            totalProcessedSize: processedImages.reduce((sum, img) => sum + img.size, 0),
            averageCompressionRatio: processedImages.length > 0 
              ? Math.round(processedImages.reduce((sum, img) => sum + img.compressionRatio, 0) / processedImages.length)
              : 0
          }
        };

      } catch (error) {
        console.error('Error creating resource with images:', error);
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Failed to create resource with images'
        };
      }
    },
    {
      body: t.Object({
        title: t.String(),
        category: t.String(),
        topic: t.String(),
        description: t.Optional(t.Union([t.String(), t.Null()])),
        files: t.Optional(t.Array(t.File())),
      }),
    }
  )


  // PUT /resources/:id - Update a resource
  .put(
    '/:id',
    async ({ headers, params, body, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      const { title, category, topic, description, status } = body;

      // Build update object
      const updateData: Record<string, unknown> = {};

      if (title !== undefined) {
        if (title.trim().length === 0 || title.length > 255) {
          set.status = 400;
          return { success: false, message: 'Title must be 1-255 characters' };
        }
        updateData.title = title.trim();
      }

      if (category !== undefined) {
        if (!VALID_CATEGORIES.includes(category as ResourceCategory)) {
          set.status = 400;
          return { success: false, message: 'Invalid category' };
        }
        updateData.category = category;
      }

      if (topic !== undefined) {
        if (topic.trim().length === 0 || topic.length > 255) {
          set.status = 400;
          return { success: false, message: 'Topic must be 1-255 characters' };
        }
        updateData.topic = topic.trim();
      }

      if (description !== undefined) {
        if (description.length > 1000) {
          set.status = 400;
          return { success: false, message: 'Description must be 1000 characters or less' };
        }
        updateData.description = description.trim() || null;
      }

      if (status !== undefined) {
        if (!['pending', 'processed', 'failed'].includes(status)) {
          set.status = 400;
          return { success: false, message: 'Invalid status' };
        }
        updateData.status = status;
      }

      if (Object.keys(updateData).length === 0) {
        set.status = 400;
        return { success: false, message: 'No valid fields to update' };
      }

      const { data, error } = await supabase
        .from('resources')
        .update(updateData)
        .eq('id', params.id)
        .eq('user_id', auth.userId)
        .select()
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          set.status = 404;
          return { success: false, message: 'Resource not found' };
        }
        set.status = 500;
        return { success: false, message: `Failed to update resource: ${error.message}` };
      }

      return { success: true, resource: data };
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      body: t.Object({
        title: t.Optional(t.String()),
        category: t.Optional(t.String()),
        topic: t.Optional(t.String()),
        description: t.Optional(t.String()),
        status: t.Optional(t.String()),
      }),
    }
  )

  // DELETE /resources/:id - Delete a resource
  .delete(
    '/:id',
    async ({ headers, params, set }) => {
      const auth = await validateAuth(headers.authorization);
      if (!auth.valid) {
        set.status = 401;
        return { success: false, message: auth.error };
      }

      // First get the resource to find image paths for cleanup
      const { data: resource, error: fetchError } = await supabase
        .from('resources')
        .select('*')
        .eq('id', params.id)
        .eq('user_id', auth.userId)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          set.status = 404;
          return { success: false, message: 'Resource not found' };
        }
        set.status = 500;
        return { success: false, message: `Failed to fetch resource: ${fetchError.message}` };
      }

      // Delete images from storage if they exist
      if (resource.images && Array.isArray(resource.images) && resource.images.length > 0) {
        const filePaths = resource.images.map(
          (img: { id: number; filename: string }) => 
            `${auth.userId}/${params.id}/${img.id}_${img.filename}`
        );
        
        const { error: storageError } = await supabase.storage
          .from('resources')
          .remove(filePaths);

        if (storageError) {
          console.error('Failed to delete storage files:', storageError);
          // Continue with database deletion even if storage cleanup fails
        }
      }

      // Delete the resource record
      const { error: deleteError } = await supabase
        .from('resources')
        .delete()
        .eq('id', params.id)
        .eq('user_id', auth.userId);

      if (deleteError) {
        set.status = 500;
        return { success: false, message: `Failed to delete resource: ${deleteError.message}` };
      }

      return { success: true, message: 'Resource deleted successfully' };
    },
    {
      params: t.Object({
        id: t.String(),
      }),
    }
  );
