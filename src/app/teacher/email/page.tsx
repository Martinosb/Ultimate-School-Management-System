'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Mail, Send, Calendar, ChevronDown, Users } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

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
  parent_email_1?: string | null
  parent_email_2?: string | null
  academic_year?: string
  term_number?: number
  term_name?: string
}

interface AcademicTerm {
  id: string
  academic_year: string
  term_number: number
  term_name: string
  start_date: string
  end_date: string
  is_active: boolean
}

export default function EmailReports() {
  const [students, setStudents] = useState<StudentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [className, setClassName] = useState('')
  const [classId, setClassId] = useState('')
  const [selectedStudents, setSelectedStudents] = useState<string[]>([])
  const [parentEmails, setParentEmails] = useState<{ [key: string]: { email1: string; email2: string } }>({})
  const [mounted, setMounted] = useState(false)
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [showTermDropdown, setShowTermDropdown] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    // Check if we're in the browser and component is mounted
    if (typeof window === 'undefined' || !mounted) return

    const isAuthenticated = sessionStorage.getItem('teacherAuthenticated')
    const teacherClassId = sessionStorage.getItem('teacherClassId')
    const teacherClassName = sessionStorage.getItem('teacherClassName')

    if (!isAuthenticated || !teacherClassId) {
      router.push('/teacher/login')
      return
    }

    setClassId(teacherClassId)
    setClassName(teacherClassName || '')
    fetchAcademicTerms()
  }, [router, mounted])

  // Fetch students when classId or selectedTerm changes
  useEffect(() => {
    if (classId && selectedTerm) {
      fetchStudents(classId, selectedTerm)
    }
  }, [classId, selectedTerm])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.term-selector-container')) {
        setShowTermDropdown(false)
      }
    }

    if (showTermDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showTermDropdown])

  const fetchAcademicTerms = async () => {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: false })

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
      setLoading(false)
    }
  }

  const fetchStudents = async (classId: string, term: AcademicTerm) => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('student_report')
        .select('*')
        .eq('class_level_id', classId)
        .eq('academic_year', term.academic_year)
        .eq('term_number', term.term_number)
        .order('student_name')

      if (error) throw error
      
      // Pre-populate parent emails from the database
      const initialEmails: { [key: string]: { email1: string; email2: string } } = {}
      data?.forEach(student => {
        initialEmails[student.id] = {
          email1: student.parent_email_1 || '',
          email2: student.parent_email_2 || ''
        }
      })
      
      setStudents(data || [])
      setParentEmails(initialEmails)
      setSelectedStudents([]) // Clear selection when term changes
    } catch (error) {
      console.error('Error fetching students:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTermSelect = (term: AcademicTerm) => {
    setSelectedTerm(term)
    setShowTermDropdown(false)
  }

  const handleStudentSelection = (studentId: string) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    )
  }

  const handleEmailChange = (studentId: string, emailType: 'email1' | 'email2', email: string) => {
    setParentEmails(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [emailType]: email
      }
    }))
  }

  const handleSendEmails = async () => {
    if (selectedStudents.length === 0) {
      alert('Please select at least one student to send reports to.')
      return
    }

    const missingEmails = selectedStudents.filter(studentId => {
      const emails = parentEmails[studentId]
      return !emails || (!emails.email1 && !emails.email2)
    })
    
    if (missingEmails.length > 0) {
      alert('Please provide at least one parent email address for all selected students.')
      return
    }

    setSending(true)

    try {
      // Collect all unique email addresses and their associated students
      const emailGroups: { [email: string]: string[] } = {}
      
      selectedStudents.forEach(studentId => {
        const emails = parentEmails[studentId]
        const student = students.find(s => s.id === studentId)
        
        if (emails && student) {
          // Add primary email if it exists
          if (emails.email1 && emails.email1.trim()) {
            const email1 = emails.email1.trim()
            if (!emailGroups[email1]) {
              emailGroups[email1] = []
            }
            emailGroups[email1].push(student.student_name)
          }
          
          // Add secondary email if it exists and is different from primary
          if (emails.email2 && emails.email2.trim() && emails.email2.trim() !== emails.email1?.trim()) {
            const email2 = emails.email2.trim()
            if (!emailGroups[email2]) {
              emailGroups[email2] = []
            }
            emailGroups[email2].push(student.student_name)
          }
        }
      })

      // Update database with new email addresses
      for (const studentId of selectedStudents) {
        const emails = parentEmails[studentId]
        if (emails) {
          const { error } = await supabase
            .from('student_report')
            .update({
              parent_email_1: emails.email1 || null,
              parent_email_2: emails.email2 || null
            })
            .eq('id', studentId)
          
          if (error) {
            console.error('Error updating student emails:', error)
          }
        }
      }

      // Prepare email data for the API
      const emailAddresses = Object.entries(emailGroups).map(([email, studentNames]) => ({
        email,
        studentNames: [...new Set(studentNames)] // Remove duplicates
      }))

      console.log('Sending emails to:', emailAddresses)

      // Send emails using our API
      const response = await fetch('/api/send-parent-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          emailAddresses,
          studentInfo: {
            className,
            classId,
            academicYear: selectedTerm?.academic_year,
            termNumber: selectedTerm?.term_number
          }
        }),
      })

      console.log('Response status:', response.status)
      
      if (!response.ok) {
        // Try to get error details from response
        const errorText = await response.text()
        console.error('API Error Response:', errorText)
        
        try {
          const errorJson = JSON.parse(errorText)
          throw new Error(errorJson.error || errorJson.details || 'Failed to send emails')
        } catch (parseError) {
          throw new Error(`Server error (${response.status}): ${errorText.substring(0, 100)}`)
        }
      }

      const result = await response.json()
      console.log('Success result:', result)

      alert(`Successfully sent ${emailAddresses.length} email(s) to parents!\n\n${result.message}`)
      
      // Use replace instead of push to prevent navigation issues
      window.location.href = '/teacher/dashboard'
      
    } catch (error) {
      console.error('Error sending emails:', error)
      
      // More detailed error message with better error handling
      let errorMessage = 'An unknown error occurred while sending emails.'
      
      if (error instanceof Error) {
        errorMessage = error.message
      } else if (typeof error === 'string') {
        errorMessage = error
      } else if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = String(error.message)
      }
      
      alert(`Failed to send emails: ${errorMessage}`)
    } finally {
      setSending(false)
    }
  }

  const handleSelectAll = () => {
    if (selectedStudents.length === students.length) {
      setSelectedStudents([])
    } else {
      setSelectedStudents(students.map(s => s.id))
    }
  }

  // Prevent hydration issues by not rendering until mounted
  if (!mounted || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30 relative z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 sm:py-6 gap-4">
            <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
              <Link href="/teacher/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-gray-500 to-gray-700 rounded-xl flex items-center justify-center flex-shrink-0 hover:from-gray-600 hover:to-gray-800 transition-all duration-200"
                >
                  <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </motion.button>
              </Link>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
                <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100 truncate">Send Reports to Parents</h1>
                <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base truncate">Class: {className}</p>
              </div>
            </div>
            <ThemeToggle />
            
            {/* Academic Year and Term Selector */}
            {selectedTerm && (
              <div className="relative term-selector-container flex-shrink-0 z-50">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowTermDropdown(!showTermDropdown)}
                  className="flex items-center space-x-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-4 py-2 sm:px-6 sm:py-3 rounded-xl hover:from-indigo-600 hover:to-purple-700 transition-all duration-200 shadow-md min-h-[44px] relative z-50"
                >
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="font-medium text-sm sm:text-base">{selectedTerm.academic_year} - {selectedTerm.term_name}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showTermDropdown ? 'rotate-180' : ''}`} />
                </motion.button>

                {/* Dropdown Menu */}
                {showTermDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full mt-2 right-0 sm:left-0 bg-white rounded-xl shadow-2xl border border-gray-200 z-[9999] min-w-[280px] max-w-[90vw] max-h-96 overflow-y-auto"
                  >
                    <div className="py-2">
                      {academicTerms.length === 0 ? (
                        <div className="px-4 py-3 text-gray-500 dark:text-gray-400 text-sm">
                          No academic terms available
                        </div>
                      ) : (
                        academicTerms.map((term) => (
                          <button
                            key={term.id}
                            onClick={() => handleTermSelect(term)}
                            className={`w-full text-left px-4 py-3 hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 transition-colors flex items-center justify-between ${
                              selectedTerm.id === term.id
                                ? 'bg-gradient-to-r from-indigo-100 to-purple-100 border-l-4 border-indigo-500'
                                : ''
                            }`}
                          >
                            <div className="flex flex-col">
                              <span className="font-medium text-gray-800 dark:text-gray-100">
                                {term.academic_year} - {term.term_name}
                              </span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {new Date(term.start_date).toLocaleDateString()} - {new Date(term.end_date).toLocaleDateString()}
                              </span>
                            </div>
                            {term.is_active && (
                              <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                                Active
                              </span>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Card */}
        {selectedTerm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl mb-8"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Students Available</p>
                  <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{students.length}</h2>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600 dark:text-gray-300">Selected Term</p>
                <p className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                  {selectedTerm.academic_year}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">{selectedTerm.term_name}</p>
              </div>
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 sm:p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <Mail className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Send Reports to Parents</h2>
            <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">
              Select students and provide parent email addresses to send their reports
            </p>
          </div>

          {!selectedTerm ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-300 mb-2">Loading Academic Terms...</h3>
              <p className="text-gray-500 dark:text-gray-400">
                Please wait while we fetch available academic terms.
              </p>
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">No Students Found</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                No students found for <strong>{selectedTerm.academic_year} - {selectedTerm.term_name}</strong> in class <strong>{className}</strong>.
                <br />
                Try selecting a different academic year/term or add students for this term.
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Link href="/teacher/students/add">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="bg-gradient-to-r from-green-500 to-teal-600 text-white px-6 py-3 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
                  >
                    Add Students
                  </motion.button>
                </Link>
                <Link href="/teacher/reports/generate">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-600 hover:to-indigo-700 transition-all duration-200"
                  >
                    Generate Reports
                  </motion.button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Select Students</h3>
                <motion.button
                  onClick={handleSelectAll}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  {selectedStudents.length === students.length ? 'Deselect All' : 'Select All'}
                </motion.button>
              </div>

              <div className="grid gap-4">
                {students.map((student, index) => (
                  <motion.div
                    key={student.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className={`p-4 sm:p-6 rounded-2xl border transition-all duration-200 ${
                      selectedStudents.includes(student.id)
                        ? 'bg-blue-100/70 border-blue-300 shadow-lg'
                        : 'bg-white/40 border-white/30 backdrop-blur-sm hover:bg-white/60 hover:shadow-md'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedStudents.includes(student.id)}
                          onChange={() => handleStudentSelection(student.id)}
                          className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 truncate mb-1">{student.student_name}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            Class Score: <span className="font-semibold text-gray-800 dark:text-gray-100">{student.class_score}%</span> | 
                            Position: <span className="font-semibold text-gray-800 dark:text-gray-100">{student.position_in_class || 'Not calculated'}</span>
                          </p>
                        </div>
                      </div>
                      {selectedStudents.includes(student.id) && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="flex-1 space-y-3 sm:ml-4 border-t sm:border-t-0 sm:border-l pt-4 sm:pt-0 sm:pl-4 border-gray-300/50"
                        >
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Primary Parent Email *
                            </label>
                            <input
                              type="email"
                              placeholder="Primary parent email"
                              value={parentEmails[student.id]?.email1 || ''}
                              onChange={(e) => handleEmailChange(student.id, 'email1', e.target.value)}
                              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-black bg-white/80 backdrop-blur-sm"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Secondary Parent Email (Optional)
                            </label>
                            <input
                              type="email"
                              placeholder="Secondary parent email (optional)"
                              value={parentEmails[student.id]?.email2 || ''}
                              onChange={(e) => handleEmailChange(student.id, 'email2', e.target.value)}
                              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-black bg-white/80 backdrop-blur-sm"
                            />
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>

              {sending && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-green-50 border border-green-200 rounded-xl p-4"
                >
                  <div className="flex items-center space-x-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
                    <div>
                      <p className="font-medium text-green-800">Sending reports...</p>
                      <p className="text-sm text-green-600">
                        Please wait while we send the reports to parents
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 pt-6">
                <Link href="/teacher/dashboard" className="flex-1">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-gradient-to-r from-gray-500 to-gray-700 text-white py-3 px-6 rounded-xl font-medium hover:from-gray-600 hover:to-gray-800 transition-all duration-200 shadow-md min-h-[44px]"
                  >
                    Cancel
                  </motion.button>
                </Link>
                <motion.button
                  onClick={handleSendEmails}
                  disabled={sending || selectedStudents.length === 0}
                  whileHover={{ scale: selectedStudents.length === 0 || sending ? 1 : 1.02 }}
                  whileTap={{ scale: selectedStudents.length === 0 || sending ? 1 : 0.98 }}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 px-6 rounded-xl font-medium hover:from-orange-600 hover:to-red-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-md min-h-[44px]"
                >
                  {sending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
                      <span className="text-sm sm:text-base">Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-sm sm:text-base">Send Reports ({selectedStudents.length} selected)</span>
                    </>
                  )}
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
} 