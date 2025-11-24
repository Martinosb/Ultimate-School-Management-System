'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { Plus, Settings, Users, FileText, LogOut, Trophy, MessageSquare } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'
import UnreadMessageBadge from '@/components/messaging/UnreadMessageBadge'

interface ClassLevel {
  id: string
  class_name: string
  class_password: string
  fees: number
  created_at: string
}

interface SchoolSettings {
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
}

export default function AdminDashboard() {
  const [classes, setClasses] = useState<ClassLevel[]>([])
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    // Check authentication
    const isAuthenticated = sessionStorage.getItem('adminAuthenticated')
    if (!isAuthenticated) {
      router.push('/admin/login')
      return
    }

    fetchData()
  }, [router])

  const fetchData = async () => {
    try {
      const [classesResponse, settingsResponse] = await Promise.all([
        supabase.from('class_levels').select('*').order('class_name'),
        supabase.from('school_settings').select('*').single()
      ])

      if (classesResponse.data) {
        setClasses(classesResponse.data)
      }

      if (settingsResponse.data) {
        setSchoolSettings(settingsResponse.data)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem('adminAuthenticated')
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Admin Dashboard</h1>
                <p className="text-gray-600 dark:text-gray-300">Manage your school system</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <ThemeToggle />
              <Link href="/admin/messages">
                <button
                  className="relative flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Messages</span>
                  <UnreadMessageBadge 
                    userType="admin" 
                    userId="admin" 
                    userName="School Administrator"
                  />
                </button>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Class Management */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Class Management</h2>
                <p className="text-gray-600 dark:text-gray-300">{classes.length} classes</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <Link href="/admin/classes">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-4 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                >
                  Manage Classes
                </motion.button>
              </Link>
              
              <Link href="/admin/classes/create">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 py-3 px-4 rounded-xl font-medium hover:bg-white/70 dark:hover:bg-gray-600/50 transition-all duration-200 border border-white/30 dark:border-gray-600/30"
                >
                  <Plus className="w-4 h-4 inline mr-2" />
                  Add New Class
                </motion.button>
              </Link>
            </div>
          </motion.div>

          {/* School Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center">
                <Settings className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">School Settings</h2>
                <p className="text-gray-600 dark:text-gray-300">Configure school info</p>
              </div>
            </div>
            
            <Link href="/admin/settings">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-green-500 to-teal-600 text-white py-3 px-4 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
              >
                Manage Settings
              </motion.button>
            </Link>
          </motion.div>

          {/* Teacher's Golden Leaderboard */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Teacher's Leaderboard</h2>
                <p className="text-gray-600 dark:text-gray-300">Manage teacher rankings</p>
              </div>
            </div>
            
            <Link href="/admin/teacher-leaderboard">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white py-3 px-4 rounded-xl font-medium hover:from-yellow-500 hover:to-orange-600 transition-all duration-200"
              >
                Manage Leaderboard
              </motion.button>
            </Link>
          </motion.div>

          {/* Reports */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Reports</h2>
                <p className="text-gray-600 dark:text-gray-300">View all reports</p>
              </div>
            </div>
            
            <Link href="/admin/reports">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 px-4 rounded-xl font-medium hover:from-orange-600 hover:to-red-700 transition-all duration-200"
              >
                View Reports
              </motion.button>
            </Link>
          </motion.div>
        </div>

        {/* Quick Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-8 bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">Quick Overview</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">{classes.length}</div>
              <div className="text-gray-600 dark:text-gray-300">Total Classes</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {schoolSettings ? '✓' : '✗'}
              </div>
              <div className="text-gray-600 dark:text-gray-300">School Settings</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">0</div>
              <div className="text-gray-600 dark:text-gray-300">Total Students</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
} 