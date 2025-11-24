'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Save, Calculator } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'
import TempPassportUpload from '@/components/TempPassportUpload'

interface ClassLevel {
  id: string
  class_name: string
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

export default function AddStudent() {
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
  const [academicTerms, setAcademicTerms] = useState<AcademicTerm[]>([])
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [loading, setLoading] = useState(false)
  const [calculating, setCalculating] = useState(false)
  const [error, setError] = useState('')
  const [classId, setClassId] = useState('')
  const [currentClass, setCurrentClass] = useState<ClassLevel | null>(null)
  const [isKGClass, setIsKGClass] = useState(false)
  const [passportPhotoUrl, setPassportPhotoUrl] = useState<string>('')
  const [uploadMessage, setUploadMessage] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [calculationParams, setCalculationParams] = useState<CalculationParameters>({
    class_score_percentage: 50,
    exam_score_percentage: 50,
    total_percentage: 100
  })
  const router = useRouter()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('teacherAuthenticated')
    const teacherClassId = sessionStorage.getItem('teacherClassId')

    if (!isAuthenticated || !teacherClassId) {
      router.push('/teacher/login')
      return
    }

    setClassId(teacherClassId)
    fetchCurrentClass(teacherClassId)
    fetchClasses()
    fetchAcademicTerms()
    fetchCalculationParameters(teacherClassId)
  }, [router])

  // Initialize subjects when class type is determined
  useEffect(() => {
    if (currentClass) {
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

  const fetchAcademicTerms = async () => {
    try {
      const { data, error } = await supabase
        .from('academic_terms')
        .select('*')
        .order('academic_year', { ascending: false })
        .order('term_number', { ascending: true })

      if (error) throw error
      setAcademicTerms(data || [])
      
      // Auto-select active term if exists
      const activeTerm = data?.find(term => term.is_active)
      if (activeTerm) {
        setSelectedTerm(activeTerm)
      }
    } catch (error) {
      console.error('Error fetching academic terms:', error)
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
    setLoading(true)
    setError('')

    try {
      // Validate term selection
      if (!selectedTerm) {
        throw new Error('Please select an academic term before adding the student')
      }

      // Calculate total class score from all subjects
      const totalClassScore = isKGClass 
        ? subjects.reduce((sum, subject) => sum + subject.total, 0) / subjects.length
        : subjects.reduce((sum, subject) => sum + subject.class_score_percentage, 0) / subjects.length

      const { data, error } = await supabase
        .from('student_report')
        .insert({
          student_name: formData.student_name,
          class_level_id: classId,
          class_score: totalClassScore,
          total_attendance: parseInt(formData.total_attendance),
          present: parseInt(formData.present),
          absent: parseInt(formData.absent),
          interest: formData.interest,
          promoted_to_class_id: formData.promoted_to_class_id || null,
          subjects_data: subjects,
          passport_photo_url: passportPhotoUrl || null,
          parent_email_1: formData.parent_email_1 || null,
          parent_email_2: formData.parent_email_2 || null,
          // Add term information
          academic_year: selectedTerm.academic_year,
          term_number: selectedTerm.term_number,
          term_name: selectedTerm.term_name
        })
        .select()
        .single()

      if (error) throw error

      router.push('/teacher/dashboard')
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add student'
      setError(errorMessage)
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

  const handleSubjectChange = (index: number, field: 'raw_class_score' | 'raw_exam_score', value: string) => {
    const updatedSubjects = [...subjects]
    updatedSubjects[index] = {
      ...updatedSubjects[index],
      [field]: parseFloat(value) || 0
    }
    setSubjects(updatedSubjects)
  }

  const handlePhotoUploadSuccess = (photoUrl: string) => {
    setPassportPhotoUrl(photoUrl)
    setUploadMessage('Passport photo uploaded successfully!')
    setUploadError('')
    
    // Clear message after 3 seconds
    setTimeout(() => setUploadMessage(''), 3000)
  }

  const handlePhotoUploadError = (error: string) => {
    setUploadError(error)
    setUploadMessage('')
    
    // Clear error after 5 seconds
    setTimeout(() => setUploadError(''), 5000)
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
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">Add New Student</h1>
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

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Term Selection */}
            <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6">Academic Term</h2>
              <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Academic Term
                    </label>
                    <select
                      value={selectedTerm?.id || ''}
                      onChange={(e) => {
                        const term = academicTerms.find(t => t.id === e.target.value)
                        setSelectedTerm(term || null)
                      }}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                      required
                    >
                      <option value="">Select a term...</option>
                      {academicTerms.map((term) => (
                        <option key={term.id} value={term.id}>
                          {term.academic_year} - {term.term_name}
                          {term.is_active && ' (Active)'}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {selectedTerm && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Term Details
                      </label>
                      <div className="px-4 py-3 bg-white/70 rounded-xl border border-gray-200">
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Period:</span> {new Date(selectedTerm.start_date).toLocaleDateString()} - {new Date(selectedTerm.end_date).toLocaleDateString()}
                        </p>
                        {selectedTerm.is_active && (
                          <p className="text-sm text-green-600 font-medium mt-1">
                            ✓ Currently Active Term
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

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

                <div>
                  <label htmlFor="parent_email_1" className="block text-sm font-medium text-gray-700 mb-2">
                    Parent/Guardian Email 1
                  </label>
                  <input
                    type="email"
                    id="parent_email_1"
                    name="parent_email_1"
                    value={formData.parent_email_1}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="parent1@example.com"
                  />
                </div>

                <div>
                  <label htmlFor="parent_email_2" className="block text-sm font-medium text-gray-700 mb-2">
                    Parent/Guardian Email 2
                  </label>
                  <input
                    type="email"
                    id="parent_email_2"
                    name="parent_email_2"
                    value={formData.parent_email_2}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                    placeholder="parent2@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Passport Photo Upload */}
            <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6">Student Photo</h2>
              <div className="bg-white/30 rounded-xl p-6">
                <TempPassportUpload
                  studentName={formData.student_name || "New Student"}
                  currentPhotoUrl={passportPhotoUrl}
                  onUploadSuccess={handlePhotoUploadSuccess}
                  onUploadError={handlePhotoUploadError}
                />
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
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 bg-gradient-to-r from-green-500 to-teal-600 text-white py-3 px-6 rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>{loading ? 'Adding Student...' : 'Save Entry'}</span>
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
} 