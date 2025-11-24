import bcrypt from 'bcryptjs'
import { ApiResponse } from '@/types'

/**
 * Security Service
 * Handles password hashing, validation, and other security operations
 */
class SecurityService {
  private readonly saltRounds = 12 // High security salt rounds

  /**
   * Hash a password securely
   * @param password - The password to hash
   * @param minLength - Minimum password length (default: 8 for admin, 4 for class passwords)
   */
  async hashPassword(password: string, minLength: number = 8): Promise<ApiResponse<string>> {
    try {
      if (!password || password.length < minLength) {
        return {
          success: false,
          data: null,
          error: `Password must be at least ${minLength} characters long`
        }
      }

      const hashedPassword = await bcrypt.hash(password, this.saltRounds)
      
      return {
        success: true,
        data: hashedPassword,
        error: null
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        error: `Failed to hash password: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }

  /**
   * Verify a password against its hash
   */
  async verifyPassword(password: string, hashedPassword: string): Promise<ApiResponse<boolean>> {
    try {
      if (!password || !hashedPassword) {
        return {
          success: false,
          data: null,
          error: 'Password and hash are required'
        }
      }

      const isValid = await bcrypt.compare(password, hashedPassword)
      
      return {
        success: true,
        data: isValid,
        error: null
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        error: `Failed to verify password: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }

  /**
   * Validate password strength (simplified for class passwords)
   */
  validatePasswordStrength(password: string): ApiResponse<boolean> {
    if (!password) {
      return {
        success: false,
        data: null,
        error: 'Password is required'
      }
    }

    if (password.length < 4) {
      return {
        success: false,
        data: null,
        error: 'Password must be at least 4 characters long'
      }
    }

    // For class passwords, we'll keep it simple - just require minimum length
    // You can make this more complex if needed for admin passwords
    return {
      success: true,
      data: true,
      error: null
    }
  }

  /**
   * Generate a secure session token
   */
  generateSessionToken(): string {
    const timestamp = Date.now()
    const randomBytes = Math.random().toString(36).substring(2, 15)
    return `${timestamp}_${randomBytes}`
  }

  /**
   * Validate session token format and expiration
   */
  validateSessionToken(token: string, maxAgeHours: number = 24): ApiResponse<boolean> {
    try {
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Session token is required'
        }
      }

      const [timestampStr] = token.split('_')
      const timestamp = parseInt(timestampStr, 10)

      if (isNaN(timestamp)) {
        return {
          success: false,
          data: null,
          error: 'Invalid session token format'
        }
      }

      const now = Date.now()
      const maxAge = maxAgeHours * 60 * 60 * 1000 // Convert to milliseconds
      const isExpired = (now - timestamp) > maxAge

      if (isExpired) {
        return {
          success: false,
          data: null,
          error: 'Session token has expired'
        }
      }

      return {
        success: true,
        data: true,
        error: null
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        error: `Failed to validate session token: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }

  /**
   * Sanitize input to prevent XSS attacks
   */
  sanitizeInput(input: string): string {
    if (!input) return ''
    
    return input
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+=/gi, '') // Remove event handlers
      .trim()
  }

  /**
   * Validate environment variables are present
   */
  validateEnvironmentVariables(): ApiResponse<boolean> {
    const required = [
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY'
    ]

    const missing = required.filter(key => !process.env[key])

    if (missing.length > 0) {
      return {
        success: false,
        data: null,
        error: `Missing required environment variables: ${missing.join(', ')}`
      }
    }

    return {
      success: true,
      data: true,
      error: null
    }
  }
}

export const securityService = new SecurityService()
