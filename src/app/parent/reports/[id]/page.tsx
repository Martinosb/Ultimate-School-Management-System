'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Download, 
  User, 
  GraduationCap, 
  Calendar,
  Trophy,
  Target,
  BookOpen,
  Clock,
  Phone,
  CreditCard,
  Users,
  CalendarDays,
  School,
  DollarSign,
  MessageSquare
} from 'lucide-react'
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
  subjects_data: Subject[]
  calculated_grades: any
  position_in_class: number | null
  passport_photo_url: string | null
  created_at: string
  report_pdf_url: string | null
  // Additional fields for comprehensive report
  number_on_roll: number | null
  fees_for_next_term: number | null
  arrears: number | null
  cadet_dues: number | null
  headteacher_comments: string | null
  headteacher_signature_url: string | null
  academic_year: string | null // Format: "2025/2026"
  term_number: number | null
  term_name: string | null
  class_levels?: {
    class_name: string
    fees: number
    calculation_parameters?: {
      default_no_on_roll?: number
      class_score_percentage?: number
      exam_score_percentage?: number
      total_percentage?: number
    }
  }
  promoted_class?: {
    class_name: string
  }
  school_settings?: {
    school_name: string
    vacation_date: string
    next_term_begin: string
    tel: string
    location: string
    school_motto: string
  }
  current_term?: {
    term_name: string
    start_date: string
    end_date: string
  }
  next_term?: {
    term_name: string
    start_date: string
    end_date: string
  }
}

interface Subject {
  name: string
  raw_class_score: number
  raw_exam_score: number
  class_score_percentage: number
  exam_score_percentage: number
  total: number
  grade: string
  position: number
}

