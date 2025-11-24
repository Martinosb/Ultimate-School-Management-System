'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { 
  Trophy, 
  Crown, 
  Medal, 
  Star, 
  LogOut, 
  Calendar, 
  Users, 
  Plus, 
  Edit, 
  Settings, 
  FileText, 
  Download, 
  Mail,
  MessageSquare 
} from 'lucide-react'
import TeacherLeaderboardView from '@/components/TeacherLeaderboardView'
import ThemeToggle from '@/components/ThemeToggle'
import UnreadMessageBadge from '@/components/messaging/UnreadMessageBadge'

interface StudentReport {
  id: string
  student_name: string
  class_score: number
  total_attendance: number
  present: number
  absent: number
  interest: string | null
  promoted_to_class_id: string | null
  subjects_data: any
  calculated_grades: any
  position_in_class: number | null
  report_pdf_url: string | null
  created_at: string
  academic_year?: string // Format: "2025/2026"
  term_number?: number
  term_name?: string
}

interface AcademicTerm {
  id: string
  academic_year: string // Format: "2025/2026"
  term_number: number
  term_name: string
  start_date: string
  end_date: string
  is_active: boolean
}

export default function TeacherDashboard() {
  const [students, setStudents] = useState<StudentReport[]>([])
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [loading, setLoading] = useState(true)
  const [className, setClassName] = useState('')
  const [classId, setClassId] = useState('')
  const [teacherEmail, setTeacherEmail] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const router = useRouter()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('teacherAuthenticated')
    const teacherClassId = sessionStorage.getItem('teacherClassId')
    const teacherClassName = sessionStorage.getItem('teacherClassName')
    const email = sessionStorage.getItem('teacherEmail') || ''
    const name = sessionStorage.getItem('teacherName') || 'Teacher'

    if (!isAuthenticated || !teacherClassId) {
      router.push('/teacher/login')
      return
    }

    setClassId(teacherClassId)
    setClassName(teacherClassName || '')
    setTeacherEmail(email)
    setTeacherName(name)
    fetchAcademicTerms()
  }, [router])

  const fetchAcademicTerms = async () => {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: true })

      if (error) throw error
      setAcademicTerms(data || [])
      
      // Auto-select active term if exists
      const activeTerm = data?.find(term => term.is_active)
      if (activeTerm) {
        setSelectedTerm(activeTerm)
      } else if (data && data.length > 0) {
        // If no active term, select the most recent one
        setSelectedTerm(data[0])
      }
    } catch (error) {
      console.error('Error fetching academic terms:', error)
    }
  }

  // Update fetchStudents when selectedTerm changes
  useEffect(() => {
    if (classId && selectedTerm) {
      fetchStudents(classId)
    }
  }, [classId, selectedTerm])

  const fetchStudents = async (classId: string) => {
    if (!selectedTerm) return
    
    try {
      const { data, error } = await supabase
        .from('student_report')
        .select('*')
        .eq('class_level_id', classId)
        .eq('academic_year', selectedTerm.academic_year)
        .eq('term_number', selectedTerm.term_number)
        .order('student_name')

      if (error) throw error
      setStudents(data || [])
    } catch (error) {
      console.error('Error fetching students:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem('teacherAuthenticated')
    sessionStorage.removeItem('teacherClassId')
    sessionStorage.removeItem('teacherClassName')
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 dark:border-green-400 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center py-4 sm:py-6 gap-3 sm:gap-0">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100 dark:text-gray-100 truncate">Teacher Dashboard</h1>
                <p className="text-gray-600 dark:text-gray-300 dark:text-gray-300 text-sm sm:text-base truncate">Class: {className}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <ThemeToggle />
              <Link href="/teacher/messages">
                <button
                  className="relative flex items-center space-x-2 px-3 sm:px-4 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors min-h-[44px] self-start sm:self-auto"
                >
                  <MessageSquare className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm sm:text-base">Messages</span>
                  {teacherEmail && (
                    <UnreadMessageBadge 
                      userType="teacher" 
                      userId={teacherEmail} 
                      userName={teacherName}
                    />
                  )}
                </button>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-3 sm:px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors min-h-[44px] self-start sm:self-auto"
              >
                <LogOut className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm sm:text-base">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Term Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl mb-8"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Academic Term</h2>
                <p className="text-gray-600 dark:text-gray-300 text-sm">Select term to view reports</p>
              </div>
            </div>
            
            <div className="flex-1 max-w-md ml-6">
              <select
                value={selectedTerm?.id || ''}
                onChange={(e) => {
                  const term = academicTerms.find(t => t.id === e.target.value)
                  setSelectedTerm(term || null)
                }}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
              >
                <option value="">Select a term...</option>
                {academicTerms.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.academic_year} - {term.term_name}
                    {term.is_active && ' (Active)'}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          {selectedTerm && (
            <div className="mt-4 p-4 bg-white/30 dark:bg-gray-700/30 rounded-xl border border-white/20">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">
                  <span className="font-medium">Term Period:</span> {new Date(selectedTerm.start_date).toLocaleDateString()} - {new Date(selectedTerm.end_date).toLocaleDateString()}
                </span>
                {selectedTerm.is_active && (
                  <span className="px-3 py-1 bg-green-500 text-white text-xs font-medium rounded-full">
                    ACTIVE TERM
                  </span>
                )}
              </div>
            </div>
          )}
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Teacher's Leaderboard */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Leaderboard</h2>
                <p className="text-gray-600 dark:text-gray-300">Your ranking</p>
              </div>
            </div>
            
            <Link href="/teacher/leaderboard">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white py-3 px-4 rounded-xl font-medium hover:from-yellow-500 hover:to-orange-600 transition-all duration-200"
              >
                <Trophy className="w-4 h-4 inline mr-2" />
                View Leaderboard
              </motion.button>
            </Link>
          </motion.div>

          {/* Student Management */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Student Management</h2>
                <p className="text-gray-600 dark:text-gray-300">{students.length} students</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <Link href="/teacher/students/add">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-gradient-to-r from-green-500 to-teal-600 text-white py-3 px-4 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
                >
                  <Plus className="w-4 h-4 inline mr-2" />
                  Add Student
                </motion.button>
              </Link>
              
              <Link href="/teacher/students">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 dark:text-gray-200 py-3 px-4 rounded-xl font-medium hover:bg-white/70 transition-all duration-200 border border-white/30"
                >
                  <Edit className="w-4 h-4 inline mr-2" />
                  Edit Students
                </motion.button>
              </Link>
            </div>
          </motion.div>

          {/* Class Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                <Settings className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Class Settings</h2>
                <p className="text-gray-600 dark:text-gray-300">Configure class parameters</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <Link href="/teacher/settings">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white py-3 px-4 rounded-xl font-medium hover:from-purple-600 hover:to-pink-700 transition-all duration-200"
                >
                  <Settings className="w-4 h-4 inline mr-2" />
                  Set Default Parameters
                </motion.button>
              </Link>
              
              <div className="bg-white/30 dark:bg-gray-700/30 rounded-xl p-3 text-sm text-gray-700 dark:text-gray-200">
                <div className="space-y-1">
                  <div>• Class Score %</div>
                  <div>• Exam Score %</div>
                  <div>• Number on Roll</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Report Generation */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Report Generation</h2>
                <p className="text-gray-600 dark:text-gray-300">Generate student reports</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <Link href="/teacher/reports/generate">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-4 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                >
                  Generate Reports
                </motion.button>
              </Link>
              
              <Link href="/teacher/reports">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 dark:text-gray-200 py-3 px-4 rounded-xl font-medium hover:bg-white/70 transition-all duration-200 border border-white/30"
                >
                  <Download className="w-4 h-4 inline mr-2" />
                  View Reports
                </motion.button>
              </Link>
            </div>
          </motion.div>

          {/* Email Reports */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Email Reports</h2>
                <p className="text-gray-600 dark:text-gray-300">Send reports to parents</p>
              </div>
            </div>
            
            <Link href="/teacher/email">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 px-4 rounded-xl font-medium hover:from-orange-600 hover:to-red-700 transition-all duration-200"
              >
                <Mail className="w-4 h-4 inline mr-2" />
                Email Reports
              </motion.button>
            </Link>
          </motion.div>
        </div>

        {/* Recent Students */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-8 bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">Recent Students</h3>
          {students.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 dark:text-gray-500">No students added yet. Add your first student to get started.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {students.slice(0, 5).map((student) => (
                <div key={student.id} className="flex items-center justify-between p-4 bg-white/30 dark:bg-gray-700/30 rounded-xl">
                  <div>
                    <h4 className="font-semibold text-gray-800 dark:text-gray-100">{student.student_name}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Class Score: {student.class_score}%</p>
                  </div>
                  <div className="flex space-x-2">
                    <Link href={`/teacher/students/${student.id}/edit`}>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                        title="Edit Student"
                      >
                        <Edit className="w-4 h-4" />
                      </motion.button>
                    </Link>
                    {student.report_pdf_url && (
                      <Link href={`/teacher/reports/${student.id}`}>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                          title="View Report"
                        >
                          <FileText className="w-4 h-4" />
                        </motion.button>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
} 