// Application-wide constants
export const APP_CONFIG = {
  NAME: 'Automated Report Generation System',
  VERSION: '1.0.0',
  DESCRIPTION: 'Professional school report generation and management system'
} as const

export const AUTHENTICATION = {
  SESSION_KEYS: {
    ADMIN: 'adminAuthenticated',
    TEACHER: 'teacherAuthenticated',
    TEACHER_CLASS_ID: 'teacherClassId',
    TEACHER_CLASS_NAME: 'teacherClassName',
    PARENT: 'parentAuthenticated',
    PARENT_EMAIL: 'parentEmail',
    PARENT_CHILDREN: 'parentChildren'
  },
  // SECURITY: Admin password moved to environment variables for security
  // Use ADMIN_PASSWORD_HASH in .env.local
} as const

export const ROUTES = {
  HOME: '/',
  ADMIN: {
    LOGIN: '/admin/login',
    DASHBOARD: '/admin/dashboard',
    CLASSES: '/admin/classes',
    CREATE_CLASS: '/admin/classes/create',
    SETTINGS: '/admin/settings',
    REPORTS: '/admin/reports',
    MESSAGES: '/admin/messages'
  },
  TEACHER: {
    LOGIN: '/teacher/login',
    DASHBOARD: '/teacher/dashboard',
    ADD_STUDENT: '/teacher/students/add',
    EDIT_STUDENT: '/teacher/students/[id]/edit',
    REPORTS: '/teacher/reports',
    GENERATE_REPORTS: '/teacher/reports/generate',
    MANAGE_REPORTS: '/teacher/reports/manage',
    VIEW_REPORTS: '/teacher/reports/view',
    EMAIL: '/teacher/email',
    SETTINGS: '/teacher/settings',
    MESSAGES: '/teacher/messages'
  },
  PARENT: {
    LOGIN: '/parent/login',
    DASHBOARD: '/parent/dashboard',
    VIEW_REPORTS: '/parent/view-reports',
    REPORT_DETAIL: '/parent/reports/[id]',
    MESSAGES: '/parent/messages'
  },
  API: {
    GENERATE_PDF: '/api/generate-pdf',
    SEND_EMAIL: '/api/send-parent-email'
  }
} as const

export const GRADE_BOUNDARIES = {
  A: { min: 80, max: 100 },
  B: { min: 70, max: 79 },
  C: { min: 60, max: 69 },
  D: { min: 50, max: 59 },
  E: { min: 40, max: 49 },
  F: { min: 0, max: 39 }
} as const

export const SCORE_LIMITS = {
  CLASS_SCORE: { min: 0, max: 50 },
  EXAM_SCORE: { min: 0, max: 100 },
  ATTENDANCE: { min: 0, max: 365 }
} as const

export const DEFAULT_CALCULATION_PARAMS = {
  class_score_percentage: 50,
  exam_score_percentage: 50,
  total_percentage: 100
} as const

export const TERM_NAMES = {
  1: 'First Term',
  2: 'Second Term', 
  3: 'Third Term'
} as const

export const COLORS = {
  GRADIENTS: {
    PRIMARY: 'from-blue-50 via-indigo-50 to-purple-50',
    ADMIN: 'from-blue-500 to-purple-600',
    TEACHER: 'from-green-500 to-teal-600',
    PARENT: 'from-orange-500 to-red-600',
    SUCCESS: 'from-green-500 to-emerald-600',
    WARNING: 'from-yellow-500 to-orange-600',
    ERROR: 'from-red-500 to-pink-600'
  },
  GLASS: {
    CARD: 'bg-white/20 backdrop-blur-lg border border-white/30',
    HEADER: 'bg-white/20 backdrop-blur-lg border-b border-white/30'
  }
} as const

export const ANIMATIONS = {
  PAGE_TRANSITION: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  },
  CARD_HOVER: {
    whileHover: { scale: 1.02 },
    whileTap: { scale: 0.98 }
  },
  BUTTON_HOVER: {
    whileHover: { scale: 1.05 },
    whileTap: { scale: 0.95 }
  }
} as const

export const STORAGE_BUCKETS = {
  STUDENT_DOCUMENTS: 'student-documents',
  SCHOOL_ASSETS: 'school-assets'
} as const

