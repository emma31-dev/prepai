import { supabase } from '../lib/supabase';
import type {
  Resource,
  ResourceImage,
  ResourceFile,
  ResourceType,
  ResourceFilters,
  CreateResourceInput,
} from '../types/resource';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const BUCKET_NAME = 'resources';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB for videos/PDFs
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB for images
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpg', 'image/jpeg', 'image/webp'];
const ALLOWED_PDF_TYPES = ['application/pdf'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/webm', 'audio/ogg'];

/**
 * Validate file type and size
 */
export const validateFile = (file: File): { valid: boolean; error?: string } => {
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
  const isPDF = ALLOWED_PDF_TYPES.includes(file.type);
  const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);
  const isAudio = ALLOWED_AUDIO_TYPES.includes(file.type);

  if (!isImage && !isPDF && !isVideo && !isAudio) {
    return { valid: false, error: 'Only images (PNG, JPG, JPEG, WEBP), PDFs, videos (MP4, WEBM, MOV), and audio (MP3, WAV, WEBM, OGG) files are allowed' };
  }

  const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_FILE_SIZE;
  if (file.size > maxSize) {
    const maxSizeMB = maxSize / (1024 * 1024);
    return { valid: false, error: `File exceeds ${maxSizeMB}MB limit` };
  }

  return { valid: true };
};

/**
 * Upload a single file to Supabase storage
 */
export const uploadFile = async (
  file: File,
  resourceId: string,
  userId: string,
  fileIndex: number
): Promise<ResourceFile> => {
  const validation = validateFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Determine file type
  let fileType: ResourceType;
  if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
    fileType = 'image';
  } else if (ALLOWED_PDF_TYPES.includes(file.type)) {
    fileType = 'pdf';
  } else if (ALLOWED_VIDEO_TYPES.includes(file.type)) {
    fileType = 'video';
  } else if (ALLOWED_AUDIO_TYPES.includes(file.type)) {
    fileType = 'audio';
  } else {
    throw new Error('Unsupported file type');
  }

  const fileName = `${fileIndex + 1}_${file.name}`;
  const filePath = `${userId}/${resourceId}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(`Failed to upload ${file.name}: ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    id: fileIndex + 1,
    url: urlData.publicUrl,
    filename: file.name,
    size_bytes: file.size,
    type: fileType,
    uploaded_at: new Date().toISOString(),
  };
};

/**
 * Upload a single image to Supabase storage (legacy - for backward compatibility)
 */
export const uploadImage = async (
  file: File,
  resourceId: string,
  userId: string,
  fileIndex: number
): Promise<ResourceImage> => {
  const fileData = await uploadFile(file, resourceId, userId, fileIndex);
  return {
    id: fileData.id,
    url: fileData.url,
    filename: fileData.filename,
    size_bytes: fileData.size_bytes,
    uploaded_at: fileData.uploaded_at,
  };
};

/**
 * Upload audio file to Supabase storage
 */
export const uploadAudio = async (
  audioBlob: Blob,
  resourceId: string,
  userId: string,
  filename: string = 'recording.webm'
): Promise<{ url: string; filename: string; size_bytes: number }> => {
  const filePath = `${userId}/${resourceId}/audio_${filename}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, audioBlob, {
      contentType: audioBlob.type || 'audio/webm',
    });

  if (uploadError) {
    throw new Error(`Failed to upload audio: ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    url: urlData.publicUrl,
    filename,
    size_bytes: audioBlob.size,
  };
};

/**
 * Create a resource from audio recording
 * This will upload the audio and create a placeholder image
 */
export const createAudioResource = async (
  audioBlob: Blob,
  title: string,
  category: string,
  topic: string,
  duration: number,
  userId: string,
  accessToken?: string
): Promise<Resource> => {
  const resourceId = crypto.randomUUID();

  // Upload audio file
  const audioData = await uploadAudio(audioBlob, resourceId, userId, `lecture_${Date.now()}.webm`);

  // Get access token
  const token = accessToken || localStorage.getItem('access_token');
  
  if (!token) {
    // Clean up uploaded audio on auth failure
    const filePath = `${userId}/${resourceId}/audio_lecture_${Date.now()}.webm`;
    await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    throw new Error('Authentication required. Please ensure you are logged in.');
  }

  // Create resource record via backend API with audio metadata
  const response = await fetch(`${API_URL}/resources/audio`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      title,
      category,
      topic,
      description: `Voice recording - Duration: ${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')}`,
      audio_url: audioData.url,
      audio_filename: audioData.filename,
      audio_size: audioData.size_bytes,
      duration_seconds: duration,
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    // Clean up uploaded audio on failure
    const filePath = `${userId}/${resourceId}/audio_${audioData.filename}`;
    await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    throw new Error(data.message || 'Failed to create audio resource');
  }

  return data.data;
};


