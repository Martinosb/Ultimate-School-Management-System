import { supabase } from '@/lib/supabase'
import { 
  ClassLevel, 
  AcademicTerm, 
  SchoolSettings, 
  StudentReport,
  Student,
  ApiResponse 
} from '@/types'
import { ERROR_MESSAGES } from '@/constants'
import { securityService } from './security'

class DatabaseService {
  // Class Level operations
  async getClasses(): Promise<ApiResponse<ClassLevel[]>> {
    try {
      const { data, error } = await supabase
        .from('class_levels')
        .select('*')
        .order('class_name')

      if (error) throw error

      return {
        data: data || [],
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.FETCH_ERROR,
        success: false
      }
    }
  }

  async getClassById(id: string): Promise<ApiResponse<ClassLevel>> {
    try {
      const { data, error } = await supabase
        .from('class_levels')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.NOT_FOUND,
        success: false
      }
    }
  }

  async createClass(classData: Partial<ClassLevel>): Promise<ApiResponse<ClassLevel>> {
    try {
      // Hash the password before storing (class passwords need min 4 chars)
      if (classData.class_password) {
        const hashResult = await securityService.hashPassword(classData.class_password, 4)
        
        if (!hashResult.success) {
          return {
            data: null,
            error: hashResult.error || 'Failed to secure password',
            success: false
          }
        }
        
        classData.class_password = hashResult.data!
      }

      const { data, error } = await supabase
        .from('class_levels')
        .insert(classData)
        .select()
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.SAVE_ERROR,
        success: false
      }
    }
  }

  async updateClass(id: string, classData: Partial<ClassLevel>): Promise<ApiResponse<ClassLevel>> {
    try {
      // Hash the password if it's being updated (class passwords need min 4 chars)
      // Only update password if it's provided and not empty
      if (classData.class_password && classData.class_password.trim() !== '') {
        const hashResult = await securityService.hashPassword(classData.class_password, 4)
        
        if (!hashResult.success) {
          return {
            data: null,
            error: hashResult.error || 'Failed to secure password',
            success: false
          }
        }
        
        classData.class_password = hashResult.data!
      } else {
        // Remove password from update if it's empty (don't update it)
        delete classData.class_password
      }

      const { data, error } = await supabase
        .from('class_levels')
        .update(classData)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.SAVE_ERROR,
        success: false
      }
    }
  }

  async deleteClass(id: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('class_levels')
        .delete()
        .eq('id', id)

      if (error) throw error

      return {
        data: true,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.DELETE_ERROR,
        success: false
      }
    }
  }

  // Academic Term operations
  async getAcademicTerms(): Promise<ApiResponse<AcademicTerm[]>> {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: true })

      if (error) throw error

      return {
        data: data || [],
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.FETCH_ERROR,
        success: false
      }
    }
  }

  async getActiveAcademicTerm(): Promise<ApiResponse<AcademicTerm>> {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .eq('is_active', true)
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.NOT_FOUND,
        success: false
      }
    }
  }

  async createAcademicTerm(termData: Partial<AcademicTerm>): Promise<ApiResponse<AcademicTerm>> {
    try {
      // Check for existing term with same academic year and term number
      const { data: existingTerm } = await supabase
        .from('academic_terms')
        .select('id')
        .eq('academic_year', termData.academic_year)
        .eq('term_number', termData.term_number)
        .single()

      if (existingTerm) {
        return {
          data: null,
          error: `Term ${termData.term_number} for academic year ${termData.academic_year} already exists`,
          success: false
        }
      }

      const { data, error } = await supabase
        .from('academic_terms')
        .insert(termData)
        .select()
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.SAVE_ERROR,
        success: false
      }
    }
  }

  // School Settings operations
  async getSchoolSettings(): Promise<ApiResponse<SchoolSettings>> {
    try {
      const { data, error } = await supabase
        .from('school_settings')
        .select('*')
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.FETCH_ERROR,
        success: false
      }
    }
  }

  async updateSchoolSettings(settings: Partial<SchoolSettings>): Promise<ApiResponse<SchoolSettings>> {
    try {
      const { data, error } = await supabase
        .from('school_settings')
        .update(settings)
        .select()
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.SAVE_ERROR,
        success: false
      }
    }
  }

  // Student Report operations
  async getStudentReports(classId?: string): Promise<ApiResponse<StudentReport[]>> {
    try {
      let query = supabase
        .from('student_report')
        .select('*')
        .order('student_name')

      if (classId) {
        query = query.eq('class_level_id', classId)
      }

      const { data, error } = await query

      if (error) throw error

      return {
        data: data || [],
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.FETCH_ERROR,
        success: false
      }
    }
  }

  async getStudentReportById(id: string): Promise<ApiResponse<StudentReport>> {
    try {
      const { data, error } = await supabase
        .from('student_report')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.NOT_FOUND,
        success: false
      }
    }
  }

  async createStudentReport(studentData: Partial<StudentReport>): Promise<ApiResponse<StudentReport>> {
    try {
      const { data, error } = await supabase
        .from('student_report')
        .insert(studentData)
        .select()
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.SAVE_ERROR,
        success: false
      }
    }
  }

  async updateStudentReport(id: string, studentData: Partial<StudentReport>): Promise<ApiResponse<StudentReport>> {
    try {
      const { data, error } = await supabase
        .from('student_report')
        .update(studentData)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error

      return {
        data: data,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.SAVE_ERROR,
        success: false
      }
    }
  }

  async deleteStudentReport(id: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('student_report')
        .delete()
        .eq('id', id)

      if (error) throw error

      return {
        data: true,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.DELETE_ERROR,
        success: false
      }
    }
  }

  // Get reports by parent email
  async getStudentReportsByParentEmail(email: string): Promise<ApiResponse<StudentReport[]>> {
    try {
      const { data, error } = await supabase
        .from('student_report')
        .select('*')
        .or(`parent_email_1.eq.${email},parent_email_2.eq.${email}`)
        .order('student_name')

      if (error) throw error

      return {
        data: data || [],
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.FETCH_ERROR,
        success: false
      }
    }
  }

  // Bulk operations
  async bulkDeleteStudentReports(ids: string[]): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('student_report')
        .delete()
        .in('id', ids)

      if (error) throw error

      return {
        data: true,
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.DELETE_ERROR,
        success: false
      }
    }
  }

  // Search operations
  async searchStudents(query: string, classId?: string): Promise<ApiResponse<StudentReport[]>> {
    try {
      let dbQuery = supabase
        .from('student_report')
        .select('*')
        .ilike('student_name', `%${query}%`)

      if (classId) {
        dbQuery = dbQuery.eq('class_level_id', classId)
      }

      const { data, error } = await dbQuery.order('student_name')

      if (error) throw error

      return {
        data: data || [],
        error: null,
        success: true
      }
    } catch (error) {
      return {
        data: null,
        error: ERROR_MESSAGES.DATABASE.FETCH_ERROR,
        success: false
      }
    }
  }
}

// Export singleton instance
export const dbService = new DatabaseService()
