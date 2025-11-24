'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { Upload, Camera, X, Check } from 'lucide-react'
import Image from 'next/image'

interface PassportUploadProps {
  studentId: string
  studentName: string
  currentPhotoUrl?: string | null
  onUploadSuccess: (photoUrl: string) => void
  onUploadError: (error: string) => void
}

export default function PassportUpload({
  studentId,
  studentName,
  currentPhotoUrl,
  onUploadSuccess,
  onUploadError
}: PassportUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentPhotoUrl || null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (file: File) => {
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
      // Create a unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `${studentId}-${Date.now()}.${fileExt}`
      const filePath = `passport-photos/${fileName}`

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('student-documents')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) {
        throw uploadError
      }

      // Get the public URL
      const { data: { publicUrl } } = supabase.storage
        .from('student-documents')
        .getPublicUrl(filePath)

      // Update the student_report table
      const { error: updateError } = await supabase
        .from('student_report')
        .update({ passport_photo_url: publicUrl })
        .eq('id', studentId)

      if (updateError) {
        throw updateError
      }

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

  const handleRemovePhoto = async () => {
    try {
      // Update database to remove photo URL
      const { error } = await supabase
        .from('student_report')
        .update({ passport_photo_url: null })
        .eq('id', studentId)

      if (error) throw error

      setPreviewUrl(null)
      onUploadSuccess('')
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove photo'
      onUploadError(errorMessage)
    }
  }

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

      {previewUrl ? (
        <div className="relative">
          <div className="w-32 h-40 relative rounded-lg overflow-hidden border-2 border-gray-200">
            <Image
              src={previewUrl}
              alt={`${studentName} passport photo`}
              fill
              className="object-cover"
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
            ${dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
            ${uploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => !uploading && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInputChange}
            className="hidden"
            disabled={uploading}
          />

          {uploading ? (
            <div className="space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600">Uploading...</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                {dragOver ? (
                  <Upload className="w-6 h-6 text-blue-600" />
                ) : (
                  <Camera className="w-6 h-6 text-gray-400" />
                )}
              </div>
              <div>
                <p className="text-gray-600 font-medium">
                  {dragOver ? 'Drop photo here' : 'Upload passport photo'}
                </p>
                <p className="text-sm text-gray-500">
                  Drag & drop or click to select (Max 5MB)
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
