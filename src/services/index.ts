// Centralized service exports for easy importing
export { authService, useAuth } from './auth'
export { dbService } from './database'
export { calculationService, calculateGrade, calculateSubjectScores, calculateAverage, validateScore, initializeSubjects, getGradeColor, getPerformanceStatus } from './calculations'
export { fileUploadService, validateFileType, validateFileSize, formatFileSize } from './fileUpload'
export { validationService, validateEmail, validateRequired, validateAttendance, validateStudentName } from './validation'
export { errorHandler, handleError, handleSuccess, handleWarning, handleInfo, wrapAsync, withRetry } from './errorHandling'

// Re-export types and constants for convenience
export * from '@/types'
export * from '@/constants'
