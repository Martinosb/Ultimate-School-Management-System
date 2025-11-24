import { supabase } from '@/lib/supabase'
import { UploadResult, ApiResponse } from '@/types'
import { FILE_CONSTRAINTS, STORAGE_BUCKETS, ERROR_MESSAGES } from '@/constants'

class FileUploadService {
  // Validate file before upload
  private validateFile(
    file: File, 
    constraints: typeof FILE_CONSTRAINTS.PASSPORT_PHOTO
  ): { isValid: boolean; error?: string } {
    // Check file size
    if (file.size > constraints.MAX_SIZE) {
      return {
        isValid: false,
        error: `File size exceeds ${Math.round(constraints.MAX_SIZE / (1024 * 1024))}MB limit`
      }
    }

    // Check file type
    if (!constraints.ALLOWED_TYPES.includes(file.type)) {
      return {
        isValid: false,
        error: `Invalid file type. Allowed types: ${constraints.ALLOWED_TYPES.join(', ')}`
      }
    }

    return { isValid: true }
  }

  // Generate unique filename
  private generateFilename(originalName: string, prefix?: string): string {
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 8)
    const extension = originalName.split('.').pop()
    const basePrefix = prefix || 'file'
    
    return `${basePrefix}-${timestamp}-${randomString}.${extension}`
  }

  // Upload file to Supabase storage
  private async uploadToStorage(
    file: File,
    bucket: string,
    filePath: string
  ): Promise<ApiResponse<string>> {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (error) throw error

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath)

      return {
        data: urlData.publicUrl,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Upload failed',
        success: false
      }
    }
  }

  // Upload passport photo
  async uploadPassportPhoto(
    file: File,
    studentId: string
  ): Promise<ApiResponse<UploadResult>> {
    try {
      // Validate file
      const validation = this.validateFile(file, FILE_CONSTRAINTS.PASSPORT_PHOTO)
      if (!validation.isValid) {
        return {
          data: null,
          error: validation.error || ERROR_MESSAGES.VALIDATION.INVALID_FILE_TYPE,
          success: false
        }
      }

      // Generate filename
      const filename = this.generateFilename(file.name, `passport-${studentId}`)
      const filePath = `${FILE_CONSTRAINTS.PASSPORT_PHOTO.FOLDER}/${filename}`

      // Upload to storage
      const uploadResult = await this.uploadToStorage(
        file,
        STORAGE_BUCKETS.STUDENT_DOCUMENTS,
        filePath
      )

      if (!uploadResult.success) {
        return {
          data: null,
          error: uploadResult.error,
          success: false
        }
      }

      return {
        data: {
          url: uploadResult.data!,
          success: true
        },
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.NETWORK.CONNECTION_ERROR,
        success: false
      }
    }
  }

  // Upload school logo
  async uploadSchoolLogo(file: File): Promise<ApiResponse<UploadResult>> {
    try {
      // Validate file
      const validation = this.validateFile(file, FILE_CONSTRAINTS.SCHOOL_LOGO)
      if (!validation.isValid) {
        return {
          data: null,
          error: validation.error || ERROR_MESSAGES.VALIDATION.INVALID_FILE_TYPE,
          success: false
        }
      }

      // Generate filename
      const filename = this.generateFilename(file.name, 'school-logo')
      const filePath = `${FILE_CONSTRAINTS.SCHOOL_LOGO.FOLDER}/${filename}`

      // Upload to storage
      const uploadResult = await this.uploadToStorage(
        file,
        STORAGE_BUCKETS.SCHOOL_ASSETS,
        filePath
      )

      if (!uploadResult.success) {
        return {
          data: null,
          error: uploadResult.error,
          success: false
        }
      }

      return {
        data: {
          url: uploadResult.data!,
          success: true
        },
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.NETWORK.CONNECTION_ERROR,
        success: false
      }
    }
  }

  // Upload headteacher signature
  async uploadSignature(file: File): Promise<ApiResponse<UploadResult>> {
    try {
      // Validate file
      const validation = this.validateFile(file, FILE_CONSTRAINTS.SIGNATURE)
      if (!validation.isValid) {
        return {
          data: null,
          error: validation.error || ERROR_MESSAGES.VALIDATION.INVALID_FILE_TYPE,
          success: false
        }
      }

      // Generate filename
      const filename = this.generateFilename(file.name, 'signature')
      const filePath = `${FILE_CONSTRAINTS.SIGNATURE.FOLDER}/${filename}`

      // Upload to storage
      const uploadResult = await this.uploadToStorage(
        file,
        STORAGE_BUCKETS.SCHOOL_ASSETS,
        filePath
      )

      if (!uploadResult.success) {
        return {
          data: null,
          error: uploadResult.error,
          success: false
        }
      }

      return {
        data: {
          url: uploadResult.data!,
          success: true
        },
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.NETWORK.CONNECTION_ERROR,
        success: false
      }
    }
  }

  // Delete file from storage
  async deleteFile(fileUrl: string): Promise<ApiResponse<boolean>> {
    try {
      // Extract file path from URL
      const url = new URL(fileUrl)
      const pathParts = url.pathname.split('/')
      const bucket = pathParts[pathParts.length - 3] // Assuming URL structure
      const folder = pathParts[pathParts.length - 2]
      const filename = pathParts[pathParts.length - 1]
      const filePath = `${folder}/${filename}`

      const { error } = await supabase.storage
        .from(bucket)
        .remove([filePath])

      if (error) throw error

      return {
        data: true,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: 'Failed to delete file',
        success: false
      }
    }
  }

  // Get file info
  async getFileInfo(bucket: string, filePath: string): Promise<ApiResponse<any>> {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(filePath.split('/')[0], {
          search: filePath.split('/')[1]
        })

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: 'Failed to get file info',
        success: false
      }
    }
  }

  // Upload multiple files
  async uploadMultipleFiles(
    files: File[],
    type: 'passport' | 'logo' | 'signature',
    identifier?: string
  ): Promise<ApiResponse<UploadResult[]>> {
    try {
      const uploadPromises = files.map(file => {
        switch (type) {
          case 'passport':
            return this.uploadPassportPhoto(file, identifier || 'unknown')
          case 'logo':
            return this.uploadSchoolLogo(file)
          case 'signature':
            return this.uploadSignature(file)
          default:
            return Promise.resolve({
              data: null,
              error: 'Invalid upload type',
              success: false
            } as ApiResponse<UploadResult>)
        }
      })

      const results = await Promise.all(uploadPromises)
      const successfulUploads = results
        .filter(result => result.success)
        .map(result => result.data!)

      const hasErrors = results.some(result => !result.success)

      if (hasErrors) {
        const errors = results
          .filter(result => !result.success)
          .map(result => result.error)
          .join(', ')

        return {
          data: successfulUploads,
          error: `Some uploads failed: ${errors}`,
          success: false
        }
      }

      return {
        data: successfulUploads,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.NETWORK.CONNECTION_ERROR,
        success: false
      }
    }
  }
}

// Export singleton instance
export const fileUploadService = new FileUploadService()

// Helper functions
export const validateFileType = (file: File, allowedTypes: string[]): boolean => {
  return allowedTypes.includes(file.type)
}

export const validateFileSize = (file: File, maxSize: number): boolean => {
  return file.size <= maxSize
}

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
