# Passport Photo Upload Feature

## Overview
I've successfully implemented a comprehensive passport photo upload system for student reports with the following features:

## Database Changes
- ✅ Added `passport_photo_url` column to `student_report` table
- ✅ Created `student-documents` storage bucket in Supabase
- ✅ Set up proper storage policies for authenticated uploads and public access

## Components Created

### 1. PassportUpload Component (`src/components/PassportUpload.tsx`)
- **Drag & Drop Interface**: Students can drag photos directly or click to browse
- **File Validation**: Checks file type (images only) and size (max 5MB)
- **Preview Display**: Shows uploaded photo with passport-style dimensions (2x2 inches)
- **Progress Indicators**: Loading states during upload
- **Success/Error Messages**: Clear feedback for upload status
- **Remove Functionality**: Option to delete uploaded photos

### 2. Enhanced Reports Page (`src/app/teacher/reports/page.tsx`)
- **Camera Button**: Visual indicator (green if photo exists, orange if not)
- **Expandable Upload Section**: Click camera button to show/hide upload interface
- **Real-time Updates**: Photo status updates immediately after upload
- **Global Messages**: Success/error notifications at page level

## Key Features

### Upload Process
1. **File Selection**: Drag & drop or file browser
2. **Validation**: File type and size checks
3. **Storage Upload**: Secure upload to Supabase storage bucket `student-documents/passport-photos/`
4. **Database Update**: Links photo URL to student record in `student_report` table
5. **UI Update**: Immediate preview and status change

### File Organization
- Files stored as: `passport-photos/{studentId}-{timestamp}.{extension}`
- Unique naming prevents conflicts
- Organized in dedicated folder structure

### User Experience
- **Visual Feedback**: Color-coded camera buttons show photo status
- **Responsive Design**: Works on all device sizes
- **Smooth Animations**: Framer Motion transitions
- **Clear Instructions**: Helper text guides users
- **Preview Display**: Shows exactly how photo will appear

### Security & Performance
- **File Size Limits**: 5MB maximum to prevent abuse
- **Type Validation**: Only image files accepted
- **Secure Storage**: Supabase storage with proper policies
- **Unique URLs**: Each photo gets a unique public URL
- **Cache Control**: Optimized caching for better performance

## Usage Instructions

### For Teachers:
1. Navigate to **Student Reports** page
2. Find a student record
3. Click the **Camera** button (🟠 orange = no photo, 🟢 green = has photo)
4. Upload section expands below
5. **Drag & drop** photo or **click to browse**
6. See **real-time preview** of uploaded photo
7. **Success message** confirms upload
8. Camera button turns **green** to indicate photo is uploaded

### File Requirements:
- **Format**: JPG, PNG, GIF, or other image formats
- **Size**: Maximum 5MB
- **Recommended**: Passport-style photo (2x2 inches)
- **Quality**: Clear, front-facing portrait

## Technical Implementation

### Storage Structure:
```
student-documents/
  └── passport-photos/
      ├── {studentId1}-{timestamp}.jpg
      ├── {studentId2}-{timestamp}.png
      └── ...
```

### Database Schema:
```sql
ALTER TABLE student_report 
ADD COLUMN passport_photo_url TEXT;
```

### Component Integration:
- ✅ Modular `PassportUpload` component for reusability
- ✅ Type-safe with TypeScript interfaces
- ✅ Error handling with user-friendly messages
- ✅ State management for real-time updates

## Benefits
1. **Professional Reports**: Student reports now include passport photos
2. **Easy Management**: Teachers can upload/manage photos per student
3. **Secure Storage**: Files stored securely in Supabase cloud storage
4. **Scalable**: Handles multiple students and file uploads efficiently
5. **User-Friendly**: Intuitive drag-and-drop interface
6. **Mobile-Ready**: Responsive design works on all devices

The system is now ready for production use! Teachers can easily upload passport photos for each student, and the photos will be linked to their reports for a complete student profile.
