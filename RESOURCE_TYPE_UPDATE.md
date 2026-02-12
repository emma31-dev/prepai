# Resource Type Update - Multi-File Support

## Overview
Updated the resource upload system to support multiple file types (images, PDFs, videos, and audio files) instead of just images. This allows users to upload various study materials directly in the file upload modal.

## Changes Made

### 1. Database Schema Updates

#### New Fields Added to `resources` Table:
- `resource_type` (VARCHAR(20)): Indicates the primary type of resource ('image', 'pdf', 'video', 'audio')
- `files` (JSONB): Stores metadata for all uploaded files with type information

#### Migration File:
- Created `backend/supabase/migrations/add_resource_type.sql`
- Adds new columns with backward compatibility
- Creates index for resource_type filtering
- Migrates existing data from `images` to `files` field

### 2. Frontend Type Definitions

#### Updated `frontend/src/types/resource.ts`:
- Added `ResourceType` type: `'image' | 'pdf' | 'video' | 'audio'`
- Added `ResourceFile` interface with type metadata
- Updated `Resource` interface to include `resource_type` and `files` fields
- Maintained `images` field for backward compatibility

### 3. Frontend Service Layer

#### Updated `frontend/src/services/resourceService.ts`:
- Increased max file size from 5MB to 50MB for videos/PDFs
- Added support for multiple file types:
  - Images: PNG, JPG, JPEG, WEBP (5MB limit)
  - PDFs: application/pdf (50MB limit)
  - Videos: MP4, WEBM, MOV (50MB limit)
  - Audio: MP3, WAV, WEBM, OGG (50MB limit)
- Created new `uploadFile()` function that handles all file types
- Updated `createResource()` to send `resource_type` and `files` to backend
- Maintained backward compatibility with `uploadImage()` function

### 4. Upload Modal UI

#### Updated `frontend/src/components/dashboard/ResourceUploadModal.tsx`:
- Changed label from "Images" to "Files"
- Updated file input to accept all supported file types
- Added file type icons for PDFs, videos, and audio files
- Updated drag-and-drop zone messaging
- Enhanced file preview to show appropriate icons based on file type
- Updated validation messages

### 5. Create Quiz Page

#### Updated `frontend/src/components/dashboard/CreateQuizContent.tsx`:
- **Removed** voice recording functionality (moved to file upload)
- **Removed** "From Voice Recording" tab
- Simplified to single resource selection mode
- Removed VoiceRecorder component import and related state

### 6. Backend API Updates

#### Updated `backend/src/resources.ts`:
- Added `resource_type` and `files` fields to POST /resources endpoint
- Added validation for resource_type values
- Maintains backward compatibility with `images` field
- Logs both files and images count for debugging

## File Type Support

### Images (5MB limit)
- PNG (.png)
- JPEG (.jpg, .jpeg)
- WEBP (.webp)

### PDFs (50MB limit)
- PDF (.pdf)

### Videos (50MB limit)
- MP4 (.mp4)
- WEBM (.webm)
- QuickTime (.mov)

### Audio (50MB limit)
- MP3 (.mp3, .mpeg)
- WAV (.wav)
- WEBM (.webm)
- OGG (.ogg)

## Backward Compatibility

The update maintains full backward compatibility:
- Existing resources with only `images` field continue to work
- New resources populate both `images` (for legacy) and `files` (new format)
- Frontend handles resources with or without `resource_type` field
- Default `resource_type` is 'image' for existing resources

## Migration Steps

### For Existing Databases:

1. Run the migration SQL:
```bash
cd backend/supabase/migrations
psql -d your_database -f add_resource_type.sql
```

Or use Supabase CLI:
```bash
supabase db push
```

2. Restart backend server to pick up schema changes

3. Frontend will automatically handle new and old resource formats

## User Experience Changes

### Before:
- Users could only upload images in the resource upload modal
- Voice recordings were created from the "Create Quiz" page
- Limited to image-based study materials

### After:
- Users can upload images, PDFs, videos, and audio files in one place
- All file uploads happen through the resource upload modal
- Voice recordings should be uploaded as audio files
- More flexible study material management

## Testing Checklist

- [ ] Upload image files (PNG, JPG, WEBP)
- [ ] Upload PDF files
- [ ] Upload video files (MP4, WEBM, MOV)
- [ ] Upload audio files (MP3, WAV, OGG)
- [ ] Verify file size limits are enforced
- [ ] Test file type validation
- [ ] Verify existing resources still display correctly
- [ ] Test quiz generation from different resource types
- [ ] Verify file previews show correct icons
- [ ] Test drag-and-drop functionality

## Future Enhancements

Potential improvements for future iterations:
- Video/audio player preview in resource modal
- PDF thumbnail generation
- Audio transcription for quiz generation
- Video frame extraction for visual questions
- Batch file processing with progress indicators
- File compression for videos
