import { ERROR_MESSAGES } from '@/constants'

export type ErrorType = 'validation' | 'network' | 'database' | 'authentication' | 'file' | 'unknown'

export interface AppError {
  type: ErrorType
  message: string
  code?: string
  details?: unknown
  timestamp: Date
}

class ErrorHandlingService {
  // Create standardized error
  createError(
    type: ErrorType,
    message: string,
    code?: string,
    details?: unknown
  ): AppError {
    return {
      type,
      message,
      code,
      details,
      timestamp: new Date()
    }
  }

  // Handle and display error
  handleError(error: AppError | Error | string, showToast = true): AppError {
    let standardizedError: AppError

    if (typeof error === 'string') {
      standardizedError = this.createError('unknown', error)
    } else if (error instanceof Error) {
      standardizedError = this.createError('unknown', error.message)
    } else {
      standardizedError = error
    }

    // Log error for debugging
    if (process.env.NODE_ENV === 'development') {
      console.error('Error occurred:', standardizedError)
    }

    // Send to error tracking service in production
    if (process.env.NODE_ENV === 'production') {
      this.reportError(standardizedError)
    }

    return standardizedError
  }

  // Handle validation errors
  handleValidationError(fieldErrors: Record<string, string>): void {
    const firstError = Object.values(fieldErrors)[0]
    if (firstError) {
      const error = this.createError('validation', firstError)
      this.handleError(error)
    }
  }

  // Handle network errors
  handleNetworkError(error: unknown): AppError {
    let message: string = ERROR_MESSAGES.NETWORK.CONNECTION_ERROR

    if (error.code === 'ECONNABORTED') {
      message = ERROR_MESSAGES.NETWORK.TIMEOUT
    } else if (error.response?.status >= 500) {
      message = ERROR_MESSAGES.NETWORK.SERVER_ERROR
    }

    const standardizedError = this.createError('network', message, error.code, error)
    return this.handleError(standardizedError)
  }

  // Handle database errors
  handleDatabaseError(error: unknown): AppError {
    let message: string = ERROR_MESSAGES.DATABASE.FETCH_ERROR

    if (error.code === '23505') { // Unique constraint violation
      message = ERROR_MESSAGES.DATABASE.DUPLICATE_ENTRY
    } else if (error.code === '23503') { // Foreign key violation
      message = 'Cannot delete item because it is referenced by other records'
    } else if (error.code === '42P01') { // Table doesn't exist
      message = 'Database table not found'
    }

    const standardizedError = this.createError('database', message, error.code, error)
    return this.handleError(standardizedError)
  }

  // Handle authentication errors
  handleAuthError(error: unknown): AppError {
    let message: string = ERROR_MESSAGES.AUTHENTICATION.INVALID_CREDENTIALS

    if (error.message?.includes('session')) {
      message = ERROR_MESSAGES.AUTHENTICATION.SESSION_EXPIRED
    } else if (error.message?.includes('unauthorized')) {
      message = ERROR_MESSAGES.AUTHENTICATION.UNAUTHORIZED
    }

    const standardizedError = this.createError('authentication', message, error.code, error)
    return this.handleError(standardizedError)
  }

  // Handle file upload errors
  handleFileError(error: unknown): AppError {
    let message = 'File operation failed'

    if (error.message?.includes('size')) {
      message = ERROR_MESSAGES.VALIDATION.FILE_TOO_LARGE
    } else if (error.message?.includes('type')) {
      message = ERROR_MESSAGES.VALIDATION.INVALID_FILE_TYPE
    }

    const standardizedError = this.createError('file', message, error.code, error)
    return this.handleError(standardizedError)
  }

  // Success message handler
  handleSuccess(message: string, showToast = true): void {
    if (showToast && typeof window !== 'undefined') {
      // Simple console log instead of toast for now
      console.log('Success:', message)
    }
  }

  // Warning message handler
  handleWarning(message: string, showToast = true): void {
    if (showToast && typeof window !== 'undefined') {
      console.warn('Warning:', message)
    }
  }

  // Info message handler
  handleInfo(message: string, showToast = true): void {
    if (showToast && typeof window !== 'undefined') {
      console.info('Info:', message)
    }
  }

  // Report error to external service (implement as needed)
  private reportError(error: AppError): void {
    // In production, send to error tracking service like Sentry, LogRocket, etc.
    // For now, just log to console
    console.error('Production error:', error)
    
    // Example: Send to error tracking service
    // if (window.Sentry) {
    //   window.Sentry.captureException(error)
    // }
  }

  // Async error wrapper
  async wrapAsync<T>(
    asyncFn: () => Promise<T>,
    errorType: ErrorType = 'unknown'
  ): Promise<{ data: T | null; error: AppError | null }> {
    try {
      const data = await asyncFn()
      return { data, error: null }
    } catch (error) {
      const handledError = this.handleError(
        this.createError(errorType, error instanceof Error ? error.message : 'Unknown error')
      )
      return { data: null, error: handledError }
    }
  }

  // Retry wrapper for network operations
  async withRetry<T>(
    asyncFn: () => Promise<T>,
    maxRetries = 3,
    delay = 1000
  ): Promise<T> {
    let lastError: any

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await asyncFn()
      } catch (error) {
        lastError = error
        
        if (attempt === maxRetries) {
          throw error
        }

        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, delay * attempt))
      }
    }

    throw lastError
  }
}

// Export singleton instance
export const errorHandler = new ErrorHandlingService()

// Utility functions
export const handleError = (error: AppError | Error | string, showToast = true) =>
  errorHandler.handleError(error, showToast)

export const handleSuccess = (message: string, showToast = true) =>
  errorHandler.handleSuccess(message, showToast)

export const handleWarning = (message: string, showToast = true) =>
  errorHandler.handleWarning(message, showToast)

export const handleInfo = (message: string, showToast = true) =>
  errorHandler.handleInfo(message, showToast)

export const wrapAsync = <T>(asyncFn: () => Promise<T>, errorType: ErrorType = 'unknown') =>
  errorHandler.wrapAsync(asyncFn, errorType)

export const withRetry = <T>(asyncFn: () => Promise<T>, maxRetries = 3, delay = 1000) =>
  errorHandler.withRetry(asyncFn, maxRetries, delay)
