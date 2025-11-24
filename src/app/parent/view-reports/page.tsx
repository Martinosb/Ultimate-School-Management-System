'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Download, 
  Eye, 
  User, 
  GraduationCap, 
  Calendar,
  Clock,
  Award,
  BookOpen,
  Filter
} from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

interface Child {
  id: string
  student_name: string
  class_level_id: string
  class_score: number
  total_attendance: number
  present: number
  absent: number
  interest: string
  position_in_class: number
  passport_photo_url: string
  created_at: string
  report_pdf_url: string
  class_name?: string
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

export default function ViewReports() {
  const [children, setChildren] = useState<Child[]>([])
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [parentEmail, setParentEmail] = useState('')
  const [filteredReports, setFilteredReports] = useState<Child[]>([])
  const router = useRouter()

  const filterReportsByTerm = () => {
    if (!selectedTerm) {
      setFilteredReports(children)
      return
    }

    const filtered = children.filter(child => 
      child.academic_year === selectedTerm.academic_year && 
      child.term_number === selectedTerm.term_number
    )
    setFilteredReports(filtered)
  }

  const getTermDisplayName = (term: AcademicTerm) => {
    return `${term.academic_year} - ${term.term_name}`
  }

  const calculateAttendancePercentage = (present: number, total: number) => {
    return total > 0 ? Math.round((present / total) * 100) : 0
  }

  const getGradeColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50'
    if (score >= 70) return 'text-blue-600 bg-blue-50'
    if (score >= 60) return 'text-yellow-600 bg-yellow-50'
    if (score >= 50) return 'text-orange-600 bg-orange-50'
    return 'text-red-600 bg-red-50'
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
    }
  }

  const fetchChildrenReports = async (email: string) => {
    try {
      setLoading(true)
      
      const { data: data1, error: error1 } = await supabase
        .from('student_report')
        .select(`
          *,
          class_levels!student_report_class_level_id_fkey(class_name)
        `)
        .eq('parent_email_1', email)
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: false })
        .order('created_at', { ascending: false })

      const { data: data2, error: error2 } = await supabase
        .from('student_report')
        .select(`
          *,
          class_levels!student_report_class_level_id_fkey(class_name)
        `)
        .eq('parent_email_2', email)
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: false })
        .order('created_at', { ascending: false })

      if (error1 && error2) {
        throw error1 || error2
      }

      const combinedData = [...(data1 || []), ...(data2 || [])]
      const uniqueData = combinedData.filter((item, index, self) => 
        index === self.findIndex(t => t.id === item.id)
      )

      const childrenData = uniqueData?.map(child => ({
        ...child,
        class_name: child.class_levels?.class_name || 'Unknown Class'
      })) || []

      setChildren(childrenData)
    } catch (err: unknown) {
      console.error('Error fetching children reports:', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch children reports'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleViewReport = (childId: string) => {
    router.push(`/parent/reports/${childId}`)
  }

  const handleDownloadReport = async (child: Child) => {
    if (child.report_pdf_url) {
      window.open(child.report_pdf_url, '_blank')
    } else {
      try {
        const response = await fetch('/api/generate-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reportId: child.id }),
        })

        if (response.ok) {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.style.display = 'none'
          a.href = url
          a.download = `${child.student_name}_Report.pdf`
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
        } else {
          setError('Failed to download report')
        }
      } catch (error) {
        console.error('Error downloading report:', error)
        setError('Failed to download report')
      }
    }
  }

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('parentAuthenticated')
    const email = sessionStorage.getItem('parentEmail')

    if (!isAuthenticated || !email) {
      router.push('/parent/login')
      return
    }

    setParentEmail(email)
    fetchAcademicTerms()
    fetchChildrenReports(email)
  }, [router])

  useEffect(() => {
    if (children.length > 0) {
      filterReportsByTerm()
    }
  }, [children, selectedTerm])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 dark:border-orange-400 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading your children&apos;s reports...</p>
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
              <Link href="/parent/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:text-gray-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Back to Dashboard</span>
                </motion.button>
              </Link>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">View Reports</h1>
            </div>
            <ThemeToggle />
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                <select
                  value={selectedTerm?.id || ''}
                  onChange={(e) => {
                    const term = academicTerms.find(t => t.id === e.target.value)
                    setSelectedTerm(term || null)
                  }}
                  className="px-3 py-2 bg-white/20 backdrop-blur-sm border border-white/30 dark:border-gray-700/30 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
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
              
              <span className="text-sm text-gray-600 dark:text-gray-300">{parentEmail}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm mb-6"
          >
            {error}
          </motion.div>
        )}

        {/* Term Information Banner */}
        {selectedTerm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-200 rounded-xl p-6 mb-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">
                  {getTermDisplayName(selectedTerm)}
                  {selectedTerm.is_active && (
                    <span className="ml-2 text-sm bg-green-100 text-green-600 px-2 py-1 rounded-full">Current Term</span>
                  )}
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  {new Date(selectedTerm.start_date).toLocaleDateString()} - {new Date(selectedTerm.end_date).toLocaleDateString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{filteredReports.length}</p>
                <p className="text-gray-600 dark:text-gray-300 text-sm">Reports for this term</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Reports Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
              {selectedTerm ? `Reports for ${getTermDisplayName(selectedTerm)}` : 'All Reports'}
            </h2>
            <div className="text-sm text-gray-600 dark:text-gray-300 bg-white/20 px-3 py-1 rounded-full">
              {filteredReports.length} reports found
            </div>
          </div>
          
          {filteredReports.length === 0 ? (
            <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-12 border border-white/30 dark:border-gray-700/30 shadow-xl text-center">
              <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">
                {selectedTerm ? 'No Reports for Selected Term' : 'No Reports Found'}
              </h3>
              <p className="text-gray-500">
                {selectedTerm 
                  ? `No academic reports were found for ${getTermDisplayName(selectedTerm)}. Try selecting a different term.`
                  : 'No academic reports were found for your email address. Please contact the school if you believe this is an error.'
                }
              </p>
            </div>
          ) : (
            <div className="grid gap-6">
              {filteredReports.map((child, index) => (
                <motion.div
                  key={child.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 * index }}
                  className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl hover:shadow-2xl transition-all duration-300"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center space-x-4 mb-4 lg:mb-0">
                      <div className="w-16 h-16 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center overflow-hidden">
                        {child.passport_photo_url ? (
                          <img 
                            src={child.passport_photo_url} 
                            alt={child.student_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-8 h-8 text-white" />
                        )}
                      </div>
                      
                      <div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">{child.student_name}</h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-300">
                          <div className="flex items-center">
                            <GraduationCap className="w-4 h-4 mr-1" />
                            {child.class_name}
                          </div>
                          {child.academic_year && child.term_name && (
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 mr-1" />
                              {child.academic_year} - {child.term_name}
                            </div>
                          )}
                         
                        </div>
                      </div>
                    </div>


                    <div className="flex space-x-3">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleViewReport(child.id)}
                        className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                      >
                        <Eye className="w-4 h-4" />
                        <span>View</span>
                      </motion.button>
                      
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleDownloadReport(child)}
                        className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-teal-600 text-white px-4 py-2 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
