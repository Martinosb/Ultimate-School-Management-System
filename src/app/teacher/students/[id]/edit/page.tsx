'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Save, Calculator } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

const REGULAR_SUBJECTS = [
  'ENGLISH LANG.',
  'MATHEMATICS',
  'NATURAL SCIENCE',
  'OWOP',
  'R.M.E',
  'ASANTE TWI',
  'HISTORY',
  'CREATIVE ARTS',
  'COMPUTING',
  'FRENCH'
]

const KG_SUBJECTS = [
  'ENGLISH LANG.',
  'MATHEMATICS',
  'WRITING',
  'SCIENCE',
  'R.M.E',
  'OWOP',
  'SHAPES & COLOURS',
  'PHONICS'
]

interface ClassLevel {
  id: string
  class_name: string
}

interface Subject {
  name: string
  raw_class_score: number
  raw_exam_score: number
  class_score_percentage: number
  exam_score_percentage: number
  total: number
  grade: string | number
  position: number
}

interface CalculationParameters {
  class_score_percentage: number
  exam_score_percentage: number
  total_percentage: number
}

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
  created_at: string
}

export default function EditStudent() {
  const [formData, setFormData] = useState({
    student_name: '',
    total_attendance: '',
    present: '',
    absent: '',
    interest: '',
    promoted_to_class_id: '',
    parent_email_1: '',
    parent_email_2: ''
  })
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [classes, setClasses] = useState<ClassLevel[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [calculating, setCalculating] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [classId, setClassId] = useState('')
  const [currentClass, setCurrentClass] = useState<ClassLevel | null>(null)
  const [isKGClass, setIsKGClass] = useState(false)
  const [calculationParams, setCalculationParams] = useState<CalculationParameters>({
    class_score_percentage: 50,
    exam_score_percentage: 50,
    total_percentage: 100
  })
  const [studentId, setStudentId] = useState('')
  const router = useRouter()
  const params = useParams()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('teacherAuthenticated')
    const teacherClassId = sessionStorage.getItem('teacherClassId')

    if (!isAuthenticated || !teacherClassId) {
      router.push('/teacher/login')
      return
    }

    setClassId(teacherClassId)
    setStudentId(params.id as string)
    fetchCurrentClass(teacherClassId)
    fetchClasses()
    fetchCalculationParameters(teacherClassId)
    fetchStudentData(params.id as string)
  }, [router, params])

  // Initialize subjects when class type is determined
  useEffect(() => {
    if (currentClass && subjects.length === 0) {
      initializeSubjects()
    }
  }, [currentClass, isKGClass])

  const fetchCurrentClass = async (classId: string) => {
    try {
      const { data, error } = await supabase
        .from('class_levels')
        .select('id, class_name')
        .eq('id', classId)
        .single()

      if (error) throw error

      if (data) {
        setCurrentClass(data)
        // Check if it's a KG class
        const className = data.class_name.toUpperCase()
        const isKG = className.includes('KG 1') || className.includes('KG1') || className.includes('KG 2') || className.includes('KG2')
        setIsKGClass(isKG)
      }
    } catch (error) {
      console.error('Error fetching current class:', error)
    }
  }

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase
        .from('class_levels')
        .select('id, class_name')
        .order('class_name')

      if (error) throw error
      setClasses(data || [])
    } catch (error) {
      console.error('Error fetching classes:', error)
    }
  }

  const fetchCalculationParameters = async (classId: string) => {
    try {
      const { data, error } = await supabase
        .from('class_levels')
        .select('calculation_parameters')
        .eq('id', classId)
        .single()

      if (error) throw error

      if (data?.calculation_parameters) {
        setCalculationParams(data.calculation_parameters)
      }
    } catch (error) {
      console.error('Error fetching calculation parameters:', error)
    }
  }

  const fetchStudentData = async (studentId: string) => {
    try {
      const { data, error } = await supabase
        .from('student_report')
        .select('*')
        .eq('id', studentId)
        .single()

      if (error) throw error

      if (data) {
        // Fill form data
        setFormData({
          student_name: data.student_name,
          total_attendance: data.total_attendance.toString(),
          present: data.present.toString(),
          absent: data.absent.toString(),
          interest: data.interest || '',
          promoted_to_class_id: data.promoted_to_class_id || '',
          parent_email_1: data.parent_email_1 || '',
          parent_email_2: data.parent_email_2 || ''
        })

        // Fill subjects data
        if (data.subjects_data && Array.isArray(data.subjects_data)) {
          setSubjects(data.subjects_data)
        } else {
          // Initialize with default subjects if no data
          initializeSubjects()
        }
      }
    } catch (error) {
      console.error('Error fetching student data:', error)
      setError('Failed to load student data')
    } finally {
      setLoading(false)
    }
  }

  const initializeSubjects = () => {
    const subjectList = isKGClass ? KG_SUBJECTS : REGULAR_SUBJECTS
    const initialSubjects = subjectList.map(subject => ({
      name: subject,
      raw_class_score: 0,
      raw_exam_score: 0,
      class_score_percentage: 0,
      exam_score_percentage: 0,
      total: 0,
      grade: isKGClass ? 0 : '',
      position: 0
    }))
    setSubjects(initialSubjects)
  }

  const calculateScores = () => {
    setCalculating(true)
    
    const updatedSubjects = subjects.map(subject => {
      if (isKGClass) {
        // For KG classes: only exam score matters (100%)
        const total = subject.raw_exam_score
        return {
          ...subject,
          class_score_percentage: 0,
          exam_score_percentage: total,
          total: total,
          grade: calculateKGGrade(total)
        }
      } else {
        // Regular classes: class + exam score calculation
        const classScorePercentage = (subject.raw_class_score / 50) * calculationParams.class_score_percentage
        const examScorePercentage = (subject.raw_exam_score / 100) * calculationParams.exam_score_percentage
        const total = classScorePercentage + examScorePercentage
        
        return {
          ...subject,
          class_score_percentage: Math.round(classScorePercentage * 100) / 100,
          exam_score_percentage: Math.round(examScorePercentage * 100) / 100,
          total: Math.round(total * 100) / 100,
          grade: calculateGrade(total)
        }
      }
    })
    
    setSubjects(updatedSubjects)
    setCalculating(false)
  }

  const calculateGrade = (total: number): string => {
    if (total >= 80) return 'A'
    if (total >= 70) return 'B'
    if (total >= 60) return 'C'
    if (total >= 50) return 'D'
    if (total >= 40) return 'E'
    return 'F'
  }

  const calculateKGGrade = (total: number): number => {
    // KG grading system based on the template (1-9)
    if (total >= 90) return 1
    if (total >= 80) return 2
    if (total >= 70) return 3
    if (total >= 60) return 4
    if (total >= 55) return 5
    if (total >= 50) return 6
    if (total >= 40) return 7
    if (total >= 35) return 8
    return 9
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      // Calculate total class score from all subjects
      const totalClassScore = isKGClass 
        ? subjects.reduce((sum, subject) => sum + subject.total, 0) / subjects.length
        : subjects.reduce((sum, subject) => sum + subject.class_score_percentage, 0) / subjects.length

      const { error } = await supabase
        .from('student_report')
        .update({
          student_name: formData.student_name,
          class_score: totalClassScore,
          total_attendance: parseInt(formData.total_attendance),
          present: parseInt(formData.present),
          absent: parseInt(formData.absent),
          interest: formData.interest,
          promoted_to_class_id: formData.promoted_to_class_id || null,
          parent_email_1: formData.parent_email_1,
          parent_email_2: formData.parent_email_2,
          subjects_data: subjects
        })
        .eq('id', studentId)

      if (error) throw error

      setSuccess('Student updated successfully!')
      setTimeout(() => {
        router.push('/teacher/dashboard')
      }, 1500)
    } catch (err: any) {
      setError(err.message || 'Failed to update student')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubjectChange = (index: number, field: 'raw_class_score' | 'raw_exam_score', value: string) => {
    const updatedSubjects = [...subjects]
    updatedSubjects[index] = {
      ...updatedSubjects[index],
      [field]: parseFloat(value) || 0
    }
    setSubjects(updatedSubjects)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading student data...</p>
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
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">Edit Student</h1>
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
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Basic Information */}
            <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6">Basic Information</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="student_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Student Name
                  </label>
                  <input
                    type="text"
                    id="student_name"
                    name="student_name"
                    value={formData.student_name}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="Enter student's full name"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="total_attendance" className="block text-sm font-medium text-gray-700 mb-2">
                    Total Attendance Days
                  </label>
                  <input
                    type="number"
                    id="total_attendance"
                    name="total_attendance"
                    value={formData.total_attendance}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="120"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="present" className="block text-sm font-medium text-gray-700 mb-2">
                    Days Present
                  </label>
                  <input
                    type="number"
                    id="present"
                    name="present"
                    value={formData.present}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="115"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="absent" className="block text-sm font-medium text-gray-700 mb-2">
                    Days Absent
                  </label>
                  <input
                    type="number"
                    id="absent"
                    name="absent"
                    value={formData.absent}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="5"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="interest" className="block text-sm font-medium text-gray-700 mb-2">
                    Interest/Remarks
                  </label>
                  <input
                    type="text"
                    id="interest"
                    name="interest"
                    value={formData.interest}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="e.g., Very interested in Mathematics"
                  />
                </div>

                <div>
                  <label htmlFor="parent_email_1" className="block text-sm font-medium text-gray-700 mb-2">
                    Parent Email 1
                  </label>
                  <input
                    type="email"
                    id="parent_email_1"
                    name="parent_email_1"
                    value={formData.parent_email_1}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="e.g., parent1@email.com"
                  />
                </div>

                <div>
                  <label htmlFor="parent_email_2" className="block text-sm font-medium text-gray-700 mb-2">
                    Parent Email 2
                  </label>
                  <input
                    type="email"
                    id="parent_email_2"
                    name="parent_email_2"
                    value={formData.parent_email_2}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="e.g., parent2@email.com"
                  />
                </div>

                <div>
                  <label htmlFor="promoted_to_class_id" className="block text-sm font-medium text-gray-700 mb-2">
                    Promoted to Class
                  </label>
                  <select
                    id="promoted_to_class_id"
                    name="promoted_to_class_id"
                    value={formData.promoted_to_class_id}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                  >
                    <option value="">Select class...</option>
                    {classes.map((classItem) => (
                      <option key={classItem.id} value={classItem.id}>
                        {classItem.class_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Subject Scores */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                  {isKGClass ? 'KG Subject Scores' : 'Subject Scores'}
                </h2>
                <motion.button
                  type="button"
                  onClick={calculateScores}
                  disabled={calculating}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Calculator className="w-4 h-4" />
                  <span>{calculating ? 'Calculating...' : 'Calculate Scores'}</span>
                </motion.button>
              </div>
              
              <div className={`border rounded-xl p-4 mb-6 ${isKGClass ? 'bg-purple-50 border-purple-200' : 'bg-blue-50 border-blue-200'}`}>
                <h3 className={`font-semibold mb-2 ${isKGClass ? 'text-purple-800' : 'text-blue-800'}`}>
                  {isKGClass ? 'KG Scoring System' : 'Calculation Parameters'}
                </h3>
                {isKGClass ? (
                  <div>
                    <p className="text-sm text-purple-700">
                      Exam Score: 100% | Grading: 1-9 (1=Highest, 9=Lowest)
                    </p>
                    <p className="text-sm text-purple-600 mt-1">
                      Enter exam scores (0-100) for each subject, then click &quot;Calculate Scores&quot;
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-blue-700">
                      Class Score: {calculationParams.class_score_percentage}% | Exam Score: {calculationParams.exam_score_percentage}% | Total: {calculationParams.class_score_percentage + calculationParams.exam_score_percentage}%
                    </p>
                    <p className="text-sm text-blue-600 mt-1">
                      Enter raw scores (class: 0-50, exam: 0-100) for each subject, then click &quot;Calculate Scores&quot;
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {subjects.map((subject, index) => (
                  <div key={subject.name} className="bg-white/30 rounded-xl p-4">
                    <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-3">{subject.name}</h3>
                    <div className={`grid gap-4 ${isKGClass ? 'md:grid-cols-3' : 'md:grid-cols-5'}`}>
                      {!isKGClass && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Raw Class Score (0-50)
                          </label>
                          <input
                            type="number"
                            value={subject.raw_class_score}
                            onChange={(e) => handleSubjectChange(index, 'raw_class_score', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                            placeholder="0"
                            min="0"
                            max="50"
                            step="0.1"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {isKGClass ? 'Exam Score (0-100)' : 'Raw Exam Score (0-100)'}
                        </label>
                        <input
                          type="number"
                          value={subject.raw_exam_score}
                          onChange={(e) => handleSubjectChange(index, 'raw_exam_score', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                          placeholder="0"
                          min="0"
                          max="100"
                          step="0.1"
                        />
                      </div>
                      {!isKGClass && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Class Score %
                          </label>
                          <input
                            type="number"
                            value={subject.class_score_percentage}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                            readOnly
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Total {isKGClass ? 'Score' : '%'}
                        </label>
                        <input
                          type="number"
                          value={subject.total}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                          readOnly
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Grade
                        </label>
                        <input
                          type="text"
                          value={subject.grade}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-center font-bold"
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm"
              >
                {error}
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-600 text-sm"
              >
                {success}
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
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 bg-gradient-to-r from-green-500 to-teal-600 text-white py-3 px-6 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Updating Student...' : 'Update Student'}</span>
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
} 