export const ERROR_MESSAGES = {
  AUTHENTICATION: {
    INVALID_CREDENTIALS: 'Invalid credentials. Please try again.',
    SESSION_EXPIRED: 'Your session has expired. Please log in again.',
    UNAUTHORIZED: 'You are not authorized to access this resource.',
    MISSING_PERMISSIONS: 'You do not have permission to perform this action.'
  },
  VALIDATION: {
    REQUIRED_FIELD: 'This field is required.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    INVALID_PASSWORD: 'Password must be at least 8 characters long.',
    INVALID_SCORE: 'Score must be between 0 and 100.',
    INVALID_FILE_TYPE: 'Please select a valid file type.',
    FILE_TOO_LARGE: 'File size exceeds the maximum limit.'
  },
  DATABASE: {
    FETCH_ERROR: 'Failed to retrieve data. Please try again.',
    SAVE_ERROR: 'Failed to save data. Please try again.',
    DELETE_ERROR: 'Failed to delete item. Please try again.',
    DUPLICATE_ENTRY: 'This item already exists.',
    NOT_FOUND: 'The requested item was not found.'
  },
  NETWORK: {
    CONNECTION_ERROR: 'Network connection error. Please check your internet connection.',
    TIMEOUT: 'Request timed out. Please try again.',
    SERVER_ERROR: 'Server error. Please try again later.'
  }
} as const

export const SUCCESS_MESSAGES = {
  SAVE: 'Data saved successfully!',
  UPDATE: 'Data updated successfully!',
  DELETE: 'Item deleted successfully!',
  UPLOAD: 'File uploaded successfully!',
  EMAIL_SENT: 'Email sent successfully!',
  LOGIN: 'Login successful!',
  LOGOUT: 'Logged out successfully!'
} as const

export const LOADING_MESSAGES = {
  SAVING: 'Saving...',
  LOADING: 'Loading...',
  UPLOADING: 'Uploading...',
  SENDING: 'Sending...',
  CALCULATING: 'Calculating...',
  GENERATING: 'Generating...',
  PROCESSING: 'Processing...'
} as const

export const PAGE_TITLES = {
  HOME: 'Welcome to Report Generator',
  ADMIN_DASHBOARD: 'Admin Dashboard',
  TEACHER_DASHBOARD: 'Teacher Dashboard', 
  PARENT_DASHBOARD: 'Parent Dashboard',
  PARENT_ACCESS: 'Parent Portal Access',
  ADD_STUDENT: 'Add New Student',
  EDIT_STUDENT: 'Edit Student',
  SETTINGS: 'School Settings',
  REPORTS: 'Student Reports',
  LOGIN: 'Login'
} as const

export const PARENT_ACCESS = {
  ROUTES: {
    LANDING: '/parent/access',
    LOGIN: '/parent/login',
    DASHBOARD: '/parent/dashboard'
  },
  MESSAGES: {
    WELCOME: 'Welcome Parents!',
    DESCRIPTION: 'Access your child\'s academic reports securely and conveniently.',
    EMAIL_PLACEHOLDER: 'parent@example.com',
    EMAIL_HELP: 'Use the email address you provided to the school',
    LOADING: 'Verifying...',
    SUCCESS: 'Access granted! Redirecting...',
    ERROR_INVALID_EMAIL: 'Please enter a valid email address',
    ERROR_NO_CHILDREN: 'No children found for this email address. Please check your email or contact the school.',
    ERROR_NETWORK: 'Unable to verify email. Please try again.',
    HELP_CONTACT: 'Contact the school office for assistance'
  },
  FEATURES: {
    ACADEMIC_REPORTS: 'View detailed academic performance reports',
    DOWNLOAD_PDFS: 'Download and save reports as PDF files',
    TRACK_PROGRESS: 'Monitor academic progress over time',
    SECURE_ACCESS: 'Enterprise-level security protection',
    MOBILE_FRIENDLY: 'Access from any device, anywhere',
    ALWAYS_AVAILABLE: '24/7 access to your child\'s reports'
  }
} as const

export const EMAIL_TEMPLATES = {
  PARENT_REPORT: {
    SUBJECT: (studentName: string, termName: string) => 
      `${studentName}'s Academic Report - ${termName}`,
    GREETING: () => `Dear Parent/Guardian,`,
    CLOSING: `Best regards,\nSchool Administration`
  },
  PARENT_NOTIFICATION: {
    SUBJECT: '📚 Academic Reports Available - Herva-Naths School',
    BUTTON_TEXT: '🔗 Access Reports Now',
    HELP_TITLE: '💡 Need Help?',
    STEPS_TITLE: '📱 How to Access Your Child\'s Reports:'
  }
} as const
