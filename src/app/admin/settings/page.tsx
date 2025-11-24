'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Save, Plus, Calendar, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import SchoolLogoUpload from '@/components/SchoolLogoUpload'
import HeadteacherSignatureUpload from '@/components/HeadteacherSignatureUpload'
import ThemeToggle from '@/components/ThemeToggle'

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

interface AcademicTerm {
  id: string
  academic_year: string // Format: "2025/2026"
  term_number: number
  term_name: string
  start_date: string
  end_date: string
  is_active: boolean
}

export default function SchoolSettings() {
  const [formData, setFormData] = useState({
    academic_year: '',
    vacation_date: '',
    next_term_begin: '',
    current_term: '',
    school_name: '',
    post_office_box: '',
    location: '',
    tel: '',
    school_logo_url: '',
    headteacher_signature_url: ''
  })
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [newTerm, setNewTerm] = useState({
    academic_year: `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`, // Format: 2025/2026
    term_number: 1,
    start_date: '',
    end_date: ''
  })
  const [loading, setLoading] = useState(false)
  const [termLoading, setTermLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const router = useRouter()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('adminAuthenticated')
    if (!isAuthenticated) {
      router.push('/admin/login')
      return
    }

    fetchSettings()
    fetchAcademicTerms()
  }, [router])

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('school_settings')
        .select('*')
        .single()

      if (data) {
        setFormData({
          academic_year: data.academic_year || '',
          vacation_date: data.vacation_date || '',
          next_term_begin: data.next_term_begin || '',
          current_term: data.current_term || '',
          school_name: data.school_name || '',
          post_office_box: data.post_office_box || '',
          location: data.location || '',
          tel: data.tel || '',
          school_logo_url: data.school_logo_url || '',
          headteacher_signature_url: data.headteacher_signature_url || ''
        })
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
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
    } catch (error) {
      console.error('Error fetching academic terms:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const { data: existingData } = await supabase
        .from('school_settings')
        .select('id')
        .single()

      if (existingData) {
        // Update existing settings
        const { error } = await supabase
          .from('school_settings')
          .update({
            academic_year: formData.academic_year,
            vacation_date: formData.vacation_date || null,
            next_term_begin: formData.next_term_begin || null,
            current_term: formData.current_term,
            school_name: formData.school_name,
            post_office_box: formData.post_office_box || null,
            location: formData.location || null,
            tel: formData.tel || null,
            school_logo_url: formData.school_logo_url || null,
            headteacher_signature_url: formData.headteacher_signature_url || null
          })
          .eq('id', existingData.id)

        if (error) throw error
      } else {
        // Create new settings
        const { error } = await supabase
          .from('school_settings')
          .insert({
            academic_year: formData.academic_year,
            vacation_date: formData.vacation_date || null,
            next_term_begin: formData.next_term_begin || null,
            current_term: formData.current_term,
            school_name: formData.school_name,
            post_office_box: formData.post_office_box || null,
            location: formData.location || null,
            tel: formData.tel || null,
            school_logo_url: formData.school_logo_url || null,
            headteacher_signature_url: formData.headteacher_signature_url || null
          })

        if (error) throw error
      }

      setSuccess('School settings updated successfully!')
    } catch (err: any) {
      setError(err.message || 'Failed to update settings')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleTermChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setNewTerm({
      ...newTerm,
      [name]: name === 'term_number' ? parseInt(value) : value
      // academic_year is now a string in format "2025/2026"
    })
  }

  // Helper function to format academic year: 2025 -> "2025/2026"
  const formatAcademicYear = (startYear: number): string => {
    return `${startYear}/${startYear + 1}`
  }

  // Helper function to parse academic year: "2025/2026" -> 2025
  const parseAcademicYear = (yearString: string): number | null => {
    const match = yearString.match(/^(\d{4})\/(\d{4})$/)
    if (match) {
      const startYear = parseInt(match[1])
      const endYear = parseInt(match[2])
      // Validate that end year is one more than start year
      if (endYear === startYear + 1) {
        return startYear
      }
    }
    return null
  }

  // Increment academic year (e.g., 2025/2026 -> 2026/2027)
  const incrementAcademicYear = () => {
    const startYear = parseAcademicYear(newTerm.academic_year)
    if (startYear !== null) {
      setNewTerm({
        ...newTerm,
        academic_year: formatAcademicYear(startYear + 1)
      })
    } else {
      // Fallback: if parsing fails, use current year
      const currentYear = new Date().getFullYear()
      setNewTerm({
        ...newTerm,
        academic_year: formatAcademicYear(currentYear)
      })
    }
  }

  // Decrement academic year (e.g., 2025/2026 -> 2024/2025)
  const decrementAcademicYear = () => {
    const startYear = parseAcademicYear(newTerm.academic_year)
    if (startYear !== null && startYear > 2000) { // Prevent going too far back
      setNewTerm({
        ...newTerm,
        academic_year: formatAcademicYear(startYear - 1)
      })
    }
  }

  const createAcademicTerm = async (e: React.FormEvent) => {
    e.preventDefault()
    setTermLoading(true)
    setError('')
    setSuccess('')

    try {
      // Validate dates
      if (new Date(newTerm.end_date) <= new Date(newTerm.start_date)) {
        throw new Error('End date must be after start date')
      }

      // Validate academic year format
      const startYear = parseAcademicYear(newTerm.academic_year)
      if (startYear === null) {
        throw new Error('Academic year must be in format YYYY/YYYY (e.g., 2025/2026)')
      }

      // Get term name based on term number
      const termNames = { 1: '1st term', 2: '2nd term', 3: '3rd term' }
      const termName = termNames[newTerm.term_number as keyof typeof termNames]

      // Check if term already exists
      const { data: existingTerm } = await supabase
        .from('academic_terms')
        .select('id')
        .eq('academic_year', newTerm.academic_year) // Now using full string format
        .eq('term_number', newTerm.term_number)
        .single()

      if (existingTerm) {
        throw new Error(`${termName} for ${newTerm.academic_year} already exists`)
      }

      const { error } = await supabase
        .from('academic_terms')
        .insert({
          academic_year: newTerm.academic_year, // Store full string format "2025/2026"
          term_number: newTerm.term_number,
          term_name: termName,
          start_date: newTerm.start_date,
          end_date: newTerm.end_date,
          is_active: false // New terms start as inactive
        })

      if (error) throw error

      setSuccess(`${termName} for ${newTerm.academic_year} created successfully!`)
      setNewTerm({
        academic_year: `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`,
        term_number: 1,
        start_date: '',
        end_date: ''
      })
      fetchAcademicTerms()
    } catch (err: any) {
      setError(err.message || 'Failed to create academic term')
    } finally {
      setTermLoading(false)
    }
  }

  const activateTerm = async (termId: string) => {
    try {
      // First, deactivate all terms
      await supabase
        .from('academic_terms')
        .update({ is_active: false })
        .neq('id', '00000000-0000-0000-0000-000000000000') // Update all

      // Then activate the selected term
      const { error } = await supabase
        .from('academic_terms')
        .update({ is_active: true })
        .eq('id', termId)

      if (error) throw error

      setSuccess('Academic term activated successfully!')
      fetchAcademicTerms()
    } catch (err: any) {
      setError(err.message || 'Failed to activate term')
    }
  }

  const deleteTerm = async (termId: string) => {
    if (!confirm('Are you sure you want to delete this academic term? This action cannot be undone.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('academic_terms')
        .delete()
        .eq('id', termId)

      if (error) throw error

      setSuccess('Academic term deleted successfully!')
      fetchAcademicTerms()
    } catch (err: any) {
      setError(err.message || 'Failed to delete term')
    }
  }

  const handleLogoUploadSuccess = (url: string) => {
    setFormData({
      ...formData,
      school_logo_url: url
    })
    setUploadSuccess('School logo uploaded successfully!')
    setUploadError('')
    setTimeout(() => setUploadSuccess(''), 3000)
  }

  const handleLogoUploadError = (error: string) => {
    setUploadError(error)
    setUploadSuccess('')
    setTimeout(() => setUploadError(''), 5000)
  }

  const handleSignatureUploadSuccess = (url: string) => {
    setFormData({
      ...formData,
      headteacher_signature_url: url
    })
    setUploadSuccess('Headteacher signature uploaded successfully!')
    setUploadError('')
    setTimeout(() => setUploadSuccess(''), 3000)
  }

  const handleSignatureUploadError = (error: string) => {
    setUploadError(error)
    setUploadSuccess('')
    setTimeout(() => setUploadError(''), 5000)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center">
              <Link href="/admin/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 dark:text-gray-300 hover:text-gray-800 dark:text-gray-100 dark:hover:text-gray-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Back to Dashboard</span>
                </motion.button>
              </Link>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 dark:text-gray-100 ml-6">School Settings</h1>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* School Settings Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6">School Information</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="school_name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  School Name
                </label>
                <input
                  type="text"
                  id="school_name"
                  name="school_name"
                  value={formData.school_name}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                  placeholder="Enter school name"
                  required
                />
              </div>

              <div>
                <label htmlFor="academic_year" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Academic Year
                </label>
                <input
                  type="text"
                  id="academic_year"
                  name="academic_year"
                  value={formData.academic_year}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                  placeholder="e.g., 2024/2025"
                  required
                />
              </div>

              <div>
                <label htmlFor="current_term" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Current Term
                </label>
                <select
                  id="current_term"
                  name="current_term"
                  value={formData.current_term}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                  required
                >
                  <option value="">Select term...</option>
                  <option value="First Term">First Term</option>
                  <option value="Second Term">Second Term</option>
                  <option value="Third Term">Third Term</option>
                </select>
              </div>

              <div>
                <label htmlFor="tel" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Telephone Number
                </label>
                <input
                  type="text"
                  id="tel"
                  name="tel"
                  value={formData.tel}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                  placeholder="Enter phone number"
                />
              </div>

              <div>
                <label htmlFor="post_office_box" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Post Office Box
                </label>
                <input
                  type="text"
                  id="post_office_box"
                  name="post_office_box"
                  value={formData.post_office_box}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                  placeholder="Enter P.O. Box"
                />
              </div>

              <div>
                <label htmlFor="location" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                  placeholder="Enter school location"
                />
              </div>

              <div>
                <label htmlFor="vacation_date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Vacation Date
                </label>
                <input
                  type="date"
                  id="vacation_date"
                  name="vacation_date"
                  value={formData.vacation_date}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="next_term_begin" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Next Term Begin Date
                </label>
                <input
                  type="date"
                  id="next_term_begin"
                  name="next_term_begin"
                  value={formData.next_term_begin}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-black dark:text-white"
                />
              </div>
            </div>

            {/* Upload Sections */}
            <div className="space-y-8">
              <div className="bg-white/30 dark:bg-gray-700/30 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <SchoolLogoUpload
                  schoolName={formData.school_name}
                  currentLogoUrl={formData.school_logo_url}
                  onUploadSuccess={handleLogoUploadSuccess}
                  onUploadError={handleLogoUploadError}
                />
              </div>

              <div className="bg-white/30 dark:bg-gray-700/30 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <HeadteacherSignatureUpload
                  schoolName={formData.school_name}
                  currentSignatureUrl={formData.headteacher_signature_url}
                  onUploadSuccess={handleSignatureUploadSuccess}
                  onUploadError={handleSignatureUploadError}
                />
              </div>
            </div>

            {uploadError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-600 dark:text-red-400 text-sm"
              >
                {uploadError}
              </motion.div>
            )}

            {uploadSuccess && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-xl p-4 text-green-600 dark:text-green-400 text-sm"
              >
                {uploadSuccess}
              </motion.div>
            )}

            <div className="flex space-x-4 pt-6">
              <Link href="/admin/dashboard">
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
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-6 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>{loading ? 'Saving...' : 'Save Settings'}</span>
              </motion.button>
            </div>
          </form>
        </motion.div>

        {/* Academic Terms Management */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6 flex items-center">
            <Calendar className="w-6 h-6 mr-2 text-blue-600" />
            Academic Terms Management
          </h2>

          {/* Create New Term Form */}
          <div className="bg-white/30 dark:bg-gray-700/30 backdrop-blur-sm rounded-2xl p-6 border border-white/20 mb-6">
            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4">Create New Term</h3>
            <form onSubmit={createAcademicTerm} className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="academic_year" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Academic Year
                </label>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      id="academic_year"
                      name="academic_year"
                      value={newTerm.academic_year}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 backdrop-blur-sm text-sm text-center font-medium cursor-default"
                    />
                  </div>
                  <div className="flex flex-col space-y-1">
                    <motion.button
                      type="button"
                      onClick={incrementAcademicYear}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-md"
                      aria-label="Increment academic year"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={decrementAcademicYear}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-md"
                      aria-label="Decrement academic year"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1">Use arrows to select year</p>
              </div>

              <div>
                <label htmlFor="term_number" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Term
                </label>
                <select
                  id="term_number"
                  name="term_number"
                  value={newTerm.term_number}
                  onChange={handleTermChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-sm"
                  required
                >
                  <option value={1}>1st Term</option>
                  <option value={2}>2nd Term</option>
                  <option value={3}>3rd Term</option>
                </select>
              </div>

              <div>
                <label htmlFor="start_date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  id="start_date"
                  name="start_date"
                  value={newTerm.start_date}
                  onChange={handleTermChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="end_date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  id="end_date"
                  name="end_date"
                  value={newTerm.end_date}
                  onChange={handleTermChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-sm"
                  required
                />
              </div>

              <div className="md:col-span-2 lg:col-span-4">
                <motion.button
                  type="submit"
                  disabled={termLoading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-gradient-to-r from-green-500 to-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:from-green-600 hover:to-blue-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{termLoading ? 'Creating...' : 'Create Term'}</span>
                </motion.button>
              </div>
            </form>
          </div>

          {/* Existing Terms List */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Existing Academic Terms</h3>
            {academicTerms.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No academic terms created yet. Create your first term above.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {academicTerms.map((term) => (
                  <motion.div
                    key={term.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`bg-white/30 dark:bg-gray-700/30 backdrop-blur-sm rounded-xl p-4 border transition-all duration-200 ${
                      term.is_active 
                        ? 'border-green-400 bg-green-50/30' 
                        : 'border-white/20 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                            {term.academic_year} - {term.term_name}
                          </h4>
                          {term.is_active && (
                            <span className="px-3 py-1 bg-green-500 text-white text-xs font-medium rounded-full">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {new Date(term.start_date).toLocaleDateString()} to {new Date(term.end_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {!term.is_active && (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => activateTerm(term.id)}
                            className="px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
                          >
                            Activate
                          </motion.button>
                        )}
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => deleteTerm(term.id)}
                          className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Status Messages */}
        {(error || success) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {error && (
              <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-xl p-4 text-red-600 text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50/80 backdrop-blur-sm border border-green-200 rounded-xl p-4 text-green-600 text-sm">
                {success}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  )
} 