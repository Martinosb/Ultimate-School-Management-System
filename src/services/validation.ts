import { FormErrors } from '@/types'
import { ERROR_MESSAGES, SCORE_LIMITS } from '@/constants'

class ValidationService {
  // Email validation
  validateEmail(email: string): { isValid: boolean; error?: string } {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    
    if (!email.trim()) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.REQUIRED_FIELD }
    }
    
    if (!emailRegex.test(email)) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.INVALID_EMAIL }
    }
    
    return { isValid: true }
  }

  // Password validation
  validatePassword(password: string): { isValid: boolean; error?: string } {
    if (!password.trim()) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.REQUIRED_FIELD }
    }
    
    if (password.length < 8) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.INVALID_PASSWORD }
    }
    
    return { isValid: true }
  }

  // Required field validation
  validateRequired(value: string | number, fieldName?: string): { isValid: boolean; error?: string } {
    const isEmpty = typeof value === 'string' ? !value.trim() : value === undefined || value === null
    
    if (isEmpty) {
      return { 
        isValid: false, 
        error: fieldName ? `${fieldName} is required` : ERROR_MESSAGES.VALIDATION.REQUIRED_FIELD 
      }
    }
    
    return { isValid: true }
  }

  // Score validation
  validateScore(score: number, type: 'class' | 'exam'): { isValid: boolean; error?: string } {
    const limits = type === 'class' ? SCORE_LIMITS.CLASS_SCORE : SCORE_LIMITS.EXAM_SCORE
    
    if (score < limits.min || score > limits.max) {
      return { 
        isValid: false, 
        error: `${type === 'class' ? 'Class' : 'Exam'} score must be between ${limits.min} and ${limits.max}` 
      }
    }
    
    return { isValid: true }
  }

  // Attendance validation
  validateAttendance(present: number, total: number): { isValid: boolean; error?: string } {
    if (present < 0 || total < 0) {
      return { isValid: false, error: 'Attendance values cannot be negative' }
    }
    
    if (present > total) {
      return { isValid: false, error: 'Present days cannot exceed total days' }
    }
    
    if (total > SCORE_LIMITS.ATTENDANCE.max) {
      return { isValid: false, error: `Total attendance days cannot exceed ${SCORE_LIMITS.ATTENDANCE.max}` }
    }
    
    return { isValid: true }
  }

  // Phone number validation
  validatePhone(phone: string): { isValid: boolean; error?: string } {
    if (!phone.trim()) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.REQUIRED_FIELD }
    }
    
    // Basic phone validation - can be enhanced based on country requirements
    const phoneRegex = /^[\+]?[0-9\-\(\)\s]+$/
    
    if (!phoneRegex.test(phone) || phone.length < 10) {
      return { isValid: false, error: 'Please enter a valid phone number' }
    }
    
    return { isValid: true }
  }

  // Date validation
  validateDate(dateString: string): { isValid: boolean; error?: string } {
    if (!dateString.trim()) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.REQUIRED_FIELD }
    }
    
    const date = new Date(dateString)
    
    if (isNaN(date.getTime())) {
      return { isValid: false, error: 'Please enter a valid date' }
    }
    
    return { isValid: true }
  }

  // Academic year validation
  validateAcademicYear(year: number): { isValid: boolean; error?: string } {
    const currentYear = new Date().getFullYear()
    
    if (year < 2000 || year > currentYear + 10) {
      return { isValid: false, error: `Academic year must be between 2000 and ${currentYear + 10}` }
    }
    
    return { isValid: true }
  }

  // Term number validation
  validateTermNumber(termNumber: number): { isValid: boolean; error?: string } {
    if (termNumber < 1 || termNumber > 3) {
      return { isValid: false, error: 'Term number must be 1, 2, or 3' }
    }
    
    return { isValid: true }
  }

  // Student name validation
  validateStudentName(name: string): { isValid: boolean; error?: string } {
    if (!name.trim()) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.REQUIRED_FIELD }
    }
    
    if (name.trim().length < 2) {
      return { isValid: false, error: 'Student name must be at least 2 characters long' }
    }
    
    // Check for valid characters (letters, spaces, hyphens, apostrophes)
    const nameRegex = /^[a-zA-Z\s\-'\.]+$/
    
    if (!nameRegex.test(name)) {
      return { isValid: false, error: 'Student name contains invalid characters' }
    }
    
    return { isValid: true }
  }

  // Class name validation
  validateClassName(className: string): { isValid: boolean; error?: string } {
    if (!className.trim()) {
      return { isValid: false, error: ERROR_MESSAGES.VALIDATION.REQUIRED_FIELD }
    }
    
    if (className.trim().length < 1) {
      return { isValid: false, error: 'Class name cannot be empty' }
    }
    
    return { isValid: true }
  }

  // URL validation
  validateUrl(url: string): { isValid: boolean; error?: string } {
    if (!url.trim()) {
      return { isValid: true } // URL is optional in most cases
    }
    
    try {
      new URL(url)
      return { isValid: true }
    } catch {
      return { isValid: false, error: 'Please enter a valid URL' }
    }
  }

  // Comprehensive form validation
  validateStudentForm(formData: {
    student_name: string
    total_attendance: string
    present: string
    absent: string
    subjects?: Array<{ raw_class_score: number; raw_exam_score: number }>
  }): { isValid: boolean; errors: FormErrors } {
    const errors: FormErrors = {}

    // Validate student name
    const nameValidation = this.validateStudentName(formData.student_name)
    if (!nameValidation.isValid) {
      errors.student_name = nameValidation.error!
    }

    // Validate attendance
    const totalAttendance = parseInt(formData.total_attendance)
    const present = parseInt(formData.present)
    const absent = parseInt(formData.absent)

    if (isNaN(totalAttendance) || totalAttendance <= 0) {
      errors.total_attendance = 'Total attendance must be a positive number'
    }

    if (isNaN(present) || present < 0) {
      errors.present = 'Present days must be a non-negative number'
    }

    if (isNaN(absent) || absent < 0) {
      errors.absent = 'Absent days must be a non-negative number'
    }

    if (!errors.present && !errors.absent && !errors.total_attendance) {
      const attendanceValidation = this.validateAttendance(present, totalAttendance)
      if (!attendanceValidation.isValid) {
        errors.attendance = attendanceValidation.error!
      }
    }

    // Validate subjects if provided
    if (formData.subjects) {
      formData.subjects.forEach((subject, index) => {
        const classScoreValidation = this.validateScore(subject.raw_class_score, 'class')
        if (!classScoreValidation.isValid) {
          errors[`subject_${index}_class_score`] = classScoreValidation.error!
        }

        const examScoreValidation = this.validateScore(subject.raw_exam_score, 'exam')
        if (!examScoreValidation.isValid) {
          errors[`subject_${index}_exam_score`] = examScoreValidation.error!
        }
      })
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    }
  }

  // Class form validation
  validateClassForm(formData: {
    class_name: string
    class_password: string
    fees: string
  }): { isValid: boolean; errors: FormErrors } {
    const errors: FormErrors = {}

    const nameValidation = this.validateClassName(formData.class_name)
    if (!nameValidation.isValid) {
      errors.class_name = nameValidation.error!
    }

    const passwordValidation = this.validateRequired(formData.class_password, 'Class password')
    if (!passwordValidation.isValid) {
      errors.class_password = passwordValidation.error!
    }

    const fees = parseFloat(formData.fees)
    if (isNaN(fees) || fees < 0) {
      errors.fees = 'Fees must be a positive number'
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    }
  }

  // School settings validation
  validateSchoolSettings(formData: {
    school_name: string
    academic_year: string
    current_term: string
    tel?: string
    vacation_date?: string
    next_term_begin?: string
  }): { isValid: boolean; errors: FormErrors } {
    const errors: FormErrors = {}

    const nameValidation = this.validateRequired(formData.school_name, 'School name')
    if (!nameValidation.isValid) {
      errors.school_name = nameValidation.error!
    }

    const yearValidation = this.validateRequired(formData.academic_year, 'Academic year')
    if (!yearValidation.isValid) {
      errors.academic_year = yearValidation.error!
    }

    const termValidation = this.validateRequired(formData.current_term, 'Current term')
    if (!termValidation.isValid) {
      errors.current_term = termValidation.error!
    }

    if (formData.tel && formData.tel.trim()) {
      const phoneValidation = this.validatePhone(formData.tel)
      if (!phoneValidation.isValid) {
        errors.tel = phoneValidation.error!
      }
    }

    if (formData.vacation_date && formData.vacation_date.trim()) {
      const dateValidation = this.validateDate(formData.vacation_date)
      if (!dateValidation.isValid) {
        errors.vacation_date = dateValidation.error!
      }
    }

    if (formData.next_term_begin && formData.next_term_begin.trim()) {
      const dateValidation = this.validateDate(formData.next_term_begin)
      if (!dateValidation.isValid) {
        errors.next_term_begin = dateValidation.error!
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    }
  }
}

// Export singleton instance
export const validationService = new ValidationService()

// Helper functions for direct use
export const validateEmail = (email: string) => validationService.validateEmail(email)
export const validateRequired = (value: string | number, fieldName?: string) => 
  validationService.validateRequired(value, fieldName)
export const validateScore = (score: number, type: 'class' | 'exam') => 
  validationService.validateScore(score, type)
export const validateAttendance = (present: number, total: number) => 
  validationService.validateAttendance(present, total)
export const validateStudentName = (name: string) => 
  validationService.validateStudentName(name)
