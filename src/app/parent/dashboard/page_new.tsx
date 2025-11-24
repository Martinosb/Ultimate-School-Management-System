'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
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
  FileText,
  Users,
  TrendingUp,
  ChevronDown,
  ChevronRight,
  Filter,
  BookOpen,
  Award,
  Clock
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

interface ChildGroup {
  student_name: string
  reports: Child[]
  totalReports: number
  latestReport: Child
}

export default function ParentDashboard() {
  const [children, setChildren] = useState<Child[]>([])
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [childGroups, setChildGroups] = useState<ChildGroup[]>([])
  const [expandedChildren, setExpandedChildren] = useState<Set<string>>(new Set())
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [parentEmail, setParentEmail] = useState('')
  const [filteredReports, setFilteredReports] = useState<Child[]>([])
  const [selectedChild, setSelectedChild] = useState<string | null>(null)
  const router = useRouter()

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
      groupChildrenByName()
      filterReportsByTerm()
    }
  }, [children, selectedTerm])

  const fetchAcademicTerms = async () => {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: true })

      if (error) throw error
      setAcademicTerms(data || [])
      
      // Auto-select active term if exists, otherwise select most recent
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

  const groupChildrenByName = () => {
    const groups: { [key: string]: Child[] } = {}
    
    children.forEach(child => {
      if (!groups[child.student_name]) {
        groups[child.student_name] = []
      }
      groups[child.student_name].push(child)
    })

    const childGroupArray: ChildGroup[] = Object.entries(groups).map(([name, reports]) => {
      // Sort reports by academic year and term
      const sortedReports = reports.sort((a, b) => {
        if (a.academic_year !== b.academic_year) {
          // Sort strings in descending order (newest first)
          return (b.academic_year || '').localeCompare(a.academic_year || '')
        }
        return (b.term_number || 0) - (a.term_number || 0)
      })

      return {
        student_name: name,
        reports: sortedReports,
        totalReports: reports.length,
        latestReport: sortedReports[0]
      }
    })

    setChildGroups(childGroupArray)
    
    // Auto-expand if only one child
    if (childGroupArray.length === 1) {
      setExpandedChildren(new Set([childGroupArray[0].student_name]))
      setSelectedChild(childGroupArray[0].student_name)
    }
  }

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

  const fetchChildrenReports = async (email: string) => {
    try {
      setLoading(true)
      
      console.log('Fetching reports for email:', email)
      
      // First try to get reports where parent_email_1 matches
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

      // Then try to get reports where parent_email_2 matches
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

      // Combine results and remove duplicates
      const combinedData = [...(data1 || []), ...(data2 || [])]
      const uniqueData = combinedData.filter((item, index, self) => 
        index === self.findIndex(t => t.id === item.id)
      )

      console.log('Supabase response:', { data1, data2, combinedData: uniqueData, error1, error2 })

      // Transform data to include class_name directly
      const childrenData = uniqueData?.map(child => ({
        ...child,
        class_name: child.class_levels?.class_name || 'Unknown Class'
      })) || []

      console.log('Transformed children data:', childrenData)
      setChildren(childrenData)
    } catch (err: unknown) {
      console.error('Error fetching children reports:', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch children reports'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const toggleChildExpansion = (childName: string) => {
    const newExpanded = new Set(expandedChildren)
    if (newExpanded.has(childName)) {
      newExpanded.delete(childName)
      if (selectedChild === childName) {
        setSelectedChild(null)
      }
    } else {
      newExpanded.add(childName)
      setSelectedChild(childName)
    }
    setExpandedChildren(newExpanded)
  }

  const getReportsForChild = (childName: string): Child[] => {
    if (!selectedTerm) return []
    
    return children.filter(child => 
      child.student_name === childName &&
      child.academic_year === selectedTerm.academic_year && 
      child.term_number === selectedTerm.term_number
    )
  }

  const getTermDisplayName = (term: AcademicTerm) => {
    return `${term.academic_year} - ${term.term_name}`
  }

  const handleViewReport = (childId: string) => {
    router.push(`/parent/reports/${childId}`)
  }

  const handleDownloadReport = async (child: Child) => {
    if (child.report_pdf_url) {
      // Open the PDF in a new tab
      window.open(child.report_pdf_url, '_blank')
    } else {
      // Generate PDF if not available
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
      } catch (err) {
        setError('Failed to download report')
      }
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem('parentAuthenticated')
    sessionStorage.removeItem('parentEmail')
    sessionStorage.removeItem('parentChildren')
    router.push('/')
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
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex">
      {/* Collapsible Sidebar */}
      <motion.div
        initial={{ width: sidebarCollapsed ? 0 : 320 }}
        animate={{ width: sidebarCollapsed ? 0 : 320 }}
        transition={{ duration: 0.3 }}
        className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-r border-white/30 overflow-hidden"
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Your Children</h2>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 rounded-lg hover:bg-white/20 transition-colors"
            >
              <ChevronRight className={`w-4 h-4 text-gray-600 dark:text-gray-300 transform transition-transform ${sidebarCollapsed ? '' : 'rotate-180'}`} />
            </motion.button>
          </div>

          {/* Children List */}
          <div className="space-y-3">
            {childGroups.map((group, index) => (
              <motion.div
                key={group.student_name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="border border-white/30 dark:border-gray-700/30 rounded-xl overflow-hidden"
              >
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => toggleChildExpansion(group.student_name)}
                  className="w-full p-4 bg-white/10 dark:bg-gray-700/10 hover:bg-white/20 dark:hover:bg-gray-700/20 transition-colors flex items-center justify-between"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center overflow-hidden">
                      {group.latestReport.passport_photo_url ? (
                        <img 
                          src={group.latestReport.passport_photo_url} 
                          alt={group.student_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-white" />
                      )}
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-sm">{group.student_name}</h3>
                      <p className="text-xs text-gray-600 dark:text-gray-300">{group.totalReports} reports</p>
                    </div>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-gray-600 dark:text-gray-300 transform transition-transform ${expandedChildren.has(group.student_name) ? 'rotate-180' : ''}`} />
                </motion.button>

                <AnimatePresence>
                  {expandedChildren.has(group.student_name) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="bg-white/5"
                    >
                      <div className="p-3 space-y-2">
                        {group.reports.map((report) => (
                          <div
                            key={report.id}
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-white/10 dark:hover:bg-gray-700/10 transition-colors"
                          >
                            <div>
                              <p className="text-xs font-medium text-gray-700 dark:text-gray-200">
                                {report.academic_year} - {report.term_name}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">{report.class_name}</p>
                            </div>
                            <div className="flex items-center space-x-1">
                              <div className={`text-xs px-2 py-1 rounded-full ${getGradeColor(report.class_score)}`}>
                                {Math.round(report.class_score)}%
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Sidebar Toggle Button for Collapsed State */}
      {sidebarCollapsed && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setSidebarCollapsed(false)}
          className="fixed left-4 top-1/2 transform -translate-y-1/2 z-50 p-3 bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-full border border-white/30 dark:border-gray-700/30 hover:bg-white/30 transition-colors"
        >
          <Users className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </motion.button>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-6">
              <div className="flex items-center">
                <Link href="/">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:text-gray-100 transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    <span>Home</span>
                  </motion.button>
                </Link>
                <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">Check Results</h1>
              </div>
              
              {/* Term Selector */}
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                  <select
                    value={selectedTerm?.id || ''}
                    onChange={(e) => {
                      const term = academicTerms.find(t => t.id === e.target.value)
                      setSelectedTerm(term || null)
                    }}
                    className="px-3 py-2 bg-white/20 backdrop-blur-sm border border-white/30 dark:border-gray-700/30 rounded-xl text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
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
                  <ThemeToggle />
                  <span className="text-sm text-gray-600 dark:text-gray-300">Welcome, {parentEmail}</span>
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

          {/* Summary Stats */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl"
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{childGroups.length}</h3>
                  <p className="text-gray-600 dark:text-gray-300">Children</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl"
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{filteredReports.length}</h3>
                  <p className="text-gray-600 dark:text-gray-300">Reports</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl"
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                    {filteredReports.length > 0 ? Math.round(filteredReports.reduce((sum, child) => sum + child.class_score, 0) / filteredReports.length) : 0}%
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">Avg. Score</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl"
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{academicTerms.length}</h3>
                  <p className="text-gray-600 dark:text-gray-300">Terms</p>
                </div>
              </div>
            </motion.div>
          </div>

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
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                {selectedTerm ? `Reports for ${getTermDisplayName(selectedTerm)}` : 'All Reports'}
              </h2>
              {selectedChild && (
                <div className="text-sm text-gray-600 dark:text-gray-300 bg-white/20 px-3 py-1 rounded-full">
                  Showing: {selectedChild}
                </div>
              )}
            </div>
            
            {filteredReports.length === 0 ? (
              <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-12 border border-white/30 dark:border-gray-700/30 shadow-xl text-center">
                <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">
                  {selectedTerm ? 'No Reports for Selected Term' : 'No Reports Found'}
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  {selectedTerm 
                    ? `No academic reports were found for ${getTermDisplayName(selectedTerm)}. Try selecting a different term.`
                    : 'No academic reports were found for your email address. Please contact the school if you believe this is an error.'
                  }
                </p>
              </div>
            ) : (
              <div className="grid gap-6">
                {filteredReports
                  .filter(child => !selectedChild || child.student_name === selectedChild)
                  .map((child, index) => (
                  <motion.div
                    key={child.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 * index }}
                    className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-xl hover:shadow-2xl transition-all duration-300"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex items-center space-x-4 mb-4 lg:mb-0">
                        {/* Student Photo */}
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
                        
                        {/* Student Info */}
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
                            <div className="flex items-center">
                              <Clock className="w-4 h-4 mr-1" />
                              {new Date(child.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Performance Stats */}
                      <div className="flex items-center space-x-6 mb-4 lg:mb-0">
                        <div className="text-center">
                          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getGradeColor(child.class_score)}`}>
                            {Math.round(child.class_score)}%
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Overall Score</p>
                        </div>
                        
                        <div className="text-center">
                          <div className="text-lg font-bold text-gray-800 dark:text-gray-100">
                            {calculateAttendancePercentage(child.present, child.total_attendance)}%
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Attendance</p>
                        </div>
                        
                        {child.position_in_class && (
                          <div className="text-center">
                            <div className="text-lg font-bold text-gray-800 dark:text-gray-100 flex items-center">
                              <Award className="w-4 h-4 mr-1 text-yellow-500" />
                              #{child.position_in_class}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Position</p>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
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
    </div>
  )
}
