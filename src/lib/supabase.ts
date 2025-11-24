import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://eeagyztcmxvwaysdehww.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

if (!supabaseAnonKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types for better TypeScript support
export interface ClassLevel {
  id: string
  class_name: string
  class_password: string
  fees: number
  created_at: string
  updated_at: string
  calculation_parameters: {
    total_percentage: number
    exam_score_percentage: number
    class_score_percentage: number
  }
}

export interface StudentReport {
  id: string
  student_name: string
  class_level_id?: string
  class_score: number
  total_attendance: number
  present: number
  absent: number
  interest?: string
  promoted_to_class_id?: string
  subjects_data: Record<string, unknown>
  calculated_grades: Record<string, unknown>
  position_in_class?: number
  report_pdf_url?: string
  passport_photo_url?: string
  created_at?: string
  updated_at?: string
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
