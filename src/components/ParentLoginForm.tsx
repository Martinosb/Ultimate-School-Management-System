'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Mail, ArrowRight, Shield } from 'lucide-react'
import { getStoredParentEmail, storeParentEmail } from '@/utils/credentialManager'
import InstallAppButton from '@/components/pwa/InstallAppButton'

interface ParentLoginFormProps {
  onSubmit?: (email: string) => void
  className?: string
  showSecurityBadge?: boolean
  initialEmail?: string
  onEmailChange?: (email: string) => void
}

export default function ParentLoginForm({ 
  onSubmit, 
  className = "",
  showSecurityBadge = true,
  initialEmail,
  onEmailChange
}: ParentLoginFormProps) {
  // Auto-fill email from stored credentials or initial prop
  const [email, setEmail] = useState(() => {
    // Check for stored email first
    const storedEmail = getStoredParentEmail()
    return storedEmail || initialEmail || ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  // Update parent email when email changes
  useEffect(() => {
    if (onEmailChange) {
      onEmailChange(email)
    }
  }, [email, onEmailChange])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!email.trim()) {
      setError('Please enter your email address')
      setLoading(false)
      return
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address')
      setLoading(false)
      return
    }

    try {
      // Check if email exists in student_report table as parent email
      const { data, error } = await supabase
        .from('student_report')
        .select('id, student_name, parent_email_1, parent_email_2')
        .or(`parent_email_1.eq.${email.trim()},parent_email_2.eq.${email.trim()}`)

      if (error) {
        console.error('Database error:', error)
        throw new Error('Unable to verify email. Please try again.')
      }

      if (!data || data.length === 0) {
        setError('No children found for this email address. Please check your email or contact the school.')
        setLoading(false)
        return
      }

      // Store parent authentication in session
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('parentAuthenticated', 'true')
        sessionStorage.setItem('parentEmail', email.trim())
        sessionStorage.setItem('parentChildren', JSON.stringify(data))
      }

      // Custom callback or default navigation
      if (onSubmit) {
        onSubmit(email.trim())
      } else {
        router.push('/parent/dashboard')
      }

    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Authentication failed. Please try again.'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`w-full max-w-md mx-auto ${className}`}
    >
      <div className="bg-white/30 backdrop-blur-lg rounded-3xl p-8 border border-white/40 shadow-2xl">
        {/* Security Badge */}
        {showSecurityBadge && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="flex items-center justify-center mb-6"
          >
            <div className="bg-green-100 px-4 py-2 rounded-full flex items-center space-x-2">
              <Shield className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">Secure Parent Access</span>
            </div>
          </motion.div>
        )}

        {/* Icon */}
        <div className="flex justify-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
            className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-600 rounded-full flex items-center justify-center shadow-lg"
          >
            <Mail className="w-10 h-10 text-white" />
          </motion.div>
        </div>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-center mb-8"
        >
          <h2 className="text-3xl font-bold text-gray-800 mb-2">
            Access Your Child's Reports
          </h2>
          <p className="text-gray-600">
            Enter your email address to view academic reports
          </p>
        </motion.div>

        {/* Login Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          onSubmit={handleLogin}
          className="space-y-6"
        >
          <div>
            <label htmlFor="parent-email" className="block text-sm font-medium text-gray-700 mb-2">
              Parent Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="email"
                id="parent-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-white/90 backdrop-blur-sm text-black placeholder-gray-600 font-medium"
                placeholder="parent@example.com"
                required
                disabled={loading}
              />
            </div>
            <p className="text-sm text-gray-500 mt-2">
              Use the email address you provided to the school
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm"
            >
              {error}
            </motion.div>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.02 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-4 px-6 rounded-xl font-semibold hover:from-orange-600 hover:to-red-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-lg"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Access Reports</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </motion.button>
        </motion.form>

        {/* Install App Button */}
        <InstallAppButton 
          userType="parent"
          parentEmail={email}
          onEmailConsent={(consent, emailValue) => {
            if (consent && emailValue) {
              storeParentEmail(emailValue, true)
            }
          }}
        />

        {/* Help Text */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8 text-center"
        >
          <p className="text-sm text-gray-500">
            Having trouble accessing your reports?{' '}
            <span className="text-orange-600 font-medium">Contact the school office</span> for assistance.
          </p>
        </motion.div>
      </div>
    </motion.div>
  )
}
