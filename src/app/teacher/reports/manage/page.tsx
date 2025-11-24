'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Save, Upload, User, Settings, School } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

interface StudentReport {
  id: string
  student_name: string
  headteacher_comments: string | null
  passport_photo_url: string | null
}

interface SchoolSettings {
  id: string
  school_name: string | null
  school_logo_url: string | null
  post_office_box: string | null
  location: string | null
  tel: string | null
  academic_year: string | null
  current_term: string | null
  vacation_date: string | null
  next_term_begin: string | null
}

interface AcademicTerm {
  id: string
  academic_year: string
  term_number: number
  term_name: string
  is_active: boolean
}

export default function ManageReportData() {
  const [students, setStudents] = useState<StudentReport[]>([])
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [classFees, setClassFees] = useState({
    fees_for_next_term: 0,
    arrears: 0,
    cadet_dues: 0
  })
  const [classNumberOnRoll, setClassNumberOnRoll] = useState(0)
  const [saving, setSaving] = useState(false)
  const [className, setClassName] = useState('')
  const [classId, setClassId] = useState('')
  const [message, setMessage] = useState('')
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
      fetchData(classId)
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

  const fetchData = async (classId: string) => {
    if (!activeTerm) {
      setLoading(false)
      return
    }

    try {
      // Fetch students for the active term
      const { data: studentsData, error: studentsError } = await supabase
        .from('student_report')
        .select('id, student_name, headteacher_comments, passport_photo_url')
        .eq('class_level_id', classId)
        .eq('academic_year', activeTerm.academic_year)
        .eq('term_number', activeTerm.term_number)
        .order('student_name')

      if (studentsError) throw studentsError

      // Get class fees and number on roll from first student (since all students in class have same values)
      if (studentsData && studentsData.length > 0) {
        const { data: classData, error: classError } = await supabase
          .from('student_report')
          .select('fees_for_next_term, arrears, cadet_dues, number_on_roll')
          .eq('class_level_id', classId)
          .eq('academic_year', activeTerm.academic_year)
          .eq('term_number', activeTerm.term_number)
          .limit(1)
          .single()

        if (!classError && classData) {
          setClassFees({
            fees_for_next_term: classData.fees_for_next_term || 0,
            arrears: classData.arrears || 0,
            cadet_dues: classData.cadet_dues || 0
          })
          setClassNumberOnRoll(classData.number_on_roll || studentsData.length)
        }
      }

      // Fetch school settings
      const { data: schoolData, error: schoolError } = await supabase
        .from('school_settings')
        .select('*')
        .single()

      if (schoolError) throw schoolError

      setStudents(studentsData || [])
      setSchoolSettings(schoolData)
    } catch (error) {
      console.error('Error fetching data:', error)
      setMessage('Error loading data')
    } finally {
      setLoading(false)
    }
  }

  const updateStudent = async (studentId: string, field: string, value: any) => {
    if (!activeTerm) {
      setMessage('No active term selected')
      return
    }

    try {
      let updateQuery = supabase
        .from('student_report')
        .update({ [field]: value })
        .eq('id', studentId)
        .eq('academic_year', activeTerm.academic_year)
        .eq('term_number', activeTerm.term_number)

      const { error } = await updateQuery

      if (error) throw error

      // Update local state
      setStudents(prev => prev.map(student => 
        student.id === studentId ? { ...student, [field]: value } : student
      ))
    } catch (error) {
      console.error('Error updating student:', error)
      setMessage('Error updating student data')
    }
  }

  const updateClassData = async (field: string, value: number) => {
    if (!activeTerm) {
      setMessage('No active term selected')
      return
    }

    try {
      // Update all students in the class with the same value for the active term
      const { error } = await supabase
        .from('student_report')
        .update({ [field]: value })
        .eq('class_level_id', classId)
        .eq('academic_year', activeTerm.academic_year)
        .eq('term_number', activeTerm.term_number)

      if (error) throw error

      if (field === 'number_on_roll') {
        setClassNumberOnRoll(value)
        setMessage('Number on roll updated for all students in class')
      } else {
        setClassFees(prev => ({ ...prev, [field]: value }))
        setMessage(`${field.replace(/_/g, ' ')} updated for all students in class`)
      }
    } catch (error) {
      console.error('Error updating class data:', error)
      setMessage('Error updating class data')
    }
  }

  const updateSchoolSettings = async (field: string, value: any) => {
    if (!schoolSettings) return

    try {
      const { error } = await supabase
        .from('school_settings')
        .update({ [field]: value })
        .eq('id', schoolSettings.id)

      if (error) throw error

      setSchoolSettings(prev => prev ? { ...prev, [field]: value } : null)
      setMessage('School settings updated successfully')
    } catch (error) {
      console.error('Error updating school settings:', error)
      setMessage('Error updating school settings')
    }
  }

  const saveAllChanges = async () => {
    if (!activeTerm) {
      setMessage('No active term selected')
      return
    }

    setSaving(true)
    try {
      // Update all students with current data for the active term
      const updates = students.map(student => 
        supabase
          .from('student_report')
          .update({
            headteacher_comments: student.headteacher_comments
          })
          .eq('id', student.id)
          .eq('academic_year', activeTerm.academic_year)
          .eq('term_number', activeTerm.term_number)
      )

      await Promise.all(updates)
      setMessage('All changes saved successfully!')
    } catch (error) {
      console.error('Error saving changes:', error)
      setMessage('Error saving changes')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading data...</p>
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
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">Manage Report Data</h1>
            <span className="text-gray-600 dark:text-gray-300 ml-4">Class: {className}</span>
            <ThemeToggle />
            {activeTerm && (
              <span className="text-sm text-blue-600 ml-4 font-medium">
                Active Term: {activeTerm.academic_year} - {activeTerm.term_name}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Message Display */}
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-blue-600 text-sm mb-6"
          >
            {message}
          </motion.div>
        )}

        {/* School Settings Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl mb-8"
        >
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
              <School className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">School Settings</h2>
          </div>

          {schoolSettings && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">School Name</label>
                <input
                  type="text"
                  value={schoolSettings.school_name || ''}
                  onChange={(e) => updateSchoolSettings('school_name', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Academic Year</label>
                <input
                  type="text"
                  value={schoolSettings.academic_year || ''}
                  onChange={(e) => updateSchoolSettings('academic_year', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Term</label>
                <select
                  value={schoolSettings.current_term || ''}
                  onChange={(e) => updateSchoolSettings('current_term', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Term</option>
                  <option value="First Term">First Term</option>
                  <option value="Second Term">Second Term</option>
                  <option value="Third Term">Third Term</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Telephone</label>
                <input
                  type="text"
                  value={schoolSettings.tel || ''}
                  onChange={(e) => updateSchoolSettings('tel', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vacation Date</label>
                <input
                  type="date"
                  value={schoolSettings.vacation_date || ''}
                  onChange={(e) => updateSchoolSettings('vacation_date', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Next Term Begin</label>
                <input
                  type="date"
                  value={schoolSettings.next_term_begin || ''}
                  onChange={(e) => updateSchoolSettings('next_term_begin', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          )}
        </motion.div>

        {/* Class Fees Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl mb-8"
        >
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Class Fees (Applied to All Students)</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Number on Roll</label>
              <input
                type="number"
                value={classNumberOnRoll}
                onChange={(e) => updateClassData('number_on_roll', parseInt(e.target.value) || 0)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Fees for Next Term (GHC)</label>
              <input
                type="number"
                value={classFees.fees_for_next_term}
                onChange={(e) => updateClassData('fees_for_next_term', parseFloat(e.target.value) || 0)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Arrears (GHC)</label>
              <input
                type="number"
                value={classFees.arrears}
                onChange={(e) => updateClassData('arrears', parseFloat(e.target.value) || 0)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Cadet Dues (GHC)</label>
              <input
                type="number"
                value={classFees.cadet_dues}
                onChange={(e) => updateClassData('cadet_dues', parseFloat(e.target.value) || 0)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </motion.div>

        {/* Students Data Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Student Information</h2>
            </div>

            <motion.button
              onClick={saveAllChanges}
              disabled={saving}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-teal-600 text-white px-6 py-3 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save All Changes</span>
                </>
              )}
            </motion.button>
          </div>

          {!activeTerm ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-yellow-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-yellow-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-300 mb-2">No Active Term Found</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Please set an active academic term before managing report data.
              </p>
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-blue-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-300 mb-2">No Student Data Found</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-2">
                No student records found for <strong>{activeTerm.academic_year} - {activeTerm.term_name}</strong>
              </p>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                You may need to create student records for this term first.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {students.map((student, index) => (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/60 backdrop-blur-sm rounded-xl p-6 border border-white/40"
              >
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">{student.student_name}</h3>
                
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Headteacher Comments</label>
                    <textarea
                      value={student.headteacher_comments || ''}
                      onChange={(e) => updateStudent(student.id, 'headteacher_comments', e.target.value)}
                      placeholder="Enter headteacher's comments..."
                      rows={3}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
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
