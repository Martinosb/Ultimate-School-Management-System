'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { Upload, Camera, X, Check } from 'lucide-react'

interface TempPassportUploadProps {
  studentName: string
  currentPhotoUrl?: string | null
  onUploadSuccess: (photoUrl: string) => void
  onUploadError: (error: string) => void
}

export default function TempPassportUpload({
  studentName,
  currentPhotoUrl,
  onUploadSuccess,
  onUploadError
}: TempPassportUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentPhotoUrl || null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (file: File) => {
    // Check if student name is provided before upload
    if (!studentName || studentName.trim() === '' || studentName === 'New Student') {
      onUploadError('Please enter the student name first before uploading a photo')
      return
    }

    if (!file.type.startsWith('image/')) {
      onUploadError('Please select an image file (JPG, PNG, etc.)')
      return
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      onUploadError('File size must be less than 5MB')
      return
    }

    setUploading(true)

    try {
      // Create a unique filename using timestamp and student name
      const fileExt = file.name.split('.').pop()
      if (!fileExt) {
        throw new Error('Invalid file extension')
      }
      
      const sanitizedName = studentName 
        ? studentName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()
        : 'student'
      const fileName = `temp-${sanitizedName}-${Date.now()}.${fileExt}`
      const filePath = `passport-photos/${fileName}`

      console.log('Uploading file:', fileName, 'to path:', filePath)

      // Upload to Supabase Storage
      const { data, error: uploadError } = await supabase.storage
        .from('student-documents')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      console.log('Upload result:', { data, uploadError })

      if (uploadError) {
        throw uploadError
      }

      if (!data || !data.path) {
        throw new Error('Upload succeeded but no file path returned')
      }

      // Get the public URL
      const { data: { publicUrl } } = supabase.storage
        .from('student-documents')
        .getPublicUrl(filePath)

      if (!publicUrl) {
        throw new Error('Failed to generate public URL')
      }

      console.log('Public URL:', publicUrl)
      
      setPreviewUrl(publicUrl)
      onUploadSuccess(publicUrl)

    } catch (error: unknown) {
      console.error('Upload error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload passport photo'
      onUploadError(errorMessage)
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleRemovePhoto = () => {
    setPreviewUrl(null)
    onUploadSuccess('')
  }

  // Check if student name is valid for upload
  const isStudentNameValid = studentName && studentName.trim() !== '' && studentName !== 'New Student'

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">Passport Photo</h3>
        {previewUrl && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleRemovePhoto}
            className="flex items-center space-x-1 text-red-600 hover:text-red-700 text-sm"
          >
            <X className="w-4 h-4" />
            <span>Remove</span>
          </motion.button>
        )}
      </div>

      {!isStudentNameValid && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800 text-sm">
          <div className="flex items-center space-x-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span>Please enter the student's name first before uploading a photo</span>
          </div>
        </div>
      )}

      {previewUrl ? (
        <div className="relative">
          <div className="w-32 h-40 relative rounded-lg overflow-hidden border-2 border-gray-200">
            {/* Use regular img tag instead of Next.js Image for uploaded files */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={`${studentName} passport photo`}
              className="w-full h-full object-cover"
              onError={(e) => {
                console.error('Image failed to load:', previewUrl)
                setPreviewUrl(null)
                onUploadError('Failed to load uploaded image')
              }}
            />
          </div>
          <div className="mt-2 flex items-center space-x-2 text-green-600 text-sm">
            <Check className="w-4 h-4" />
            <span>Photo uploaded successfully</span>
          </div>
        </div>
      ) : (
        <div
          className={`
            relative border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200
            ${!isStudentNameValid ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-60' :
              dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
            ${uploading ? 'opacity-50 cursor-not-allowed' : isStudentNameValid ? 'cursor-pointer' : 'cursor-not-allowed'}
          `}
          onDrop={isStudentNameValid ? handleDrop : undefined}
          onDragOver={isStudentNameValid ? (e) => {
            e.preventDefault()
            setDragOver(true)
          } : undefined}
          onDragLeave={isStudentNameValid ? () => setDragOver(false) : undefined}
          onClick={() => !uploading && isStudentNameValid && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInputChange}
            className="hidden"
            disabled={uploading || !isStudentNameValid}
          />

          {uploading ? (
            <div className="space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600">Uploading...</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
                !isStudentNameValid ? 'bg-gray-200' : 'bg-gray-100'
              }`}>
                {!isStudentNameValid ? (
                  <Camera className="w-6 h-6 text-gray-300" />
                ) : dragOver ? (
                  <Upload className="w-6 h-6 text-blue-600" />
                ) : (
                  <Camera className="w-6 h-6 text-gray-400" />
                )}
              </div>
              <div>
                <p className="text-gray-600 font-medium">
                  {!isStudentNameValid ? 'Enter student name to upload' :
                   dragOver ? 'Drop photo here' : 'Upload passport photo'}
                </p>
                <p className="text-sm text-gray-500">
                  {!isStudentNameValid ? 'Student name is required for file naming' :
                   'Drag & drop or click to select (Max 5MB)'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-gray-500 space-y-1">
        <p>• Recommended size: 2x2 inches (passport photo)</p>
        <p>• Accepted formats: JPG, PNG, GIF</p>
        <p>• Maximum file size: 5MB</p>
      </div>
    </div>
  )
}
