# Edited Schema - Resources Table Update

## Resources Table (Updated)

This table has been updated to support multiple file types (images, PDFs, videos, and audio files).

### SQL Definition

```sql
CREATE TABLE resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('math', 'english', 'science', 'history', 'geography', 'other')),
  topic VARCHAR(255) NOT NULL,
  description TEXT,
  resource_type VARCHAR(20) DEFAULT 'image' CHECK (resource_type IN ('image', 'pdf', 'video', 'audio')),
  images JSONB NOT NULL DEFAULT '[]',
  files JSONB DEFAULT '[]',
  drive_folder_id VARCHAR(255),
  notion_page_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Indexes

```sql
-- Foreign key index for user lookups
CREATE INDEX idx_resources_user_id ON resources(user_id);

-- Index for category filtering
CREATE INDEX idx_resources_category ON resources(category);

-- Index for resource type filtering
CREATE INDEX idx_resources_type ON resources(resource_type);

-- Index for status filtering
CREATE INDEX idx_resources_status ON resources(status);

-- Indexes for integration fields
CREATE INDEX idx_resources_drive_folder ON resources(drive_folder_id) WHERE drive_folder_id IS NOT NULL;
CREATE INDEX idx_resources_notion_page ON resources(notion_page_id) WHERE notion_page_id IS NOT NULL;
```

### Row Level Security Policies

```sql
-- Enable RLS on resources table
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

-- Users can CRUD their own resources
CREATE POLICY resources_select_own ON resources
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY resources_insert_own ON resources
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY resources_update_own ON resources
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY resources_delete_own ON resources
  FOR DELETE USING (auth.uid() = user_id);
```

### Triggers

```sql
-- Apply auto-update timestamp trigger to resources table
CREATE TRIGGER update_resources_updated_at
  BEFORE UPDATE ON resources
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

## Field Descriptions

### New Fields

| Field | Type | Description |
|-------|------|-------------|
| `resource_type` | VARCHAR(20) | Type of resource content: 'image', 'pdf', 'video', or 'audio'. Defaults to 'image' for backward compatibility. |
| `files` | JSONB | Array of file objects with metadata including type, url, filename, size_bytes, and uploaded_at timestamp. Supports all file types. |

### Existing Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Primary key, auto-generated |
| `user_id` | UUID | Foreign key to users table |
| `title` | VARCHAR(255) | Resource title |
| `category` | VARCHAR(50) | Category: math, english, science, history, geography, or other |
| `topic` | VARCHAR(255) | Specific topic within the category |
| `description` | TEXT | Optional description |
| `images` | JSONB | Legacy field for backward compatibility - stores image files only |
| `drive_folder_id` | VARCHAR(255) | Google Drive folder ID for backup |
| `notion_page_id` | VARCHAR(255) | Notion page ID for integration |
| `status` | VARCHAR(20) | Processing status: pending, processed, or failed |
| `created_at` | TIMESTAMPTZ | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | Last update timestamp |

## JSONB Structure Examples

### Files Array Structure

```json
[
  {
    "id": 1,
    "url": "https://storage.example.com/path/to/file.pdf",
    "filename": "lecture_notes.pdf",
    "size_bytes": 2048576,
    "type": "pdf",
    "uploaded_at": "2026-02-08T10:30:00Z"
  },
  {
    "id": 2,
    "url": "https://storage.example.com/path/to/video.mp4",
    "filename": "tutorial.mp4",
    "size_bytes": 15728640,
    "type": "video",
    "uploaded_at": "2026-02-08T10:31:00Z"
  }
]
```

### Images Array Structure (Legacy)

```json
[
  {
    "id": 1,
    "url": "https://storage.example.com/path/to/image.jpg",
    "filename": "diagram.jpg",
    "size_bytes": 524288,
    "uploaded_at": "2026-02-08T10:30:00Z"
  }
]
```

## Migration from Old Schema

### Option 1: Using Migration Script

Run the pre-built migration script:

```bash
# Using psql
psql -d your_database -f backend/supabase/migrations/add_resource_type.sql

# Or using Supabase CLI
supabase db push
```

### Option 2: Manual ALTER TABLE Script