/**
 * Create a new resource with uploaded files via backend API
 */
export const createResource = async (
  input: CreateResourceInput,
  userId: string,
  accessToken?: string
): Promise<Resource> => {
  // Generate a temporary ID for organizing uploads
  const resourceId = crypto.randomUUID();

  // Upload all files to Supabase storage first
  const uploadedFiles: ResourceFile[] = [];
  for (let i = 0; i < input.files.length; i++) {
    const file = await uploadFile(input.files[i], resourceId, userId, i);
    uploadedFiles.push(file);
  }

  // Determine primary resource type (use first file's type)
  const resourceType = uploadedFiles[0]?.type || 'image';

  // Get access token from localStorage if not provided
  const token = accessToken || getStoredAccessToken();
  
  if (!token) {
    // Clean up uploaded files on auth failure
    for (const file of uploadedFiles) {
      const filePath = `${userId}/${resourceId}/${file.id}_${file.filename}`;
      await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    }
    throw new Error('Authentication required. Please ensure you are logged in.');
  }

  // Create resource record via backend API
  const response = await fetch(`${API_URL}/resources`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: input.title,
      category: input.category,
      topic: input.topic,
      description: input.description || null,
      resource_type: resourceType,
      files: uploadedFiles,
      // Legacy: also send as images for backward compatibility
      images: uploadedFiles.map(f => ({
        id: f.id,
        url: f.url,
        filename: f.filename,
        size_bytes: f.size_bytes,
        uploaded_at: f.uploaded_at,
      })),
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    // Clean up uploaded files on failure
    for (const file of uploadedFiles) {
      const filePath = `${userId}/${resourceId}/${file.id}_${file.filename}`;
      await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    }
    throw new Error(data.message || 'Failed to create resource');
  }

  return data.resource as Resource;
};

/**
 * Fetch user's resources with optional filters via backend API
 */
export const getResources = async (
  _userId: string,
  filters?: ResourceFilters,
  accessToken?: string
): Promise<Resource[]> => {
  const token = accessToken || getStoredAccessToken();
  
  // If no token, return empty array (user might not be fully logged in yet)
  if (!token) {
    return [];
  }

  // Build query params
  const params = new URLSearchParams();
  if (filters?.category) {
    params.append('category', filters.category);
  }
  if (filters?.sortBy) {
    params.append('sortBy', filters.sortBy);
  }
  if (filters?.sortOrder) {
    params.append('sortOrder', filters.sortOrder);
  }

  const queryString = params.toString();
  const url = `${API_URL}/resources${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch resources');
  }

  return data.resources as Resource[];
};


/**
 * Get a single resource by ID via backend API
 */
export const getResource = async (
  resourceId: string,
  accessToken?: string
): Promise<Resource> => {
  const token = accessToken || getStoredAccessToken();
  
  if (!token) {
    throw new Error('Session expired. Please login again.');
  }

  const response = await fetch(`${API_URL}/resources/${resourceId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch resource');
  }

  return data.resource as Resource;
};

/**
 * Delete a resource and its associated storage files via backend API
 */
export const deleteResource = async (
  resourceId: string,
  accessToken?: string
): Promise<void> => {
  const token = accessToken || getStoredAccessToken();
  
  if (!token) {
    throw new Error('Session expired. Please login again.');
  }

  const response = await fetch(`${API_URL}/resources/${resourceId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to delete resource');
  }
};

/**
 * Update a resource via backend API
 */
export const updateResource = async (
  resourceId: string,
  updates: {
    title?: string;
    category?: string;
    topic?: string;
    description?: string;
    status?: string;
  },
  accessToken?: string
): Promise<Resource> => {
  const token = accessToken || getStoredAccessToken();
  
  if (!token) {
    throw new Error('Session expired. Please login again.');
  }

  const response = await fetch(`${API_URL}/resources/${resourceId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to update resource');
  }

  return data.resource as Resource;
};

/**
 * Helper to get stored access token from localStorage
 * Jotai atomWithStorage stores the auth state directly
 */
const getStoredAccessToken = (): string | null => {
  try {
    const authData = localStorage.getItem('auth');
    if (authData) {
      const parsed = JSON.parse(authData);
      // Jotai atomWithStorage stores the value directly
      return parsed.accessToken || null;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
};

/**
 * Resource service object for convenient imports
 */
export const resourceService = {
  validateFile,
  uploadImage,
  createResource,
  getResources,
  getResource,
  deleteResource,
  updateResource,
};
