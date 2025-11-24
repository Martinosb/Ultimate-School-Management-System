// Environment configuration for Vercel deployment
const config = {
  // App Configuration
  app: {
    name: process.env.NEXT_PUBLIC_APP_NAME || 'Automated Report Generation System',
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    environment: process.env.NODE_ENV || 'development'
  },

  // Supabase Configuration
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY
  },

  // Email Configuration
  email: {
    service: process.env.EMAIL_SERVICE || 'gmail',
    user: process.env.EMAIL_USER!,
    password: process.env.EMAIL_PASSWORD!,
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    replyTo: process.env.EMAIL_REPLY_TO || process.env.EMAIL_USER
  },

  // File Upload Configuration
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880'), // 5MB default
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedDocumentTypes: ['application/pdf']
  },

  // Security Configuration
  security: {
    jwtSecret: process.env.JWT_SECRET || 'your-jwt-secret-key',
    sessionTimeout: parseInt(process.env.SESSION_TIMEOUT || '86400000') // 24 hours
    // Note: Admin password is stored securely in the database (admin_auth table)
  },

  // Database Configuration
  database: {
    connectionTimeout: parseInt(process.env.DB_TIMEOUT || '10000'),
    retryAttempts: parseInt(process.env.DB_RETRY_ATTEMPTS || '3')
  },

  // Development flags
  dev: {
    enableDebugLogs: process.env.ENABLE_DEBUG_LOGS === 'true',
    mockEmailSending: process.env.MOCK_EMAIL_SENDING === 'true',
    skipAuthentication: process.env.SKIP_AUTH === 'true' && process.env.NODE_ENV === 'development'
  }
}

// Validation function to ensure required environment variables are set
export function validateEnvironmentConfig(): { isValid: boolean; missingVars: string[] } {
  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'EMAIL_USER',
    'EMAIL_PASSWORD'
  ]

  const missingVars = requiredVars.filter(varName => !process.env[varName])

  return {
    isValid: missingVars.length === 0,
    missingVars
  }
}

// Helper function to check if we're in production
export const isProduction = (): boolean => {
  return config.app.environment === 'production'
}

// Helper function to check if we're in development
export const isDevelopment = (): boolean => {
  return config.app.environment === 'development'
}

// Helper function to get base URL
export const getBaseUrl = (): string => {
  if (config.app.environment === 'production') {
    return config.app.url
  }
  return 'http://localhost:3000'
}

// Helper function to get API base URL
export const getApiBaseUrl = (): string => {
  return `${getBaseUrl()}/api`
}

export default config
