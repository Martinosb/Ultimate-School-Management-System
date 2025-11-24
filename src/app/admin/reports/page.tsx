'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Download, Mail, Eye, ChevronDown, ChevronRight, List, Grid, Calendar, FileText } from 'lucide-react'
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
  class_level_id: string
  academic_year?: string
  term_number?: number
  term_name?: string
  class_levels: {
    class_name: string
  }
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

export default function AdminReports() {
  const [reports, setReports] = useState<StudentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedClass, setSelectedClass] = useState('')
  const [classes, setClasses] = useState<any[]>([])
  const [expandedClasses, setExpandedClasses] = useState<Set<string>>(new Set())
  const [viewMode, setViewMode] = useState<'list' | 'class'>('class')
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [showTermDropdown, setShowTermDropdown] = useState(false)
  const [downloadingAll, setDownloadingAll] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('adminAuthenticated')
    if (!isAuthenticated) {
      router.push('/admin/login')
      return
    }

    fetchAcademicTerms()
  }, [router])

  // Fetch reports when selectedTerm changes
  useEffect(() => {
    if (selectedTerm) {
      fetchData(selectedTerm)
    }
  }, [selectedTerm])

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

  // Auto-expand classes with students
  useEffect(() => {
    if (classes.length > 0) {
      // Expand all classes by default to show students
      const allClassNames = new Set(classes.map(c => c.class_name))
      setExpandedClasses(allClassNames)
    }
  }, [classes])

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

  const fetchData = async (term: AcademicTerm) => {
    try {
      setLoading(true)
      // Fetch student reports for the selected term
      const { data: reportsData, error: reportsError } = await supabase
        .from('student_report')
        .select('*')
        .eq('academic_year', term.academic_year)
        .eq('term_number', term.term_number)
        .order('student_name')
        
      // Fetch classes separately  
      const { data: classesData, error: classesError } = await supabase
        .from('class_levels')
        .select('id, class_name')
        .order('class_name')

      if (reportsError) {
        console.error('Reports error:', reportsError)
        return
      }
      
      if (classesError) {
        console.error('Classes error:', classesError)
        return
      }

      // Add class information to reports
      const reportsWithClasses = reportsData?.map(report => {
        const classInfo = classesData?.find(c => c.id === report.class_level_id)
        return {
          ...report,
          class_levels: classInfo ? { class_name: classInfo.class_name } : null
        }
      }) || []

      setReports(reportsWithClasses)
      setClasses(classesData || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTermSelect = (term: AcademicTerm) => {
    setSelectedTerm(term)
    setShowTermDropdown(false)
  }

  const filteredReports = selectedClass 
    ? reports.filter(report => report.class_levels?.class_name === selectedClass)
    : reports

  const reportsByClass = classes.map(classItem => ({
    ...classItem,
    students: reports.filter(report => report.class_levels?.class_name === classItem.class_name)
  }))

  const toggleClassExpansion = (className: string) => {
    const newExpanded = new Set(expandedClasses)
    if (newExpanded.has(className)) {
      newExpanded.delete(className)
    } else {
      newExpanded.add(className)
    }
    setExpandedClasses(newExpanded)
  }

  const handleViewReport = async (studentId: string, classId: string, studentName: string) => {
    try {
      // Generate PDF and open in new tab
      const response = await fetch(`/api/generate-pdf?studentId=${studentId}&classId=${classId}`)
      
      if (!response.ok) {
        throw new Error('Failed to generate PDF')
      }

      const blob = await response.blob()
      const pdfUrl = URL.createObjectURL(blob)
      
      // Open PDF in new tab
      window.open(pdfUrl, '_blank')
    } catch (error) {
      console.error('Error viewing report:', error)
      alert('Error viewing report. Please try again.')
    }
  }

  const handleDownloadReport = async (studentId: string, classId: string, studentName: string) => {
    try {
      // Generate and download PDF
      const response = await fetch(`/api/generate-pdf?studentId=${studentId}&classId=${classId}`)
      
      if (!response.ok) {
        throw new Error('Failed to generate PDF')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      
      // Create download link
      const a = document.createElement('a')
      a.href = url
      a.download = `${studentName}_Report.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      
      // Clean up
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading report:', error)
      alert('Error downloading report. Please try again.')
    }
  }

  const handleDownloadAll = async () => {
    if (!selectedTerm) {
      alert('Please select an academic term first')
      return
    }

    if (reports.length === 0) {
      alert('No reports available to download')
      return
    }

    // Confirm before downloading large batches
    const confirmMessage = `You are about to download ${reports.length} student reports for ${selectedTerm.academic_year} - ${selectedTerm.term_name}.\n\nThis may take several minutes depending on the number of reports.\n\nProceed with download?`
    if (!confirm(confirmMessage)) {
      return
    }

    try {
      setDownloadingAll(true)
      
      // Show progress message
      const downloadingMessage = `Preparing to download ${reports.length} reports for ${selectedTerm.academic_year} - ${selectedTerm.term_name}...`
      console.log(downloadingMessage)
      
      // Call the bulk download API
      const response = await fetch('/api/bulk-download-all-reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          academicYear: selectedTerm.academic_year,
          termNumber: selectedTerm.term_number,
          termName: selectedTerm.term_name
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to download reports')
      }

      // Get the blob from response
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      
      // Create download link
      const a = document.createElement('a')
      a.href = url
      a.download = `${selectedTerm.academic_year}_Term${selectedTerm.term_number}_All_Reports.zip`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      
      // Clean up
      URL.revokeObjectURL(url)
      
      console.log('Download completed successfully!')
      alert(`Successfully downloaded ${reports.length} reports!`)
      
    } catch (error) {
      console.error('Error downloading all reports:', error)
      alert(`Error downloading reports: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`)
    } finally {
      setDownloadingAll(false)
    }
  }

  const handleSendEmail = (studentName: string) => {
    // TODO: Implement email functionality
    alert(`Email feature for ${studentName} coming soon!`)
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
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30 relative z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <Link href="/admin/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 dark:text-gray-300 hover:text-gray-800 dark:text-gray-100 dark:hover:text-gray-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Back to Dashboard</span>
                </motion.button>
              </Link>
            </div>
            <div className="flex items-center space-x-4 flex-wrap gap-2">
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">All Student Reports</h1>
              <ThemeToggle />
              
              {/* Academic Year and Term Selector */}
              {selectedTerm && (
                <div className="relative term-selector-container z-50">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowTermDropdown(!showTermDropdown)}
                    className="flex items-center space-x-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-4 py-2 rounded-xl hover:from-indigo-600 hover:to-purple-700 transition-all duration-200 shadow-md relative z-50"
                  >
                    <Calendar className="w-4 h-4" />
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
                          <div className="px-4 py-3 text-gray-500 text-sm">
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
                                <span className="text-xs text-gray-500">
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
              
              <motion.button
                whileHover={{ scale: downloadingAll ? 1 : 1.02 }}
                whileTap={{ scale: downloadingAll ? 1 : 0.98 }}
                onClick={handleDownloadAll}
                disabled={downloadingAll || !selectedTerm || reports.length === 0}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-200 ${
                  downloadingAll || !selectedTerm || reports.length === 0
                    ? 'bg-gray-400 cursor-not-allowed opacity-50'
                    : 'bg-gradient-to-r from-green-500 to-teal-600 text-white hover:from-green-600 hover:to-teal-700'
                }`}
                title={
                  !selectedTerm 
                    ? 'Please select an academic term first'
                    : reports.length === 0
                    ? 'No reports available to download'
                    : `Download all ${reports.length} reports as a zip file`
                }
              >
                {downloadingAll ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Generating {reports.length} PDFs...</span>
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

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Card */}
        {selectedTerm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl mb-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                  <FileText className="w-8 h-8 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Total Reports</p>
                  <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{reports.length}</h2>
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

        <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <label htmlFor="class-filter" className="text-sm font-medium text-gray-700">
                Filter by Class:
              </label>
              <select
                id="class-filter"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                disabled={viewMode === 'class'}
              >
                <option value="">All Classes</option>
                {classes.map((classItem) => (
                  <option key={classItem.id} value={classItem.class_name}>
                    {classItem.class_name}
                  </option>
                ))}
              </select>
              <span className="text-sm text-gray-600 dark:text-gray-300">
                {viewMode === 'class' ? reports.length : filteredReports.length} student{(viewMode === 'class' ? reports.length : filteredReports.length) !== 1 ? 's' : ''}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">View:</span>
              <div className="flex bg-white/30 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('class')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-all ${
                    viewMode === 'class'
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-white/20'
                  }`}
                >
                  <Grid className="w-4 h-4 inline mr-1" />
                  By Class
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-all ${
                    viewMode === 'list'
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-white/20'
                  }`}
                >
                  <List className="w-4 h-4 inline mr-1" />
                  List View
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reports Display */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {!selectedTerm ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">Loading Academic Terms...</h3>
            <p className="text-gray-500">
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
            <p className="text-gray-500 mb-6">
              No student reports found for <strong>{selectedTerm.academic_year} - {selectedTerm.term_name}</strong>.
              <br />
              Try selecting a different academic year/term.
            </p>
          </motion.div>
        ) : viewMode === 'class' ? (
          // Class-based view
          <div className="space-y-6">
            {reportsByClass.map((classItem, classIndex) => (
              <motion.div
                key={classItem.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: classIndex * 0.1 }}
                className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl border border-white/30 dark:border-gray-700/30 shadow-xl overflow-hidden"
              >
                {/* Class Header */}
                <div
                  onClick={() => toggleClassExpansion(classItem.class_name)}
                  className="cursor-pointer bg-gradient-to-r from-blue-500/20 to-purple-500/20 p-6 border-b border-white/20 hover:from-blue-500/30 hover:to-purple-500/30 transition-all duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        {expandedClasses.has(classItem.class_name) ? (
                          <ChevronDown className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        )}
                        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">{classItem.class_name}</h3>
                      </div>
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                        {classItem.students.length} student{classItem.students.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">
                      Click to {expandedClasses.has(classItem.class_name) ? 'collapse' : 'expand'}
                    </div>
                  </div>
                </div>

                {/* Students in Class */}
                {expandedClasses.has(classItem.class_name) && (
                  <div className="p-6">
                    {classItem.students.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        No reports found for this class
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {classItem.students.map((report: StudentReport, studentIndex: number) => (
                          <motion.div
                            key={report.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: studentIndex * 0.05 }}
                            className="bg-white/30 backdrop-blur-sm rounded-xl p-4 border border-white/20"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-2">{report.student_name}</h4>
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
                                  onClick={() => handleViewReport(report.id, report.class_level_id, report.student_name)}
                                  className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                  title="View Report"
                                >
                                  <Eye className="w-4 h-4" />
                                </motion.button>
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => handleDownloadReport(report.id, report.class_level_id, report.student_name)}
                                  className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                                  title="Download Report"
                                >
                                  <Download className="w-4 h-4" />
                                </motion.button>
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => handleSendEmail(report.student_name)}
                                  className="p-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                                  title="Send to Parents"
                                >
                                  <Mail className="w-4 h-4" />
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        ) : (
          // List view (original)
          <div>
            {filteredReports.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12"
              >
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Eye className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">No Reports Found</h3>
                <p className="text-gray-500">
                  {selectedClass ? `No reports found for ${selectedClass}` : `No student reports found for ${selectedTerm.academic_year} - ${selectedTerm.term_name}.`}
                </p>
              </motion.div>
            ) : (
              <div className="grid gap-6">
                {filteredReports.map((report, index) => (
                  <motion.div
                    key={report.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-2xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-2">
                          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">{report.student_name}</h3>
                          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                            {report.class_levels?.class_name}
                          </span>
                        </div>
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
                          onClick={() => handleViewReport(report.id, report.class_level_id, report.student_name)}
                          className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                          title="View Report"
                        >
                          <Eye className="w-4 h-4" />
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleDownloadReport(report.id, report.class_level_id, report.student_name)}
                          className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                          title="Download Report"
                        >
                          <Download className="w-4 h-4" />
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleSendEmail(report.student_name)}
                          className="p-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                          title="Send to Parents"
                        >
                          <Mail className="w-4 h-4" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
} 