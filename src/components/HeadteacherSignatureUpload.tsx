'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Upload, Camera, X, Check, PenTool } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface HeadteacherSignatureUploadProps {
  schoolName: string
  currentSignatureUrl: string | null
  onUploadSuccess: (url: string) => void
  onUploadError: (error: string) => void
}

export default function HeadteacherSignatureUpload({
  schoolName,
  currentSignatureUrl,
  onUploadSuccess,
  onUploadError
}: HeadteacherSignatureUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    currentSignatureUrl && currentSignatureUrl.trim() !== '' ? currentSignatureUrl : null
  )
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onUploadError('Please select an image file (JPG, PNG, etc.)')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      onUploadError('File size must be less than 5MB')
      return
    }

    setUploading(true)

    try {
      // Create a unique filename
      const fileExt = file.name.split('.').pop()
      const sanitizedSchoolName = schoolName 
        ? schoolName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()
        : 'school'
      const fileName = `${sanitizedSchoolName}-headteacher-signature-${Date.now()}.${fileExt}`
      const filePath = `headteacher-signatures/${fileName}`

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

      setPreviewUrl(publicUrl)
      onUploadSuccess(publicUrl)

    } catch (error: unknown) {
      console.error('Upload error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload headteacher signature'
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

  const handleRemoveSignature = () => {
    setPreviewUrl(null)
    onUploadSuccess('')
  }

  // Check if school name is valid for upload
  const isSchoolNameValid = schoolName && schoolName.trim() !== '' && schoolName !== 'New School'

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center space-x-2">
          <PenTool className="w-5 h-5 text-purple-600" />
          <span>Headteacher Signature</span>
        </h3>
        {previewUrl && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleRemoveSignature}
            className="flex items-center space-x-1 text-red-600 hover:text-red-700 text-sm"
          >
            <X className="w-4 h-4" />
            <span>Remove</span>
          </motion.button>
        )}
      </div>

      {!isSchoolNameValid && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-yellow-700 text-sm">
          <p className="font-medium">Please enter the school name first</p>
          <span>Please enter the school's name first before uploading a signature</span>
        </div>
      )}

      {previewUrl && previewUrl.trim() !== '' ? (
        <div className="relative">
          <div className="w-64 h-20 relative rounded-lg overflow-hidden border-2 border-gray-200 bg-white">
            {/* Use regular img tag instead of Next.js Image for uploaded files */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Headteacher signature"
              className="w-full h-full object-contain"
              onError={(e) => {
                console.error('Signature failed to load:', previewUrl)
                setPreviewUrl(null)
                onUploadError('Failed to load uploaded signature')
              }}
            />
          </div>
          <div className="mt-2 flex items-center space-x-2 text-green-600 text-sm">
            <Check className="w-4 h-4" />
            <span>Signature uploaded successfully</span>
          </div>
        </div>
      ) : (
        <div
          className={`
            relative border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200
            ${!isSchoolNameValid ? 'border-gray-200 bg-gray-50 cursor-not-allowed' : 
              dragOver ? 'border-purple-400 bg-purple-50' : 'border-gray-300 hover:border-gray-400'}
            ${uploading ? 'opacity-50 cursor-not-allowed' : !isSchoolNameValid ? 'cursor-not-allowed' : 'cursor-pointer'}
          `}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault()
            if (isSchoolNameValid) setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => isSchoolNameValid && !uploading && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInputChange}
            className="hidden"
            disabled={uploading || !isSchoolNameValid}
          />

          {uploading ? (
            <div className="space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
              <p className="text-gray-600">Uploading...</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
                !isSchoolNameValid ? 'bg-gray-200' : 'bg-gray-100'
              }`}>
                {!isSchoolNameValid ? (
                  <PenTool className="w-6 h-6 text-gray-300" />
                ) : dragOver ? (
                  <Upload className="w-6 h-6 text-purple-600" />
                ) : (
                  <Camera className="w-6 h-6 text-gray-400" />
                )}
              </div>
              <div>
                <p className="text-gray-600 font-medium">
                  {!isSchoolNameValid ? 'Enter school name to upload' :
                   dragOver ? 'Drop signature here' : 'Upload headteacher signature'}
                </p>
                <p className="text-sm text-gray-500">
                  {!isSchoolNameValid ? 'School name is required for file naming' :
                   'Drag & drop or click to select (Max 5MB)'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-gray-500 space-y-1">
        <p>• Recommended size: Landscape format (300x100px or similar)</p>
        <p>• Accepted formats: JPG, PNG, GIF</p>
        <p>• Maximum file size: 5MB</p>
        <p>• Signature should have transparent background if possible</p>
        <p>• Use high contrast for better visibility</p>
      </div>
    </div>
  )
}
