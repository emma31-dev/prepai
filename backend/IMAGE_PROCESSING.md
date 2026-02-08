# Simplified Image Processing in Elysia Backend

This backend now includes streamlined image processing that resizes all images to a standard 500x500 format for consistent storage and display.

## Features

### **Standard Image Size**
- All images automatically resized to 500x500 pixels
- Consistent display across the application
- Optimized storage usage

### **Smart Compression**
- JPEG quality optimization (85% for optimal balance)
- Automatic format conversion to JPEG
- Significant file size reduction

### **Validation & Security**
- File type validation (JPEG, PNG, WebP only)
- Size limits (5MB for avatars, 10MB for resources)
- Malicious file detection
- Automatic sanitization

## API Endpoints

### Upload Single Image
```http
POST /upload/image
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "file": <image_file>,
  "resourceId": "optional-resource-id"
}
```

### Upload Multiple Images
```http
POST /upload/images
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "files": [<image_files>],
  "resourceId": "optional-resource-id"
}
```

### Upload Avatar
```http
POST /upload/avatar
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "file": <image_file>
}
```

### Create Resource with Images
```http
POST /resources/with-images
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "title": "Resource Title",
  "category": "math",
  "topic": "Algebra",
  "description": "Optional description",
  "files": [<image_files>]
}
```

## Response Format

### Successful Upload Response
```json
{
  "success": true,
  "message": "Image uploaded and processed successfully",
  "image": {
    "filename": "1642123456_abc123.jpg",
    "path": "user123/resource456/1642123456_abc123.jpg",
    "url": "https://storage.supabase.co/...",
    "width": 500,
    "height": 500,
    "size": 45678,
    "format": "jpeg"
  },
  "originalSize": 2048576,
  "compressionRatio": 78
}
```

## Storage Structure

All images are stored as 500x500 JPEG files:

```
avatars/
├── user123/
│   └── avatar_1642123456.jpg (500x500)

resources/
├── user123/
│   ├── resource456/
│   │   ├── 1642123456_abc123_img1.jpg (500x500)
│   │   └── 1642123456_def456_img2.jpg (500x500)
│   └── resource789/
│       └── ...
```

## Performance Benefits

### Storage Savings
- **Consistent file sizes**: ~30-80KB per image
- **Predictable storage usage**: Easy capacity planning
- **Fast loading**: Optimized for web display

### Loading Performance
- Uniform image dimensions for consistent layouts
- Reduced bandwidth usage
- Better mobile experience
- No layout shifts during loading

## Configuration

### Standard Processing Settings
- **Dimensions**: 500x500 pixels
- **Format**: JPEG
- **Quality**: 85%
- **Fit**: Cover (maintains aspect ratio, crops if needed)
- **Background**: White for transparent images

### Size Limits
- **Avatar uploads**: 5MB maximum
- **Resource images**: 10MB maximum
- **Batch uploads**: Maximum 10 files per request

## Installation

### Install Sharp (Required for full functionality)
```bash
# Using Bun
bun add sharp

# Using npm
npm install sharp
```

### Fallback Behavior
If Sharp is not installed:
- System logs a warning
- Returns original images without processing
- Maintains API compatibility

## Usage Examples

### Frontend Integration
```typescript
// Upload single image
const formData = new FormData();
formData.append('file', imageFile);
formData.append('resourceId', 'resource123');

const response = await fetch('/upload/image', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`
  },
  body: formData
});

// Create resource with images
const resourceData = new FormData();
resourceData.append('title', 'My Resource');
resourceData.append('category', 'math');
resourceData.append('topic', 'Algebra');
imageFiles.forEach(file => {
  resourceData.append('files', file);
});

const resourceResponse = await fetch('/resources/with-images', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`
  },
  body: resourceData
});
```

## Benefits of 500x500 Standard

1. **Consistency**: All images display uniformly
2. **Performance**: Predictable loading times
3. **Storage**: Efficient space usage
4. **Bandwidth**: Optimized for mobile users
5. **Layout**: No responsive image complexity needed
6. **Caching**: Better cache efficiency with uniform sizes