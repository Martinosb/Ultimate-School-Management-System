'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Download, Mail, Eye, FileText, Camera, ChevronDown } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'
import PassportUpload from '@/components/PassportUpload'

interface StudentReport {
  id: string
  student_name: string
  class_score: number
  total_attendance: number
  present: number
  absent: number
  interest: string | null
  promoted_to_class_id: string | null
  subjects_data: Record<string, unknown>
  calculated_grades: Record<string, unknown>
  position_in_class: number | null
  report_pdf_url: string | null
  passport_photo_url: string | null
  created_at: string
  academic_year?: string | null
  term_number?: number | null
  term_name?: string | null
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

export default function TeacherReports() {
  const [reports, setReports] = useState<StudentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [downloadingAll, setDownloadingAll] = useState(false)
  const [className, setClassName] = useState('')
  const [classId, setClassId] = useState('')
  const [uploadMessage, setUploadMessage] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null)
  const [processingReports, setProcessingReports] = useState<Set<string>>(new Set())
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [showTermDropdown, setShowTermDropdown] = useState(false)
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
    fetchAcademicTerms()
  }, [router])

  // Fetch reports when classId or selectedTerm changes
  useEffect(() => {
    if (classId && selectedTerm) {
      fetchReports(classId, selectedTerm)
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

  const fetchReports = async (classId: string, term: AcademicTerm) => {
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
      setReports(data || [])
    } catch (error) {
      console.error('Error fetching reports:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTermSelect = (term: AcademicTerm) => {
    setSelectedTerm(term)
    setShowTermDropdown(false)
  }

  const handleDownloadAll = async () => {
    if (reports.length === 0) {
      alert('No reports available to download.')
      return
    }

    if (!selectedTerm) {
      alert('Please select an academic term first.')
      return
    }

    try {
      setDownloadingAll(true)
      
      const response = await fetch('/api/bulk-download-reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          classId: classId,
          className: className,
          academicYear: selectedTerm.academic_year,
          termNumber: selectedTerm.term_number
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate bulk reports')
      }

      // Get the zip file as blob
      const blob = await response.blob()
      
      // Create download link with term info in filename
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const termLabel = `${selectedTerm.academic_year}_${selectedTerm.term_name.replace(/\s/g, '_')}`
      a.download = `${className.replace(/[^a-zA-Z0-9]/g, '_')}_Reports_${termLabel}_${new Date().toISOString().split('T')[0]}.zip`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      alert(`Successfully downloaded ${reports.length} reports in a zip file!`)
    } catch (error) {
      console.error('Error downloading bulk reports:', error)
      alert('Error downloading bulk reports. Please try again.')
    } finally {
      setDownloadingAll(false)
    }
  }

  const handleSendEmail = (studentName: string) => {
    // TODO: Implement email functionality
    alert(`Email feature for ${studentName} coming soon!`)
  }

  const handleViewReport = async (studentId: string, studentName: string) => {
    setProcessingReports(prev => new Set(prev).add(studentId))
    try {
      // Generate PDF and open in new tab
      const response = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: studentId,
          preview: true // Add preview flag for viewing
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate report preview')
      }

      // Get the PDF as blob
      const blob = await response.blob()
      
      // Create URL and open in new tab
      const url = window.URL.createObjectURL(blob)
      window.open(url, '_blank')
      
      // Clean up URL after a delay
      setTimeout(() => window.URL.revokeObjectURL(url), 1000)
    } catch (error) {
      console.error('Error viewing report:', error)
      alert('Error viewing report. Please try again.')
    } finally {
      setProcessingReports(prev => {
        const newSet = new Set(prev)
        newSet.delete(studentId)
        return newSet
      })
    }
  }

  const handleDownloadReport = async (studentId: string, studentName: string) => {
    setProcessingReports(prev => new Set(prev).add(studentId))
    try {
      // Generate PDF for download
      const response = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: studentId
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate report')
      }

      // Get the PDF as blob
      const blob = await response.blob()
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${studentName.replace(/[^a-zA-Z0-9]/g, '_')}_Report_${new Date().toISOString().split('T')[0]}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      alert(`Report downloaded successfully for ${studentName}!`)
    } catch (error) {
      console.error('Error downloading report:', error)
      alert('Error downloading report. Please try again.')
    } finally {
      setProcessingReports(prev => {
        const newSet = new Set(prev)
        newSet.delete(studentId)
        return newSet
      })
    }
  }

  const handleEmailReport = async (studentId: string, studentName: string) => {
    setProcessingReports(prev => new Set(prev).add(studentId))
    try {
      // First generate the PDF
      const response = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: studentId
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate report for email')
      }

      // For now, just show a success message
      // TODO: Implement actual email sending with the generated PDF
      alert(`Report generated successfully! Email functionality for ${studentName} will be implemented soon.`)
      
    } catch (error) {
      console.error('Error preparing email:', error)
      alert('Error preparing email. Please try again.')
    } finally {
      setProcessingReports(prev => {
        const newSet = new Set(prev)
        newSet.delete(studentId)
        return newSet
      })
    }
  }

  const handleGenerateReports = () => {
    // TODO: Implement report generation
    alert('Report generation feature coming soon!')
  }

  const handlePhotoUploadSuccess = (studentId: string, photoUrl: string) => {
    setUploadMessage(`Passport photo uploaded successfully for ${reports.find(r => r.id === studentId)?.student_name}!`)
    setUploadError('')
    
    // Update the reports state
    setReports(prev => prev.map(report => 
      report.id === studentId 
        ? { ...report, passport_photo_url: photoUrl }
        : report
    ))
    
    // Clear message after 3 seconds
    setTimeout(() => setUploadMessage(''), 3000)
  }

  const handlePhotoUploadError = (error: string) => {
    setUploadError(error)
    setUploadMessage('')
    
    // Clear error after 5 seconds
    setTimeout(() => setUploadError(''), 5000)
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
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30 relative z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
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
            </div>
            <div className="flex items-center space-x-4 flex-wrap gap-2">
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Student Reports</h1>
              <ThemeToggle />
              <span className="text-gray-600 dark:text-gray-300">Class: {className}</span>
              
              {/* Academic Year and Term Selector */}
              {selectedTerm && (
                <div className="relative term-selector-container z-50">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowTermDropdown(!showTermDropdown)}
                    className="flex items-center space-x-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-4 py-2 rounded-xl hover:from-indigo-600 hover:to-purple-700 transition-all duration-200 shadow-md relative z-50"
                  >
                    <FileText className="w-4 h-4" />
                    <span className="font-medium">{selectedTerm.academic_year} - {selectedTerm.term_name}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${showTermDropdown ? 'rotate-180' : ''}`} />
                  </motion.button>

                  {/* Dropdown Menu */}
                  {showTermDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full mt-2 left-0 bg-white rounded-xl shadow-2xl border border-gray-200 z-[9999] min-w-[250px] max-h-96 overflow-y-auto"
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
              <Link href="/teacher/reports/manage">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-4 py-2 rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200"
                >
                  <FileText className="w-4 h-4" />
                  <span>Manage Data</span>
                </motion.button>
              </Link>
              <Link href="/teacher/reports/view">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center space-x-2 bg-gradient-to-r from-purple-500 to-pink-600 text-white px-4 py-2 rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all duration-200"
                >
                  <Eye className="w-4 h-4" />
                  <span>View Individual Reports</span>
                </motion.button>
              </Link>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleGenerateReports}
                className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
              >
                <FileText className="w-4 h-4" />
                <span>Generate Reports</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleDownloadAll}
                disabled={downloadingAll || reports.length === 0}
                className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-teal-600 text-white px-4 py-2 rounded-xl hover:from-green-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {downloadingAll ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Generating Zip...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download All ({reports.length})</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* Reports List */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Upload Messages */}
        {uploadMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-600 text-sm mb-6"
          >
            {uploadMessage}
          </motion.div>
        )}

        {uploadError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm mb-6"
          >
            {uploadError}
          </motion.div>
        )}

        {!selectedTerm ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">Loading Academic Terms...</h3>
            <p className="text-gray-500 dark:text-gray-400">
              Please wait while we fetch available academic terms.
            </p>
          </motion.div>
        ) : reports.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">No Reports Found</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              No student reports found for <strong>{selectedTerm.academic_year} - {selectedTerm.term_name}</strong> in class <strong>{className}</strong>.
              <br />
              Try selecting a different academic year/term or generate reports for this term.
            </p>
            <div className="flex gap-4 justify-center">
              <Link href="/teacher/students/add">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-600 hover:to-indigo-700 transition-all duration-200"
                >
                  Add Students
                </motion.button>
              </Link>
              <Link href="/teacher/reports/generate">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-gradient-to-r from-green-500 to-teal-600 text-white px-6 py-3 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
                >
                  Generate Reports
                </motion.button>
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="grid gap-6">
            {reports.map((report, index) => (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl border border-white/30 dark:border-gray-700/30 shadow-xl overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">{report.student_name}</h3>
                      <div className="grid md:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-300">
                        <div>
                          <span className="font-medium">Class Score:</span> {report.class_score}%
                        </div>
                        <div>
                          <span className="font-medium">Attendance:</span> {report.present}/{report.total_attendance}
                        </div>
                        <div>
                          <span className="font-medium">Position:</span> {report.position_in_class || 'Not calculated'}
                        </div>
                        <div>
                          <span className="font-medium">Created:</span> {new Date(report.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      {report.interest && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                          <span className="font-medium">Remarks:</span> {report.interest}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedStudent(selectedStudent === report.id ? null : report.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          report.passport_photo_url 
                            ? 'bg-green-500 text-white hover:bg-green-600' 
                            : 'bg-orange-500 text-white hover:bg-orange-600'
                        }`}
                        title="Manage Passport Photo"
                      >
                        <Camera className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: processingReports.has(report.id) ? 1 : 1.05 }}
                        whileTap={{ scale: processingReports.has(report.id) ? 1 : 0.95 }}
                        onClick={() => handleViewReport(report.id, report.student_name)}
                        disabled={processingReports.has(report.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          processingReports.has(report.id)
                            ? 'bg-blue-300 cursor-not-allowed'
                            : 'bg-blue-500 hover:bg-blue-600'
                        } text-white`}
                        title="View Report"
                      >
                        {processingReports.has(report.id) ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: processingReports.has(report.id) ? 1 : 1.05 }}
                        whileTap={{ scale: processingReports.has(report.id) ? 1 : 0.95 }}
                        onClick={() => handleDownloadReport(report.id, report.student_name)}
                        disabled={processingReports.has(report.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          processingReports.has(report.id)
                            ? 'bg-green-300 cursor-not-allowed'
                            : 'bg-green-500 hover:bg-green-600'
                        } text-white`}
                        title="Download Report"
                      >
                        {processingReports.has(report.id) ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: processingReports.has(report.id) ? 1 : 1.05 }}
                        whileTap={{ scale: processingReports.has(report.id) ? 1 : 0.95 }}
                        onClick={() => handleEmailReport(report.id, report.student_name)}
                        disabled={processingReports.has(report.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          processingReports.has(report.id)
                            ? 'bg-orange-300 cursor-not-allowed'
                            : 'bg-orange-500 hover:bg-orange-600'
                        } text-white`}
                        title="Send to Parents"
                      >
                        <Mail className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </div>

                  {/* Passport Photo Upload Section */}
                  {selectedStudent === report.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mt-6 pt-6 border-t border-white/30"
                    >
                      <PassportUpload
                        studentId={report.id}
                        studentName={report.student_name}
                        currentPhotoUrl={report.passport_photo_url}
                        onUploadSuccess={(photoUrl) => handlePhotoUploadSuccess(report.id, photoUrl)}
                        onUploadError={handlePhotoUploadError}
                      />
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
} 