'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Calendar,
  FileText,
  ChevronRight,
  Filter,
  CreditCard,
  PenTool,
  MessageSquare
} from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'
import UnreadMessageBadge from '@/components/messaging/UnreadMessageBadge'

interface AcademicTerm {
  id: string
  academic_year: string // Format: "2025/2026"
  term_number: number
  term_name: string
  start_date: string
  end_date: string
  is_active: boolean
}

export default function ParentDashboard() {
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [parentEmail, setParentEmail] = useState('')
  const router = useRouter()

  // Helper functions
  const getTermDisplayName = (term: AcademicTerm) => {
    return `${term.academic_year} - ${term.term_name}`
  }

  // API calls
  const fetchAcademicTerms = async () => {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: true })

      if (error) throw error
      setAcademicTerms(data || [])
      
      const activeTerm = data?.find(term => term.is_active)
      if (activeTerm) {
        setSelectedTerm(activeTerm)
      } else if (data && data.length > 0) {
        setSelectedTerm(data[0])
      }
    } catch (error) {
      console.error('Error fetching academic terms:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem('parentAuthenticated')
    sessionStorage.removeItem('parentEmail')
    sessionStorage.removeItem('parentChildren')
    router.push('/')
  }

  // Effects
  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('parentAuthenticated')
    const email = sessionStorage.getItem('parentEmail')

    if (!isAuthenticated || !email) {
      router.push('/parent/login')
      return
    }

    setParentEmail(email)
    fetchAcademicTerms()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 dark:border-orange-400 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300 dark:text-gray-300">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center">
              <Link href="/">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 dark:text-gray-300 hover:text-gray-800 dark:text-gray-100 dark:hover:text-gray-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Home</span>
                </motion.button>
              </Link>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 dark:text-gray-100 ml-6">Parent Dashboard</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <ThemeToggle />
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-gray-600 dark:text-gray-300 dark:text-gray-400 dark:text-gray-500" />
                <select
                  value={selectedTerm?.id || ''}
                  onChange={(e) => {
                    const term = academicTerms.find(t => t.id === e.target.value)
                    setSelectedTerm(term || null)
                  }}
                  className="px-3 py-2 bg-white/20 dark:bg-gray-700/50 backdrop-blur-sm border border-white/30 dark:border-gray-600/30 rounded-xl text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="">All Terms</option>
                  {academicTerms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {getTermDisplayName(term)}
                      {term.is_active && ' (Current)'}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-300">Welcome, {parentEmail}</span>
                <Link href="/parent/messages">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="relative bg-gradient-to-r from-purple-500 to-pink-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:from-purple-600 hover:to-pink-700 transition-all duration-200 flex items-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Messages
                    {parentEmail && (
                      <UnreadMessageBadge 
                        userType="parent" 
                        userId={parentEmail} 
                        userName="Parent"
                      />
                    )}
                  </motion.button>
                </Link>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLogout}
                  className="bg-gradient-to-r from-orange-500 to-red-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:from-orange-600 hover:to-red-700 transition-all duration-200"
                >
                  Logout
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-600 dark:text-red-400 text-sm mb-6"
          >
            {error}
          </motion.div>
        )}

        {/* Term Information Banner */}
        {selectedTerm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-blue-500/10 dark:from-blue-900/20 to-purple-500/10 dark:to-purple-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 mb-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">
                  {getTermDisplayName(selectedTerm)}
                  {selectedTerm.is_active && (
                    <span className="ml-2 text-sm bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400 px-2 py-1 rounded-full">Current Term</span>
                  )}
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  {new Date(selectedTerm.start_date).toLocaleDateString()} - {new Date(selectedTerm.end_date).toLocaleDateString()}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Quick Action Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            whileHover={{ scale: 1.02 }}
            className="group cursor-pointer"
          >
            <Link href="/parent/view-reports">
              <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl hover:shadow-2xl transition-all duration-300 group-hover:bg-white/30">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:text-gray-300 transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">View Reports</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Access and download your children&apos;s academic reports</p>
              </div>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ scale: 1.02 }}
            className="group cursor-pointer"
          >
            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl hover:shadow-2xl transition-all duration-300 group-hover:bg-white/30">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <CreditCard className="w-6 h-6 text-white" />
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:text-gray-300 transition-colors" />
              </div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">Pay Fees</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">Make payments for school fees and other charges</p>
              <div className="mt-3 text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 px-2 py-1 rounded-full inline-block">
                Coming Soon
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ scale: 1.02 }}
            className="group cursor-pointer"
          >
            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl hover:shadow-2xl transition-all duration-300 group-hover:bg-white/30">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <PenTool className="w-6 h-6 text-white" />
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:text-gray-300 transition-colors" />
              </div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">Students Assignment</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">View and track your children&apos;s assignments and homework</p>
              <div className="mt-3 text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 px-2 py-1 rounded-full inline-block">
                Coming Soon
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            whileHover={{ scale: 1.02 }}
            className="group cursor-pointer"
          >
            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl hover:shadow-2xl transition-all duration-300 group-hover:bg-white/30">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <MessageSquare className="w-6 h-6 text-white" />
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:text-gray-300 transition-colors" />
              </div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">Make Suggestion</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">Share feedback and suggestions with the school</p>
              <div className="mt-3 text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 px-2 py-1 rounded-full inline-block">
                Coming Soon
              </div>
            </div>
          </motion.div>
        </div>

        {/* Welcome Message */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-xl text-center"
        >
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Welcome to Your Parent Dashboard</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Stay connected with your child&apos;s academic journey. Access reports, make payments, track assignments, and communicate with the school - all in one place.
          </p>
          <div className="flex justify-center space-x-4">
            <Link href="/parent/view-reports">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
              >
                View Reports
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