export default function ParentReportView({ params }: { params: Promise<{ id: string }> }) {
  const [student, setStudent] = useState<StudentReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [parentEmail, setParentEmail] = useState('')
  const [reportId, setReportId] = useState<string>('')
  const [isKGClass, setIsKGClass] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const initializeParams = async () => {
      const resolvedParams = await params
      setReportId(resolvedParams.id)
    }
    initializeParams()
  }, [params])

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('parentAuthenticated')
    const email = sessionStorage.getItem('parentEmail')

    if (!isAuthenticated || !email) {
      router.push('/parent/login')
      return
    }

    setParentEmail(email)
    if (reportId) {
      fetchStudentReport(reportId, email)
    }
  }, [reportId, router])

  const fetchStudentReport = async (studentId: string, email: string) => {
    try {
      setLoading(true)
      
      // Fetch student report with comprehensive information
      const { data, error } = await supabase
        .from('student_report')
        .select(`
          *,
          class_levels!student_report_class_level_id_fkey(class_name, fees, calculation_parameters),
          promoted_class:class_levels!student_report_promoted_to_class_id_fkey(class_name)
        `)
        .eq('id', studentId)
        .or(`parent_email_1.eq."${email}",parent_email_2.eq."${email}"`)
        .single()

      if (error) throw error

      if (!data) {
        setError('Report not found or you do not have permission to view this report.')
        return
      }

      // Fetch school settings
      const { data: schoolSettings, error: schoolError } = await supabase
        .from('school_settings')
        .select('school_name, vacation_date, next_term_begin, tel, location, school_motto')
        .limit(1)
        .single()

      // Fetch current and next term information if academic year and term are available
      let currentTerm = null
      let nextTerm = null
      
      if (data.academic_year && data.term_number) {
        // Fetch current term
        const { data: currentTermData } = await supabase
          .from('academic_terms')
          .select('term_name, start_date, end_date')
          .eq('academic_year', data.academic_year)
          .eq('term_number', data.term_number)
          .single()
        
        currentTerm = currentTermData

        // Fetch next term (next term number in same year, or term 1 of next year)
        const nextTermNumber = data.term_number < 3 ? data.term_number + 1 : 1
        let nextAcademicYear = data.academic_year
        if (data.term_number === 3) {
          // Parse "2025/2026" format and increment to "2026/2027"
          const match = data.academic_year.match(/^(\d{4})\/(\d{4})$/)
          if (match) {
            const startYear = parseInt(match[1])
            nextAcademicYear = `${startYear + 1}/${startYear + 2}`
          }
        }
        
        const { data: nextTermData } = await supabase
          .from('academic_terms')
          .select('term_name, start_date, end_date')
          .eq('academic_year', nextAcademicYear)
          .eq('term_number', nextTermNumber)
          .single()
        
        nextTerm = nextTermData
      }

      // Combine all data
      const enrichedData = {
        ...data,
        school_settings: schoolSettings,
        current_term: currentTerm,
        next_term: nextTerm
      }

      setStudent(enrichedData)
      
      // Check if it's a KG class
      const className = data.class_levels?.class_name || ''
      const classNameUpper = className.toUpperCase()
      const isKG = classNameUpper.includes('KG 1') || classNameUpper.includes('KG1') || classNameUpper.includes('KG 2') || classNameUpper.includes('KG2')
      setIsKGClass(isKG)
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch student report'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadReport = async () => {
    if (!student) return

    try {
      setDownloading(true)
      
      if (student.report_pdf_url) {
        // Open existing PDF
        window.open(student.report_pdf_url, '_blank')
      } else {
        // Generate new PDF
        const response = await fetch('/api/generate-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reportId: student.id }),
        })

        if (response.ok) {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.style.display = 'none'
          a.href = url
          a.download = `${student.student_name}_Report.pdf`
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
        } else {
          setError('Failed to download report')
        }
      }
    } catch (err) {
      setError('Failed to download report')
    } finally {
      setDownloading(false)
    }
  }

  const calculateAttendancePercentage = (present: number, total: number) => {
    return total > 0 ? Math.round((present / total) * 100) : 0
  }

  const getOrdinalSuffix = (num: number): string => {
    if (num <= 0) return `${num}`
    
    const lastDigit = num % 10
    const lastTwoDigits = num % 100
    
    // Special cases for 11th, 12th, 13th
    if (lastTwoDigits >= 11 && lastTwoDigits <= 13) {
      return `${num}TH`
    }
    
    // Regular cases
    switch (lastDigit) {
      case 1:
        return `${num}ST`
      case 2:
        return `${num}ND`
      case 3:
        return `${num}RD`
      default:
        return `${num}TH`
    }
  }

  const getGradeColor = (grade: string | number) => {
    // Handle KG numeric grades (1-9)
    if (typeof grade === 'number') {
      if (grade <= 3) return 'text-green-600 bg-green-50 border-green-200'
      if (grade <= 6) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      return 'text-red-600 bg-red-50 border-red-200'
    }
    
    // Handle regular letter grades (A-F)
    switch (grade) {
      case 'A': return 'text-green-600 bg-green-50 border-green-200'
      case 'B': return 'text-blue-600 bg-blue-50 border-blue-200'
      case 'C': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'D': return 'text-orange-600 bg-orange-50 border-orange-200'
      case 'E': return 'text-red-600 bg-red-50 border-red-200'
      case 'F': return 'text-red-700 bg-red-100 border-red-300'
      default: return 'text-gray-600 dark:text-gray-300 bg-gray-50 border-gray-200'
    }
  }

  // Helper function to calculate overall score for both regular and KG classes
  const getOverallScore = (student: StudentReport): number => {
    if (isKGClass) {
      // For KG classes, calculate average from subjects_data exam scores
      if (student.subjects_data && student.subjects_data.length > 0) {
        const validSubjects = student.subjects_data.filter(subject => subject.total > 0)
        if (validSubjects.length === 0) return 0
        const totalScore = validSubjects.reduce((sum, subject) => sum + subject.total, 0)
        return Math.round(totalScore / validSubjects.length)
      }
      return 0
    } else {
      // For regular classes, use class_score
      return Math.round(student.class_score)
    }
  }

  // Helper function to calculate total fees
  const getTotalFees = (student: StudentReport): number => {
    const fees = Number(student.fees_for_next_term || student.class_levels?.fees || 0)
    const arrears = Number(student.arrears || 0)
    const cadetDues = Number(student.cadet_dues || 0)
    return fees + arrears + cadetDues
  }

  // Helper function to format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      minimumFractionDigits: 2
    }).format(amount)
  }

  // Helper function to format date
  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'Not set'
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading report...</p>
        </div>
      </div>
    )
  }

  if (error || !student) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-xl">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Report Not Found</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">{error || 'The requested report could not be found.'}</p>
            <Link href="/parent/dashboard">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-gradient-to-r from-orange-500 to-red-600 text-white px-6 py-3 rounded-xl font-medium hover:from-orange-600 hover:to-red-700 transition-all duration-200"
              >
                Back to Dashboard
              </motion.button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex items-center justify-between py-4 sm:py-6">
            <div className="flex items-center min-w-0 flex-1">
              <Link href="/parent/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-1 sm:space-x-2 text-gray-600 hover:text-gray-800 dark:text-gray-100 transition-colors min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <span className="text-sm sm:text-base hidden xs:inline">Back to Dashboard</span>
                  <span className="text-sm sm:text-base xs:hidden">Back</span>
                </motion.button>
              </Link>
              <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100 ml-3 sm:ml-6 truncate">Student Report</h1>
            </div>
            <div className="flex items-center space-x-3">
              <ThemeToggle />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleDownloadReport}
                disabled={downloading}
                className="flex items-center space-x-1 sm:space-x-2 bg-gradient-to-r from-green-500 to-teal-600 text-white px-3 sm:px-4 py-2 sm:py-3 rounded-xl text-sm sm:text-base font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] flex-shrink-0"
              >
                <Download className="w-4 h-4" />
                <span className="hidden xs:inline">{downloading ? 'Downloading...' : 'Download PDF'}</span>
                <span className="xs:hidden">{downloading ? '...' : 'PDF'}</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-4 sm:space-y-6 lg:space-y-8"
        >
          {/* Student Header */}
          <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 border border-white/30 dark:border-gray-700/30 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <div className="flex items-center space-x-3 sm:space-x-6">
                <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                  {student.passport_photo_url ? (
                    <img 
                      src={student.passport_photo_url} 
                      alt={student.student_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 text-white" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 dark:text-gray-100 mb-1 sm:mb-2 truncate">{student.student_name}</h2>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-6 text-gray-600 dark:text-gray-300 space-y-1 sm:space-y-0">
                    <div className="flex items-center">
                      <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" />
                      <span className="text-sm sm:text-base truncate">{student.class_levels?.class_name}</span>
                    </div>
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" />
                      <span className="text-sm sm:text-base">{new Date(student.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {student.position_in_class && (
                <div className="text-center sm:text-right flex-shrink-0">
                  <div className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full mx-auto sm:mx-0">
                    <Trophy className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white" />
                  </div>
                  <div className="mt-2">
                    <div className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100">{getOrdinalSuffix(student.position_in_class)}</div>
                    <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">Position in Class</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Performance Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Target className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100">{getOverallScore(student)}%</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">{isKGClass ? 'Average Score' : 'Overall Score'}</p>
                </div>
              </div>
            </div>

            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100">
                    {calculateAttendancePercentage(student.present, student.total_attendance)}%
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">Attendance</p>
                </div>
              </div>
            </div>

            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100">{student.subjects_data?.length || 0}</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">Subjects</p>
                </div>
              </div>
            </div>

                        <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100">{student.number_on_roll || student.class_levels?.calculation_parameters?.default_no_on_roll || 0}</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">Students in Class</p>
                </div>
              </div>
            </div>
          </div>

          {/* Subject Performance */}
          <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 border border-white/30 dark:border-gray-700/30 shadow-xl">
            <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 sm:mb-6">Subject Performance</h3>
            
            {student.subjects_data && student.subjects_data.length > 0 ? (
              <div className="space-y-3 sm:space-y-4">
                {student.subjects_data.map((subject: Subject, index: number) => (
                  <div key={index} className="bg-white/30 rounded-xl sm:rounded-2xl p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 sm:mb-4 space-y-2 sm:space-y-0">
                      <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-100 min-w-0 flex-1">{subject.name}</h4>
                      <div className={`inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-bold border ${getGradeColor(subject.grade)} flex-shrink-0 self-start sm:self-auto`}>
                        {subject.grade}
                      </div>
                    </div>
                    
                    <div className={`grid gap-3 sm:gap-4 text-sm ${isKGClass ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
                      {!isKGClass && (
                        <div>
                          <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm">Class Score</p>
                          <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{subject.class_score_percentage}%</p>
                        </div>
                      )}
                      <div>
                        <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm">Exam Score</p>
                        <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{subject.exam_score_percentage}%</p>
                      </div>
                      <div>
                        <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm">Total Score</p>
                        <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{subject.total}%</p>
                      </div>
                      <div>
                        <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm">Position</p>
                        <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{getOrdinalSuffix(subject.position)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 sm:py-12">
                <BookOpen className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">No subject data available</p>
              </div>
            )}
          </div>

          {/* Comments and Remarks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center mb-3 sm:mb-4">
                <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 mr-2 flex-shrink-0" />
                <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">Teacher's Comments</h3>
              </div>
              <div className="bg-white/30 rounded-xl p-3 sm:p-4">
                {student.interest ? (
                  <p className="text-gray-800 dark:text-gray-100 text-sm sm:text-base leading-relaxed">{student.interest}</p>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 italic text-sm sm:text-base">No comments provided</p>
                )}
              </div>
            </div>

            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center mb-3 sm:mb-4">
                <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600 mr-2 flex-shrink-0" />
                <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">Head Teacher's Remarks</h3>
              </div>
              <div className="bg-white/30 rounded-xl p-3 sm:p-4">
                {student.headteacher_comments ? (
                  <p className="text-gray-800 dark:text-gray-100 text-sm sm:text-base leading-relaxed">{student.headteacher_comments}</p>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 italic text-sm sm:text-base">No remarks provided</p>
                )}
              </div>
            </div>
          </div>

          {/* Academic Information */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center mb-3 sm:mb-4">
                <School className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 mr-2 flex-shrink-0" />
                <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">Academic Information</h3>
              </div>
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Overall Position:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">
                    {student.position_in_class ? getOrdinalSuffix(student.position_in_class) : 'Not calculated'}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Number on Roll:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{student.number_on_roll || student.class_levels?.calculation_parameters?.default_no_on_roll || 'Not set'}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Academic Year:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{student.academic_year || 'Not set'}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Term:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{student.term_name || 'Not set'}</span>
                </div>
              </div>
            </div>

            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
              <div className="flex items-center mb-3 sm:mb-4">
                <CalendarDays className="w-5 h-5 sm:w-6 sm:h-6 text-green-600 mr-2 flex-shrink-0" />
                <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">Academic Calendar</h3>
              </div>
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Current Term Ends:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">
                    {student.current_term?.end_date ? formatDate(student.current_term.end_date) : 
                     formatDate(student.school_settings?.vacation_date)}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Vacation Date:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">
                    {formatDate(student.school_settings?.vacation_date)}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Next Term Begins:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">
                    {student.next_term?.start_date ? formatDate(student.next_term.start_date) : 
                     formatDate(student.school_settings?.next_term_begin)}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Next Term:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">
                    {student.next_term?.term_name || 'Not available'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Information */}
          <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 border border-white/30 dark:border-gray-700/30 shadow-xl">
            <div className="flex items-center mb-4 sm:mb-6">
              <CreditCard className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600 mr-2 flex-shrink-0" />
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100">Financial Information</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
              <div className="bg-white/30 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center mb-2">
                  <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 mr-2 flex-shrink-0" />
                  <p className="text-gray-600 dark:text-gray-300 font-medium text-sm sm:text-base">Next Term Fees</p>
                </div>
                <p className="text-base sm:text-lg font-bold text-gray-800 dark:text-gray-100">
                  {formatCurrency(Number(student.fees_for_next_term || student.class_levels?.fees || 0))}
                </p>
              </div>
              <div className="bg-white/30 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center mb-2">
                  <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 mr-2 flex-shrink-0" />
                  <p className="text-gray-600 dark:text-gray-300 font-medium text-sm sm:text-base">Arrears</p>
                </div>
                <p className="text-base sm:text-lg font-bold text-red-600">
                  {formatCurrency(Number(student.arrears || 0))}
                </p>
              </div>
              <div className="bg-white/30 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="flex items-center mb-2">
                  <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600 mr-2 flex-shrink-0" />
                  <p className="text-gray-600 dark:text-gray-300 font-medium text-sm sm:text-base">Cadet Dues</p>
                </div>
                <p className="text-base sm:text-lg font-bold text-orange-600">
                  {formatCurrency(Number(student.cadet_dues || 0))}
                </p>
              </div>
              <div className="bg-white/30 rounded-xl sm:rounded-2xl p-3 sm:p-4 border-2 border-blue-200">
                <div className="flex items-center mb-2">
                  <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 mr-2 flex-shrink-0" />
                  <p className="text-gray-600 dark:text-gray-300 font-medium text-sm sm:text-base">Total Amount</p>
                </div>
                <p className="text-lg sm:text-xl font-bold text-blue-600">
                  {formatCurrency(getTotalFees(student))}
                </p>
              </div>
            </div>
          </div>

          {/* School Contact Information */}
          <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
            <div className="flex items-center mb-3 sm:mb-4">
              <Phone className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600 mr-2 flex-shrink-0" />
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">School Contact Information</h3>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">School Name:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{student.school_settings?.school_name || 'Not available'}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Location:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{student.school_settings?.location || 'Not available'}</span>
                </div>
              </div>
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">Telephone:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{student.school_settings?.tel || 'Not available'}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                  <span className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">School Motto:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-100 italic text-sm sm:text-base">{student.school_settings?.school_motto || 'Not available'}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
