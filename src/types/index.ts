// Central type definitions for the entire application
export interface Student {
  id: string
  student_name: string
  class_level_id: string
  total_attendance: number
  present: number
  absent: number
  interest: string
  promoted_to_class_id?: string
  passport_photo_url?: string
  parent_email_1?: string
  parent_email_2?: string
  academic_year: string // Format: "2025/2026"
  term_number: number
  term_name: string
  subjects_data: Subject[]
  class_score: number
  created_at: string
  updated_at: string
}

export interface Subject {
  name: string
  raw_class_score: number
  raw_exam_score: number
  class_score_percentage: number
  exam_score_percentage: number
  total: number
  grade: string
  position: number
}

export interface ClassLevel {
  id: string
  class_name: string
  class_password: string
  fees: number
  calculation_parameters?: CalculationParameters
  created_at: string
  updated_at: string
}

export interface AcademicTerm {
  id: string
  academic_year: string // Format: "2025/2026"
  term_number: number
  term_name: string
  start_date: string
  end_date: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface SchoolSettings {
  id: string
  academic_year: string
  vacation_date: string | null
  next_term_begin: string | null
  current_term: string
  school_name: string
  post_office_box: string | null
  location: string | null
  tel: string | null
  school_logo_url: string | null
  headteacher_signature_url: string | null
  created_at: string
  updated_at: string
}

export interface AdminAuth {
  id: string
  password_hash: string
  created_at: string
}

export interface CalculationParameters {
  class_score_percentage: number
  exam_score_percentage: number
  total_percentage: number
}

export interface StudentReport {
  id: string
  student_name: string
  class_level_id: string
  class_score: number
  total_attendance: number
  present: number
  absent: number
  interest: string
  promoted_to_class_id?: string
  subjects_data: Subject[]
  passport_photo_url?: string
  parent_email_1?: string
  parent_email_2?: string
  academic_year: string // Format: "2025/2026"
  term_number: number
  term_name: string
  created_at: string
  updated_at: string
}

export interface ParentChild {
  id: string
  student_name: string
  parent_email_1?: string
  parent_email_2?: string
}

export interface AuthSession {
  isAuthenticated: boolean
  userType: 'admin' | 'teacher' | 'parent'
  email?: string
  classId?: string
  className?: string
  children?: ParentChild[]
}

export interface ApiResponse<T> {
  data: T | null
  error: string | null
  success: boolean
}

export interface UploadResult {
  url: string
  success: boolean
  error?: string
}

export interface EmailData {
  to: string
  subject: string
  html: string
  attachments?: Array<{
    filename: string
    content: Buffer
    contentType: string
  }>
}

export interface FormErrors {
  [key: string]: string
}

export interface LoadingStates {
  [key: string]: boolean
}

// Enums for consistent values
export enum UserType {
  ADMIN = 'admin',
  TEACHER = 'teacher',
  PARENT = 'parent'
}

export enum Grade {
  A = 'A',
  B = 'B', 
  C = 'C',
  D = 'D',
  E = 'E',
  F = 'F'
}

export enum TermNumber {
  FIRST = 1,
  SECOND = 2,
  THIRD = 3
}

// Constants for subjects
export const SUBJECTS = [
  'ENGLISH LANG.',
  'MATHEMATICS',
  'NATURAL SCIENCE',
  'OWOP',
  'R.M.E',
  'ASANTE TWI',
  'HISTORY',
  'CREATIVE ARTS',
  'COMPUTING',
  'FRENCH'
] as const

export type SubjectName = typeof SUBJECTS[number]

// File upload constraints
export const FILE_CONSTRAINTS = {
  PASSPORT_PHOTO: {
    MAX_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
    FOLDER: 'passport-photos'
  },
  SCHOOL_LOGO: {
    MAX_SIZE: 2 * 1024 * 1024, // 2MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/svg+xml'],
    FOLDER: 'school-assets'
  },
  SIGNATURE: {
    MAX_SIZE: 1 * 1024 * 1024, // 1MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png'],
    FOLDER: 'signatures'
  }
} as const

// =====================================================
// MESSAGING SYSTEM TYPES
// =====================================================

export type MessageUserType = 'admin' | 'teacher' | 'parent'
export type MessagePriority = 'low' | 'normal' | 'high' | 'urgent'
export type MessageCategory = 'academic' | 'behavioral' | 'administrative' | 'general' | 'attendance' | 'fees'

export interface MessageAttachment {
  name: string
  url: string
  type: string
  size: number
}

export interface Message {
  id: string
  
  // Content
  subject: string
  body: string
  
  // Sender
  sender_type: MessageUserType
  sender_id: string
  sender_name: string
  
  // Recipient
  recipient_type: MessageUserType
  recipient_id: string
  recipient_name: string | null
  
  // Context
  student_id: string | null
  student_name: string | null
  class_id: string | null
  class_name: string | null
  
  // Thread
  parent_message_id: string | null
  thread_id: string | null
  
  // Status
  is_read: boolean
  read_at: string | null
  
  // Metadata
  priority: MessagePriority
  category: MessageCategory
  attachments: MessageAttachment[]
  
  // Soft delete
  is_deleted_by_sender: boolean
  is_deleted_by_recipient: boolean
  
  // Timestamps
  created_at: string
  updated_at: string
}

export interface MessageThread {
  thread_id: string
  messages: Message[]
  participants: {
    sender: {
      type: MessageUserType
      id: string
      name: string
    }
    recipient: {
      type: MessageUserType
      id: string
      name: string
    }
  }
  unread_count: number
  last_message: Message
}

export interface SendMessageRequest {
  subject: string
  body: string
  recipient_type: MessageUserType
  recipient_id: string
  recipient_name?: string
  student_id?: string
  student_name?: string
  class_id?: string
  class_name?: string
  parent_message_id?: string
  priority?: MessagePriority
  category?: MessageCategory
  attachments?: MessageAttachment[]
}

export interface MessageFilters {
  isRead?: boolean
  priority?: MessagePriority
  category?: MessageCategory
  search?: string
  startDate?: string
  endDate?: string
}

export interface MessageRecipient {
  type: MessageUserType
  id: string
  name: string
  email?: string
  students?: Array<{
    id: string
    name: string
  }>
  class?: {
    id: string
    name: string
  }
}
