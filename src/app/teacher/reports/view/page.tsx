'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, FileText, Download, Eye, User, Trophy } from 'lucide-react'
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
  subjects_data: any[]
  calculated_grades: any
  position_in_class: number | null
  passport_photo_url: string | null
  created_at: string
}

export default function ViewStudentReports() {
  const [students, setStudents] = useState<StudentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState<string | null>(null)
  const [className, setClassName] = useState('')
  const [classId, setClassId] = useState('')
  const [isKGClass, setIsKGClass] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('teacherAuthenticated')
    const teacherClassId = sessionStorage.getItem('teacherClassId')
    const teacherClassName = sessionStorage.getItem('teacherClassName')

    if (!isAuthenticated || !teacherClassId) {
      router.push('/teacher/login')
      return
    }

    setClassId(teacherClassId)
    setClassName(teacherClassName || '')
    
    // Check if it's a KG class
    const classNameUpper = (teacherClassName || '').toUpperCase()
    const isKG = classNameUpper.includes('KG 1') || classNameUpper.includes('KG1') || classNameUpper.includes('KG 2') || classNameUpper.includes('KG2')
    setIsKGClass(isKG)
    
    fetchStudents(teacherClassId)
  }, [router])

  const fetchStudents = async (classId: string) => {
    try {
      const { data, error } = await supabase
        .from('student_report')
        .select('*')
        .eq('class_level_id', classId)
        .order('position_in_class', { ascending: true, nullsFirst: false })

      if (error) throw error
      setStudents(data || [])
    } catch (error) {
      console.error('Error fetching students:', error)
    } finally {
      setLoading(false)
    }
  }

  const downloadStudentReport = async (studentId: string, studentName: string) => {
    try {
      setDownloading(studentId)
      
      const response = await fetch(`/api/generate-pdf?studentId=${studentId}&classId=${classId}`, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error('Failed to generate PDF')
      }

      // Create blob from response
      const blob = await response.blob()
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${studentName}_Report.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

    } catch (error) {
      console.error('Error downloading PDF:', error)
      alert('Error downloading PDF. Please try again.')
    } finally {
      setDownloading(null)
    }
  }

  const previewStudentReport = async (studentId: string, studentName: string) => {
    try {
      setDownloading(`preview-${studentId}`)
      
      const response = await fetch(`/api/generate-pdf?studentId=${studentId}&classId=${classId}`, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error('Failed to generate PDF')
      }

      // Create blob from response
      const blob = await response.blob()
      
      // Open PDF in new tab for preview
      const url = window.URL.createObjectURL(blob)
      window.open(url, '_blank')
      
      // Clean up after a delay
      setTimeout(() => {
        window.URL.revokeObjectURL(url)
      }, 1000)

    } catch (error) {
      console.error('Error previewing PDF:', error)
      alert('Error previewing PDF. Please try again.')
    } finally {
      setDownloading(null)
    }
  }

  // Helper function to calculate average score for a student
  const getStudentAverageScore = (student: StudentReport): number => {
    if (isKGClass) {
      // For KG classes, calculate average from subjects_data
      if (student.subjects_data && student.subjects_data.length > 0) {
        const validSubjects = student.subjects_data.filter(subject => subject.total > 0)
        if (validSubjects.length === 0) return 0
        const totalScore = validSubjects.reduce((sum, subject) => sum + subject.total, 0)
        return Math.round(totalScore / validSubjects.length)
      }
      return 0
    } else {
      // For regular classes, use class_score
      return student.class_score
    }
  }

  // Helper function to calculate class average
  const getClassAverage = (): number => {
    if (students.length === 0) return 0
    
    if (isKGClass) {
      // For KG classes, calculate average from all students' subject averages
      const averages = students.map(student => getStudentAverageScore(student))
      const validAverages = averages.filter(avg => avg > 0)
      if (validAverages.length === 0) return 0
      return Math.round(validAverages.reduce((sum, avg) => sum + avg, 0) / validAverages.length)
    } else {
      // For regular classes, use class_score
      return Math.round(students.reduce((sum, s) => sum + s.class_score, 0) / students.length)
    }
  }

  const getGrade = (score: number): string | number => {
    if (isKGClass) {
      // KG grading system (1-9)
      if (score >= 90) return 1
      if (score >= 80) return 2
      if (score >= 70) return 3
      if (score >= 60) return 4
      if (score >= 55) return 5
      if (score >= 50) return 6
      if (score >= 40) return 7
      if (score >= 35) return 8
      return 9
    } else {
      // Regular grading system (A-F)
      if (score >= 80) return 'A'
      if (score >= 70) return 'B'
      if (score >= 60) return 'C'
      if (score >= 50) return 'D'
      if (score >= 40) return 'E'
      return 'F'
    }
  }

  const getPerformanceColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading students...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-6">
            <Link href="/teacher/reports">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 dark:text-gray-100 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Reports</span>
              </motion.button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">Student Reports</h1>
            <span className="text-gray-600 dark:text-gray-300 ml-4">Class: {className}</span>
          </div>
          <ThemeToggle />
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <FileText className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Individual Student Reports</h2>
            <p className="text-gray-600 dark:text-gray-300">
              View and download professional PDF reports for each student in {className}
            </p>
          </div>

          {students.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-300 mb-2">No Students Found</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                You need to add students to your class before viewing reports.
              </p>
              <Link href="/teacher/students/add">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-gradient-to-r from-green-500 to-teal-600 text-white px-6 py-3 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
                >
                  Add Students
                </motion.button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Stats */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                <h3 className="font-semibold text-blue-800 mb-3">Class Overview</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-700">{students.length}</div>
                    <div className="text-sm text-blue-600">Total Students</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-700">
                      {getClassAverage()}%
                    </div>
                    <div className="text-sm text-green-600">
                      {isKGClass ? 'Average Score' : 'Class Average'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-700">
                      {students.filter(s => s.position_in_class).length}
                    </div>
                    <div className="text-sm text-purple-600">Reports Ready</div>
                  </div>
                </div>
              </div>

              {/* Students List */}
              <div className="grid gap-4">
                {students.map((student, index) => (
                  <motion.div
                    key={student.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-6 border border-white/40 hover:shadow-lg transition-all duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center">
                          {student.passport_photo_url ? (
                            <img
                              src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/student-documents/${student.passport_photo_url}`}
                              alt={student.student_name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <User className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                          )}
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">{student.student_name}</h3>
                          <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-300">
                            <span className={`font-medium ${getPerformanceColor(getStudentAverageScore(student))}`}>
                              {isKGClass ? 'Average' : 'Score'}: {getStudentAverageScore(student)}%
                            </span>
                            {student.position_in_class && (
                              <span className="flex items-center space-x-1">
                                <Trophy className="w-4 h-4" />
                                <span>Position: {student.position_in_class}</span>
                              </span>
                            )}
                            <span>Grade: {getGrade(getStudentAverageScore(student))}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        {/* Preview Button */}
                        <motion.button
                          onClick={() => previewStudentReport(student.id, student.student_name)}
                          disabled={downloading === `preview-${student.id}`}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="flex items-center space-x-2 bg-blue-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {downloading === `preview-${student.id}` ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              <span>Loading...</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4" />
                              <span>Preview</span>
                            </>
                          )}
                        </motion.button>

                        {/* Download Button */}
                        <motion.button
                          onClick={() => downloadStudentReport(student.id, student.student_name)}
                          disabled={downloading === student.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-teal-600 text-white px-4 py-2 rounded-lg font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {downloading === student.id ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              <span>Generating...</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-4 h-4" />
                              <span>Download PDF</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>

                    {/* Subjects Summary */}
                    {student.subjects_data && student.subjects_data.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                          {student.subjects_data.slice(0, 8).map((subject: any, idx: number) => (
                            <div key={idx} className="bg-gray-100 rounded px-2 py-1">
                              <span className="font-medium">{subject.name}:</span>
                              <span className={`ml-1 ${getPerformanceColor(subject.total)}`}>
                                {subject.total}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Bulk Actions */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="flex justify-center space-x-4">
                  <Link href="/teacher/reports/generate">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="bg-purple-500 text-white px-6 py-3 rounded-xl font-medium hover:bg-purple-600 transition-all duration-200 flex items-center space-x-2"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Regenerate All Reports</span>
                    </motion.button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