If you prefer to run the migration manually, use this SQL script:

```sql
-- ============================================
-- ALTER TABLE Script for Resources Table
-- Adds support for multiple file types
-- ============================================

-- Step 1: Add resource_type column
ALTER TABLE resources 
ADD COLUMN IF NOT EXISTS resource_type VARCHAR(20) DEFAULT 'image' 
CHECK (resource_type IN ('image', 'pdf', 'video', 'audio'));

-- Step 2: Add files column for storing all file types
ALTER TABLE resources 
ADD COLUMN IF NOT EXISTS files JSONB DEFAULT '[]';

-- Step 3: Create index for resource type filtering
CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(resource_type);

-- Step 4: Migrate existing images data to files array
-- This ensures backward compatibility
UPDATE resources 
SET files = images
WHERE files = '[]' AND images != '[]';

-- Step 5: Add column comments for documentation
COMMENT ON COLUMN resources.resource_type IS 'Type of resource content: image, pdf, video, or audio';
COMMENT ON COLUMN resources.files IS 'Array of file objects with metadata including type, url, filename, size, and upload timestamp';
COMMENT ON COLUMN resources.images IS 'Legacy field for backward compatibility - stores image files only';

-- Step 6: Verify the changes
SELECT 
  column_name, 
  data_type, 
  column_default,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'resources'
  AND column_name IN ('resource_type', 'files', 'images')
ORDER BY ordinal_position;
```

### Rollback Script (If Needed)

If you need to rollback the changes:

```sql
-- Remove the new columns
ALTER TABLE resources DROP COLUMN IF EXISTS resource_type;
ALTER TABLE resources DROP COLUMN IF EXISTS files;

-- Remove the index
DROP INDEX IF EXISTS idx_resources_type;

-- Remove comments
COMMENT ON COLUMN resources.images IS NULL;
```

### Migration Results

The migration will:
1. Add `resource_type` column with default value 'image'
2. Add `files` column with default empty array
3. Create index for resource_type filtering
4. Migrate existing `images` data to `files` array
5. Add comments explaining the schema changes
6. Maintain all existing data and functionality

## Supported File Types

### Images (5MB limit)
- PNG (image/png)
- JPEG (image/jpg, image/jpeg)
- WEBP (image/webp)

### PDFs (50MB limit)
- PDF (application/pdf)

### Videos (50MB limit)
- MP4 (video/mp4)
- WEBM (video/webm)
- QuickTime (video/quicktime)

### Audio (50MB limit)
- MP3 (audio/mpeg, audio/mp3)
- WAV (audio/wav)
- WEBM (audio/webm)
- OGG (audio/ogg)

## Sample Queries

### Get resources by type

```sql
-- Get all PDF resources for a user
SELECT * FROM resources 
WHERE user_id = $1 AND resource_type = 'pdf'
ORDER BY created_at DESC;

-- Get all video resources
SELECT * FROM resources 
WHERE user_id = $1 AND resource_type = 'video'
ORDER BY created_at DESC;
```

### Get resources with file count

```sql
SELECT 
  r.*,
  jsonb_array_length(r.files) as file_count,
  COUNT(t.id) as tests_generated
FROM resources r
LEFT JOIN tests t ON r.id = t.resource_id
WHERE r.user_id = $1
GROUP BY r.id
ORDER BY r.created_at DESC;
```

### Filter by file type within files array

```sql
-- Get resources that contain at least one PDF file
SELECT * FROM resources
WHERE user_id = $1
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(files) AS file
    WHERE file->>'type' = 'pdf'
  );
```

### Get total storage used by resource type

```sql
SELECT 
  resource_type,
  COUNT(*) as resource_count,
  SUM((
    SELECT SUM((file->>'size_bytes')::bigint)
    FROM jsonb_array_elements(files) AS file
  )) as total_bytes
FROM resources
WHERE user_id = $1
GROUP BY resource_type;
```

## Backward Compatibility Notes

- Existing resources with only `images` field will continue to work
- New resources populate both `images` (for legacy support) and `files` (new format)
- Frontend handles resources with or without `resource_type` field
- Default `resource_type` is 'image' for existing resources
- The `images` field is maintained for any legacy code that depends on it
