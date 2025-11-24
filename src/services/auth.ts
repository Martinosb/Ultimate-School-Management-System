import { supabase } from '@/lib/supabase'
import { 
  AuthSession, 
  UserType, 
  ParentChild,
  ApiResponse 
} from '@/types'
import { 
  AUTHENTICATION, 
  ROUTES, 
  ERROR_MESSAGES 
} from '@/constants'
import { securityService } from './security'

class AuthService {
  // Session management
  private getSessionData(): AuthSession {
    if (typeof window === 'undefined') {
      return { isAuthenticated: false, userType: 'admin' as UserType }
    }

    const adminAuth = sessionStorage.getItem(AUTHENTICATION.SESSION_KEYS.ADMIN)
    const teacherAuth = sessionStorage.getItem(AUTHENTICATION.SESSION_KEYS.TEACHER)
    const parentAuth = sessionStorage.getItem(AUTHENTICATION.SESSION_KEYS.PARENT)

    if (adminAuth) {
      return {
        isAuthenticated: true,
        userType: UserType.ADMIN
      }
    }

    if (teacherAuth) {
      const classId = sessionStorage.getItem(AUTHENTICATION.SESSION_KEYS.TEACHER_CLASS_ID)
      const className = sessionStorage.getItem(AUTHENTICATION.SESSION_KEYS.TEACHER_CLASS_NAME)
      
      return {
        isAuthenticated: true,
        userType: UserType.TEACHER,
        classId: classId || undefined,
        className: className || undefined
      }
    }

    if (parentAuth) {
      const email = sessionStorage.getItem(AUTHENTICATION.SESSION_KEYS.PARENT_EMAIL)
      const childrenData = sessionStorage.getItem(AUTHENTICATION.SESSION_KEYS.PARENT_CHILDREN)
      const children = childrenData ? JSON.parse(childrenData) : []

      return {
        isAuthenticated: true,
        userType: UserType.PARENT,
        email: email || undefined,
        children
      }
    }

    return { isAuthenticated: false, userType: 'admin' as UserType }
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.getSessionData().isAuthenticated
  }

  // Get current user type
  getUserType(): UserType | null {
    const session = this.getSessionData()
    return session.isAuthenticated ? session.userType as UserType : null
  }

  // Get current session
  getSession(): AuthSession {
    return this.getSessionData()
  }

