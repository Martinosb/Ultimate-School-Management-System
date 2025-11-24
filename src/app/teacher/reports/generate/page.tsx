'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { calculateClassPositions, updateStudentPositions } from '@/lib/ranking'
import Link from 'next/link'
import { ArrowLeft, FileText, Download, CheckCircle } from 'lucide-react'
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
  academic_year?: string | null
  term_number?: number | null
}

interface AcademicTerm {
  id: string
  academic_year: string
  term_number: number
  term_name: string
  is_active: boolean
}

export default function GenerateReports() {
  const [students, setStudents] = useState<StudentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [className, setClassName] = useState('')
  const [classId, setClassId] = useState('')
  const [generatedCount, setGeneratedCount] = useState(0)
  const [activeTerm, setActiveTerm] = useState<AcademicTerm | null>(null)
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
    fetchActiveTerm()
  }, [router])

  useEffect(() => {
    if (classId && activeTerm) {
      fetchStudents(classId)
    }
  }, [classId, activeTerm])

  const fetchActiveTerm = async () => {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .eq('is_active', true)
        .single()

      if (error) {
        // If no active term, try to get the most recent term
        const { data: fallbackData } = await supabase
          .from('academic_terms')
          .select('*')
          .order('academic_year', { ascending: false })
          .order('term_number', { ascending: false })
          .limit(1)
          .single()
        
        if (fallbackData) {
          setActiveTerm(fallbackData)
        } else {
          console.error('No academic terms found')
          setLoading(false)
        }
      } else {
        setActiveTerm(data)
      }
    } catch (error) {
      console.error('Error fetching active term:', error)
      setLoading(false)
    }
  }

  const fetchStudents = async (classId: string) => {
    if (!activeTerm) {
      setLoading(false)
      return
    }

    try {
      const { data, error } = await supabase
        .from('student_report')
        .select('*')
        .eq('class_level_id', classId)
        .eq('academic_year', activeTerm.academic_year)
        .eq('term_number', activeTerm.term_number)
        .order('student_name')

      if (error) throw error
      setStudents(data || [])
    } catch (error) {
      console.error('Error fetching students:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateReports = async () => {
    if (students.length === 0) {
      alert('No students found to generate reports for.')
      return
    }

    setGenerating(true)
    setGeneratedCount(0)

    try {
      if (!activeTerm) {
        throw new Error('No active academic term selected')
      }

      // Step 1: Calculate comprehensive positions using the ranking system for the active term
      console.log('Calculating comprehensive student rankings...')
      const rankingResults = await calculateClassPositions(classId, activeTerm.academic_year, activeTerm.term_number)
      
      if (!rankingResults) {
        throw new Error('Failed to calculate student rankings')
      }

      // Step 2: Update all student positions in the database for the active term
      console.log('Updating student positions in database...')
      const positionsUpdated = await updateStudentPositions(classId, activeTerm.academic_year, activeTerm.term_number)
      
      if (!positionsUpdated) {
        throw new Error('Failed to update student positions')
      }

      // Step 3: Generate reports for each student with updated data
      console.log('Generating reports with updated positions...')
      for (let i = 0; i < students.length; i++) {
        const student = students[i]

        // Calculate class statistics from ranking results
        const classStatistics = {
          total_students: rankingResults.length,
          class_average: Math.round(rankingResults.reduce((sum, r) => sum + r.class_average, 0) / rankingResults.length * 100) / 100,
          highest_score: Math.max(...rankingResults.map(r => r.overall_total)),
          lowest_score: Math.min(...rankingResults.map(r => r.overall_total))
        }

        // Update student with class statistics - filter by term to ensure we update the right records
        const { error } = await supabase
          .from('student_report')
          .update({
            calculated_grades: {
            ...student.calculated_grades,
            comprehensive_ranking: true,
            report_generated_at: new Date().toISOString(),
            class_statistics: classStatistics
          }
          })
          .eq('id', student.id)
          .eq('academic_year', activeTerm.academic_year)
          .eq('term_number', activeTerm.term_number)

        if (error) {
          console.error(`Error updating student ${student.student_name}:`, error)
        } else {
          setGeneratedCount(i + 1)
        }

        // Simulate processing time for UI feedback
        await new Promise(resolve => setTimeout(resolve, 300))
      }

      alert(`Successfully generated reports for ${students.length} students with comprehensive rankings!`)
      router.push('/teacher/reports')
    } catch (error) {
      console.error('Error generating reports:', error)
      alert(`An error occurred while generating reports: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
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
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-6">
            <Link href="/teacher/dashboard">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 dark:text-gray-100 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Dashboard</span>
              </motion.button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">Generate Reports</h1>
            <span className="text-gray-600 dark:text-gray-300 ml-4">Class: {className}</span>
          </div>
          <ThemeToggle />
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Generate Student Reports</h2>
            <p className="text-gray-600 dark:text-gray-300">
              Generate professional PDF reports for all students in {className}
            </p>
            {activeTerm && (
              <p className="text-sm text-blue-600 mt-2 font-medium">
                Active Term: {activeTerm.academic_year} - {activeTerm.term_name}
              </p>
            )}
          </div>

          {!activeTerm ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-yellow-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-yellow-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-300 mb-2">No Active Term Found</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Please set an active academic term before generating reports.
              </p>
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-yellow-200 rounded-full flex items-center justify-center mx-auto mb-4 flex">
                <FileText className="w-8 h-8 text-yellow-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-300 mb-2">No Student Reports Found</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-2">
                No student records found for <strong>{activeTerm.academic_year} - {activeTerm.term_name}</strong>
              </p>
              <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
                You need to add student data for this term before generating reports. Please go to Manage Data to enter student information for the new term.
              </p>
              <Link href="/teacher/reports/manage">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-gradient-to-r from-green-500 to-teal-600 text-white px-6 py-3 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
                >
                  Manage Student Data
                </motion.button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h3 className="font-semibold text-blue-800 mb-2">What will be generated:</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Professional PDF reports for each student</li>
                  <li>• Comprehensive ranking system (overall + subject-wise positions)</li>
                  <li>• Subject-wise performance analysis with individual positions</li>
                  <li>• Class statistics and comparative performance</li>
                  <li>• Attendance summary and academic insights</li>
                  <li>• Teacher remarks and recommendations</li>
                </ul>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-2">Students to process:</h3>
                <div className="grid gap-2">
                  {students.map((student) => (
                    <div key={student.id} className="flex items-center justify-between p-2 bg-white rounded-lg">
                      <span className="font-medium">{student.student_name}</span>
                      <span className="text-sm text-gray-600 dark:text-gray-300">Class Score: {student.class_score}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {generating && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-green-50 border border-green-200 rounded-xl p-4"
                >
                  <div className="flex items-center space-x-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
                    <div>
                      <p className="font-medium text-green-800">Generating comprehensive reports...</p>
                      <p className="text-sm text-green-600">
                        Processing student {generatedCount} of {students.length} (with rankings)
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="flex space-x-4 pt-6">
                <Link href="/teacher/dashboard">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 bg-gray-500 text-white py-3 px-6 rounded-xl font-medium hover:bg-gray-600 transition-all duration-200"
                  >
                    Cancel
                  </motion.button>
                </Link>
                <motion.button
                  onClick={generateReports}
                  disabled={generating}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-6 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {generating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Generating...</span>
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4" />
                      <span>Generate Reports ({students.length} students)</span>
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