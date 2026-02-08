// Note: Sharp needs to be installed with: bun add sharp
// For now, we'll create a basic implementation that can be enhanced when Sharp is available

export interface ImageResizeOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

export interface ProcessedImage {
  buffer: Buffer;
  format: string;
  width: number;
  height: number;
  size: number;
}

/**
 * Process and resize an image buffer
 * Note: This is a basic implementation. Install Sharp for full functionality.
 */
export async function processImage(
  inputBuffer: Buffer,
  options: ImageResizeOptions = {}
): Promise<ProcessedImage> {
  const {
    width = 800,
    height = 600,
    quality = 85,
    format = 'jpeg',
  } = options;

  try {
    // Try to import Sharp dynamically
    let sharp: any;
    let sharpAvailable = false;
    
    try {
      // Use eval to avoid TypeScript compilation issues
      sharp = await eval('import("sharp")').then((m: any) => m.default || m);
      sharpAvailable = true;
    } catch (error) {
      console.warn('Sharp not available, returning original buffer with basic processing');
      // Return original buffer with estimated dimensions
      return {
        buffer: inputBuffer,
        format,
        width,
        height,
        size: inputBuffer.length
      };
    }

    if (!sharpAvailable || !sharp) {
      return {
        buffer: inputBuffer,
        format,
        width,
        height,
        size: inputBuffer.length
      };
    }

    // Create sharp instance
    let sharpInstance = sharp(inputBuffer);

    // Get original metadata
    const metadata = await sharpInstance.metadata();
    
    // Validate input
    if (!metadata.width || !metadata.height) {
      throw new Error('Invalid image: Unable to read dimensions');
    }

    // Resize the image
    sharpInstance = sharpInstance.resize(width, height, {
      fit: options.fit || 'cover',
      withoutEnlargement: true, // Don't enlarge smaller images
      background: { r: 255, g: 255, b: 255, alpha: 1 } // White background for transparency
    });

    // Convert format and set quality
    switch (format) {
      case 'jpeg':
        sharpInstance = sharpInstance.jpeg({ quality, mozjpeg: true });
        break;
      case 'png':
        sharpInstance = sharpInstance.png({ quality, compressionLevel: 9 });
        break;
      case 'webp':
        sharpInstance = sharpInstance.webp({ quality });
        break;
    }

    // Process the image
    const processedBuffer = await sharpInstance.toBuffer();
    const processedMetadata = await sharp(processedBuffer).metadata();

    return {
      buffer: processedBuffer,
      format,
      width: processedMetadata.width || width,
      height: processedMetadata.height || height,
      size: processedBuffer.length
    };
  } catch (error) {
    console.error('Image processing error:', error);
    throw new Error(`Failed to process image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Process and resize image to standard 500x500 size
 */
export async function processImageStandard(inputBuffer: Buffer): Promise<ProcessedImage> {
  return processImage(inputBuffer, {
    width: 500,
    height: 500,
    quality: 85,
    format: 'jpeg',
    fit: 'cover'
  });
}

/**
 * Create multiple sizes of an image (thumbnail, medium, large)
 * @deprecated Use processImageStandard instead for simplified storage
 */
export async function createImageVariants(inputBuffer: Buffer): Promise<{
  thumbnail: ProcessedImage;
  medium: ProcessedImage;
  large: ProcessedImage;
}> {
  // Simplified to use standard size for all variants
  const standard = await processImageStandard(inputBuffer);
  
  return { 
    thumbnail: standard, 
    medium: standard, 
    large: standard 
  };
}

/**
 * Validate image file type and size
 */
export function validateImageFile(file: File, maxSizeBytes: number = 10 * 1024 * 1024): void {
  // Check file size
  if (file.size > maxSizeBytes) {
    throw new Error(`File size exceeds limit of ${Math.round(maxSizeBytes / 1024 / 1024)}MB`);
  }

  // Check file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
  }
}

/**
 * Generate a unique filename with timestamp and random string
 */
export function generateImageFilename(originalName: string, suffix: string = ''): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const extension = originalName.split('.').pop()?.toLowerCase() || 'jpg';
  
  return `${timestamp}_${random}${suffix ? `_${suffix}` : ''}.${extension}`;
}

/**
 * Get optimized format based on input type and use case
 */
export function getOptimalFormat(inputType: string, hasTransparency: boolean = false): 'jpeg' | 'png' | 'webp' {
  // If image has transparency, use PNG
  if (hasTransparency) {
    return 'png';
  }
  
  // For photos, use JPEG for better compression
  if (inputType.includes('jpeg') || inputType.includes('jpg')) {
    return 'jpeg';
  }
  
  // Default to WebP for best compression and quality
  return 'webp';
}