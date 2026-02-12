-- Migration: Add resource_type field to resources table
-- This allows resources to store different types of files (images, PDFs, videos, audio)

-- Add resource_type column with default value 'image' for backward compatibility
ALTER TABLE resources 
ADD COLUMN IF NOT EXISTS resource_type VARCHAR(20) DEFAULT 'image' 
CHECK (resource_type IN ('image', 'pdf', 'video', 'audio'));

-- Add files column to store all file types with metadata
ALTER TABLE resources 
ADD COLUMN IF NOT EXISTS files JSONB DEFAULT '[]';

-- Create index for resource type filtering
CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(resource_type);

-- Update existing resources to have files array populated from images
-- This ensures backward compatibility
UPDATE resources 
SET files = images
WHERE files = '[]' AND images != '[]';

-- Comment explaining the schema change
COMMENT ON COLUMN resources.resource_type IS 'Type of resource content: image, pdf, video, or audio';
COMMENT ON COLUMN resources.files IS 'Array of file objects with metadata including type, url, filename, size, and upload timestamp';
COMMENT ON COLUMN resources.images IS 'Legacy field for backward compatibility - stores image files only';