  // Admin authentication
  async loginAdmin(password: string): Promise<ApiResponse<boolean>> {
    try {
      // Get the stored password hash from the database
      const { data, error } = await supabase
        .from('admin_auth')
        .select('password_hash')
        .single()

      if (error || !data) {
        return {
          data: null,
          error: ERROR_MESSAGES.AUTHENTICATION.INVALID_CREDENTIALS,
          success: false
        }
      }

      // Verify the password using bcrypt
      const verificationResult = await securityService.verifyPassword(password, data.password_hash)
      
      if (!verificationResult.success || !verificationResult.data) {
        return {
          data: null,
          error: ERROR_MESSAGES.AUTHENTICATION.INVALID_CREDENTIALS,
          success: false
        }
      }

      sessionStorage.setItem(AUTHENTICATION.SESSION_KEYS.ADMIN, 'true')

      return {
        data: true,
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

  // Teacher authentication
  async loginTeacher(classId: string, password: string): Promise<ApiResponse<boolean>> {
    try {
      const { data, error } = await supabase
        .from('class_levels')
        .select('id, class_name, class_password')
        .eq('id', classId)
        .single()

      if (error || !data) {
        return {
          data: null,
          error: 'Class not found',
          success: false
        }
      }

      // Verify the password using bcrypt
      const verificationResult = await securityService.verifyPassword(password, data.class_password)
      
      if (!verificationResult.success || !verificationResult.data) {
        return {
          data: null,
          error: ERROR_MESSAGES.AUTHENTICATION.INVALID_CREDENTIALS,
          success: false
        }
      }

      sessionStorage.setItem(AUTHENTICATION.SESSION_KEYS.TEACHER, 'true')
      sessionStorage.setItem(AUTHENTICATION.SESSION_KEYS.TEACHER_CLASS_ID, classId)
      sessionStorage.setItem(AUTHENTICATION.SESSION_KEYS.TEACHER_CLASS_NAME, data.class_name)

      return {
        data: true,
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

  // Parent authentication
  async loginParent(email: string): Promise<ApiResponse<ParentChild[]>> {
    try {
      const { data, error } = await supabase
        .from('student_report')
        .select('id, student_name, parent_email_1, parent_email_2')
        .or(`parent_email_1.eq.${email},parent_email_2.eq.${email}`)

      if (error) {
        return {
          data: null,
          error: ERROR_MESSAGES.DATABASE.FETCH_ERROR,
          success: false
        }
      }

      if (!data || data.length === 0) {
        return {
          data: null,
          error: 'No children found for this email address. Please check your email or contact the school.',
          success: false
        }
      }

      const children: ParentChild[] = data.map(child => ({
        id: child.id,
        student_name: child.student_name,
        parent_email_1: child.parent_email_1,
        parent_email_2: child.parent_email_2
      }))

      sessionStorage.setItem(AUTHENTICATION.SESSION_KEYS.PARENT, 'true')
      sessionStorage.setItem(AUTHENTICATION.SESSION_KEYS.PARENT_EMAIL, email)
      sessionStorage.setItem(AUTHENTICATION.SESSION_KEYS.PARENT_CHILDREN, JSON.stringify(children))

      return {
        data: children,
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

  // Logout
  logout(): void {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(AUTHENTICATION.SESSION_KEYS.ADMIN)
      sessionStorage.removeItem(AUTHENTICATION.SESSION_KEYS.TEACHER)
      sessionStorage.removeItem(AUTHENTICATION.SESSION_KEYS.TEACHER_CLASS_ID)
      sessionStorage.removeItem(AUTHENTICATION.SESSION_KEYS.TEACHER_CLASS_NAME)
      sessionStorage.removeItem(AUTHENTICATION.SESSION_KEYS.PARENT)
      sessionStorage.removeItem(AUTHENTICATION.SESSION_KEYS.PARENT_EMAIL)
      sessionStorage.removeItem(AUTHENTICATION.SESSION_KEYS.PARENT_CHILDREN)
    }
  }

  // Route protection
  requireAuth(userType?: UserType): boolean {
    const session = this.getSessionData()
    
    if (!session.isAuthenticated) {
      return false
    }

    if (userType && session.userType !== userType) {
      return false
    }

    return true
  }

  // Get redirect URL based on user type
  getRedirectUrl(userType: UserType): string {
    switch (userType) {
      case UserType.ADMIN:
        return ROUTES.ADMIN.DASHBOARD
      case UserType.TEACHER:
        return ROUTES.TEACHER.DASHBOARD
      case UserType.PARENT:
        return ROUTES.PARENT.DASHBOARD
      default:
        return ROUTES.HOME
    }
  }

  // Get login URL based on user type
  getLoginUrl(userType: UserType): string {
    switch (userType) {
      case UserType.ADMIN:
        return ROUTES.ADMIN.LOGIN
      case UserType.TEACHER:
        return ROUTES.TEACHER.LOGIN
      case UserType.PARENT:
        return ROUTES.PARENT.LOGIN
      default:
        return ROUTES.HOME
    }
  }
}

// Export singleton instance
export const authService = new AuthService()

// Helper hooks for Next.js components
export const useAuth = () => {
  return {
    isAuthenticated: authService.isAuthenticated(),
    userType: authService.getUserType(),
    session: authService.getSession(),
    logout: authService.logout.bind(authService),
    requireAuth: authService.requireAuth.bind(authService)
  }
}
